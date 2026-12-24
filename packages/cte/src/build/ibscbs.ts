/**
 * IBS e CBS do CT-e: a cola entre a entrada e o motor do `@sinete/ibs-cbs`. O CT-e tem uma tributação só (`imp/IBSCBS`), e o
 * Simplificado, uma por prestação (`det/IBSCBS`), cada uma com o seu local. O motor recebe uma de cada vez. As regras são as das NT 2025.001, 2026.004 e 2026.005, com o regime do emitente em
 * `data/ibs-cbs.json`.
 */

import type { ContextoDeTempo } from '@sinete/core';
import { ehUf, regimeNaData, ufPorSigla } from '@sinete/core';
import type { ProvedorDeAliquotas } from '@sinete/ibs-cbs/aliquotas';
import { aliquotasOficiais, ErroAliquotaDesconhecida } from '@sinete/ibs-cbs/aliquotas';
import type { AliquotasInformadas, LocalDaOperacao, MotivoErroClassificacao, Roc } from '@sinete/ibs-cbs/calcular';
import { calcular, ErroClassificacao, ErroRegimeNaoSuportado } from '@sinete/ibs-cbs/calcular';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import tabela from '../data/ibs-cbs.json' with { type: 'json' };
import type { DecimalInput, FormatoDecimal } from '../decimal.ts';
import { D1302, Decimal, formatarDecimal } from '../decimal.ts';
import type { RegraMoc } from '../issues.ts';
import type { Emitente, IbsCbs, Municipio, TributacaoDoSimples } from '../model.ts';
import type { Ctx, Doc, Obj } from './contexto.ts';
import { baseDoDocumento, clean, digitoSuframaErrado } from './contexto.ts';

/** Fontes do cálculo, para quem usa outro dataset ou alíquotas próprias. */
export interface IbsCbsOpcoes {
  /** Padrão: o embarcado no `@sinete/ibs-cbs-dados`, importado no primeiro CT-e com IBS e CBS. */
  readonly dataset?: DatasetIbsCbs;
  /** Padrão: `aliquotasOficiais()` do `@sinete/ibs-cbs/aliquotas`. */
  readonly aliquotas?: ProvedorDeAliquotas;
}

interface Regime {
  readonly gIBSCBS: boolean;
  readonly cbsZerada: boolean;
  readonly gTribSN: readonly string[];
}

/** Percentual do leiaute (`TDec_0302_04RTC`): três dígitos inteiros e até quatro casas. */
const D0304: FormatoDecimal = { nome: 'TDec_0302_04RTC', digitosInteiros: 3, casas: 4 };
const CENTESIMO: Decimal = Decimal.parse('0.01');

/** De duas a quatro casas, só as necessárias. */
function percentualDoLeiaute(p: Decimal): string {
  const curto = p.stripZeros();
  return curto.scale <= 2 ? curto.toFixed(2) : curto.toString();
}

const REGRA_DO_MOTIVO: Readonly<Partial<Record<MotivoErroClassificacao, RegraMoc>>> = {
  cst_inexistente: ['002', '311'],
  cclasstrib_inexistente: ['003', '312'],
  cclasstrib_fora_da_cst: ['004', '313'],
  nao_habilitado_no_dfe: ['004a', '388'],
};

/** O motor usa os mesmos motivos para qualquer grupo: o do estorno se reconhece pelo nome na mensagem. */
const REGRA_DO_ESTORNO: Readonly<Partial<Record<MotivoErroClassificacao, RegraMoc>>> = {
  grupo_vedado: ['052', '303'],
  grupo_obrigatorio: ['053', '304'],
};

/** O regime do emitente, ou `undefined` depois de apontar a combinação que a SEFAZ recusa. */
function regimeDoEmitente(ctx: Ctx, e: Emitente): Regime | undefined {
  const { CRT, tpRegimeIBSCBS: tp } = e;
  const regimes: Readonly<Record<string, Regime>> = tabela.regimes;
  const chave = tp === undefined ? CRT : `${CRT}/${tp}`;
  const regime = Object.hasOwn(regimes, chave) ? regimes[chave] : undefined;
  if (regime !== undefined || tp === undefined) return regime;
  const [mensagem, regra]: readonly [string, RegraMoc] =
    CRT === '4'
      ? ['o MEI não informa o regime de apuração do IBS e da CBS', ['SN 03', '1092']]
      : CRT === '3'
        ? ['no regime normal, o regime de apuração do IBS e da CBS é 2, 3 ou 4', ['SN 02', '1091']]
        : ['no Simples Nacional, o regime de apuração do IBS e da CBS é 1', ['SN 01', '1090']];
  ctx.issues.regra('emitente.tpRegimeIBSCBS', 'combinacao_invalida', mensagem, regra);
  return undefined;
}

