/**
 * Um caso contra os dois lados: o motor local (`calcularEm`) e a Calculadora (`POST /calculadora/regime-geral`).
 */

import type { ProvedorDeAliquotas } from '@sinete/ibs-cbs/aliquotas';
import type { Roc } from '@sinete/ibs-cbs/calcular';
import { calcularEm } from '@sinete/ibs-cbs/calcular';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import conflitos from '../../ibs-cbs-dados/conflicts.json' with { type: 'json' };
import soNoIt from '../../ibs-cbs-dados/so-no-it.json' with { type: 'json' };
import { comoACalculadora } from '../../ibs-cbs-dados/src/como-a-calculadora.ts';
import type { SoNoIt } from '../../ibs-cbs-dados/src/ligacoes.ts';
import type { LedgerEntry } from '../../ibs-cbs-dados/src/merge.ts';
import type { Flat } from './compare.ts';
import { diff, flattenOracle, flattenRoc, toApi } from './compare.ts';
import type { OracleCase } from './generate.ts';
import type { Divergence } from './ledger.ts';

/** `typed`: recusa reconhecida (erro tipado do motor, 4xx da Calculadora); o resto é falha inesperada. */
export type Side<T> = { ok: true; value: T } | { ok: false; error: string; typed: boolean };

export interface CaseResult {
  readonly engine: Side<Roc>;
  readonly oracle: Side<unknown>;
  readonly divergences: readonly Divergence[];
  /** Projeção plana da resposta da Calculadora, quando ela calculou. */
  readonly oracleFlat?: Flat;
}

/**
 * O dataset do motor na comparação: o embarcado com o redutor de compras governamentais da Calculadora fixada (0, sem
 * data de fim). O oficial vem de resolução do Senado (`tools/ibs-cbs-dados/redutor.json`), que ela ainda não tem; com
 * os dois lados no mesmo redutor, a comparação confere o cálculo e a redistribuição do art. 473. Saem também os
 * códigos, os DF-e e as ligações que só o IT traz, porque ela não os conhece.
 */
export function datasetDaCalculadora(): DatasetIbsCbs {
  return carregarDataset({
    ...DATASET_EMBARCADO,
    tabelas: {
      ...DATASET_EMBARCADO.tabelas,
      ...comoACalculadora(DATASET_EMBARCADO.tabelas, soNoIt as SoNoIt, conflitos.entries as readonly LedgerEntry[]),
      redutorCompraGov: [{ chave: '2026-01-01', pRedutor: '0', vigencia: { inicio: '2026-01-01', fim: null } }],
    },
  });
}

export function runEngine(c: OracleCase, dataset: DatasetIbsCbs, rates: ProvedorDeAliquotas): Side<Roc> {
  try {
    // A Calculadora é anterior à decisão do STF: janeiro e fevereiro de 2027 se comparam no regime da lei.
    const opcoes = { dataset, aliquotas: rates, data: c.date, regimeDaVirada: '2027' } as const;
    return { ok: true, value: calcularEm(c.op, opcoes) };
  } catch (e) {
    const err = e as { code?: string; motivo?: string; regime?: string; message?: string };
    const detail = [err.code, err.motivo ?? err.regime].filter(Boolean).join(':');
    const typed = typeof err.code === 'string' && err.code.startsWith('ibscbs_');
    return { ok: false, error: `${detail} ${err.message ?? String(e)}`, typed };
  }
}

export async function runOracle(api: string, c: OracleCase): Promise<Side<unknown>> {
  const res = await fetch(`${api}/calculadora/regime-geral`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(toApi(c)),
  });
  const body = (await res.json().catch(() => null)) as { detail?: string; title?: string } | null;
  if (!res.ok) {
    const typed = res.status >= 400 && res.status < 500 && typeof body?.detail === 'string';
    return { ok: false, error: `${res.status} ${body?.detail ?? body?.title ?? JSON.stringify(body)}`, typed };
  }
  return { ok: true, value: body };
}

export function compareCase(engine: Side<Roc>, oracle: Side<unknown>): CaseResult {
  if (!engine.ok && !oracle.ok) {
    // Só recusa reconhecida dos dois lados conta como concordância; falha inesperada de um deles passa pelo ledger.
    const divergences: Divergence[] = [];
    if (!engine.typed) divergences.push({ outcome: 'engine-error', engineError: engine.error });
    if (!oracle.typed) divergences.push({ outcome: 'oracle-error', oracleError: oracle.error });
    return { engine, oracle, divergences };
  }
  if (!oracle.ok) {
    return { engine, oracle, divergences: [{ outcome: 'oracle-error', oracleError: oracle.error }] };
  }
  const oracleFlat = flattenOracle(oracle.value as Parameters<typeof flattenOracle>[0]);
  if (!engine.ok) {
    return { engine, oracle, oracleFlat, divergences: [{ outcome: 'engine-error', engineError: engine.error }] };
  }
  const diffs = diff(flattenRoc(engine.value), oracleFlat);
  return { engine, oracle, oracleFlat, divergences: diffs.map((d) => ({ outcome: 'diff', diff: d })) };
}
