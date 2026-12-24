/**
 * Montagem do CT-e Simplificado (modelo 57, `tpCTe` 5 e 6): várias prestações de um tomador só, com as regras da NT
 * 2024.002 v1.05 e os totais do IBS e da CBS das NT 2026.004 (item 8) e 2026.005 (item 7). O que o leiaute tem igual ao do
 * CT-e normal vem das mesmas funções, com a regra trocada pela correspondente (`data/regras-simplificado.json`).
 */

import type { Ocorrencia } from '@sinete/core';
import type { ComplexType, DescricaoModuloSchema } from '@sinete/schemas';
import ibsCbs from '../data/ibs-cbs.json' with { type: 'json' };
import regras from '../data/regras.json' with { type: 'json' };
import doSimplificado from '../data/regras-simplificado.json' with { type: 'json' };
import { D1302, Decimal, formatarDecimal } from '../decimal.ts';
import type { RegraMoc } from '../issues.ts';
import type { CteAnterior, DadosCteSimplificado, Modal, PrestacaoDoSimplificado } from '../model.ts';
import type { TCTeSimp_infCte, TTribCTe } from '../schemas/simplificado/4.00.ts';
import { TCTeSimp_infCte as InfCte, schema } from '../schemas/simplificado/4.00.ts';
import type { Fechado, MontarCteOpcoes } from './comum.ts';
import {
  abrirMontagem,
  conferirCfop,
  fecharMontagem,
  montarAutorizados,
  montarCarga,
  montarCobranca,
  montarComplemento,
  montarRespTec,
} from './comum.ts';
import type { Doc, Obj } from './contexto.ts';
import { Ctx, clean, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao, TipoDeChave } from './documentos.ts';
import { CTE_ANTERIOR, conferirChave, NFE, unidades } from './documentos.ts';
import { conferirFinalidadeNaContingencia, montarSubstituicao } from './finalidade.ts';
import type { IbsCbsMontado } from './ibscbs.ts';
import { montarIbsCbs } from './ibscbs.ts';
import { montarIcms, montarIcmsUfFim } from './icms.ts';
import { MODAIS, modalDoGrupo, montarModal } from './modal.ts';
import { conferirOQueSeLe, LIDOS_NO_SIMPLIFICADO, semNulos } from './obrigatorios.ts';
import { montarPagamento } from './pagamento.ts';
import { montarTomadorDoSimplificado } from './participantes.ts';
import { CAMPOS_DO_SIMPLIFICADO, conferirTextosDaEntrada } from './textos.ts';

/** CT-e Simplificado montado: `<CTeSimp>` sem `infCTeSupl` e sem assinatura, validado contra o schema. */
export interface CteSimplificadoMontado extends Fechado<TCTeSimp_infCte> {
  readonly schema: DescricaoModuloSchema;
}

export type ResultadoMontagemCteSimplificado =
  | { readonly ok: true; readonly valor: CteSimplificadoMontado }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

const NT = 'NT 2024.002, ';
const MODAIS_ACEITOS: readonly Modal[] = ['rodoviario', 'aereo', 'aquaviario'];
const TROCAS: Readonly<Record<string, readonly string[]>> = doSimplificado.regras;

/** A regra do Anexo I vira a da NT 2024.002. A que não tem correspondente vale igual nos dois. */
function regraDoSimplificado(regra: RegraMoc): RegraMoc {
  const [nome, cStat] = Object.hasOwn(TROCAS, regra[1]) ? (TROCAS[regra[1]] ?? []) : [];
  return nome === undefined || cStat === undefined ? regra : [`${NT}${nome}`, cStat];
}

const NFE_PARCIAL: TipoDeChave = {
  mod: '55',
  nome: 'NF-e da prestação parcial',
  invalida: [`${NT}G036`, '949'],
  antiga: { regra: [`${NT}G037`, '950'], meses: regras.chaveAntiga.meses },
  repetida: [`${NT}G035`, '948'],
};

/** As chaves não se repetem no CT-e inteiro, e não só na prestação. */
interface Vistas {
  readonly nfe: Map<string, string>;
  readonly cte: Map<string, string>;
  readonly parcial: Map<string, string>;
}

/** O emitente da chave (14 posições) tem a mesma base do documento: a raiz do CNPJ, ou o CPF inteiro. */
function mesmaBase(emitente: string, doc: Doc): boolean {
  return 'CNPJ' in doc ? emitente.slice(0, 8) === doc.CNPJ.slice(0, 8) : emitente === doc.CPF.padStart(14, '0');
}

