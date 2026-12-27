import { describe, expect, test } from 'bun:test';
import {
  dataDoRegime,
  exigirRegimeDaVirada,
  PERIODO_DA_VIRADA,
  REGIME_DA_VIRADA_PADRAO,
  REGIMES_DA_VIRADA,
  regimeNaData,
} from '../src/index.ts';

const FORA = ['2025-12-31', '2026-12-31', '2027-03-01', '2028-01-01'];

describe('regime de 01/01 a 28/02/2027', () => {
  test('o padrão é o de 2026, no período da decisão do STF', () => {
    expect(REGIME_DA_VIRADA_PADRAO).toBe('2026');
    expect(PERIODO_DA_VIRADA).toEqual({ inicio: '2027-01-01', fim: '2027-02-28' });
    expect(Object.keys(REGIMES_DA_VIRADA).sort()).toEqual(['2026', '2027', 'misto']);
  });

  test.each(['2026', '2027', 'misto'] as const)('fora do período, o regime %s não muda nada', (regime) => {
    for (const d of FORA) {
      expect(regimeNaData(d, regime)).toBeUndefined();
      expect([dataDoRegime(d, 'CBS', regime), dataDoRegime(d, 'IBS', regime)]).toEqual([d, d]);
    }
  });

  test.each(['2027-01-01', '2027-02-28'])('em %s, cada tributo segue o ano do regime', (d) => {
    const datas = (r?: '2026' | '2027' | 'misto') => [dataDoRegime(d, 'CBS', r), dataDoRegime(d, 'IBS', r)];
    expect(datas()).toEqual(['2026-12-31', '2026-12-31']);
    expect(datas('2026')).toEqual(['2026-12-31', '2026-12-31']);
    expect(datas('2027')).toEqual([d, d]);
    expect(datas('misto')).toEqual(['2026-12-31', d]);
    expect((['2026', '2027', 'misto'] as const).map((r) => regimeNaData(d, r)?.somaNoTotal)).toEqual([
      false,
      true,
      false,
    ]);
  });

  test('valor fora da lista é erro de configuração', () => {
    for (const x of ['2028', 'toString', ''])
      expect(() => exigirRegimeDaVirada(x as never)).toThrow(/regimeDaVirada inválido/);
  });
});
