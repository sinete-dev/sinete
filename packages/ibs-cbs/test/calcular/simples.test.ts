/** `gTribSN` no motor (NT 2026.005 v1.01, item 2.3): o que o regime faz com o `gIBSCBS`, e o que não cabe com ele. */
import { describe, expect, test } from 'bun:test';
import { datasetEmbarcado } from '@sinete/ibs-cbs-dados/embarcado';
import { aliquotasOficiais } from '../../src/aliquotas/index.ts';
import type { ItemClassificado, OperacaoClassificada, Roc, SimplesNacional } from '../../src/calcular/index.ts';
import { calcularEm, ErroClassificacao } from '../../src/calcular/index.ts';

const dataset = datasetEmbarcado();
const aliquotas = aliquotasOficiais();
const AMBOS: SimplesNacional = {
  gIBSSN: { pIBSSN: '1.5', vIBSSN: '15.00' },
  gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' },
};
const SEM_GRUPO: SimplesNacional = { ...AMBOS, tributacaoRegular: 'sem_grupo' };
const ZERADA: SimplesNacional = { gCBSSN: { pCBSSN: '0.80', vCBSSN: '8.00' }, tributacaoRegular: 'cbs_zerada' };

function calcular(item: Partial<ItemClassificado>, extra: Partial<OperacaoClassificada> = {}): Roc {
  const it = { n: 1, cst: '000', cClassTrib: '000001', base: '1000.00', ...item };
  return calcularEm(
    { modelo: 55, local: { uf: 'RS', cMun: '4314902' }, itens: [it], ...extra },
    { dataset, aliquotas, data: '2027-03-01' },
  );
}

function recusa(item: Partial<ItemClassificado>): string {
  try {
    calcular(item);
  } catch (e) {
    if (e instanceof ErroClassificacao) return e.message;
    throw e;
  }
  return 'aceito';
}

describe('gTribSN', () => {
  test('sai na forma do leiaute, com o gIBSCBS cheio, e soma à parte', () => {
    const { itens, total } = calcular({ simplesNacional: AMBOS });
    expect(itens[0]?.IBSCBS.gTribSN).toEqual({
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' },
    });
    expect(itens[0]?.IBSCBS.gIBSCBS?.gCBS).toEqual({ pCBS: '10.40', vCBS: '104.00' });
    expect(total.IBSCBSTot.gTribSN).toEqual({ vIBSSN: '15.00', vCBSSN: '1.23' });
    expect(total.IBSCBSTot.gCBS.vCBS).toBe('104.00');
  });

  test('sem_grupo: sem gIBSCBS, sem alíquota aplicada e sem a tributação regular que o cClassTrib pediria', () => {
    for (const item of [{}, { cst: '550', cClassTrib: '550001' }]) {
      const { itens, total } = calcular({ ...item, simplesNacional: SEM_GRUPO });
      expect(itens[0]?.IBSCBS.gIBSCBS).toBeUndefined();
      expect(itens[0]?.aliquotas).toEqual([]);
      expect([total.IBSCBSTot.vBCIBSCBS, total.IBSCBSTot.gIBS.vIBS]).toEqual(['0.00', '0.00']);
    }
  });

  test('cbs_zerada: só a CBS zera, e a alíquota não conta como informada', () => {
    const { itens } = calcular({ simplesNacional: ZERADA });
    expect(itens[0]?.IBSCBS.gIBSCBS?.gCBS).toEqual({ pCBS: '0.00', vCBS: '0.00' });
    expect(itens[0]?.IBSCBS.gIBSCBS?.vIBS).toBe('1.00');
    expect(itens[0]?.simulado).toBe(false);
  });

  test('sem o gTribSN, nada muda', () => {
    const { itens, total } = calcular({});
    expect('gTribSN' in (itens[0]?.IBSCBS ?? {})).toBe(false);
    expect('gTribSN' in total.IBSCBSTot).toBe(false);
  });

  test('campo do gIBSCBS no item que não o leva', () => {
    const sem = (x: Partial<ItemClassificado>): string => recusa({ ...x, simplesNacional: SEM_GRUPO });
    expect(sem({ regular: { cst: '000', cClassTrib: '000001' } })).toContain('gTribRegular');
    expect(sem({ diferimento: { CBS: '100' } })).toContain('gDif');
    expect(sem({ reducaoDaBase: { vRedBCIBS: '1.00' } })).toContain('gRedBC');
    expect(sem({ transicaoArt408: true })).toContain('indTransicao408');
  });

  test('CBS zerada duas vezes', () => {
    const zerada = (x: Partial<ItemClassificado>): string => recusa({ ...x, simplesNacional: ZERADA });
    expect(zerada({ areaIncentivada: { tpALCZFMCBS: 1 } })).toContain('gALCZFMCBS');
    expect(zerada({ transicaoArt408: true })).toContain('indTransicao408');
  });
});