function montarAnterior(
  ctx: Ctx,
  a: CteAnterior,
  caminho: string,
  tomador: Doc | undefined,
  vistas: Vistas,
  emissao: Emissao,
): Obj {
  const lida = conferirChave(ctx, a.chave, `${caminho}.chave`, CTE_ANTERIOR, vistas.cte, emissao);
  if (lida.emitente !== undefined && tomador !== undefined && !mesmaBase(lida.emitente, tomador)) {
    ctx.issues.regra(
      `${caminho}.chave`,
      'tomador_invalido',
      'o CT-e anterior é do tomador (mesma base do CNPJ, ou o CPF)',
      [`${NT}G026`, '944'],
    );
  }
  if (a.nfeParciais?.length === 0) {
    ctx.issues.regra(`${caminho}.nfeParciais`, 'campo_obrigatorio', 'a prestação parcial informa as NF-e', [
      `${NT}G033`,
      '946',
    ]);
  }
  return clean({
    chCTe: lida.chave,
    tpPrest: a.nfeParciais === undefined ? '1' : '2',
    infNFeTranspParcial: lista(a.nfeParciais)?.map((c, n) => ({
      chNFe: conferirChave(ctx, c, `${caminho}.nfeParciais[${n}]`, NFE_PARCIAL, vistas.parcial, emissao).chave,
    })),
  });
}

/** `infNFe` ou `infDocAnt`, conforme o tipo do serviço. */
function montarDocumentos(
  ctx: Ctx,
  p: PrestacaoDoSimplificado,
  caminho: string,
  normal: boolean,
  tomador: Doc | undefined,
  vistas: Vistas,
  emissao: Emissao,
): Obj {
  const [nfe, cteAnteriores] = [lista(p.nfe), lista(p.cteAnteriores)];
  if (normal && nfe === undefined) {
    ctx.issues.regra(`${caminho}.nfe`, 'campo_obrigatorio', 'o serviço normal informa as NF-e transportadas', [
      `${NT}G015`,
      '941',
    ]);
  }
  if (!normal && cteAnteriores === undefined) {
    ctx.issues.regra(
      `${caminho}.cteAnteriores`,
      'campo_obrigatorio',
      'a subcontratação e o redespacho informam os CT-e anteriores',
      [`${NT}G016`, '942'],
    );
  }
  if (nfe !== undefined && cteAnteriores !== undefined) {
    ctx.issues.add(caminho, 'combinacao_invalida', 'informe as NF-e ou os CT-e anteriores, não os dois');
  }
  return clean({
    infNFe: nfe?.map((d, n) => {
      const onde = `${caminho}.nfe[${n}]`;
      return clean({
        chNFe: conferirChave(ctx, d.chave, `${onde}.chave`, NFE, vistas.nfe, emissao).chave,
        PIN: d.PIN,
        dPrev: d.dPrev === undefined ? undefined : ctx.data(d.dPrev, `${onde}.dPrev`),
        ...unidades(ctx, d, onde),
      });
    }),
    infDocAnt: cteAnteriores?.map((a, n) =>
      montarAnterior(ctx, a, `${caminho}.cteAnteriores[${n}]`, tomador, vistas, emissao),
    ),
  });
}

interface ValoresDaPrestacao {
  readonly vPrest: Decimal;
  readonly vPrestLiq: Decimal | undefined;
  readonly vRec: Decimal | undefined;
  readonly componentes: readonly { readonly xNome: string; readonly vComp: Decimal }[];
}

function lerValores(ctx: Ctx, p: PrestacaoDoSimplificado, caminho: string): ValoresDaPrestacao {
  const componentes = (p.componentes ?? []).map((c, n) => ({
    xNome: c.xNome,
    vComp: ctx.req(c.vComp, `${caminho}.componentes[${n}].vComp`, D1302),
  }));
  if (p.vPrest === undefined && componentes.length === 0) {
    ctx.issues.add(`${caminho}.vPrest`, 'campo_obrigatorio', 'informe o valor da prestação ou os componentes');
  }
  const soma = componentes.reduce((s, c) => s.add(c.vComp), Decimal.ZERO);
  return {
    vPrest: ctx.num(p.vPrest, `${caminho}.vPrest`, D1302) ?? soma,
    vPrestLiq: ctx.num(p.vPrestLiq, `${caminho}.vPrestLiq`, D1302),
    vRec: ctx.num(p.vRec, `${caminho}.vRec`, D1302),
    componentes,
  };
}