/** Brasília. Só entra no lugar do município que já tem ocorrência, para as outras regras da prestação saírem junto. */
const LOCAL_PROVISORIO: LocalDaOperacao = { uf: 'DF', cMun: '5300108' };

/** O primeiro dos locais que não é no exterior, ou o do emitente. */
function localDaPrestacao({ locais, emitente }: Pick<ItemDoPedido, 'locais' | 'emitente'>): LocalDaOperacao {
  if (locais.length > 0 && locais[0] === undefined) return LOCAL_PROVISORIO;
  const m = locais.find((x) => x !== undefined && x.UF !== 'EX') ?? emitente.endereco;
  return ehUf(m.UF) && /^\d{7}$/.test(m.cMun) && m.cMun.startsWith(ufPorSigla(m.UF)?.cUF ?? '-')
    ? { uf: m.UF, cMun: m.cMun }
    : LOCAL_PROVISORIO;
}

/** Rejeição pela falta de um subgrupo do `gTribSN`, conforme o que o regime exige. */
function regraDaFalta(regime: Regime): RegraMoc {
  if (regime.gTribSN.length === 2) return regime.gIBSCBS ? ['SN 09', '1105'] : ['SN 03', '1101'];
  return regime.cbsZerada ? ['SN 07', '1103'] : ['SN 10', '1106'];
}

/** Rejeição pelo `gIBSSN` que o regime não aceita. */
function regraDoIbsSobrando(regime: Regime): RegraMoc {
  if (regime.gTribSN.length === 0) return ['SN 04', '1102'];
  return regime.cbsZerada ? ['SN 08', '1104'] : ['SN 10', '1106'];
}

function montarSimples({ ctx, ib, caminho: doGrupo, vPrest }: ItemDoPedido, regime: Regime): Obj | undefined {
  const g: TributacaoDoSimples | undefined = ib.gTribSN;
  /** O subgrupo é exigido e veio, ou `false` depois de apontar a falta ou a sobra. */
  const confere = (nome: 'gIBSSN' | 'gCBSSN', sobra: RegraMoc): boolean => {
    const caminho = `${doGrupo}.gTribSN.${nome}`;
    const [exige, veio] = [regime.gTribSN.includes(nome), g?.[nome] !== undefined];
    if (exige && !veio) {
      ctx.issues.regra(caminho, 'campo_obrigatorio', `o regime do emitente exige ${nome}`, regraDaFalta(regime));
    }
    if (!exige && veio) {
      ctx.issues.regra(caminho, 'combinacao_invalida', `o regime do emitente não aceita ${nome}`, sobra);
    }
    return exige && veio;
  };
  const parcela = (p: DecimalInput, v: DecimalInput | undefined, tributo: 'IBSSN' | 'CBSSN'): Obj => {
    const caminho = `${doGrupo}.gTribSN.g${tributo}`;
    const aliquota = ctx.req(p, `${caminho}.p${tributo}`, D0304);
    const calculado = vPrest.mul(aliquota).mul(CENTESIMO).setScale(2, 'HALF_UP');
    const valor = ctx.num(v, `${caminho}.v${tributo}`, D1302) ?? calculado;
    return { [`p${tributo}`]: percentualDoLeiaute(aliquota), [`v${tributo}`]: formatarDecimal(valor, D1302) };
  };
  const comIbs = confere('gIBSSN', regraDoIbsSobrando(regime));
  const comCbs = confere('gCBSSN', ['SN 04', '1102']);
  const [ibs, cbs] = [g?.gIBSSN, g?.gCBSSN];
  const gTribSN = clean({
    gIBSSN: comIbs && ibs !== undefined ? parcela(ibs.pIBSSN, ibs.vIBSSN, 'IBSSN') : undefined,
    gCBSSN: comCbs && cbs !== undefined ? parcela(cbs.pCBSSN, cbs.vCBSSN, 'CBSSN') : undefined,
  });
  return Object.keys(gTribSN).length === 0 ? undefined : gTribSN;
}

