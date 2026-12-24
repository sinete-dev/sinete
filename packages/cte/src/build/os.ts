/**
 * Montagem do CT-e OS (modelo 67): transporte de pessoas, de valores e excesso de bagagem, com as regras do grupo H do Anexo
 * I do MOC. O que o leiaute tem igual ao do CT-e vem das mesmas funções, com a regra do grupo G trocada pela do H
 * (`data/regras-os.json`).
 */

import type { Ocorrencia } from '@sinete/core';
import { ehUf } from '@sinete/core';
import { conferirPercurso } from '@sinete/mdfe';
import type { ComplexType, DescricaoModuloSchema } from '@sinete/schemas';
import ibsCbs from '../data/ibs-cbs.json' with { type: 'json' };
import regras from '../data/regras.json' with { type: 'json' };
import doOs from '../data/regras-os.json' with { type: 'json' };
import { D1104, D1302, Decimal, formatarDecimal } from '../decimal.ts';
import type { RegraMoc } from '../issues.ts';
import type {
  DadosCteOs,
  DadosCteOsNormal,
  DocumentoReferenciado,
  GtveRelacionada,
  ModalOs,
  RodoviarioOs,
  TipoDeServicoOs,
  TributosFederais,
} from '../model.ts';
import type { TCTeOS_infCte } from '../schemas/os/4.00.ts';
import { TCTeOS_infCte as InfCte, schema } from '../schemas/os/4.00.ts';
import { formatarDh } from '../time.ts';
import { lerValores, montarPrestacao } from './build.ts';
import type { Abertura, Fechado, MontarCteOpcoes } from './comum.ts';
import {
  abrirMontagem,
  conferirCfopDeTransporte,
  fecharMontagem,
  montarAutorizados,
  montarCobranca,
  montarComplemento,
  montarRespTec,
} from './comum.ts';
import type { Doc, Obj } from './contexto.ts';
import { Ctx, clean, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao, TipoDeChave } from './documentos.ts';
import { conferirChave } from './documentos.ts';
import type { TpCTe } from './finalidade.ts';
import {
  conferirFinalidadeNaContingencia,
  mesmoEmitente,
  montarComplementados,
  montarSubstituicao,
  tpCTeDaEntrada,
} from './finalidade.ts';
import { montarIbsCbs } from './ibscbs.ts';
import { montarIcms, montarIcmsUfFim } from './icms.ts';
import { MODAIS } from './modal.ts';
import { conferirOQueSeLe, falta, LIDOS_NO_OS, LIDOS_NO_OS_COMPLEMENTAR, semNulos } from './obrigatorios.ts';
import { montarPagamento } from './pagamento.ts';
import { montarTomadorDoOs } from './participantes.ts';
import { CAMPOS_DO_OS, conferirTextosDaEntrada } from './textos.ts';

/** CT-e OS montado: `<CTeOS>` sem `infCTeSupl` e sem assinatura, validado contra o schema. */
export interface CteOsMontado extends Fechado<TCTeOS_infCte> {
  readonly schema: DescricaoModuloSchema;
}

export type ResultadoMontagemCteOs =
  | { readonly ok: true; readonly valor: CteOsMontado }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

const PESSOAS = '6';
const VALORES = '7';
const BAGAGEM = '8';
const SERVICOS: readonly string[] = [PESSOAS, VALORES, BAGAGEM] satisfies readonly TipoDeServicoOs[];
const MODAIS_DO_OS: readonly string[] = [
  'rodoviario',
  'aereo',
  'aquaviario',
  'ferroviario',
] satisfies readonly ModalOs[];
const TROCAS: Readonly<Record<string, readonly string[]>> = doOs.regras;
const TOLERANCIA_GTVE: Decimal = Decimal.parse(doOs.gtve.tolerancia);

/** Campos que o CT-e OS complementar não leva. */
const SO_DO_NORMAL: readonly string[] = [
  'servico',
  'documentos',
  'seguros',
  'rodoviario',
  'substituicao',
  'cteCancelado',
  'cobranca',
  'gtve',
] satisfies readonly (keyof DadosCteOsNormal)[];

