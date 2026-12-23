/** Compra governamental, previsão de entrega e áreas da Suframa (NT 2025.002 v1.61: BB05, B10a, C22, I05k e VC03). */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import { calcularDvCnpj, montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const DEZEMBRO = '2026-12-23T10:00:00-03:00';
const EMITENTE = nota().emitente.CNPJ as string;
const base = item();
const comum = (extra: Partial<Item> = {}): Item => ({
  ...base,
  impostos: { ...base.impostos, ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } } },
  ...extra,
});
const chave = (extra: Partial<Parameters<typeof montarChaveAcesso>[0]> = {}): string =>
  montarChaveAcesso({
    cUF: '35',
    aamm: '2611',
    emitente: EMITENTE,
    mod: '55',
    serie: 1,
    nNF: 7,
    tpEmis: 1,
    cNF: '12345678',
    ...extra,
  });

async function recusas(extra: Partial<DadosNfe>, at = DEZEMBRO): Promise<string[]> {
  const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [comum()], ...extra });
  const r = await montarNfe(entrada, opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, at));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1] ?? o.code}`);
}

describe('nota anterior da compra governamental (BB05)', () => {
  const gov = (tpOperGov: '1' | '2' | '3' | '4', ...refDFeAnt: string[]) =>
    recusas({
      gCompraGov: { tpEnteGov: '4', pRedutor: '0', tpOperGov, ...(refDFeAnt.length > 0 ? { refDFeAnt } : {}) },
    });

  test('a primeira nota da operação não referencia, e a segunda referencia', async () => {
    expect(await gov('1')).toEqual([]);
    expect(await gov('4')).toEqual([]);
    expect(await gov('2', chave())).toEqual([]);
    expect(await gov('3', chave(), chave({ nNF: 8 }))).toEqual([]);
    expect(await gov('1', chave())).toEqual(['gCompraGov.refDFeAnt 1195']);
    expect(await gov('4', chave())).toEqual(['gCompraGov.refDFeAnt 1199']);
    expect(await gov('2')).toEqual(['gCompraGov.refDFeAnt 1196']);
    expect(await gov('3')).toEqual(['gCompraGov.refDFeAnt 1198']);
    expect(await gov('2', chave(), chave({ nNF: 8 }))).toEqual(['gCompraGov.refDFeAnt 1197']);
  });

  test('a chave copiada do DANFE, em blocos de quatro, vai limpa para o XML', async () => {
    const emBlocos = (chave().match(/.{4}/g) as string[]).join(' ');
    const gCompraGov = { tpEnteGov: '4', pRedutor: '0', tpOperGov: '2', refDFeAnt: [emBlocos] } as const;
    const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [comum()], gCompraGov });
    const r = await montarNfe(entrada, opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, DEZEMBRO));
    expect(r.ok ? r.valor.xml : r.ocorrencias).toContain(`<refDFeAnt>${chave()}</refDFeAnt>`);
  });

  test('chave inválida, de outro modelo, repetida ou de outro emitente', async () => {
    const boa = chave();
    const dvErrado = boa.slice(0, 43) + ((Number(boa[43]) + 1) % 10);
    expect(await gov('3', boa, dvErrado)).toEqual(['gCompraGov.refDFeAnt[1] 1204']);
    // Sem IBS e CBS, as regras da NT não valem, mas a chave errada é recusada do mesmo jeito.
    const gCompraGov = { tpEnteGov: '4', pRedutor: '0', tpOperGov: '3', refDFeAnt: [dvErrado] } as const;
    expect(await recusas({ gCompraGov, itens: [base] })).toEqual(['gCompraGov.refDFeAnt[0] chave_dv_invalido']);
    expect(await gov('3', boa.slice(1))).toEqual(['gCompraGov.refDFeAnt[0] 1203']);
    expect(await gov('3', chave({ mod: '65' }))).toEqual(['gCompraGov.refDFeAnt[0] 1209']);
    expect(await gov('3', boa, boa)).toEqual(['gCompraGov.refDFeAnt[1] 1211']);
    const outro = `998887770001${calcularDvCnpj('998887770001')}`;
    expect(await gov('3', chave({ emitente: outro }))).toEqual(['gCompraGov.refDFeAnt[0] 1215']);
    const filial = `${EMITENTE.slice(0, 8)}0099`;
    expect(await gov('3', chave({ emitente: filial + calcularDvCnpj(filial) }))).toEqual([]);
  });
});

describe('previsão de entrega (B10a)', () => {
  const entrega = (dPrevEntrega: string, extra: Partial<DadosNfe> = {}, at = DEZEMBRO) =>
    recusas({ dPrevEntrega, transporte: { modFrete: '0' }, ...extra }, at);

  test('do dia da saída até três meses depois', async () => {
    expect(await entrega('2026-12-23')).toEqual([]);
    expect(await entrega('2027-03-23')).toEqual([]);
    expect(await entrega('2026-12-22')).toEqual(['dPrevEntrega 1155']);
    expect(await entrega('2027-03-24')).toEqual(['dPrevEntrega 1154']);
    const dhSaiEnt = relogioFixo('2026-12-27T10:00:00-03:00').agora();
    expect(await entrega('2026-12-26', { dhSaiEnt })).toEqual(['dPrevEntrega 1155']);
    expect(await entrega('2027-03-27', { dhSaiEnt })).toEqual([]);
  });

  test('três meses depois de um dia que não existe no mês de chegada', async () => {
    const novembro = '2026-11-30T10:00:00-03:00';
    expect(await entrega('2027-03-02', {}, novembro)).toEqual([]);
    expect(await entrega('2027-03-03', {}, novembro)).toEqual(['dPrevEntrega 1154']);
  });

  test('só na nota normal e na devolução, com frete de quem emite', async () => {
    expect(await entrega('2026-12-30', { finNFe: '4' })).toEqual([]);
    expect(await entrega('2026-12-30', { finNFe: '3' })).toEqual(['dPrevEntrega 1156']);
    for (const modFrete of ['1', '4', '9'] as const)
      expect(await entrega('2026-12-30', { transporte: { modFrete } }), modFrete).toEqual(['dPrevEntrega 1157']);
    for (const modFrete of ['2', '3'] as const)
      expect(await entrega('2026-12-30', { transporte: { modFrete } }), modFrete).toEqual([]);
    // Sem IBS e CBS, a regra da NT não vale.
    expect(await entrega('2026-12-30', { finNFe: '3', itens: [base] })).toEqual([]);
  });
});

describe('Suframa e nota de débito 03', () => {
  test('inscrição do emitente fora da área (C22-10) e subapuração do IBS fora dela (I05k-20)', async () => {
    const e = nota().emitente;
    expect(await recusas({ emitente: { ...e, ISUFEmit: '200000008' } })).toEqual(['emitente.ISUFEmit 1185']);
    const doIbs = comum({ produto: { ...base.produto, tpCredPresIBSZFM: '1' } });
    expect(await recusas({ itens: [doIbs] })).toEqual(['itens[0].produto.tpCredPresIBSZFM 1166']);
  });

  test('a nota de débito 03 referencia sem o nItem (VC03-10)', async () => {
    const debito = (nItem?: number) =>
      recusas({
        finNFe: '6',
        tpNFDebito: '03',
        itens: [comum({ DFeReferenciado: { chaveAcesso: chave(), ...(nItem === undefined ? {} : { nItem }) } })],
      });
    expect(await debito(1)).toContain('itens[0].DFeReferenciado 1039');
    expect(await debito()).not.toContain('itens[0].DFeReferenciado 1039');
  });
});
