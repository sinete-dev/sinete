/**
 * A recusa que mantém os bytes (ADR 0010, ajustes 9 e 10) também conta como rejeição na SEFAZ: mais de 30 iguais podem
 * bloquear o emitente (MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e 3.00b Visão Geral, item 8.2). O emissor a conta no mesmo
 * lugar da barreira da recusa repetida (`registrarRecusa`), com o resumo dos bytes, e a retomada automática espaça as
 * tentativas com essa conta. O `emitir` e o `retomar` pedidos pelo integrador não esperam.
 */

import type { Relogio } from '@sinete/core';
import type { ProvaNaSefaz } from './cstat.ts';
import { loteNaFila, passaComOTempo, podeEstarNaSefaz, provaQueFica } from './cstat.ts';
import type { TipoDocumento } from './desfecho.ts';
import type { Recusa, RecusaRegistrada, RegistroTransmissao, TransmissaoStore } from './store.ts';

/** O MOC não dá janela para as 30 rejeições. Um mês cobre qualquer prazo de transmissão em contingência. */
export const JANELA_RECUSA_PENDENTE_MS: number = 30 * 24 * 60 * 60 * 1000;
/** Rejeições iguais antes de espaçar. Com o espaço abaixo, são até 30 em 168 horas, o prazo da contingência. */
const RECUSAS_ANTES_DE_ESPACAR = 10;
/** A prova de que a SEFAZ tem o documento não vence com a conta das rejeições: a leitura dela pede 10 anos. */
export const JANELA_DA_PROVA_MS: number = 10 * 365 * 24 * 60 * 60 * 1000;
const ESPACO_MS = 8 * 60 * 60 * 1000;

/** SHA-256 do texto, em hexadecimal: o que o store lembra de uma recusa. */
export async function resumo(xml: string): Promise<string> {
  const d = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(xml));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * A marca de que o aviso do número preso já saiu vai no começo do `xMotivo` da sequência de recusas do documento. É o
 * único dado da gravação pendente que um store já existente aceita mudar e devolve sem coluna nova: a linha dos bytes só
 * tem um alerta, e a `ref` é do integrador, que pode guardá-la numa coluna de tamanho fixo. No começo e curta, ela
 * sobrevive num store que corta o texto. A sequência é dos bytes (`digest`), então outra gravação avisa de novo.
 */
const MARCA = '[avisado] ';
/** Tamanho do `xMotivo` no leiaute da SEFAZ (`TMotivo`): a marca não o faz passar disso. */
const TAMANHO_DO_MOTIVO = 255;

/**
 * Uma resposta de que a SEFAZ tem o documento, ou o recebeu num lote. A rejeição seguinte (656, 203, 999) não a
 * desmente: as duas ficam na mesma linha do store, a rejeição nos campos e esta numa segunda marca do `xMotivo`,
 * `[visto 204] `, ou `[visto 103 351000000000001,351000000000002] `, com os recibos. Ela não vence.
 */
export type Evidencia = Omit<ProvaNaSefaz, 'xMotivo'>;

/** Acima disto a marca não caberia no `xMotivo`: fica sem os recibos, e só a consulta da chave decide. */
const MAXIMO_DE_RECIBOS = 8;
const VISTO = /^\[visto (\w+)(?: ([\d,]+))?\] /;
function marcaDoVisto({ cStat, recibos }: Evidencia): string {
  const cabem =
    recibos !== undefined && recibos.length <= MAXIMO_DE_RECIBOS && recibos.every((r) => /^\d{1,15}$/.test(r));
  return `[visto ${cStat}${cabem ? ` ${recibos.join(',')}` : ''}] `;
}

/** A evidência, se é destes bytes. */
export const evidenciaDestes = (r: RecusaLida | undefined, digest: string): Evidencia | undefined =>
  r?.digest === digest ? r.evidencia : undefined;

/** O que o emissor guarda: o motivo da SEFAZ, com as marcas. */
const paraGuardar = (r: Recusa, avisado: boolean, evidencia: Evidencia | undefined): Recusa => {
  const visto =
    evidencia === undefined || (evidencia.cStat === r.cStat && evidencia.recibos === undefined)
      ? ''
      : marcaDoVisto(evidencia);
  const marcas = (avisado ? MARCA : '') + visto;
  return marcas === '' ? r : { ...r, xMotivo: (marcas + r.xMotivo).slice(0, TAMANHO_DO_MOTIVO) };
};

