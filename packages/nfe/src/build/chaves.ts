/** Leitura da chave de acesso para as regras que comparam emitentes (ADR 0012). */

import { lerChaveAcesso, lerCnpj } from '@sinete/validators';

export const soAlfanumerico = (s: string): string => s.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/** Séries da nota avulsa: a chave traz o CNPJ da SEFAZ, e não o do emitente. */
export const serieAvulsa = (serie: string): boolean => Number(serie) >= 890 && Number(serie) <= 919;

/** Raiz do CNPJ, ou o CPF com zeros à esquerda, como na chave: as 14 posições são CNPJ quando o DV dele confere. */
export function raiz(documento: string): string {
  const d = soAlfanumerico(documento).padStart(14, '0');
  return lerCnpj(d).ok ? d.slice(0, 8) : d;
}

/** Emitente da chave, pela raiz. `undefined` na chave inválida e na nota avulsa. */
export function emitenteDaChave(chave: string): string | undefined {
  const r = lerChaveAcesso(chave);
  return r.ok && !serieAvulsa(r.valor.serie) ? raiz(r.valor.emitente) : undefined;
}
