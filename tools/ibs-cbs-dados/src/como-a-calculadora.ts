/**
 * O dataset sem o que o IT acrescentou, para comparar com a Calculadora fixada, que não conhece a versão nova da tabela.
 * Fica fora de `ligacoes.ts` porque os testes dos pacotes o importam, e a cobertura mede o que eles carregam.
 */
import type { TabelasDoDataset } from '../../../packages/ibs-cbs-dados/src/types.ts';
import type { SoNoIt } from './ligacoes.ts';
import type { LedgerEntry } from './merge.ts';

/** As tabelas como a Calculadora fixada as vê: sem os códigos, os DF-e e as ligações que só o IT traz. */
export function comoACalculadora(
  tabelas: TabelasDoDataset,
  curadoria: SoNoIt,
  ledger: readonly LedgerEntry[],
): Pick<TabelasDoDataset, 'classTrib' | 'atorClassTrib' | 'aplicabilidadeNcm'> {
  const novos = new Set(curadoria.entries.map((x) => x.codigo));
  const segue = new Map(ledger.filter((l) => l.segue === 'it').map((l) => [l.id, l]));
  return {
    classTrib: tabelas.classTrib
      .filter((c) => c.familia !== 'CBS_IBS' || !novos.has(c.codigo))
      .map((c) => ({
        ...c,
        dfe: c.dfe.flatMap((d) => {
          const l = c.familia === 'CBS_IBS' ? segue.get(`classTrib:${c.codigo}:dfe.${d.modelo}`) : undefined;
          if (l === undefined) return [d];
          if (l.ultimoDia === undefined) return [];
          return [d.vigencia.fim === l.ultimoDia ? { ...d, vigencia: { ...d.vigencia, fim: c.vigencia.fim } } : d];
        }),
      })),
    atorClassTrib: tabelas.atorClassTrib
      .filter((l) => !novos.has(l.cClassTrib))
      .map((l) => {
        const r = curadoria.restritos.find((x) => x.codigo === l.cClassTrib && x.ultimoDia === l.vigencia.fim);
        return r === undefined ? l : { ...l, vigencia: { ...l.vigencia, fim: null } };
      }),
    aplicabilidadeNcm: tabelas.aplicabilidadeNcm.filter((l) => !novos.has(l.cClassTrib)),
  };
}
