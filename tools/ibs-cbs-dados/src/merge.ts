/**
 * Junção das tabelas de CST e cClassTrib da Calculadora com as do IT 2025.002 (desenho §1.2, ADR 0007 pendência 4).
 *
 * A Calculadora é a base (tem vigência, tratamentos e fundamentação); o IT é a tabela que os autorizadores usam nas
 * regras de validação e traz colunas que a Calculadora não tem. Cada divergência entre as duas vira um `Conflict` com
 * id estável. O extrator falha em conflito que não esteja no ledger revisado (`conflicts.json`) e em entrada do
 * ledger que não aconteceu mais, para o ledger nunca envelhecer em silêncio.
 */
import type {
  DataIso,
  Indicador,
  RegistroClassTrib,
  RegistroCst,
  RegistroTratamento,
  Vigencia,
} from '../../../packages/ibs-cbs-dados/src/types.ts';
import type { CalcClassTrib, CalcCst } from './calculadora.ts';
import type { ItClassTrib, ItCst } from './it.ts';
import { IT_DFE_COLUMNS } from './it.ts';

export interface Conflict {
  /** Id estável: `tabela:código:campo`. */
  readonly id: string;
  readonly table: 'cst' | 'classTrib';
  readonly code: string;
  readonly field: string;
  readonly calculadora: unknown;
  readonly it: unknown;
}

export interface LedgerEntry {
  readonly id: string;
  readonly reason: string;
  readonly source: string;
  /** Só em `dfe.<modelo>`: o dataset segue o IT, que mudou o indicador depois da Calculadora fixada. */
  readonly segue?: 'it';
  /** Com `segue: 'it'` num modelo que saiu do IT: o último dia dele, o prazo do IT para a produção mudar. */
  readonly ultimoDia?: DataIso;
}

/** Código que só o IT tem (`so-no-it.json`), com o código da Calculadora que empresta o tratamento do cálculo. */
export interface CodigoSoNoIt {
  readonly codigo: string;
  readonly semelhante: string;
  readonly motivo: string;
}

export interface MergeResult {
  readonly cst: RegistroCst[];
  readonly classTrib: RegistroClassTrib[];
  readonly conflicts: Conflict[];
}

const inForce = (v: Vigencia, d: DataIso): boolean => v.inicio <= d && (v.fim === null || v.fim >= d);
const ind = (b: boolean): Indicador => (b ? 'obrigatorio' : 'vedado');

const CST_FIELDS: readonly [keyof RegistroCst['grupos'], string][] = [
  ['gIBSCBS', 'ind_gIBSCBS'],
  ['gIBSCBSMono', 'ind_gIBSCBSMono'],
  ['gRed', 'ind_gRed'],
  ['gDif', 'ind_gDif'],
  ['gTransfCred', 'ind_gTransfCred'],
  ['gCredPresIBSZFM', 'ind_gCredPresIBSZFM'],
  ['gAjusteCompet', 'ind_gAjusteCompet'],
];

/** O `ind_gMonoDif` saiu da tabela do IT na v1.70 e fica só com a Calculadora. */
const CLASS_FIELDS: readonly [keyof CalcClassTrib['grupos'], string][] = [
  ['gCredPresOper', 'ind_gCredPresOper'],
  ['gMonoPadrao', 'ind_gMonoPadrao'],
  ['gMonoReten', 'ind_gMonoReten'],
  ['gMonoRet', 'ind_gMonoRet'],
  ['gEstornoCred', 'ind_gEstornoCred'],
];

/** Decimal em texto normalizado para comparação (`60.0` e `60` são iguais). */
const num = (s: string | null | undefined): string => (s === null || s === undefined ? '0' : String(Number(s)));

