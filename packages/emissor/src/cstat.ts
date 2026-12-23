/** Leitura de `data/cstat.json`: os códigos que o emissor trata de forma própria em cada documento. */

import tabela from './data/cstat.json' with { type: 'json' };
import type { Desfecho, TipoDocumento } from './desfecho.ts';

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

const IMPRESSOS = {
  nfe: { tpEmis: new Set(tabela.nfe.impressoSemAutorizacao), podePassar: new Set(tabela.nfe.mesmoXmlPodePassar) },
  mdfe: { tpEmis: new Set(tabela.mdfe.impressoSemAutorizacao), podePassar: new Set(tabela.mdfe.mesmoXmlPodePassar) },
} as const;

/** Recusa de um cancelamento da NFS-e que diz que o próprio evento pedido já existe (E0802). */
export const eventoNfseExiste: ReadonlySet<string> = new Set(tabela.nfse.eventoExiste);

/** Recusas que o mesmo XML vence depois, por documento (`docs/adr/0010-caminhos-que-apagam.md`, grupo S). */
const PODE_PASSAR: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: IMPRESSOS.nfe.podePassar,
  mdfe: IMPRESSOS.mdfe.podePassar,
  nfse: new Set(tabela.nfse.mesmoXmlPodePassar),
};

/**
 * A consulta do recibo foi recusada sem dizer nada da nota (lote não localizado, serviço paralisado): o lote foi
 * recebido (103), e a nota pode estar autorizada. Só na NF-e, a única com lote assíncrono.
 */
export const recusaDoRecibo: ReadonlySet<string> = new Set(tabela.nfe.recusaDoRecibo);

/**
 * O `tpEmis` da chave (35º dígito) é de documento impresso antes da autorização: o papel já circula, e o "não consta" da
 * consulta é o esperado até a transmissão. Na NFS-e não há esse caso.
 */
export const impressoSemAutorizacao = (tipo: TipoDocumento, chave: string): boolean =>
  (tipo === 'nfe' || tipo === 'mdfe') && IMPRESSOS[tipo].tpEmis.has(chave.charAt(34));

/**
 * O documento impresso antes da autorização (NFC-e e MDF-e off-line, formulário de segurança, EPEC) já circula com a
 * chave dos bytes gravados. A recusa que o mesmo XML pode vencer depois (serviço paralisado, certificado de quem
 * transmite, emitente ainda não habilitado, MDF-e anterior aberto) vira pendência, com os bytes no store, para a
 * retomada mandar o mesmo XML (ADR 0010, ajuste 9). A que pede correção do documento segue recusada: o Ajuste SINIEF
 * manda gerar o arquivo de novo com o mesmo número. Nos outros `tpEmis` ninguém tem o papel, e o desfecho fica como
 * veio. O `tpEmis` é o 35º dígito da chave.
 */
export function manterImpresso<P, B>(tipo: 'nfe' | 'mdfe', d: Desfecho<P, B>): Desfecho<P, B> {
  if (d.tipo !== 'recusado') return d;
  const { tpEmis, podePassar } = IMPRESSOS[tipo];
  return tpEmis.has(d.id.charAt(34)) && podePassar.has(d.cStat) ? pendenteDaRecusa(d, false) : d;
}

/**
 * A consulta da chave foi recusada pelo serviço (paralisado, consumo indevido, certificado de quem transmite): ela não
 * diz se o evento está registrado, e o pedido recusado por duplicidade ou exceção continua sem resposta.
 */
export function consultaSemResposta(
  tipo: 'nfe' | 'mdfe',
  c: { readonly tipo: string; readonly cStat: string },
): boolean {
  return c.tipo === 'recusado' && IMPRESSOS[tipo].podePassar.has(c.cStat);
}

/**
 * O reenvio dos mesmos bytes voltou com uma recusa que não diz nada do envio anterior: quando este ficou sem resposta, a
 * SEFAZ ainda pode autorizar o documento, mesmo com a consulta entre os dois dizendo que não consta. Em qualquer
 * `tpEmis`, os bytes ficam, e a retomada consulta de novo (ADR 0010, ajustes 12 e 13). Vale também para o 114 (SVC
 * desativada) e a E0046: nenhum prazo prova que o envio anterior se perdeu, e quem libera o número é uma pessoa.
 * `codigos` são os da resposta: a Sefin manda uma lista.
 */
