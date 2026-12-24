/**
 * Regras de validação da NT 2025.002-RTC v1.61 (item 7, grupos UB e W, mais a B25.1-30) que dá para conferir sem banco de dados da
 * SEFAZ: presença e vedação de grupos pelos indicadores de CST, cClassTrib e cCredPres, fórmulas de valores com a
 * tolerância da NT, alíquotas por ano de emissão, compatibilidade com o tipo de nota de débito e crédito e somas dos
 * totais. Cada regra tem o id da NT, o cStat de rejeição, os modelos, a implantação por ambiente e a fonte.
 *
 * As tabelas (indicadores, reduções, vigências) vêm do `@sinete/ibs-cbs-dados` na data do fato gerador; as tabelas próprias
 * da NT (tipo de nota x cClassTrib, alíquotas por ano, áreas incentivadas) estão em `data/nt2025002.json`.
 */
import type { RegimeDaVirada } from '@sinete/core';
import { dataDoRegime, PERIODO_DA_VIRADA, regimeNaData } from '@sinete/core';
import type { ConteudoTributario, RegistroClassTrib, RegistroCst, RegistroTratamento } from '@sinete/ibs-cbs-dados';
import type { ProvedorDeAliquotas } from '../aliquotas/index.ts';
import monofasiaData from '../calcular/data/monofasia.json' with { type: 'json' };
import { REDISTRIBUICAO_NA_NOMINAL } from '../calcular/govpurchase.ts';
import type { DataIso, GCBS, GIBSCBSMono, GIBSMun, GIBSUF, GRed, IBSCBS } from '../calcular/index.ts';
import { DECLARACAO_DE_PAGAMENTO, Decimal, enteDe } from '../calcular/index.ts';
import { formaNoDia, valorMonofasico } from '../calcular/monofasia.ts';
import misturaData from './data/mistura.json' with { type: 'json' };
import ntData from './data/nt2025002.json' with { type: 'json' };
import type {
  Ambiente,
  Ativacao,
  DescricaoDaRegra,
  DocumentoDasRegras,
  ItemDasRegras,
  NaoImplementada,
  TabelasNt,
} from './types.ts';

/** Contexto de uma validação. */
export interface ContextoDaRegra {
  readonly documento: DocumentoDasRegras;
  /** Tabelas na data do fato gerador. */
  readonly conteudo: ConteudoTributario;
  /** Data civil de emissão. */
  readonly emissao: DataIso;
  readonly ambiente: Ambiente;
  /** Aplica o texto mais novo de cada regra, sem olhar a data de emissão. */
  readonly ignorarAtivacao?: boolean;
  readonly aliquotas?: ProvedorDeAliquotas;
  /** Regime de 01/01 a 28/02/2027 com que a nota foi calculada. */
  readonly regimeDaVirada?: RegimeDaVirada;
  /** Data civil do fato gerador. Decide a alíquota da operação do período emitida depois dele. */
  readonly dataDoFato?: DataIso;
}

export type Relatar = (item: number | undefined, message: string) => void;

export interface Regra extends DescricaoDaRegra {
  conferir(contexto: ContextoDaRegra, relatar: Relatar): void;
}

/** Tabelas da NT embarcadas neste pacote. */
export const TABELAS_NT: TabelasNt = ntData as TabelasNt;
const nt: TabelasNt = TABELAS_NT;

const SRC = 'NT 2025.002 v1.61';
const V130: Ativacao = { homologacao: '2025-10-29', producao: '2025-11-10' };
const V130B: Ativacao = { homologacao: '2025-11-24', producao: '2026-02-02' };
const V140: Ativacao = { homologacao: '2026-07-01', producao: '2026-08-03' };
/** Grupos e totais da monofasia no leiaute da v1.50. No anterior, os valores ficavam em outro lugar do item. */
const LEIAUTE_MONOFASICO = /^(UB(8[5-9]|9\d|10[0-4])|W5(8|9[a-d]?)-)/;
/** v1.50: leiaute reformulado da tributação monofásica. */
const V150: Ativacao = { homologacao: '2026-09-01', producao: '2026-11-03' };
const V151: Ativacao = { homologacao: '2026-09-01', producao: '2026-10-05' };
const V160: Ativacao = { homologacao: '2026-12-07', producao: '2026-12-14' };
const V160_LOTE2: Ativacao = { homologacao: '2027-02-22', producao: '2027-03-22' };
const V160_LOTE3: Ativacao = { homologacao: '2027-03-29', producao: '2027-04-26' };
/** "Imediato" no cronograma: a data de publicação da v1.61. */
const V161: Ativacao = { homologacao: '2026-12-09', producao: '2026-12-09' };

/** Totais do `gTribSN`, da NT 2026.005 v1.01 (página 10). A data de homologação é o limite do cronograma ("até 26/10/2026"). */
const DO_SIMPLES: readonly string[] = ['W59h-10', 'W59h-20', 'W59i-10', 'W59j-10'];
const SRC_SIMPLES = 'NT 2026.005 v1.01';
const SIMPLES: Ativacao = { homologacao: '2026-10-26', producao: '2026-12-14' };

/** Regras que a NT removeu: a implantação original e o último dia em que valeram. */
const REMOVIDAS: Readonly<Record<string, Ativacao>> = {
  'UB62a-10': { ...V140, fim: { homologacao: '2026-12-08', producao: '2026-12-08' } },
  'UB63-10': { ...V140, fim: { homologacao: '2026-12-08', producao: '2026-12-08' } },
  'W35-10': { ...V130, fim: { homologacao: '2026-12-06', producao: '2026-12-13' } },
};

/** Implantação por regra, pelo cronograma da NT (versão em que a regra entrou ou mudou pela última vez). */
const ACTIVATION: Readonly<Record<string, Ativacao>> = {
  ...Object.fromEntries(
    ['UB112-20', 'UB112-30', 'UB116-20', 'UB116-30', 'UB120-10', 'UB120-20', 'UB122-10', 'UB123-20', 'UB125-10']
      .concat(['UB126-10', 'UB127-20', 'UB129-10', 'UB130-10', 'UB131-10', 'UB131-30', 'UB131-40', 'UB131-50'])
      .concat(['UB132-10', 'W59f-10', 'W59g-10'])
      .map((id) => [id, V130B]),
  ),
  ...Object.fromEntries(
    ['UB14-60', 'UB14-70', 'UB14-80', 'UB24-10', 'UB43-10', 'UB62-10', 'UB66a-10', 'UB66c-10', 'UB82a-10']
      .concat(['UB123-10', 'UB127-10', 'UB133-10'])
      .map((id) => [id, V140]),
  ),
  ...Object.fromEntries(
    ['UB13-20', 'UB13-30', 'UB18-10', 'UB22-10', 'UB22-20', 'UB26-20', 'UB37-10', 'UB40-10', 'UB40-20', 'UB45-10']
      .concat([
        'UB45-20',
        'UB56-10',
        'UB56-20',
        'UB59-10',
        'UB59-20',
        'UB64-10',
        'UB64-20',
        'UB66a-20',
        'UB82a-30',
        'UB112-10',
      ])
      .concat(['UB116-10', 'UB131-20'])
      .map((id) => [id, V151]),
  ),
  ...Object.fromEntries(
    ['B25.1-30', 'UB16a-10', 'UB66e-10', 'UB95a-20', 'UB100-10', 'UB122a-05'].map((id) => [id, V160]),
  ),
  'UB122-12': V161,
  ...Object.fromEntries(DO_SIMPLES.map((id) => [id, SIMPLES])),
  ...Object.fromEntries(
    ['UB16a-20', 'UB16a-30', 'UB16b-10', 'UB16c-10', 'UB56a-10', 'UB56a-20', 'UB118a-20', 'UB118a-30', 'UB118a-40']
      .concat(['UB91c-10', 'UB91e-10', 'UB92c-10', 'UB101c-10', 'UB102c-10', 'UB122a-10'])
      .concat(['UB89a-10', 'UB94a-10', 'UB99a-10', 'UB104a-10'])
      .map((id) => [id, V160_LOTE2]),
  ),
  ...Object.fromEntries(
    ['UB18-20', 'UB37-20', 'UB118a-10', 'UB122-20', 'UB122-30', 'UB122-40', 'UB122a-20'].map((id) => [id, V160_LOTE3]),
  ),
  ...REMOVIDAS,
};

/** O texto que a NT mudou em `mudanca` já vale para a emissão; antes disso a regra segue o texto anterior. */
function emVigor(ctx: ContextoDaRegra, mudanca: Ativacao): boolean {
  return ctx.ignorarAtivacao === true || mudanca[ctx.ambiente] <= ctx.emissao;
}

/**
 * UB12-10: desde quando o grupo IBSCBS é obrigatório, por CRT. A data é a da obrigação legal (Ato Conjunto RFB/CGIBS
 * nº 4/2026, art. 1º, com o § 1º na redação dos Atos nº 7 e nº 27/2026), e não a da rejeição: em produção, a NT 2025.002 traz a regra como
 * "implementação futura" desde a v1.51, que riscou as datas de 03/08/2026 (CRT 3) e 04/01/2027 (Simples Nacional). O
 * Simples começa em 01/03/2027 para quem não optou pelo regime regular do IBS e da CBS, e em 01/01/2027 para quem optou. O
 * CRT é o mesmo nos dois, e quem os separa é o `tpRegimeIBSCBS`. O MEI (CRT 4) fica de fora: não deve informar o grupo (NT 2026.005 v1.01, item 2.3).
 */
const UB12_ACTIVATION: readonly Ativacao[] = [
  { homologacao: '2026-07-01', producao: '2026-08-03', crt: [3] },
  { homologacao: '2027-01-01', producao: '2027-01-01', crt: [1, 2], regimeRegular: true },
  { homologacao: '2027-03-01', producao: '2027-03-01', crt: [1, 2], regimeRegular: false },
];

function activationOf(id: string): readonly Ativacao[] {
  if (id === 'UB12-10') return UB12_ACTIVATION;
  return [ACTIVATION[id] ?? (LEIAUTE_MONOFASICO.test(id) ? V150 : V130)];
}

const ZERO: Decimal = Decimal.ZERO;
const HUNDRED: Decimal = Decimal.HUNDRED;

function dec(value: string | undefined | null): Decimal {
  return value !== undefined && value !== null && Decimal.isDecimalText(value) ? Decimal.parse(value) : ZERO;
}

function near(a: Decimal, b: Decimal, tol: string): boolean {
  const d = a.sub(b);
  return (d.isNegative() ? d.neg() : d).cmp(Decimal.parse(tol)) <= 0;
}

function sumOf(values: readonly (string | undefined)[]): Decimal {
  return values.reduce((acc, v) => acc.add(dec(v)), ZERO);
}

interface Refs {
  readonly cst: RegistroCst | undefined;
  readonly ct: RegistroClassTrib | undefined;
  readonly treatment: RegistroTratamento | undefined;
}

