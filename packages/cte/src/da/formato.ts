/**
 * Formatos pt-BR do DACTE, feitos em string sobre a forma do XML: sem `Intl`, que muda com a versão do ICU, e sem `Date`.
 * As datas saem no fuso em que vieram. É o mesmo comportamento do `@sinete/da`, que não exporta os dele.
 */

/** Decimal do XML (`1234.5`) em `1.234,50`, com `casas` no mínimo e sem perder as que o XML tiver a mais. */
export function numero(v: string, casas = 2): string {
  if (!/^\d+(\.\d+)?$/.test(v)) return v;
  const [inteiro = '', fracao = ''] = v.split('.');
  const util = fracao.replace(/0+$/, '').padEnd(casas, '0');
  const milhar = inteiro.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.');
  return util === '' ? milhar : `${milhar},${util}`;
}

/** Toneladas em quilogramas, em string. */
export function emKg(toneladas: string): string {
  const [inteiro = '', fracao = ''] = toneladas.split('.');
  const f = fracao.padEnd(3, '0');
  return `${inteiro}${f.slice(0, 3)}.${f.slice(3) || '0'}`.replace(/^0+(?=\d)/, '');
}

/** CNPJ numérico ou alfanumérico, CPF, ou o texto como veio. */
export function documento(v: string): string {
  if (/^[0-9A-Z]{12}\d{2}$/.test(v)) {
    return `${v.slice(0, 2)}.${v.slice(2, 5)}.${v.slice(5, 8)}/${v.slice(8, 12)}-${v.slice(12)}`;
  }
  return /^\d{11}$/.test(v) ? `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6, 9)}-${v.slice(9)}` : v;
}

export function cep(v: string): string {
  return /^\d{8}$/.test(v) ? `${v.slice(0, 5)}-${v.slice(5)}` : v;
}

export function fone(v: string): string {
  return /^\d{10,11}$/.test(v) ? `(${v.slice(0, 2)}) ${v.slice(2, -4)}-${v.slice(-4)}` : v;
}

export function dataHora(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}:\d{2}))?/.exec(v);
  return m === null ? v : `${m[3]}/${m[2]}/${m[1]}${m[4] === undefined ? '' : ` ${m[4]}`}`;
}

/** Chave em onze blocos de quatro (Anexo II, 2.4). */
export function chave(v: string): string {
  return v.replace(/(.{4})(?=.)/g, '$1 ');
}