export function manterReenviado<P, B>(
  tipo: TipoDocumento,
  d: Desfecho<P, B>,
  codigos: readonly RecusaDaLista[] = [],
): Desfecho<P, B> {
  if (d.tipo !== 'recusado') return d;
  const segura = (c: string): boolean => PODE_PASSAR[tipo].has(c);
  if (segura(d.cStat)) return pendenteDaRecusa(d);
  const outro = codigos.find((c) => segura(c.codigo));
  return outro === undefined ? d : pendenteDaRecusa({ ...d, cStat: outro.codigo, xMotivo: outro.descricao });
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
export function manterIndefinido<P, B>(indefinido: ReadonlySet<string>, d: Desfecho<P, B>): Desfecho<P, B> {
  return d.tipo === 'recusado' && indefinido.has(d.cStat) ? pendenteDaRecusa(d) : d;
}

const SEM_VEREDITO: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: codigosDe('nfe').semVeredito,
  mdfe: codigosDe('mdfe').semVeredito,
  nfse: codigosDe('nfse').semVeredito,
};

const NAO_PASSA_SOZINHA: Readonly<Record<TipoDocumento, ReadonlySet<string>>> = {
  nfe: new Set(tabela.nfe.naoPassaSozinha),
  mdfe: new Set(tabela.mdfe.naoPassaSozinha),
  nfse: new Set(tabela.nfse.naoPassaSozinha),
};

/**
 * Esta resposta prende o número até uma pessoa decidir? O 999 ao documento (no envio, com a consulta dizendo que ele não
 * consta, ou no recibo), e a recusa do reenvio que esperar não resolve (114, E0046).
 */
export function numeroPreso(tipo: TipoDocumento, d: Desfecho): '999-repetido' | 'reenvio-recusado' | undefined {
  if (d.tipo !== 'pendente' || d.cStat === undefined) return undefined;
  const doRecibo = d.motivo === 'lote-em-processamento';
  if (d.naoConsta !== true && !doRecibo) return undefined;
  if (SEM_VEREDITO[tipo]?.has(d.cStat) === true) return '999-repetido';
  return NAO_PASSA_SOZINHA[tipo]?.has(d.cStat) === true ? 'reenvio-recusado' : undefined;
}