function refs(ctx: ContextoDaRegra, ib: IBSCBS): Refs {
  const cst = ctx.conteudo.cst(ib.CST);
  const ct = ctx.conteudo.classTrib(ib.cClassTrib);
  const treatment = ct ? ctx.conteudo.tratamento(ct) : undefined;
  return { cst, ct, treatment };
}

function withIbscbs(ctx: ContextoDaRegra, fn: (it: ItemDasRegras, ib: IBSCBS, r: Refs) => void): void {
  for (const it of ctx.documento.itens) if (it.IBSCBS) fn(it, it.IBSCBS, refs(ctx, it.IBSCBS));
}

function needsRegular(r: Refs): boolean {
  return r.ct?.grupos.gTribRegular === 'obrigatorio' || r.treatment?.indicadores.exigeGrupoTribRegular === true;
}

/** Exceção comum às regras de alíquota por ano (UB18-10, UB37-10, UB56-10, UB56-20). */
function rateRuleExempt(doc: DocumentoDasRegras): boolean {
  return doc.finNFe === 4 || ['03', '04', '06'].includes(doc.tpNFCredito ?? '');
}

/** CRT 2 fora do regime regular do IBS e da CBS: a NT não confere a alíquota da CBS (UB56-10 e UB56-20, exceção 4 da v1.60). */
function sublimiteSemRegimeRegular(ctx: ContextoDaRegra): boolean {
  return ctx.documento.crt === 2 && ctx.documento.tpRegimeIBSCBS === undefined && emVigor(ctx, V160);
}

/** Emissão de 2026 em homologação, que desde a v1.60 aceita também as alíquotas de 2027, para testes. */
function aceitaAliquotasDe2027(ctx: ContextoDaRegra): boolean {
  return ctx.ambiente === 'homologacao' && ctx.emissao.startsWith('2026-') && emVigor(ctx, V160);
}

/** Exceção 2 da UB18-10, da UB37-10 e da UB56-20 na v1.61, mais larga que a da v1.52. */
function rateRuleExempt161(ctx: ContextoDaRegra): boolean {
  const doc = ctx.documento;
  if (!emVigor(ctx, V160)) return rateRuleExempt(doc);
  return (
    doc.finNFe === 4 ||
    doc.finNFe === 2 ||
    ['01', '03', '04', '06'].includes(doc.tpNFCredito ?? '') ||
    ['04', '09'].includes(doc.tpNFDebito ?? '')
  );
}

/**
 * Ente contratante quando a nota é de compra governamental com a redistribuição do art. 473 na alíquota nominal: emissão
 * em 2027 ou 2028 e tpEnteGov de 1 a 4 (UB18-10, UB18-20, UB37-10, UB37-20 e exceção 6 da UB56-20).
 */
function enteDaNominal(ctx: ContextoDaRegra): ReturnType<typeof enteDe> | undefined {
  const tp = ctx.documento.gCompraGov?.tpEnteGov;
  const { inicio, fim, entes } = REDISTRIBUICAO_NA_NOMINAL;
  const data = dataDaAliquota(ctx, 'CBS');
  if (tp === undefined || data < inicio || data > fim) return undefined;
  return entes.includes(tp) ? enteDe(tp) : undefined;
}

/**
 * Data que decide a alíquota do tributo: a de emissão, no regime de 01/01 a 28/02/2027 escolhido. A operação do período
 * emitida a partir de 01/03 foi calculada pelo regime, e é por ele que se confere. A recusa da NT, que só olha a emissão,
 * sai em `recusasPelaNt`. A nota emitida no período para operação posterior a ele também foi calculada sem o regime, e fica
 * com o ano da emissão. A data devolvida já traz o regime aplicado.
 */
function dataDaAliquota(ctx: ContextoDaRegra, tributo: 'CBS' | 'IBS'): DataIso {
  const fato = ctx.dataDoFato;
  if (fato !== undefined && fato > PERIODO_DA_VIRADA.fim && regimeNaData(ctx.emissao) !== undefined) return ctx.emissao;
  if (fato !== undefined && fato < ctx.emissao && regimeNaData(ctx.emissao) === undefined) {
    const doFato = dataDoRegime(fato, tributo, ctx.regimeDaVirada);
    if (doFato !== fato) return doFato;
  }
  return dataDoRegime(ctx.emissao, tributo, ctx.regimeDaVirada);
}

function anoDoRegime(ctx: ContextoDaRegra, tributo: 'CBS' | 'IBS'): number {
  return Number(dataDaAliquota(ctx, tributo).slice(0, 4));
}

function rule(
  id: string,
  cStat: string,
  title: string,
  modelos: readonly (55 | 65)[],
  check: Regra['conferir'],
  note?: string,
): Regra {
  return {
    id,
    cStat,
    titulo: title,
    modelos,
    ativacao: activationOf(id),
    fonte: `${DO_SIMPLES.includes(id) ? SRC_SIMPLES : SRC}, ${id}`,
    ...(note === undefined ? {} : { nota: note }),
    conferir: check,
  };
}

const BOTH = [55, 65] as const;
const NFE = [55] as const;

// ---------- regras por ente (UB17 IBS UF, UB36 IBS Mun, UB55 CBS) ----------

type EnteGroup = GIBSUF | GIBSMun | GCBS;

interface EnteSpec {
  readonly key: 'IBSUF' | 'IBSMun' | 'CBS';
  readonly label: string;
  readonly get: (ib: IBSCBS) => GIBSUF | GIBSMun | GCBS | undefined;
  readonly p: (g: GIBSUF | GIBSMun | GCBS) => string;
  readonly v: (g: GIBSUF | GIBSMun | GCBS) => string;
  readonly difForbidden: readonly [string, string];
  readonly difRequired: readonly [string, string];
  readonly vDif: readonly [string, string];
  readonly redForbidden: readonly [string, string];
  readonly redRequired: readonly [string, string];
  readonly redValid: readonly [string, string];
  readonly efet: readonly [string, string];
  readonly value: readonly [string, string];
  /** Redução da base do tributo (`gRedBC`, UB16b e UB16c). */
  readonly vRedBC: 'vRedBCIBS' | 'vRedBCCBS';
}

const ENTES: readonly EnteSpec[] = [
  {
    key: 'IBSUF',
    label: 'IBS da UF',
    get: (ib: IBSCBS): EnteGroup | undefined => ib.gIBSCBS?.gIBSUF,
    p: (g: EnteGroup): string => (g as GIBSUF).pIBSUF,
    v: (g: EnteGroup): string => (g as GIBSUF).vIBSUF,
    difForbidden: ['UB22-10', '1029'],
    difRequired: ['UB22-20', '1030'],
    vDif: ['UB23-10', '1031'],
    redForbidden: ['UB26-10', '1032'],
    redRequired: ['UB26-20', '1033'],
    redValid: ['UB27-10', '1034'],
    efet: ['UB28-10', '1035'],
    value: ['UB35-10', '1041'],
    vRedBC: 'vRedBCIBS',
  },
  {
    key: 'IBSMun',
    label: 'IBS do Município',
    get: (ib: IBSCBS): EnteGroup | undefined => ib.gIBSCBS?.gIBSMun,
    p: (g: EnteGroup): string => (g as GIBSMun).pIBSMun,
    v: (g: EnteGroup): string => (g as GIBSMun).vIBSMun,
    difForbidden: ['UB40-20', '1083'],
    difRequired: ['UB40-10', '1044'],
    vDif: ['UB42-10', '1045'],
    redForbidden: ['UB45-10', '1007'],
    redRequired: ['UB45-20', '1074'],
    redValid: ['UB46-10', '1046'],
    efet: ['UB47-10', '1047'],
    value: ['UB54-10', '1052'],
    vRedBC: 'vRedBCIBS',
  },
  {
    key: 'CBS',
    label: 'CBS',
    get: (ib: IBSCBS): EnteGroup | undefined => ib.gIBSCBS?.gCBS,
    p: (g: EnteGroup): string => (g as GCBS).pCBS,
    v: (g: EnteGroup): string => (g as GCBS).vCBS,
    difForbidden: ['UB59-20', '1090'],
    difRequired: ['UB59-10', '1061'],
    vDif: ['UB61-10', '1062'],
    redForbidden: ['UB64-10', '1028'],
    redRequired: ['UB64-20', '1079'],
    redValid: ['UB65-10', '1063'],
    efet: ['UB66-10', '1064'],
    value: ['UB67-10', '1069'],
    vRedBC: 'vRedBCCBS',
  },
];

function effectiveRate(g: GIBSUF | GIBSMun | GCBS, e: EnteSpec): Decimal {
  const red = (g as { gRed?: GRed }).gRed;
  return red ? dec(red.pAliqEfet) : dec(e.p(g));
}

