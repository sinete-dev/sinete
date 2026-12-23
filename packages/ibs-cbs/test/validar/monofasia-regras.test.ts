/**
 * Grupos, contas e totais da monofasia, um caso por regra. As tabelas são transcrição da NT 2025.002 v1.61 (UB86 a UB104
 * e W59a a W59c), e não leitura do código: trocar um cStat ou um campo no pacote derruba o teste.
 */
import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import type { DocumentoDasRegras } from '../../src/validar/index.ts';
import { validar } from '../../src/validar/index.ts';

const dataset = carregarDataset(DATASET_EMBARCADO);

type Grupos = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** Regras e cStat acusados num item de CST 620 com só esta forma. O dia fica depois do lote de 22/03/2027. */
function acusadas(cClassTrib: string, gIBSCBSMono: Readonly<Record<string, Grupos>>, gMono = {}): string[] {
  const doc = {
    modelo: 55,
    crt: 3,
    finNFe: 1,
    itens: [{ nItem: 1, ncm: '27101259', IBSCBS: { CST: '620', cClassTrib, gIBSCBSMono } }],
    IBSCBSTot: { vBCIBSCBS: '0.00', gMono },
  } as unknown as DocumentoDasRegras;
  const tempo = contextoDeTempo({ emissao: relogioFixo('2027-05-03T12:00:00-03:00') });
  return validar(doc, { dataset, tempo, ambiente: 'producao' }).violacoes.map((v) => `${v.regra} ${v.cStat}`);
}

/** Um cClassTrib que exige cada grupo, e o 620007, que veda os quatro (tabela do IT 2025.002). */
const EXIGE = {
  gMonoPadrao: '620001',
  gMonoReten: '620002',
  gMonoRet: '620006',
  gpBioDiferenca: '620004',
} as const;
type Grupo = keyof typeof EXIGE;
const VEDA = '620007';

/** Regra do grupo que falta (final 10) e do que sobra (final 20), em cada forma. */
const PRESENCA: readonly (readonly [string, Grupo, string, string, string])[] = [
  ['gIBSMonoAdRem', 'gMonoPadrao', 'UB86', '1125', '1126'],
  ['gIBSMonoAdRem', 'gMonoReten', 'UB87', '1127', '1128'],
  ['gIBSMonoAdRem', 'gMonoRet', 'UB88', '1108', '1109'],
  ['gIBSMonoAdRem', 'gpBioDiferenca', 'UB89', '1224', '1225'],
  ['gIBSMonoAdValorem', 'gMonoPadrao', 'UB91', '1230', '1231'],
  ['gIBSMonoAdValorem', 'gMonoReten', 'UB92', '1235', '1236'],
  ['gIBSMonoAdValorem', 'gMonoRet', 'UB93', '1238', '1239'],
  ['gIBSMonoAdValorem', 'gpBioDiferenca', 'UB94', '1241', '1242'],
  ['gCBSMonoAdRem', 'gMonoPadrao', 'UB96', '1247', '1248'],
  ['gCBSMonoAdRem', 'gMonoReten', 'UB97', '1250', '1251'],
  ['gCBSMonoAdRem', 'gMonoRet', 'UB98', '1253', '1254'],
  ['gCBSMonoAdRem', 'gpBioDiferenca', 'UB99', '1148', '1149'],
  ['gCBSMonoAdValorem', 'gMonoPadrao', 'UB101', '1260', '1261'],
  ['gCBSMonoAdValorem', 'gMonoReten', 'UB102', '1263', '1264'],
  ['gCBSMonoAdValorem', 'gMonoRet', 'UB103', '1266', '1267'],
  ['gCBSMonoAdValorem', 'gpBioDiferenca', 'UB104', '1269', '1270'],
];

