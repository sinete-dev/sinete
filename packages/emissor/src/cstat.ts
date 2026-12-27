/** Leitura de `data/cstat.json`: os códigos que o emissor trata de forma própria em cada documento. */

import tabela from './data/cstat.json' with { type: 'json' };
import type { DesfechoDoPerfil, DesfechoRecusado, TipoDocumento } from './desfecho.ts';
import type { ClasseDaRecusa } from './evento.ts';
import type { RegraDeImpressao } from './impressao.ts';

export interface CodigosDoDocumento {
  /** O documento já existe na SEFAZ (duplicidade, cancelado, denegado, encerrado, na fila): a consulta decide. */
  readonly duplicidade: ReadonlySet<string>;
  /** Recusa que mantém os bytes: a duplicidade e o 999 que a consulta não resolveu, e o lote em processamento. */
  readonly indefinido: ReadonlySet<string>;
  /** Resposta a um pedido de evento que pode já estar registrado: a consulta confirma. */
  readonly eventoJaRegistrado: ReadonlySet<string>;
  /** Exceção no processamento (999): o documento pode ter sido autorizado, e a consulta decide antes do descarte. */
  readonly semVeredito: ReadonlySet<string>;
  /** Recusa do serviço, não da nota (paralisado, erro não catalogado): não barra o reenvio dos mesmos bytes. */
  readonly transitorio: ReadonlySet<string>;
  /**
   * Recusa que pode ser corrigida só no que muda sozinho a cada montagem (data e hora de emissão, código numérico da
   * chave, assinatura, QR Code): a barreira da recusa repetida compara os bytes dela, não o conteúdo.
   */
  readonly campoVolatil: ReadonlySet<string>;
  /** Serviço paralisado (108, 109): falha do autorizador na contingência automática (ADR 0013). */
  readonly paralisado: ReadonlySet<string>;
}

/**
 * Status do evento da NFS-e recuperado pela consulta: a Sefin registra o evento sem código de situação, e o
 * `@sinete/nfse` usa esta convenção no desfecho do registro.
 */
export const eventoRegistradoNfse: { readonly cStat: string; readonly xMotivo: string } = {
  cStat: tabela.nfse.eventoRegistrado.cStat,
  xMotivo: tabela.nfse.eventoRegistrado.xMotivo,
};

/**
 * Códigos da SVC da NF-e (NT 2013.007 v1.03, item 04.7): `desativando` (113) na consulta de status e `desativada` (114)
 * na consulta de status e na autorização.
 */
export const codigosSvc: { readonly desativando: ReadonlySet<string>; readonly desativada: ReadonlySet<string> } = {
  desativando: new Set(tabela.svc.desativando),
  desativada: new Set(tabela.svc.desativada),
};

export function codigosDe(tipo: TipoDocumento): CodigosDoDocumento {
  const t = tabela[tipo];
  return {
    duplicidade: new Set(t.duplicidade),
    indefinido: new Set([...t.duplicidade, ...t.loteEmProcessamento, ...t.semVeredito]),
    eventoJaRegistrado: new Set(t.eventoJaRegistrado),
    semVeredito: new Set(t.semVeredito),
    transitorio: new Set(t.transitorio),
    campoVolatil: new Set(t.campoVolatil),
    paralisado: new Set(t.paralisado),
  };
}

const TRANSITORIOS: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: codigosDe('nfe').transitorio,
  mdfe: codigosDe('mdfe').transitorio,
  nfse: codigosDe('nfse').transitorio,
};

/**
 * A recusa com esse `cStat` é do serviço, não do documento: paralisado (108 e 109), SVC não ativada (114) ou erro não
 * catalogado (999), conforme o documento. O mesmo documento pode ser reenviado depois, sem correção, e o emissor não a
 * conta na barreira da recusa repetida. A lista fica em `data/cstat.json`, com as fontes. A NFC-e usa `'nfe'`.
 */
export function ehTransitorio(tipo: TipoDocumento, cStat: string): boolean {
  return TRANSITORIOS[tipo].has(cStat);
}