function enteRules(e: EnteSpec): Regra[] {
  const each = (
    ctx: ContextoDaRegra,
    fn: (it: ItemDasRegras, g: GIBSUF | GIBSMun | GCBS, ib: IBSCBS, r: Refs) => void,
  ): void =>
    withIbscbs(ctx, (it, ib, r) => {
      const g = e.get(ib);
      if (g) fn(it, g, ib, r);
    });
  const out: Regra[] = [
    rule(e.difForbidden[0], e.difForbidden[1], `CST veda diferimento do ${e.label}`, BOTH, (ctx, report) =>
      each(ctx, (it, g, ib, r) => {
        if (r.cst?.grupos.gDif === 'vedado' && (g as { gDif?: unknown }).gDif) {
          report(it.nItem, `CST ${ib.CST} não permite gDif no ${e.label}`);
        }
      }),
    ),
    rule(e.difRequired[0], e.difRequired[1], `CST exige diferimento do ${e.label}`, BOTH, (ctx, report) =>
      each(ctx, (it, g, ib, r) => {
        if (r.cst?.grupos.gDif === 'obrigatorio' && !(g as { gDif?: unknown }).gDif) {
          report(it.nItem, `CST ${ib.CST} exige gDif no ${e.label}`);
        }
      }),
    ),
    rule(e.vDif[0], e.vDif[1], `vDif do ${e.label} = vBC x alíquota x pDif`, BOTH, (ctx, report) =>
      each(ctx, (it, g, ib) => {
        const dif = (g as { gDif?: { pDif: string; vDif: string } }).gDif;
        if (!dif) return;
        const expected = dec(ib.gIBSCBS?.vBC).mul(effectiveRate(g, e)).mul(dec(dif.pDif)).div(HUNDRED).div(HUNDRED);
        if (!near(dec(dif.vDif), expected, '0.01')) {
          report(it.nItem, `vDif do ${e.label} ${dif.vDif}, calculado ${expected.toFixed(2)}`);
        }
      }),
    ),
    rule(e.redForbidden[0], e.redForbidden[1], `CST veda redução de alíquota do ${e.label}`, BOTH, (ctx, report) =>
      each(ctx, (it, g, ib, r) => {
        const red = (g as { gRed?: GRed }).gRed;
        if (r.cst?.grupos.gRed !== 'vedado' || !red) return;
        // Até a v1.53 a compra governamental só escapava com pRedAliq zero, que a UB27-10 e análogas seguem conferindo.
        if (ctx.documento.gCompraGov && (emVigor(ctx, V160) || dec(red.pRedAliq).isZero())) return;
        report(it.nItem, `CST ${ib.CST} não permite gRed no ${e.label}`);
      }),
    ),
    rule(
      e.redRequired[0],
      e.redRequired[1],
      `CST ou compra governamental exige redução de alíquota do ${e.label}`,
      BOTH,
      (ctx, report) =>
        each(ctx, (it, g, ib, r) => {
          const required = r.cst?.grupos.gRed === 'obrigatorio' || ctx.documento.gCompraGov !== undefined;
          if (required && !(g as { gRed?: GRed }).gRed) {
            report(
              it.nItem,
              `gRed do ${e.label} não informado (CST ${ib.CST}${ctx.documento.gCompraGov ? ', compra governamental' : ''})`,
            );
          }
        }),
    ),
    rule(e.redValid[0], e.redValid[1], `pRedAliq do ${e.label} válido para o cClassTrib`, BOTH, (ctx, report) =>
      each(ctx, (it, g, ib, r) => {
        const red = (g as { gRed?: GRed }).gRed;
        if (!red || !r.ct) return;
        if (r.cst?.grupos.gRed === 'obrigatorio') {
          const expected = dec(ctx.conteudo.reducao(r.ct, e.key));
          if (!dec(red.pRedAliq).eq(expected)) {
            report(
              it.nItem,
              `pRedAliq do ${e.label} ${red.pRedAliq}, a tabela dá ${expected.toString()} para ${ib.cClassTrib}`,
            );
          }
        } else if (r.cst?.grupos.gRed === 'vedado' && (!ctx.documento.gCompraGov || !dec(red.pRedAliq).isZero())) {
          report(it.nItem, `pRedAliq do ${e.label} ${red.pRedAliq} com CST ${ib.CST}, que veda redução`);
        }
      }),
    ),
    rule(
      e.efet[0],
      e.efet[1],
      `pAliqEfet do ${e.label} = alíquota x (1 - pRedAliq) x (1 - pRedutor)`,
      BOTH,
      (ctx, report) =>
        each(ctx, (it, g) => {
          const red = (g as { gRed?: GRed }).gRed;
          if (!red) return;
          let expected = dec(e.p(g))
            .mul(HUNDRED.sub(dec(red.pRedAliq)))
            .div(HUNDRED);
          if (ctx.documento.gCompraGov)
            expected = expected.mul(HUNDRED.sub(dec(ctx.documento.gCompraGov.pRedutor))).div(HUNDRED);
          if (!near(dec(red.pAliqEfet), expected.setScale(4), '0.0001')) {
            report(it.nItem, `pAliqEfet do ${e.label} ${red.pAliqEfet}, calculado ${expected.setScale(4).toString()}`);
          }
        }),
      'Em compra governamental de 2027 e 2028 a redistribuição do art. 473 da LC 214/2025 já vem na alíquota nominal (v1.61: UB18-20, UB37-20 e UB56-20, exceção 6). De 2029 em diante a NT ainda não trata a parte transferida da CBS, que o @sinete/ibs-cbs/calcular aplica à alíquota efetiva, como a Calculadora da RFB: a regra acusa esses casos.',
    ),
    rule(
      e.value[0],
      e.value[1],
      `v do ${e.label} = (vBC - redução da base) x alíquota - vDif - vDevTrib`,
      BOTH,
      (ctx, report) =>
        each(ctx, (it, g, ib) => {
          const vDif = dec((g as { gDif?: { vDif: string } }).gDif?.vDif);
          const vDev = dec((g as { gDevTrib?: { vDevTrib: string } }).gDevTrib?.vDevTrib);
          const base = dec(ib.gIBSCBS?.vBC).sub(dec(ib.gIBSCBS?.gRedBC?.[e.vRedBC]));
          const expected = base.mul(effectiveRate(g, e)).div(HUNDRED).sub(vDif).sub(vDev);
          if (!near(dec(e.v(g)), expected, '0.01')) {
            report(it.nItem, `valor do ${e.label} ${e.v(g)}, calculado ${expected.toFixed(2)}`);
          }
        }),
    ),
  ];
  return out;
}

// ---------- alíquotas por ano de emissão ----------

function rateByYear(year: number): (typeof nt.aliquotasPorAnoDeEmissao)[number] | undefined {
  return nt.aliquotasPorAnoDeEmissao.find((r) => r.inicio <= year && year <= r.fim);
}

function rateRule(id: string, cStat: string, e: EnteSpec, field: 'pIBSUF' | 'pIBSMun' | 'pCBS'): Regra {
  return rule(id, cStat, `alíquota do ${e.label} pelo ano de emissão`, BOTH, (ctx, report) => {
    if (field === 'pCBS' ? rateRuleExempt(ctx.documento) : rateRuleExempt161(ctx)) return;
    if (field !== 'pCBS' && enteDaNominal(ctx) !== undefined) return;
    if (field === 'pCBS' && sublimiteSemRegimeRegular(ctx)) return;
    const row = rateByYear(anoDoRegime(ctx, field === 'pCBS' ? 'CBS' : 'IBS'));
    const expected = row?.[field];
    if (expected === null || expected === undefined) return;
    const de2027 = aceitaAliquotasDe2027(ctx)
      ? field === 'pCBS'
        ? ctx.aliquotas?.referencia('2027-01-01', '2027').CBS.valor
        : rateByYear(2027)?.[field]
      : undefined;
    withIbscbs(ctx, (it, ib, r) => {
      const g = e.get(ib);
      if (!g) return;
      const p = dec(e.p(g));
      if (needsRegular(r)) {
        if (!p.isZero()) report(it.nItem, `${field} ${e.p(g)} com cClassTrib de tributação regular: deve ser zero`);
        return;
      }
      if (field === 'pCBS' && p.isZero() && (cbsZeroAllowed(ctx.documento, it) || ib.gIBSCBS?.gCBS.indTransicao408))
        return;
      if (de2027 !== undefined && de2027 !== null && p.eq(dec(de2027))) return;
      if (!p.eq(dec(expected))) report(it.nItem, `${field} ${e.p(g)}, esperado ${expected} (${row?.legal})`);
    });
  });
}

/** UB18-20 e UB37-20: o IBS dos dois entes vai inteiro para o contratante, e zero para os outros. */
function rateRuleCompraGov(id: string, cStat: string, e: EnteSpec, contratante: 'estado' | 'municipio'): Regra {
  return rule(id, cStat, `alíquota do ${e.label} na compra governamental de 2027 e 2028`, BOTH, (ctx, report) => {
    const ente = enteDaNominal(ctx);
    if (ente === undefined || rateRuleExempt161(ctx)) return;
    const row = rateByYear(anoDoRegime(ctx, 'IBS'));
    const vigente = ente === contratante ? dec(row?.pIBSUF).add(dec(row?.pIBSMun)) : ZERO;
    withIbscbs(ctx, (it, ib, r) => {
      const g = e.get(ib);
      if (!g) return;
      const expected = needsRegular(r) ? ZERO : vigente;
      if (!dec(e.p(g)).eq(expected)) {
        report(
          it.nItem,
          `alíquota do ${e.label} ${e.p(g)}, esperado ${expected.toString()} com tpEnteGov ${ctx.documento.gCompraGov?.tpEnteGov}`,
        );
      }
    });
  });
}

function sameIncentivizedArea(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  return nt.areasIncentivadas.some((z) => z.municipios.includes(a) && z.municipios.includes(b));
}

/** UB56-10, exceção 3: CBS zero entre emitente e destinatário da mesma área incentivada, fora dos NCM excluídos. */
function cbsZeroAllowed(doc: DocumentoDasRegras, it: ItemDasRegras): boolean {
  const ncm = it.ncm ?? '';
  const x = nt.ncmExcluidosDaCbsZero;
  const excluded = x.prefixos.some((p) => ncm.startsWith(p)) && !x.permitidoDentroDe.some((p) => ncm.startsWith(p));
  return ncm !== '' && !excluded && sameIncentivizedArea(doc.munEmitente, doc.munDestinatario);
}

const [UF, MUN, CBS] = ENTES as readonly [EnteSpec, EnteSpec, EnteSpec];

// ---------- catálogo ----------

function groupPresence(
  id: string,
  cStat: string,
  title: string,
  modelos: readonly (55 | 65)[],
  indicator: (r: Refs) => string | null | undefined,
  present: (ib: IBSCBS) => boolean,
  when: 'vedado' | 'obrigatorio',
  skip?: (ctx: ContextoDaRegra, ib: IBSCBS) => boolean,
): Regra {
  return rule(id, cStat, title, modelos, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (skip?.(ctx, ib)) return;
      const ind = indicator(r);
      if (when === 'vedado' && ind === 'vedado' && present(ib)) report(it.nItem, `${title}: informado indevidamente`);
      if (when === 'obrigatorio' && ind === 'obrigatorio' && !present(ib)) report(it.nItem, `${title}: não informado`);
    }),
  );
}

const perdaEmEstoque = (ctx: ContextoDaRegra): boolean => ctx.documento.tpNFDebito === '07';

/** Exceções da UB13-30: até a v1.53, só a perda em estoque. */
function semGrupoPrincipal(ctx: ContextoDaRegra): boolean {
  if (perdaEmEstoque(ctx)) return true;
  if (!emVigor(ctx, V160)) return false;
  const d = ctx.documento;
  return (
    d.finNFe === 4 ||
    ['03', '06'].includes(d.tpNFCredito ?? '') ||
    d.tpNFDebito === '09' ||
    (d.crt === 1 && d.tpRegimeIBSCBS === undefined)
  );
}

// ---------- monofasia (UB84) ----------

type GrupoMono = 'gMonoPadrao' | 'gMonoReten' | 'gMonoRet' | 'gpBioDiferenca';
type FormaMono = 'gIBSMonoAdRem' | 'gIBSMonoAdValorem' | 'gCBSMonoAdRem' | 'gCBSMonoAdValorem';
type CamposMono = Readonly<Record<string, string | undefined>>;

interface FormaMonoSpec {
  readonly forma: FormaMono;
  /** Falta e excesso de cada grupo: prefixo da regra (`-10` falta, `-20` excesso) e os dois cStat. */
  readonly grupos: readonly (readonly [GrupoMono, string, string, string])[];
  /** Contas: regra, cStat, grupo, campo do valor e os fatores. O percentual divide por 100. */
  readonly contas: readonly (readonly [string, string, GrupoMono, string, string, string])[];
}