/** Contas: regra, forma, grupo, campo do valor e os dois fatores. Ad rem multiplica pela quantidade, ad valorem divide por 100. */
const CONTAS: readonly (readonly [string, string, string, Grupo, string, string, string])[] = [
  ['UB86c-10', '1221', 'gIBSMonoAdRem', 'gMonoPadrao', 'vIBSMono', 'qBCMono', 'adRemIBS'],
  ['UB87c-10', '1222', 'gIBSMonoAdRem', 'gMonoReten', 'vIBSMonoReten', 'qBCMonoReten', 'adRemIBSReten'],
  ['UB91c-10', '1232', 'gIBSMonoAdValorem', 'gMonoPadrao', 'vIBSMonoUF', 'vBCMono', 'pAliqMonoUF'],
  ['UB91e-10', '1233', 'gIBSMonoAdValorem', 'gMonoPadrao', 'vIBSMonoMun', 'vBCMono', 'pAliqMonoMun'],
  ['UB92c-10', '1237', 'gIBSMonoAdValorem', 'gMonoReten', 'vIBSMonoReten', 'vBCMonoReten', 'pAliqMonoReten'],
  ['UB96c-10', '1249', 'gCBSMonoAdRem', 'gMonoPadrao', 'vCBSMono', 'qBCMono', 'adRemCBS'],
  ['UB97c-10', '1252', 'gCBSMonoAdRem', 'gMonoReten', 'vCBSMonoReten', 'qBCMonoReten', 'adRemCBSReten'],
  ['UB101c-10', '1262', 'gCBSMonoAdValorem', 'gMonoPadrao', 'vCBSMono', 'vBCMono', 'pAliqMonoCBS'],
  ['UB102c-10', '1265', 'gCBSMonoAdValorem', 'gMonoReten', 'vCBSMonoReten', 'vBCMonoReten', 'pAliqMonoReten'],
];

describe('grupos da monofasia pelo cClassTrib', () => {
  test.each(PRESENCA)('%s/%s: %s, falta %s e excesso %s', (forma, grupo, id, falta, excesso) => {
    const daRegra = (cClassTrib: string, grupos: Grupos): string[] =>
      acusadas(cClassTrib, { [forma]: grupos }).filter((r) => r.startsWith(`${id}-`));
    expect(daRegra(EXIGE[grupo], {})).toEqual([`${id}-10 ${falta}`]);
    expect(daRegra(EXIGE[grupo], { [grupo]: {} })).toEqual([]);
    expect(daRegra(VEDA, { [grupo]: {} })).toEqual([`${id}-20 ${excesso}`]);
    expect(daRegra(VEDA, {})).toEqual([]);
  });
});

describe('contas da monofasia, com um centavo de tolerância', () => {
  test.each(CONTAS)('%s %s', (id, cStat, forma, grupo, valor, base, aliquota) => {
    // 1.000 litros a 0,6531 e 1.000,00 a 65,31%: 653,10 nas duas formas.
    const pAliq = forma.endsWith('AdRem') ? '0.6531' : '65.31';
    const com = (v: string): string[] =>
      acusadas(EXIGE[grupo], { [forma]: { [grupo]: { [base]: '1000.00', [aliquota]: pAliq, [valor]: v } } });
    for (const v of ['653.09', '653.10', '653.11']) expect(com(v), v).not.toContain(`${id} ${cStat}`);
    for (const v of ['653.08', '653.12']) expect(com(v), v).toContain(`${id} ${cStat}`);
  });
});

describe('totais da monofasia', () => {
  test.each([
    ['W59a-10', '1120', 'gIBSMonoAdValorem', 'gMonoReten', 'vIBSMonoReten'],
    ['W59b-10', '1121', 'gCBSMonoAdRem', 'gMonoReten', 'vCBSMonoReten'],
    ['W59c-10', '1122', 'gIBSMonoAdValorem', 'gMonoRet', 'vIBSMonoRet'],
    ['W59d-10', '1123', 'gCBSMonoAdRem', 'gMonoRet', 'vCBSMonoRet'],
  ] as const)('%s %s', (id, cStat, forma, grupo, campo) => {
    const com = (gMono: object): string[] =>
      acusadas(EXIGE[grupo], { [forma]: { [grupo]: { [campo]: '12.34' } } }, gMono);
    expect(com({ [campo]: '12.34' })).not.toContain(`${id} ${cStat}`);
    expect(com({ [campo]: '12.35' })).toContain(`${id} ${cStat}`);
    expect(com({})).toContain(`${id} ${cStat}`);
  });
});
