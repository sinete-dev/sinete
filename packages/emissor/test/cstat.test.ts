import { describe, expect, test } from 'bun:test';
import { manterImpresso, rejeicaoComBytes } from '../src/cstat.ts';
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

  const mantidos = (tipo: 'nfe' | 'mdfe', tpEmis: string): string[] =>
    Array.from({ length: 1400 }, (_, i) => String(i)).filter((x) => mantem(tipo, tpEmis, x));

  test('só o tpEmis que se imprime sem a autorização', () => {
    const tp = ['1', '2', '3', '4', '5', '6', '7', '9'];
    expect(tp.filter((x) => mantem('nfe', x, '108'))).toEqual(['2', '4', '5', '9']);
    expect(tp.filter((x) => mantem('mdfe', x, '108'))).toEqual(['2']);
  });

  test('formulário de segurança e EPEC, com o papel já na rua: a recusa que o mesmo XML pode vencer', () => {
    // Fica de fora o que a pessoa resolve corrigindo o documento: 230 (IE não cadastrada), 267 (referenciada
    // inexistente), 291 (certificado da assinatura vencido), 704 (emissão atrasada).
    const transmissao = ['280', '281', '282', '283', '284', '285', '286', '296'];
    const lista = ['108', '109', '114', '179', '203', ...transmissao, '410', '468', '558', '656', '703', '781', '999'];
    for (const tpEmis of ['2', '4', '5']) expect(mantidos('nfe', tpEmis)).toEqual(lista);
  });

  test('NFC-e e MDF-e off-line, que ainda não se imprimiram: só a recusa que não julga o documento', () => {
    expect(mantidos('nfe', '9')).toEqual(['108', '109', '656', '999']);
    // No MDF-e o consumo indevido é o 678; o 656 é recusa do documento.
    expect(mantidos('mdfe', '2')).toEqual(['108', '109', '678', '999']);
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

test('rejeicaoComBytes: conta a rejeição que manteve os bytes, não o serviço parado nem o lote em processamento', () => {
  const base = { documento: 'nfe', id: 'x', xMotivo: 'm' } as const;
  const pendentes = ['781', '656', '999', '106', '103', '105', '108', '109'].filter(
    (cStat) => rejeicaoComBytes({ ...base, tipo: 'pendente', motivo: 'consulta-indefinida', cStat }) !== undefined,
  );
  expect(pendentes).toEqual(['781', '656', '999', '106']);
  expect(rejeicaoComBytes({ ...base, tipo: 'divergente', cStat: '539' })).toEqual({ cStat: '539', xMotivo: 'm' });
  expect(rejeicaoComBytes({ ...base, tipo: 'pendente', motivo: 'sem-resposta' })).toBeUndefined();
});
