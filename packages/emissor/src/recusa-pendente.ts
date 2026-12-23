/**
 * A recusa que mantém os bytes (ADR 0010, ajustes 9 e 10) também conta como rejeição na SEFAZ: mais de 30 iguais podem
 * bloquear o emitente (MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e 3.00b Visão Geral, item 8.2). O emissor a conta no mesmo
 * lugar da barreira da recusa repetida (`registrarRecusa`), com o resumo dos bytes, e a retomada automática espaça as
 * tentativas com essa conta. O `emitir` e o `retomar` pedidos pelo integrador não esperam.
 */

import type { Relogio } from '@sinete/core';
import { passaComOTempo } from './cstat.ts';
import type { RecusaRegistrada, RegistroTransmissao, TransmissaoStore } from './store.ts';

/** O MOC não dá janela para as 30 rejeições. Um mês cobre qualquer prazo de transmissão em contingência. */
export const JANELA_RECUSA_PENDENTE_MS: number = 30 * 24 * 60 * 60 * 1000;
/** Rejeições iguais antes de espaçar. Com o espaço abaixo, são até 30 em 168 horas, o prazo da contingência. */
const RECUSAS_ANTES_DE_ESPACAR = 10;
const ESPACO_MS = 8 * 60 * 60 * 1000;

/** SHA-256 do texto, em hexadecimal: o que o store lembra de uma recusa. */
export async function resumo(xml: string): Promise<string> {
  const d = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(xml));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Quantas vezes seguidas a última rejeição destes bytes se repetiu; 0 quando o store não lembra. */
export async function vezesDaRecusa(store: TransmissaoStore, registro: RegistroTransmissao): Promise<number> {
  try {
    return (await store.recusaRecente?.(registro.tipo, registro.ref, JANELA_RECUSA_PENDENTE_MS))?.vezes ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Os bytes voltaram rejeitados vezes demais, e a última rejeição foi há pouco: a retomada espera. A conta é a maior entre
 * as rejeições iguais seguidas e as tentativas da gravação: um 999 no meio recomeça a primeira, e a limpeza da tabela de
 * recusas a apaga, mas as tentativas ficam com os bytes. As tentativas incluem as de uma queda, então não valem para a
 * rejeição que passa com o tempo: um 999 na volta do serviço não segura o documento. A conta é só proteção: se o banco
 * falhar nela, a retomada segue.
 */
export async function esperaPelaRecusa(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  relogio: Relogio,
): Promise<boolean> {
  let r: RecusaRegistrada | undefined;
  try {
    r = await store.recusaRecente?.(registro.tipo, registro.ref, JANELA_RECUSA_PENDENTE_MS);
  } catch {
    return false;
  }
  if (r === undefined) return false;
  const vezes = passaComOTempo(registro.tipo, r.cStat) ? r.vezes : Math.max(r.vezes, registro.tentativas);
  if (vezes < RECUSAS_ANTES_DE_ESPACAR) return false;
  if (relogio.agora().getTime() - r.recusadaEm.getTime() >= ESPACO_MS) return false;
  return r.digest === (await resumo(registro.xml));
}
