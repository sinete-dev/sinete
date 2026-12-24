/**
 * Valores comerciais do DANFE (NT 2026.010 v1.10, 4.8 a 4.13; Manual do DANFE NFC-e 6.1, 3.1.2 e 3.1.3): preço
 * unitário, total do item, frete, seguro, outras despesas, desconto e totais com IBS, CBS e IS incluídos, porque o
 * leiaute da NF-e ainda não tem campo para eles. São só para impressão: o XML e os quadros tributários não mudam.
 *
 * O XML dá a diferença exata por item (os tributos por fora) e na nota (`vNFTot` menos `vNF`). Só quando as duas batem
 * os valores são derivados; sem isso (nota de 2026, em que os tributos não somam no total, ou sem `vNFTot`), os itens
 * saem como no XML. Nada aqui é estimado.
 */

import type { ItemView, NotaView } from './input/nfe.ts';

export interface ValoresComerciais {
  readonly vProd: string;
  readonly vFrete: string;
  readonly vSeg: string;
  readonly vOutro: string;
  readonly vDesc: string;
}

export interface NotaComercial {
  /** Um por item da nota, na mesma ordem. */
  readonly itens: readonly (ValoresComerciais & { readonly vUnCom: string })[];
  readonly tot: ValoresComerciais;
  /** Total dos serviços (ISSQN), que o `vProd` não soma. */
  readonly vServ: string;
  /** Valor total da nota: o `vNFTot` quando informado, senão o `vNF`. */
  readonly total: string;
  /**
   * O que explica a diferença entre o `vNFTot` e o `vNF`: IBS, CBS e IS (`todos`) ou só o IS (`is`, de 01/01 a 28/02/2027
   * nos regimes que não cobram IBS e CBS). Ausente quando não há diferença ou ela é outra.
   */
  readonly tributosNoTotal?: 'todos' | 'is';
}

/** Valor do XML (até duas casas) em centavos. */
function centavos(v: string | undefined): bigint {
  const s = (v ?? '').trim();
  if (!/^-?\d+(\.\d*)?$/.test(s)) return 0n;
  const [i = '0', d = ''] = s.replace('-', '').split('.');
  const c = BigInt(i + d.padEnd(2, '0').slice(0, 2));
  return s.startsWith('-') ? -c : c;
}

function decimal(n: bigint, casas: number): string {
  const s = (n < 0n ? -n : n).toString().padStart(casas + 1, '0');
  return `${n < 0n ? '-' : ''}${s.slice(0, -casas)}.${s.slice(-casas)}`;
}

/** Divisão de inteiros não negativos, metade para cima. */
const dividir = (a: bigint, b: bigint): bigint => (a * 2n + b) / (b * 2n);

/** Valor sem o arredondamento, por base e alíquota; sem alíquota, ou se a conta não explica o valor, o do XML. */
function semArredondar(valor: string, base: string, aliquota: string, divisor: number): { v: number; erro: number } {
  const v = Number(valor) || 0;
  const calculado = (Number(base) * Number(aliquota)) / divisor;
  if (base && aliquota && Math.abs(calculado - v) <= 0.01) return { v: calculado, erro: 0 };
  return { v, erro: v === 0 ? 0 : 0.005 };
}

interface Tributo {
  /** Percentual sobre o valor da operação: o desconto o reduz. */
  readonly percentual: bigint;
  /** Por unidade de medida (ad rem): depende só da quantidade. */
  readonly porUnidade: bigint;
}

/**
 * Estimativa do preço unitário comercial: o `vUnCom` do XML, que tem até 10 casas, com o tributo do item por alíquota,
 * porque o total em centavos não distingue 39,99 de 40,00 em 0,150 kg. `folga` é o erro possível da estimativa, pelos
 * arredondamentos que o XML já traz.
 */
