/** As duas marcas do `xMotivo` guardado: o aviso do número preso e a resposta de que a SEFAZ tem o documento. */
import { describe, expect, test } from 'bun:test';
import { relogioManual } from '@sinete/core';
import type { RegistroTransmissao } from '../src/index.ts';
import { criarMemoriaStore } from '../src/memoria.ts';
import { comMarcas, evidenciaEmVigor, lerRecusa, marcarAvisoPreso } from '../src/recusa-pendente.ts';

const HORA = 3_600_000;
const D = 'a'.repeat(64);
const recusa = (cStat: string, digest = D) => ({ digest, cStat, xMotivo: `Rejeição ${cStat}` });

/** Store que corta o `xMotivo`, como uma coluna curta. */
function montar(corte = 1000) {
  const relogio = relogioManual('2026-12-23T10:00:00-03:00');
  const base = criarMemoriaStore({ relogio });
  const store: typeof base = {
    ...base,
    registrarRecusa: (t, ref, r, j) =>
      base.registrarRecusa?.(t, ref, { ...r, xMotivo: r.xMotivo.slice(0, corte) }, j) ?? Promise.resolve(),
  };
  const agora = () => relogio.agora().getTime();
  const ler = async () => {
    const r = await lerRecusa(store, 'nfe', 'doc', 1e12);
    if (r === undefined) throw new Error('esperava a recusa');
    return r;
  };
  const registrar = async (r: ReturnType<typeof recusa>, evidencia?: string) =>
    store.registrarRecusa?.(
      'nfe',
      'doc',
      comMarcas(await lerRecusa(store, 'nfe', 'doc', 1e12), r, evidencia, agora()),
      1e12,
    );
  return { relogio, store, ler, registrar, agora };
}

describe('marcas da recusa guardada', () => {
  test('a rejeição que vem depois não apaga o 204, o texto sai limpo, e a conta é a da rejeição', async () => {
    const m = montar();
    await m.registrar(recusa('204'), '204');
    for (let i = 0; i < 3; i++) await m.registrar(recusa('656'));
    expect(await m.ler()).toMatchObject({
      cStat: '656',
      vezes: 3,
      xMotivo: 'Rejeição 656',
      evidencia: { cStat: '204' },
    });
  });

  test('as duas marcas convivem e sobrevivem num store que corta o texto', async () => {
    const m = montar(40);
    await m.registrar(recusa('204'), '204');
    await m.registrar(recusa('999'));
    await marcarAvisoPreso(m.store, { tipo: 'nfe', ref: 'doc', gravacao: 'g' } as RegistroTransmissao, await m.ler());
    await m.registrar(recusa('280'));
    const r = await m.ler();
    expect(r).toMatchObject({ avisado: true, evidencia: { cStat: '204' } });
    expect(r.xMotivo).not.toContain('[');
  });

  test('o lote vence em 24 horas sem ser renovado pela rejeição, não troca a duplicidade, e outro XML não herda', async () => {
    const m = montar();
    await m.registrar(recusa('103'), '103');
    m.relogio.avancar(23 * HORA);
    await m.registrar(recusa('999'));
    expect(evidenciaEmVigor(await m.ler(), D, m.agora())?.cStat).toBe('103');
    expect(evidenciaEmVigor(await m.ler(), 'b'.repeat(64), m.agora())).toBeUndefined();
    m.relogio.avancar(HORA);
    expect(evidenciaEmVigor(await m.ler(), D, m.agora())).toBeUndefined();
    await m.registrar(recusa('204'), '204');
    await m.registrar(recusa('103'), '103');
    m.relogio.avancar(48 * HORA);
    expect(evidenciaEmVigor(await m.ler(), D, m.agora())?.cStat).toBe('204');
    await m.registrar(recusa('999', 'b'.repeat(64)));
    expect((await m.ler()).evidencia).toBeUndefined();
  });
});
