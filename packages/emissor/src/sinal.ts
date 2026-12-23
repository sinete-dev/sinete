/**
 * O `signal` do emissor: o mesmo `AbortSignal` das opções dos clientes dos documentos (`EnvioOpcoes`).
 *
 * Contrato (ADR 0010, decisão 8): enquanto a chamada não gravou bytes nem começou a enviar, o abort lança o
 * `ErroTransporte` com `code: 'cancelado'` e nada muda no store; a trava, se já foi tomada, é solta no fim da chamada.
 * Depois de gravar ou de começar a enviar, o abort cancela a requisição em curso e conta como envio sem resposta: o
 * emissor não consulta nem reenvia mais nada, os bytes ficam gravados, a trava é solta, e o desfecho é `pendente` com
 * `motivo: 'sem-resposta'` e o erro `cancelado` em `causa`. `retomar` (ou a retomada automática) continua com os
 * mesmos bytes.
 */

import { ErroRespostaInvalida, ehErroSinete } from '@sinete/core';
import { ErroTransporte } from '@sinete/transport';
import { semResposta } from './desfecho.ts';
import type { RelatoDosEnvios, RespostaAoEnvio } from './envios.ts';

/** Opções de toda chamada do emissor que vai à rede, com o mesmo `signal` dos clientes dos documentos. */
export interface EnvioOpcoes {
  /** Cancela a chamada (veja o contrato no README: antes de gravar, lança; depois, `pendente`). */
  readonly signal?: AbortSignal;
}

/** O que o emissor passa ao perfil em cada envio. */
export interface EnvioDoPerfilOpcoes extends EnvioOpcoes {
  /** O perfil com `situacao` diz aqui cada envio e a resposta a ele: é o que o `descartar` sabe dos bytes. */
  readonly relato?: RelatoDosEnvios;
}

/** O erro do abort, como o transporte o lança: `ErroTransporte` com `code: 'cancelado'`. */
export function erroCancelado(signal: AbortSignal, onde: string): ErroTransporte {
  return new ErroTransporte('cancelado', `${onde}: cancelado pelo chamador`, { cause: signal.reason });
}

/** Lança o `cancelado` se o sinal já disparou. */
export function conferirSinal(signal: AbortSignal | undefined, onde: string): void {
  if (signal?.aborted === true) throw erroCancelado(signal, onde);
}

/**
 * O erro de um envio que pode ter chegado (`semResposta`), ou `undefined` se o erro é outro. A espera entre consultas
 * do recibo rejeita com o `reason` do sinal, que não é um erro do sinete: vira o `cancelado`.
 */
export function falhaSemResposta(e: unknown, signal: AbortSignal | undefined): unknown {
  if (signal?.aborted === true && e === signal.reason && !ehErroSinete(e, 'cancelado')) {
    return erroCancelado(signal, 'espera');
  }
  return semResposta(e) ? e : undefined;
}

/** O que a falha de um envio diz dele: veio uma resposta que não deu para ler, ou não veio nada. */
export const respostaDaFalha = (falha: unknown): RespostaAoEnvio => ({
  tipo: falha instanceof ErroRespostaInvalida ? 'ilegivel' : 'sem-resposta',
});

/** O sinal disparou: o emissor não começa outra chamada à rede. */
export const abortado = (signal: AbortSignal | undefined): signal is AbortSignal => signal?.aborted === true;

/**
 * A `causa` de uma pendência: com o sinal disparado, é sempre o `cancelado` (o das candidatas, ou um novo), mesmo que o
 * envio tenha antes esgotado o tempo; sem ele, a primeira candidata presente (o erro do envio, depois o da consulta).
 */
export function causaDaPendencia(signal: AbortSignal | undefined, ...candidatas: unknown[]): unknown {
  if (abortado(signal)) {
    return candidatas.find((c) => ehErroSinete(c, 'cancelado')) ?? erroCancelado(signal, 'consulta');
  }
  return candidatas.find((c) => c !== undefined);
}