const somar = <T>(itens: readonly T[], valor: (item: T) => Decimal | string | undefined): Decimal =>
  itens.reduce((s, item) => {
    const v = valor(item);
    return v === undefined ? s : s.add(typeof v === 'string' ? Decimal.parse(v) : v);
  }, Decimal.ZERO);

/** `IBSCBSTot`: a soma do que os itens declaram (348 a 359, 305 e 306, e 1110 a 1112 no Simples Nacional). */
function totalDoIbsCbs(tributos: readonly TTribCTe[]): Obj | undefined {
  if (tributos.length === 0) return undefined;
  const total = (valor: (t: TTribCTe) => string | undefined): string => formatarDecimal(somar(tributos, valor), D1302);
  const tem = (grupo: 'gTribSN' | 'gEstornoCred'): boolean => tributos.some((t) => t[grupo] !== undefined);
  return clean({
    vBCIBSCBS: total((t) => t.gIBSCBS?.vBC),
    gIBS: {
      gIBSUF: {
        vDif: total((t) => t.gIBSCBS?.gIBSUF.gDif?.vDif),
        vDevTrib: total((t) => t.gIBSCBS?.gIBSUF.gDevTrib?.vDevTrib),
        vIBSUF: total((t) => t.gIBSCBS?.gIBSUF.vIBSUF),
      },
      gIBSMun: {
        vDif: total((t) => t.gIBSCBS?.gIBSMun.gDif?.vDif),
        vDevTrib: total((t) => t.gIBSCBS?.gIBSMun.gDevTrib?.vDevTrib),
        vIBSMun: total((t) => t.gIBSCBS?.gIBSMun.vIBSMun),
      },
      vIBS: total((t) => t.gIBSCBS?.vIBS),
    },
    gCBS: {
      vDif: total((t) => t.gIBSCBS?.gCBS.gDif?.vDif),
      vDevTrib: total((t) => t.gIBSCBS?.gCBS.gDevTrib?.vDevTrib),
      vCBS: total((t) => t.gIBSCBS?.gCBS.vCBS),
    },
    gTribSN: tem('gTribSN')
      ? { vIBSSN: total((t) => t.gTribSN?.gIBSSN?.vIBSSN), vCBSSN: total((t) => t.gTribSN?.gCBSSN?.vCBSSN) }
      : undefined,
    gEstornoCred: tem('gEstornoCred')
      ? {
          vIBSEstCred: total((t) => t.gEstornoCred?.vIBSEstCred),
          vCBSEstCred: total((t) => t.gEstornoCred?.vCBSEstCred),
        }
      : undefined,
  });
}

/** `det` e `total`, com os valores de cada prestação e a soma deles. */
function montarValores(
  ctx: Ctx,
  itens: readonly {
    readonly base: Obj;
    readonly valores: ValoresDaPrestacao;
    readonly ib: IbsCbsMontado | undefined;
  }[],
  { somaTributos, totalConhecido }: { readonly somaTributos: boolean; readonly totalConhecido: boolean },
): { readonly det: readonly Obj[]; readonly total: Obj } {
  const texto = (v: Decimal | undefined): string | undefined =>
    v === undefined ? undefined : formatarDecimal(v, D1302);
  const completos = itens.map(({ base, valores, ib }) => {
    const vTot = somaTributos && ib !== undefined ? valores.vPrest.add(ib.tributos) : valores.vPrest;
    return { base, valores, ib, vTot, vRec: valores.vRec ?? vTot };
  });
  const [vTPrest, vTotDFe] = [somar(completos, (i) => i.valores.vPrest), somar(completos, (i) => i.vTot)];
  const vTRec = somar(completos, (i) => i.vRec);
  if (totalConhecido && vTRec.cmp(vTotDFe) > 0) {
    const mensagem = 'a soma dos valores a receber passa do total do documento';
    ctx.issues.regra('prestacoes', 'valor_divergente', mensagem, [`${NT}G043`, '531']);
  }
  const temLiquido = completos.some((i) => i.valores.vPrestLiq !== undefined);
  const temIbsCbs = completos.some((i) => i.ib !== undefined);
  return {
    det: completos.map(({ base, valores, ib, vRec }) =>
      clean({
        ...base,
        vPrest: texto(valores.vPrest),
        vPrestLiq: texto(valores.vPrestLiq),
        vRec: texto(vRec),
        Comp: lista(valores.componentes)?.map((c) => ({ xNome: c.xNome, vComp: texto(c.vComp) })),
        IBSCBS: ib?.grupo,
      }),
    ),
    total: clean({
      vTPrest: texto(vTPrest),
      vTPrestLiq: temLiquido ? texto(somar(completos, (i) => i.valores.vPrestLiq)) : undefined,
      vTRec: texto(vTRec),
      IBSCBSTot: totalDoIbsCbs(
        completos.flatMap(({ ib }) => (ib === undefined ? [] : [ib.grupo as unknown as TTribCTe])),
      ),
      vTotDFe: temIbsCbs ? texto(vTotDFe) : undefined,
    }),
  };
}

