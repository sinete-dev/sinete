/** Grupos do item que a finalidade da nota veda ou exige: RV B25-90, UA01-10 e NB01 (NT 2025.002 e NT 2026.008). */
import { describe, expect, test } from 'bun:test';
import { montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CPF, calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const DEZEMBRO = '2026-12-23T10:00:00-03:00';
const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001' } } as const;
const soIbsCbs = item({ impostos: { ibsCbs } });
const impostoDevol = { pDevol: '100', vIPIDevol: '1.00' } as const;
const PREVISTO = { grupo: 'previstoPagtoAntecip', vICMSPrevisto: '2.70' } as const;
const gov = (tpOperGov: '1' | '2' | '3' | '4') => ({ tpEnteGov: '4', pRedutor: '0', tpOperGov }) as const;

/** Nota anterior da compra governamental, do mesmo emitente. */
const ANTERIOR = montarChaveAcesso({
  cUF: '35',
  aamm: '2611',
  emitente: nota().emitente.CNPJ as string,
  mod: '55',
  serie: 1,
  nNF: 7,
  tpEmis: 1,
  cNF: '12345678',
});

const nf = (it: Item, extra: Partial<DadosNfe> = {}): DadosNfe =>
  nota({ destinatario: DEST_CONTRIBUINTE, itens: [it], ...extra });

async function recusas(
  entrada: DadosNfe,
  at = DEZEMBRO,
  ambiente: 'producao' | 'homologacao' = 'producao',
): Promise<string[]> {
  // A calculadora fixa devolve as alíquotas de 2026.
  const r = await montarNfe(entrada, opcoes({ ambiente, ibsCbs: calculadoraFixa, regimeDaVirada: '2026' }, at));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${o.code} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1]}`);
}

describe('item sem ICMS e sem ISSQN (B25-90, 1002)', () => {
  const SEM_ICMS = ['itens[0].impostos.icms campo_obrigatorio 1002'];

  test('na NF-e normal, na complementar, na devolução e na NFC-e é recusado', async () => {
    for (const finNFe of ['1', '2', '4'] as const)
      expect(await recusas(nf(soIbsCbs, { finNFe })), finNFe).toEqual(SEM_ICMS);
    const nfce = nf(soIbsCbs, {
      modelo: '65',
      destinatario: { CPF, indIEDest: '9' },
      pagamento: { detPag: [{ tPag: '01', vPag: '100' }] },
    });
    expect(await recusas(nfce)).toEqual(SEM_ICMS);
  });

  test('crédito, débito e recebimento do pagamento por ente público passam', async () => {
    expect(await recusas(nf(soIbsCbs, { finNFe: '5', tpNFCredito: '01', tpNF: '0' }))).toEqual([]);
    expect(await recusas(nf(soIbsCbs, { finNFe: '6', tpNFDebito: '04' }))).toEqual([]);
    expect(await recusas(nf(soIbsCbs, { gCompraGov: { ...gov('2'), refDFeAnt: [ANTERIOR] } }))).toEqual([]);
    expect(await recusas(nf(soIbsCbs, { gCompraGov: gov('1') }))).toEqual(SEM_ICMS);
  });

  test('a NF-e sem IE do emitente, exclusiva do IBS e da CBS, passa', async () => {
    const { IE: _, ...emitente } = nota().emitente;
    expect(await recusas(nf(soIbsCbs, { emitente }))).toEqual([]);
    const nfce = nf(soIbsCbs, {
      emitente,
      modelo: '65',
      destinatario: { CPF, indIEDest: '9' },
      pagamento: { detPag: [{ tPag: '01', vPag: '100' }] },
    });
    expect(await recusas(nfce)).toContain('itens[0].impostos.icms campo_obrigatorio 1002');
  });
});

describe('tributos devolvidos fora da devolução (UA01-10, 354)', () => {
  const comDevol = item({ impostoDevol });
  test('normal, ajuste, crédito 01 e débito 04 são recusados', async () => {
    for (const extra of [
      {},
      { finNFe: '3' },
      { finNFe: '5', tpNFCredito: '01', tpNF: '0' },
      { finNFe: '6', tpNFDebito: '04' },
    ] as const)
      expect(await recusas(nf(comDevol, extra)), JSON.stringify(extra)).toEqual([
        'itens[0].impostoDevol grupo_vedado 354',
      ]);
  });

  test('devolução, complementar e as notas que desfazem uma operação passam', async () => {
    for (const extra of [
      { finNFe: '4' },
      { finNFe: '2' },
      ...(['03', '04', '06'] as const).map((tpNFCredito) => ({ finNFe: '5', tpNFCredito, tpNF: '0' }) as const),
      ...(['07', '09'] as const).map((tpNFDebito) => ({ finNFe: '6', tpNFDebito }) as const),
    ] as const)
      expect(await recusas(nf(comDevol, extra)), JSON.stringify(extra)).toEqual([]);
  });
});

describe('ICMS previsto no pagamento antecipado (NB01, 1280 e 1281)', () => {
  const comPrevisto = item({ impostos: { icms: PREVISTO, ibsCbs } });
  const DEBITO_06 = { finNFe: '6', tpNFDebito: '06' } as const;

  test('fora do débito 06 e do tpOperGov 4 é vedado', async () => {
    const vedado = ['itens[0].impostos.icms grupo_vedado 1280'];
    expect(await recusas(nf(comPrevisto))).toEqual(vedado);
    expect(await recusas(nf(comPrevisto, { finNFe: '6', tpNFDebito: '04' }))).toEqual(vedado);
    expect(await recusas(nf(comPrevisto, { gCompraGov: { ...gov('3'), refDFeAnt: [ANTERIOR] } }))).toEqual(vedado);
    expect(await recusas(nf(comPrevisto, DEBITO_06))).toEqual([]);
    expect(await recusas(nf(comPrevisto, { gCompraGov: gov('4') }))).toEqual([]);
  });

  test('a falta dele só é recusada a partir de 01/03/2027, e de 01/02 em homologação', async () => {
    const falta = ['itens[0].impostos.icms campo_obrigatorio 1281'];
    const sem = nf(soIbsCbs, DEBITO_06);
    expect(await recusas(sem)).toEqual([]);
    expect(await recusas(sem, '2027-02-28T23:59:00-03:00')).toEqual([]);
    expect(await recusas(sem, '2027-03-01T00:00:00-03:00')).toEqual(falta);
    expect(await recusas(sem, '2027-01-31T23:59:00-03:00', 'homologacao')).toEqual([]);
    expect(await recusas(sem, '2027-02-01T00:00:00-03:00', 'homologacao')).toEqual(falta);
    expect(await recusas(nf(comPrevisto, DEBITO_06), '2027-03-01T00:00:00-03:00')).toEqual([]);
  });
});