/** `tpDoacao` do cClassTrib: 0 veda a indicação, 1 exige, 2 aceita. */
function conferirDoacao({ ctx, ib, caminho: doGrupo, documentos }: ItemDoPedido, tpDoacao: number | undefined): void {
  const caminho = `${doGrupo}.indDoacao`;
  const doacao = ib.indDoacao === '1';
  if (!doacao && ib.indDoacao !== undefined) {
    ctx.issues.add(caminho, 'campo_invalido', 'use 1, ou não informe');
    return;
  }
  if (doacao && tpDoacao === 0) {
    ctx.issues.regra(caminho, 'combinacao_invalida', `o cClassTrib ${ib.cClassTrib} não aceita a indicação de doação`, [
      'NT 2026.004',
      '1056',
    ]);
  }
  if (!doacao && tpDoacao === 1) {
    ctx.issues.regra(caminho, 'campo_obrigatorio', `o cClassTrib ${ib.cClassTrib} exige a indicação de doação`, [
      'NT 2026.004',
      '1057',
    ]);
  }
  const [doEmitente, doTomador] = [baseDoDocumento(documentos.emitente), baseDoDocumento(documentos.tomador)];
  if (doacao && doEmitente !== undefined && doEmitente === doTomador) {
    ctx.issues.regra(caminho, 'combinacao_invalida', 'na doação, o tomador não pode ser o próprio emitente', [
      'NT 2026.004',
      '1055',
    ]);
  }
}

/** A área incentivada que tem todos os municípios, se houver uma. */
const areaDe = (municipios: readonly string[]): readonly string[] | undefined =>
  tabela.areasIncentivadas.areas.find((area) => municipios.every((m) => area.includes(m)));

/** CBS zero na ZFM ou numa ALC: todos na mesma área (NT 2026.002, item 6). */
function conferirAreaIncentivada(p: ItemDoPedido, regime: Regime): void {
  if (p.ib.areaIncentivada !== true) return;
  const { ctx, emitente, documentos } = p;
  const caminho = `${p.caminho}.areaIncentivada`;
  if (!regime.gIBSCBS || regime.cbsZerada) {
    ctx.issues.add(caminho, 'combinacao_invalida', 'o regime do emitente já não leva a CBS da área incentivada');
  }
  const tomador = documentos.tomador !== undefined && 'CNPJ' in documentos.tomador ? [p.municipioDoTomador] : [];
  // No CT-e OS, a NT só olha o emitente e o tomador.
  const daPrestacao = p.modelo === 57 ? p.locais.map((l) => l?.cMun) : [];
  const municipios = [emitente.endereco.cMun, ...tomador, ...daPrestacao].filter((m) => m !== undefined);
  if (areaDe(municipios) === undefined) {
    const mensagem = 'a prestação, o emitente e o tomador pessoa jurídica têm de ser da mesma área incentivada';
    ctx.issues.regra(caminho, 'combinacao_invalida', mensagem, ['NT 2026.002', '1022']);
  }
}

/** A inscrição do emitente na Suframa: a CBS zero a exige, e só a tem quem é de município da ZFM ou de uma ALC. */
function conferirInscricaoNaSuframa(ctx: Ctx, e: Emitente, itens: readonly ItemIbsCbs[]): void {
  if (e.ISUFEmit === undefined) {
    if (itens.some((i) => i.ib?.areaIncentivada === true)) {
      const mensagem = 'a CBS zero em área incentivada exige a inscrição do emitente na Suframa';
      ctx.issues.regra('emitente.ISUFEmit', 'campo_obrigatorio', mensagem, ['NT 2026.002', '1021']);
    }
    return;
  }
  if (digitoSuframaErrado(e.ISUFEmit)) {
    const mensagem = 'o dígito verificador da inscrição na Suframa não confere';
    ctx.issues.regra('emitente.ISUFEmit', 'campo_invalido', mensagem, ['NT 2026.002', '1016']);
  }
  if (areaDe([e.endereco.cMun]) !== undefined) return;
  const mensagem = 'o município do emitente não é de área incentivada';
  ctx.issues.regra('emitente.ISUFEmit', 'combinacao_invalida', mensagem, ['NT 2026.002', '1015']);
}

/** Até o fim do período da virada, o IBS e a CBS são só destaque: entram no `vTotDFe` (365), e não no valor a receber. */
export function tributosCobrados(dhEmi: string): boolean {
  return regimeNaData(dhEmi.slice(0, 10))?.somaNoTotal ?? true;
}

/** O que o regime não leva sai zerado, sem depender de alíquota que o documento não informa. */
function semAliquotaOficial(regime: Regime): { readonly aliquotasInformadas?: AliquotasInformadas } {
  if (!regime.gIBSCBS) {
    return { aliquotasInformadas: { CBS: '0', IBSUF: '0', IBSMun: '0', motivo: 'CT-e sem gIBSCBS (NT 2026.005)' } };
  }
  if (!regime.cbsZerada) return {};
  return { aliquotasInformadas: { CBS: '0', motivo: 'CRT 2 sem regime regular (NT 2026.005, item 2.2)' } };
}

