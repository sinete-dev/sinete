/** DIFAL ausente (NA01-20, rejeição 694) e IE do emitente ISENTO (C17-30, 554), conferidos antes do envio. */
import { describe, expect, test } from 'bun:test';
import { montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CNPJ_DEST, CNPJ_EMIT, CPF, item, itemComDifal, nota, opcoes } from '../helpers/nota.ts';

const RJ = { xLgr: 'RUA', nro: '1', xBairro: 'BAIRRO', cMun: '3304557', xMun: 'RIO DE JANEIRO', UF: 'RJ' } as const;
const SP = { ...RJ, cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' } as const;
const consumidor = { CPF, xNome: 'CONSUMIDOR SINTETICO', indIEDest: '9', endereco: RJ } as const;
const base = item();
const it = (CFOP: string, extra: Partial<Item['impostos']> = {}, produto: object = {}): Item => ({
  produto: { ...base.produto, CFOP, ...produto },
  impostos: { ...base.impostos, ...extra },
});

async function acusadas(extra: Partial<DadosNfe>, rejeicao = '694'): Promise<string[]> {
  const r = await montarNfe(nota({ destinatario: consumidor, itens: [it('6108')], ...extra }), opcoes());
  const lista = r.ok ? [] : r.ocorrencias;
  return lista.filter((o) => o.mensagem.includes(`rejeição ${rejeicao})`)).map((o) => o.caminho);
}
const DIFAL_DO_ITEM = ['itens[0].impostos.icmsUfDest'];
const emitente = (extra: object): Partial<DadosNfe> => ({ emitente: { ...nota().emitente, ...extra } as never });

describe('DIFAL ausente (694)', () => {
  test('venda interestadual a consumidor final não contribuinte, item a item', async () => {
    expect(await acusadas({})).toEqual(DIFAL_DO_ITEM);
    expect(await acusadas({ itens: [itemComDifal(), it('6108')] })).toEqual(['itens[1].impostos.icmsUfDest']);
    expect((await montarNfe(nota({ destinatario: consumidor, itens: [itemComDifal()] }), opcoes())).ok).toBe(true);
    // O regime normal com excesso de sublimite do Simples (CRT 2) também informa.
    expect(await acusadas(emitente({ CRT: '2' }))).toEqual(DIFAL_DO_ITEM);
  });

  test('fora da operação: interna, contribuinte e destinatário que não é consumidor final', async () => {
    expect(await acusadas({ destinatario: { ...consumidor, endereco: SP }, itens: [it('5102')] })).toEqual([]);
    // Contribuinte isento de IE em outra UF: a nota inteira passa.
    const isento = { CNPJ: CNPJ_DEST, xNome: 'DESTINATARIO SINTETICO', indIEDest: '2', endereco: RJ } as const;
    expect((await montarNfe(nota({ destinatario: isento, indFinal: '1', itens: [it('6102')] }), opcoes())).ok).toBe(
      true,
    );
    expect(await acusadas({ indFinal: '0' })).toEqual([]);
  });

  test('exceções da nota: entrada, entrega na UF do emitente, finalidade, ente público e Simples Nacional', async () => {
    expect(await acusadas({ tpNF: '0', itens: [it('2202')] })).toEqual([]);
    const entrega = {
      CPF,
      xLgr: 'RUA',
      nro: '1',
      xBairro: 'BAIRRO',
      cMun: '3550308',
      xMun: 'SAO PAULO',
      UF: 'SP',
    } as const;
    expect(await acusadas({ entrega })).toEqual([]);
    expect(await acusadas({ entrega: { ...entrega, cMun: '3304557', xMun: 'RIO', UF: 'RJ' } })).toEqual(DIFAL_DO_ITEM);
    for (const finNFe of ['2', '3', '5', '6'] as const) expect(await acusadas({ finNFe }), finNFe).toEqual([]);
    const gov = (tpOperGov: '1' | '2' | '4') => ({ gCompraGov: { tpEnteGov: '4', pRedutor: '0', tpOperGov } }) as const;
    expect(await acusadas(gov('1'))).toEqual(DIFAL_DO_ITEM);
    expect(await acusadas(gov('2'))).toEqual([]);
    // No pagamento antecipado, passa o item com o ICMS previsto. O de ICMS comum, a SEFAZ recusa.
    const previsto = { grupo: 'previstoPagtoAntecip', vICMSPrevisto: '2.70' } as const;
    const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001', vBC: '10.00' } } as const;
    expect(await acusadas({ ...gov('4'), itens: [it('6108', { icms: previsto, ibsCbs }), it('6108')] })).toEqual([
      'itens[1].impostos.icmsUfDest',
    ]);
    expect(await acusadas(emitente({ CRT: '1' }))).toEqual([]);
    expect(await acusadas(emitente({ CRT: '4' }))).toEqual([]);
  });

  test('devolução: só a de nota de 2016 em diante, que a chave diz', async () => {
    const chave = (aamm: string): string =>
      montarChaveAcesso({
        cUF: '35',
        aamm,
        emitente: CNPJ_EMIT,
        mod: '55',
        serie: 1,
        nNF: 7,
        tpEmis: 1,
        cNF: '12345678',
      });
    const de = (refNFe: string) => ({ finNFe: '4', itens: [it('6202')], referenciadas: [{ refNFe }] }) as const;
    expect(await acusadas(de(chave('2609')))).toEqual(DIFAL_DO_ITEM);
    expect(await acusadas(de(chave('1601')))).toEqual(DIFAL_DO_ITEM);
    expect(await acusadas(de(chave('1512')))).toEqual([]);
    expect(await acusadas({ finNFe: '4', itens: [it('6202')] })).toEqual([]);
  });

  test('exceções do item: remessa, retorno, CFOP próprios, isenta, não tributada e combustível', async () => {
    // 6912 é remessa para demonstração, 6903 é retorno de industrialização.
    for (const cfop of ['6912', '6903', '6552', '6922', '6929', '6999'])
      expect(await acusadas({ itens: [it(cfop)] }), cfop).toEqual([]);
    for (const CST of ['40', '41'] as const)
      expect(await acusadas({ itens: [it('6108', { icms: { CST, orig: '0' } })] }), CST).toEqual([]);
    const comb = (cProdANP: string) => ({ especifico: { comb: { cProdANP, descANP: 'COMBUSTIVEL', UFCons: 'RJ' } } });
    expect(await acusadas({ itens: [it('6108', {}, comb('320102001'))] })).toEqual([]);
    expect(await acusadas({ itens: [it('6108', {}, comb('810101001'))] })).toEqual(DIFAL_DO_ITEM);
  });

  test('não se aplica à NF-e com DANFE Simplificado Tipo 2, em que o DIFAL é vedado (807)', async () => {
    expect(await acusadas({ tpImp: '6', idDest: '2' } as Partial<DadosNfe>)).toEqual([]);
  });
});

describe('IE do emitente ISENTO (554)', () => {
  test('o emitente informa a IE dele', async () => {
    expect(await acusadas(emitente({ IE: 'ISENTO' }), '554')).toEqual(['emitente.IE']);
    expect(await acusadas(emitente({ IE: 'isento' }), '554')).toEqual(['emitente.IE']);
    expect(await acusadas({}, '554')).toEqual([]);
  });
});
