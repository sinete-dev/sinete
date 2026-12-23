/** Tipo da nota de crédito e de débito (NT 2025.002 v1.61, grupo B25) e o CFOP de devolução na nota de débito 09. */
import { describe, expect, test } from 'bun:test';
import type { DadosNfe } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const PRODUCAO = '2026-12-23T10:00:00-03:00';

const nf = (extra: Partial<DadosNfe>, CFOP = '5949'): DadosNfe =>
  nota({
    destinatario: DEST_CONTRIBUINTE,
    itens: [
      item({
        produto: { ...item().produto, CFOP },
        impostos: { ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } } },
      }),
    ],
    ...extra,
  });

async function recusas(entrada: DadosNfe, at = PRODUCAO): Promise<string[]> {
  const r = await montarNfe(entrada, opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, at));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${o.code} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1]}`);
}

describe('tipo da nota de crédito e de débito', () => {
  test('a combinação certa passa', async () => {
    expect(await recusas(nota())).toEqual([]);
    expect(await recusas(nf({ finNFe: '5', tpNFCredito: '01', tpNF: '0' }, '1949'))).toEqual([]);
    expect(await recusas(nf({ finNFe: '6', tpNFDebito: '04' }))).toEqual([]);
  });

  test('débito de entrada (1162)', async () => {
    expect(await recusas(nf({ finNFe: '6', tpNFDebito: '04', tpNF: '0' }, '1949'))).toEqual([
      'tpNF combinacao_invalida 1162',
    ]);
  });

  test('crédito e débito sem o tipo (1164 e 1009)', async () => {
    expect(await recusas(nf({ finNFe: '5', tpNF: '0' }, '1949'))).toEqual(['tpNFCredito campo_obrigatorio 1164']);
    expect(await recusas(nf({ finNFe: '6' }))).toEqual(['tpNFDebito campo_obrigatorio 1009']);
  });

  test('tipo fora da finalidade dele (1163 e 1139), inclusive trocado', async () => {
    expect(await recusas(nota({ tpNFCredito: '01' }))).toEqual(['tpNFCredito combinacao_invalida 1163']);
    expect(await recusas(nota({ tpNFDebito: '04' }))).toEqual(['tpNFDebito combinacao_invalida 1139']);
    expect(await recusas(nf({ finNFe: '5', tpNFDebito: '04', tpNF: '0' }, '1949'))).toEqual([
      'tpNFCredito campo_obrigatorio 1164',
      'tpNFDebito combinacao_invalida 1139',
    ]);
  });

  test('crédito 02 só a partir de 2029, pela leitura em UTC (1145)', async () => {
    const credito02 = nf({ finNFe: '5', tpNFCredito: '02', tpNF: '0' }, '1949');
    expect(await recusas(credito02)).toEqual(['tpNFCredito combinacao_invalida 1145']);
    expect(await recusas(credito02, '2028-12-31T20:59:00-03:00')).toEqual(['tpNFCredito combinacao_invalida 1145']);
    expect(await recusas(credito02, '2028-12-31T21:00:00-03:00')).toEqual([]);
  });
});

describe('CFOP de devolução na nota de débito (I08-144, exceção 2)', () => {
  test('a 09, retorno por recusa parcial, passa; as outras são recusadas', async () => {
    expect(await recusas(nf({ finNFe: '6', tpNFDebito: '09' }, '5202'))).toEqual([]);
    expect(await recusas(nf({ finNFe: '6', tpNFDebito: '04' }, '5202'))).toEqual([
      'itens[0].produto.CFOP combinacao_invalida 328',
    ]);
  });
});
