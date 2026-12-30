/** Documentos referenciados no cabeçalho e no item contra a finalidade da nota (NT 2025.002 v1.61, grupos B25 e VC). */
import { describe, expect, test } from 'bun:test';
import { montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, DfeReferenciado, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CPF, calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const DEZEMBRO = '2026-12-23T10:00:00-03:00';
const EMITENTE = nota().emitente.CNPJ as string;
const OUTRO = DEST_CONTRIBUINTE.CNPJ as string;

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
const cabecalho = (...chaves: string[]) => ({ referenciadas: chaves.map((refNFe) => ({ refNFe })) });
const noItem = (...chaves: string[]): { itens: Item[] } => {
  const refs: DfeReferenciado[] = chaves.map((chaveAcesso, n) => ({ chaveAcesso, nItem: n + 1 }));
  return {
    itens: [
      item({
        impostos: { ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } } },
        DFeReferenciado: refs,
      }),
    ],
  };
};
/** Item de venda, com ICMS e com IBS e CBS. */
const comIcms = (extra: Partial<Item> = {}): Item => {
  const it = item(extra);
  return { ...it, impostos: { ...it.impostos, ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } } } };
};
const soIbsCbs = item({ impostos: { ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } } } });

async function recusas(extra: Partial<DadosNfe>, at = DEZEMBRO): Promise<string[]> {
  const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [comIcms()], ...extra });
  const r = await montarNfe(entrada, opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, at));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1] ?? o.code}`);
}

const credito = (tpNFCredito: '01' | '02' | '03' | '04' | '06') =>
  ({ finNFe: '5', tpNFCredito, tpNF: '0', itens: [soIbsCbs] }) as const;

describe('referência no cabeçalho', () => {
  test('complementar, devolução e crédito 01, 03 e 04 referenciam uma nota só (B25-40, 255)', async () => {
    const duas = cabecalho(chave(), chave({ nNF: 8 }));
    for (const extra of [{ finNFe: '2' }, { finNFe: '4' }, credito('01'), credito('03'), credito('04')] as const) {
      expect(await recusas({ ...extra, ...duas }), JSON.stringify(extra)).toEqual(['referenciadas 255']);
      expect(await recusas({ ...extra, ...cabecalho(chave()) }), JSON.stringify(extra)).toEqual([]);
    }
    expect(await recusas(duas)).toEqual([]);
    // Sem IBS e CBS, as regras da NT não valem: só a complementar, que já era do MOC, continua limitada.
    expect(await recusas({ finNFe: '4', itens: [item()], ...duas })).toEqual([]);
    expect(await recusas({ finNFe: '2', itens: [item()], ...duas })).toEqual(['referenciadas 255']);
  });

  test('complementar, retorno e redução são do mesmo emitente e da mesma UF (B25-50, 269, e B25-60, 678)', async () => {
    const deOutro = cabecalho(chave({ emitente: OUTRO }));
    const deOutraUf = cabecalho(chave({ cUF: '41' }));
    for (const extra of [{ finNFe: '2' }, credito('03'), credito('04')] as const) {
      expect(await recusas({ ...extra, ...deOutro })).toEqual(['referenciadas[0].refNFe 269']);
      expect(await recusas({ ...extra, ...deOutraUf })).toEqual(['referenciadas[0].refNFe 678']);
    }
    // A devolução e a multa e juros referenciam a nota de outro emitente.
    for (const extra of [{ finNFe: '4' }, credito('01')] as const)
      expect(await recusas({ ...extra, ...cabecalho(chave({ emitente: OUTRO, cUF: '41' })) })).toEqual([]);
    // A referência sigilosa zera só o cNF: emitente e UF continuam na chave.
    // O DV continua o da chave original, e não o da zerada.
    const original = chave({ emitente: OUTRO, cUF: '41' });
    const refNFeSig = `${original.slice(0, 35)}00000000${original[43]}`;
    expect(refNFeSig).not.toBe(chave({ emitente: OUTRO, cUF: '41', cNF: '00000000' }));
    const sigilosa = { referenciadas: [{ refNFeSig }] };
    expect(await recusas({ finNFe: '2', ...sigilosa })).toEqual([
      'referenciadas[0].refNFeSig 269',
      'referenciadas[0].refNFeSig 678',
    ]);
    // A Nota Fiscal Fácil usa qualquer série, e a chave traz o emitente (NT 2021.002).
    const nff = chave({ emitente: OUTRO, serie: 890, tpEmis: 3, nNF: 200110001 });
    expect(await recusas({ finNFe: '2', ...cabecalho(nff) })).toEqual(['referenciadas[0].refNFe 269']);
    // Na nota avulsa, o CNPJ da chave é o da SEFAZ.
    expect(await recusas({ finNFe: '2', ...cabecalho(chave({ emitente: OUTRO, serie: 890 })) })).toEqual([]);
  });

  test('devolução referencia a Nota Fiscal Fácil de produtor pessoa física', async () => {
    const nff = chave({ emitente: CPF, serie: 26, tpEmis: 3, nNF: 200120001 });
    expect(await recusas({ finNFe: '4', ...cabecalho(nff) })).toEqual([]);
  });

  test('a nota de crédito referencia o modelo 55, e o retorno aceita a NFC-e (B25-100, 1003)', async () => {
    const nfce = cabecalho(chave({ mod: '65' }));
    expect(await recusas({ ...credito('04'), ...nfce })).toEqual(['referenciadas[0].refNFe 1003']);
    expect(await recusas({ ...credito('03'), ...nfce })).toEqual([]);
  });

  test('a nota de crédito 02 não referencia documento (B25-65, 1027)', async () => {
    const em2029 = '2029-05-03T12:00:00-03:00';
    expect(await recusas({ ...credito('02'), ...cabecalho(chave()) }, em2029)).toContain('referenciadas 1027');
    expect(await recusas(credito('02'), em2029)).not.toContain('referenciadas 1027');
  });
});

describe('referência no item', () => {
  test('no cabeçalho ou no item, e não nos dois (VC01-20, 1010)', async () => {
    const r = await recusas({ finNFe: '4', ...noItem(chave()), ...cabecalho(chave()) });
    expect(r).toContain('itens[0].DFeReferenciado 1010');
  });

  test('NFC-e não referencia (VC01-10, 708)', async () => {
    const r = await recusas({
      modelo: '65',
      destinatario: { CPF, indIEDest: '9' },
      pagamento: { detPag: [{ tPag: '01', vPag: '100' }] },
      ...noItem(chave()),
    });
    expect(r).toContain('itens[0].DFeReferenciado 708');
  });

  test('só a nota de crédito 06 referencia no item (VC01-40, 1042)', async () => {
    expect(await recusas({ ...credito('04'), ...noItem(chave()) })).toEqual(['itens[0].DFeReferenciado 1042']);
    expect(await recusas({ ...credito('06'), ...noItem(chave()) })).toEqual([]);
  });

  test('um documento por item, menos na devolução e nas notas de débito 03 e 07 (VC02-30, 1130)', async () => {
    const debito = (tpNFDebito: '04' | '07') => ({ finNFe: '6', tpNFDebito }) as const;
    const dois = noItem(chave(), chave({ nNF: 8 }));
    expect(await recusas({ ...debito('04'), ...dois })).toEqual(['itens[0].DFeReferenciado 1130']);
    expect(await recusas({ ...debito('04'), ...noItem(chave(), chave()) })).toEqual([]);
    expect(await recusas({ ...debito('07'), ...dois })).toEqual([]);
    const DFeReferenciado = [{ chaveAcesso: chave() }, { chaveAcesso: chave({ nNF: 8 }) }];
    expect(await recusas({ finNFe: '4', itens: [comIcms({ DFeReferenciado })] })).toEqual([]);
  });

  test('a saída não referencia NFC-e, fora do complemento, da devolução e do débito 03 e 04 (VC02-40, 679)', async () => {
    const DFeReferenciado = { chaveAcesso: chave({ mod: '65' }), nItem: 1 };
    const venda = { itens: [comIcms({ DFeReferenciado })] };
    expect(await recusas({ itens: [item({ DFeReferenciado })] })).toEqual([]);
    expect(await recusas(venda)).toEqual(['itens[0].DFeReferenciado 679']);
    expect(await recusas({ ...venda, tpNF: '0' })).not.toContain('itens[0].DFeReferenciado 679');
    for (const finNFe of ['2', '4'] as const) expect(await recusas({ ...venda, finNFe })).toEqual([]);
    expect(await recusas({ finNFe: '6', tpNFDebito: '04', ...noItem(chave({ mod: '65' })) })).toEqual([]);
  });
});