/** Roda o motor, com a tributação do CT-e como item único. O que ele recusa vira ocorrência. */
function calcularIbsCbs(p: ItemDoPedido, regime: Regime, fontes: Required<IbsCbsOpcoes>): Roc | undefined {
  const { ctx, ib, caminho } = p;
  const vBC = ctx.num(ib.vBC, `${caminho}.vBC`, D1302) ?? Decimal.ZERO;
  const estorno = ib.gEstornoCred;
  try {
    return calcular(
      {
        modelo: p.modelo,
        local: localDaPrestacao(p),
        itens: [
          {
            n: 1,
            cst: ib.CST,
            cClassTrib: ib.cClassTrib,
            base: formatarDecimal(vBC, D1302),
            ...(estorno === undefined
              ? {}
              : {
                  estornoDeCredito: {
                    vIBSEstCred: ctx.reqTexto(estorno.vIBSEstCred, `${caminho}.gEstornoCred.vIBSEstCred`, D1302),
                    vCBSEstCred: ctx.reqTexto(estorno.vCBSEstCred, `${caminho}.gEstornoCred.vCBSEstCred`, D1302),
                  },
                }),
            ...semAliquotaOficial(regime),
            // O CT-e não leva o tipo nem o processo da Suframa, que são da NF-e.
            ...(ib.areaIncentivada === true && regime.gIBSCBS && !regime.cbsZerada
              ? { areaIncentivada: { tpALCZFMCBS: 1 } }
              : {}),
          },
        ],
      },
      { ...fontes, tempo: p.tempo, deslocamentoMin: p.deslocamentoMin },
    );
  } catch (e) {
    if (e instanceof ErroClassificacao) {
      const regra = e.message.includes('gEstornoCred') ? REGRA_DO_ESTORNO[e.motivo] : REGRA_DO_MOTIVO[e.motivo];
      if (regra === undefined) ctx.issues.add(caminho, 'ibscbs_invalido', e.message);
      else ctx.issues.regra(caminho, 'ibscbs_invalido', e.message, regra);
      return undefined;
    }
    if (e instanceof ErroRegimeNaoSuportado) {
      ctx.issues.add(caminho, 'ibscbs_invalido', e.message);
      return undefined;
    }
    // Falta de dado do pacote, não da entrada.
    if (e instanceof ErroAliquotaDesconhecida) {
      if (localDaPrestacao(p) !== LOCAL_PROVISORIO) {
        ctx.issues.add(caminho, 'aliquota_desconhecida', e.message, 'montagem');
      }
      return undefined;
    }
    throw e;
  }
}

let embarcado: Promise<DatasetIbsCbs> | undefined;

/** O dataset embarcado (~2 MB) só é importado quando há IBS e CBS a calcular ou crédito presumido a conferir. A carga que falha é tentada de novo. */
export function carregarDataset(): Promise<DatasetIbsCbs> {
  embarcado ??= import('@sinete/ibs-cbs-dados/embarcado').then(
    (m) => m.datasetEmbarcado(),
    (e: unknown) => {
      embarcado = undefined;
      throw e;
    },
  );
  return embarcado;
}

/** Uma prestação: a do CT-e inteiro, ou cada item do CT-e Simplificado. */
export interface ItemIbsCbs {
  readonly ib: IbsCbs | undefined;
  /** Caminho do grupo na entrada. */
  readonly caminho: string;
  readonly vPrest: Decimal;
  /**
   * Municípios que podem ser o local da operação, na ordem. No transporte de carga, o término e, com ele no exterior, o
   * início (NT 2026.004, item 8). No de passageiros, o início (LC 214/2025, art. 11, VI).
   * O primeiro sem valor é o que falta na entrada e já tem ocorrência.
   */
  readonly locais: readonly (Pick<Municipio, 'cMun' | 'UF'> | undefined)[];
}

interface Contexto {
  readonly ctx: Ctx;
  readonly modelo: 57 | 67;
  readonly emitente: Emitente;
  readonly documentos: { readonly emitente: Doc | undefined; readonly tomador: Doc | undefined };
  readonly municipioDoTomador: string | undefined;
  readonly tempo: ContextoDeTempo;
  readonly deslocamentoMin: number;
}

export interface PedidoIbsCbs extends Contexto {
  readonly itens: readonly ItemIbsCbs[];
}

type ItemDoPedido = Contexto & Omit<ItemIbsCbs, 'ib'> & { readonly ib: IbsCbs };

