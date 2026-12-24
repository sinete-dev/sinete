/**
 * Ligações por ator e por NCM dos códigos que só o IT tem, e o caminho de volta: o dataset sem o que o IT acrescentou,
 * para comparar com a Calculadora fixada, que não conhece a versão nova da tabela.
 */
import type {
  DataIso,
  PapelDoAtor,
  RegistroAplicabilidade,
  RegistroAtorClassTrib,
  TabelasDoDataset,
} from '../../../packages/ibs-cbs-dados/src/types.ts';
import { sortBy } from './lib.ts';
import type { LedgerEntry } from './merge.ts';

interface AtorLigado {
  readonly papel: PapelDoAtor;
  readonly ator: number;
}

/** Entrada de `entries` em `so-no-it.json`. */
export interface CodigoSoNoIt {
  readonly codigo: string;
  /** Código da Calculadora que empresta o tratamento do cálculo. */
  readonly semelhante: string;
  readonly motivo: string;
  /** Atores a que o código fica restrito. Sem ele, o código serve a qualquer um. */
  readonly atores?: readonly AtorLigado[];
  /** Código do mesmo anexo de onde vêm as NCM. */
  readonly ncmDe?: string;
}

/** Entrada de `restritos` em `so-no-it.json`: código da Calculadora que o IT restringiu. */
export interface CodigoRestrito {
  readonly codigo: string;
  readonly atoresAte: readonly AtorLigado[];
  readonly ultimoDia: DataIso;
  readonly motivo: string;
}

export interface SoNoIt {
  readonly entries: readonly CodigoSoNoIt[];
  readonly restritos: readonly CodigoRestrito[];
}

type Ligacoes = Pick<TabelasDoDataset, 'atorClassTrib' | 'aplicabilidadeNcm'>;

export function ligar(tabelas: Ligacoes & Pick<TabelasDoDataset, 'classTrib'>, curadoria: SoNoIt): Ligacoes {
  const atores: RegistroAtorClassTrib[] = tabelas.atorClassTrib.map((l) => {
    const r = curadoria.restritos.find(
      (x) => x.codigo === l.cClassTrib && x.atoresAte.some((a) => a.ator === l.ator && a.papel === l.papel),
    );
    return r === undefined || l.vigencia.fim !== null ? l : { ...l, vigencia: { ...l.vigencia, fim: r.ultimoDia } };
  });
  for (const r of curadoria.restritos)
    for (const a of r.atoresAte)
      if (!atores.some((l) => l.cClassTrib === r.codigo && l.ator === a.ator && l.vigencia.fim === r.ultimoDia))
        throw new Error(`so-no-it.json: a Calculadora não liga mais o ${r.codigo} ao ator ${a.ator}; tire a entrada`);
  const ncm: RegistroAplicabilidade[] = [...tabelas.aplicabilidadeNcm];
  for (const { codigo, atores: ligados = [], ncmDe } of curadoria.entries) {
    const c = tabelas.classTrib.find((x) => x.familia === 'CBS_IBS' && x.codigo === codigo);
    if (c === undefined) throw new Error(`so-no-it.json: ${codigo} fora da tabela cClassTrib`);
    for (const { ator, papel } of ligados)
      atores.push({
        chave: `${String(ator).padStart(3, '0')}:${papel}:${c.chave}:${c.vigencia.inicio}`,
        ator,
        papel,
        chaveClassTrib: c.chave,
        cClassTrib: codigo,
        vigencia: c.vigencia,
      });
    if (ncmDe === undefined) continue;
    const origem = tabelas.aplicabilidadeNcm.filter((x) => x.familia === 'CBS_IBS' && x.cClassTrib === ncmDe);
    if (origem.length === 0) throw new Error(`so-no-it.json: ${codigo} copia as NCM do ${ncmDe}, que não tem nenhuma`);
    for (const l of origem)
      ncm.push({
        ...l,
        chave: l.chave.replace(l.chaveClassTrib, c.chave),
        chaveClassTrib: c.chave,
        cClassTrib: codigo,
      });
  }
  return { atorClassTrib: sortBy(atores, (x) => x.chave), aplicabilidadeNcm: ncm };
}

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
