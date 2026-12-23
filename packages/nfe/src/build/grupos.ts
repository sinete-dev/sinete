/**
 * Grupos do item que a finalidade da nota veda ou exige (NT 2025.002 v1.61 e NT 2026.008 v1.02): regras obrigatórias que
 * saem só do documento (ADR 0012).
 */

import type { Ambiente } from '@sinete/core';
import reforma from '../data/reforma.json' with { type: 'json' };
import type { Issues } from '../issues.ts';
import type { DadosNfe, Item } from '../model.ts';

/** Notas de crédito e de débito que desfazem uma operação e levam os tributos dela (UA01-10, exceção 1). */
const CREDITO_COM_TRIBUTOS: ReadonlySet<string> = new Set(['03', '04', '06']);
const DEBITO_COM_TRIBUTOS: ReadonlySet<string> = new Set(['07', '09']);

const previsto = (it: Item): boolean =>
  it.impostos.icms !== undefined && 'grupo' in it.impostos.icms && it.impostos.icms.grupo === 'previstoPagtoAntecip';

export interface ContextoDosGrupos {
  readonly nfce: boolean;
  readonly finNFe: string;
  /** Dia da emissão, `AAAA-MM-DD`, em cada leitura de fuso: a exigência só começa quando todas chegam à data dela. */
  readonly dias: readonly string[];
  readonly ambiente: Ambiente;
}

/**
 * - item sem ICMS e sem ISSQN, 1002 (B25-90), menos na nota de crédito, na de débito, no recebimento do pagamento por
 *   ente público (`tpOperGov` 2) e na NF-e do emitente sem IE (NT 2026.007);
 * - tributos devolvidos (`impostoDevol`) fora da devolução, 354 (UA01-10, modelo 55). A complementar não é recusada, porque a regra
 *   não diz como trata o complemento de uma devolução;
 * - ICMS previsto no pagamento antecipado fora do débito 06 e do recebimento antes do fornecimento (`tpOperGov` 4), 1280
 *   (NB01-10 e NB01-20), e a falta dele nos dois, 1281 (NB01-30, pela data de `data/reforma.json`).
 */
export function gruposDaFinalidade(input: DadosNfe, contexto: ContextoDosGrupos, issues: Issues): void {
  const { nfce, finNFe } = contexto;
  const { tpNFCredito, tpNFDebito } = input;
  const tpOperGov = input.gCompraGov?.tpOperGov;
  const creditoOuDebito = finNFe === '5' || finNFe === '6';
  const desfaz =
    (finNFe === '5' && CREDITO_COM_TRIBUTOS.has(tpNFCredito ?? '')) ||
    (finNFe === '6' && DEBITO_COM_TRIBUTOS.has(tpNFDebito ?? ''));
  const antecipado = finNFe === '6' && tpNFDebito === '06';
  const levaPrevisto = !nfce && (antecipado || tpOperGov === '4');
  const { producao, homologacao } = reforma.icmsPrevistoObrigatorio;
  const previstoObrigatorio =
    levaPrevisto &&
    input.emitente.IE !== undefined &&
    contexto.dias.every((dia) => dia >= (contexto.ambiente === 'producao' ? producao : homologacao));

  input.itens.forEach((it, n) => {
    const p = `itens[${n}]`;
    const imp = it.impostos;
    if (!nfce && it.impostoDevol !== undefined && !desfaz && finNFe !== '4' && finNFe !== '2') {
      issues.add(
        `${p}.impostoDevol`,
        'grupo_vedado',
        `tributos devolvidos só vão na devolução, e a nota é finNFe ${finNFe} (UA01-10, rejeição 354)`,
      );
    }
    if (
      !creditoOuDebito &&
      tpOperGov !== '2' &&
      (nfce || input.emitente.IE !== undefined) &&
      // Sem o grupo do IBS e da CBS, o montador do item já acusou a falta.
      imp.ibsCbs !== undefined &&
      imp.icms === undefined &&
      imp.issqn === undefined
    )
      issues.add(
        `${p}.impostos.icms`,
        'campo_obrigatorio',
        'o item precisa de ICMS ou de ISSQN (B25-90, rejeição 1002)',
      );
    if (previsto(it) && !levaPrevisto)
      issues.add(
        `${p}.impostos.icms`,
        'grupo_vedado',
        'o ICMS previsto só vai na nota de débito 06 ou com tpOperGov 4 (NB01-10 e NB01-20, rejeição 1280)',
      );
    if (previstoObrigatorio && !previsto(it))
      issues.add(
        `${p}.impostos.icms`,
        'campo_obrigatorio',
        'o pagamento antecipado informa o ICMS previsto, grupo previstoPagtoAntecip (NB01-30, rejeição 1281)',
      );
  });
}
