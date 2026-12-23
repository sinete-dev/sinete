import { describe, expect, test } from 'bun:test';
import { manterImpresso } from '../src/cstat.ts';
import tabela from '../src/data/cstat.json' with { type: 'json' };
import type { Desfecho, TipoDocumento } from '../src/index.ts';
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
    expect(ehTransitorio('nfe', '204')).toBe(false);
    expect(ehTransitorio('nfe', '539')).toBe(false);
  });
});

describe('manterImpresso', () => {
  const recusado = (tpEmis: string, cStat: string): Desfecho => ({
    documento: 'nfe',
    tipo: 'recusado',
    id: `${'0'.repeat(34)}${tpEmis}${'0'.repeat(9)}`,
    cStat,
    xMotivo: 'x',
    dica: { titulo: 't', orientacao: 'o' } as never,
    bruto: 'b',
  });
  const mantem = (tipo: 'nfe' | 'mdfe', tpEmis: string, cStat: string): boolean =>
    manterImpresso(tipo, recusado(tpEmis, cStat)).tipo === 'pendente';

  test('só o tpEmis que imprime antes da autorização, e só a recusa do serviço', () => {
    const tp = ['1', '2', '3', '4', '5', '6', '7', '9'];
    expect(tp.filter((x) => mantem('nfe', x, '108'))).toEqual(['2', '4', '5', '9']);
    expect(tp.filter((x) => mantem('mdfe', x, '108'))).toEqual(['2']);
    const codigos = ['108', '109', '203', '204', '468', '539', '656', '678', '999'];
    expect(codigos.filter((x) => mantem('nfe', '9', x))).toEqual(['108', '109', '656', '999']);
    // No MDF-e o consumo indevido é o 678; o 656 é recusa do documento.
    expect(codigos.filter((x) => mantem('mdfe', '2', x))).toEqual(['108', '109', '678']);
  });

  test('a pendência leva o cStat, o xMotivo e o bruto, sem a dica', () => {
    const { id } = recusado('9', '108');
    expect(manterImpresso('nfe', recusado('9', '108'))).toEqual({
      documento: 'nfe',
      tipo: 'pendente',
      id,
      motivo: 'consulta-indefinida',
      cStat: '108',
      xMotivo: 'x',
      bruto: 'b',
    });
  });
});