export interface IbsCbsMontado {
  readonly grupo: Obj;
  /** `vIBS` mais `vCBS`. O que é do Simples não soma no total do documento. */
  readonly tributos: Decimal;
}

export interface TributosDoCte {
  /** Na ordem dos itens. `undefined` no que não trouxe IBS e CBS, ou no que tem erro. */
  readonly itens: readonly (IbsCbsMontado | undefined)[];
  /** Falso quando algum valor não se sabe: há ocorrência no IBS e na CBS, ou no município que decide a alíquota. */
  readonly conhecidos: boolean;
}

/** Confere o regime do emitente, mesmo sem IBS e CBS no CT-e, e monta o grupo de cada item que o trouxe. */
export async function montarIbsCbs(p: PedidoIbsCbs, opcoes: IbsCbsOpcoes): Promise<TributosDoCte> {
  const { itens, ...contexto } = p;
  // Antes da contagem: a inscrição não muda valor nenhum.
  conferirInscricaoNaSuframa(p.ctx, p.emitente, itens);
  const antes = p.ctx.issues.list.length;
  const regime = regimeDoEmitente(p.ctx, p.emitente);
  const montados: (IbsCbsMontado | undefined)[] = [];
  for (const { ib, ...item } of itens) {
    montados.push(ib === undefined ? undefined : await montarItem({ ...contexto, ...item, ib }, regime, opcoes));
  }
  const semLocal = itens.some(
    (i) => i.ib !== undefined && localDaPrestacao({ ...contexto, ...i }) === LOCAL_PROVISORIO,
  );
  return { itens: montados, conhecidos: !semLocal && p.ctx.issues.list.length === antes };
}

type GrupoIbsCbs = NonNullable<Roc['itens'][number]['IBSCBS']['gIBSCBS']>;

/** O `gALCZFMCBS` do CT-e só tem a alíquota e o valor. */
function semTipoDaArea(g: GrupoIbsCbs): GrupoIbsCbs {
  const { gALCZFMCBS: area, ...gCBS } = g.gCBS;
  if (area === undefined) return g;
  const { pAliqEfetRegCBS, vTribRegCBS } = area;
  return { ...g, gCBS: { ...gCBS, gALCZFMCBS: { pAliqEfetRegCBS, vTribRegCBS } as typeof area } };
}

async function montarItem(
  p: ItemDoPedido,
  regime: Regime | undefined,
  opcoes: IbsCbsOpcoes,
): Promise<IbsCbsMontado | undefined> {
  const { ctx, ib, caminho } = p;
  if (p.emitente.CRT === '4') {
    ctx.issues.regra(caminho, 'combinacao_invalida', 'o MEI não informa IBS e CBS', ['SN 11', '1107']);
  }
  if (regime === undefined) return undefined;
  const dataset = opcoes.dataset ?? (await carregarDataset());
  const roc = calcularIbsCbs(p, regime, { dataset, aliquotas: opcoes.aliquotas ?? aliquotasOficiais() });
  const gTribSN = montarSimples(p, regime);
  const calculado = roc?.itens[0]?.IBSCBS;
  if (roc === undefined || calculado === undefined) return undefined;
  conferirDoacao(p, dataset.em(roc.dataDeReferencia).classTrib(ib.cClassTrib)?.tpDoacao);

  const vBC = `${caminho}.vBC`;
  const { gIBSCBS, gEstornoCred, CST, cClassTrib } = calculado;
  if (gIBSCBS === undefined && ib.vBC !== undefined) {
    ctx.issues.regra(vBC, 'combinacao_invalida', `a CST ${CST} não tem base de cálculo`, ['005', '314']);
  } else if (!regime.gIBSCBS && ib.vBC !== undefined) {
    ctx.issues.regra(vBC, 'combinacao_invalida', 'o optante do Simples sem regime regular só informa o gTribSN', [
      'SN 02',
      '1100',
    ]);
  } else if (gIBSCBS !== undefined && regime.gIBSCBS && ib.vBC === undefined) {
    ctx.issues.regra(vBC, 'campo_obrigatorio', 'informe a base do IBS e da CBS: o sinete não presume uma', [
      '006',
      '315',
    ]);
  }
  conferirAreaIncentivada(p, regime);
  const leva = regime.gIBSCBS && gIBSCBS !== undefined ? semTipoDaArea(gIBSCBS) : undefined;
  return {
    grupo: clean({ CST, cClassTrib, indDoacao: ib.indDoacao, gIBSCBS: leva, gTribSN, gEstornoCred }),
    tributos: leva === undefined ? Decimal.ZERO : Decimal.parse(leva.vIBS).add(Decimal.parse(leva.gCBS.vCBS)),
  };
}