function pendenteDaRecusa<P, B>(d: Extract<Desfecho<P, B>, { tipo: 'recusado' }>, naoConsta = true): Desfecho<P, B> {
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
export function rejeicaoComBytes<P, B>(d: Desfecho<P, B>): { cStat: string; xMotivo: string } | undefined {
  if (d.tipo !== 'pendente' && d.tipo !== 'divergente' && d.tipo !== 'recusado') return undefined;
  if (d.cStat === undefined || NAO_CONTAM.has(d.cStat)) return undefined;
  return { cStat: d.cStat, xMotivo: d.xMotivo ?? '' };
}

const NA_FILA: ReadonlySet<string> = new Set([...tabela.nfe.loteEmProcessamento, ...tabela.mdfe.loteEmProcessamento]);

/** Lote recebido ou em processamento (103, 105): não é rejeição, e a retomada não espaça por causa dele. */
export const loteNaFila = (cStat: string): boolean => NA_FILA.has(cStat);

/** Autorizado, sem o `digVal` que prova que é destes bytes. */
const AUTORIZADO: ReadonlySet<string> = new Set(['100', '150']);

/** O CT-e roda este emissor com um tipo que não está aqui: ele não tem `descartar`. */
const DUPLICIDADE: Readonly<Partial<Record<TipoDocumento, ReadonlySet<string>>>> = {
  nfe: codigosDe('nfe').duplicidade,
  mdfe: codigosDe('mdfe').duplicidade,
  nfse: codigosDe('nfse').duplicidade,
};

/**
 * Com esta resposta ao envio, a SEFAZ tem o documento ou o tem na fila: o autorizado sem prova, a duplicidade e o lote.
 * O "não consta" da consulta não basta para o `descartar` apagar. A recusa da consulta do recibo não entra pelo código,
 * que também sai no envio (656, 280): quem lembra o lote é o recibo, com o 103.
 */
export const podeEstarNaSefaz = (tipo: TipoDocumento, cStat: string): boolean =>
  AUTORIZADO.has(cStat) || DUPLICIDADE[tipo]?.has(cStat) === true || NA_FILA.has(cStat);

/** Uma resposta de que a SEFAZ tem o documento, ou o recebeu num lote. Não vence: só um veredito a encerra. */
export interface ProvaNaSefaz {
  readonly cStat: string;
  readonly xMotivo: string;
  /**
   * Os recibos dos lotes sem resultado, todos eles: a consulta de cada um pode dar o veredito. Sem o campo num lote, há
   * algum sem recibo conhecido, e só a consulta da chave decide.
   */
  readonly recibos?: readonly string[];
}

/** O que uma chamada viu a SEFAZ dizer do documento, antes da consulta e do reenvio. */
export interface VistoNaSefaz {
  resposta?: ProvaNaSefaz;
}

/**
 * Das duas provas de que a SEFAZ tem o documento, a que fica. A duplicidade vale mais que o lote. Dois lotes somam os
 * recibos, porque qualquer um deles ainda pode autorizar o documento.
 */
export function provaQueFica<A extends { readonly cStat: string; readonly recibos?: readonly string[] }>(
  antiga: A | undefined,
  nova: A | undefined,
): A | undefined {
  if (antiga === undefined || nova === undefined) return nova ?? antiga;
  if (!loteNaFila(nova.cStat)) return nova;
  if (!loteNaFila(antiga.cStat)) return antiga;
  const { recibos: _, ...lote } = nova;
  if (antiga.recibos === undefined || nova.recibos === undefined) return lote as A;
  return { ...lote, recibos: [...new Set([...antiga.recibos, ...nova.recibos])] } as unknown as A;
}

/** Um lote recebido: a SEFAZ tem o documento na fila, e ninguém sabe o resultado. */
export const loteRecebido = (nRec: string): ProvaNaSefaz => ({
  cStat: '103',
  xMotivo: 'Lote recebido, sem o resultado',
  recibos: [nRec],
});

/** Uma resposta ao envio que não deu para ler (sem recibo, sem protocolo) vale como lote sem recibo conhecido. */
export const respostaIlegivel: ProvaNaSefaz = {
  cStat: '103',
  xMotivo: 'Resposta ao envio que não deu para ler: o documento pode ter sido recebido',
};

/** Leva no pendente o que a chamada viu, com o que o desfecho de dentro, do reenvio, já traz. */
export function comVisto<P, B>(d: Desfecho<P, B>, { resposta }: VistoNaSefaz): Desfecho<P, B> {
  if (d.tipo !== 'pendente') return d;
  const fica = provaQueFica<ProvaNaSefaz>(resposta, d.podeConstar);
  if (fica === undefined) return d;
  const { cStat, xMotivo, recibos } = fica;
  return { ...d, podeConstar: { cStat, xMotivo, ...(recibos === undefined ? {} : { recibos }) } };
}

/** O que lembrar de um desfecho que deixou os bytes: a rejeição, e a resposta de que a SEFAZ tem o documento. */
export interface Lembranca {
  readonly cStat: string;
  readonly xMotivo: string;
  /** A resposta de que a SEFAZ tem o documento ou o tem na fila. A rejeição que veio depois não a desmente. */
  readonly prova?: ProvaNaSefaz;
}

export function respostaALembrar<P, B>(tipo: TipoDocumento, d: Desfecho<P, B>): Lembranca | undefined {
  // A consulta da chave também responde que o lote está na fila, ou que o documento existe sem provar que é este.
  const daResposta =
    (d.tipo === 'pendente' || d.tipo === 'divergente') && d.cStat !== undefined && podeEstarNaSefaz(tipo, d.cStat)
      ? { cStat: d.cStat, xMotivo: d.xMotivo ?? '' }
      : undefined;
  const prova = (d.tipo === 'pendente' ? d.podeConstar : undefined) ?? daResposta;
  const lembrar = rejeicaoComBytes(d) ?? prova;
  if (lembrar === undefined) return undefined;
  const { cStat, xMotivo } = lembrar;
  return { cStat, xMotivo, ...(prova === undefined ? {} : { prova }) };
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