interface Impressos {
  /** O papel sai antes de qualquer resposta da SEFAZ (formulário de segurança, EPEC). */
  readonly antes: ReadonlySet<string>;
  /** O papel só sai depois da primeira resposta, pelo `podeImprimir` (NFC-e e MDF-e off-line). */
  readonly depois: ReadonlySet<string>;
  readonly podePassar: ReadonlySet<string>;
  readonly naoJulga: ReadonlySet<string>;
}
const impressosDe = (t: typeof tabela.nfe | typeof tabela.mdfe): Impressos => ({
  antes: new Set<string>(t.impressoSemAutorizacao),
  depois: new Set<string>(t.impressoDepoisDaResposta),
  podePassar: new Set<string>(t.mesmoXmlPodePassar),
  naoJulga: new Set<string>(t.naoJulga),
});
const IMPRESSOS: Readonly<Record<'nfe' | 'mdfe', Impressos>> = {
  nfe: impressosDe(tabela.nfe),
  mdfe: impressosDe(tabela.mdfe),
};

/** Quando o `podeImprimir` é verdadeiro, por documento (`impressao.ts`). */
export const REGRA_DE_IMPRESSAO: Readonly<Record<'nfe' | 'mdfe', RegraDeImpressao>> = {
  nfe: { tpEmis: new Set(tabela.nfe.podeImprimir), naoJulga: IMPRESSOS.nfe.naoJulga },
  mdfe: { tpEmis: new Set(tabela.mdfe.podeImprimir), naoJulga: IMPRESSOS.mdfe.naoJulga },
};

/** Recusa de um cancelamento da NFS-e que diz que o próprio evento pedido já existe (E0802). */
export const eventoNfseExiste: ReadonlySet<string> = new Set(tabela.nfse.eventoExiste);
/** Eventos que impedem o cancelamento da NFS-e, e explicam a E0840 quando ela não é do próprio cancelamento. */
export const impedemCancelamentoNfse: readonly string[] = tabela.nfse.impedemCancelamento;

/** Recusas que o mesmo XML vence depois, por documento (`docs/adr/0010-caminhos-que-apagam.md`, grupo S). */
const PODE_PASSAR: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: IMPRESSOS.nfe.podePassar,
  mdfe: IMPRESSOS.mdfe.podePassar,
  nfse: new Set(tabela.nfse.mesmoXmlPodePassar),
};

/**
 * A resposta depende da hora do processamento ou da situação do emitente nela (228, 704, certificado da assinatura
 * vencido): o reenvio pode cair nela, e o primeiro envio, não. Aqui só decide o motivo do aviso (`docs/adr/0010-caminhos-que-apagam.md`, grupo M).
 */
const MUDA_COM_O_MOMENTO: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: new Set(tabela.nfe.mudaComOMomento),
  mdfe: new Set(tabela.mdfe.mudaComOMomento),
  nfse: new Set(tabela.nfse.mudaComOMomento),
};

/**
 * A consulta do recibo foi recusada sem dizer nada da nota (lote não localizado, serviço paralisado): o lote foi
 * recebido (103), e a nota pode estar autorizada. Só na NF-e, a única com lote assíncrono.
 */
export const recusaDoRecibo: ReadonlySet<string> = new Set(tabela.nfe.recusaDoRecibo);

/**
 * A primeira resposta aos bytes é uma recusa. O destino depende de o papel já ter saído (ADR 0010, ajustes 9 e 18), e o
 * `tpEmis` é o 35º dígito da chave:
 *
 * - formulário de segurança e EPEC: o papel já circula com esta chave. A recusa que o mesmo XML pode vencer depois
 *   (serviço, certificado de quem transmite, emitente ainda não habilitado) vira pendência, para a retomada mandar o
 *   mesmo XML. A que pede correção segue recusada: o Ajuste SINIEF manda gerar o arquivo de novo com o mesmo número.
 * - NFC-e e MDF-e off-line: o papel ainda não saiu, porque quem manda imprimir é o `podeImprimir` desta resposta. Sem
 *   envio anterior, a recusa é o veredito, e o número está livre. Só a que não julga o documento vira pendência.
 * - os outros: ninguém tem o papel, e o desfecho fica como veio.
 *
 * No reenvio, a recusa já chega decidida por `manterReenviado`.
 */
export function manterImpresso<P, B>(tipo: 'nfe' | 'mdfe', d: DesfechoDoPerfil<P, B>): DesfechoDoPerfil<P, B> {
  if (d.tipo !== 'recusado') return d;
  const { antes, depois, podePassar, naoJulga } = IMPRESSOS[tipo];
  const tpEmis = d.id.charAt(34);
  const fica = (antes.has(tpEmis) && podePassar.has(d.cStat)) || (depois.has(tpEmis) && naoJulga.has(d.cStat));
  return fica ? pendenteDaRecusa(d, false) : d;
}

