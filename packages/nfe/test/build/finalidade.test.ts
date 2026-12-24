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

describe('CFOP da devolução e do retorno, a partir de 22/03/2027 (I08-140 e I08-141)', () => {
  const MARCO = '2027-03-22T10:00:00-03:00';
  const RETORNOS: readonly [Partial<DadosNfe>, boolean][] = [
    [{ finNFe: '4' }, false],
    [{ finNFe: '5', tpNFCredito: '03', tpNF: '0' }, true],
    [{ finNFe: '5', tpNFCredito: '06', tpNF: '0' }, true],
    [{ finNFe: '6', tpNFDebito: '09' }, false],
  ];
  const doCfop = async (entrada: DadosNfe, at = MARCO): Promise<string[]> =>
    (await recusas(entrada, at)).filter((r) => r.includes('produto.CFOP'));
  const recusa = (codigo: number) => [`itens[0].produto.CFOP combinacao_invalida ${codigo}`];

  test('CFOP que não é de devolução é recusado nas quatro (327)', async () => {
    for (const [extra, entrada] of RETORNOS) {
      expect(await doCfop(nf(extra, entrada ? '1102' : '5102'))).toEqual(recusa(327));
      expect(await doCfop(nf(extra, entrada ? '1202' : '5202'))).toEqual([]);
    }
  });

  test('só vale quando todas as leituras de fuso chegam à data, e em homologação vale antes', async () => {
    const devolucao = nf({ finNFe: '4' }, '5102');
    expect(await doCfop(devolucao, '2027-03-21T23:59:00-03:00')).toEqual([]);
    expect(await doCfop(devolucao, '2027-03-22T00:00:00-03:00')).toEqual(recusa(327));
    const homologacao = async (at: string) => {
      const r = await montarNfe(devolucao, opcoes({ ambiente: 'homologacao', ibsCbs: calculadoraFixa }, at));
      return r.ok ? [] : r.ocorrencias.filter((o) => o.mensagem.includes('rejeição 327)'));
    };
    expect(await homologacao('2027-02-21T23:59:00-03:00')).toEqual([]);
    expect(await homologacao('2027-02-22T00:00:00-03:00')).toHaveLength(1);
  });

  test('1.949 e 2.949 passam sempre, 5.949 e 6.949 só com gás natural', async () => {
    expect(await doCfop(nf({ finNFe: '4', tpNF: '0' }, '1949'))).toEqual([]);
    expect(await doCfop(nf({ finNFe: '4' }, '5949'))).toEqual(recusa(327));
    const gas = nf({ finNFe: '4' }, '5949');
    const itens = gas.itens.map((it) => ({ ...it, produto: { ...it.produto, NCM: '27112100' } }));
    expect(await doCfop({ ...gas, itens })).toEqual([]);
  });

  test('outras finalidades e CFOP fora da tabela não são recusados', async () => {
    expect(await doCfop(nf({ finNFe: '6', tpNFDebito: '04' }, '5102'))).toEqual([]);
    expect(await doCfop(nf({ finNFe: '4' }, '5998'))).toEqual([]);
  });

  test('o MEI só usa seis CFOP, salvo com o exterior (1179)', async () => {
    const mei = (CFOP: string, extra: Partial<DadosNfe> = {}): DadosNfe => {
      const n = nf({ finNFe: '4', ...extra }, CFOP);
      return { ...n, emitente: { ...n.emitente, CRT: '4' } };
    };
    expect(await doCfop(mei('5202'))).toEqual([]);
    // O 5.411 é de devolução, e por isso passa na 327.
    expect(await doCfop(mei('5411'))).toEqual(recusa(1179));
    expect(await doCfop(mei('1949', { tpNF: '0' }))).toEqual(recusa(1179));
    expect(await doCfop(mei('5102'))).toEqual(recusa(327));
    expect(await doCfop(mei('5411'), '2027-03-21T10:00:00-03:00')).toEqual([]);
    expect(await doCfop(mei('7202', { idDest: '3' }))).toEqual([]);
    // As regras da NT são da nota com IBS e CBS.
    const sem = mei('5411');
    const itens = sem.itens.map((it) => ({ ...it, impostos: item().impostos }));
    expect(await doCfop({ ...sem, itens })).toEqual([]);
  });
});
