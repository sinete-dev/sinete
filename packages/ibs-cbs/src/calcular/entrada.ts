/** Conferência dos valores e dos grupos que chegam ao motor. */
import type { Indicador } from '@sinete/ibs-cbs-dados';
import { Decimal } from './decimal.ts';
import type { MotivoErroClassificacao } from './errors.ts';
import { ErroClassificacao } from './errors.ts';

const DECIMAL_PERCENT = /^\d{1,3}(\.\d{1,4})?$/;

export function fail(reason: MotivoErroClassificacao, message: string, item?: number): never {
  throw new ErroClassificacao(reason, message, item);
}

export function decimalInput(value: unknown, what: string, item?: number): Decimal {
  if (!Decimal.isDecimalText(value))
    fail('entrada_invalida', `${what}: decimal inválido ${JSON.stringify(value)}`, item);
  const d = Decimal.parse(value);
  if (d.isNegative()) fail('entrada_invalida', `${what}: não pode ser negativo (${value})`, item);
  return d;
}

export function percentInput(value: unknown, what: string, item?: number): Decimal {
  if (typeof value !== 'string' || !DECIMAL_PERCENT.test(value) || Number(value) > 100) {
    fail('entrada_invalida', `${what}: percentual de 0 a 100 com até 4 casas, recebido ${JSON.stringify(value)}`, item);
  }
  return Decimal.parse(value);
}

/** Confere presença contra o indicador: `obrigatorio` exige, `vedado` veda, `permitido` aceita os dois. */
export function checkGroup(
  indicator: Indicador | null,
  present: boolean,
  group: string,
  owner: string,
  item: number,
): void {
  if (indicator === 'obrigatorio' && !present) {
    fail('grupo_obrigatorio', `${owner} exige o grupo ${group}`, item);
  }
  if (indicator === 'vedado' && present) {
    fail('grupo_vedado', `${owner} não permite o grupo ${group}`, item);
  }
}