/** Quem reaproveita o `impostos` do CT-e normal traz o `ibsCbs` dentro, que os tipos só barram num literal. */
function conferirIbsCbsNosImpostos(ctx: Ctx, impostos: object): void {
  if (!('ibsCbs' in impostos) || impostos.ibsCbs === undefined) return;
  const mensagem = 'no CT-e Simplificado, o IBS e a CBS vão em cada item de prestacoes, no ibsCbs dele';
  ctx.issues.add('impostos.ibsCbs', 'combinacao_invalida', mensagem);
}

/**
 * IBS e CBS só em parte das prestações. O CT-e sem nenhum passa, porque a exigência ainda não tem data em produção
 * (NT 2026.002, item 2), mas o parcial sairia com o `IBSCBSTot` de só uma parte. Devolve se havia parcial.
 */
function conferirIbsCbsParcial(ctx: Ctx, { emitente, prestacoes }: DadosCteSimplificado): boolean {
  if (emitente.CRT !== '3' || prestacoes.every((p) => p.ibsCbs === undefined)) return false;
  for (const [n, p] of prestacoes.entries()) {
    if (p.ibsCbs !== undefined) continue;
    const mensagem = 'informe o IBS e a CBS em todas as prestações, ou em nenhuma';
    ctx.issues.regra(`prestacoes[${n}].ibsCbs`, 'campo_obrigatorio', mensagem, ['NT 2026.002', '310']);
  }
  return prestacoes.some((p) => p.ibsCbs === undefined);
}