const MONOFASIA: readonly FormaMonoSpec[] = [
  {
    forma: 'gIBSMonoAdRem',
    grupos: [
      ['gMonoPadrao', 'UB86', '1125', '1126'],
      ['gMonoReten', 'UB87', '1127', '1128'],
      ['gMonoRet', 'UB88', '1108', '1109'],
      ['gpBioDiferenca', 'UB89', '1224', '1225'],
    ],
    contas: [
      ['UB86c-10', '1221', 'gMonoPadrao', 'vIBSMono', 'qBCMono', 'adRemIBS'],
      ['UB87c-10', '1222', 'gMonoReten', 'vIBSMonoReten', 'qBCMonoReten', 'adRemIBSReten'],
    ],
  },
  {
    forma: 'gIBSMonoAdValorem',
    grupos: [
      ['gMonoPadrao', 'UB91', '1230', '1231'],
      ['gMonoReten', 'UB92', '1235', '1236'],
      ['gMonoRet', 'UB93', '1238', '1239'],
      ['gpBioDiferenca', 'UB94', '1241', '1242'],
    ],
    contas: [
      ['UB91c-10', '1232', 'gMonoPadrao', 'vIBSMonoUF', 'vBCMono', 'pAliqMonoUF'],
      ['UB91e-10', '1233', 'gMonoPadrao', 'vIBSMonoMun', 'vBCMono', 'pAliqMonoMun'],
      ['UB92c-10', '1237', 'gMonoReten', 'vIBSMonoReten', 'vBCMonoReten', 'pAliqMonoReten'],
    ],
  },
  {
    forma: 'gCBSMonoAdRem',
    grupos: [
      ['gMonoPadrao', 'UB96', '1247', '1248'],
      ['gMonoReten', 'UB97', '1250', '1251'],
      ['gMonoRet', 'UB98', '1253', '1254'],
      ['gpBioDiferenca', 'UB99', '1148', '1149'],
    ],
    contas: [
      ['UB96c-10', '1249', 'gMonoPadrao', 'vCBSMono', 'qBCMono', 'adRemCBS'],
      ['UB97c-10', '1252', 'gMonoReten', 'vCBSMonoReten', 'qBCMonoReten', 'adRemCBSReten'],
    ],
  },
  {
    forma: 'gCBSMonoAdValorem',
    grupos: [
      ['gMonoPadrao', 'UB101', '1260', '1261'],
      ['gMonoReten', 'UB102', '1263', '1264'],
      ['gMonoRet', 'UB103', '1266', '1267'],
      ['gpBioDiferenca', 'UB104', '1269', '1270'],
    ],
    contas: [
      ['UB101c-10', '1262', 'gMonoPadrao', 'vCBSMono', 'vBCMono', 'pAliqMonoCBS'],
      ['UB102c-10', '1265', 'gMonoReten', 'vCBSMonoReten', 'vBCMonoReten', 'pAliqMonoReten'],
    ],
  },
];

function comMonofasia(ctx: ContextoDaRegra, fn: (it: ItemDasRegras, mono: GIBSCBSMono, r: Refs) => void): void {
  withIbscbs(ctx, (it, ib, r) => {
    if (ib.gIBSCBSMono) fn(it, ib.gIBSCBSMono, r);
  });
}

/** O cClassTrib pede ao menos um grupo monofásico (UB85a-20, UB90-20, UB95a-20 e UB100-20). */
function pedeGrupoMono({ ct }: Refs): boolean {
  const g = ct?.grupos;
  return [g?.gMonoPadrao, g?.gMonoReten, g?.gMonoRet, g?.gpBioDiferenca].includes('obrigatorio');
}

/**
 * Exceções da UB95a-20 e da UB100-10: a nota que devolve, retorna ou complementa uma de antes de 2027 repete a forma dela.
 * Sem a data da referenciada no documento, a regra não acusa.
 */
function repeteFormaDe2026({ documento: d }: ContextoDaRegra): boolean {
  const segue = d.finNFe === 2 || d.finNFe === 4 || ['03', '06'].includes(d.tpNFCredito ?? '') || d.tpNFDebito === '09';
  return segue && (d.emissaoReferenciada === undefined || d.emissaoReferenciada < '2027-01-01');
}

/**
 * Percentual obrigatório de etanol anidro do produto no dia, pela tabela da IT 2025.004 (`pBioObrig`). `undefined` para
 * o produto que não está na tabela, que só tem gasolinas, e para dia anterior a ela.
 */
export function misturaObrigatoria(cProdANP: string, dia: DataIso): string | undefined {
  return misturaData.produtos
    .find((p) => p.cProdANP === cProdANP)
    ?.indices.find((i) => i.inicio <= dia && (i.fim === null || dia <= i.fim))?.pBioObrig;
}

/** Mistura do produto e a obrigatória no fato gerador. Sem `cProdANP`, `pBio` ou produto na tabela, não há o que conferir. */
function misturaDoItem(
  ctx: ContextoDaRegra,
  { combustivel }: ItemDasRegras,
): { readonly pBio: Decimal; readonly pBioObrig: Decimal } | undefined {
  if (combustivel?.pBio === undefined) return undefined;
  const obrig = misturaObrigatoria(combustivel.cProdANP, ctx.conteudo.dataDeReferencia);
  return obrig === undefined ? undefined : { pBio: dec(combustivel.pBio), pBioObrig: dec(obrig) };
}

/** De que lado da obrigatória fica a mistura do cClassTrib: 620004 acima, 620005 abaixo. */
function sentidoDaMistura(cClassTrib: string): string | undefined {
  return monofasiaData.diferencaDeMistura.find((d) => d.cClassTrib === cClassTrib)?.sentido;
}

/** UB14-30 e UB14-50: o cClassTrib da diferença de mistura contra o índice obrigatório do produto. */
function regraDoSentidoDaMistura(id: string, cStat: string, cClassTrib: string): Regra {
  const sentido = sentidoDaMistura(cClassTrib);
  return rule(id, cStat, `mistura ${sentido} da obrigatória no cClassTrib ${cClassTrib}`, NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const m = ib.cClassTrib === cClassTrib ? misturaDoItem(ctx, it) : undefined;
      if (m === undefined) return;
      if (!(sentido === 'acima' ? m.pBio.cmp(m.pBioObrig) > 0 : m.pBio.cmp(m.pBioObrig) < 0))
        report(
          it.nItem,
          `cClassTrib ${cClassTrib} é para mistura ${sentido} da obrigatória: pBio ${m.pBio}, obrigatório ${m.pBioObrig} para o produto ${it.combustivel?.cProdANP}`,
        );
    }),
  );
}

/** UB89a-10, UB94a-10, UB99a-10 e UB104a-10: a quantidade de biocombustível da diferença, em cada forma. */
function regraDaDiferencaDeMistura([id, cStat, forma]: readonly [string, string, FormaMono]): Regra {
  return rule(id, cStat, `qBCBioComb de ${forma} pela diferença de mistura`, BOTH, (ctx, report) =>
    comMonofasia(ctx, (it, mono) => {
      const informada = mono[forma]?.gpBioDiferenca?.qBCBioComb;
      const sentido = sentidoDaMistura(it.IBSCBS?.cClassTrib ?? '');
      const m = misturaDoItem(ctx, it);
      if (informada === undefined || sentido === undefined || m === undefined || it.qTrib === undefined) return;
      const dif = sentido === 'acima' ? m.pBio.sub(m.pBioObrig) : m.pBioObrig.sub(m.pBio);
      const esperada = dec(it.qTrib).mul(dif).div(HUNDRED.sub(m.pBioObrig));
      if (!near(dec(informada), esperada, '0.01'))
        report(
          it.nItem,
          `qBCBioComb ${informada}, calculada ${esperada.toFixed(4)} com pBio ${m.pBio} e obrigatório ${m.pBioObrig}`,
        );
    }),
  );
}

const DIFERENCAS_DE_MISTURA: readonly (readonly [string, string, FormaMono])[] = [
  ['UB89a-10', '1226', 'gIBSMonoAdRem'],
  ['UB94a-10', '1243', 'gIBSMonoAdValorem'],
  ['UB99a-10', '1256', 'gCBSMonoAdRem'],
  ['UB104a-10', '1271', 'gCBSMonoAdValorem'],
];

function regrasDaMonofasia(): Regra[] {
  const forma = (
    id: string,
    cStat: string,
    grupo: FormaMono,
    quando: 'vedado' | 'obrigatorio',
    fora?: (ctx: ContextoDaRegra, mono: GIBSCBSMono) => boolean,
  ): Regra => {
    const tributo = grupo.startsWith('gIBS') ? 'IBS' : 'CBS';
    const valor = grupo.endsWith('AdRem') ? 'ad_rem' : 'ad_valorem';
    const titulo =
      quando === 'vedado'
        ? `${grupo} fora dos anos em que o ${tributo} monofásico tem essa forma`
        : `${grupo} no ano em que o ${tributo} monofásico tem essa forma`;
    return rule(id, cStat, titulo, BOTH, (ctx, report) =>
      comMonofasia(ctx, (it, mono, r) => {
        if (fora?.(ctx, mono)) return;
        // Pelo regime de 01/01 a 28/02/2027, como a alíquota: a leitura da NT, que só olha a emissão, sai em `recusasPelaNt`.
        const doAno = formaNoDia(dataDaAliquota(ctx, tributo), tributo) === valor;
        const ano = anoDoRegime(ctx, tributo);
        if (quando === 'vedado' && !doAno && mono[grupo]) report(it.nItem, `${grupo} com ${tributo} de ${ano}`);
        if (quando === 'obrigatorio' && doAno && pedeGrupoMono(r) && !mono[grupo])
          report(it.nItem, `${grupo} não informado com ${tributo} de ${ano}`);
      }),
    );
  };
  const homologacao = (ctx: ContextoDaRegra): boolean => ctx.ambiente === 'homologacao';
  return [
    forma('UB85a-10', '1219', 'gIBSMonoAdRem', 'vedado'),
    forma('UB85a-20', '1220', 'gIBSMonoAdRem', 'obrigatorio'),
    forma('UB90-10', '1228', 'gIBSMonoAdValorem', 'vedado'),
    forma('UB90-20', '1229', 'gIBSMonoAdValorem', 'obrigatorio'),
    forma('UB95a-10', '1245', 'gCBSMonoAdRem', 'vedado', homologacao),
    forma('UB95a-20', '1246', 'gCBSMonoAdRem', 'obrigatorio', repeteFormaDe2026),
    forma('UB100-10', '1258', 'gCBSMonoAdValorem', 'vedado', repeteFormaDe2026),
    forma(
      'UB100-20',
      '1259',
      'gCBSMonoAdValorem',
      'obrigatorio',
      (ctx, mono) => homologacao(ctx) && mono.gCBSMonoAdRem !== undefined,
    ),
    ...MONOFASIA.flatMap(({ forma: f, grupos, contas }) => [
      ...grupos.flatMap(([g, id, falta, excesso]) =>
        (['obrigatorio', 'vedado'] as const).map((quando) =>
          rule(
            `${id}-${quando === 'obrigatorio' ? '10' : '20'}`,
            quando === 'obrigatorio' ? falta : excesso,
            `grupo ${f}/${g} ${quando === 'obrigatorio' ? 'exigido' : 'vedado'} pelo cClassTrib`,
            BOTH,
            (ctx, report) =>
              comMonofasia(ctx, (it, mono, { ct }) => {
                const forma = mono[f];
                if (forma === undefined || ct?.grupos[g] !== quando) return;
                if ((forma[g] === undefined) === (quando === 'obrigatorio'))
                  report(
                    it.nItem,
                    `${f}/${g} ${quando === 'obrigatorio' ? 'não informado' : 'informado indevidamente'}`,
                  );
              }),
          ),
        ),
      ),
      ...contas.map(([id, cStat, g, campo, q, a]) =>
        rule(id, cStat, `${campo} = ${q} x ${a}`, BOTH, (ctx, report) =>
          comMonofasia(ctx, (it, mono) => {
            const x = mono[f]?.[g] as CamposMono | undefined;
            if (x === undefined) return;
            const produto = dec(x[q]).mul(dec(x[a]));
            const esperado = a.startsWith('p') ? produto.div(HUNDRED) : produto;
            if (!near(dec(x[campo]), esperado, '0.01'))
              report(it.nItem, `${campo} ${x[campo]}, calculado ${esperado.toFixed(2)}`);
          }),
        ),
      ),
    ]),
    ...DIFERENCAS_DE_MISTURA.map(regraDaDiferencaDeMistura),
    rule('UB91f-10', '1234', 'vIBSMono = vIBSMonoUF + vIBSMonoMun', BOTH, (ctx, report) =>
      comMonofasia(ctx, (it, mono) => {
        const x = mono.gIBSMonoAdValorem?.gMonoPadrao;
        if (x === undefined) return;
        const esperado = dec(x.vIBSMonoUF).add(dec(x.vIBSMonoMun));
        if (!near(dec(x.vIBSMono), esperado, '0.01'))
          report(it.nItem, `vIBSMono ${x.vIBSMono}, soma de UF e município ${esperado.toFixed(2)}`);
      }),
    ),
  ];
}

