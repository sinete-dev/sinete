/**
 * Pedido de evento (cancelamento, carta de correção) e o que o desfecho dele prova. A regra e o caminho são os do
 * `evento.ts` do `@sinete/emissor`, que o tem como interno: saem daqui quando o emissor do CT-e for para lá, na
 * publicação (ADR 0017, decisão 2). `test/eventos-matriz.test.ts` compara as duas tabelas.
 *
 * O evento não passa pelo store, então o emissor não sabe se um pedido é o primeiro ou a repetição de um que a SEFAZ já
 * registrou. Por isso o padrão é `pendente`: `recusado` precisa de uma consulta que respondeu, sem o evento, e de uma
 * recusa que é do próprio pedido (ADR 0010, ajuste 17).
 */

import type { Recusado } from '@sinete/core';
import type { DesfechoEvento } from '@sinete/emissor';
import { semResposta } from '@sinete/emissor';
import codigos from '../data/emissor.json' with { type: 'json' };
import { abortado, causaDaPendencia, conferirSinal } from './comum.ts';

/**
 * O que a consulta diz do evento procurado:
 *
 * - `este`: o evento está registrado, com o conteúdo do pedido;
 * - `outro`: o sequencial da carta de correção está ocupado por outro texto;
 * - `livre`: o CT-e está autorizado, e a consulta não mostra o evento;
 * - `feito`: o CT-e está cancelado, sem o evento de cancelamento legível;
 * - `impedido`: o CT-e está cancelado, e o evento pedido é outro;
 * - `nada`: a consulta foi recusada, com qualquer código, e não disse nada.
 */
export type LeituraDoEvento = 'este' | 'outro' | 'livre' | 'feito' | 'impedido' | 'nada';

/**
 * De que fala a recusa do pedido: do serviço, sem olhar o evento (`servico`), de uma exceção que pode ter vindo depois do
 * registro (`excecao`), de um evento que já existe (`existe`) ou do próprio pedido (`pedido`).
 */
export type ClasseDaRecusa = 'servico' | 'excecao' | 'existe' | 'pedido';

/** O pedido ainda não saiu, ficou sem resposta ou foi recusado. */
export type EstadoDoPedido = 'antes' | 'sem-resposta' | ClasseDaRecusa;

/**
 * A regra dos eventos, num lugar só. No cancelamento, `feito` fica pendente: o CT-e está cancelado, e dizer `recusado` o
 * deixaria válido no sistema de quem usa.
 */
export function decidirEvento(
  pedido: EstadoDoPedido,
  leitura: LeituraDoEvento,
): 'registrado' | 'recusado' | 'enviar' | 'pendente' {
  if (leitura === 'este') return 'registrado';
  if (pedido === 'antes') return leitura === 'livre' ? 'enviar' : leitura === 'impedido' ? 'recusado' : 'pendente';
  const respondeu = leitura === 'livre' || leitura === 'outro' || leitura === 'impedido';
  if (respondeu && pedido === 'pedido') return 'recusado';
  if (leitura !== 'livre' && respondeu && pedido === 'existe') return 'recusado';
  return 'pendente';
}

const existe: ReadonlySet<string> = new Set(codigos.eventoJaRegistrado);
const excecao: ReadonlySet<string> = new Set(codigos.semVeredito);
const servico: ReadonlySet<string> = new Set(codigos.mesmoXmlPodePassar);

function classeDaRecusa(cStat: string): ClasseDaRecusa {
  if (existe.has(cStat)) return 'existe';
  if (excecao.has(cStat)) return 'excecao';
  return servico.has(cStat) ? 'servico' : 'pedido';
}

interface Status {
  readonly cStat: string;
  readonly xMotivo: string;
}

/** A consulta da chave, já lida para o evento procurado. */
export interface ConsultaDoEvento<E, B> {
  readonly leitura: LeituraDoEvento;
  readonly evento?: E | undefined;
  /** Protocolo de autorização do CT-e, para o pedido que não o trouxe. */
  readonly nProt?: string | undefined;
  readonly bruto: B;
}

export interface PedidoDeEvento<E, B, R extends B> {
  /** Nome do método, para o erro do sinal já abortado. */
  readonly operacao: string;
  readonly sinal: AbortSignal | undefined;
  /** Pergunta ao autorizador que recebe o evento. */
  readonly consultar: () => Promise<ConsultaDoEvento<E, B>>;
  /** Sem ele, a consulta vem antes do pedido e o traz. `null`: o evento não leva protocolo. */
  readonly nProt: string | null | undefined;
  readonly enviar: (nProt: string) => Promise<R>;
  /** O evento que a resposta trouxe, quando ela o registrou. */
  readonly eventoDe: (r: R) => E | undefined;
  readonly registrado: (evento: E, recuperado: boolean, bruto: B) => DesfechoEvento<E, B>;
}

