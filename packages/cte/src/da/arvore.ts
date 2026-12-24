/** Leitura tolerante da árvore do CT-e: o que falta vira vazio. */

import { numero } from './formato.ts';

export type Grupo = Readonly<Record<string, unknown>>;

export const grupo = (v: unknown): Grupo | undefined =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Grupo) : undefined;
export const lista = (v: unknown): readonly Grupo[] =>
  Array.isArray(v) ? v.map((x) => grupo(x) ?? {}) : grupo(v) === undefined ? [] : [v as Grupo];
export const texto = (g: Grupo | undefined, ...nomes: readonly string[]): string => {
  for (const n of nomes) if (typeof g?.[n] === 'string') return g[n];
  return '';
};
export const rotulo = (tabela: Readonly<Record<string, string>>, codigo: string): string => tabela[codigo] ?? codigo;
export const valor = (g: Grupo | undefined, ...nomes: readonly string[]): string => {
  const v = texto(g, ...nomes);
  return v === '' ? '' : numero(v);
};

/** Lista de texto simples do XML (`cInfManu`), que vem como string quando há um só. */
export const textosDaLista = (v: unknown): readonly string[] =>
  (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string');
