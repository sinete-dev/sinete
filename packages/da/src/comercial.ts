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

/**
 * Preço unitário do total comercial, com o menor número de casas (2 a 10) que, multiplicado pela quantidade, devolve o
 * total: o preço anunciado de 9,99 sai 9,99, e não uma dízima.
 */
function unitario(total: bigint, qCom: string, original: string): string {
  const [i = '0', d = ''] = qCom.split('.');
  if (!/^\d+$/.test(i) || !/^\d*$/.test(d)) return original;
  const q = BigInt(i + d);
  if (q === 0n) return original;
  const escalaQ = 10n ** BigInt(d.length);
  let u = 0n;
  for (let casas = 2; casas <= 10; casas++) {
    const escala = 10n ** BigInt(casas - 2);
    u = dividir(total * escala * escalaQ, q);
    if (dividir(u * q, escala * escalaQ) === total) return decimal(u, casas);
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
    vUnCom: unitario(p, it.qCom, it.vUnCom),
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
  const tributos = nota.itens.map((it) => centavos(it.vTribPorFora));
  const diferenca = informado ? centavos(vNFTot) - centavos(t.vNF) : 0n;
  if (diferenca <= 0n || tributos.reduce((a, b) => a + b, 0n) !== diferenca)
    return { itens: nota.itens.map(doItem), tot, total };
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
    total,
  };
}