function estimar(it: ItemView, base: number, t: Tributo): { preco: number; folga: number } | undefined {
  const vUnCom = Number(it.vUnCom);
  const qCom = Number(it.qCom);
  if (!(vUnCom > 0) || !(base > 0) || !(qCom > 0)) return undefined;
  const g = it.ibscbs;
  const parcelas = [
    ...(g
      ? ([
          [g.vIBSUF, g.vBC, g.pIBSUF, false],
          [g.vIBSMun, g.vBC, g.pIBSMun, false],
          [g.vCBS, g.vBC, g.pCBS, false],
        ] as const)
      : []),
    // O IS que soma percentual e valor por unidade fica com o valor do XML: só os casos simples têm conta aqui.
    ...(it.is
      ? [
          it.is.adRemIS
            ? ([it.is.vIS, it.is.qTrib, it.is.pIS ? '' : it.is.adRemIS, true] as const)
            : ([it.is.vIS, it.is.vBCIS, it.is.pIS, false] as const),
        ]
      : []),
    ...it.mono.map((m) => [m.valor, m.base, m.aliquota, m.adRem] as const),
  ];
  let percentual = Number(t.percentual) / 100;
  let porUnidade = Number(t.porUnidade) / 100;
  let erroPercentual = 0;
  let erroPorUnidade = 0;
  for (const [valor, b, aliquota, adRem] of parcelas) {
    const r = semArredondar(valor, b, aliquota, adRem ? 1 : 100);
    const ajuste = r.v - (Number(valor) || 0);
    if (adRem) {
      porUnidade += ajuste;
      erroPorUnidade += r.erro;
    } else {
      percentual += ajuste;
      // Sobre a mesma base, a razão é a própria alíquota; sobre outra, entra o arredondamento das duas bases.
      erroPercentual += r.erro + (Number(b) === base ? 0 : (0.01 * r.v) / base);
    }
  }
  const fator = 1 + percentual / base;
  const casas = (it.vUnCom.split('.')[1] ?? '').replace(/0+$/, '').length;
  const doUnitario = casas >= 10 ? 0 : 0.5 / 10 ** Math.max(casas, 2);
  return {
    preco: vUnCom * fator + porUnidade / qCom,
    folga: doUnitario * fator + (vUnCom * erroPercentual) / base + erroPorUnidade / qCom + 1e-9,
  };
}

/**
 * Preço unitário comercial. Na ordem:
 * 1. o de duas ou três casas que cabe na estimativa feita do `vUnCom` e, vezes a quantidade, dá o total do item
 *    (três só quando a estimativa tem essa precisão);
 * 2. em quantidade inteira, o de duas casas que dá o total: a conta de uma unidade tem de fechar no valor cobrado;
 * 3. o de menos casas que cabe na estimativa, a até dois centavos do total, que soma o produto e cada tributo já
 *    arredondados;
 * 4. sem estimativa que sirva, o de menos casas que dá o total.
 */
function unitario(total: bigint, it: ItemView, base: number, tributo: Tributo): string {
  const [i = '0', d = ''] = it.qCom.split('.');
  if (!/^\d+$/.test(i) || !/^\d*$/.test(d)) return it.vUnCom;
  const q = BigInt(i + d);
  if (q === 0n) return it.vUnCom;
  const escalaQ = 10n ** BigInt(d.length);
  /** Diferença, em centavos, entre o preço vezes a quantidade e o total do item. */
  const sobra = (u: bigint, casas: number): bigint => dividir(u * q, 10n ** BigInt(casas - 2) * escalaQ) - total;
  const doTotal = (casas: number): bigint => dividir(total * 10n ** BigInt(casas - 2) * escalaQ, q);
  const estimativa = estimar(it, base, tributo);
  const estimado = (casas: number, tolerancia: bigint): string | undefined => {
    if (!estimativa) return undefined;
    const u = estimativa.preco.toFixed(casas);
    if (Math.abs(Number(u) - estimativa.preco) > estimativa.folga) return undefined;
    const dif = sobra(BigInt(u.replace('.', '')), casas);
    return dif >= -tolerancia && dif <= tolerancia ? u : undefined;
  };
  const exato = estimado(2, 0n) ?? (estimativa && estimativa.folga < 0.0005 ? estimado(3, 0n) : undefined);
  if (exato !== undefined) return exato;
  if (q % escalaQ === 0n && sobra(doTotal(2), 2) === 0n) return decimal(doTotal(2), 2);
  for (let casas = 2; casas <= 10; casas++) {
    const u = estimado(casas, 2n);
    if (u !== undefined) return u;
  }
  for (let casas = 2; casas < 10; casas++)
    if (sobra(doTotal(casas), casas) === 0n) return decimal(doTotal(casas), casas);
  return decimal(doTotal(10), 10);
}

