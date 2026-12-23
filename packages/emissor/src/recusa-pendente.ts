/**
 * A recusa que mantém os bytes (ADR 0010, ajustes 9 e 10) também conta como rejeição na SEFAZ: mais de 30 iguais podem
 * bloquear o emitente (MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e 3.00b Visão Geral, item 8.2). O emissor a conta no mesmo
 * lugar da barreira da recusa repetida (`registrarRecusa`), com o resumo dos bytes, e a retomada automática espaça as
 * tentativas com essa conta. O `emitir` e o `retomar` pedidos pelo integrador não esperam.
 */

import type { Relogio } from '@sinete/core';
import { passaComOTempo } from './cstat.ts';
import type { Desfecho } from './desfecho.ts';
import type { Instante, RecusaRegistrada, RegistroTransmissao, TransmissaoStore } from './store.ts';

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

/** A sequência de rejeições do documento; `undefined` quando o store não lembra ou falhou. */
export async function sequenciaDeRecusas(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
): Promise<RecusaRegistrada | undefined> {
  try {
    return await store.recusaRecente?.(registro.tipo, registro.ref, JANELA_RECUSA_PENDENTE_MS);
  } catch {
    return undefined;
  }
}

/** Quantas vezes seguidas a SEFAZ deu a estes bytes a última recusa lembrada; 0 sem memória, ou se ela é de outro XML. */
export async function vezesDestesBytes(
  r: RecusaRegistrada | undefined,
  registro: RegistroTransmissao,
): Promise<number> {
  return r !== undefined && r.digest === (await resumo(registro.xml)) ? r.vezes : 0;
}

/**
 * A marca de que o aviso do número preso já saiu mora na memória de recusas, com esta chave no lugar da `ref`: vale nos
 * stores que já existem, sem coluna nem método novo. O resumo é o dos bytes, então outra gravação avisa de novo.
 */
const refDoAviso = (ref: string): string => `${ref}:numero-preso`;

const refDaTentativa = (ref: string): string => `${ref}:ultima-tentativa`;

/**
 * Lembra a hora de um envio que não decidiu, pelo relógio do banco. O store só conta as tentativas da retomada em lote, e
 * o `descartar` precisa saber também das feitas à mão: logo depois de um envio, a consulta ainda pode não mostrar a nota.
 */
export async function marcarTentativa(store: TransmissaoStore, registro: RegistroTransmissao): Promise<void> {
  const marca = { digest: await resumo(registro.xml), cStat: '0', xMotivo: 'envio sem decisão' };
  await store.registrarRecusa?.(registro.tipo, refDaTentativa(registro.ref), marca, JANELA_RECUSA_PENDENTE_MS);
}

/** A hora do último envio sem decisão; `undefined` se não houve, ou se o store não lembra. */
export async function ultimaTentativa(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
): Promise<Instante | undefined> {
  const m = await store.recusaRecente?.(registro.tipo, refDaTentativa(registro.ref), JANELA_RECUSA_PENDENTE_MS);
  return m?.recusadaEm;
}

/** O aviso do número preso já saiu para estes bytes? Se o banco falhar, não: repetir é melhor do que calar. */
export async function jaAvisouPreso(store: TransmissaoStore, registro: RegistroTransmissao): Promise<boolean> {
  try {
    const m = await store.recusaRecente?.(registro.tipo, refDoAviso(registro.ref), JANELA_RECUSA_PENDENTE_MS);
    return m !== undefined && m.digest === (await resumo(registro.xml));
  } catch {
    return false;
  }
}

/** Marca que o aviso saiu. A falha do banco não o segura. */
export async function marcarAvisoPreso(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  d: Desfecho,
): Promise<void> {
  try {
    const cStat = 'cStat' in d && d.cStat !== undefined ? d.cStat : '999';
    const recusa = { digest: await resumo(registro.xml), cStat, xMotivo: 'aviso de número preso enviado' };
    await store.registrarRecusa?.(registro.tipo, refDoAviso(registro.ref), recusa, JANELA_RECUSA_PENDENTE_MS);
  } catch {
    // Sem a marca, a próxima retomada avisa outra vez.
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
  const r = await sequenciaDeRecusas(store, registro);
  if (r === undefined) return false;
  const vezes = passaComOTempo(registro.tipo, r.cStat) ? r.vezes : Math.max(r.vezes, registro.tentativas);
  if (vezes < RECUSAS_ANTES_DE_ESPACAR) return false;
  if (relogio.agora().getTime() - r.recusadaEm.getTime() >= ESPACO_MS) return false;
  return r.digest === (await resumo(registro.xml));
}
