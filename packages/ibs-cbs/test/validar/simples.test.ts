import { expect, test } from 'bun:test';
import { datasetEmbarcado } from '@sinete/ibs-cbs-dados/embarcado';
import {
  gruposDoRegime,
  itemTributado,
  SIMPLES_OBRIGATORIO_DESDE,
  uniaoSomaIbsNaCbsDoSimples,
} from '../../src/validar/index.ts';

/** NT 2026.005 v1.01, item 2.3 (página 6), linha a linha; o MEI, na página 7. */
const TABELA: readonly [string, string | undefined, string][] = [
  ['1', '1', 'gIBSUF gIBSMun gCBS'],
  ['2', '1', 'gIBSUF gIBSMun gCBS'],
  ['1', undefined, 'gIBSSN gCBSSN'],
  ['2', undefined, 'gIBSUF gIBSMun gCBS=0 gCBSSN'],
  ['3', '2', 'gIBSUF gIBSMun gCBS gIBSSN gCBSSN'],
  ['3', '3', 'gIBSUF gIBSMun gCBS gCBSSN'],
  ['3', '4', 'gIBSUF gIBSMun gCBS'],
  ['3', undefined, 'gIBSUF gIBSMun gCBS'],
  ['4', undefined, ''],
];

test('grupos por CRT e tpRegimeIBSCBS, como na tabela 2.3', () => {
  for (const [crt, tp, esperado] of TABELA) {
    const r = gruposDoRegime(crt, tp);
    if (r === undefined) throw new Error(`${crt}/${tp} sem linha`);
    const grupos = [...(r.gIBSCBS ? ['gIBSUF', 'gIBSMun', r.cbsZerada ? 'gCBS=0' : 'gCBS'] : []), ...r.gTribSN];
    expect(`${crt}/${tp} ${grupos.join(' ')}`).toBe(`${crt}/${tp} ${esperado}`);
  }
});

test('as CST tributadas são as que a tabela do governo manda levar o gIBSCBS', () => {
  const doIbsCbs = datasetEmbarcado().tabelas.cst.filter((x) => 'gIBSCBS' in x.grupos);
  const exigem = new Set(doIbsCbs.filter((x) => x.grupos.gIBSCBS === 'obrigatorio').map((x) => x.codigo));
  for (const cst of new Set(doIbsCbs.map((x) => x.codigo)))
    expect([cst, itemTributado(cst)]).toEqual([cst, exigem.has(cst)]);
  expect([itemTributado('000', '07'), itemTributado('000', '06')]).toEqual([false, true]);
});

test('as combinações que a NT não prevê não têm linha', () => {
  const previstas = new Set(TABELA.map(([crt, tp]) => `${crt}/${tp}`));
  for (const crt of ['1', '2', '3', '4'])
    for (const tp of [undefined, '1', '2', '3', '4'])
      expect([crt, tp, gruposDoRegime(crt, tp) !== undefined]).toEqual([crt, tp, previstas.has(`${crt}/${tp}`)]);
  expect(gruposDoRegime('toString', undefined)).toBeUndefined();
});

test('compra da União: a soma do IBS à CBS vale em 2027 e 2028 (UB115c e UB115f)', () => {
  const dias = ['2026-12-31', '2027-01-01', '2028-12-31', '2029-01-01'];
  expect(dias.map(uniaoSomaIbsNaCbsDoSimples)).toEqual([false, true, true, false]);
});

test('IBSCBS e cAtivSN: o MEI não informa nenhum dos dois', () => {
  const de = (crt: string, tp?: string): unknown[] => {
    const r = gruposDoRegime(crt, tp);
    return [r?.IBSCBS, r?.cAtivSN];
  };
  expect([de('4'), de('3'), de('1'), de('2', '1'), de('3', '4')]).toEqual([
    [false, false],
    [true, false],
    [true, true],
    [true, true],
    [true, true],
  ]);
  expect(SIMPLES_OBRIGATORIO_DESDE).toBe('2027-03-01');
});
