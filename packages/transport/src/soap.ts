/**
 * SOAP 1.2 mínimo dos web services da SEFAZ (NF-e 4.00, MDF-e 3.00), montado a partir dos WSDL oficiais.
 *
 * O corpo entra por concatenação de texto: o XML assinado nunca é reparseado nem reserializado (invariante do repo).
 * Por isso um corpo com declaração XML é recusado em vez de "limpo": quem montou a string tira a declaração antes.
 */

import { ErroDeConfiguracao, ErroRespostaInvalida } from '@sinete/core';

export const SOAP12_NS = 'http://www.w3.org/2003/05/soap-envelope';

/** Envelope SOAP 1.2 com o corpo (e o cabeçalho, se houver) inseridos como texto, sem tocar neles. */
export function envelopeSoap12(corpo: string, opcoes: { readonly cabecalho?: string } = {}): string {
  for (const [part, xml] of [
    ['corpo', corpo],
    ['cabeçalho', opcoes.cabecalho ?? ''],
  ] as const) {
    if (/^\s*<\?xml/.test(xml)) {
      throw new ErroDeConfiguracao(`o ${part} SOAP não pode ter declaração XML; tire-a antes de assinar e envelopar`);
    }
  }
  const header = opcoes.cabecalho === undefined ? '' : `<soap12:Header>${opcoes.cabecalho}</soap12:Header>`;
  return `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:soap12="${SOAP12_NS}">${header}<soap12:Body>${corpo}</soap12:Body></soap12:Envelope>`;
}

