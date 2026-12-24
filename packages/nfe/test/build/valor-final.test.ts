/** Valor final do produto (NT 2026.012 v1.00): casos V e C da issue 259, com as contas refeitas por fora do código. */
import { describe, expect, test } from 'bun:test';
import type { ItemDoValorFinal, ValoresFinais } from '../../src/build/valor-final.ts';
import { conferirValoresFinais, totaisFinais, tributoNoProduto, valoresFinais } from '../../src/build/valor-final.ts';
import type { DecimalInput } from '../../src/decimal.ts';
import { dec } from '../../src/decimal.ts';
import { Issues } from '../../src/issues.ts';

const NOMES = ['vFrete', 'vSeg', 'vOutro', 'vDesc'] as const;
type Entrada = {
  q?: string;
  un: string;
  vProd?: string;
  somam?: string;
  noProduto?: string;
  dentro?: string;
  vProdLiq?: string;
} & {
  [K in (typeof NOMES)[number]]?: string;
} & { vUnComFinal?: string; maiorBase?: string; descontoForaDaBase?: boolean };

function calcular({ q = '1', un, somam = '0', noProduto = '0', dentro = '0', ...e }: Entrada): ValoresFinais {
  const opt = (v: DecimalInput | undefined) => (v === undefined ? undefined : dec(v));
  const item: ItemDoValorFinal = {
    qCom: dec(q),
    vUnCom: dec(un),
    vProd: dec(e.vProd ?? dec(q).times(un).round(2, 'HALF_UP')),
    vFrete: opt(e.vFrete),
    vSeg: opt(e.vSeg),
    vOutro: opt(e.vOutro),
    vDesc: opt(e.vDesc),
    tributos: dec(somam),
    noProduto: dec(noProduto),
    dentroDoPreco: dec(dentro),
    vProdLiq: opt(e.vProdLiq),
    vUnComFinal: opt(e.vUnComFinal),
    maiorBase: opt(e.maiorBase),
    descontoForaDaBase: e.descontoForaDaBase === true,
  };
  const r = valoresFinais(item);
  const mais = [r.vProdFinal, r.vFrete?.final, r.vSeg?.final, r.vOutro?.final].map((v) => v ?? dec(0));
  // A soma dos finais é o valor cobrado do item, salvo com o preço de quem emite.
  if (e.vUnComFinal === undefined) {
    const cobrado = [item.vProd, item.vFrete, item.vSeg, item.vOutro, item.tributos].map((v) => v ?? dec(0));
    const total = (vs: readonly DecimalInput[], menos: DecimalInput) =>
      vs.reduce((a, b) => dec(a).plus(b), dec(0).minus(menos));
    expect(String(total(mais, r.vDesc?.final ?? '0'))).toBe(String(total(cobrado, item.vDesc ?? '0')));
  }
  return r;
}
type Texto = { un: string; prod: string } & { [K in (typeof NOMES)[number]]?: string[] };
const texto = (r: ValoresFinais): Texto => ({
  un: r.vUnComFinal.toString(),
  prod: r.vProdFinal.toFixed(2),
  ...Object.fromEntries(NOMES.flatMap((n) => (r[n] ? [[n, [r[n].liquido.toFixed(2), r[n].final.toFixed(2)]]] : []))),
});

const V1 = { q: '3', un: '10', somam: '2.58', dentro: '5.40' };
const V2 = { un: '100', vDesc: '10', vFrete: '20', somam: '9.48', dentro: '19.80' };

