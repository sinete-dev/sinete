/**
 * Valor final do produto (NT 2026.012 v1.00, itens 4.1 a 4.4 e 6): o preço que o consumidor paga, com IBS, CBS e IS, no
 * produto, no frete, no seguro, nas outras despesas e no desconto. Aqui fica só a conta e a conferência do que foi
 * informado. O montador passa a usá-las com o pacote de schemas que traz os campos, exigido em 05/04/2027.
 */
import { Decimal, dec, sum } from '../decimal.ts';
import type { Issues } from '../issues.ts';

const PARCELAS = ['vFrete', 'vSeg', 'vOutro', 'vDesc'] as const;
type Parcela = (typeof PARCELAS)[number];

export interface ItemDoValorFinal {
  readonly qCom: Decimal;
  readonly vUnCom: Decimal;
  readonly vProd: Decimal;
  readonly vFrete: Decimal | undefined;
  readonly vSeg: Decimal | undefined;
  readonly vOutro: Decimal | undefined;
  readonly vDesc: Decimal | undefined;
  /** IBS, CBS e IS cobrados por fora do preço: os mesmos que somam no `vItem`. */
  readonly tributos: Decimal;
  /** A parte de `tributos` que não se reparte (`tributoNoProduto`). */
  readonly noProduto: Decimal;
  /** Tributos que já estão no preço (ICMS, FCP, ISS e, no `CRT` 1 e 2, o `gTribSN`), para o líquido. */
  readonly dentroDoPreco: Decimal;
  /** Valor líquido do produto (NT 2026.008), quando informado: dá a proporção do líquido das outras parcelas. */
  readonly vProdLiq: Decimal | undefined;
  /** Preço final de quem emite, o da etiqueta. */
  readonly vUnComFinal: Decimal | undefined;
  /** O tributo foi calculado sem abater o desconto: o final do desconto fica igual ao desconto. */
  readonly descontoForaDaBase: boolean;
  /**
   * A maior base dos tributos por fora (IBS, CBS, monofasia ad valorem e IS), sem o próprio IS. Acima do dobro do valor
   * cobrado (importação com desconto quase total, fornecimento simbólico), ela não tem relação com o item: o tributo fica
   * todo no produto, como no DANFE (`packages/da/src/comercial.ts`), para não multiplicar o desconto nem o frete.
   */
  readonly maiorBase: Decimal | undefined;
}

export type ValoresFinais = {
  readonly vUnComFinal: Decimal;
  readonly vProdFinal: Decimal;
} & { readonly [K in Parcela]?: { readonly liquido: Decimal; readonly final: Decimal } };

const CENTAVO = dec('0.01');
const centavos = (v: Decimal): Decimal => v.round(2, 'HALF_UP');
/** Casas de trabalho das proporções, muito além das duas do resultado. */
const CASAS = 20;

/** O que fica todo no produto (item 4.1): o IS por unidade, com o IBS e a CBS sobre ele, e o IBS e a CBS monofásicos. */
export function tributoNoProduto(t: {
  readonly isPorUnidade: Decimal;
  readonly ibsCbs: Decimal;
  readonly baseIbsCbs: Decimal;
  readonly monofasico: Decimal;
}): Decimal {
  const sobreOIs = t.baseIbsCbs.isZero()
    ? Decimal.ZERO
    : t.ibsCbs.times(t.isPorUnidade).dividedBy(t.baseIbsCbs, 2, 'HALF_UP');
  return t.isPorUnidade.plus(sobreOIs).plus(t.monofasico);
}

/**
 * Valores finais e líquidos do item. O tributo se reparte na proporção de cada parcela, e o produto fica com a sobra do
 * arredondamento. Se a sobra o deixar abaixo do `vProd` (rejeição 1371), os centavos que faltam saem da parcela que o
 * arredondamento mais favoreceu.
 */
