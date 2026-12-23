/** Leitura do `procEventoCTe`, o que a consulta devolve e o que o cliente guarda. */

import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import { CTE_NS } from '../build/build.ts';
import type { EventoRegistradoCte } from './cliente.ts';
import { cstatEm } from './cstat.ts';
import { avulso } from './proc.ts';

/** O evento registrado, ou `undefined` quando o XML não prova o registro. */
export function lerProcEvento(xml: string): EventoRegistradoCte | undefined {
  let doc: DocumentoXml;
  try {
    doc = lerXml(xml);
  } catch {
    return undefined;
  }
  const filho = (el: ElementoXml | undefined, nome: string): ElementoXml | undefined =>
    el === undefined ? undefined : primeiroFilho(el, nome, CTE_NS);
  const retEl = filho(doc.raiz, 'retEventoCTe');
  const pedido = filho(filho(doc.raiz, 'eventoCTe'), 'infEvento');
  const ret = filho(retEl, 'infEvento');
  if (doc.raiz.local !== 'procEventoCTe' || retEl === undefined) return undefined;
  const campo = (el: ElementoXml | undefined, nome: string): string | undefined => {
    const c = filho(el, nome);
    return c === undefined ? undefined : textoDe(c).trim();
  };
  const [chCTe, tpEvento, nSeq] = (['chCTe', 'tpEvento', 'nSeqEvento'] as const).map((n) => campo(ret, n));
  if (!cstatEm(campo(ret, 'cStat') ?? '', 'eventoRegistrado')) return undefined;
  // Chave, tipo e sequência têm de vir no retorno e ser os do pedido: sem isso, o retorno não prova nada.
  if (chCTe === undefined || tpEvento === undefined || nSeq === undefined) return undefined;
  if (campo(pedido, 'chCTe') !== chCTe || campo(pedido, 'tpEvento') !== tpEvento) return undefined;
  if (Number(campo(pedido, 'nSeqEvento')) !== Number(nSeq)) return undefined;
  const nProt = campo(ret, 'nProt');
  const dhRegEvento = campo(ret, 'dhRegEvento');
  const xEvento = campo(ret, 'xEvento');
  return {
    chCTe,
    tpEvento,
    nSeqEvento: String(Number(nSeq)),
    retEventoCTe: avulso(doc, retEl),
    procEventoCTe: xml,
    ...(nProt === undefined ? {} : { nProt }),
    ...(dhRegEvento === undefined ? {} : { dhRegEvento }),
    ...(xEvento === undefined ? {} : { xEvento }),
  };
}