/** A regra do grupo G vira a do H. A que não tem correspondente vale igual nos dois. */
function regraDoOs(regra: RegraMoc): RegraMoc {
  const [nome, cStat] = Object.hasOwn(TROCAS, regra[1]) ? (TROCAS[regra[1]] ?? []) : [];
  return nome === undefined || cStat === undefined ? regra : [nome, cStat];
}

const meses: number = regras.chaveAntiga.meses;
/** Nem o BP-e nem o CT-e cancelado têm regra de repetição: cada chave é conferida sozinha. */
const BPE: TipoDeChave = {
  mod: '63',
  nome: 'BP-e',
  invalida: ['H029', '891'],
  antiga: { regra: ['H029a', '934'], meses },
  repetida: ['H029', '891'],
};
const CANCELADO: TipoDeChave = {
  mod: '67',
  nome: 'CT-e cancelado',
  invalida: ['H038', '856'],
  antiga: { regra: ['H038a', '935'], meses },
  repetida: ['H038', '856'],
};
const GTVE: TipoDeChave = {
  mod: '64',
  nome: 'GTV-e',
  invalida: ['H046', '882'],
  antiga: { regra: ['H046a', '936'], meses },
  repetida: ['H051', '887'],
};

/** O que os grupos do CT-e OS normal precisam além da entrada. */
interface Contexto {
  readonly ctx: Ctx;
  readonly modal: ModalOs;
  readonly tpCTe: TpCTe;
  readonly abertura: Abertura;
  readonly emitente: string | undefined;
  readonly emissao: Emissao;
  /** Sem valor quando o da entrada já tem ocorrência. */
  readonly vTPrest: Decimal | undefined;
}

/** Uma chave relacionada, que tem de ser do emitente deste CT-e. */
function chaveDoEmitente(
  { ctx, emitente, emissao }: Contexto,
  chave: string,
  caminho: string,
  tipo: TipoDeChave,
  deOutro: RegraMoc,
  vistas: Map<string, string> = new Map(),
): string {
  const lida = conferirChave(ctx, chave, caminho, tipo, vistas, emissao);
  if (!mesmoEmitente(lida.emitente, emitente)) {
    ctx.issues.regra(caminho, 'chave_invalida', `a chave de ${tipo.nome} é de outro emitente`, deOutro);
  }
  return lida.chave;
}

const ufValida = (uf: string): boolean => uf === 'EX' || ehUf(uf);

/** Locais, percurso e tomador que cada tipo de serviço exige. */
function conferirServico(ctx: Ctx, entrada: DadosCteOs, modal: ModalOs): void {
  const { tpServ, inicio, fim, percurso = [] } = entrada;
  const exigir = (campo: 'inicio' | 'fim' | 'tomador', mensagem: string, regra: RegraMoc): void => {
    if (entrada[campo] === undefined) ctx.issues.regra(campo, 'campo_obrigatorio', mensagem, regra);
  };
  if (tpServ === PESSOAS) {
    exigir('inicio', 'o transporte de pessoas informa a UF e o município de início', ['H019', '751']);
    exigir('fim', 'o transporte de pessoas informa a UF e o município de fim', ['H019', '751']);
  }
  if (tpServ === VALORES) {
    exigir('fim', 'o transporte de valores informa a UF e o município de fim', ['H020a', '380']);
  }
  if (tpServ !== BAGAGEM) {
    exigir('tomador', 'o transporte de pessoas e o de valores informam o tomador', ['H022', '757']);
  }
  const validas = percurso.map((uf, n) => ctx.uf(uf, `percurso[${n}]`)).every(Boolean);
  // A UF inválida já tem ocorrência própria.
  if (inicio === undefined || fim === undefined || !validas || !(ufValida(inicio.UF) && ufValida(fim.UF))) return;
  // Em branco, só é erro no rodoviário de pessoas (H021). Preenchido, a ordem vale para todos.
  if (percurso.length === 0 && !(tpServ === PESSOAS && modal === 'rodoviario')) return;
  const trecho = conferirPercurso(inicio.UF, percurso, fim.UF);
  if (trecho !== undefined) {
    ctx.issues.regra(
      'percurso',
      'combinacao_invalida',
      `${trecho.de} e ${trecho.para} não fazem divisa: informe as UFs entre elas, na ordem da viagem`,
      ['H021', '753'],
    );
  }
}

