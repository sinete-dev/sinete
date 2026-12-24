/**
 * Chamada SOAP 1.2 a um web service do CT-e 4.00: a área de dados vai em `cteDadosMsg` no namespace do WSDL
 * (`data/servicos.json`), em GZip e Base64 na recepção e como XML nos demais. O retorno é procurado pelo nome local em
 * qualquer ponto do corpo, para não depender do elemento de resultado de cada autorizador.
 */

import type { Logger } from '@sinete/core';
import { ErroRespostaInvalida } from '@sinete/core';
import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { descendentes, lerXml, primeiroFilho } from '@sinete/core/xml';
import { comprimirGzipBase64 } from '@sinete/mdfe';
import type { EndpointResolvido, Transporte } from '@sinete/transport';
import {
  contentTypeSoap12,
  envelopeSoap12,
  lerMotivoDaSefaz,
  lerSoapFault,
  semRespostaDaSefaz,
} from '@sinete/transport';
import { CTE_NS } from '../build/build.ts';
import servicos from '../data/servicos.json' with { type: 'json' };

/**
 * Serviços que o cliente do CT-e chama, os mesmos de `data/servicos.json`. Escritos um a um: tirados do JSON, o `.d.ts` do
 * build perderia a lista e aceitaria qualquer texto.
 */
export type CteServicoCliente =
  | 'CTeRecepcaoSincV4'
  | 'CTeRecepcaoSimpV4'
  | 'CTeRecepcaoOSV4'
  | 'CTeConsultaV4'
  | 'CTeStatusServicoV4'
  | 'CTeRecepcaoEventoV4';

export interface RespostaSoap {
  readonly doc: DocumentoXml;
  readonly ret: ElementoXml;
}

export interface ChamadaSoap {
  readonly transporte: Transporte;
  readonly endpoint: EndpointResolvido;
  readonly servico: CteServicoCliente;
  readonly mensagem: string;
  /** Nome local do elemento de retorno (`retCTe`, `retConsSitCTe`...). */
  readonly retorno: string;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
  readonly logger: Logger;
}

/** Envia e devolve o elemento de retorno. Fault SOAP, retorno ausente ou XML malformado viram `ErroRespostaInvalida`. */
export async function chamar(c: ChamadaSoap): Promise<RespostaSoap> {
  const s = servicos.servicos[c.servico];
  const contexto = { servico: c.servico, autorizador: c.endpoint.autorizador, host: c.endpoint.host };
  const dados = s.compactado ? await comprimirGzipBase64(c.mensagem) : c.mensagem;
  const res = await c.transporte.enviar({
    url: c.endpoint.url,
    endpoint: c.endpoint,
    metodo: 'POST',
    cabecalhos: { 'content-type': contentTypeSoap12(`${s.namespace}/${s.operacao}`) },
    corpo: envelopeSoap12(`<cteDadosMsg xmlns="${s.namespace}">${dados}</cteDadosMsg>`),
    ...(c.timeoutMs === undefined ? {} : { timeoutMs: c.timeoutMs }),
    ...(c.signal === undefined ? {} : { signal: c.signal }),
  });
  const texto = res.texto();
  const fault = lerSoapFault(texto);
  if (fault) {
    c.logger.warn('cte.soap.fault', { ...contexto, status: res.status, code: fault.code });
    throw new ErroRespostaInvalida(`SOAP fault de ${c.endpoint.host}: ${fault.reason ?? fault.code ?? 'sem motivo'}`, {
      detalhes: { status: res.status, code: fault.code, reason: fault.reason, servico: c.servico },
    });
  }
  // Fora do formato esperado, o erro ainda leva o cStat e o xMotivo que a SEFAZ tiver mandado.
  const invalida = (problema: string, cause?: unknown): ErroRespostaInvalida => {
    const m = lerMotivoDaSefaz(texto);
    const motivo = m === undefined ? '' : `: cStat ${m.cStat} ${m.xMotivo ?? ''}`.trimEnd();
    return new ErroRespostaInvalida(`${problema} (HTTP ${res.status})${motivo}`, {
      ...(cause === undefined ? {} : { cause }),
      detalhes: {
        status: res.status,
        servico: c.servico,
        semRespostaDaSefaz: semRespostaDaSefaz(res.status, texto),
        ...m,
      },
    });
  };
  let doc: DocumentoXml;
  try {
    doc = lerXml(texto.replace(/^\uFEFF/, ''));
  } catch (cause) {
    throw invalida(`resposta de ${c.endpoint.host} não é XML`, cause);
  }
  let ret: ElementoXml | undefined;
  for (const el of descendentes(doc.raiz)) {
    if (el.local !== c.retorno || el.ns !== CTE_NS) continue;
    ret = el;
    break;
  }
  if (ret === undefined) throw invalida(`resposta de ${c.endpoint.host} sem <${c.retorno}>`);
  const comStatus = primeiroFilho(ret, 'infEvento', CTE_NS) ?? ret;
  if (primeiroFilho(comStatus, 'cStat', CTE_NS) === undefined) {
    throw invalida(`<${c.retorno}> de ${c.endpoint.host} sem cStat`);
  }
  c.logger.debug('cte.soap.resposta', { ...contexto, status: res.status });
  return { doc, ret };
}
