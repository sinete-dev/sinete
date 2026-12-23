/**
 * `@sinete/cte/rejeicoes`: catálogo de rejeições do CT-e (modelos 57, 64 e 67).
 *
 * Os códigos do CT-e colidem com os da NF-e e com os do MDF-e com outro significado, então o catálogo é outro. Gerado por
 * `tools/rejeicoes-data/cte.ts` a partir das regras de validação do MOC CT-e 4.00 (Anexo I e Visão Geral) e das NT
 * posteriores, com o sha256 de cada PDF conferido. Na publicação do CT-e ele vai para o `@sinete/rejeicoes/cte` (ADR
 * 0017).
 */

import type { DicaRejeicao, Recusado, ResultadoSefaz } from '@sinete/core';
import type { CategoriaRejeicao, DescricaoTabelaRejeicoes, RegraRejeicao } from '@sinete/rejeicoes';
import table from '../data/rejeicoes-cte.json' with { type: 'json' };

export interface RejeicaoCte {
  /** `cStat`, 3 ou 4 dígitos (NT 2025.001, item 18). */
  readonly codigo: string;
  /** O MOC 4.00 não tem denegação: todo código é rejeição. */
  readonly efeito: 'rejeicao';
  /** Mensagem oficial sem o prefixo "Rejeição:", com os marcadores do documento (`[nProt:999999999999999]`). */
  readonly mensagem: string;
  /** Todas as mensagens quando o código aparece em regras com texto diferente. */
  readonly mensagens?: readonly string[];
  /** Documento e regra de origem (`MOC CT-e 4.00 Anexo I, regra G103`). */
  readonly fonte: string;
  readonly regras: readonly RegraRejeicao[];
  readonly categoria: CategoriaRejeicao;
  readonly causaProvavel?: string;
  readonly comoCorrigir?: string;
  readonly referencia?: string;
  /** Texto para quem emite o CT-e, como em `Rejeicao.orientacao`; ausente quando a correção não está na mão dele. */
  readonly orientacao?: string;
}

/** Metadados do catálogo do CT-e: versão (data de coleta) e documentos de origem com sha256. */
export const TABELA_REJEICOES_CTE: DescricaoTabelaRejeicoes = {
  versaoDoFormato: table.versaoDoFormato,
  versao: table.versao,
  fontes: table.fontes,
};

/** Todas as entradas do CT-e, em ordem numérica de código. */
export const REJEICOES_CTE: readonly RejeicaoCte[] = table.rejeicoes as readonly RejeicaoCte[];

const byCode: ReadonlyMap<string, RejeicaoCte> = new Map(REJEICOES_CTE.map((r) => [r.codigo, r]));

/** Entrada do catálogo do CT-e para o `cStat`, ou `undefined` se o código não está catalogado. */
export function rejeicaoCtePorCodigo(cStat: string): RejeicaoCte | undefined {
  return byCode.get(cStat.trim());
}

/** `DicaRejeicao` do core para o código do CT-e, quando há curadoria de causa e correção; traz a `orientacao` quando existe. */
export function dicaRejeicaoCte(cStat: string): DicaRejeicao | undefined {
  const r = rejeicaoCtePorCodigo(cStat);
  if (!r?.causaProvavel || !r.comoCorrigir) return undefined;
  return {
    causaProvavel: r.causaProvavel,
    comoCorrigir: r.comoCorrigir,
    fonte: r.referencia ?? r.fonte,
    ...(r.orientacao ? { orientacao: r.orientacao } : {}),
  };
}

/** Preenche a `dica` de um desfecho `recusado` do CT-e. Não sobrescreve uma `dica` já presente. */
export function completarRecusadoCte(desfecho: Recusado): Recusado {
  if (desfecho.dica !== undefined) return desfecho;
  const dica = dicaRejeicaoCte(desfecho.cStat);
  return dica === undefined ? desfecho : { ...desfecho, dica };
}

/** Como `completarRecusadoCte`, aceitando qualquer desfecho; só o `recusado` muda. */
export function completarResultadoCte<T, D = T>(desfecho: ResultadoSefaz<T, D>): ResultadoSefaz<T, D> {
  return desfecho.tipo === 'recusado' ? completarRecusadoCte(desfecho) : desfecho;
}
