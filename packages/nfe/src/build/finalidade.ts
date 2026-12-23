/**
 * Tipo da nota de crédito e de débito contra a finalidade e a operação (NT 2025.002 v1.61, grupo B25): regras
 * obrigatórias do modelo 55, sem exceção nem critério da UF, que saem só da identificação da nota (ADR 0012).
 */

import type { Issues } from '../issues.ts';
import type { DadosNfe } from '../model.ts';
import type { Instante } from '../time.ts';
import { formatarDh } from '../time.ts';

/** Ano em que a nota de crédito 02 (crédito presumido de IBS na ZFM, art. 450, § 1º, da LC 214/2025) passa a existir. */
const ANO_DO_CREDITO_02 = 2029;

/**
 * - nota de crédito (finNFe 5) sem `tpNFCredito`, 1164 (B25.2-20);
 * - nota de débito (finNFe 6) que não é de saída, 1162 (B25-120), ou sem `tpNFDebito`, 1009 (B25.1-20);
 * - `tpNFDebito` fora da nota de débito, 1139 (B25.1-10), e `tpNFCredito` fora da de crédito, 1163 (B25.2-10);
 * - `tpNFCredito` 02 emitido antes de 2029, 1145 (B25.2-30). Na virada do ano, vale a leitura em UTC,
 *   a primeira a chegar a 2029: a conferência só recusa o que é de 2028 em todos os fusos.
 */
export function tipoDaNota(input: DadosNfe, finNFe: string, emissao: Instante, issues: Issues): void {
  const { tpNF, tpNFCredito, tpNFDebito } = input;
  if (finNFe === '5') {
    if (tpNFCredito === undefined)
      issues.add('tpNFCredito', 'campo_obrigatorio', 'a nota de crédito informa o tipo dela (B25.2-20, rejeição 1164)');
  } else if (tpNFCredito !== undefined) {
    issues.add(
      'tpNFCredito',
      'combinacao_invalida',
      `tpNFCredito só vai na nota de crédito, finNFe 5, e a nota é finNFe ${finNFe} (B25.2-10, rejeição 1163)`,
    );
  }
  if (finNFe === '6') {
    if (tpNF !== '1')
      issues.add('tpNF', 'combinacao_invalida', 'a nota de débito é de saída, tpNF 1 (B25-120, rejeição 1162)');
    if (tpNFDebito === undefined)
      issues.add('tpNFDebito', 'campo_obrigatorio', 'a nota de débito informa o tipo dela (B25.1-20, rejeição 1009)');
  } else if (tpNFDebito !== undefined) {
    issues.add(
      'tpNFDebito',
      'combinacao_invalida',
      `tpNFDebito só vai na nota de débito, finNFe 6, e a nota é finNFe ${finNFe} (B25.1-10, rejeição 1139)`,
    );
  }
  if (finNFe === '5' && tpNFCredito === '02' && Number(formatarDh(emissao, 0).slice(0, 4)) < ANO_DO_CREDITO_02)
    issues.add(
      'tpNFCredito',
      'combinacao_invalida',
      `a nota de crédito 02 só pode ser emitida a partir de ${ANO_DO_CREDITO_02} (B25.2-30, rejeição 1145)`,
    );
}