/** A recusa lembrada pelo store, com o `xMotivo` da SEFAZ e a marca à parte. */
export interface RecusaLida extends RecusaRegistrada {
  /** O aviso do número preso já saiu para os bytes desta sequência. */
  readonly avisado: boolean;
  readonly evidencia?: Evidencia;
}

/** Única leitura de `recusaRecente` no pacote: a marca sai do texto aqui, e nenhum erro, alerta ou log a mostra. */
export async function lerRecusa(
  store: TransmissaoStore,
  tipo: TipoDocumento,
  ref: string,
  janelaMs: number,
): Promise<RecusaLida | undefined> {
  const r = await store.recusaRecente?.(tipo, ref, janelaMs);
  if (r === undefined) return undefined;
  const avisado = r.xMotivo.startsWith(MARCA);
  const semAviso = avisado ? r.xMotivo.slice(MARCA.length) : r.xMotivo;
  const m = VISTO.exec(semAviso);
  if (m !== null) {
    const [marca, cStat, recibos] = m as unknown as [string, string, string | undefined];
    const evidencia = { cStat, ...(recibos === undefined ? {} : { recibos: recibos.split(',') }) };
    return { ...r, xMotivo: semAviso.slice(marca.length), avisado, evidencia };
  }
  // O store cortou a marca no meio: a prova existiu, e o que falta dela não se adivinha.
  if (semAviso.startsWith('[visto')) {
    return { ...r, xMotivo: '', avisado, evidencia: { cStat: /^\[visto (\d{3})/.exec(semAviso)?.[1] ?? '103' } };
  }
  const lida = { ...r, xMotivo: semAviso, avisado };
  return podeEstarNaSefaz(tipo, r.cStat) ? { ...lida, evidencia: { cStat: r.cStat } } : lida;
}

/** A sequência de rejeições do documento; `undefined` quando o store não lembra ou falhou. */
export async function sequenciaDeRecusas(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  janelaMs: number = JANELA_RECUSA_PENDENTE_MS,
): Promise<RecusaLida | undefined> {
  try {
    return await lerRecusa(store, registro.tipo, registro.ref, janelaMs);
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

/** A recusa a registrar, com as marcas: herda as da sequência anterior destes bytes, que o registro novo apagaria. */
export function comMarcas(anterior: RecusaLida | undefined, recusa: Recusa, nova: Evidencia | undefined): Recusa {
  const avisado = anterior?.avisado === true && anterior.digest === recusa.digest;
  return paraGuardar(recusa, avisado, provaQueFica(evidenciaDestes(anterior, recusa.digest), nova));
}

/** Os avisos deste processo, para o store sem memória de recusas ou em que a marca não foi gravada. */
const avisados = new WeakMap<TransmissaoStore, Set<string>>();
const chaveDoAviso = (r: RegistroTransmissao): string => `${r.tipo}\u0000${r.ref}\u0000${r.gravacao}`;

/** O aviso do número preso já saiu para estes bytes? `sequencia` é a lida do store, se houver. */
export async function jaAvisouPreso(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  sequencia: RecusaLida | undefined,
): Promise<boolean> {
  if (avisados.get(store)?.has(chaveDoAviso(registro)) === true) return true;
  return sequencia?.avisado === true && sequencia.digest === (await resumo(registro.xml));
}

/**
 * Marca que o aviso saiu. No store, registra de novo a última recusa, com a marca: a conta soma 1, para o lado seguro. A
 * falha do banco não segura o aviso, e aí vale a marca deste processo.
 */
export async function marcarAvisoPreso(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  sequencia: RecusaLida | undefined,
): Promise<void> {
  const deste = avisados.get(store) ?? new Set<string>();
  avisados.set(store, deste.add(chaveDoAviso(registro)));
  if (sequencia === undefined) return;
  try {
    const { digest, cStat, xMotivo, evidencia } = sequencia;
    const recusa = paraGuardar({ digest, cStat, xMotivo }, true, evidencia);
    await store.registrarRecusa?.(registro.tipo, registro.ref, recusa, JANELA_RECUSA_PENDENTE_MS);
  } catch {
    // Outro processo pode avisar de novo.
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
  if (r === undefined || loteNaFila(r.cStat)) return false;
  const vezes = passaComOTempo(registro.tipo, r.cStat) ? r.vezes : Math.max(r.vezes, registro.tentativas);
  if (vezes < RECUSAS_ANTES_DE_ESPACAR) return false;
  if (relogio.agora().getTime() - r.recusadaEm.getTime() >= ESPACO_MS) return false;
  return r.digest === (await resumo(registro.xml));
}
