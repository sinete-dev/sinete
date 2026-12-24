/**
 * Do item montado aos valores finais (NT 2026.012 v1.00): os casos V1 a V17 da issue 259 passam pelo `montarNfe`, e a
 * entrada da conta sai do `det` que iria ao XML. Os esperados foram calculados fora do código.
 */
import { describe, expect, test } from 'bun:test';
import type { TNFe_infNFe_det } from '@sinete/schemas/nfe/PL_010i';
import { montarChaveAcesso } from '@sinete/validators';
import type { ContextoDoValorFinal } from '../../src/build/entrada-valor-final.ts';
import { entradaDoValorFinal } from '../../src/build/entrada-valor-final.ts';
import { totaisFinais, valoresFinais } from '../../src/build/valor-final.ts';
import { dec, sum } from '../../src/decimal.ts';
import type { DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CNPJ_DEST, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const QUANDO = '2027-04-06T10:00:00-03:00';
const SOMA = { somaIs: true, somaIbsCbs: true };
const NOMES = ['vFrete', 'vSeg', 'vOutro', 'vDesc'] as const;
type Impostos = Partial<Item['impostos']>;

const REGULAR = { CST: '000', cClassTrib: '000001' };
const daBase = (vBC: string): Impostos => ({ ibsCbs: { classificacao: { ...REGULAR, vBC } } });
/** Grupo pronto, com os valores de cada caso calculados à mão. */
const pronto = (regular: object | undefined, gTribSN: object): Impostos =>
  ({ ibsCbs: { grupo: { ...REGULAR, ...(regular ? { gIBSCBS: regular } : {}), gTribSN } } }) as unknown as Impostos;
const gIBSCBS = (vBC: string, ibs: string, vIBS: string, pCBS: string, vCBS: string) => ({
  vBC,
  gIBSUF: { pIBSUF: '0.05', vIBSUF: ibs },
  gIBSMun: { pIBSMun: '0.05', vIBSMun: ibs },
  vIBS,
  gCBS: { pCBS, vCBS },
});
const ICMS_18 = { CST: '00', orig: '0', pICMS: '18' } as const;
const SEM_ICMS = { CST: '41', orig: '0' } as const;
const SIMPLES = { CSOSN: '102', orig: '0' } as const;

function produto(
  valores: Partial<Item['produto']>,
  icms: Item['impostos']['icms'],
  impostos: Impostos,
  extra: Partial<Item['produto']> = {},
): Item {
  const b = item({}, icms);
  return {
    ...b,
    produto: { ...b.produto, qCom: '1', ...valores, ...extra },
    impostos: { icms, pis: { CST: '08' }, cofins: { CST: '08' }, ...impostos } as Item['impostos'],
  };
}

async function montar(itens: Item[], emitente: object = {}, extra: Partial<DadosNfe> = {}) {
  const n = nota();
  const r = await montarNfe(
    { ...n, ...extra, emitente: { ...n.emitente, ...emitente } as DadosNfe['emitente'], itens },
    opcoes({ ambiente: 'producao' }, QUANDO),
  );
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

/** Monta, tira a entrada de cada item e faz a conta, conferindo que ela parte do mesmo tributo que o montador somou. */
async function finais(
  itens: Item[],
  emitente: { CRT?: string; tpRegimeIBSCBS?: string } = {},
  extra: Partial<DadosNfe> = {},
  contexto: Partial<ContextoDoValorFinal> = {},
) {
  const montada = await montar(itens, emitente, extra);
  return montada.infNFe.det.map((d) => {
    const det = d as unknown as TNFe_infNFe_det;
    const e = entradaDoValorFinal(det, { ...SOMA, CRT: emitente.CRT ?? '3', ...contexto });
    const vItem = (det as { vItem?: string }).vItem;
    if (vItem !== undefined) {
      const ipi = (det.imposto as { IPI?: { IPITrib?: { vIPI?: string } } }).IPI?.IPITrib?.vIPI ?? '0';
      const somam = [e.vProd, e.vFrete, e.vSeg, e.vOutro, e.tributos, dec(ipi)].map((v) => v ?? dec(0));
      expect(
        sum(somam)
          .minus(e.vDesc ?? '0')
          .toFixed(2),
      ).toBe(vItem);
    }
    return valoresFinais(e);
  });
}
const texto = (r: ReturnType<typeof valoresFinais>): object => ({
  un: r.vUnComFinal.toString(),
  prod: r.vProdFinal.toFixed(2),
  ...Object.fromEntries(NOMES.flatMap((n) => (r[n] ? [[n, [r[n].liquido.toFixed(2), r[n].final.toFixed(2)]]] : []))),
});

const V1 = produto({ qCom: '3', vUnCom: '10' }, ICMS_18, daBase('24.60'));
const V2 = produto({ vUnCom: '100', vDesc: '10', vFrete: '20' }, ICMS_18, daBase('90.20'));
const ESPERADO_V1 = { un: '10.86', prod: '32.58' };
const ESPERADO_V2 = { un: '108.62', prod: '108.62', vDesc: ['8.20', '10.86'], vFrete: ['16.40', '21.72'] };
const CHAVE_DE_ORIGEM = montarChaveAcesso({
  cUF: '35',
  aamm: '2703',
  emitente: CNPJ_DEST,
  mod: '55',
  serie: '1',
  nNF: '99',
  tpEmis: '1',
  cNF: '31415926',
});
const DEVOLUCAO: Partial<DadosNfe> = {
  finNFe: '4',
  destinatario: DEST_CONTRIBUINTE,
  pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
  referenciadas: [{ refNFe: CHAVE_DE_ORIGEM }],
};

describe('valores finais do item montado', () => {
  const casos: readonly [string, Item, object, object?][] = [
    ['V1, regime normal', V1, ESPERADO_V1],
    ['V2, desconto e frete', V2, ESPERADO_V2],
    [
      'V3, todas as parcelas',
      produto({ vUnCom: '200', vDesc: '15', vFrete: '12', vSeg: '3', vOutro: '5' }, ICMS_18, daBase('168.10')),
      {
        un: '217.21',
        prod: '217.21',
        vDesc: ['12.30', '16.29'],
        vFrete: ['9.84', '13.03'],
        vSeg: ['2.46', '3.26'],
        vOutro: ['4.10', '5.43'],
      },
    ],
    [
      'V5a, preço de etiqueta',
      produto({ qCom: '3', vUnCom: '9.20' }, ICMS_18, daBase('22.63')),
      { un: '9.99', prod: '29.97' },
    ],
    [
      'V6, Simples com IBS e CBS no preço',
      produto(
        { vUnCom: '50', vDesc: '5' },
        SIMPLES,
        pronto(undefined, { gIBSSN: { pIBSSN: '1.50', vIBSSN: '0.68' }, gCBSSN: { pCBSSN: '0.123', vCBSSN: '0.06' } }),
      ),
      { un: '50', prod: '50.00', vDesc: ['4.92', '5.00'] },
      { CRT: '1' },
    ],
    [
      'V7, Simples no regime regular',
      produto({ vUnCom: '100', vDesc: '10' }, SIMPLES, daBase('90.00')),
      { un: '110.49', prod: '110.49', vDesc: ['10.00', '11.05'] },
      { CRT: '1', tpRegimeIBSCBS: '1' },
    ],
    [
      'V8, excesso de sublimite',
      produto(
        { vUnCom: '100', vDesc: '10', vFrete: '20' },
        ICMS_18,
        pronto(gIBSCBS('90.20', '0.05', '0.10', '0.00', '0.00'), { gCBSSN: { pCBSSN: '0.80', vCBSSN: '0.88' } }),
      ),
      { un: '100.09', prod: '100.09', vDesc: ['8.12', '10.01'], vFrete: ['16.24', '20.02'] },
      { CRT: '2' },
    ],
    [
      'V9, regime normal com opção pendente: o gTribSN não sai do líquido',
      produto(
        { vUnCom: '100', vDesc: '10' },
        ICMS_18,
        pronto(gIBSCBS('73.80', '0.04', '0.08', '10.40', '7.68'), {
          gIBSSN: { pIBSSN: '1.50', vIBSSN: '1.35' },
          gCBSSN: { pCBSSN: '0.80', vCBSSN: '0.72' },
        }),
      ),
      { un: '108.62', prod: '108.62', vDesc: ['8.20', '10.86'] },
      { CRT: '3', tpRegimeIBSCBS: '2' },
    ],
    [
      'V10, MEI',
      produto({ vUnCom: '50', vDesc: '5' }, SIMPLES, {}),
      { un: '50', prod: '50.00', vDesc: ['5.00', '5.00'] },
      { CRT: '4' },
    ],
    [
      'V11, monofasia fica no produto',
      produto(
        { qCom: '40', vUnCom: '5', vDesc: '10' },
        SEM_ICMS,
        {
          ibsCbs: {
            classificacao: {
              CST: '620',
              cClassTrib: '620001',
              gIBSCBSMono: {
                gIBSMonoAdValorem: {
                  gMonoPadrao: { vBCMono: '100.00', pAliqMonoUF: '0.05', pAliqMonoMun: '0.05' },
                },
                gCBSMonoAdRem: { gMonoPadrao: { qBCMono: '40', adRemCBS: '0.4975' } },
              },
            },
          },
        } as unknown as Impostos,
        {
          NCM: '27101259',
          especifico: { comb: { cProdANP: '320102001', descANP: 'GASOLINA C COMUM', UFCons: 'SP' } },
        } as Partial<Item['produto']>,
      ),
      { un: '5.5', prod: '220.00', vDesc: ['10.00', '10.00'] },
    ],
    [
      'V12, IS por unidade fica no produto',
      produto({ vUnCom: '100', vDesc: '10' }, SEM_ICMS, {
        ...daBase('110.00'),
        is: {
          CSTIS: '000',
          cClassTribIS: '000001',
          vBCIS: '0.00',
          pIS: '0.00',
          adRemIS: '1.00',
          uTrib: 'UN',
          qTrib: '20',
          vIS: '20.00',
        },
      } as Impostos),
      { un: '132.61', prod: '132.61', vDesc: ['10.00', '11.05'] },
    ],
    [
      'V13, IS percentual',
      produto({ vUnCom: '100' }, SEM_ICMS, {
        ...daBase('102.60'),
        is: { CSTIS: '000', cClassTribIS: '000001', vBCIS: '100.00', pIS: '2.60', vIS: '2.60' },
      } as Impostos),
      { un: '113.37', prod: '113.37' },
    ],
    [
      'V14, produto de um centavo com despesas grandes',
      produto({ vUnCom: '0.01', vFrete: '3.85', vSeg: '2.41', vOutro: '3.74' }, SEM_ICMS, daBase('10.01')),
      {
        un: '0.01',
        prod: '0.01',
        vFrete: ['3.85', '4.26'],
        vSeg: ['2.41', '2.66'],
        vOutro: ['3.74', '4.14'],
      },
    ],
    [
      'V17, o IPI fica fora do valor final',
      produto({ vUnCom: '100' }, SEM_ICMS, {
        ...daBase('100.00'),
        ipi: { cEnq: '999', CST: '50', vBC: '100', pIPI: '10' },
      }),
      { un: '110.5', prod: '110.50' },
    ],
  ];
  for (const [nome, it, esperado, emitente] of casos)
    test(nome, async () => expect((await finais([it], emitente)).map(texto)).toEqual([esperado]));

  test('V4: os totais são a soma dos itens', async () => {
    const itens = await finais([V1, V2]);
    expect(itens.map(texto)).toEqual([ESPERADO_V1, ESPERADO_V2]);
    const totais = Object.entries(totaisFinais(itens)).map(([k, v]) => [k, v.toFixed(2)]);
    expect(Object.fromEntries(totais)).toEqual({
      vProdFinalTot: '141.20',
      vDescLiqTot: '8.20',
      vDescFinalTot: '10.86',
      vFreteLiqTot: '16.40',
      vFreteFinalTot: '21.72',
    });
  });

  test('V5b: o preço informado vale, e sem ele sai da divisão', async () => {
    const it = produto({ qCom: '3', vUnCom: '9.1966666667' }, ICMS_18, daBase('22.62'));
    expect((await finais([it], {}, {}, { vUnComFinal: dec('9.99') })).map(texto)).toEqual([
      { un: '9.99', prod: '29.97' },
    ]);
    expect((await finais([it])).map(texto)).toEqual([{ un: '9.9866666667', prod: '29.96' }]);
  });

  test('V15: a devolução de quem é do Simples segue a origem no regime normal', async () => {
    const it = produto({ CFOP: '5202', vUnCom: '1000' }, SIMPLES, daBase('820.00'));
    const extra = { ...DEVOLUCAO, origemIbsCbs: { fatoGerador: '2027-03-10' } };
    expect((await finais([it], { CRT: '1' }, extra)).map(texto)).toEqual([{ un: '1086.1', prod: '1086.10' }]);
  });

  test('V16: a devolução a fornecedor do Simples não soma tributo', async () => {
    const it = produto({ CFOP: '5202', vUnCom: '1000' }, SEM_ICMS, {});
    const extra = { ...DEVOLUCAO, origemIbsCbs: { fatoGerador: '2027-03-10' } };
    expect((await finais([it], {}, extra)).map(texto)).toEqual([{ un: '1000', prod: '1000.00' }]);
  });
});

/** Um `det` só com o que a leitura usa, para os casos que o montador não produz ou recusa. */
const det = (prod: object, imposto: object): TNFe_infNFe_det =>
  ({
    prod: { qCom: '1', vUnCom: '100', vProd: '100.00', ...prod },
    imposto,
  }) as unknown as TNFe_infNFe_det;
const CTX = { ...SOMA, CRT: '3' };
const ler = (d: TNFe_infNFe_det, extra: Partial<ContextoDoValorFinal> = {}) => {
  const e = entradaDoValorFinal(d, { ...CTX, ...extra });
  return {
    tributos: e.tributos.toFixed(2),
    noProduto: e.noProduto.toFixed(2),
    dentro: e.dentroDoPreco.toFixed(2),
    maiorBase: e.maiorBase?.toFixed(2),
    fora: e.descontoForaDaBase,
  };
};

describe('leitura do item', () => {
  const REG = { ...REGULAR, gIBSCBS: gIBSCBS('100.00', '0.05', '0.10', '10.40', '10.40') };
  const IS = { vBCIS: '100.00', pIS: '2.00', adRemIS: '1.00', qTrib: '3', vIS: '5.00' };

  test('o que não soma no vItem não entra no valor final', () => {
    const d = det({}, { IBSCBS: REG, IS });
    expect(ler(d, { somaIbsCbs: false })).toMatchObject({ tributos: '5.00', noProduto: '3.00' });
    expect(ler(d, { somaIbsCbs: false, somaIs: false })).toMatchObject({ tributos: '0.00', noProduto: '0.00' });
  });

  test('IS com percentual e por unidade: só a parte por unidade fica no produto, com o IBS e a CBS sobre ela', () => {
    // 3,00 por unidade e 10,50 × 3 ÷ 100 = 0,32 de IBS e CBS sobre eles.
    expect(ler(det({}, { IBSCBS: REG, IS }))).toMatchObject({ tributos: '15.50', noProduto: '3.32' });
  });

  test('grupo pronto com a base menor que o IS: o que fica no produto não passa do tributo', () => {
    const g = { ...REGULAR, gIBSCBS: gIBSCBS('10.00', '0.01', '0.02', '10.40', '1.04') };
    const is = { vBCIS: '0.00', pIS: '0.00', adRemIS: '1.00', qTrib: '20', vIS: '20.00' };
    expect(ler(det({}, { IBSCBS: g, IS: is }))).toMatchObject({ tributos: '21.06', noProduto: '21.06' });
  });

  test('desconto que não reduziu a base: comparação com e sem o ICMS, e na dúvida não', () => {
    const icms = { ICMS00: { vICMS: '18.00' } };
    const com = (vBC: string, vDesc = '10.00') =>
      ler(
        det({ vDesc }, { ICMS: icms, IBSCBS: { ...REGULAR, gIBSCBS: gIBSCBS(vBC, '0.04', '0.08', '10.40', '8.53') } }),
      ).fora;
    expect(com('82.00')).toBe(true);
    expect(com('100.00')).toBe(true);
    expect(com('72.00')).toBe(false);
    expect(com('50.00')).toBe(false);
    // Desconto igual ao ICMS: 82,00 fecha nas duas contas.
    expect(com('82.00', '18.00')).toBe(false);
  });

  test('importação: a base com o II é comparada sem ele', () => {
    const g = { ...REGULAR, gIBSCBS: gIBSCBS('114.00', '0.06', '0.12', '10.40', '11.86') };
    expect(ler(det({ vDesc: '10.00' }, { II: { vII: '14.00' }, IBSCBS: g }))).toMatchObject({
      fora: true,
      maiorBase: '114.00',
    });
  });

  test('monofasia: a retenção soma e fica no produto, e no faturamento direto nada dela soma', () => {
    const mono = {
      ...REGULAR,
      gIBSCBSMono: {
        gCBSMonoAdValorem: {
          gMonoPadrao: { vBCMono: '100.00', vCBSMono: '10.00' },
          gMonoReten: { vBCMonoReten: '250.00', vCBSMonoReten: '4.00' },
        },
        vTotIBSMonoItem: '0.00',
        vTotCBSMonoItem: '14.00',
      },
    };
    expect(ler(det({}, { IBSCBS: mono }))).toMatchObject({
      tributos: '14.00',
      noProduto: '14.00',
      maiorBase: '250.00',
    });
    const direto = det({ veicProd: { tpOp: '2' } }, { IBSCBS: mono });
    expect(ler(direto)).toMatchObject({ tributos: '0.00', noProduto: '0.00' });
  });

  test('tributos dentro do preço: ICMS, FCP, partilha do destino e ISS, sem a substituição', () => {
    const imposto = {
      ICMS: { ICMS10: { vICMS: '18.00', vFCP: '2.00', vICMSST: '7.00', vFCPST: '1.00' } },
      ICMSUFDest: { vICMSUFDest: '3.00', vFCPUFDest: '0.50', vICMSUFRemet: '0.00' },
    };
    expect(ler(det({}, imposto))).toMatchObject({ dentro: '23.50', tributos: '0.00', maiorBase: undefined });
    expect(ler(det({}, { ISSQN: { vISSQN: '5.00' } })).dentro).toBe('5.00');
    expect(ler(det({}, { ICMS: { ICMS15: { vICMSMono: '6.00', vICMSMonoReten: '9.00' } } })).dentro).toBe('6.00');
  });

  test('PIS e Cofins do item saem do líquido e contam na comparação da base, e a ST deles não', () => {
    // 120,00 com ICMS de 21,60, PIS de 1,62 e Cofins de 7,48: o frete de 20,00 sem tributo é 20 × (1 − 30,70 ÷ 120).
    const imposto = {
      ICMS: { ICMS00: { vICMS: '21.60' } },
      PIS: { PISAliq: { vPIS: '1.62' } },
      COFINS: { COFINSAliq: { vCOFINS: '7.48' } },
      PISST: { vPIS: '3.00' },
      COFINSST: { vCOFINS: '4.00' },
    };
    const e = entradaDoValorFinal(det({ vFrete: '20.00' }, imposto), CTX);
    expect(e.dentroDoPreco.toFixed(2)).toBe('30.70');
    expect(valoresFinais(e).vFrete?.liquido.toFixed(2)).toBe('14.88');
    // Base de 120,00 − 30,70 = 89,30, sem abater o desconto.
    const g = { ...REGULAR, gIBSCBS: gIBSCBS('89.30', '0.04', '0.08', '10.40', '9.29') };
    const d = det({ vFrete: '20.00', vDesc: '10.00' }, { ...imposto, IBSCBS: g });
    expect(ler(d).fora).toBe(true);
  });

  test('ICMS diferido: do FCP só sai o que é devido', async () => {
    const com = (pDif: string) =>
      produto(
        { vUnCom: '100', vFrete: '20' },
        { CST: '51', orig: '0', pICMS: '18', pDif, pFCP: '2', pFCPDif: pDif } as Item['impostos']['icms'],
        {},
      );
    const itens = await finais([com('100')], {}, { destinatario: DEST_CONTRIBUINTE });
    expect(itens.map((i) => i.vFrete?.liquido.toFixed(2))).toEqual(['20.00']);
    // Metade diferida: 10,80 de ICMS e 1,20 de FCP em 120,00.
    const metade = await finais([com('50')], {}, { destinatario: DEST_CONTRIBUINTE });
    expect(metade.map((i) => i.vFrete?.liquido.toFixed(2))).toEqual(['18.00']);
  });

  test('IS só por unidade: o vBCIS não é base, e o desconto recebe a parte dele', () => {
    const is = { vBCIS: '100.00', pIS: '0.0000', adRemIS: '1.00', qTrib: '20', vIS: '20.00' };
    const g = { ...REGULAR, gIBSCBS: gIBSCBS('60.00', '0.03', '0.06', '10.40', '6.24') };
    const e = entradaDoValorFinal(det({ vDesc: '60.00' }, { IS: is, IBSCBS: g }), CTX);
    expect(e.maiorBase?.toFixed(2)).toBe('40.00');
    expect(texto(valoresFinais(e))).toMatchObject({ prod: '132.60', vDesc: ['60.00', '66.30'] });
  });

  test('a parte por unidade não passa do IS do item', () => {
    // 1,00 × 9 daria 9,00, mais que os 5,00 do item.
    const d = det({}, { IBSCBS: REG, IS: { ...IS, qTrib: '9' } });
    expect(ler(d)).toMatchObject({ tributos: '15.50', noProduto: '5.53' });
  });

  test('a base do IBS e da CBS é comparada sem o IS que ela soma, com folga de dois centavos', () => {
    const is = { vBCIS: '100.00', pIS: '5.00', vIS: '5.00' };
    const com = (vBC: string) =>
      ler(
        det(
          { vDesc: '10.00' },
          { IS: is, IBSCBS: { ...REGULAR, gIBSCBS: gIBSCBS(vBC, '0.05', '0.10', '10.40', '10.92') } },
        ),
      );
    expect(com('105.00')).toMatchObject({ fora: true, maiorBase: '100.00' });
    expect(com('104.98').fora).toBe(true);
    expect(com('104.97').fora).toBe(false);
  });

  test('monofasia do IBS por alíquota: a parte do Estado e a do Município contam como tributo devido', () => {
    const com = (vIBSMonoUF: string, vIBSMonoMun: string) =>
      ler(
        det(
          { vDesc: '10.00' },
          {
            IBSCBS: {
              ...REGULAR,
              gIBSCBSMono: {
                gIBSMonoAdValorem: { gMonoPadrao: { vBCMono: '100.00', vIBSMonoUF, vIBSMonoMun } },
                vTotIBSMonoItem: '0.05',
                vTotCBSMonoItem: '0.00',
              },
            },
          },
        ),
      ).fora;
    expect(com('0.05', '0.00')).toBe(true);
    expect(com('0.00', '0.05')).toBe(true);
    // Sem tributo devido, a base não diz nada.
    expect(com('0.00', '0.00')).toBe(false);
  });
});