function montarDocumento(c: Contexto, d: DocumentoReferenciado, caminho: string): Obj {
  if (d.chave !== undefined) {
    return { chBPe: chaveDoEmitente(c, d.chave, `${caminho}.chave`, BPE, ['H035', '897']) };
  }
  if (d.nDoc === undefined) {
    c.ctx.issues.add(`${caminho}.nDoc`, 'campo_obrigatorio', 'informe o número do documento ou a chave do BP-e');
  }
  return clean({
    nDoc: d.nDoc,
    serie: d.serie,
    subserie: d.subserie,
    dEmi: c.ctx.data(d.dEmi, `${caminho}.dEmi`),
    vDoc: c.ctx.texto(d.vDoc, `${caminho}.vDoc`, D1302),
  });
}

/** `dhViagem`, exigida no fretamento eventual e, no CT-e normal, posterior à emissão. */
function montarFretamento(
  { ctx, tpCTe, abertura, emissao }: Contexto,
  f: NonNullable<RodoviarioOs['fretamento']>,
): Obj {
  const caminho = 'rodoviario.fretamento.dhViagem';
  const { dhViagem } = f;
  if (dhViagem === undefined) {
    if (f.tpFretamento === '1') {
      ctx.issues.regra(caminho, 'campo_obrigatorio', 'o fretamento eventual informa a data e a hora da viagem', [
        'H026',
        '837',
      ]);
    }
    return { tpFretamento: f.tpFretamento };
  }
  if (Number.isNaN(dhViagem.getTime())) {
    ctx.issues.add(caminho, 'campo_invalido', 'data inválida');
    return { tpFretamento: f.tpFretamento };
  }
  if (tpCTe === '0' && !emissao.repeteOutro && dhViagem.getTime() <= abertura.emissao.getTime()) {
    ctx.issues.regra(caminho, 'campo_invalido', 'a viagem é posterior à emissão', ['H027', '838']);
  }
  return { tpFretamento: f.tpFretamento, dhViagem: formatarDh(dhViagem, abertura.deslocamentoMin) };
}

/** A autorização da ANTT ou a estadual, que se excluem. */
function autorizacao(ctx: Ctx, a: { readonly TAF?: string; readonly NroRegEstadual?: string }, caminho: string): Obj {
  if ((a.TAF === undefined) === (a.NroRegEstadual === undefined)) {
    ctx.issues.add(caminho, 'combinacao_invalida', 'informe o TAF ou o NroRegEstadual, um só');
  }
  return clean({ TAF: a.TAF, NroRegEstadual: a.NroRegEstadual });
}

/** A autorização que a viagem de pessoas pede: a estadual dentro da UF, e a da ANTT entre UFs. */
function conferirAutorizacao({ ctx }: Contexto, r: RodoviarioOs, inicio: string, fim: string): void {
  // A do exterior não tem regra, e a inválida já tem ocorrência própria.
  if (!(ehUf(inicio) && ehUf(fim))) return;
  const [campo, mensagem, regra]: readonly ['TAF' | 'NroRegEstadual', string, RegraMoc] =
    inicio === fim
      ? ['NroRegEstadual', 'a viagem dentro da UF informa o registro estadual', ['H023', '839']]
      : ['TAF', 'a viagem entre UFs informa o termo de autorização de fretamento', ['H024', '840']];
  if (r[campo] === undefined) ctx.issues.regra(`rodoviario.${campo}`, 'campo_obrigatorio', mensagem, regra);
}

