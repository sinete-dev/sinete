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

/**
 * Estimativa do preço unitário comercial: o `vUnCom` do XML, que tem até 10 casas, com o tributo do item por alíquota,
 * porque o total em centavos não distingue 39,99 de 40,00 em 0,150 kg. `folga` é o erro possível da estimativa, pelos
 * arredondamentos que o XML já traz.
 */
function estimar(it: ItemView, base: number, tributo: number): { preco: number; folga: number } | undefined {
  const vUnCom = Number(it.vUnCom);
  if (!(vUnCom > 0) || !(base > 0)) return undefined;
  const g = it.ibscbs;
  const parcelas = [
    ...(g
      ? ([
          [g.vIBSUF, g.vBC, g.pIBSUF, 100],
          [g.vIBSMun, g.vBC, g.pIBSMun, 100],
          [g.vCBS, g.vBC, g.pCBS, 100],
        ] as const)
      : []),
    // O IS pode somar percentual e valor por unidade; só o caso simples tem conta aqui.
    ...(it.is ? [[it.is.vIS, it.is.vBCIS, it.is.adRemIS ? '' : it.is.pIS, 100] as const] : []),
    ...it.mono.map((m) => [m.valor, m.base, m.aliquota, m.adRem ? 1 : 100] as const),
  ];
  let exato = tributo;
  let erro = 0;
  for (const [valor, b, aliquota, divisor] of parcelas) {
    const r = semArredondar(valor, b, aliquota, divisor);
    exato += r.v - (Number(valor) || 0);
    // Sobre a mesma base, a razão é a própria alíquota; sobre outra, entra o arredondamento das duas bases.
    erro += r.erro + (Number(b) === base ? 0 : (0.01 * r.v) / base);
  }
  const fator = 1 + exato / base;
  const casas = (it.vUnCom.split('.')[1] ?? '').replace(/0+$/, '').length;
  const doUnitario = casas >= 10 ? 0 : 0.5 / 10 ** Math.max(casas, 2);
  const daRazao = (vUnCom * erro) / base;
  return { preco: vUnCom * fator, folga: doUnitario * fator + daRazao + 1e-9 };
}

/**
 * Preço unitário comercial: o de menos casas (2 a 10) que cabe na estimativa feita do `vUnCom` e, vezes a quantidade, dá
 * o total do item. Até dois centavos passam, porque o total soma o produto e cada tributo já arredondados. Se nenhum
 * servir, o de menos casas que dá o total exato.
 */
function unitario(total: bigint, it: ItemView, base: number, tributo: number): string {
  const [i = '0', d = ''] = it.qCom.split('.');
  if (!/^\d+$/.test(i) || !/^\d*$/.test(d)) return it.vUnCom;
  const q = BigInt(i + d);
  if (q === 0n) return it.vUnCom;
  const escalaQ = 10n ** BigInt(d.length);
  /** Diferença, em centavos, entre o preço vezes a quantidade e o total do item. */
  const sobra = (u: bigint, casas: number): bigint => dividir(u * q, 10n ** BigInt(casas - 2) * escalaQ) - total;
  const estimativa = estimar(it, base, tributo);
  if (estimativa)
    for (let casas = 2; casas <= 10; casas++) {
      const u = estimativa.preco.toFixed(casas);
      const dif = sobra(BigInt(u.replace('.', '')), casas);
      if (Math.abs(Number(u) - estimativa.preco) <= estimativa.folga && dif >= -2n && dif <= 2n) return u;
    }
  let u = 0n;
  for (let casas = 2; casas <= 10; casas++) {
    u = dividir(total * 10n ** BigInt(casas - 2) * escalaQ, q);
    if (sobra(u, casas) === 0n) return decimal(u, casas);
  }
  return decimal(u, 10);
}

const doItem = (it: ItemView): NotaComercial['itens'][number] => ({
  vUnCom: it.vUnCom,
  vProd: it.vProd,
  vFrete: it.vFrete,
  vSeg: it.vSeg,
  vOutro: it.vOutro,
  vDesc: it.vDesc,
});

/**
 * Tributo do item repartido na proporção de cada valor (produto, frete, seguro, outras despesas e desconto), que é a
 * composição da base do IBS e da CBS. A sobra do arredondamento fica no produto, para a soma dar o valor cobrado.
 */
function repartir(it: ItemView, tributo: bigint): NotaComercial['itens'][number] {
  const [prod, frete, seg, outro, desc] = [it.vProd, it.vFrete, it.vSeg, it.vOutro, it.vDesc].map(centavos) as [
    bigint,
    bigint,
    bigint,
    bigint,
    bigint,
  ];
  const base = prod + frete + seg + outro - desc;
  const com = (v: bigint): bigint => (base > 0n ? v + dividir(v * tributo, base) : v);
  const [f, s, o, d] = [com(frete), com(seg), com(outro), com(desc)];
  const p = base + tributo - f - s - o + d;
  const valor = (v: bigint, xml: string): string => (xml ? decimal(v, 2) : '');
  return {
    vUnCom: unitario(p, it, Number(base) / 100, Number(tributo) / 100),
    vProd: decimal(p, 2),
    vFrete: valor(f, it.vFrete),
    vSeg: valor(s, it.vSeg),
    vOutro: valor(o, it.vOutro),
    vDesc: valor(d, it.vDesc),
  };
}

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
  const tributos = nota.itens.map((it) => centavos(it.vTribPorFora));
  const diferenca = informado ? centavos(vNFTot) - centavos(t.vNF) : 0n;
  if (diferenca <= 0n || tributos.reduce((a, b) => a + b, 0n) !== diferenca)
    return { itens: nota.itens.map(doItem), tot, vServ, total };
  const itens = nota.itens.map((it, i) => (tributos[i] === 0n ? doItem(it) : repartir(it, tributos[i] as bigint)));
  // Os totais levam só o que os itens ganharam: o vProd do ICMSTot não inclui serviço nem item fora do total.
  const somar = (k: keyof ValoresComerciais): string =>
    decimal(
      nota.itens.reduce(
        (a, it, i) => (k === 'vProd' && it.foraDoVProd ? a : a + centavos(itens[i]?.[k]) - centavos(it[k])),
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
  };
}
