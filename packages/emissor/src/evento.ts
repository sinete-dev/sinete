/**
 * Pedido de evento (cancelamento, carta de correção, encerramento) e o que o desfecho dele prova. Uso interno dos
 * subpaths de documento.
 *
 * O evento não passa pelo store, então o emissor não sabe se um pedido é o primeiro ou a repetição de um que a SEFAZ já
 * registrou. Por isso o padrão é `pendente`: `recusado` precisa de uma consulta que respondeu, sem o evento, e de uma
 * recusa que é do próprio pedido (ADR 0010, ajuste 17).
 */

import type { DicaRejeicao } from '@sinete/core';
import type { DesfechoEvento } from './desfecho.ts';
import { abortado, causaDaPendencia, conferirSinal, falhaSemResposta } from './sinal.ts';

/** `cStat` e `xMotivo` do retorno de um evento (`retEvento`, `retEventoMDFe`), o primeiro de cada. */
export function statusDoRetorno(retorno: string): { readonly cStat: string; readonly xMotivo: string } {
  const texto = (tag: string): string => new RegExp(`<(?:\\w+:)?${tag}>([^<]*)</`).exec(retorno)?.[1]?.trim() ?? '';
  return { cStat: texto('cStat'), xMotivo: texto('xMotivo') };
}

export function eventoRegistrado<E, B>(
  evento: E,
  procEvento: string,
  status: { readonly cStat: string; readonly xMotivo: string },
  recuperado: boolean,
  bruto: B,
): DesfechoEvento<E, B> {
  return { tipo: 'registrado', cStat: status.cStat, xMotivo: status.xMotivo, evento, procEvento, recuperado, bruto };
}

export function eventoRecusado<E, B>(
  r: { readonly cStat: string; readonly xMotivo: string; readonly dica?: DicaRejeicao },
  bruto: B,
): DesfechoEvento<E, B> {
  return {
    tipo: 'recusado',
    cStat: r.cStat,
    xMotivo: r.xMotivo,
    ...(r.dica === undefined ? {} : { dica: r.dica }),
    bruto,
  };
}

/**
 * O que a consulta diz do evento procurado:
 *
 * - `este`: o evento está registrado, com o conteúdo do pedido;
 * - `outro`: o lugar dele está ocupado (a sequência da CC-e com outro texto, o encerramento em outro município);
 * - `livre`: o documento aceita o evento, e a consulta não o mostra;
 * - `feito`: o documento já está na situação que o evento pede, sem o evento legível;
 * - `impedido`: o documento está noutra situação, em que o evento não cabe;
 * - `nada`: a consulta foi recusada, com qualquer código, e não disse nada.
 */
export type LeituraDoEvento = 'este' | 'outro' | 'livre' | 'feito' | 'impedido' | 'nada';

/**
 * De que fala a recusa do pedido: do serviço, sem olhar o evento (`servico`), de uma exceção que pode ter vindo depois do
 * registro (`excecao`), de um evento que já existe (`existe`) ou do próprio pedido (`pedido`). `repetido` é o 573 da CC-e:
 * a sequência pedida está registrada, qualquer que seja a situação da nota.
 */
export type ClasseDaRecusa = 'servico' | 'excecao' | 'existe' | 'repetido' | 'pedido';

/** O pedido ainda não saiu, ficou sem resposta ou foi recusado. */
export type EstadoDoPedido = 'antes' | 'sem-resposta' | ClasseDaRecusa;

/**
 * A regra dos eventos, num lugar só. `feitoEncerra` é o do encerramento do MDF-e: encerrado, com ou sem o evento
 * legível, nenhum pedido muda mais nada. A exceção é o pedido sem resposta ou com 999: ele mesmo pode ter encerrado, e a
 * repetição traz o evento ou a recusa. No cancelamento, `feito` fica pendente: a nota está cancelada, e dizer `recusado`
 * a deixaria válida no sistema de quem usa.
 */
export function decidirEvento(
  pedido: EstadoDoPedido,
  leitura: LeituraDoEvento,
  feitoEncerra = false,
): 'registrado' | 'recusado' | 'enviar' | 'pendente' {
  if (leitura === 'este') return 'registrado';
  if (leitura === 'feito' && feitoEncerra && pedido !== 'sem-resposta' && pedido !== 'excecao') return 'recusado';
  if (pedido === 'antes') return leitura === 'livre' ? 'enviar' : leitura === 'impedido' ? 'recusado' : 'pendente';
  const respondeu = leitura === 'livre' || leitura === 'outro' || leitura === 'impedido';
  if (respondeu && pedido === 'pedido') return 'recusado';
  if (leitura !== 'livre' && respondeu && pedido === 'existe') return 'recusado';
  // A situação da nota não diz de quem é a sequência: só o texto registrado nela diz.
  if (leitura === 'outro' && pedido === 'repetido') return 'recusado';
  return 'pendente';
}

interface Status {
  readonly cStat: string;
  readonly xMotivo: string;
}

interface Recusa extends Status {
  readonly tipo: 'recusado';
  readonly dica?: DicaRejeicao;
}

/** A consulta da chave, já lida para o evento procurado. */
export interface ConsultaDoEvento<E, B> {
  readonly leitura: LeituraDoEvento;
  readonly evento?: E | undefined;
  /** Protocolo de autorização do documento, para o pedido que não o trouxe. */
  readonly nProt?: string | undefined;
  readonly bruto: B;
}

