/**
 * Recuperação de um evento do CT-e que a SEFAZ registrou e cuja resposta se perdeu. O `cStat` de duplicidade (631) não
 * prova que o evento registrado é o seu: a prova é a consulta da chave, que devolve os `procEventoCTe`.
 */

import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import { CTE_NS } from '../build/build.ts';
import type { ClienteCte, EnvioOpcoes, EventoRegistradoCte, ResultadoConsulta } from './cliente.ts';
import { cstatEm } from './cstat.ts';
import { avulso } from './proc.ts';

export type RecuperacaoEventoCte =
  | { readonly registrado: true; readonly evento: EventoRegistradoCte; readonly consulta: ResultadoConsulta }
  | { readonly registrado: false; readonly consulta: ResultadoConsulta };

export interface RecuperarEventoCteOpcoes extends EnvioOpcoes {
  /**
   * Só o evento com este sequencial. O número não prova que o evento é o seu: outro processo pode tê-lo usado. Compare o
   * conteúdo do `procEventoCTe` com o que você enviou.
   */
  readonly nSeqEvento?: number;
}

function lerProcEvento(xml: string): EventoRegistradoCte | undefined {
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

/**
 * Consulta a chave e devolve o evento `tpEvento` registrado para ela (o de maior `nSeqEvento`, se houver vários).
 * `registrado: false` quer dizer que a consulta não mostrou o evento, ou não decidiu (veja `consulta`), e não que ele não
 * existe.
 */
export async function recuperarEventoRegistrado(
  cliente: ClienteCte,
  chave: string,
  tpEvento: string,
  opcoes: RecuperarEventoCteOpcoes = {},
): Promise<RecuperacaoEventoCte> {
  const { nSeqEvento, ...envio } = opcoes;
  const consulta = await cliente.consultar(chave, undefined, envio);
  if (consulta.tipo !== 'autorizado') return { registrado: false, consulta };
  const [evento] = consulta.valor.eventos
    .map(lerProcEvento)
    .filter((e) => e !== undefined)
    .filter((e) => e.chCTe === consulta.valor.chCTe && e.tpEvento === tpEvento)
    .filter((e) => nSeqEvento === undefined || Number(e.nSeqEvento) === nSeqEvento)
    .sort((a, b) => Number(b.nSeqEvento) - Number(a.nSeqEvento));
  return evento === undefined ? { registrado: false, consulta } : { registrado: true, evento, consulta };
}