/** `Content-Type` do SOAP 1.2, com a `action` do WSDL quando houver (`<namespace do WSDL>/<operação>`). */
export function contentTypeSoap12(acao?: string): string {
  if (acao !== undefined && /["\r\n]/.test(acao)) throw new ErroDeConfiguracao('action SOAP inválida');
  return `application/soap+xml; charset=utf-8${acao === undefined ? '' : `; action="${acao}"`}`;
}

const BODY_OPEN = /<(?:([\w.-]+):)?Body(?:\s[^>]*)?>/;

/**
 * Conteúdo do `Body` da resposta, como fatia da string recebida (sem parse nem reserialização).
 * Lança `ErroRespostaInvalida` se não houver `Body`.
 */
export function lerBodySoap(envelope: string): string {
  const open = BODY_OPEN.exec(envelope);
  if (!open) throw new ErroRespostaInvalida('resposta SOAP sem Body');
  const prefix = open[1] === undefined ? '' : `${open[1]}:`;
  const start = open.index + open[0].length;
  const end = envelope.lastIndexOf(`</${prefix}Body>`);
  if (end < start) throw new ErroRespostaInvalida('resposta SOAP com Body sem fechamento');
  return envelope.slice(start, end);
}

export interface SoapFault {
  readonly code: string | undefined;
  readonly reason: string | undefined;
}

/** `cStat` e `xMotivo` que a SEFAZ mandou, em qualquer elemento e namespace. */
export interface MotivoDaSefaz {
  readonly cStat: string;
  readonly xMotivo?: string;
}

/** Quanto do corpo o `lerMotivoDaSefaz` examina. */
const LIMITE_DO_MOTIVO = 64 * 1024;

const ENTIDADES: Readonly<Record<string, string>> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

/** Caractere de uma referência numérica, ou `undefined` quando o código não é um caractere válido do XML. */
function caractereDoCodigo(codigo: number): string | undefined {
  const valido =
    Number.isInteger(codigo) &&
    (codigo === 0x9 ||
      codigo === 0xa ||
      codigo === 0xd ||
      (codigo >= 0x20 && codigo <= 0xd7ff) ||
      (codigo >= 0xe000 && codigo <= 0xfffd) ||
      (codigo >= 0x10000 && codigo <= 0x10ffff));
  return valido ? String.fromCodePoint(codigo) : undefined;
}

/**
 * Texto de um elemento: seções CDATA como vieram e o texto entre elas com as entidades do XML decodificadas (uma
 * referência inválida fica como veio), espaços colapsados. Nunca lança: é o diagnóstico de uma resposta já defeituosa.
 */
function textoDoElemento(conteudo: string): string | undefined {
  let v = '';
  for (const m of conteudo.matchAll(/<!\[CDATA\[([\s\S]*?)\]\]>|([^<]+)/g)) {
    if (m[1] !== undefined) {
      v += m[1];
      continue;
    }
    v += (m[2] ?? '').replace(
      /&(?:#(\d+)|#x([\da-fA-F]+)|(lt|gt|amp|quot|apos));/g,
      (entidade: string, dec?: string, hex?: string, nome?: string): string => {
        if (dec !== undefined) return caractereDoCodigo(Number(dec)) ?? entidade;
        if (hex !== undefined) return caractereDoCodigo(Number.parseInt(hex, 16)) ?? entidade;
        return ENTIDADES[nome ?? ''] ?? entidade;
      },
    );
  }
  const t = v.replace(/\s+/g, ' ').trim();
  return t === '' ? undefined : t;
}

/**
 * O primeiro `cStat` de uma resposta que não veio no formato esperado (outro elemento de retorno, fora do namespace,
 * sem o grupo do `cStat`), com o `xMotivo` do mesmo grupo: só o que vem logo depois dele, como no leiaute, para nunca
 * juntar o status de um grupo com o motivo de outro. Lê o texto, não o XML, para valer também quando o corpo não é XML
 * bem formado; o conteúdo de cada elemento pode ter texto, CDATA ou os dois, com espaços em volta. Sem `cStat`,
 * `undefined`. Nunca lança e só examina os primeiros 64 KB. Serve para o erro levar a mensagem real da SEFAZ em vez de descartá-la.
 */
export function lerMotivoDaSefaz(corpo: string): MotivoDaSefaz | undefined {
  // Conteúdo de um elemento simples: texto e seções CDATA intercalados, sem outros elementos. A seção CDATA para no
  // primeiro `]]>` e as duas alternativas não começam pelo mesmo caractere: a varredura é linear mesmo numa resposta
  // defeituosa (uma CDATA com `*?` repetida voltava atrás por todas as combinações de seções).
  const conteudo = '((?:[^<]|<!\\[CDATA\\[(?:[^\\]]|\\](?!\\]>))*\\]\\]>)*)';
  // Os atributos param no próximo `<`: um `[^>]*` varreria o resto do corpo a partir de cada tag aberta.
  const el = (tag: string): string => `<(?:[\\w.-]+:)?${tag}(?:\\s[^<>]*)?>${conteudo}</(?:[\\w.-]+:)?${tag}>`;
  const re = new RegExp(`${el('cStat')}(?:\\s*${el('xMotivo')})?`, 'g');
  // Uma rejeição da SEFAZ cabe com folga nos primeiros 64 KB; o limite mantém barato o diagnóstico de qualquer corpo.
  for (const m of corpo.slice(0, LIMITE_DO_MOTIVO).matchAll(re)) {
    const cStat = textoDoElemento(m[1] ?? '');
    if (cStat === undefined) continue;
    const xMotivo = m[2] === undefined ? undefined : textoDoElemento(m[2]);
    return xMotivo === undefined ? { cStat } : { cStat, xMotivo };
  }
  return undefined;
}

/** Gateway sem resposta, serviço indisponível e tempo esgotado no gateway (RFC 9110, 15.6.3 a 15.6.5). */
const SERVICO_FORA: ReadonlySet<number> = new Set([502, 503, 504]);

/** Rastro de uma resposta do web service, mesmo cortada no meio ou escapada dentro de outra página. */
const RASTRO_DA_SEFAZ = /cstat|xmotivo|envelope|soap|portalfiscal|\0/i;

/** Página HTML, com a declaração XML do XHTML ou comentários antes. */
const PAGINA_HTML = /^(?:<\?xml[^<>]*\?>\s*)?(?:<!--(?:[^-]|-(?!->))*-->\s*)*<(?:!doctype\s+html|html)(?=[\s>])/i;

/**
 * A resposta veio só de quem está na frente da SEFAZ (o balanceador, o proxy), e vale como falta de resposta: HTTP 502,
 * 503 ou 504, com o corpo vazio, texto simples ou página HTML, sem rastro do web service. O padrão é `false`: outro
 * status, um `cStat` ou um envelope SOAP, inteiros ou cortados no meio, e qualquer marcação que não seja HTML.
 *
 * Como no tempo esgotado, a SEFAZ pode ter processado o pedido, e a resposta ter se perdido no caminho.
 */
export function semRespostaDaSefaz(status: number, corpo: string): boolean {
  if (!SERVICO_FORA.has(status) || RASTRO_DA_SEFAZ.test(corpo)) return false;
  const texto = corpo.replace(/^\uFEFF/, '').trim();
  return !texto.includes('<') || PAGINA_HTML.test(texto);
}

/** Fault SOAP 1.2 (ou 1.1) da resposta, se houver. */
export function lerSoapFault(envelope: string): SoapFault | undefined {
  if (!/<(?:[\w.-]+:)?Fault[\s>]/.test(envelope)) return undefined;
  const text = (tag: string): string | undefined => {
    const m = new RegExp(`<(?:[\\w.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}>`).exec(envelope);
    return m?.[1]
      ?.replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };
  return { code: text('Value') ?? text('faultcode'), reason: text('Text') ?? text('faultstring') };
}