/**
 * De que fala a recusa de um pedido de evento (`decidirEvento`). A do serviço ou da transmissão (paralisado, consumo
 * indevido, certificado de quem transmite) não diz nada de um pedido anterior, que pode ter registrado o evento.
 * `existe` são os códigos que dizem que o evento já existe ou que o documento já está na situação que ele pede.
 */
export function classeDaRecusa(tipo: TipoDocumento, cStat: string, existe: ReadonlySet<string>): ClasseDaRecusa {
  if (existe.has(cStat)) return 'existe';
  if (SEM_VEREDITO[tipo].has(cStat)) return 'excecao';
  return PODE_PASSAR[tipo].has(cStat) ? 'servico' : 'pedido';
}

/** Recusas que dizem que o evento do MDF-e já existe: a duplicidade (631) e a situação que ele pede (218, 609). */
export function eventoMdfeExiste(tpEvento: string): ReadonlySet<string> {
  const jaFeito = (tabela.mdfe.eventoJaFeito as Readonly<Record<string, string>>)[tpEvento];
  return new Set([...tabela.mdfe.eventoJaRegistrado, ...(jaFeito === undefined ? [] : [jaFeito])]);
}

/**
 * A regra só olha o próprio documento: todo envio destes bytes recebe a mesma recusa. Um código fora daqui, inclusive o
 * que ninguém conhece, não prova nada do envio anterior (`docs/adr/0010-caminhos-que-apagam.md`, grupo C).
 */
const DO_CONTEUDO: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: new Set(Object.keys(tabela.nfe.doConteudo)),
  mdfe: new Set(Object.keys(tabela.mdfe.doConteudo)),
  nfse: new Set(Object.keys(tabela.nfse.doConteudo)),
};

/**
 * O reenvio dos mesmos bytes voltou recusado, e um envio anterior ficou sem veredito: a SEFAZ ainda pode autorizar o
 * documento, mesmo com a consulta entre os dois dizendo que não consta. Só a recusa do conteúdo libera o número, porque
 * o envio anterior recebe a mesma. Com qualquer outra os bytes ficam, em qualquer `tpEmis`, e a retomada consulta de novo
 * (ADR 0010, ajuste 16). Nenhum prazo prova que o envio anterior se perdeu, e quem libera o número é uma pessoa.
 * `codigos` são os da resposta: a Sefin manda uma lista, e todos precisam ser do conteúdo. O desfecho leva o que prende o
 * número, se algum prende.
 */
export function manterReenviado<P, B>(
  tipo: TipoDocumento,
  d: DesfechoDoPerfil<P, B>,
  codigos: readonly RecusaDaLista[] = [],
): DesfechoDoPerfil<P, B> {
  if (d.tipo !== 'recusado') return d;
  const seguram = [{ codigo: d.cStat, descricao: d.xMotivo }, ...codigos].filter(
    (c) => !DO_CONTEUDO[tipo].has(c.codigo),
  );
  // O código que prende o número vai na frente do que passa sozinho: é ele que pede uma pessoa (`numeroPreso`).
  const quem = seguram.find((c) => !podePassarDepois(tipo, c.codigo)) ?? seguram[0];
  return quem === undefined ? d : pendenteDaRecusa({ ...d, cStat: quem.codigo, xMotivo: quem.descricao });
}

/** Um erro da lista que a Sefin devolve. */
export interface RecusaDaLista {
  readonly codigo: string;
  readonly descricao: string;
}

/**
 * O código diz que a SEFAZ tem o documento, ou o tem na fila, e a consulta não o achou: ninguém decidiu. `recusado`
 * liberaria o número de um documento que existe, então o desfecho é `pendente`, com os bytes guardados.
 */
export function manterIndefinido<P, B>(
  indefinido: ReadonlySet<string>,
  d: DesfechoDoPerfil<P, B>,
): DesfechoDoPerfil<P, B> {
  return d.tipo === 'recusado' && indefinido.has(d.cStat) ? pendenteDaRecusa(d) : d;
}

const SEM_VEREDITO: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: codigosDe('nfe').semVeredito,
  mdfe: codigosDe('mdfe').semVeredito,
  nfse: codigosDe('nfse').semVeredito,
};

