/** As duas marcas do `xMotivo` guardado: o aviso do número preso e a resposta de que a SEFAZ tem o documento. */
import { describe, expect, test } from 'bun:test';
import { relogioManual } from '@sinete/core';
import type { RegistroTransmissao } from '../src/index.ts';
import { criarMemoriaStore } from '../src/memoria.ts';
import type { Evidencia } from '../src/recusa-pendente.ts';
import { comMarcas, evidenciaDestes, lerRecusa, marcarAvisoPreso } from '../src/recusa-pendente.ts';

const HORA = 3_600_000;
const D = 'a'.repeat(64);
const recusa = (cStat: string, digest = D) => ({ digest, cStat, xMotivo: `Rejeição ${cStat}` });
const lote = (nRec: string): Evidencia => ({ cStat: '103', recibos: [nRec] });

/** Store que corta o `xMotivo`, como uma coluna curta. */
function montar(corte = 1000) {
  const relogio = relogioManual('2026-12-23T10:00:00-03:00');
  const base = criarMemoriaStore({ relogio });
  const store: typeof base = {
    ...base,
    registrarRecusa: (t, ref, r, j) =>
      base.registrarRecusa?.(t, ref, { ...r, xMotivo: r.xMotivo.slice(0, corte) }, j) ?? Promise.resolve(),
  };
  const ler = async () => {
    const r = await lerRecusa(store, 'nfe', 'doc', 1e12);
    if (r === undefined) throw new Error('esperava a recusa');
    return r;
  };
  const registrar = async (r: ReturnType<typeof recusa>, evidencia?: Evidencia) =>
    store.registrarRecusa?.('nfe', 'doc', comMarcas(await lerRecusa(store, 'nfe', 'doc', 1e12), r, evidencia), 1e12);
  return { relogio, store, ler, registrar };
}

describe('marcas da recusa guardada', () => {
  test('a rejeição que vem depois não apaga o 204, o texto sai limpo, e a conta é a da rejeição', async () => {
    const m = montar();
    await m.registrar(recusa('204'), { cStat: '204' });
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
    await m.registrar(recusa('204'), { cStat: '204' });
    await m.registrar(recusa('999'));
    await marcarAvisoPreso(m.store, { tipo: 'nfe', ref: 'doc', gravacao: 'g' } as RegistroTransmissao, await m.ler());
    await m.registrar(recusa('280'));
    const r = await m.ler();
    expect(r).toMatchObject({ avisado: true, evidencia: { cStat: '204' } });
    expect(r.xMotivo).not.toContain('[');
  });

  test('o lote não vence, não troca a duplicidade, e outro XML não herda', async () => {
    const m = montar();
    await m.registrar(recusa('103'), lote('1'));
    m.relogio.avancar(400 * 24 * HORA);
    await m.registrar(recusa('999'));
    expect(evidenciaDestes(await m.ler(), D)).toEqual(lote('1'));
    expect(evidenciaDestes(await m.ler(), 'b'.repeat(64))).toBeUndefined();
    await m.registrar(recusa('204'), { cStat: '204' });
    await m.registrar(recusa('103'), lote('2'));
    expect(evidenciaDestes(await m.ler(), D)).toEqual({ cStat: '204' });
    await m.registrar(recusa('999', 'b'.repeat(64)));
    expect((await m.ler()).evidencia).toBeUndefined();
  });

  test('os recibos de todos os lotes sem resultado ficam; um lote sem recibo, ou recibos demais, tiram a lista', async () => {
    const m = montar();
    for (const r of ['1', '2', '2']) await m.registrar(recusa('999'), lote(r));
    expect((await m.ler()).evidencia).toEqual({ cStat: '103', recibos: ['1', '2'] });
    await m.registrar(recusa('999'), { cStat: '103' });
    await m.registrar(recusa('999'), lote('3'));
    expect((await m.ler()).evidencia).toEqual({ cStat: '103' });
    const n = montar();
    for (let i = 1; i <= 9; i++) await n.registrar(recusa('999'), lote(`${i}`.repeat(15)));
    expect((await n.ler()).evidencia).toEqual({ cStat: '103' });
  });

  test('marca cortada pelo store: a prova continua, sem os recibos', async () => {
    for (const corte of [8, 20, 25]) {
      const m = montar(corte);
      await m.registrar(recusa('999'), lote('351000000000001'));
      expect((await m.ler()).evidencia).toEqual({ cStat: '103' });
    }
  });
});
