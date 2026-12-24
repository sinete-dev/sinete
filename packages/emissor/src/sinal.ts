/**
 * O `signal` do emissor: o mesmo `AbortSignal` das opções dos clientes dos documentos (`EnvioOpcoes`).
 *
 * Contrato (ADR 0010, decisão 8): enquanto a chamada não gravou bytes nem começou a enviar, o abort lança o
 * `ErroTransporte` com `code: 'cancelado'` e nada muda no store; a trava, se já foi tomada, é solta no fim da chamada.
 * Depois de gravar ou de começar a enviar, o abort cancela a requisição em curso e conta como envio sem resposta: o
 * emissor não consulta nem reenvia mais nada, os bytes ficam gravados, a trava é solta, e o desfecho é `pendente` com
 * `motivo: 'sem-resposta'` e o erro `cancelado` em `causa`. `retomar` (ou a retomada automática) continua com os
 * mesmos bytes. A exceção é o `semEnvio: 'liberar'`: o abort antes de qualquer byte sair apaga os bytes e devolve
 * `nao-enviado`.
 */

import { ehErroSinete } from '@sinete/core';
import { ErroTransporte } from '@sinete/transport';
import { semResposta } from './desfecho.ts';

/** Opções de toda chamada do emissor que vai à rede, com o mesmo `signal` dos clientes dos documentos. */
export interface EnvioOpcoes {
  /** Cancela a chamada (veja o contrato no README: antes de gravar, lança; depois, `pendente`). */
  readonly signal?: AbortSignal;
}

/** O que o emissor passa ao perfil em cada envio. */
export interface EnvioDoPerfil extends EnvioOpcoes {
  /**
   * O erro prova que nada deste pedido saiu (`envioNaoSaiu` do `@sinete/transport`, com o transporte do emissor)? O
   * perfil que não a consulta trata todo erro como envio que pode ter chegado.
   */
  readonly naoSaiu?: (erro: unknown) => boolean;
  /**
   * O emissor está com `semEnvio: 'liberar'`: a falha que lançaria (servidor não confiável, por exemplo) sai como
   * `pendente` com `naoSaiu`, se nada saiu, para o emissor apagar os bytes.
   */
  readonly liberar?: boolean;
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
