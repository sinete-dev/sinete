/** Validações comuns dos serviços, antes das regras de negócio (MOC CT-e 4.00 Visão Geral, item 4.1, grupos A a C). */

import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { ErroXml, elementosFilhos, lerXml } from '@sinete/core/xml';
import { descomprimirGzipBase64 } from '@sinete/mdfe';
import type { ElementoRaiz } from '@sinete/schemas';
import { validarRaiz } from '@sinete/schemas';
import servicos from '../data/servicos.json' with { type: 'json' };
import type { PedidoCteSim, StatusSim } from './contexto.ts';
import { statusSim } from './contexto.ts';

/** Limite da área de dados descompactada (item 4.1.5). */
const TAMANHO_MAXIMO: number = 512 * 1024;

export type PreludioCte =
  | { readonly ok: true; readonly doc: DocumentoXml }
  /** `doc` presente quando a área de dados é XML: o retorno do evento repete a chave e o tipo. */
  | { readonly ok: false; readonly status: StatusSim; readonly doc?: DocumentoXml };

const nao = (cStat: string, doc?: DocumentoXml): PreludioCte => ({
  ok: false,
  status: statusSim(cStat),
  ...(doc === undefined ? {} : { doc }),
});

function comPrefixo(el: ElementoXml): boolean {
  if (el.prefixo !== '' || el.atributos.some((a) => a.prefixo !== '' && a.prefixo !== 'xml')) return true;
  return elementosFilhos(el).some(comPrefixo);
}

export async function preludio(p: PedidoCteSim, raiz: ElementoRaiz<unknown>): Promise<PreludioCte> {
  if (p.transmissorRecusado !== undefined) return nao(p.transmissorRecusado);
  let dados = p.dados;
  if (servicos.servicos[p.servico].compactado) {
    try {
      dados = await descomprimirGzipBase64(dados);
    } catch {
      return nao('244');
    }
  }
  if (new TextEncoder().encode(dados).length > TAMANHO_MAXIMO) return nao('214');
  let doc: DocumentoXml;
  try {
    doc = lerXml(dados);
  } catch (e) {
    if (e instanceof ErroXml) return nao('243');
    throw e;
  }
  const parado = p.estado.paralisacao.get(p.autorizador);
  if (parado !== undefined) return nao(parado, doc);
  if (/>\s+</.test(dados) || dados !== dados.trim()) return nao('599', doc);
  const ocorrencias = validarRaiz(raiz, doc);
  if (ocorrencias.length > 0) {
    // O schema do modal (580) e o do evento (630) são a segunda etapa da SEFAZ; o gerado valida as duas de uma vez.
    const so = (parte: string): boolean => ocorrencias.every((o) => o.caminho.includes(`/${parte}/`));
    return nao(so('infModal') ? '580' : so('detEvento') ? '630' : '215', doc);
  }
  if (comPrefixo(doc.raiz)) return nao('404', doc);
  return { ok: true, doc };
}
