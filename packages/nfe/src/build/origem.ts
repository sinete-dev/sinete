/** A nota de origem no IBS e na CBS (`DadosNfe.origemIbsCbs`). */
import type { RegimeDaVirada } from '@sinete/core';
import { REGIMES_DA_VIRADA, regimeNaData, relogioFixo } from '@sinete/core';
import reforma from '../data/reforma.json' with { type: 'json' };
import type { Issues } from '../issues.ts';
import type { DadosNfe } from '../model.ts';
import type { Instante } from '../time.ts';
import { formatarDh } from '../time.ts';

type Finalidades = { readonly finNFe: string[]; readonly tpNFCredito: string[]; readonly tpNFDebito: string[] };

type Finalidade = { readonly [K in 'finNFe' | 'tpNFCredito' | 'tpNFDebito']?: string | undefined };

const pertence = (e: Finalidade, f: Finalidades): boolean =>
  f.finNFe.includes(e.finNFe ?? '1') ||
  f.tpNFCredito.includes(e.tpNFCredito ?? '') ||
  f.tpNFDebito.includes(e.tpNFDebito ?? '');

/** Devolução ou retorno: a alíquota tem de ser a da operação original (LC 214/2025, art. 17). */
export function devolveOperacao(e: DadosNfe): boolean {
  return pertence(e, reforma.origem.devolucao);
}

/** Nota que a NT deixa repetir as alíquotas da operação de origem: a única que aceita `origemIbsCbs`. */
export function podeSeguirOrigem(e: Finalidade): boolean {
  return pertence(e, reforma.origem.podeSeguir);
}

/** O aviso `devolucao_sem_origem`, com o texto da finalidade da nota. `dia` é o fato gerador usado no cálculo. */
export function avisoSemOrigem(e: DadosNfe, dia: string): string {
  const calculo = `as alíquotas calculadas e a soma de IBS e CBS no total seguem o fato gerador de ${dia}`;
  if (devolveOperacao(e))
    return `nota sem a data e o regime da operação de origem: ${calculo}, e têm de ser as da operação original; informe origemIbsCbs`;
  const nota =
    e.finNFe === '2' ? 'complemento' : e.tpNFCredito === '04' ? 'redução de valores' : 'nota de multa e juros';
  return `${nota} sem a data e o regime da nota de origem: ${calculo}, e podem não ser as dela; se a origem saiu com outras alíquotas ou com outra soma no total, informe origemIbsCbs`;
}

function meioDia(dia: string): Instante | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return undefined;
  try {
    const instante = relogioFixo(`${dia}T12:00:00-03:00`).agora();
    // 30/02 vira 02/03 em algumas runtimes.
    return formatarDh(instante, -180).startsWith(dia) ? instante : undefined;
  } catch {
    return undefined;
  }
}

/** Data e regime da origem, ou `undefined` quando a nota não os informa. O que falta ou não combina vira ocorrência. */
export function conferirOrigemIbsCbs(
  entrada: DadosNfe,
  issues: Issues,
): { readonly fatoGerador: Instante; readonly regime: RegimeDaVirada | undefined } | undefined {
  const o = entrada.origemIbsCbs;
  if (o === undefined) return undefined;
  if (!podeSeguirOrigem(entrada)) {
    issues.add(
      'origemIbsCbs',
      'combinacao_invalida',
      'origemIbsCbs só se usa em devolução, retorno, complemento, multa e juros ou redução de valores (NT 2025.002, UB18-10, exceção 2)',
    );
    return undefined;
  }
  const fatoGerador = meioDia(o.fatoGerador);
  if (fatoGerador === undefined) {
    issues.add('origemIbsCbs.fatoGerador', 'campo_invalido', 'dia do fato gerador da origem inválido; use AAAA-MM-DD');
    return undefined;
  }
  // Fato gerador depois da emissão é aceito: a origem pode ser uma nota emitida em fevereiro para entrega em março.
  if (o.regime === undefined && regimeNaData(o.fatoGerador) !== undefined)
    issues.add(
      'origemIbsCbs.regime',
      'campo_obrigatorio',
      'de 01/01 a 28/02/2027 a data não diz com que alíquotas a nota de origem saiu; informe o regime dela',
    );
  if (o.regime !== undefined && !Object.hasOwn(REGIMES_DA_VIRADA, o.regime)) {
    issues.add(
      'origemIbsCbs.regime',
      'campo_invalido',
      `regime da origem inválido; use ${Object.keys(REGIMES_DA_VIRADA).join(', ')}`,
    );
    return undefined;
  }
  return { fatoGerador, regime: o.regime };
}