const doItem = (it: ItemView): NotaComercial['itens'][number] => ({
  vUnCom: it.vUnCom,
  vProd: it.vProd,
  vFrete: it.vFrete,
  vSeg: it.vSeg,
  vOutro: it.vOutro,
  vDesc: it.vDesc,
});

/** Toda soma possível com parte das parcelas, inclusive nenhuma. */
function somasDe(parcelas: readonly bigint[]): bigint[] {
  const somas = [0n];
  for (const p of parcelas) if (p > 0n) somas.push(...somas.map((s) => s + p));
  return somas;
}

/**
 * Sobre que valor o tributo percentual do item foi calculado. O XML não diz, então vale a base de cada tributo cobrado. A do
 * IBS e da CBS soma o II e o IS e pode não ter o ICMS, o FCP, a partilha do destino e o ISS.
 * - `cheio`: todas são iguais a uma dessas contas sem abater o desconto e diferentes das que abatem.
 * - `outro`: alguma passa do dobro do valor líquido (fornecimento quase gratuito) sem que todas sejam `cheio`.
 * - `liquido`: o resto, inclusive na dúvida.
 */
function baseDoTributo(it: ItemView, bruto: bigint, desc: bigint): 'cheio' | 'liquido' | 'outro' {
  const liquido = bruto - desc;
  const ii = centavos(it.vII);
  const comIs = ii + centavos(it.is?.vIS);
  const pago = (...v: (string | undefined)[]): boolean => v.some((x) => centavos(x) > 0n);
  /** Cada base, sem o que se soma ao valor do item. A do retido na monofasia é só da parte retida e não diz nada. */
  const bases = [
    ...(Number(it.is?.pIS) > 0 && pago(it.is?.vIS) ? [centavos(it.is?.vBCIS) - ii] : []),
    ...(it.ibscbs && pago(it.ibscbs.vIBSUF, it.ibscbs.vIBSMun, it.ibscbs.vCBS)
      ? [centavos(it.ibscbs.vBC) - comIs]
      : []),
    ...it.mono.filter((m) => !m.adRem && !m.retido && pago(m.valor)).map((m) => centavos(m.base) - comIs),
  ];
  const deducoes = somasDe(it.foraDaBase.map(centavos));
  const casa = (b: bigint, valor: bigint): boolean =>
    deducoes.some((x) => b - (valor - x) <= 2n && valor - x - b <= 2n);
  if (desc > 0n && bases.length > 0 && bases.every((b) => casa(b, bruto) && !casa(b, liquido))) return 'cheio';
  // Aqui contam todas as bases, a do retido inclusive, e sem tirar o II: o que importa é não multiplicar o desconto.
  const vIS = centavos(it.is?.vIS);
  const todas = [
    centavos(it.is?.vBCIS),
    ...[it.ibscbs?.vBC, ...it.mono.filter((m) => !m.adRem).map((m) => m.base)].map((b) => centavos(b) - vIS),
  ];
  return todas.some((b) => b > 2n * liquido) ? 'outro' : 'liquido';
}

/**
 * Tributo do item nos valores dele. O percentual se reparte na proporção de cada um (produto, frete, seguro, outras
 * despesas e desconto), que é a composição da base do IBS e da CBS. O por unidade de medida vai todo no produto: não
 * depende do frete nem do desconto. Se o tributo foi calculado sem abater o desconto, o desconto fica como no XML e a
 * proporção é sobre o valor cheio. Se a base não tem relação com o valor do item, vai todo no produto. A sobra do arredondamento fica no produto, para a soma dar o valor cobrado.
 */
