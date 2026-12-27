import { describe, expect, test } from 'bun:test';
import type { RegimeDaVirada } from '../src/index.ts';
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
  test('o padrão tem as alíquotas de 2027, sem somar, no período da decisão do STF', () => {
    expect(REGIME_DA_VIRADA_PADRAO).toBe('2027-sem-soma');
    expect(PERIODO_DA_VIRADA).toEqual({ inicio: '2027-01-01', fim: '2027-02-28' });
    expect(Object.keys(REGIMES_DA_VIRADA).sort()).toEqual(['2026', '2027', '2027-sem-soma', 'misto']);
  });

  test.each(['2026', '2027', '2027-sem-soma', 'misto'] as const)(
    'fora do período, o regime %s não muda nada',
    (regime) => {
      for (const d of FORA) {
        expect(regimeNaData(d, regime)).toBeUndefined();
        expect([dataDoRegime(d, 'CBS', regime), dataDoRegime(d, 'IBS', regime)]).toEqual([d, d]);
      }
    },
  );

  test.each(['2027-01-01', '2027-02-28'])('em %s, cada tributo segue o ano do regime', (d) => {
    const datas = (r?: RegimeDaVirada) => [dataDoRegime(d, 'CBS', r), dataDoRegime(d, 'IBS', r)];
    expect(datas()).toEqual([d, d]);
    expect(datas('2026')).toEqual(['2026-12-31', '2026-12-31']);
    expect(datas('2027')).toEqual([d, d]);
    expect(datas('2027-sem-soma')).toEqual([d, d]);
    expect(datas('misto')).toEqual(['2026-12-31', d]);
    const soma = (r?: RegimeDaVirada) => regimeNaData(d, r)?.somaNoTotal;
    expect([soma(), soma('2026'), soma('2027'), soma('2027-sem-soma'), soma('misto')]).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
  });

  test('valor fora da lista é erro de configuração', () => {
    for (const x of ['2028', 'toString', ''])
      expect(() => exigirRegimeDaVirada(x as never)).toThrow(/regimeDaVirada inválido/);
  });
});