/** Monta o CT-e Simplificado. Devolve as ocorrências, todas de uma vez, em vez do documento quando alguma regra falha. */
export async function montarCteSimplificado(
  dados: DadosCteSimplificado,
  opcoes: MontarCteOpcoes,
): Promise<ResultadoMontagemCteSimplificado> {
  const entrada = semNulos(dados);
  const ctx = new Ctx(regraDoSimplificado);
  const { issues } = ctx;
  const falha = (): ResultadoMontagemCteSimplificado => ({ ok: false, ocorrencias: issues.list });
  if (!conferirOQueSeLe(entrada, issues, LIDOS_NO_SIMPLIFICADO)) return falha();
  const tpServ = entrada.tpServ ?? '0';
  if (!['0', '1', '2'].includes(tpServ)) {
    issues.add('tpServ', 'campo_invalido', 'tipo de serviço de 0 a 2');
    return falha();
  }
  const modal = modalDoGrupo(ctx, entrada, MODAIS_ACEITOS);
  if (modal === undefined) return falha();
  const { ufInicio, ufFim, prestacoes } = entrada;
  const ufs = { inicio: ctx.uf(ufInicio, 'ufInicio'), fim: ctx.uf(ufFim, 'ufFim') };
  conferirCfop(ctx, entrada.CFOP, [ufInicio, ufFim, entrada.emitente.endereco.UF]);
  const abertura = abrirMontagem(ctx, entrada, opcoes);
  if (abertura === undefined) return falha();
  const { emitente, homologacao, dhEmi, tpEmis } = abertura;
  const numeroDoEmitente = numeroDoDocumento(emitente.doc);
  const tpCTe = entrada.substituicao === undefined ? '5' : '6';
  conferirFinalidadeNaContingencia(ctx, tpCTe, tpEmis);
  const pagamento = montarPagamento(ctx, entrada, abertura);

  const tomador = montarTomadorDoSimplificado(ctx, entrada.tomador, homologacao);
  const emissao: Emissao = {
    interestadual: ufInicio !== ufFim,
    mes: abertura.mes,
    repeteOutro: entrada.multaJuros !== undefined,
  };
  const { prestacoes: maximo } = doSimplificado.limites;
  if (prestacoes.length === 0) {
    issues.add('prestacoes', 'campo_obrigatorio', 'informe ao menos uma prestação');
  } else if (prestacoes.length > maximo) {
    issues.add('prestacoes', 'campo_invalido', `no máximo ${maximo} prestações (tem ${prestacoes.length})`);
  }
  const vistas: Vistas = { nfe: new Map(), cte: new Map(), parcial: new Map() };
  const itens = prestacoes.map((p, n) => {
    const caminho = `prestacoes[${n}]`;
    if (ufs.inicio) ctx.municipio({ cMun: p.inicio.cMun, UF: ufInicio }, `${caminho}.inicio`, ['G180', '456']);
    if (ufs.fim) ctx.municipio({ cMun: p.fim.cMun, UF: ufFim }, `${caminho}.fim`, ['G182', '414']);
    return {
      caminho,
      valores: lerValores(ctx, p, caminho),
      base: {
        nItem: String(n + 1),
        cMunIni: p.inicio.cMun,
        xMunIni: p.inicio.xMun,
        cMunFim: p.fim.cMun,
        xMunFim: p.fim.xMun,
        ...montarDocumentos(ctx, p, caminho, tpServ === '0', tomador.doc, vistas, emissao),
      },
    };
  });
  const parcial = conferirIbsCbsParcial(ctx, entrada);
  const tributos = await montarIbsCbs(
    {
      ctx,
      modelo: 57,
      emitente: entrada.emitente,
      documentos: { emitente: emitente.doc, tomador: tomador.doc },
      municipioDoTomador: tomador.cMun,
      tempo: opcoes.tempo,
      deslocamentoMin: abertura.deslocamentoMin,
      itens: prestacoes.map((p, n) => ({
        ib: p.ibsCbs,
        caminho: `prestacoes[${n}].ibsCbs`,
        vPrest: itens[n]?.valores.vPrest ?? Decimal.ZERO,
        locais: [
          { cMun: p.fim.cMun, UF: ufFim },
          { cMun: p.inicio.cMun, UF: ufInicio },
        ],
      })),
    },
    opcoes.ibsCbs ?? {},
  );
  const somaTributos = dhEmi.slice(0, 4) > ibsCbs.totalSemIbsCbsAte;
  const { det, total } = montarValores(
    ctx,
    itens.map((i, n) => ({ ...i, ib: tributos.itens[n] })),
    // Com o IBS e a CBS errados ou faltando, o total que os soma é desconhecido.
    { somaTributos, totalConhecido: !somaTributos || (tributos.conhecidos && !parcial) },
  );
  conferirIbsCbsNosImpostos(ctx, entrada.impostos);
  const { icms, icmsUfFim, vTotTrib, infAdFisco } = entrada.impostos;
  const respTec = entrada.respTec ?? opcoes.respTec;
  if (entrada.carga.vCarga === undefined) issues.add('carga.vCarga', 'campo_obrigatorio', 'campo obrigatório');
  const grupos = {
    compl: entrada.complemento === undefined ? undefined : montarComplemento(ctx, entrada.complemento),
    emit: emitente.grupo,
    toma: tomador.grupo,
    infCarga: montarCarga(ctx, entrada.carga),
    det,
    infModal: montarModal(ctx, modal, entrada, { atores: {}, tomador }, numeroDoEmitente, emissao),
    cobr: montarCobranca(ctx, entrada.cobranca),
    infCteSub: montarSubstituicao(ctx, entrada, numeroDoEmitente, emissao),
    imp: clean({
      ICMS: montarIcms(ctx, icms, 'impostos.icms'),
      vTotTrib: ctx.texto(vTotTrib, 'impostos.vTotTrib', D1302),
      infAdFisco,
      ICMSUFFim: icmsUfFim === undefined ? undefined : montarIcmsUfFim(ctx, icmsUfFim, 'impostos.icmsUfFim'),
    }),
    total,
    autXML: lista(montarAutorizados(ctx, entrada.autXML, [tomador.doc])),
    infRespTec: respTec === undefined ? undefined : montarRespTec(ctx, respTec),
  };
  const substituidos = homologacao ? ['tomador.xNome'] : [];
  conferirTextosDaEntrada(entrada, InfCte as ComplexType, issues, substituidos, CAMPOS_DO_SIMPLIFICADO);
  const fechado = fecharMontagem<TCTeSimp_infCte>(ctx, abertura, {
    raiz: 'CTeSimp',
    tipo: InfCte as ComplexType,
    ide: { ...pagamento, tpCTe, modal: MODAIS[modal].codigo, tpServ, UFIni: ufInicio, UFFim: ufFim },
    grupos,
  });
  return fechado === undefined ? falha() : { ok: true, valor: { ...fechado, schema } };
}
