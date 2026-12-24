/**
 * O que o emissor fez com os bytes de uma recusa, para o `retomarPendentes`. Só o emissor sabe: a decisão é do perfil,
 * e reler o store depois não distingue o próprio descarte do de outro processo, nem funciona com o banco fora do ar.
 * Fica fora do `Desfecho`, porque não é assunto de quem chama `emitir`. Interno: não sai no `index.ts`.
 */
import type { Desfecho } from './desfecho.ts';

type Recusa = Extract<Desfecho, { tipo: 'recusado' }>;

const apagados = new WeakMap<object, boolean>();
const recusas = new WeakMap<object, Recusa>();

/** Anota se os bytes da recusa saíram (`true`) ou ficaram (`false`). */
export function anotarBytes(d: object, apagou: boolean): void {
  apagados.set(d, apagou);
}

/** `undefined` quando o desfecho não veio de um emissor do `criarEmissor`. */
export const apagouOsBytes = (d: object): boolean | undefined => apagados.get(d);

/** O descarte falhou sem dizer se apagou: a recusa vai com o erro, para o motivo não se perder. */
export function anotarRecusa(erro: unknown, d: unknown): void {
  if (typeof erro === 'object' && erro !== null) recusas.set(erro, d as Recusa);
}

export const recusaDoErro = (erro: unknown): Recusa | undefined =>
  typeof erro === 'object' && erro !== null ? recusas.get(erro) : undefined;
