/** Campos do PL_010i (NT 2025.002 v1.60 e NT 2026.005, 2026.006 e 2026.008): montagem, totais e recusa no PL anterior. */
import { describe, expect, test } from 'bun:test';
import type { TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import type { DadosNfe, Item, MontarNfeOpcoes } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { item, nota, opcoes } from '../helpers/nota.ts';

const EM = '2026-12-22T10:00:00-03:00';
const CHAVES = ['3526121122233300018155001000000001100000001', '3526121122233300018155001000000002100000002'];

function chave(i: 0 | 1): string {
  const base = CHAVES[i] as string;
  let peso = 2;
  let soma = 0;
  for (let k = 42; k >= 0; k--) {
    soma += (base.charCodeAt(k) - 48) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return base + String(resto < 2 ? 0 : 11 - resto);
}

async function montar(e: DadosNfe, o: MontarNfeOpcoes = opcoes({ ambiente: 'producao' }, EM)) {
  const r = await montarNfe(e, o);
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  return r.valor;
}

async function problemas(e: DadosNfe, em: string = EM): Promise<[string, string][]> {
  const r = await montarNfe(e, opcoes({}, em));
  return r.ok ? [] : r.ocorrencias.map((x) => [x.caminho, x.code]);
}

const base = item();
const liquido = (vUnComLiq: string, extra: Partial<Item['produto']> = {}): Item => ({
  ...base,
  produto: { ...base.produto, vUnComLiq, ...extra },
});

describe('PL_010i', () => {
  test('a produção usa o PL_010i desde 14/12/2026', async () => {
    const antes = await montar(nota(), opcoes({ ambiente: 'producao' }, '2026-12-13T23:59:00-03:00'));
    expect(antes.pl.pl).toStartWith('PL_010f');
    expect((await montar(nota())).pl.pl).toBe('PL_010i_v1.03');
  });

  test('valor líquido: vProdLiq calculado no item e somado em vProdLiqTot (I11c-20, W01a-10 e W01a-20)', async () => {
    const n = await montar(nota({ itens: [liquido('1.1'), base, liquido('0.333')] }));
    expect(n.xml).toContain('<vUnComLiq>1.1');
    expect(n.infNFe.det.map((d) => d.prod.vProdLiq)).toEqual(['11.00', undefined, '3.33']);
    expect(n.infNFe.total.vProdLiqTot).toBe('14.33');
    expect((await montar(nota())).infNFe.total.vProdLiqTot).toBeUndefined();

    expect(await problemas(nota({ itens: [liquido('1.1', { vProdLiq: '12.00' })] }))).toEqual([
      ['itens[0].produto.vProdLiq', 'valor_divergente'],
    ]);
    const so = { ...base, produto: { ...base.produto, vProdLiq: '1.00' } };
    expect(await problemas(nota({ itens: [so] }))).toEqual([['itens[0].produto.vUnComLiq', 'campo_obrigatorio']]);
  });

  test('grupos e campos novos saem no XML e passam no XSD', async () => {
    const e = nota();
    const n = await montar({
      ...e,
      finNFe: '6',
      tpNFDebito: '07',
      emitente: {
        ...e.emitente,
        tpRegimeIBSCBS: '4',
        gIdentificacaoAdicional: { CPFAdicional: '11144477735' },
        gContranotaPR: { cIndOpCN: '2' },
      },
      destinatario: { ...(e.destinatario as NonNullable<DadosNfe['destinatario']>), cCIBObra: '123456789012' },
      itens: [
        {
          ...base,
          produto: {
            ...base.produto,
            nDPI: '202612345678901',
            cAtivSN: '01',
            indBemMovelUsado: '2',
            especifico: { identProd: { tpIdentProd: '05', cIdentProd: ['SERIE-1', 'SERIE-2'] } },
          },
          DFeReferenciado: [{ chaveAcesso: chave(0), nItem: 1, indRefPerda: '1' }, { chaveAcesso: chave(1) }],
          gPagAntecipado: [chave(0)],
        },
      ],
      gPgtoVinc: {
        gPgto: [
          { nPag: '1', idTransacao: 'E123', tpMeioPgto: '17', CNPJReceb: '11222333000181', CNPJBasePSP: '11222333' },
        ],
      },
    });
    for (const trecho of [
      '<tpRegimeIBSCBS>4</tpRegimeIBSCBS>',
      '<gIdentificacaoAdicional><CPFAdicional>11144477735</CPFAdicional></gIdentificacaoAdicional>',
      '<gContranotaPR><cIndOpCN>2</cIndOpCN></gContranotaPR>',
      '<cCIBObra>123456789012</cCIBObra>',
      '<nDPI>202612345678901</nDPI>',
      '<cIdentProd>SERIE-2</cIdentProd>',
      `<gPagAntecipado><gRefNFe><refNFe>${chave(0)}</refNFe></gRefNFe></gPagAntecipado>`,
      '<indRefPerda>1</indRefPerda>',
      'idTransacao="E123"',
    ])
      expect(n.xml).toContain(trecho);
    expect(n.infNFe.det[0]?.DFeReferenciado).toHaveLength(2);
  });

  test('ICMS previsto no pagamento antecipado fica fora dos totais', async () => {
    const icms = { grupo: 'previstoPagtoAntecip', vICMSPrevisto: '2.7' } as const;
    const n = await montar(nota({ finNFe: '6', tpNFDebito: '06', itens: [item({}, icms)] }));
    expect(n.xml).toContain('<ICMSPrevistoPagtoAntecip><vICMSPrevisto>2.70</vICMSPrevisto></ICMSPrevistoPagtoAntecip>');
    expect(n.infNFe.total.ICMSTot.vICMS).toBe('0.00');
  });

  test('vUnComLiq malformado dá uma ocorrência só, sem dizer que faltou', async () => {
    const e = nota({ itens: [liquido('1,10', { vProdLiq: '11.00' })] });
    expect(await problemas(e)).toEqual([['itens[0].produto.vUnComLiq', 'decimal_invalido']]);
  });

  test('o grupo IBSCBS é conferido pelo PL da data: competApur só é exigido no PL_010i', async () => {
    const grupo = {
      CST: '800',
      cClassTrib: '800001',
      gTransfCred: { vIBS: '1.00', vCBS: '1.00' },
    } as unknown as TTribNFe;
    const e = nota({ itens: [{ ...base, impostos: { ...base.impostos, ibsCbs: { grupo } } }] });
    const doGrupo = (r: string[][]): string[][] => r.filter(([c]) => c?.startsWith('itens[0].impostos.ibsCbs'));
    expect(doGrupo(await problemas(e, '2026-09-26T10:00:00-03:00'))).toEqual([]);
    expect(doGrupo(await problemas(e))).toHaveLength(1);
  });

  test('no PL_010f, um DFeReferenciado sai igual, e o que é novo vira ocorrência em vez de sumir', async () => {
    const set = '2026-09-26T10:00:00-03:00';
    const ref = { chaveAcesso: chave(0), nItem: 1 };
    const um = await montar(nota({ itens: [{ ...base, DFeReferenciado: ref }] }), opcoes({}, set));
    expect(um.xml).toContain(
      `<DFeReferenciado><chaveAcesso>${chave(0)}</chaveAcesso><nItem>1</nItem></DFeReferenciado>`,
    );
    const dois = await problemas(
      nota({ itens: [{ ...base, DFeReferenciado: [ref, { chaveAcesso: chave(1) }] }] }),
      set,
    );
    expect(dois).toHaveLength(1);
    expect(await problemas(nota({ itens: [liquido('1.1')] }), set)).toEqual([
      ['infNFe.det[0].prod.vUnComLiq', 'campo_fora_do_pl'],
      ['infNFe.det[0].prod.vProdLiq', 'campo_fora_do_pl'],
      ['infNFe.total.vProdLiqTot', 'campo_fora_do_pl'],
    ]);
  });

  test('chave inválida é apontada no índice certo', async () => {
    const itens = [
      { ...base, DFeReferenciado: [{ chaveAcesso: chave(0) }, { chaveAcesso: '1' }], gPagAntecipado: ['2'] },
    ];
    expect((await problemas(nota({ itens }))).map(([c]) => c)).toEqual([
      'itens[0].DFeReferenciado[1].chaveAcesso',
      'itens[0].gPagAntecipado[0]',
    ]);
  });
});
