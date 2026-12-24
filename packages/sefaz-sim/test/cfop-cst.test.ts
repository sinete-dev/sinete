/**
 * Regras de CFOP e CST na autorização da NF-e: CFOP de devolução fora da devolução (MOC 7.0 Anexo I, RV I08-144,
 * rejeição 328) e CST com destinatário não contribuinte (RV N12-70, rejeição 508), com a Tabela CFOP do Portal.
 */
import { describe, expect, test } from 'bun:test';
import { relogioManual } from '@sinete/core';
import { REGRAS_PADRAO } from '../src/index.ts';
import { enviNFe, harness, nfe, tags } from './helpers.ts';

const ICMS90 = '<ICMS90><orig>0</orig><CST>90</CST></ICMS90>';
const ICMS00 =
  '<ICMS00><orig>0</orig><CST>00</CST><modBC>3</modBC><vBC>0.00</vBC><pICMS>0.00</pICMS><vICMS>0.00</vICMS></ICMS00>';

describe('CFOP e CST na autorização', () => {
  test('328: CFOP de devolução na NF-e normal, com o nItem; a vizinha sem ele é autorizada', async () => {
    const h = await harness();
    const com = await nfe({ nNF: 1, itens: [{ CFOP: '5102' }, { CFOP: '5202' }] });
    const r = await h.send('NFeAutorizacao', enviNFe([com.xml]));
    expect(tags(r, 'cStat')[1]).toBe('328');
    expect(tags(r, 'xMotivo')[1]).toContain('[nItem:2]');
    const sem = await nfe({ nNF: 2, itens: [{ CFOP: '5102' }, { CFOP: '5102' }] });
    expect(tags(await h.send('NFeAutorizacao', enviNFe([sem.xml])), 'cStat')[1]).toBe('100');
    const devolucao = await nfe({
      nNF: 3,
      itens: [{ CFOP: '5202' }],
      trocas: [['<finNFe>1</finNFe>', '<finNFe>4</finNFe>']],
    });
    expect(tags(await h.send('NFeAutorizacao', enviNFe([devolucao.xml])), 'cStat')[1]).not.toBe('328');
    expect(REGRAS_PADRAO.autorizacao.some((r) => r.fonte.includes('I08-144'))).toBe(true);
  });

  test('328: a nota de débito 09, retorno por recusa parcial, leva CFOP de devolução; a 04 não', async () => {
    const dhEmi = '2026-12-23T10:00:00-03:00';
    const h = await harness({ relogio: relogioManual(dhEmi) });
    const debito = (tipo: string, nNF: number) =>
      nfe({
        nNF,
        dhEmi,
        itens: [{ CFOP: '5202' }],
        trocas: [['<finNFe>1</finNFe>', `<finNFe>6</finNFe><tpNFDebito>${tipo}</tpNFDebito>`]],
      });
    const cStat = async (tipo: string, nNF: number) =>
      tags(await h.send('NFeAutorizacao', enviNFe([(await debito(tipo, nNF)).xml])), 'cStat')[1];
    expect(await cStat('09', 1)).toBe('100');
    expect(await cStat('04', 2)).toBe('328');
  });

  test('508: CST fora da lista com não contribuinte; CST 00 e a nota de entrada passam', async () => {
    const h = await harness();
    const cst90 = await nfe({ nNF: 1, itens: [{ icms: ICMS90 }] });
    const r = await h.send('NFeAutorizacao', enviNFe([cst90.xml]));
    expect(tags(r, 'cStat')[1]).toBe('508');
    expect(tags(r, 'xMotivo')[1]).toContain('[nItem:1]');
    const cst00 = await nfe({ nNF: 2, itens: [{ icms: ICMS00 }] });
    expect(tags(await h.send('NFeAutorizacao', enviNFe([cst00.xml])), 'cStat')[1]).toBe('100');
    const entrada = await nfe({
      nNF: 3,
      itens: [{ CFOP: '1102', icms: ICMS90 }],
      trocas: [['<tpNF>1</tpNF>', '<tpNF>0</tpNF>']],
    });
    expect(tags(await h.send('NFeAutorizacao', enviNFe([entrada.xml])), 'cStat')[1]).not.toBe('508');
    const contribuinte = await nfe({
      nNF: 4,
      itens: [{ icms: ICMS90 }],
      trocas: [['<indIEDest>9</indIEDest>', '<indIEDest>2</indIEDest>']],
    });
    expect(tags(await h.send('NFeAutorizacao', enviNFe([contribuinte.xml])), 'cStat')[1]).not.toBe('508');
    expect(REGRAS_PADRAO.autorizacao.some((r) => r.fonte.includes('N12-70'))).toBe(true);
  });

  describe('964: retenção do ICMS monofásico (CST 15) contra a conta', () => {
    // Exemplo da NT 2023.001 v1.60 (item 7, p. 46): 140 L × 1,12 × 0,3333 = 52,26.
    const icms15 = (vReten: string): string =>
      '<ICMS15><orig>0</orig><CST>15</CST><qBCMono>860.00</qBCMono><adRemICMS>1.12</adRemICMS><vICMSMono>963.20</vICMSMono>' +
      `<qBCMonoReten>140.00</qBCMonoReten><adRemICMSReten>1.12</adRemICMSReten><vICMSMonoReten>${vReten}</vICMSMonoReten></ICMS15>`;
    const envia = async (cProdANP: string, vReten: string, finNFe = '1') => {
      const h = await harness();
      const nota = await nfe({
        nNF: 1,
        itens: [{}, { icms: icms15(vReten) }],
        trocas: [
          ['<finNFe>1</finNFe>', `<finNFe>${finNFe}</finNFe>`],
          ['<indIEDest>9</indIEDest>', '<indIEDest>1</indIEDest><IE>110042490114</IE>'],
          [
            '<indTot>1</indTot></prod><imposto><ICMS><ICMS15>',
            `<indTot>1</indTot><comb><cProdANP>${cProdANP}</cProdANP><descANP>DIESEL</descANP><UFCons>SP</UFCons></comb></prod><imposto><ICMS><ICMS15>`,
          ],
        ],
      });
      const r = await h.send('NFeAutorizacao', enviNFe([nota.xml]));
      return { cStat: tags(r, 'cStat')[1], xMotivo: tags(r, 'xMotivo')[1] };
    };

    test.each([
      ['820101034', '52.26', '100'],
      ['820101034', '52.27', '100'],
      ['820101034', '52.28', '964'],
      ['820101034', '156.80', '964'],
      ['420105001', '156.80', '964'],
      ['820101030', '156.80', '100'],
      ['820101030', '52.26', '964'],
    ])('código ANP %s com %s: %s', async (cProdANP, vReten, cStat) => {
      expect((await envia(cProdANP, vReten)).cStat).toBe(cStat);
    });

    test('a mensagem traz o item, e a regra cita a fonte', async () => {
      expect((await envia('820101034', '156.80')).xMotivo).toContain('[nItem:2]');
      expect(REGRAS_PADRAO.autorizacao.some((r) => r.fonte.includes('N41-20'))).toBe(true);
    });

    test.each(['2', '3', '4'])('finNFe %s: a regra só vale para a nota normal', async (finNFe) => {
      expect((await envia('820101034', '156.80', finNFe)).cStat).toBe('100');
    });

    test('a regra é do modelo 55: a NFC-e não passa por ela', () => {
      const regra = REGRAS_PADRAO.autorizacao.find((r) => r.id === 'N41-10');
      const itens = [{ cProdANP: '820101034', retencaoMono: { qBC: '140.00', adRem: '1.12', valor: '156.80' } }];
      const conferir = (mod: '55' | '65') =>
        regra?.conferir({ nfe: { mod, ide: { finNFe: '1' }, itens } } as unknown as Parameters<
          typeof regra.conferir
        >[0])?.cStat;
      expect([conferir('55'), conferir('65')]).toEqual(['964', undefined]);
    });
  });
});