export interface PedidoDeEvento<E, B, R extends B> {
  /** Nome do método, para o erro do sinal já abortado. */
  readonly operacao: string;
  readonly sinal: AbortSignal | undefined;
  /** Pergunta ao autorizador que recebe o evento. */
  readonly consultar: () => Promise<ConsultaDoEvento<E, B>>;
  /** Sem ele, a consulta vem antes do pedido e o traz. `null`: o evento não leva protocolo, ou quem chama já o tem. */
  readonly nProt: string | null | undefined;
  readonly enviar: (nProt: string) => Promise<R>;
  /** O evento que a resposta trouxe, quando ela o registrou. */
  readonly eventoDe: (r: R) => E | undefined;
  readonly classe: (cStat: string) => ClasseDaRecusa;
  readonly registrado: (evento: E, recuperado: boolean, bruto: B) => DesfechoEvento<E, B>;
  readonly feitoEncerra?: boolean;
}

/** Pede o evento e, sem o registro na resposta, decide pela consulta com `decidirEvento`. */
export async function pedirEvento<E, B extends Status & { readonly tipo: string }, R extends B>(
  p: PedidoDeEvento<E, B, R>,
): Promise<DesfechoEvento<E, B>> {
  const { sinal, feitoEncerra } = p;
  const indefinido = (s: Status, bruto: B): DesfechoEvento<E, B> => ({
    tipo: 'pendente',
    motivo: 'consulta-indefinida',
    cStat: s.cStat,
    xMotivo: s.xMotivo,
    bruto,
  });
  conferirSinal(sinal, p.operacao);
  let nProt = p.nProt ?? '';
  if (p.nProt === undefined) {
    let c: ConsultaDoEvento<E, B>;
    try {
      c = await p.consultar();
    } catch (e) {
      const f = falhaSemResposta(e, sinal);
      if (f === undefined) throw e;
      // Abortado antes de o pedido sair: nada foi enviado.
      if (abortado(sinal)) throw f;
      return { tipo: 'pendente', motivo: 'sem-resposta', causa: f };
    }
    // O documento noutra situação, mas com o protocolo à mão, ainda vai para a SEFAZ recusar.
    const leitura = c.leitura === 'impedido' && c.nProt !== undefined ? 'livre' : c.leitura;
    const decisao = decidirEvento('antes', leitura, feitoEncerra);
    if (decisao === 'registrado') return p.registrado(c.evento as E, true, c.bruto);
    if (decisao === 'recusado') return eventoRecusado(c.bruto, c.bruto);
    if (decisao === 'pendente' || c.nProt === undefined) return indefinido(c.bruto, c.bruto);
    nProt = c.nProt;
    // A consulta do nProt levou tempo: abortado nela ou logo depois, o pedido não sai.
    conferirSinal(sinal, p.operacao);
  }
  let falha: { readonly erro: unknown } | (R & Recusa);
  try {
    const r = await p.enviar(nProt);
    const evento = p.eventoDe(r);
    if (evento !== undefined) return p.registrado(evento, false, r);
    if (r.tipo !== 'recusado') return indefinido(r, r);
    falha = r as R & Recusa;
  } catch (e) {
    const f = falhaSemResposta(e, sinal);
    if (f === undefined) throw e;
    falha = { erro: f };
  }
  const recusa = 'erro' in falha ? undefined : falha;
  const erro = 'erro' in falha ? falha.erro : undefined;
  const classe = recusa === undefined ? 'sem-resposta' : p.classe(recusa.cStat);
  // O serviço recusou sem olhar o evento: outra chamada agora não ajuda, e pode gastar o limite de consultas.
  if (classe === 'servico' && recusa !== undefined) return indefinido(recusa, recusa);
  const semResposta = (causa: unknown, bruto: B | undefined): DesfechoEvento<E, B> => ({
    tipo: 'pendente',
    motivo: 'sem-resposta',
    causa,
    // A recusa do pedido aparece: o emitente precisa ver o que a SEFAZ respondeu.
    ...(recusa === undefined ? {} : { cStat: recusa.cStat, xMotivo: recusa.xMotivo }),
    ...(bruto === undefined ? {} : { bruto }),
  });
  if (abortado(sinal)) return semResposta(causaDaPendencia(sinal), recusa);
  let c: ConsultaDoEvento<E, B>;
  try {
    c = await p.consultar();
  } catch (e) {
    // O pedido já saiu: nenhum erro da consulta diz o que houve com ele, nem o de TLS ou de certificado (HTTP 403).
    return semResposta(causaDaPendencia(sinal, erro, falhaSemResposta(e, sinal) ?? e), recusa);
  }
  switch (decidirEvento(classe, c.leitura, feitoEncerra)) {
    case 'registrado':
      return p.registrado(c.evento as E, true, c.bruto);
    case 'recusado':
      // Já na situação pedida: quem diz isso é a consulta, e não a recusa.
      return recusa === undefined || c.leitura === 'feito'
        ? eventoRecusado(c.bruto, c.bruto)
        : eventoRecusado(recusa, classe === 'pedido' ? recusa : c.bruto);
    default:
      if (recusa === undefined) return semResposta(causaDaPendencia(sinal, erro), c.bruto);
      return c.leitura === 'feito' ? indefinido(c.bruto, c.bruto) : indefinido(recusa, c.bruto);
  }
}