export function merge(
  calc: { cst: readonly CalcCst[]; classTrib: readonly CalcClassTrib[]; tratamentos: readonly RegistroTratamento[] },
  it: { cst: readonly ItCst[]; classTrib: readonly ItClassTrib[] },
  ids: { calculadora: string; it: string },
  /** Data da tabela do IT: é nela que se comparam valores com vigência (reduções, DF-e). */
  itDate: DataIso,
  curadoria: {
    ledger: readonly LedgerEntry[];
    soNoIt: readonly CodigoSoNoIt[];
    siglas: ReadonlyMap<number, string>;
  } = {
    ledger: [],
    soNoIt: [],
    siglas: new Map(),
  },
): MergeResult {
  const conflicts: Conflict[] = [];
  const push = (
    table: Conflict['table'],
    code: string,
    field: string,
    calculadora: unknown,
    itValue: unknown,
  ): void => {
    conflicts.push({ id: `${table}:${code}:${field}`, table, code, field, calculadora, it: itValue });
  };

  // ---------------- CST ----------------
  const itCst = new Map(it.cst.map((c) => [c.code, c]));
  const cst: RegistroCst[] = calc.cst.map(({ _id, ...c }) => {
    if (c.familia !== 'CBS_IBS') return { ...c, fontes: [ids.calculadora] };
    const i = itCst.get(c.codigo);
    const current = inForce(c.vigencia, itDate);
    if (!i) {
      if (current) push('cst', c.codigo, 'presenca', 'presente', 'ausente');
      return { ...c, fontes: [ids.calculadora] };
    }
    for (const [field, col] of CST_FIELDS) {
      const itv = ind(i.groups[col] === true);
      if (c.grupos[field] !== itv) push('cst', c.codigo, field, c.grupos[field], itv);
    }
    return {
      ...c,
      grupos: { ...c.grupos, redutorBC: ind(i.groups.ind_RedutorBC === true) },
      fontes: [ids.calculadora, ids.it],
    };
  });
  for (const i of it.cst) {
    if (!calc.cst.some((c) => c.familia === 'CBS_IBS' && c.codigo === i.code && inForce(c.vigencia, itDate))) {
      push('cst', i.code, 'presenca', 'ausente', 'presente');
    }
  }

  // ---------------- cClassTrib ----------------
  const treatment = new Map(calc.tratamentos.map((t) => [t.id, t]));
  const itByCode = new Map<string, ItClassTrib[]>();
  for (const i of it.classTrib) itByCode.set(i.code, [...(itByCode.get(i.code) ?? []), i]);
  const itModels = new Set(Object.values(IT_DFE_COLUMNS));

  const seguemOIt = new Map(curadoria.ledger.filter((l) => l.segue === 'it').map((l) => [l.id, l]));
  const soNoIt = new Map(curadoria.soNoIt.map((x) => [x.codigo, x]));
  const daCalculadora = calc.classTrib.filter((c) => c.familia === 'CBS_IBS');
  const emprestados: CalcClassTrib[] = [];
  for (const { codigo, semelhante } of curadoria.soNoIt) {
    const i = itByCode.get(codigo)?.[0];
    const s = daCalculadora.find((c) => c.codigo === semelhante && inForce(c.vigencia, itDate));
    if (i === undefined || s === undefined || s.cst !== i.cst)
      throw new Error(`so-no-it.json: ${codigo} fora do IT, ou ${semelhante} fora da Calculadora ou de outra CST`);
    if (daCalculadora.some((c) => c.codigo === codigo))
      throw new Error(`so-no-it.json: a Calculadora já traz o ${codigo}; tire a entrada`);
    const { validity: vigencia } = i;
    emprestados.push({
      ...s,
      chave: `CBS_IBS:${codigo}:${vigencia.inicio}`,
      codigo,
      descricao: i.description,
      anexo: i.annex,
      tpRBSN: i.tpRBSN,
      tpDoacao: i.tpDoacao,
      tratamentos: s.tratamentos.filter((t) => inForce(t.vigencia, itDate)).map((t) => ({ ...t, vigencia })),
      reducoes: (['CBS', 'IBSMun', 'IBSUF'] as const).map((tributo) => ({
        tributo,
        pRed: num(tributo === 'CBS' ? i.pRedCBS : i.pRedIBS),
        vigencia,
      })),
      dfe: i.dfe.map((modelo) => {
        const sigla = curadoria.siglas.get(modelo);
        if (sigla === undefined) throw new Error(`so-no-it.json: ${codigo} com modelo ${modelo} sem sigla`);
        return { sigla, modelo, vigencia };
      }),
      vigencia,
      atualizadoEm: i.updatedAt,
      fundamento: [],
    });
  }

  const classTrib: RegistroClassTrib[] = [...calc.classTrib, ...emprestados].map(({ _id, fundamento, ...c }) => {
    const base = { ...c, legal: { lc214: null, url: null, fundamento } };
    const at = (v: Vigencia): DataIso => (inForce(v, itDate) ? itDate : v.inicio);
    const tr = c.tratamentos.find((t) => inForce(t.vigencia, at(c.vigencia)));
    const trRegular = tr ? (treatment.get(tr.tratamento)?.indicadores.exigeGrupoTribRegular ?? false) : false;
    if (c.familia !== 'CBS_IBS') {
      return {
        ...base,
        nome: null,
        grupos: { ...c.grupos, gTribRegular: ind(trRegular), gpBioDiferenca: null },
        fontes: [ids.calculadora],
      };
    }
    const i = (itByCode.get(c.codigo) ?? []).find((x) => x.validity.inicio === c.vigencia.inicio);
    if (!i) {
      if (inForce(c.vigencia, itDate) || c.vigencia.inicio > itDate)
        push('classTrib', c.codigo, 'presenca', 'presente', 'ausente');
      return {
        ...base,
        nome: null,
        grupos: { ...c.grupos, gTribRegular: ind(trRegular), gpBioDiferenca: null },
        fontes: [ids.calculadora],
      };
    }
    const d = at(c.vigencia);
    const check = (field: string, cv: unknown, iv: unknown): void => {
      if (JSON.stringify(cv) !== JSON.stringify(iv)) push('classTrib', c.codigo, field, cv, iv);
    };
    check('cst', c.cst, i.cst);
    check('rateKind', c.tipoDeAliquota, i.rateKind);
    check('validity.to', c.vigencia.fim, i.validity.fim);
    check('tpRBSN', c.tpRBSN, i.tpRBSN);
    check('annex', c.anexo, i.annex);
    check('tpDoacao', c.tpDoacao, i.tpDoacao);
    for (const [field, col] of CLASS_FIELDS) {
      const iv: Indicador =
        field === 'gCredPresOper' ? (i.indicators[col] ? 'permitido' : 'vedado') : ind(i.indicators[col] === true);
      check(field, c.grupos[field], iv);
    }
    check('gTribRegular', ind(trRegular), ind(i.indicators.ind_gTribRegular === true));
    const red = (t: string): string => num(c.reducoes.find((r) => r.tributo === t && inForce(r.vigencia, d))?.pRed);
    check('pRedCBS', red('CBS'), num(i.pRedCBS));
    check('pRedIBSUF', red('IBSUF'), num(i.pRedIBS));
    check('pRedIBSMun', red('IBSMun'), num(i.pRedIBS));
    const calcDfe = [
      ...new Set(c.dfe.filter((x) => itModels.has(x.modelo) && inForce(x.vigencia, d)).map((x) => x.modelo)),
    ].sort((a, b) => a - b);
    for (const m of new Set([...calcDfe, ...i.dfe])) {
      if (calcDfe.includes(m) !== i.dfe.includes(m)) {
        push('classTrib', c.codigo, `dfe.${m}`, calcDfe.includes(m), i.dfe.includes(m));
      }
    }
    const dfe = c.dfe.map((x) => {
      const fim = i.dfe.includes(x.modelo)
        ? undefined
        : seguemOIt.get(`classTrib:${c.codigo}:dfe.${x.modelo}`)?.ultimoDia;
      return fim === undefined || !inForce(x.vigencia, d) ? x : { ...x, vigencia: { ...x.vigencia, fim } };
    });
    for (const modelo of i.dfe) {
      const sigla = curadoria.siglas.get(modelo);
      if (calcDfe.includes(modelo) || !seguemOIt.has(`classTrib:${c.codigo}:dfe.${modelo}`) || sigla === undefined)
        continue;
      dfe.push({ sigla, modelo, vigencia: c.vigencia });
    }
    dfe.sort((x, y) => x.modelo - y.modelo || (x.vigencia.inicio < y.vigencia.inicio ? -1 : 1));
    return {
      ...base,
      dfe,
      nome: i.name,
      legal: { lc214: i.lc214, url: i.link, fundamento },
      grupos: {
        ...c.grupos,
        gTribRegular: ind(i.indicators.ind_gTribRegular === true),
        gpBioDiferenca: ind(i.indicators.ind_gpBioDiferenca === true),
      },
      fontes: soNoIt.has(c.codigo) ? [ids.it] : [ids.calculadora, ids.it],
    };
  });
  for (const i of it.classTrib) {
    if (
      !soNoIt.has(i.code) &&
      !calc.classTrib.some(
        (c) => c.familia === 'CBS_IBS' && c.codigo === i.code && c.vigencia.inicio === i.validity.inicio,
      )
    ) {
      push('classTrib', i.code, 'presenca', 'ausente', 'presente');
    }
  }
  conflicts.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { cst, classTrib, conflicts };
}

/** Confronta os conflitos com o ledger: devolve os novos (fora do ledger) e as entradas que não aconteceram. */
export function reconcile(
  conflicts: readonly Conflict[],
  ledger: readonly LedgerEntry[],
): { unexpected: Conflict[]; stale: LedgerEntry[] } {
  const known = new Set(ledger.map((l) => l.id));
  const seen = new Set(conflicts.map((c) => c.id));
  return {
    unexpected: conflicts.filter((c) => !known.has(c.id)),
    stale: ledger.filter((l) => !seen.has(l.id)),
  };
}