export const REGRAS: readonly Regra[] = [
  rule('B25.1-30', '1289', 'tipo de nota de débito bloqueado', NFE, (ctx, report) => {
    const { finNFe, tpNFDebito } = ctx.documento;
    if (finNFe === 6 && ['03', '08'].includes(tpNFDebito ?? ''))
      report(undefined, `tpNFDebito ${tpNFDebito} bloqueado`);
  }),
  rule(
    'UB12-10',
    '1115',
    'grupo IBSCBS obrigatório no item',
    BOTH,
    (ctx, report) => {
      const d = ctx.documento;
      // Também com `ignorarAtivacao`, que não olha o CRT das janelas.
      if (d.crt === 4) return;
      if (
        (d.finNFe === 4 || d.finNFe === 2) &&
        d.emissaoReferenciada !== undefined &&
        d.emissaoReferenciada < '2027-01-01'
      )
        return;
      for (const it of d.itens)
        if (!it.IBSCBS && !it.combustivelMonofasico) report(it.nItem, 'grupo IBSCBS não informado');
    },
    'A data é a da obrigação de informar o grupo (Ato Conjunto RFB/CGIBS nº 4/2026, alterado pelos nº 7 e nº 27/2026): 03/08/2026 no regime normal e, no Simples Nacional, 01/03/2027 para quem não optou pelo regime regular e 01/01/2027 para quem optou (tpRegimeIBSCBS 1). A rejeição 1115 em produção é "implementação futura" na NT, sem data: a SEFAZ pode ligá-la depois.',
  ),
  rule('UB13-10', '1020', 'CST do IBS/CBS existente', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (!r.cst) report(it.nItem, `CST ${ib.CST} inexistente em ${ctx.conteudo.dataDeReferencia}`);
    }),
  ),
  groupPresence(
    'UB13-20',
    '1021',
    'grupo gIBSCBS',
    BOTH,
    (r) => r.cst?.grupos.gIBSCBS,
    (ib) => !!ib.gIBSCBS,
    'vedado',
  ),
  groupPresence(
    'UB13-30',
    '1022',
    'grupo gIBSCBS',
    BOTH,
    (r) => r.cst?.grupos.gIBSCBS,
    (ib) => !!ib.gIBSCBS,
    'obrigatorio',
    semGrupoPrincipal,
  ),
  groupPresence(
    'UB13-39',
    '1151',
    'grupo gIBSCBSMono',
    BOTH,
    (r) => r.cst?.grupos.gIBSCBSMono,
    (ib) => !!ib.gIBSCBSMono,
    'vedado',
  ),
  groupPresence(
    'UB13-44',
    '1131',
    'grupo gTransfCred',
    BOTH,
    (r) => r.cst?.grupos.gTransfCred,
    (ib) => !!ib.gTransfCred,
    'vedado',
  ),
  groupPresence(
    'UB13-45',
    '1132',
    'grupo gTransfCred',
    BOTH,
    (r) => r.cst?.grupos.gTransfCred,
    (ib) => !!ib.gTransfCred,
    'obrigatorio',
  ),
  rule('UB14-10', '1023', 'cClassTrib existente', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (!r.ct) report(it.nItem, `cClassTrib ${ib.cClassTrib} inexistente em ${ctx.conteudo.dataDeReferencia}`);
    }),
  ),
  rule('UB14-20', '1024', 'cClassTrib compatível com a CST', BOTH, (_ctx, report) =>
    withIbscbs(_ctx, (it, ib, r) => {
      if (r.ct && r.ct.cst !== ib.CST)
        report(it.nItem, `cClassTrib ${ib.cClassTrib} é da CST ${r.ct.cst}, não da ${ib.CST}`);
    }),
  ),
  rule('UB14-25', '1025', 'cClassTrib permitido no modelo', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (r.ct && !ctx.conteudo.permitidoEm(r.ct, ctx.documento.modelo)) {
        report(it.nItem, `cClassTrib ${ib.cClassTrib} não é permitido no modelo ${ctx.documento.modelo}`);
      }
    }),
  ),
  regraDoSentidoDaMistura('UB14-30', '1043', '620004'),
  regraDoSentidoDaMistura('UB14-50', '1059', '620005'),
  rule('UB14-60', '1202', 'cClassTrib compatível com o tipo de nota de débito ou crédito', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const row = nt.classTribPorTipoDeNota.find((x) => x.cClassTrib === ib.cClassTrib);
      if (!row) return;
      const ok =
        (row.tpNFDebito !== null && ctx.documento.tpNFDebito === row.tpNFDebito) ||
        (row.tpNFCredito !== null && ctx.documento.tpNFCredito === row.tpNFCredito);
      if (!ok) {
        report(
          it.nItem,
          `cClassTrib ${ib.cClassTrib} exige ${[row.tpNFDebito && `tpNFDebito ${row.tpNFDebito}`, row.tpNFCredito && `tpNFCredito ${row.tpNFCredito}`].filter(Boolean).join(' ou ')}`,
        );
      }
    }),
  ),
  rule('UB14-70', '1200', 'tipo de nota de débito compatível com o cClassTrib', NFE, (ctx, report) => {
    const row = nt.tpNFDebito.find((x) => x.codigo === ctx.documento.tpNFDebito);
    if (!row?.cClassTrib) return;
    const aceitos = [row.cClassTrib, ...(emVigor(ctx, V160) ? (row.outrosClassTrib ?? []) : [])];
    withIbscbs(ctx, (it, ib) => {
      if (!aceitos.includes(ib.cClassTrib))
        report(it.nItem, `tpNFDebito ${row.codigo} exige cClassTrib ${aceitos.join(' ou ')}`);
    });
  }),
  rule('UB14-80', '1201', 'tipo de nota de crédito compatível com o cClassTrib', NFE, (ctx, report) => {
    const row = nt.tpNFCredito.find((x) => x.codigo === ctx.documento.tpNFCredito);
    if (!row?.cClassTrib) return;
    withIbscbs(ctx, (it, ib) => {
      if (ib.cClassTrib !== row.cClassTrib)
        report(it.nItem, `tpNFCredito ${row.codigo} exige cClassTrib ${row.cClassTrib}`);
    });
  }),
  rule('UB16a-10', '1308', 'redução da base só em bem de capital usado', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS?.gRedBC && it.bemDeCapital === false) report(it.nItem, 'gRedBC sem indBemMovelUsado 2 ou 3');
    }),
  ),
  rule('UB16a-20', '1309', 'redução da base obrigatória em bem de capital usado', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS && !ib.gIBSCBS.gRedBC && it.bemDeCapital === true)
        report(it.nItem, 'indBemMovelUsado 2 ou 3 sem gRedBC');
    }),
  ),
  rule('UB16a-30', '1310', 'redução da base com valor', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS?.gRedBC;
      if (g && g.vRedBCIBS === undefined && g.vRedBCCBS === undefined)
        report(it.nItem, 'gRedBC sem vRedBCIBS e sem vRedBCCBS');
    }),
  ),
  ...(
    [
      ['UB16b-10', '1311', 'vRedBCIBS'],
      ['UB16c-10', '1312', 'vRedBCCBS'],
    ] as const
  ).map(([id, cStat, campo]) =>
    rule(id, cStat, `${campo} até a base de cálculo`, NFE, (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const v = ib.gIBSCBS?.gRedBC?.[campo];
        if (v !== undefined && dec(v).cmp(dec(ib.gIBSCBS?.vBC)) > 0)
          report(it.nItem, `${campo} ${v} maior que vBC ${ib.gIBSCBS?.vBC}`);
      }),
    ),
  ),
  rateRule('UB18-10', '1026', UF, 'pIBSUF'),
  rateRule('UB37-10', '1036', MUN, 'pIBSMun'),
  rateRule('UB56-10', '1037', CBS, 'pCBS'),
  rateRuleCompraGov('UB18-20', '1313', UF, 'estado'),
  rateRuleCompraGov('UB37-20', '1314', MUN, 'municipio'),
  rule(
    'UB56-20',
    '1037',
    'alíquota da CBS vigente a partir de 2027',
    BOTH,
    (ctx, report) => {
      if (anoDoRegime(ctx, 'CBS') < 2027 || rateRuleExempt161(ctx) || !ctx.aliquotas) return;
      if (sublimiteSemRegimeRegular(ctx)) return;
      const rate = ctx.aliquotas.referencia(dataDaAliquota(ctx, 'CBS'), '2027').CBS;
      if (rate.valor === null) return;
      // Exceção 6 (v1.61): na compra da União, a CBS leva também as alíquotas do IBS dos dois entes.
      const ano = enteDaNominal(ctx) === 'uniao' ? rateByYear(anoDoRegime(ctx, 'IBS')) : undefined;
      const vigente = dec(rate.valor).add(dec(ano?.pIBSUF)).add(dec(ano?.pIBSMun));
      withIbscbs(ctx, (it, ib, r) => {
        const g = ib.gIBSCBS?.gCBS;
        if (!g) return;
        // Exceções 3 (zero obrigatório na área incentivada) e 5 (zero permitido na transição do art. 408).
        if (g.indTransicao408 && dec(g.pCBS).isZero()) return;
        const expected = needsRegular(r) || g.gALCZFMCBS ? ZERO : vigente;
        if (!dec(g.pCBS).eq(expected)) report(it.nItem, `pCBS ${g.pCBS}, esperado ${expected.toString()}`);
      });
    },
    'A alíquota vigente vem do ProvedorDeAliquotas informado em validar(); sem provedor, ou com a alíquota ainda desconhecida, a regra não é avaliada.',
  ),
  rule('UB56a-10', '1315', 'transição do art. 408 vedada na NFC-e', [65], (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS?.gCBS.indTransicao408) report(it.nItem, 'indTransicao408 na NFC-e');
    }),
  ),
  rule('UB56a-20', '1316', 'transição do art. 408 só em nota normal ou complementar', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS?.gCBS.indTransicao408 && ctx.documento.finNFe !== 1 && ctx.documento.finNFe !== 2)
        report(it.nItem, `indTransicao408 com finNFe ${ctx.documento.finNFe}`);
    }),
  ),
  ...ENTES.flatMap(enteRules),
  rule(
    'UB66a-10',
    '1190',
    'CBS zero em área incentivada exige a inscrição do emitente na Suframa',
    BOTH,
    (ctx, report) => {
      if (ctx.documento.ISUFEmit !== undefined) return;
      withIbscbs(ctx, (it, ib) => {
        if (ib.gIBSCBS?.gCBS.gALCZFMCBS) report(it.nItem, 'gALCZFMCBS sem ISUFEmit do emitente');
      });
    },
  ),
  rule(
    'UB66a-20',
    '1191',
    'CBS zero só entre municípios da mesma área incentivada e fora dos NCM excluídos',
    BOTH,
    (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const { munEmitente, munDestinatario } = ctx.documento;
        if (!ib.gIBSCBS?.gCBS.gALCZFMCBS || !it.ncm || !munEmitente || !munDestinatario) return;
        if (!cbsZeroAllowed(ctx.documento, it))
          report(it.nItem, `gALCZFMCBS com NCM ${it.ncm}, de ${munEmitente} para ${munDestinatario}`);
      }),
    'Sem o NCM ou o município de um dos dois no documento validado, a regra não é conferida.',
  ),
  rule('UB66c-10', '1192', 'processo na Suframa obrigatório na operação industrial', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS?.gCBS.gALCZFMCBS;
      if (g?.tpALCZFMCBS === 2 && /^0*$/.test(g.nProcSuframa ?? '')) report(it.nItem, 'tpALCZFMCBS 2 sem nProcSuframa');
    }),
  ),
  rule('UB66e-10', '1218', 'vTribRegCBS = vBC x pAliqEfetRegCBS na área incentivada', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS?.gCBS.gALCZFMCBS;
      if (!g) return;
      const expected = dec(ib.gIBSCBS?.vBC).mul(dec(g.pAliqEfetRegCBS)).div(HUNDRED);
      if (!near(dec(g.vTribRegCBS), expected, '0.01'))
        report(it.nItem, `vTribRegCBS ${g.vTribRegCBS}, calculado ${expected.toFixed(2)}`);
    }),
  ),
  rule('UB24-10', '1111', 'devolução do IBS da UF não permitida', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS && 'gDevTrib' in ib.gIBSCBS.gIBSUF) report(it.nItem, 'gDevTrib informado no IBS da UF');
    }),
  ),
  rule('UB43-10', '1112', 'devolução do IBS do Município não permitida', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS && 'gDevTrib' in ib.gIBSCBS.gIBSMun) report(it.nItem, 'gDevTrib informado no IBS do Município');
    }),
  ),
  rule('UB54a-10', '1150', 'vIBS = vIBSUF + vIBSMun - vCredPres deduzido', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS;
      if (!g) return;
      const cp = ib.gCredPresOper;
      const deducts = cp ? ctx.conteudo.credPres(cp.cCredPres)?.registro.deduzDoTributo === true : false;
      const expected = dec(g.gIBSUF.vIBSUF)
        .add(dec(g.gIBSMun.vIBSMun))
        .sub(deducts ? dec(cp?.gIBSCredPres?.vCredPres) : ZERO);
      if (!dec(g.vIBS).eq(expected)) report(it.nItem, `vIBS ${g.vIBS}, soma ${expected.toFixed(2)}`);
    }),
  ),
  rule(
    'UB62-10',
    '1187',
    'devolução da CBS não permitida',
    BOTH,
    (ctx, report) => {
      if (ctx.documento.modelo === 55 && !emVigor(ctx, V161)) return;
      withIbscbs(ctx, (it, ib) => {
        if (ib.gIBSCBS?.gCBS.gDevTrib) report(it.nItem, 'gDevTrib informado na CBS');
      });
    },
    'Até a v1.60 a vedação era só da NFC-e.',
  ),
  rule('UB62a-10', '1188', 'percentual de devolução da CBS obrigatório', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const dev = ib.gIBSCBS?.gCBS.gDevTrib;
      if (dev && !Decimal.isDecimalText(dev.pDevTrib)) report(it.nItem, 'pDevTrib não informado');
    }),
  ),
  rule('UB63-10', '1189', 'vDevTrib = vBC x alíquota da CBS x pDevTrib', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS?.gCBS;
      const dev = g?.gDevTrib;
      if (!g || !dev) return;
      const expected = dec(ib.gIBSCBS?.vBC).mul(effectiveRate(g, CBS)).mul(dec(dev.pDevTrib)).div(HUNDRED).div(HUNDRED);
      if (!near(dec(dev.vDevTrib), expected, '0.01'))
        report(it.nItem, `vDevTrib ${dev.vDevTrib}, calculado ${expected.toFixed(2)}`);
    }),
  ),
  rule('UB68-10', '1065', 'cClassTrib exige tributação regular', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (needsRegular(r) && ib.gIBSCBS && !ib.gIBSCBS.gTribRegular)
        report(it.nItem, `cClassTrib ${ib.cClassTrib} exige gTribRegular`);
    }),
  ),
  rule('UB68-11', '1114', 'cClassTrib veda tributação regular', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      if (ib.gIBSCBS?.gTribRegular && r.ct?.grupos.gTribRegular === 'vedado' && !needsRegular(r)) {
        report(it.nItem, `cClassTrib ${ib.cClassTrib} não permite gTribRegular`);
      }
    }),
  ),
  rule('UB69-10', '1066', 'CST da tributação regular existente', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const reg = ib.gIBSCBS?.gTribRegular;
      if (reg && !ctx.conteudo.cst(reg.CSTReg)) report(it.nItem, `CSTReg ${reg.CSTReg} inexistente`);
    }),
  ),
  rule('UB70-10', '1067', 'cClassTrib da tributação regular existente', BOTH, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const reg = ib.gIBSCBS?.gTribRegular;
      if (reg && !ctx.conteudo.classTrib(reg.cClassTribReg))
        report(it.nItem, `cClassTribReg ${reg.cClassTribReg} inexistente`);
    }),
  ),
  ...(
    [
      ['UB72-10', '1040', 'IBS da UF', 'pAliqEfetRegIBSUF', 'vTribRegIBSUF'],
      ['UB72b-10', '1051', 'IBS do Município', 'pAliqEfetRegIBSMun', 'vTribRegIBSMun'],
      ['UB72d-10', '1068', 'CBS', 'pAliqEfetRegCBS', 'vTribRegCBS'],
    ] as const
  ).map(([id, cStat, label, p, v]) =>
    rule(id, cStat, `valor regular do ${label} = vBC x alíquota efetiva regular`, BOTH, (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const reg = ib.gIBSCBS?.gTribRegular;
        if (!reg) return;
        const expected = dec(ib.gIBSCBS?.vBC).mul(dec(reg[p])).div(HUNDRED);
        if (!near(dec(reg[v]), expected, '0.01')) report(it.nItem, `${v} ${reg[v]}, calculado ${expected.toFixed(2)}`);
      }),
    ),
  ),
  rule('UB82a-10', '1141', 'compra governamental exige gTribCompraGov', NFE, (ctx, report) => {
    if (!ctx.documento.gCompraGov) return;
    withIbscbs(ctx, (it, ib, r) => {
      if (r.cst?.grupos.gIBSCBS !== 'vedado' && ib.gIBSCBS && !ib.gIBSCBS.gTribCompraGov) {
        report(it.nItem, 'gTribCompraGov não informado');
      }
    });
  }),
  rule('UB82a-20', '1142', 'soma de gTribCompraGov igual à soma dos valores do item', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const g = ib.gIBSCBS;
      const cg = g?.gTribCompraGov;
      if (!g || !cg) return;
      const a = sumOf([cg.vTribIBSUF, cg.vTribIBSMun, cg.vTribCBS]);
      const b = sumOf([g.gIBSUF.vIBSUF, g.gIBSMun.vIBSMun, g.gCBS.vCBS]);
      if (!near(a, b, '0.04')) report(it.nItem, `gTribCompraGov soma ${a.toFixed(2)}, itens somam ${b.toFixed(2)}`);
    }),
  ),
  rule('UB82a-30', '1144', 'gTribCompraGov só com compra governamental', NFE, (ctx, report) => {
    if (ctx.documento.gCompraGov) return;
    withIbscbs(ctx, (it, ib) => {
      if (ib.gIBSCBS?.gTribCompraGov) report(it.nItem, 'gTribCompraGov sem gCompraGov');
    });
  }),
  rule('UB106-30', '1133', 'transferência de crédito exige nota de débito ou de crédito', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const aceitas = emVigor(ctx, V160) ? [5, 6] : [6];
      if (ib.gTransfCred && !aceitas.includes(ctx.documento.finNFe))
        report(it.nItem, `gTransfCred com finNFe ${ctx.documento.finNFe}, aceito só com ${aceitas.join(' ou ')}`);
    }),
  ),
  rule(
    'UB106-31',
    '1168',
    'transferência de crédito exige tpNFDebito 01 ou 05, ou tpNFCredito 05',
    NFE,
    (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const { tpNFDebito, tpNFCredito } = ctx.documento;
        const naSucessao = tpNFCredito === '05' && emVigor(ctx, V160);
        if (ib.gTransfCred && !['01', '05'].includes(tpNFDebito ?? '') && !naSucessao)
          report(it.nItem, 'gTransfCred em tipo de nota que não transfere crédito');
      }),
  ),
  rule('UB106-40', '1129', 'transferência de crédito com valor', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const t = ib.gTransfCred;
      if (t && dec(t.vIBS).isZero() && dec(t.vCBS).isZero()) report(it.nItem, 'gTransfCred com vIBS e vCBS zero');
    }),
  ),
  groupPresence(
    'UB112-10',
    '1169',
    'grupo gAjusteCompet',
    BOTH,
    (r) => r.cst?.grupos.gAjusteCompet,
    (ib) => !!ib.gAjusteCompet,
    'vedado',
  ),
  groupPresence(
    'UB112-20',
    '1170',
    'grupo gAjusteCompet',
    NFE,
    (r) => r.cst?.grupos.gAjusteCompet,
    (ib) => !!ib.gAjusteCompet,
    'obrigatorio',
  ),
  rule('UB112-30', '1171', 'ajuste de competência com valor', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const a = ib.gAjusteCompet;
      if (a && dec(a.vIBS).isZero() && dec(a.vCBS).isZero()) report(it.nItem, 'gAjusteCompet com vIBS e vCBS zero');
    }),
  ),
  groupPresence(
    'UB116-10',
    '1172',
    'grupo gEstornoCred',
    BOTH,
    (r) => r.ct?.grupos.gEstornoCred,
    (ib) => !!ib.gEstornoCred,
    'vedado',
    // A exceção da perda em estoque está riscada na v1.60, no lote de março de 2027.
    (ctx) => perdaEmEstoque(ctx) && !emVigor(ctx, V160_LOTE2),
  ),
  rule('UB116-20', '1173', 'grupo gEstornoCred exigido', NFE, (ctx, report) => {
    // A v1.60 riscou o "ou tpNFDebito=07-Perda em estoque": desde então, só o indicador do cClassTrib exige o grupo.
    const todaPerda = perdaEmEstoque(ctx) && !emVigor(ctx, V160);
    withIbscbs(ctx, (it, ib, r) => {
      if ((r.ct?.grupos.gEstornoCred === 'obrigatorio' || todaPerda) && !ib.gEstornoCred) {
        report(it.nItem, 'grupo gEstornoCred não informado');
      }
    });
  }),
  rule('UB116-30', '1174', 'estorno de crédito com valor', NFE, (ctx, report) => {
    if (perdaEmEstoque(ctx)) return;
    withIbscbs(ctx, (it, ib) => {
      const e = ib.gEstornoCred;
      if (e && dec(e.vIBSEstCred).isZero() && dec(e.vCBSEstCred).isZero())
        report(it.nItem, 'gEstornoCred com valores zero');
    });
  }),
  rule('UB118a-10', '1318', 'data da perda obrigatória na perda em estoque', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (perdaEmEstoque(ctx) && ib.gEstornoCred && !ib.gEstornoCred.dPerda) report(it.nItem, 'dPerda não informada');
    }),
  ),
  rule('UB118a-20', '1319', 'data da perda só na perda em estoque', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (!perdaEmEstoque(ctx) && ib.gEstornoCred?.dPerda) report(it.nItem, 'dPerda sem tpNFDebito 07');
    }),
  ),
  rule('UB118a-30', '1320', 'data da perda a partir de 2027', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const d = ib.gEstornoCred?.dPerda;
      if (d && d < '2027-01-01') report(it.nItem, `dPerda ${d} anterior a 2027-01-01`);
    }),
  ),
  rule('UB118a-40', '1321', 'data da perda até a emissão', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const d = ib.gEstornoCred?.dPerda;
      if (d && d > ctx.emissao) report(it.nItem, `dPerda ${d} depois da emissão, ${ctx.emissao}`);
    }),
  ),
  rule('UB120-10', '1049', 'crédito presumido vedado na NFC-e', [65], (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresOper) report(it.nItem, 'gCredPresOper na NFC-e');
    }),
  ),
  rule('UB120-20', '1175', 'cClassTrib veda crédito presumido', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib, r) => {
      const suframa =
        ctx.documento.ISUFEmit !== undefined &&
        [7, 10, 11, 13].includes(ib.gCredPresOper?.cCredPres ?? 0) &&
        emVigor(ctx, V161);
      if (ib.gCredPresOper && r.ct?.grupos.gCredPresOper === 'vedado' && !it.bemMovelUsado && !suframa) {
        report(it.nItem, `cClassTrib ${ib.cClassTrib} não permite gCredPresOper`);
      }
    }),
  ),
  rule('UB122-10', '1055', 'cCredPres existente', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresOper && !ctx.conteudo.credPres(ib.gCredPresOper.cCredPres)) {
        report(it.nItem, `cCredPres ${ib.gCredPresOper.cCredPres} inexistente`);
      }
    }),
  ),
  rule('UB122-12', '1368', 'cCredPres apropriado pela nota', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const cCredPres = ib.gCredPresOper?.cCredPres;
      if (cCredPres === undefined) return;
      if (ctx.conteudo.credPres(cCredPres)?.registro.viaDocumento === false)
        report(it.nItem, `cCredPres ${cCredPres} não se apropria pela nota`);
    }),
  ),
  rule('UB122-20', '1322', 'cCredPres 3 exige cClassTrib 410016', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresOper?.cCredPres === 3 && ib.cClassTrib !== '410016')
        report(it.nItem, `cCredPres 3 com cClassTrib ${ib.cClassTrib}`);
    }),
  ),
  rule('UB122-30', '1322', 'cClassTrib 410016 exige cCredPres 3', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const cCredPres = ib.gCredPresOper?.cCredPres;
      if (cCredPres !== undefined && cCredPres !== 3 && ib.cClassTrib === '410016')
        report(it.nItem, `cClassTrib 410016 com cCredPres ${cCredPres}`);
    }),
  ),
  rule('UB122-40', '1323', 'cCredPres 4 exige indBemMovelUsado 1', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresOper?.cCredPres === 4 && it.bemMovelUsado === false)
        report(it.nItem, 'cCredPres 4 sem indBemMovelUsado 1');
    }),
  ),
  rule('UB122a-05', '215', 'declaração de pagamento com o texto do leiaute', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const x = ib.gCredPresOper?.xDecPag;
      if (x !== undefined && x !== DECLARACAO_DE_PAGAMENTO.comAcentos && x !== DECLARACAO_DE_PAGAMENTO.semAcentos)
        report(it.nItem, 'xDecPag diferente dos dois textos aceitos');
    }),
  ),
  ...(
    [
      ['UB122a-10', '1324', 'veda', true],
      ['UB122a-20', '1325', 'exige', false],
    ] as const
  ).map(([id, cStat, verbo, informada]) =>
    rule(id, cStat, `cCredPres ${verbo} a declaração de pagamento ao fornecedor`, NFE, (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const cp = ib.gCredPresOper;
        const exige = cp && ctx.conteudo.credPres(cp.cCredPres)?.registro.exigeDeclaracaoDePagamento;
        if (cp && exige === !informada && (cp.xDecPag !== undefined) === informada)
          report(it.nItem, `cCredPres ${cp.cCredPres} ${verbo} xDecPag`);
      }),
    ),
  ),
  ...(
    [
      ['UB123-10', '1053', 'gIBSCredPres', 'ibs', 'vedado'],
      ['UB123-20', '1054', 'gIBSCredPres', 'ibs', 'obrigatorio'],
      ['UB127-10', '1050', 'gCBSCredPres', 'cbs', 'vedado'],
      ['UB127-20', '1058', 'gCBSCredPres', 'cbs', 'obrigatorio'],
    ] as const
  ).map(([id, cStat, group, tributo, when]) =>
    rule(
      id,
      cStat,
      `cCredPres ${when === 'vedado' ? 'veda' : 'exige'} ${group}`,
      NFE,
      (ctx, report) =>
        withIbscbs(ctx, (it, ib) => {
          const cp = ib.gCredPresOper;
          const info = cp ? ctx.conteudo.credPres(cp.cCredPres) : undefined;
          if (!cp || !info) return;
          const indicator = info[tributo] ? info.registro.grupos[group] : 'vedado';
          const present = cp[group] !== undefined;
          if (when === 'vedado' && indicator === 'vedado' && present)
            report(it.nItem, `${group} informado indevidamente`);
          if (when === 'obrigatorio' && indicator === 'obrigatorio' && !present)
            report(it.nItem, `${group} não informado`);
        }),
      'O indicador só vale no período em que o crédito está vigente para o tributo (vigência da tabela cCredPres); fora dele o grupo é tratado como vedado.',
    ),
  ),
  ...(
    [
      ['UB125-10', '1107', 'gIBSCredPres'],
      ['UB129-10', '1124', 'gCBSCredPres'],
    ] as const
  ).map(([id, cStat, group]) =>
    rule(id, cStat, `vCredPres de ${group} até vProd no cCredPres 4`, NFE, (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const cp = ib.gCredPresOper;
        const v = cp?.[group]?.vCredPres;
        if (cp?.cCredPres !== 4 || v === undefined || it.vProd === undefined) return;
        if (dec(v).cmp(dec(it.vProd)) > 0) report(it.nItem, `vCredPres ${v} maior que vProd ${it.vProd}`);
      }),
    ),
  ),
  ...(
    [
      ['UB126-10', '1056', 'gIBSCredPres', 2033],
      ['UB130-10', '1060', 'gCBSCredPres', 2027],
    ] as const
  ).map(([id, cStat, group, from]) =>
    rule(id, cStat, `vCredPresCondSus de ${group} só a partir de ${from} e no cCredPres 4`, NFE, (ctx, report) =>
      withIbscbs(ctx, (it, ib) => {
        const cp = ib.gCredPresOper;
        if (cp?.[group]?.vCredPresCondSus === undefined) return;
        if (anoDoRegime(ctx, group === 'gCBSCredPres' ? 'CBS' : 'IBS') < from || cp.cCredPres !== 4) {
          report(it.nItem, `vCredPresCondSus em ${group} com cCredPres ${cp.cCredPres} em ${ctx.emissao}`);
        }
      }),
    ),
  ),
  rule('UB131-10', '1138', 'crédito presumido da ZFM vedado na NFC-e', [65], (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresIBSZFM) report(it.nItem, 'gCredPresIBSZFM na NFC-e');
    }),
  ),
  groupPresence(
    'UB131-20',
    '1134',
    'grupo gCredPresIBSZFM',
    NFE,
    (r) => r.cst?.grupos.gCredPresIBSZFM,
    (ib) => !!ib.gCredPresIBSZFM,
    'vedado',
  ),
  groupPresence(
    'UB131-30',
    '1135',
    'grupo gCredPresIBSZFM',
    NFE,
    (r) => r.cst?.grupos.gCredPresIBSZFM,
    (ib) => !!ib.gCredPresIBSZFM,
    'obrigatorio',
  ),
  rule('UB131-40', '1158', 'crédito presumido da ZFM exige tpNFCredito 02', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      if (ib.gCredPresIBSZFM && ctx.documento.tpNFCredito !== '02')
        report(it.nItem, 'gCredPresIBSZFM sem tpNFCredito 02');
    }),
  ),
  rule('UB131-50', '1159', 'tpNFCredito 02 exige crédito presumido da ZFM', NFE, (ctx, report) => {
    if (ctx.documento.tpNFCredito !== '02') return;
    withIbscbs(ctx, (it, ib) => {
      if (!ib.gCredPresIBSZFM) report(it.nItem, 'tpNFCredito 02 sem gCredPresIBSZFM');
    });
  }),
  rule('UB132-10', '1160', 'competApur da ZFM não posterior ao mês atual', NFE, (ctx, report) =>
    withIbscbs(ctx, (it, ib) => {
      const c = ib.gCredPresIBSZFM?.competApur;
      if (c !== undefined && c > ctx.emissao.slice(0, 7))
        report(it.nItem, `competApur ${c} depois de ${ctx.emissao.slice(0, 7)}`);
    }),
  ),
  rule('UB133-10', '1136', 'tpCredPresIBSZFM sem repetição no documento', NFE, (ctx, report) => {
    const seen = new Set<number>();
    withIbscbs(ctx, (it, ib) => {
      const t = ib.gCredPresIBSZFM?.tpCredPresIBSZFM;
      if (t === undefined) return;
      if (seen.has(t)) report(it.nItem, `tpCredPresIBSZFM ${t} repetido`);
      seen.add(t);
    });
  }),
  ...regrasDaMonofasia(),
  // ---------- totais ----------
  rule('W34-10', '1118', 'IBSCBSTot só com itens com IBSCBS', BOTH, (ctx, report) => {
    if (ctx.documento.IBSCBSTot && !ctx.documento.itens.some((i) => i.IBSCBS))
      report(undefined, 'IBSCBSTot sem item com IBSCBS');
  }),
  rule('W34-20', '1119', 'IBSCBSTot obrigatório com itens com IBSCBS', BOTH, (ctx, report) => {
    if (!ctx.documento.IBSCBSTot && ctx.documento.itens.some((i) => i.IBSCBS))
      report(undefined, 'IBSCBSTot não informado');
  }),
  rule('W59h-10', '1275', 'total do gTribSN obrigatório com itens com gTribSN', BOTH, (ctx, report) => {
    const { IBSCBSTot, itens } = ctx.documento;
    if (IBSCBSTot && IBSCBSTot.gTribSN === undefined && itens.some((i) => i.IBSCBS?.gTribSN))
      report(undefined, 'IBSCBSTot.gTribSN não informado');
  }),
  rule('W59h-20', '1276', 'total do gTribSN só com itens com gTribSN', BOTH, (ctx, report) => {
    const { IBSCBSTot, itens } = ctx.documento;
    if (IBSCBSTot?.gTribSN && !itens.some((i) => i.IBSCBS?.gTribSN))
      report(undefined, 'IBSCBSTot.gTribSN sem item com gTribSN');
  }),
  ...totalRules(),
];