function montarRodoviario(c: Contexto, r: RodoviarioOs, entrada: DadosCteOsNormal): Obj {
  const { ctx } = c;
  const { veiculo: v, fretamento } = r;
  if (entrada.tpServ === PESSOAS) {
    if (entrada.inicio !== undefined && entrada.fim !== undefined) {
      conferirAutorizacao(c, r, entrada.inicio.UF, entrada.fim.UF);
    }
    if (fretamento === undefined) {
      ctx.issues.regra('rodoviario.fretamento', 'campo_obrigatorio', 'o transporte de pessoas informa o fretamento', [
        'H025',
        '841',
      ]);
    }
  }
  const p = v?.proprietario;
  const onde = 'rodoviario.veiculo.proprietario';
  if (v?.UF !== undefined) ctx.uf(v.UF, 'rodoviario.veiculo.UF');
  const ufDoDono = p?.UF !== undefined && ctx.uf(p.UF, `${onde}.UF`);
  if (p !== undefined && (p.IE === undefined) !== (p.UF === undefined)) {
    const campo = p.IE === undefined ? 'IE' : 'UF';
    ctx.issues.add(`${onde}.${campo}`, 'campo_obrigatorio', 'a inscrição e a UF do proprietário vão juntas');
  }
  // Nenhuma regra do MOC cobre esta IE: a ocorrência sai com o código do validador.
  const ie = p?.IE !== undefined && ufDoDono ? ctx.ie(p.IE, p.UF, `${onde}.IE`, undefined, true) : p?.IE;
  return clean({
    ...autorizacao(ctx, r, 'rodoviario'),
    veic:
      v === undefined
        ? undefined
        : clean({
            placa: v.placa,
            RENAVAM: v.RENAVAM,
            prop:
              p === undefined
                ? undefined
                : clean({
                    ...ctx.doc(p, onde),
                    ...autorizacao(ctx, p, onde),
                    xNome: p.xNome,
                    IE: ie,
                    UF: p.UF,
                    tpProp: p.tpProp,
                  }),
            UF: v.UF,
          }),
    infFretamento: fretamento === undefined ? undefined : montarFretamento(c, fretamento),
  });
}

/** `infModal`: só o rodoviário de pessoas e de bagagem leva, e neles é obrigatório. */
function montarModalDoOs(c: Contexto, entrada: DadosCteOsNormal): Obj | undefined {
  const { rodoviario } = entrada;
  const leva = c.modal === 'rodoviario' && entrada.tpServ !== VALORES;
  if (leva && rodoviario === undefined) {
    c.ctx.issues.regra('rodoviario', 'campo_obrigatorio', 'informe os dados do transporte rodoviário', ['H015', '798']);
  }
  if (!leva && rodoviario !== undefined) {
    c.ctx.issues.regra(
      'rodoviario',
      'combinacao_invalida',
      'o transporte de valores e os modais que não são o rodoviário não levam este grupo',
      ['H018', '829'],
    );
  }
  if (!leva || rodoviario === undefined) return undefined;
  return { versaoModal: '4.00', rodoOS: montarRodoviario(c, rodoviario, entrada) };
}