function eventoRecusado<E, B>(r: Status & Pick<Recusado, 'dica'>, bruto: B): DesfechoEvento<E, B> {
  const { cStat, xMotivo, dica } = r;
  return { tipo: 'recusado', cStat, xMotivo, ...(dica === undefined ? {} : { dica }), bruto };
}

const indefinido = <E, B>({ cStat, xMotivo }: Status, bruto: B): DesfechoEvento<E, B> => ({
  tipo: 'pendente',
  motivo: 'consulta-indefinida',
  cStat,
  xMotivo,
  bruto,
});

/** Pede o evento e, sem o registro na resposta, decide pela consulta com `decidirEvento`. */
export async function pedirEvento<E, B extends Status & { readonly tipo: string }, R extends B>(
  p: PedidoDeEvento<E, B, R>,
): Promise<DesfechoEvento<E, B>> {
  const { sinal } = p;
  conferirSinal(sinal, p.operacao);
  let nProt = p.nProt ?? '';
  if (p.nProt === undefined) {
    let c: ConsultaDoEvento<E, B>;
    try {
      c = await p.consultar();
    } catch (e) {
      // Abortado antes de o pedido sair: nada foi enviado.
      if (!semResposta(e) || abortado(sinal)) throw e;
      return { tipo: 'pendente', motivo: 'sem-resposta', causa: e };
    }
    const decisao = decidirEvento('antes', c.leitura);
    if (decisao === 'registrado') return p.registrado(c.evento as E, true, c.bruto);
    if (decisao === 'recusado') return eventoRecusado(c.bruto, c.bruto);
    if (decisao === 'pendente' || c.nProt === undefined) return indefinido(c.bruto, c.bruto);
    nProt = c.nProt;
    // A consulta do nProt levou tempo: abortado nela ou logo depois, o pedido não sai.
    conferirSinal(sinal, p.operacao);
  }
  let recusa: (R & Status) | undefined;
  let erro: unknown;
  try {
    const r = await p.enviar(nProt);
    const evento = p.eventoDe(r);
    if (evento !== undefined) return p.registrado(evento, false, r);
    if (r.tipo !== 'recusado') return indefinido(r, r);
    recusa = r;
  } catch (e) {
    if (!semResposta(e)) throw e;
    erro = e;
  }
  const classe = recusa === undefined ? 'sem-resposta' : classeDaRecusa(recusa.cStat);
  // O serviço recusou sem olhar o evento: outra chamada agora não ajuda, e pode gastar o limite de consultas (678).
  if (classe === 'servico' && recusa !== undefined) return indefinido(recusa, recusa);
  const pendente = (causa: unknown, bruto: B | undefined): DesfechoEvento<E, B> => ({
    tipo: 'pendente',
    motivo: 'sem-resposta',
    causa,
    // A recusa do pedido aparece: o emitente precisa ver o que a SEFAZ respondeu.
    ...(recusa === undefined ? {} : { cStat: recusa.cStat, xMotivo: recusa.xMotivo }),
    ...(bruto === undefined ? {} : { bruto }),
  });
  if (abortado(sinal)) return pendente(causaDaPendencia(sinal, erro), recusa);
  let c: ConsultaDoEvento<E, B>;
  try {
    c = await p.consultar();
  } catch (e) {
    // O pedido já saiu: nenhum erro da consulta diz o que houve com ele, nem o de TLS ou de certificado (HTTP 403).
    return pendente(causaDaPendencia(sinal, erro, e), recusa);
  }
  switch (decidirEvento(classe, c.leitura)) {
    case 'registrado':
      return p.registrado(c.evento as E, true, c.bruto);
    case 'recusado':
      return eventoRecusado(recusa as R & Status, classe === 'pedido' ? (recusa as R) : c.bruto);
    default:
      // Cancelado sem o evento legível: quem chama precisa ver o 101 da consulta.
      if (c.leitura === 'feito') return indefinido(c.bruto, c.bruto);
      return recusa === undefined ? pendente(causaDaPendencia(sinal, erro), c.bruto) : indefinido(recusa, c.bruto);
  }
}