type Tot = NonNullable<DocumentoDasRegras['IBSCBSTot']>;
type Sel = (ib: IBSCBS) => string | undefined;

function monofasico(campo: string): Sel {
  return (ib: IBSCBS): string | undefined => ib.gIBSCBSMono && valorMonofasico(ib.gIBSCBSMono, campo).toFixed(2);
}

function totalRules(): Regra[] {
  const specs: readonly [string, string, string, (t: Tot) => string | undefined, Sel][] = [
    [
      'W35-10',
      '1076',
      'vBCIBSCBS',
      (t: Tot): string | undefined => t.vBCIBSCBS,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.vBC,
    ],
    [
      'W38-10',
      '1077',
      'vDif do IBS da UF',
      (t: Tot): string | undefined => t.gIBS?.gIBSUF.vDif,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gIBSUF.gDif?.vDif,
    ],
    [
      'W39-10',
      '1078',
      'vDevTrib do IBS da UF',
      (t: Tot): string | undefined => t.gIBS?.gIBSUF.vDevTrib,
      (): undefined => undefined,
    ],
    [
      'W41-10',
      '1080',
      'vIBSUF',
      (t: Tot): string | undefined => t.gIBS?.gIBSUF.vIBSUF,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gIBSUF.vIBSUF,
    ],
    [
      'W43-10',
      '1081',
      'vDif do IBS do Município',
      (t: Tot): string | undefined => t.gIBS?.gIBSMun.vDif,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gIBSMun.gDif?.vDif,
    ],
    [
      'W44-10',
      '1082',
      'vDevTrib do IBS do Município',
      (t: Tot): string | undefined => t.gIBS?.gIBSMun.vDevTrib,
      (): undefined => undefined,
    ],
    [
      'W46-10',
      '1084',
      'vIBSMun',
      (t: Tot): string | undefined => t.gIBS?.gIBSMun.vIBSMun,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gIBSMun.vIBSMun,
    ],
    [
      'W47-10',
      '1085',
      'vIBS',
      (t: Tot): string | undefined => t.gIBS?.vIBS,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.vIBS,
    ],
    [
      'W48-10',
      '1086',
      'vCredPres do IBS',
      (t: Tot): string | undefined => t.gIBS?.vCredPres,
      (ib: IBSCBS): string | undefined => ib.gCredPresOper?.gIBSCredPres?.vCredPres,
    ],
    [
      'W53-10',
      '1088',
      'vDif da CBS',
      (t: Tot): string | undefined => t.gCBS?.vDif,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gCBS.gDif?.vDif,
    ],
    [
      'W54-10',
      '1089',
      'vDevTrib da CBS',
      (t: Tot): string | undefined => t.gCBS?.vDevTrib,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gCBS.gDevTrib?.vDevTrib,
    ],
    [
      'W56-10',
      '1091',
      'vCBS',
      (t: Tot): string | undefined => t.gCBS?.vCBS,
      (ib: IBSCBS): string | undefined => ib.gIBSCBS?.gCBS.vCBS,
    ],
    [
      'W56a-10',
      '1087',
      'vCredPres da CBS',
      (t: Tot): string | undefined => t.gCBS?.vCredPres,
      (ib: IBSCBS): string | undefined => ib.gCredPresOper?.gCBSCredPres?.vCredPres,
    ],
    ['W58-10', '1092', 'IBS monofásico', (t: Tot): string | undefined => t.gMono?.vIBSMono, monofasico('vIBSMono')],
    ['W59-10', '1093', 'CBS monofásica', (t: Tot): string | undefined => t.gMono?.vCBSMono, monofasico('vCBSMono')],
    [
      'W59a-10',
      '1120',
      'IBS monofásico sujeito a retenção',
      (t: Tot): string | undefined => t.gMono?.vIBSMonoReten,
      monofasico('vIBSMonoReten'),
    ],
    [
      'W59b-10',
      '1121',
      'CBS monofásica sujeita a retenção',
      (t: Tot): string | undefined => t.gMono?.vCBSMonoReten,
      monofasico('vCBSMonoReten'),
    ],
    [
      'W59c-10',
      '1122',
      'IBS monofásico retido anteriormente',
      (t: Tot): string | undefined => t.gMono?.vIBSMonoRet,
      monofasico('vIBSMonoRet'),
    ],
    [
      'W59d-10',
      '1123',
      'CBS monofásica retida anteriormente',
      (t: Tot): string | undefined => t.gMono?.vCBSMonoRet,
      monofasico('vCBSMonoRet'),
    ],
    [
      'W59f-10',
      '1176',
      'IBS estornado',
      (t: Tot): string | undefined => t.gEstornoCred?.vIBSEstCred,
      (ib: IBSCBS): string | undefined => ib.gEstornoCred?.vIBSEstCred,
    ],
    [
      'W59g-10',
      '1177',
      'CBS estornada',
      (t: Tot): string | undefined => t.gEstornoCred?.vCBSEstCred,
      (ib: IBSCBS): string | undefined => ib.gEstornoCred?.vCBSEstCred,
    ],
    [
      'W59i-10',
      '1277',
      'IBS do Simples Nacional',
      (t: Tot): string | undefined => t.gTribSN?.vIBSSN,
      (ib: IBSCBS): string | undefined => ib.gTribSN?.gIBSSN?.vIBSSN,
    ],
    [
      'W59j-10',
      '1284',
      'CBS do Simples Nacional',
      (t: Tot): string | undefined => t.gTribSN?.vCBSSN,
      (ib: IBSCBS): string | undefined => ib.gTribSN?.gCBSSN.vCBSSN,
    ],
  ];
  return specs.map(([id, cStat, label, total, item]) =>
    rule(id, cStat, `total de ${label} = soma dos itens`, BOTH, (ctx, report) => {
      const tot = ctx.documento.IBSCBSTot;
      if (!tot) return;
      // Sem o grupo no total, a falta é da W59h-10.
      if (DO_SIMPLES.includes(id) && tot.gTribSN === undefined) return;
      const expected = sumOf(ctx.documento.itens.map((i) => (i.IBSCBS ? item(i.IBSCBS) : undefined)));
      const declared = total(tot);
      if (declared === undefined && expected.isZero()) return;
      if (!dec(declared).eq(expected))
        report(undefined, `total de ${label} ${declared ?? '(ausente)'}, soma dos itens ${expected.toFixed(2)}`);
    }),
  );
}

