/**
 * Números do CT-e. A aritmética exata é a do `@sinete/ibs-cbs/calcular` (`Decimal` sobre `bigint`); aqui ficam só a
 * leitura da entrada e os formatos dos campos do leiaute. Um valor com mais casas do que o campo aceita é recusado,
 * nunca arredondado em silêncio: só o imposto que o montador calcula é arredondado.
 */

import { Decimal } from '@sinete/ibs-cbs/calcular';

export { Decimal };

/** O que as APIs de entrada aceitam como número. Prefira `string` (`'12.34'`): `number` perde dígitos acima de 15 algarismos. */
export type DecimalInput = string | number | bigint | Decimal;

/** Lê a entrada; texto com ponto decimal, sem milhar nem vírgula (a forma do XML). `undefined` quando não é número. */
export function lerDecimal(entrada: DecimalInput): Decimal | undefined {
  if (entrada instanceof Decimal) return entrada;
  if (typeof entrada === 'number' && !Number.isFinite(entrada)) return undefined;
  const texto = String(entrada);
  return Decimal.isDecimalText(texto) ? Decimal.parse(texto) : undefined;
}

/** Formato de um campo decimal do leiaute: dígitos inteiros e casas (ADR 0002: as casas vêm do pattern do XSD). */
export interface FormatoDecimal {
  readonly nome: string;
  readonly digitosInteiros: number;
  readonly casas: number;
  /** O pattern recusa zero (os tipos `Opc`). */
  readonly naoNulo?: boolean;
}

export const D1302: FormatoDecimal = { nome: 'TDec_1302', digitosInteiros: 13, casas: 2 };
export const D1302_OPC: FormatoDecimal = { nome: 'TDec_1302Opc', digitosInteiros: 13, casas: 2, naoNulo: true };
export const D0302: FormatoDecimal = { nome: 'TDec_0302', digitosInteiros: 3, casas: 2 };
export const D0302_OPC: FormatoDecimal = { nome: 'TDec_0302Opc', digitosInteiros: 3, casas: 2, naoNulo: true };
export const D1104: FormatoDecimal = { nome: 'TDec_1104', digitosInteiros: 11, casas: 4 };
export const D1203_OPC: FormatoDecimal = { nome: 'TDec_1203Opc', digitosInteiros: 12, casas: 3, naoNulo: true };

export const D0302_0303: FormatoDecimal = { nome: 'TDec_0302_0303', digitosInteiros: 3, casas: 3 };
export const D0906_OPC: FormatoDecimal = { nome: 'TDec_0906Opc', digitosInteiros: 9, casas: 6, naoNulo: true };

/** Por que o valor não cabe no formato, ou `undefined` se cabe sem perder dígitos. */
export function problemaDeFormato(valor: Decimal, formato: FormatoDecimal): string | undefined {
  if (valor.isNegative()) return 'valor negativo';
  if (formato.naoNulo && valor.isZero()) return 'valor zero não é aceito neste campo';
  const [inteiro = '', fracao = ''] = valor.stripZeros().toString().split('.');
  if (fracao.length > formato.casas) return `mais de ${formato.casas} casas decimais`;
  if (inteiro.length > formato.digitosInteiros) return `mais de ${formato.digitosInteiros} dígitos inteiros`;
  return undefined;
}

/** Texto do valor com as casas fixas do formato (`0` sai como `0.00`, que todo pattern do leiaute aceita). */
export function formatarDecimal(valor: Decimal, formato: FormatoDecimal): string {
  return valor.toFixed(formato.casas);
}
