/** Totais do `gTribSN` (NT 2026.005 v1.01, página 10): W59h-10, W59h-20, W59i-10 e W59j-10. Casos R9 e R10 da issue #256. */
import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { datasetEmbarcado } from '@sinete/ibs-cbs-dados/embarcado';
import { aliquotasOficiais } from '../../src/aliquotas/index.ts';
import type { IBSCBS } from '../../src/calcular/index.ts';
import type { DocumentoDasRegras } from '../../src/validar/index.ts';
import { validar } from '../../src/validar/index.ts';

const dataset = datasetEmbarcado();
const aliquotas = aliquotasOficiais();

const item = (nItem: number, vIBSSN: string | undefined, vCBSSN: string): DocumentoDasRegras['itens'][number] => ({
  nItem,
  IBSCBS: {
    CST: '000',
    cClassTrib: '000001',
    gTribSN: {
      ...(vIBSSN === undefined ? {} : { gIBSSN: { pIBSSN: '1.50', vIBSSN } }),
      gCBSSN: { pCBSSN: '0.123', vCBSSN },
    },
  } satisfies IBSCBS,
});
const S2 = [item(1, '5.00', '0.41'), item(2, '1.00', '0.08')];

type Total = { readonly vIBSSN: string; readonly vCBSSN: string };
const doc = (itens: DocumentoDasRegras['itens'], gTribSN: Total | undefined): DocumentoDasRegras => ({
  modelo: 55,
  crt: 1,
  finNFe: 1,
  itens,
  IBSCBSTot: { vBCIBSCBS: '0.00', ...(gTribSN === undefined ? {} : { gTribSN }) },
});

const violacoes = (d: DocumentoDasRegras, dia = '2027-03-01', ambiente: 'producao' | 'homologacao' = 'producao') =>
  validar(d, {
    dataset,
    aliquotas,
    ambiente,
    tempo: contextoDeTempo({ emissao: relogioFixo(`${dia}T12:00:00-03:00`) }),
  }).violacoes.map((v) => [v.regra, v.cStat]);

describe('totais do gTribSN', () => {
  test('S2: a soma certa passa', () => {
    expect(violacoes(doc(S2, { vIBSSN: '6.00', vCBSSN: '0.49' }))).toEqual([]);
  });

  test('R9: total ausente ou diferente da soma', () => {
    expect(violacoes(doc(S2, undefined))).toEqual([['W59h-10', '1275']]);
    expect(violacoes(doc(S2, { vIBSSN: '6.01', vCBSSN: '0.49' }))).toEqual([['W59i-10', '1277']]);
    expect(violacoes(doc(S2, { vIBSSN: '6.00', vCBSSN: '0.50' }))).toEqual([['W59j-10', '1284']]);
  });

  test('R10: total sem nenhum item com o grupo', () => {
    const semGrupo = [{ nItem: 1, IBSCBS: { CST: '410', cClassTrib: '410001' } }];
    expect(violacoes(doc(semGrupo, { vIBSSN: '0.00', vCBSSN: '0.00' }))).toEqual([['W59h-20', '1276']]);
  });

  test('sem gIBSSN nos itens, o total do IBS é zero', () => {
    const d = { ...doc([item(1, undefined, '8.00')], { vIBSSN: '0.00', vCBSSN: '8.00' }) };
    expect(violacoes(d)).toEqual([]);
  });

  test('valem desde 14/12/2026 em produção e 26/10/2026 em homologação', () => {
    const errado = doc(S2, { vIBSSN: '6.01', vCBSSN: '0.49' });
    const so = (dia: string, ambiente?: 'homologacao') =>
      violacoes(errado, dia, ambiente).filter(([r]) => r?.startsWith('W59'));
    expect(so('2026-12-13')).toEqual([]);
    expect(so('2026-12-14')).toEqual([['W59i-10', '1277']]);
    expect(so('2026-10-25', 'homologacao')).toEqual([]);
    expect(so('2026-10-26', 'homologacao')).toEqual([['W59i-10', '1277']]);
  });
});
