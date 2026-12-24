/**
 * Do item montado para a conta do valor final (`valor-final.ts`, NT 2026.012 v1.00). Lê o `det` já com o ICMS, o IBS, a CBS
 * e o IS definitivos. O montador passa a chamar isto depois do `vItem`, com o pacote de schemas que traz os campos.
 */
import type { TNFe_infNFe_det, TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import { Decimal, dec, sum } from '../decimal.ts';
import { ibsCbsDoItem, ibsCbsNoTotal, somaCampo } from './ibscbs.ts';
import type { ItemDoValorFinal } from './valor-final.ts';
import { tributoNoProduto } from './valor-final.ts';

/** O que a nota decide e o item não diz. */
export interface ContextoDoValorFinal {
  /** O IS soma no `vItem`: a decisão do montador para a data do fato gerador ou da nota de origem. */
  readonly somaIs: boolean;
  /** IBS e CBS somam no `vItem`: a mesma decisão, com o regime da virada. */
  readonly somaIbsCbs: boolean;
  /** `CRT` do emitente. No 1 e no 2, o `gTribSN` já está no preço. No 3 ele é informativo (item 4.3). */
  readonly CRT: string;
  /** Preço final informado por quem emite, o da etiqueta. */
  readonly vUnComFinal?: Decimal;
}

type Grupo = Readonly<Record<string, unknown>> | undefined;

const decimal = (g: Grupo, campo: string): Decimal => {
  const v = g?.[campo];
  return typeof v === 'string' ? Decimal.of(v) : Decimal.ZERO;
};
const opcional = (g: Grupo, campo: string): Decimal | undefined =>
  typeof g?.[campo] === 'string' ? decimal(g, campo) : undefined;

/** Folga da comparação entre a base do XML e a conta, por causa do arredondamento de cada tributo descontado. */
const FOLGA = dec('0.02');

/** Bases ad valorem da monofasia: a do devido na operação, com o valor do tributo, e a do sujeito à retenção. */
function basesDaMonofasia(mono: Grupo): { devido: { base: Decimal; valor: Decimal }[]; reten: Decimal[] } {
  const devido: { base: Decimal; valor: Decimal }[] = [];
  const reten: Decimal[] = [];
  for (const t of ['IBS', 'CBS']) {
    const grupo = mono?.[`g${t}MonoAdValorem`] as Grupo;
    const padrao = grupo?.gMonoPadrao as Grupo;
    if (padrao !== undefined)
      devido.push({
        base: decimal(padrao, 'vBCMono'),
        valor: sum([`v${t}Mono`, `v${t}MonoUF`, `v${t}MonoMun`].map((k) => decimal(padrao, k))),
      });
    const retido = grupo?.gMonoReten as Grupo;
    if (retido !== undefined) reten.push(decimal(retido, 'vBCMonoReten'));
  }
  return { devido, reten };
}

/** Toda soma possível com parte das parcelas, inclusive nenhuma. */
function somasDe(parcelas: readonly Decimal[]): Decimal[] {
  const somas = [Decimal.ZERO];
  for (const p of parcelas) if (!p.isZero()) somas.push(...somas.map((s) => s.plus(p)));
  return somas;
}

/** FCP próprio do item. Com diferimento, o `vFCP` é o cheio e o `vFCPEfet` é o devido, ao contrário do `vICMS`, já líquido. */
function fcpDevido(icms: Grupo): Decimal {
  const grupo = Object.values(icms ?? {})[0] as Grupo;
  return opcional(grupo, 'vFCPEfet') ?? decimal(grupo, 'vFCP');
}

/** A parte do IS cobrada por unidade de medida. O leiaute obriga `vBCIS` e `pIS`, então o só por unidade vem com `pIS` zero. */
function isPorUnidade(is: Grupo): Decimal {
  if (decimal(is, 'adRemIS').isZero()) return Decimal.ZERO;
  const vIS = decimal(is, 'vIS');
  if (decimal(is, 'pIS').isZero()) return vIS;
  const adRem = decimal(is, 'adRemIS').times(decimal(is, 'qTrib')).round(2, 'HALF_UP');
  return adRem.gt(vIS) ? vIS : adRem;
}

/** Entrada de `valoresFinais` a partir do `det` pronto. */
export function entradaDoValorFinal(det: TNFe_infNFe_det, contexto: ContextoDoValorFinal): ItemDoValorFinal {
  const prod = det.prod as unknown as Exclude<Grupo, undefined>;
  const imposto = det.imposto as unknown as Exclude<Grupo, undefined>;
  const is = contexto.somaIs ? (imposto.IS as Grupo) : undefined;
  const grupo = imposto.IBSCBS as TTribNFe | undefined;
  const somado = contexto.somaIbsCbs ? grupo : undefined;
  const faturamentoDireto = (prod.veicProd as Grupo)?.tpOp === '2';

  const vIS = decimal(is, 'vIS');
  const ibsCbs = (somado && ibsCbsNoTotal(somado, faturamentoDireto)) ?? Decimal.ZERO;
  const partes = somado && ibsCbsDoItem(somado);
  const regular = partes === undefined ? Decimal.ZERO : partes.vIBS.plus(partes.vCBS);
  const tributos = vIS.plus(ibsCbs);
  const baseIbsCbs = decimal(somado?.gIBSCBS, 'vBC');
  const porUnidade = isPorUnidade(is);
  const noProduto = tributoNoProduto({
    isPorUnidade: porUnidade,
    ibsCbs: regular,
    baseIbsCbs,
    monofasico: ibsCbs.minus(regular),
  });

  // O PIS e a Cofins ainda saem em 2027 no fornecimento de antes da transição (`indTransicao408`). A ST deles soma por fora.
  const noPreco = [
    ...['vICMS', 'vICMSMono'].map((k) => somaCampo(imposto.ICMS, k)),
    fcpDevido(imposto.ICMS as Grupo),
    ...['vICMSUFDest', 'vFCPUFDest'].map((k) => decimal(imposto.ICMSUFDest as Grupo, k)),
    decimal(imposto.ISSQN as Grupo, 'vISSQN'),
    somaCampo(imposto.PIS, 'vPIS'),
    somaCampo(imposto.COFINS, 'vCOFINS'),
  ];
  const noSimples = contexto.CRT === '1' || contexto.CRT === '2';
  const sn = noSimples ? [somaCampo(grupo?.gTribSN, 'vIBSSN'), somaCampo(grupo?.gTribSN, 'vCBSSN')] : [];

  const parcela = (k: string): Decimal | undefined => opcional(prod, k);
  const vProd = decimal(prod, 'vProd');
  const bruto = sum([vProd, ...['vFrete', 'vSeg', 'vOutro'].map((k) => decimal(prod, k))]);
  const vDesc = decimal(prod, 'vDesc');

  // As bases sem o que se soma ao valor do item: o IS nas do IBS e da CBS e, para comparar com o valor do item, o II.
  const vII = decimal(imposto.II as Grupo, 'vII');
  const mono = basesDaMonofasia(somado?.gIBSCBSMono as Grupo);
  const semIs = (v: Decimal): Decimal => v.minus(vIS);
  // No IS só por unidade, o `vBCIS` é obrigatório no leiaute e não é base de nada.
  const vBCIS = is === undefined || decimal(is, 'pIS').isZero() ? undefined : decimal(is, 'vBCIS');
  const bases = [
    ...(vBCIS === undefined || vIS.isZero() ? [] : [vBCIS]),
    ...(regular.isZero() ? [] : [semIs(baseIbsCbs)]),
    ...mono.devido.filter((m) => !m.valor.isZero()).map((m) => semIs(m.base)),
  ].map((b) => b.minus(vII));
  const deducoes = somasDe(noPreco);
  /** A base é o valor do item, com ou sem os tributos que não entram nela. */
  const casa = (base: Decimal, valor: Decimal): boolean =>
    deducoes.some((d) => !base.minus(valor.minus(d)).abs().gt(FOLGA));
  const descontoForaDaBase = bases.length > 0 && bases.every((b) => casa(b, bruto) && !casa(b, bruto.minus(vDesc)));

  const todas = [
    ...(vBCIS === undefined ? [] : [vBCIS]),
    ...(somado?.gIBSCBS === undefined ? [] : [semIs(baseIbsCbs)]),
    ...[...mono.devido.map((m) => m.base), ...mono.reten].map(semIs),
  ];
  return {
    qCom: decimal(prod, 'qCom'),
    vUnCom: decimal(prod, 'vUnCom'),
    vProd,
    vFrete: parcela('vFrete'),
    vSeg: parcela('vSeg'),
    vOutro: parcela('vOutro'),
    vDesc: parcela('vDesc'),
    tributos,
    // Num grupo pronto com a base menor que o IS, a proporção passaria do próprio tributo.
    noProduto: noProduto.gt(tributos) ? tributos : noProduto,
    dentroDoPreco: sum([...noPreco, ...sn]),
    vProdLiq: parcela('vProdLiq'),
    vUnComFinal: contexto.vUnComFinal,
    descontoForaDaBase,
    maiorBase: todas.reduce<Decimal | undefined>((a, b) => (a === undefined || b.gt(a) ? b : a), undefined),
  };
}