function repartir(it: ItemView, total: bigint): NotaComercial['itens'][number] {
  const [prod, frete, seg, outro, desc] = [it.vProd, it.vFrete, it.vSeg, it.vOutro, it.vDesc].map(centavos) as [
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
  ];
  const bruto = prod + frete + seg + outro;
  const liquido = bruto - desc;
  const sobre = baseDoTributo(it, bruto, desc);
  const cheia = sobre === 'cheio';
  const porUnidade = sobre === 'outro' ? total : centavos(it.vTribPorUnidade);
  const tributo = { percentual: total - porUnidade, porUnidade };
  const base = cheia ? bruto : liquido;
  const com = (v: bigint): bigint => (base > 0n ? v + dividir(v * tributo.percentual, base) : v);
  const [f, s, o, d] = [com(frete), com(seg), com(outro), cheia ? desc : com(desc)];
  const p = liquido + total - f - s - o + d;
  const valor = (v: bigint, xml: string): string => (xml ? decimal(v, 2) : '');
  return {
    vUnCom: unitario(p, it, Number(base) / 100, tributo),
    vProd: decimal(p, 2),
    vFrete: valor(f, it.vFrete),
    vSeg: valor(s, it.vSeg),
    vOutro: valor(o, it.vOutro),
    vDesc: valor(d, it.vDesc),
  };
}

/** O item só com o IS por fora: IBS e CBS destacados, sem somar no total (os regimes da virada fora o `'2027'`). */
const soComIs = ({ ibscbs: _, ...it }: ItemView): ItemView => ({
  ...it,
  mono: [],
  vTribPorFora: it.is?.vIS ?? '',
  vTribPorUnidade: it.vIsPorUnidade,
});

export function valoresComerciais(nota: NotaView): NotaComercial {
  const t = nota.tot;
  const vNFTot = nota.ibscbs?.vNFTot ?? '';
  const informado = /[1-9]/.test(vNFTot);
  const total = informado ? vNFTot : (t.vNF ?? '');
  const tot = {
    vProd: t.vProd ?? '',
    vFrete: t.vFrete ?? '',
    vSeg: t.vSeg ?? '',
    vOutro: t.vOutro ?? '',
    vDesc: t.vDesc ?? '',
  };
  const vServ = nota.issqn?.vServ ?? '';
  // Internação da Zona Franca (nDPI): o II do item soma no vNFTot e fica fora do vII e do vNF (NT 2025.002, W11-10).
  const iiForaDoVnf = nota.itens.reduce((a, it) => a + centavos(it.vII), 0n) - centavos(t.vII);
  const diferenca = informado ? centavos(vNFTot) - centavos(t.vNF) - (iiForaDoVnf > 0n ? iiForaDoVnf : 0n) : 0n;
  const fecha = (its: readonly ItemView[]): boolean =>
    diferenca > 0n && its.reduce((a, it) => a + centavos(it.vTribPorFora), 0n) === diferenca;
  const soIs = nota.itens.map(soComIs);
  const [porFora, tributosNoTotal]: readonly [(readonly ItemView[])?, ('todos' | 'is')?] = fecha(nota.itens)
    ? [nota.itens, 'todos']
    : fecha(soIs)
      ? [soIs, 'is']
      : [];
  if (porFora === undefined) return { itens: nota.itens.map(doItem), tot, vServ, total };
  const itens = porFora.map((it) => {
    const tributo = centavos(it.vTribPorFora);
    return tributo === 0n ? doItem(it) : repartir(it, tributo);
  });
  // Os totais levam só o que os itens ganharam. O tributo do item fora do total (indTot 0) soma no vNFTot, então entra
  // também no total dos produtos; o do serviço vai para o total dos serviços.
  const somar = (k: keyof ValoresComerciais): string =>
    decimal(
      nota.itens.reduce(
        (a, it, i) => (k === 'vProd' && it.servico ? a : a + centavos(itens[i]?.[k]) - centavos(it[k])),
        centavos(tot[k]),
      ),
      2,
    );
  return {
    itens,
    tot: {
      vProd: somar('vProd'),
      vFrete: somar('vFrete'),
      vSeg: somar('vSeg'),
      vOutro: somar('vOutro'),
      vDesc: somar('vDesc'),
    },
    vServ: decimal(
      nota.itens.reduce(
        (a, it, i) => (it.servico ? a + centavos(itens[i]?.vProd) - centavos(it.vProd) : a),
        centavos(vServ),
      ),
      2,
    ),
    total,
    ...(tributosNoTotal === undefined ? {} : { tributosNoTotal }),
  };
}
