/**
 * Há quanto tempo ninguém mexe num documento gravado, pelo relógio do banco. O store já mede isso para a retomada
 * (`paradaHaMs`: nenhuma trava, gravação ou tentativa no intervalo), e todo envio pega a trava, inclusive o feito à mão.
 * Por isso a resposta sai do `listarPendentes`, sem marca nem método novo.
 */

import type { Relogio } from '@sinete/core';
import type { RegistroTransmissao, TransmissaoStore } from './store.ts';

const DIA_MS = 24 * 60 * 60 * 1000;
const SELECAO = 1000;

/** `true` se a gravação está sem trava e parada há pelo menos `ms`. */
export async function paradoHa(
  store: TransmissaoStore,
  registro: RegistroTransmissao,
  ms: number,
  relogio: Relogio,
): Promise<boolean> {
  // A idade só tem de alcançar esta gravação. A folga cobre a diferença entre o relógio do processo e o do banco.
  const idade = Math.max(0, relogio.agora().getTime() - registro.assinadoEm.getTime());
  const filtro = { idadeMaximaMs: idade + DIA_MS, paradaHaMs: ms, intervaloDepoisDoAlertaMs: 0 };
  for (let limite = SELECAO; ; limite *= 2) {
    const lista = await store.listarPendentes({ ...filtro, limite });
    if (lista.some((r) => r.tipo === registro.tipo && r.ref === registro.ref && r.gravacao === registro.gravacao)) {
      return true;
    }
    if (lista.length < limite) return false;
  }
}