export function valoresFinais(item: ItemDoValorFinal): ValoresFinais {
  const { vProd } = item;
  const bruto = sum([vProd, ...(['vFrete', 'vSeg', 'vOutro'] as const).map((k) => item[k] ?? Decimal.ZERO)]);
  const cobrado = bruto.minus(item.vDesc ?? Decimal.ZERO);
  const base = item.descontoForaDaBase ? bruto : cobrado;
  const semRelacao = !item.descontoForaDaBase && item.maiorBase?.gt(cobrado.times(2)) === true;
  const repartido = semRelacao ? Decimal.ZERO : item.tributos.minus(item.noProduto);
  const presentes = PARCELAS.flatMap((nome) => {
    const original = item[nome];
    // A parcela zero não vai ao XML, e o grupo dela também não.
    if (original === undefined || original.isZero()) return [];
    const parado = base.isZero() || (nome === 'vDesc' && item.descontoForaDaBase);
    const exato = parado ? original : original.plus(original.times(repartido).dividedBy(base, CASAS, 'HALF_UP'));
    return [{ nome, original, exato, final: centavos(exato) }];
  });
  const doProduto = (): Decimal =>
    presentes.reduce((v, p) => (p.nome === 'vDesc' ? v.plus(p.final) : v.minus(p.final)), cobrado.plus(item.tributos));
  /** Quanto o arredondamento tirou do produto: para cima nas parcelas que somam, e para baixo no desconto. */
  const tirou = (p: (typeof presentes)[number]): Decimal =>
    p.nome === 'vDesc' ? p.exato.minus(p.final) : p.final.minus(p.exato);
  while (doProduto().lt(vProd)) {
    const maior = presentes.reduce<(typeof presentes)[number] | undefined>(
      (a, p) => (tirou(p).gt(a === undefined ? 0 : tirou(a)) ? p : a),
      undefined,
    );
    if (maior === undefined) break;
    maior.final = maior.nome === 'vDesc' ? maior.final.plus(CENTAVO) : maior.final.minus(CENTAVO);
  }
  const semTributo = (v: Decimal): Decimal => {
    if (item.vProdLiq !== undefined && !vProd.isZero())
      return centavos(v.times(item.vProdLiq).dividedBy(vProd, CASAS, 'HALF_UP'));
    // Sem relação com o valor cobrado, a proporção é a da base real, que não tem os tributos do preço: somados, dão o cheio.
    const cheio = semRelacao && item.maiorBase !== undefined ? item.maiorBase.plus(item.dentroDoPreco) : base;
    if (cheio.isZero()) return v;
    const liquido = centavos(v.minus(v.times(item.dentroDoPreco).dividedBy(cheio, CASAS, 'HALF_UP')));
    return liquido.isNegative() ? Decimal.ZERO : liquido;
  };
  const parcelas = Object.fromEntries(
    presentes.map((p) => [p.nome, { liquido: semTributo(p.original), final: p.final }]),
  ) as { [K in Parcela]?: { liquido: Decimal; final: Decimal } };
  // Nota complementar só de valor tem quantidade zero: não há o que multiplicar.
  if (item.vUnComFinal !== undefined && !item.qCom.isZero())
    return { vUnComFinal: item.vUnComFinal, vProdFinal: centavos(item.qCom.times(item.vUnComFinal)), ...parcelas };
  const vProdFinal = doProduto();
  // Sem tributo no produto, o preço final é o da nota: a divisão traria o arredondamento do vProd (0,150 kg a 39,96).
  const foraDoPreco = centavos(item.qCom.times(item.vUnCom)).minus(vProdFinal).abs().gt(CENTAVO);
  if (vProdFinal.eq(vProd) && !foraDoPreco && !item.qCom.isZero())
    return { vUnComFinal: item.vUnCom, vProdFinal, ...parcelas };
  // Com quantidade zero, o unitário é o informado ou o da nota: a 1370 só confere a nota normal.
  const vUnComFinal = item.qCom.isZero()
    ? (item.vUnComFinal ?? item.vUnCom)
    : vProdFinal.dividedBy(item.qCom, 10, 'HALF_UP');
  return { vUnComFinal, vProdFinal, ...parcelas };
}