const INDEFINIDOS: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: codigosDe('nfe').indefinido,
  mdfe: codigosDe('mdfe').indefinido,
  nfse: codigosDe('nfse').indefinido,
};

const NAO_PASSA_SOZINHA: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: new Set(tabela.nfe.naoPassaSozinha),
  mdfe: new Set(tabela.mdfe.naoPassaSozinha),
  nfse: new Set(tabela.nfse.naoPassaSozinha),
};

/** A recusa que esperar, ou regularizar o emitente, pode resolver: a retomada só avisa pelo limite de tentativas. */
function podePassarDepois(tipo: TipoDocumento, cStat: string): boolean {
  if (INDEFINIDOS[tipo].has(cStat)) return true;
  const conhecida = PODE_PASSAR[tipo].has(cStat) || MUDA_COM_O_MOMENTO[tipo].has(cStat);
  return conhecida && !NAO_PASSA_SOZINHA[tipo].has(cStat);
}

/**
 * Esta resposta prende o número até uma pessoa decidir? O 999 ao documento (no envio, com a consulta dizendo que ele não
 * consta, ou no recibo), e toda recusa do reenvio que não libera o número nem passa sozinha.
 */
export function numeroPreso(tipo: TipoDocumento, d: DesfechoDoPerfil): '999-repetido' | 'reenvio-recusado' | undefined {
  if (d.tipo !== 'pendente' || d.cStat === undefined) return undefined;
  const doRecibo = d.motivo === 'lote-em-processamento';
  if (d.naoConsta !== true && !doRecibo) return undefined;
  // O CT-e usa a retomada com um perfil próprio, fora destas tabelas.
  if (!(tipo in SEM_VEREDITO)) return undefined;
  if (SEM_VEREDITO[tipo].has(d.cStat)) return '999-repetido';
  const preso = doRecibo ? NAO_PASSA_SOZINHA[tipo].has(d.cStat) : !podePassarDepois(tipo, d.cStat);
  return preso ? 'reenvio-recusado' : undefined;
}

function pendenteDaRecusa<P, B>(d: DesfechoRecusado<B>, naoConsta = true): DesfechoDoPerfil<P, B> {
  const { documento, id, cStat, xMotivo, bruto } = d;
  return {
    documento,
    tipo: 'pendente',
    id,
    motivo: 'consulta-indefinida',
    cStat,
    xMotivo,
    ...(naoConsta ? { naoConsta } : {}),
    bruto,
  };
}

/** Respostas que não são rejeição do documento: serviço paralisado e lote em processamento, em todo documento. */
const NAO_CONTAM: ReadonlySet<string> = new Set([
  ...tabela.nfe.paralisado,
  ...tabela.mdfe.paralisado,
  ...tabela.nfe.loteEmProcessamento,
  ...tabela.mdfe.loteEmProcessamento,
]);

/**
 * A SEFAZ respondeu com uma rejeição e os bytes ficaram: a mesma rejeição repetida conta para o consumo indevido, seja
 * qual for o desfecho (pendente, divergente ou a duplicidade que a consulta não resolveu). O serviço paralisado (108 e
 * 109) não conta, para a retomada voltar logo que ele voltar, nem o lote em processamento.
 */
export function rejeicaoComBytes<P, B>(d: DesfechoDoPerfil<P, B>): { cStat: string; xMotivo: string } | undefined {
  if (d.tipo !== 'pendente' && d.tipo !== 'divergente' && d.tipo !== 'recusado') return undefined;
  if (d.cStat === undefined || NAO_CONTAM.has(d.cStat)) return undefined;
  return { cStat: d.cStat, xMotivo: d.xMotivo ?? '' };
}

const PASSA_COM_O_TEMPO: Readonly<Partial<Record<TipoDocumento, ReadonlySet<string>>>> = {
  nfe: new Set(tabela.nfe.passaComOTempo),
  mdfe: new Set(tabela.mdfe.passaComOTempo),
  nfse: new Set(tabela.nfse.passaComOTempo),
};

/** A rejeição passa sozinha em até uma hora (656, 703, 999): uma só não justifica espaçar a retomada. */
export function passaComOTempo(tipo: TipoDocumento, cStat: string): boolean {
  return PASSA_COM_O_TEMPO[tipo]?.has(cStat) === true;
}
