import { describe, expect, test } from 'bun:test';
import tabela from '../src/data/cstat.json' with { type: 'json' };
import type { TipoDocumento } from '../src/index.ts';
import { ehTransitorio } from '../src/index.ts';

describe('ehTransitorio', () => {
  test('responde pela lista de cada documento', () => {
    for (const tipo of ['nfe', 'mdfe', 'nfse'] satisfies TipoDocumento[])
      for (const cStat of tabela[tipo].transitorio)
        expect([tipo, cStat, ehTransitorio(tipo, cStat)]).toEqual([tipo, cStat, true]);
  });

  test('a SVC não ativada é da NF-e, e recusa da nota não é transitória', () => {
    expect(ehTransitorio('nfe', '114')).toBe(true);
    expect(ehTransitorio('mdfe', '114')).toBe(false);
    expect(ehTransitorio('nfe', '468')).toBe(true);
    expect(ehTransitorio('nfe', '204')).toBe(false);
    expect(ehTransitorio('nfe', '539')).toBe(false);
  });
});