function montarGtve(c: Contexto, entrada: DadosCteOsNormal): Obj[] | undefined {
  const { ctx, vTPrest } = c;
  const gtve: readonly GtveRelacionada[] = entrada.gtve ?? [];
  if (entrada.tpServ !== VALORES) {
    if (gtve.length > 0) {
      ctx.issues.regra('gtve', 'combinacao_invalida', 'só o transporte de valores relaciona GTV-e', ['H045', '881']);
    }
    return undefined;
  }
  if (gtve.length === 0) {
    ctx.issues.regra('gtve', 'campo_obrigatorio', 'o transporte de valores relaciona as GTV-e', ['H045a', '927']);
    return undefined;
  }
  const vistas = new Map<string, string>();
  const antes = ctx.issues.list.length;
  let soma = Decimal.ZERO;
  const grupos = gtve.map((g, n) => {
    const caminho = `gtve[${n}]`;
    if (g.componentes.length === 0) {
      ctx.issues.add(`${caminho}.componentes`, 'campo_obrigatorio', 'informe ao menos um componente do valor');
    }
    return {
      chCTe: chaveDoEmitente(c, g.chave, `${caminho}.chave`, GTVE, ['H050', '886'], vistas),
      Comp: g.componentes.map((x, i) => {
        const onde = `${caminho}.componentes[${i}]`;
        if (x.tpComp === '6' && x.xComp === undefined) {
          ctx.issues.regra(`${onde}.xComp`, 'campo_obrigatorio', 'o componente "outros" informa o nome', [
            'H052',
            '898',
          ]);
        }
        const vComp = ctx.req(x.vComp, `${onde}.vComp`, D1302);
        soma = soma.add(vComp);
        return clean({ tpComp: x.tpComp, vComp: formatarDecimal(vComp, D1302), xComp: x.xComp });
      }),
    };
  });
  // Com erro num componente ou no valor da prestação, a comparação não quer dizer nada.
  if (vTPrest === undefined || ctx.issues.list.length > antes) return grupos;
  const d = soma.sub(vTPrest);
  if ((d.isNegative() ? d.neg() : d).cmp(TOLERANCIA_GTVE) > 0) {
    ctx.issues.regra(
      'gtve',
      'valor_divergente',
      `a soma dos componentes das GTV-e (${formatarDecimal(soma, D1302)}) não é o valor da prestação`,
      ['H053', '899'],
    );
  }
  return grupos;
}

function montarNormal(c: Contexto, entrada: DadosCteOsNormal): Obj {
  const { ctx } = c;
  const { tpServ, servico, documentos, cteCancelado } = entrada;
  if (tpServ === BAGAGEM && lista(documentos) === undefined) {
    ctx.issues.regra('documentos', 'campo_obrigatorio', 'o excesso de bagagem informa os documentos referenciados', [
      'H028',
      '754',
    ]);
  }
  if (tpServ === PESSOAS && cteCancelado !== undefined) {
    ctx.issues.regra('cteCancelado', 'combinacao_invalida', 'o transporte de pessoas não referencia CT-e cancelado', [
      'H037',
      '815',
    ]);
  }
  return clean({
    infServico: clean({
      xDescServ: servico.xDescServ,
      infQ: servico.qCarga === undefined ? undefined : { qCarga: ctx.texto(servico.qCarga, 'servico.qCarga', D1104) },
    }),
    infDocRef: lista(documentos)?.map((d, n) => montarDocumento(c, d, `documentos[${n}]`)),
    seg: lista(entrada.seguros)?.map((s) => clean({ respSeg: s.respSeg, xSeg: s.xSeg, nApol: s.nApol })),
    infModal: montarModalDoOs(c, entrada),
    infCteSub: montarSubstituicao(ctx, entrada, c.emitente, c.emissao, '67'),
    refCTeCanc:
      cteCancelado === undefined || tpServ === PESSOAS
        ? undefined
        : chaveDoEmitente(c, cteCancelado, 'cteCancelado', CANCELADO, ['H042', '827']),
    cobr: montarCobranca(ctx, entrada.cobranca),
    infGTVe: montarGtve(c, entrada),
  });
}

function montarFederais(ctx: Ctx, f: TributosFederais | undefined, exigeInss: boolean): Obj | undefined {
  if (exigeInss && f?.vINSS === undefined) {
    ctx.issues.regra(
      'impostos.federais.vINSS',
      'campo_obrigatorio',
      'o transporte de pessoas para pessoa jurídica informa o INSS',
      ['H057', '760'],
    );
  }
  if (f === undefined) return undefined;
  const valor = (campo: keyof TributosFederais): string | undefined =>
    ctx.texto(f[campo], `impostos.federais.${campo}`, D1302);
  const grupo = clean({
    vPIS: valor('vPIS'),
    vCOFINS: valor('vCOFINS'),
    vIR: valor('vIR'),
    vINSS: valor('vINSS'),
    vCSLL: valor('vCSLL'),
  });
  return Object.keys(grupo).length === 0 ? undefined : grupo;
}

