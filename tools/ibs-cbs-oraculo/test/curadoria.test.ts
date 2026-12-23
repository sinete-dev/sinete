/** As tabelas curadas do dataset (`tools/ibs-cbs-dados/redutor.json` e `rates.json`) e o que o pacote embarca. */
import { expect, test } from 'bun:test';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import type { RedutorCurado } from '../../ibs-cbs-dados/src/curadoria.ts';
import { tabelaDoRedutor } from '../../ibs-cbs-dados/src/curadoria.ts';

const curado = (await Bun.file(`${import.meta.dir}/../../ibs-cbs-dados/redutor.json`).json()) as RedutorCurado;
const linha = (inicio: string, fim: string | null, pRedutor: string) => ({
  chave: inicio,
  pRedutor,
  vigencia: { inicio, fim },
});

test('o embarcado é o que a curadoria gera', async () => {
  expect(tabelaDoRedutor(curado, [])).toEqual([...DATASET_EMBARCADO.tabelas.redutorCompraGov]);
  const r = Bun.spawnSync(['bun', `${import.meta.dir}/../../ibs-cbs-dados/curadoria.ts`, '--check']);
  expect(r.stderr.toString()).toContain('--check ok');
  expect(r.exitCode).toBe(0);
});

test('o 0 da Calculadora não vale como redutor; valor diferente do curado falha', () => {
  expect(tabelaDoRedutor(curado, [linha('2026-01-01', null, '0')])).toHaveLength(2);
  expect(tabelaDoRedutor(curado, [linha('2027-01-01', '2027-12-31', '39.70')])).toHaveLength(2);
  expect(() => tabelaDoRedutor(curado, [linha('2027-01-01', null, '44.16')])).toThrow(/44\.16.*39\.7/);
  expect(() => tabelaDoRedutor(curado, [linha('2028-01-01', null, '40')])).toThrow(/nada/);
});

test('vigência sobreposta ou invertida falha', () => {
  const [a, b] = curado.redutor;
  if (!a || !b) throw new Error('curadoria sem as linhas de 2026 e 2027');
  expect(() => tabelaDoRedutor({ ...curado, redutor: [b, a] }, [])).toThrow(/fora de ordem/);
  expect(() => tabelaDoRedutor({ ...curado, redutor: [a, a] }, [])).toThrow(/fora de ordem/);
});