describe('valores finais e líquidos do item', () => {
  const casos: readonly [string, Entrada, object][] = [
    ['V1, regime normal', V1, { un: '10.86', prod: '32.58' }],
    [
      'V2, desconto e frete',
      V2,
      { un: '108.62', prod: '108.62', vDesc: ['8.20', '10.86'], vFrete: ['16.40', '21.72'] },
    ],
    [
      'V3, todas as parcelas',
      { un: '200', vDesc: '15', vFrete: '12', vSeg: '3', vOutro: '5', somam: '17.64', dentro: '36.90' },
      {
        un: '217.21',
        prod: '217.21',
        vDesc: ['12.30', '16.29'],
        vFrete: ['9.84', '13.03'],
        vSeg: ['2.46', '3.26'],
        vOutro: ['4.10', '5.43'],
      },
    ],
    ['V5a, preço de etiqueta', { q: '3', un: '9.20', somam: '2.37', dentro: '4.97' }, { un: '9.99', prod: '29.97' }],
    [
      'V5b, preço informado',
      { q: '3', un: '9.1966666667', somam: '2.37', dentro: '4.97', vUnComFinal: '9.99' },
      { un: '9.99', prod: '29.97' },
    ],
    [
      'V5b sem o preço',
      { q: '3', un: '9.1966666667', somam: '2.37', dentro: '4.97' },
      { un: '9.9866666667', prod: '29.96' },
    ],
    [
      'V6, Simples com IBS e CBS no preço',
      { un: '50', vDesc: '5', dentro: '0.74' },
      { un: '50', prod: '50.00', vDesc: ['4.92', '5.00'] },
    ],
    [
      'V7, Simples no regime regular',
      { un: '100', vDesc: '10', somam: '9.44' },
      { un: '110.49', prod: '110.49', vDesc: ['10.00', '11.05'] },
    ],
    [
      'V8, excesso de sublimite',
      { un: '100', vDesc: '10', vFrete: '20', somam: '0.10', dentro: '20.68' },
      { un: '100.09', prod: '100.09', vDesc: ['8.12', '10.01'], vFrete: ['16.24', '20.02'] },
    ],
    ['V10, MEI', { un: '50', vDesc: '5' }, { un: '50', prod: '50.00', vDesc: ['5.00', '5.00'] }],
    [
      'V11, monofasia fica no produto',
      { q: '40', un: '5', vDesc: '10', somam: '20', noProduto: '20' },
      { un: '5.5', prod: '220.00', vDesc: ['10.00', '10.00'] },
    ],
    [
      'V12, IS por unidade fica no produto',
      { un: '100', vDesc: '10', somam: '31.56', noProduto: '22.10' },
      { un: '132.61', prod: '132.61', vDesc: ['10.00', '11.05'] },
    ],
    ['V13, IS percentual', { un: '100', somam: '13.37' }, { un: '113.37', prod: '113.37' }],
    ['V15, devolução com a base da origem', { un: '1000', somam: '86.10' }, { un: '1086.1', prod: '1086.10' }],
  ];
  for (const [nome, entrada, esperado] of casos)
    test(nome, () => expect(texto(calcular(entrada))).toEqual(esperado as never));

  test('V14: o centavo que falta ao produto sai da parcela mais arredondada para cima', () => {
    const r = texto(calcular({ un: '0.01', vFrete: '3.85', vSeg: '2.41', vOutro: '3.74', somam: '1.06' }));
    expect(r).toMatchObject({ un: '0.01', prod: '0.01' });
    expect([r.vFrete?.[1], r.vSeg?.[1], r.vOutro?.[1]]).toEqual(['4.26', '2.66', '4.14']);
  });

  test('o líquido do item (NT 2026.008) dá a proporção das outras parcelas', () => {
    const r = texto(calcular({ ...V2, vProdLiq: '80' }));
    expect(r.vDesc).toEqual(['8.00', '10.86']);
    expect(r.vFrete).toEqual(['16.00', '21.72']);
  });

  test('desconto que não reduziu a base fica como informado', () => {
    const r = texto(calcular({ un: '100', vDesc: '10', somam: '10.50', descontoForaDaBase: true }));
    expect(r).toEqual({ un: '110.5', prod: '110.50', vDesc: ['10.00', '10.00'] });
  });

  test('desconto fora da base: o líquido usa a mesma base dos tributos do preço, e nunca é negativo', () => {
    const e = { un: '100', vDesc: '10', vFrete: '20', somam: '12', dentro: '21.60', descontoForaDaBase: true };
    expect(texto(calcular(e))).toMatchObject({ vFrete: ['16.40', '22.00'], vDesc: ['8.20', '10.00'] });
    const grande = { un: '100', vDesc: '90', dentro: '18' };
    expect(texto(calcular({ ...grande, descontoForaDaBase: true })).vDesc).toEqual(['73.80', '90.00']);
    expect(texto(calcular(grande)).vDesc).toEqual(['0.00', '90.00']);
  });

  test('base sem relação com o valor do item: o tributo fica todo no produto, como no DANFE', () => {
    // Importação com desconto quase total: base de 154,00 (com o II de 144,00) para 10,00 cobrados.
    const importado = { un: '1000', vDesc: '990', somam: '16.02', maiorBase: '154' };
    expect(texto(calcular(importado))).toEqual({ un: '1016.02', prod: '1016.02', vDesc: ['990.00', '990.00'] });
    // Produto simbólico com a base no valor de mercado: o frete fica como informado.
    const simbolico = { un: '1', vFrete: '10', somam: '11.44', maiorBase: '110' };
    expect(texto(calcular(simbolico))).toEqual({ un: '12.44', prod: '12.44', vFrete: ['10.00', '10.00'] });
    // Até o dobro do valor cobrado, a repartição é a de sempre. O desconto fora da base não entra nesta regra.
    const dobro = { un: '100', vDesc: '10', somam: '9.44' };
    expect(texto(calcular({ ...dobro, maiorBase: '180' })).vDesc).toEqual(['10.00', '11.05']);
    expect(texto(calcular({ ...dobro, maiorBase: '180.01' })).vDesc).toEqual(['10.00', '10.00']);
    const fora = { un: '100', vDesc: '60', vFrete: '20', somam: '12', maiorBase: '130', descontoForaDaBase: true };
    expect(texto(calcular(fora))).toMatchObject({ vFrete: ['20.00', '22.00'], vDesc: ['60.00', '60.00'] });
  });

  test('base sem relação com o valor do item: o líquido usa a proporção da base real, e não zera', () => {
    // ICMS de 18% sobre 110,00: 19,80, e base do IBS e da CBS de 90,20. O frete de 10,00 tem 1,80 de ICMS.
    const simbolico = { un: '1', vFrete: '10', somam: '9.42', dentro: '19.80', maiorBase: '90.20' };
    expect(texto(calcular(simbolico)).vFrete).toEqual(['8.20', '10.00']);
    const importado = { un: '1000', vDesc: '990', somam: '13.13', dentro: '27.72', maiorBase: '126.28' };
    expect(texto(calcular(importado)).vDesc).toEqual(['811.80', '990.00']);
    // Sem tributo no preço, o líquido é o próprio valor.
    expect(texto(calcular({ ...simbolico, dentro: '0' })).vFrete).toEqual(['10.00', '10.00']);
  });

  test('sem tributo no produto, o preço final é o da nota, e não o total dividido pelo peso', () => {
    expect(texto(calcular({ q: '0.150', un: '39.96' }))).toEqual({ un: '39.96', prod: '5.99' });
    expect(texto(calcular({ q: '0.150', un: '39.99' }))).toEqual({ un: '39.99', prod: '6.00' });
    // Um vProd que não fecha com o preço passaria da tolerância da 1370: vale a divisão.
    expect(texto(calcular({ q: '3', un: '10', vProd: '30.05' }))).toEqual({ un: '10.0166666667', prod: '30.05' });
    // Com tributo no produto, também vale a divisão.
    expect(texto(calcular({ q: '0.150', un: '39.96', somam: '0.60' }))).toEqual({ un: '43.9333333333', prod: '6.59' });
  });

  test('quantidade zero com o preço informado: o valor vem do produto, e não da multiplicação', () => {
    const r = calcular({ q: '0', un: '100', vProd: '100', somam: '10', vUnComFinal: '110' });
    expect(texto(r)).toEqual({ un: '110', prod: '110.00' });
  });

  test('parcela zero, que não vai ao XML, não ganha líquido nem final', () => {
    expect(texto(calcular({ un: '10', vFrete: '0' }))).toEqual({ un: '10', prod: '10.00' });
  });

  test('desconto integral e quantidade zero não dividem por zero', () => {
    expect(texto(calcular({ un: '10', vDesc: '10' }))).toEqual({ un: '10', prod: '10.00', vDesc: ['10.00', '10.00'] });
    expect(texto(calcular({ q: '0', un: '10' }))).toEqual({ un: '10', prod: '0.00' });
  });

  test('em qualquer rateio, nenhum final fica abaixo do original nem o líquido acima dele', () => {
    // Gerador fixo (LCG), para a falha se repetir.
    let s = 20260412;
    const ate = (n: number): number => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s % n;
    };
    const valor = (n: number) => (ate(n) / 100).toFixed(2);
    for (let i = 0; i < 3000; i++) {
      const grande = 10 ** (1 + ate(4));
      const [vFrete, vSeg, vOutro] = [valor(grande), valor(grande), valor(grande)];
      const un = valor(grande);
      const bruto = dec(un).plus(vFrete).plus(vSeg).plus(vOutro);
      const vDesc = bruto.times(dec(String(ate(90) / 100))).toFixed(2, 'DOWN');
      const comp = bruto.minus(vDesc);
      const e = {
        un,
        vFrete,
        vSeg,
        vOutro,
        vDesc,
        somam: comp.percent(String(ate(30))).toFixed(2),
        dentro: comp.percent(String(ate(30))).toFixed(2),
      };
      const r = calcular(e);
      const contexto = JSON.stringify(e);
      expect(r.vProdFinal.lt(un), contexto).toBe(false);
      for (const n of NOMES) {
        if (dec(e[n]).isZero()) {
          expect(r[n], contexto).toBeUndefined();
          continue;
        }
        expect(r[n]?.final.lt(e[n]), contexto).toBe(false);
        expect(r[n]?.liquido.gt(e[n]), contexto).toBe(false);
        expect(r[n]?.liquido.isNegative(), contexto).toBe(false);
      }
    }
  });
});