/**
 * Locais que decidem a alíquota do IBS e da CBS. No transporte de pessoas, e no excesso de bagagem que o acompanha, o início
 * (LC 214/2025, art. 11, VI). No de valores, o fim (NT 2025.001, item 14). Com `ibsCbs` e sem nenhum dos dois, falta dado.
 */
function locaisDaOperacao(ctx: Ctx, entrada: DadosCteOs): readonly DadosCteOs['inicio'][] {
  const { inicio, fim, tpServ } = entrada;
  const preferido = tpServ === VALORES ? 'fim' : 'inicio';
  if (entrada.impostos.ibsCbs !== undefined && tpServ === BAGAGEM && inicio === undefined) {
    ctx.issues.add('inicio', 'campo_obrigatorio', 'o IBS e a CBS dependem do município de início');
  }
  return preferido === 'fim' ? [fim, inicio] : [inicio, fim];
}

/** Monta o CT-e OS. Devolve as ocorrências, todas de uma vez, em vez do documento quando alguma regra falha. */
export async function montarCteOs(dados: DadosCteOs, opcoes: MontarCteOpcoes): Promise<ResultadoMontagemCteOs> {
  const entrada = semNulos(dados);
  const ctx = new Ctx(regraDoOs);
  const { issues } = ctx;
  const falha = (): ResultadoMontagemCteOs => ({ ok: false, ocorrencias: issues.list });
  const lidos = entrada.complementados === undefined ? LIDOS_NO_OS : LIDOS_NO_OS_COMPLEMENTAR;
  if (!conferirOQueSeLe(entrada, issues, lidos)) return falha();
  const { tpServ, modal = 'rodoviario', inicio, fim, impostos } = entrada;
  if (!SERVICOS.includes(tpServ)) issues.add('tpServ', 'campo_invalido', 'tipo de serviço de 6 a 8');
  if (!MODAIS_DO_OS.includes(modal)) {
    issues.add('modal', 'campo_invalido', `modal do CT-e OS: ${MODAIS_DO_OS.join(', ')}`);
  }
  if (issues.list.length > 0) return falha();
  if (inicio !== undefined) ctx.municipio(inicio, 'inicio', ['G180', '456']);
  if (fim !== undefined) ctx.municipio(fim, 'fim', ['G182', '414']);
  // No leiaute do OS o nome do município é opcional por si só, e o grupo sairia só com o código.
  if (inicio !== undefined && inicio.xMun === undefined) falta(issues, 'inicio.xMun');
  if (fim !== undefined && fim.xMun === undefined) falta(issues, 'fim.xMun');
  conferirCfopDeTransporte(ctx, entrada.CFOP);
  conferirServico(ctx, entrada, modal);
  const abertura = abrirMontagem(ctx, entrada, opcoes, '67');
  if (abertura === undefined) return falha();
  const { emitente, dhEmi, tpEmis } = abertura;
  const numeroDoEmitente = numeroDoDocumento(emitente.doc);
  const tpCTe = tpCTeDaEntrada(entrada);
  conferirFinalidadeNaContingencia(ctx, tpCTe, tpEmis);
  const pagamento = montarPagamento(ctx, entrada, abertura);

  const tomador = entrada.tomador === undefined ? undefined : montarTomadorDoOs(ctx, entrada.tomador);
  const docDoTomador: Doc | undefined = tomador?.doc;
  const antes = issues.list.length;
  const valores = lerValores(ctx, entrada);
  const valoresLidos = issues.list.length === antes;
  const tributos = await montarIbsCbs(
    {
      ctx,
      modelo: 67,
      emitente: entrada.emitente,
      documentos: { emitente: emitente.doc, tomador: docDoTomador },
      municipioDoTomador: tomador?.cMun,
      tempo: opcoes.tempo,
      deslocamentoMin: abertura.deslocamentoMin,
      itens: [
        {
          ib: impostos.ibsCbs,
          caminho: 'impostos.ibsCbs',
          vPrest: valores.vTPrest,
          locais: locaisDaOperacao(ctx, entrada),
        },
      ],
    },
    opcoes.ibsCbs ?? {},
  );
  const [ib] = tributos.itens;
  const somaTributos = dhEmi.slice(0, 4) > ibsCbs.totalSemIbsCbsAte;
  const vTotDFe = valores.vTPrest.add(ib !== undefined && somaTributos ? ib.tributos : Decimal.ZERO);
  if ((impostos.icms.CST as string) === '60') {
    issues.add('impostos.icms.CST', 'campo_invalido', 'o ICMS do CT-e OS não tem a CST 60');
  }
  const respTec = entrada.respTec ?? opcoes.respTec;
  const emissao: Emissao = {
    interestadual: inicio?.UF !== fim?.UF,
    mes: abertura.mes,
    repeteOutro: entrada.multaJuros !== undefined,
  };
  const contexto: Contexto = {
    ctx,
    modal,
    tpCTe,
    abertura,
    emitente: numeroDoEmitente,
    emissao,
    vTPrest: valoresLidos ? valores.vTPrest : undefined,
  };
  const { icmsUfFim } = impostos;
  const grupos = {
    compl: entrada.complemento === undefined ? undefined : montarComplemento(ctx, entrada.complemento),
    emit: emitente.grupo,
    toma: tomador?.grupo,
    vPrest: montarPrestacao(ctx, entrada, valores, vTotDFe, {
      dhEmi,
      totalConhecido: !somaTributos || tributos.conhecidos,
    }),
    imp: clean({
      ICMS: montarIcms(ctx, impostos.icms, 'impostos.icms'),
      vTotTrib: ctx.texto(impostos.vTotTrib, 'impostos.vTotTrib', D1302),
      infAdFisco: impostos.infAdFisco,
      ICMSUFFim: icmsUfFim === undefined ? undefined : montarIcmsUfFim(ctx, icmsUfFim, 'impostos.icmsUfFim'),
      infTribFed: montarFederais(
        ctx,
        impostos.federais,
        tpServ === PESSOAS && docDoTomador !== undefined && 'CNPJ' in docDoTomador,
      ),
      IBSCBS: ib?.grupo,
      vTotDFe: ib === undefined ? undefined : formatarDecimal(vTotDFe, D1302),
    }),
    ...(entrada.complementados === undefined
      ? { infCTeNorm: montarNormal(contexto, entrada) }
      : {
          infCteComp: montarComplementados(
            ctx,
            entrada,
            { modelo: '67', modal, soDoNormal: SO_DO_NORMAL },
            numeroDoEmitente,
            emissao,
          ),
        }),
    autXML: lista(montarAutorizados(ctx, entrada.autXML, [docDoTomador])),
    infRespTec: respTec === undefined ? undefined : montarRespTec(ctx, respTec),
  };
  conferirTextosDaEntrada(entrada, InfCte as ComplexType, issues, [], CAMPOS_DO_OS);
  const fechado = fecharMontagem<TCTeOS_infCte>(ctx, abertura, {
    raiz: 'CTeOS',
    tipo: InfCte as ComplexType,
    ide: clean({
      ...pagamento,
      tpCTe,
      modal: MODAIS[modal].codigo,
      tpServ,
      indIEToma: entrada.tomador?.indIEToma ?? '9',
      cMunIni: inicio?.cMun,
      xMunIni: inicio?.xMun,
      UFIni: inicio?.UF,
      cMunFim: fim?.cMun,
      xMunFim: fim?.xMun,
      UFFim: fim?.UF,
      infPercurso: lista(entrada.percurso)?.map((UFPer) => ({ UFPer })),
    }),
    grupos,
  });
  return fechado === undefined ? falha() : { ok: true, valor: { ...fechado, schema } };
}
