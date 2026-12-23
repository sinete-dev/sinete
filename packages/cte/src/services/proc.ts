/**
 * Documento assinado e documento processado do CT-e, por splice: o assinado entra byte a byte e o protocolo entra como
 * fatia da resposta (ADR 0003). O recorte com os namespaces herdados é o do `@sinete/mdfe`, que já é público.
 */

import { ErroDeConfiguracao } from '@sinete/core';
import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { atributoDe, descendentes, lerXml, primeiroFilho, textoDe, XMLDSIG_NS } from '@sinete/core/xml';
import type { DocumentoAssinado } from '@sinete/mdfe';
import { recortarElemento } from '@sinete/mdfe';
import { CTE_NS } from '../build/build.ts';

export type { DocumentoAssinado } from '@sinete/mdfe';

const XML_DECL = /^\uFEFF?<\?xml[^?]*\?>\s*/;

/** Fatia do elemento para dentro de um envelope que declara o namespace do CT-e. */
export function embutido(doc: DocumentoXml, el: ElementoXml): string {
  return recortarElemento(doc, el, CTE_NS);
}

/** Fatia autossuficiente do elemento, com o `xmlns` dele. */
export function avulso(doc: DocumentoXml, el: ElementoXml): string {
  return recortarElemento(doc, el, '');
}

/** `<raiz xmlns versao>` + partes + `</raiz>`, sem tocar nas partes. */
export function envelope(raiz: string, partes: readonly string[]): string {
  return `<${raiz} xmlns="${CTE_NS}" versao="4.00">${partes.join('')}</${raiz}>`;
}

/** Leiautes do modelo 57: a raiz do documento e, de cada uma, o serviço de recepção, o retorno e o envelope. */
const LEIAUTES = {
  CTe: { servico: 'CTeRecepcaoSincV4', retorno: 'retCTe', proc: 'cteProc' },
  CTeSimp: { servico: 'CTeRecepcaoSimpV4', retorno: 'retCTeSimp', proc: 'cteSimpProc' },
} as const;

/** CT-e modelo 57 assinado, com o que muda entre o normal e o Simplificado. */
export interface CteAssinado extends DocumentoAssinado {
  readonly leiaute: (typeof LEIAUTES)[keyof typeof LEIAUTES];
}

const RAIZ_DO_SIMPLIFICADO = /^\s*<CTeSimp[\s>]/;

/** O `CTe` ou o `CTeSimp` assinado, conferido por `documentoAssinadoCte`. */
export function lerCteAssinado(xml: string): CteAssinado {
  const raiz = RAIZ_DO_SIMPLIFICADO.test(xml.replace(XML_DECL, '')) ? 'CTeSimp' : 'CTe';
  return { ...documentoAssinadoCte(xml, raiz, 'infCte'), leiaute: LEIAUTES[raiz] };
}

/**
 * Confere que `xml` é um `raiz` assinado no namespace do CT-e, com a assinatura do filho `elemento`, e devolve a string
 * sem a declaração XML. Lança `ErroDeConfiguracao` no resto: o documento de quem chama nunca é consertado.
 */
export function documentoAssinadoCte(xml: string, raiz: string, elemento: string): DocumentoAssinado {
  const texto = xml.replace(XML_DECL, '');
  let doc: DocumentoXml;
  try {
    doc = lerXml(texto);
  } catch (cause) {
    throw new ErroDeConfiguracao(`${raiz} assinado malformado`, { cause });
  }
  if (doc.raiz.local !== raiz || doc.raiz.ns !== CTE_NS) {
    throw new ErroDeConfiguracao(`esperado <${raiz}> no namespace do CT-e, veio <${doc.raiz.nome}>`);
  }
  // O C14N inclusivo herda os namespaces dos ancestrais: a raiz assinada declara o default ela mesma, ou a assinatura
  // deixaria de conferir dentro do envelope.
  if (doc.raiz.namespaces.get('') !== CTE_NS) {
    throw new ErroDeConfiguracao(`<${raiz}> assinado precisa declarar xmlns="${CTE_NS}" na própria raiz`);
  }
  const alvo = primeiroFilho(doc.raiz, elemento, CTE_NS);
  const id = alvo === undefined ? undefined : atributoDe(alvo, 'Id');
  const assinatura = primeiroFilho(doc.raiz, 'Signature', XMLDSIG_NS);
  let digestValue: string | undefined;
  if (assinatura !== undefined) {
    for (const d of descendentes(assinatura)) {
      if (d.local !== 'DigestValue' || d.ns !== XMLDSIG_NS) continue;
      digestValue = textoDe(d).trim();
      break;
    }
  }
  if (id === undefined || digestValue === undefined) {
    throw new ErroDeConfiguracao(`${raiz} sem ${elemento} identificado ou sem assinatura`);
  }
  return { xml: texto, id, digestValue, documento: doc };
}