test('tributo que não se reparte: IS por unidade, com o IBS e a CBS sobre ele, e a monofasia', () => {
  const v12 = { isPorUnidade: dec('20'), ibsCbs: dec('11.56'), baseIbsCbs: dec('110'), monofasico: dec('0') };
  expect(tributoNoProduto(v12).toFixed(2)).toBe('22.10');
  const zero = { isPorUnidade: dec('0'), ibsCbs: dec('0'), baseIbsCbs: dec('0'), monofasico: dec('20') };
  expect(tributoNoProduto(zero).toFixed(2)).toBe('20.00');
});

test('V4: os totais somam os itens, e só saem para a parcela que algum item tem', () => {
  const t = totaisFinais([calcular(V1), calcular(V2)]);
  expect(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.toFixed(2)]))).toEqual({
    vProdFinalTot: '141.20',
    vDescLiqTot: '8.20',
    vDescFinalTot: '10.86',
    vFreteLiqTot: '16.40',
    vFreteFinalTot: '21.72',
  });
});

describe('conferência dos valores informados', () => {
  const base = { qCom: '1', vProd: '100', vFrete: '20', vDesc: '10' };
  const recusas = (extra: Record<string, string>, finNFe = '1') => {
    const issues = new Issues();
    const { qCom, vProd, ...outros } = { ...base, ...extra };
    const informados = Object.fromEntries(Object.entries(outros).map(([k, v]) => [k, dec(v)]));
    conferirValoresFinais(
      { qCom: dec(qCom), vProd: dec(vProd), ...informados },
      { finNFe, caminho: 'itens[0].produto' },
      issues,
    );
    return issues.list.map(
      (o) => `${o.caminho.replace('itens[0].produto.', '')} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1]}`,
    );
  };

  test('C1 a C3: preço final vezes a quantidade, com um centavo de tolerância e só na finalidade 1', () => {
    expect(recusas({ vUnComFinal: '108.62', vProdFinal: '108.63' })).toEqual([]);
    expect(recusas({ vUnComFinal: '108.62', vProdFinal: '108.64' })).toEqual(['vProdFinal 1370']);
    expect(recusas({ vUnComFinal: '108.62', vProdFinal: '108.64' }, '4')).toEqual([]);
  });

  test('C4: valor final menor que o do produto', () => {
    expect(recusas({ vUnComFinal: '99.99', vProdFinal: '99.99' })).toEqual(['vProdFinal 1371']);
    expect(recusas({ vUnComFinal: '100', vProdFinal: '100' })).toEqual([]);
  });

  test('C4 só com o preço final: o valor sai da multiplicação e passa pela mesma regra', () => {
    expect(recusas({ vUnComFinal: '99.99' })).toEqual(['vUnComFinal 1371']);
    expect(recusas({ vUnComFinal: '99.99' }, '4')).toEqual(['vUnComFinal 1371']);
    expect(recusas({ vUnComFinal: '100' })).toEqual([]);
    // 3 × 33,333 = 99,999, que arredonda para o vProd.
    expect(recusas({ qCom: '3', vUnComFinal: '33.333' })).toEqual([]);
    // Com quantidade zero o valor não sai da multiplicação.
    expect(recusas({ qCom: '0', vUnComFinal: '99.99' })).toEqual([]);
  });

  test('C5: líquido ou final sem a parcela', () => {
    expect(recusas({ vSegLiq: '1' })).toEqual(['vSeg 1379']);
    expect(recusas({ vSegFinal: '1' })).toEqual(['vSeg 1379']);
    expect(recusas({ vOutroLiq: '1', vOutroFinal: '1' })).toEqual(['vOutro 1385']);
    // A parcela zero não vai ao XML, então conta como ausente. Tudo zerado não é recusa.
    expect(recusas({ vFrete: '0', vFreteFinal: '5' })).toEqual(['vFrete 1376']);
    expect(recusas({ vFrete: '0', vFreteLiq: '0', vFreteFinal: '0' })).toEqual([]);
  });

  test('C6 e C7: líquido maior que a parcela, e final menor que ela', () => {
    expect(recusas({ vFreteLiq: '20.01', vDescLiq: '10.01' })).toEqual(['vFreteLiq 1377', 'vDescLiq 1383']);
    expect(recusas({ vFreteFinal: '19.99', vDescFinal: '9.99' })).toEqual(['vFreteFinal 1378', 'vDescFinal 1384']);
    expect(recusas({ vSeg: '3', vSegLiq: '4', vSegFinal: '2' })).toEqual(['vSegLiq 1380', 'vSegFinal 1381']);
    expect(recusas({ vOutro: '3', vOutroLiq: '4', vOutroFinal: '2' })).toEqual(['vOutroLiq 1386', 'vOutroFinal 1387']);
    expect(recusas({ vFreteLiq: '20', vFreteFinal: '20' })).toEqual([]);
  });
});
