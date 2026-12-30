/** Leitura da chave de acesso para as regras que comparam emitentes (ADR 0012). */

import { lerChaveAcesso, lerCnpj } from '@sinete/validators';
import type { Issues } from '../issues.ts';

export const soAlfanumerico = (s: string): string => s.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/** A chave como vai no XML, sem a pontuação e em maiúsculas. A inválida é recusada no caminho dela. */
export function chaveDoXml(chave: string, caminho: string, issues: Issues): string {
  const r = lerChaveAcesso(chave, { caminho });
  if (!r.ok) issues.list.push(r.erro);
  return r.ok ? r.valor.chave : chave;
}

/**
 * Séries da nota avulsa: a chave traz o CNPJ da SEFAZ, e não o do emitente. A Nota Fiscal Fácil (`tpEmis` 3) usa
 * qualquer série, e a chave dela traz o emitente (NT 2021.002 v1.12, item 2.2).
 */
export const chaveAvulsa = ({ serie, tpEmis }: Pick<PartesDaChave, 'serie' | 'tpEmis'>): boolean =>
  tpEmis !== '3' && Number(serie) >= 890 && Number(serie) <= 919;

/** Raiz do CNPJ, ou o CPF com zeros à esquerda, como na chave: as 14 posições são CNPJ quando o DV dele confere. */
export function raiz(documento: string): string {
  const d = soAlfanumerico(documento).padStart(14, '0');
  return lerCnpj(d).ok ? d.slice(0, 8) : d;
}

/** O que estas regras leem de uma chave. */
export interface PartesDaChave {
  readonly chave: string;
  readonly cUF: string;
  readonly mod: string;
  readonly serie: string;
  readonly tpEmis?: string;
}

/**
 * Partes da referência sigilosa (`refNFeSig`), lidas pela posição: o `cNF` vem zerado e o DV é o da chave original
 * (NT 2022.003, BA02a), que a leitura comum recusaria. `undefined` fora da forma, que a montagem recusa.
 */
export function lerSigilosa(chave: string): PartesDaChave | undefined {
  const c = chave.replace(/\s/g, '').toUpperCase();
  if (!/^[0-9]{6}[0-9A-Z]{12}[0-9]{26}$/.test(c)) return undefined;
  return { chave: c, cUF: c.slice(0, 2), mod: c.slice(20, 22), serie: c.slice(22, 25), tpEmis: c.slice(34, 35) };
}

/** Emitente da chave, pela raiz. `undefined` na chave inválida e na nota avulsa. */
export function emitenteDaChave(chave: string): string | undefined {
  const r = lerChaveAcesso(chave);
  return r.ok && !chaveAvulsa(r.valor) ? raiz(r.valor.emitente) : undefined;
}
