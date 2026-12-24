/**
 * Contrato do `signal` e desfecho de evento, iguais aos do `@sinete/emissor`, que os tem como internos (`sinal.ts`,
 * `evento.ts` e `conteudo.ts`). Saem daqui quando o emissor do CT-e for para lá, na publicação (ADR 0017, decisão 2).
 */

import type { Recusado } from '@sinete/core';
import { ehErroSinete } from '@sinete/core';
import type { DesfechoEvento } from '@sinete/emissor';
import { semResposta } from '@sinete/emissor';
import { ErroTransporte } from '@sinete/transport';

const erroCancelado = (signal: AbortSignal, onde: string): ErroTransporte =>
  new ErroTransporte('cancelado', `${onde}: cancelado pelo chamador`, { cause: signal.reason });

/** O sinal disparou: o emissor não começa outra chamada à rede. */
export const abortado = (signal: AbortSignal | undefined): signal is AbortSignal => signal?.aborted === true;

/** Lança o `cancelado` se o sinal já disparou. */
export function conferirSinal(signal: AbortSignal | undefined, onde: string): void {
  if (abortado(signal)) throw erroCancelado(signal, onde);
}

/** Relança o erro de quem com certeza não chegou à SEFAZ; devolve o do envio que pode ter chegado. */
export function falhaSemResposta(e: unknown): unknown {
  if (!semResposta(e)) throw e;
  return e;
}

/** A causa da pendência: com o sinal disparado, sempre o `cancelado`; sem ele, a primeira candidata presente. */
export function causaDaPendencia(signal: AbortSignal | undefined, ...candidatas: unknown[]): unknown {
  if (abortado(signal)) {
    return candidatas.find((c) => ehErroSinete(c, 'cancelado')) ?? erroCancelado(signal, 'consulta');
  }
  return candidatas.find((c) => c !== undefined);
}

export function eventoRecusado<E, B>(r: Recusado, bruto: B): DesfechoEvento<E, B> {
  const { cStat, xMotivo, dica } = r;
  return { tipo: 'recusado', cStat, xMotivo, ...(dica === undefined ? {} : { dica }), bruto };
}

const VOLATEIS = ['Signature', 'infCTeSupl', 'dhEmi', 'cCT', 'cDV', 'hashCSRT'] as const;

/**
 * O CT-e assinado sem o que muda sozinho entre duas montagens do mesmo documento, para a barreira da recusa repetida. Só
 * serve para comparar.
 */
export function conteudoCte(xml: string): string {
  const semVolateis = VOLATEIS.reduce(
    (s, e) => s.replace(new RegExp(`<${e}\\b[^>]*?(?:/>|>[\\s\\S]*?</${e}>)`, 'g'), ''),
    xml,
  );
  return semVolateis.replace(/(<infCte\b[^>]*?)\sId="[^"]*"/, '$1');
}