/** Totais W01b a W01j: a soma de todos os itens, inclusive os que não compõem o total da nota. */
export function totaisFinais(itens: readonly ValoresFinais[]): Record<string, Decimal> {
  const totais: Record<string, Decimal> = { vProdFinalTot: sum(itens.map((i) => i.vProdFinal)) };
  for (const nome of ['vDesc', 'vFrete', 'vSeg', 'vOutro'] as const) {
    const valores = itens.flatMap((i) => i[nome] ?? []);
    if (valores.length === 0) continue;
    totais[`${nome}LiqTot`] = sum(valores.map((v) => v.liquido));
    totais[`${nome}FinalTot`] = sum(valores.map((v) => v.final));
  }
  return totais;
}

/** Já lidos e conferidos como decimais pelo montador. */
type Informados = { readonly qCom: Decimal; readonly vProd: Decimal } & {
  readonly [K in Parcela | `${Parcela}Liq` | `${Parcela}Final` | 'vUnComFinal' | 'vProdFinal']?: Decimal;
};

/** Regras de cada parcela (I15b-10 a I17h-10): sem o original, líquido maior que ele e final menor que ele. */
const REGRAS: Record<Parcela, readonly [nome: string, regras: readonly [string, string, string]]> = {
  vFrete: ['frete', ['I15b-10, rejeição 1376', 'I15b-20, rejeição 1377', 'I15c-10, rejeição 1378']],
  vSeg: ['seguro', ['I16b-10, rejeição 1379', 'I16b-20, rejeição 1380', 'I16c-10, rejeição 1381']],
  vDesc: ['desconto', ['I17.2-10, rejeição 1382', 'I17.2-20, rejeição 1383', 'I17.3-10, rejeição 1384']],
  vOutro: ['outras despesas', ['I17g-10, rejeição 1385', 'I17g-20, rejeição 1386', 'I17h-10, rejeição 1387']],
};

/** Valores finais e líquidos informados que a SEFAZ recusaria (1370, 1371 e 1376 a 1387). */
export function conferirValoresFinais(
  p: Informados,
  contexto: { readonly finNFe: string; readonly caminho: string },
  issues: Issues,
): void {
  const recusar = (campo: string, code: string, mensagem: string): void =>
    issues.add(`${contexto.caminho}.${campo}`, code, mensagem);
  if (p.vProdFinal !== undefined) {
    const final = p.vProdFinal;
    if (contexto.finNFe === '1' && p.vUnComFinal !== undefined) {
      const calculado = centavos(p.qCom.times(p.vUnComFinal));
      if (final.minus(calculado).abs().gt(CENTAVO))
        recusar(
          'vProdFinal',
          'valor_divergente',
          `vProdFinal ${final} difere de qCom × vUnComFinal, ${calculado} (I11f-10, rejeição 1370)`,
        );
    }
    if (final.lt(p.vProd))
      recusar('vProdFinal', 'combinacao_invalida', 'vProdFinal é menor que vProd (I11f-20, rejeição 1371)');
  } else if (p.vUnComFinal !== undefined && !p.qCom.isZero()) {
    // Só com o preço, o vProdFinal sai da multiplicação, como em `valoresFinais`.
    const calculado = centavos(p.qCom.times(p.vUnComFinal));
    if (calculado.lt(p.vProd))
      recusar(
        'vUnComFinal',
        'combinacao_invalida',
        `qCom × vUnComFinal, ${calculado}, é menor que vProd, ${p.vProd} (I11f-20, rejeição 1371)`,
      );
  }
  for (const nome of PARCELAS) {
    const [descricao, [semOriginal, liquidoMaior, finalMenor]] = REGRAS[nome];
    const [original, liquido, final] = [p[nome], p[`${nome}Liq`], p[`${nome}Final`]];
    if (original === undefined || original.isZero()) {
      if ([liquido, final].some((v) => v !== undefined && !v.isZero()))
        recusar(nome, 'campo_obrigatorio', `o valor líquido ou final (${descricao}) exige ${nome} (${semOriginal})`);
      continue;
    }
    if (liquido?.gt(original))
      recusar(`${nome}Liq`, 'combinacao_invalida', `${nome}Liq é maior que ${nome} (${liquidoMaior})`);
    if (final?.lt(original))
      recusar(`${nome}Final`, 'combinacao_invalida', `${nome}Final é menor que ${nome} (${finalMenor})`);
  }
}