/** Regras da NT que este pacote ainda não confere, com o motivo. */
export const NAO_IMPLEMENTADAS: readonly NaoImplementada[] = [
  { id: 'UB11-10', motivo: 'Imposto Seletivo: implementação futura na NT e fora do @sinete/ibs-cbs/calcular.' },
  { id: 'UB12-05', motivo: 'Grupo IBSCBS em nota de ajuste: implementação futura em produção na NT.' },
  { id: 'UB116-40', motivo: 'Depende do grupo ICMS do item, fora do documento validado.' },
  { id: 'UB13-40', motivo: 'Falta do gIBSCBSMono: implementação futura na NT. O motor já exige o grupo.' },
  {
    id: 'UB88a-10, UB93a-10, UB98a-10, UB103a-10',
    motivo: 'Valor retido anteriormente: implementação futura na NT, com tabela de alíquotas por publicar.',
  },
  {
    id: 'UB89b-10, UB94b-10, UB99b-10, UB104b-10',
    motivo: 'Valor da diferença de mistura: implementação futura na NT, com tabela de alíquotas por publicar.',
  },
  { id: 'UB105a-10, UB105b-10', motivo: 'Totais do item monofásico: implementação futura na NT.' },
  { id: 'W31-10, W31-20, W33-10', motivo: 'Totais do Imposto Seletivo, fora do escopo.' },
  {
    id: 'VB01-05, W60-05, W60-10',
    motivo:
      'vItem e vNFTot ficam fora do documento validado. Na NT, valem em homologação em 29/03/2027 e em produção em 26/04/2027.',
  },
  {
    id: 'VB01-10, VB01-20',
    motivo: 'Composição do vItem: implementação futura na NT, e o vItem fica fora do documento.',
  },
];
