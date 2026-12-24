/**
 * `@sinete/cte/emissor`: o emissor de CT-e (`criarEmissorCte`), sobre o motor do `@sinete/emissor`. Vai para
 * `@sinete/emissor/cte` na publicação do CT-e (ADR 0017).
 *
 * Grava os bytes assinados antes do envio, trava o documento entre processos e retoma sempre com os mesmos bytes. O
 * cancelamento e a carta de correção que ficam sem resposta são confirmados pela consulta da chave.
 */

import { ErroDeConfiguracao, tpAmbDoAmbiente } from '@sinete/core';
import { elementosFilhos, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import type { ContingenciaOpcoes, DesfechoEvento, Emissor, EmissorOpcoes, EnvioOpcoes } from '@sinete/emissor';
import { criarEmissor } from '@sinete/emissor/perfil';
import type { CriarTransporteOpcoes, Transporte } from '@sinete/transport';
import { criarTransporte, politicaDeHostsPermitidos } from '@sinete/transport';
import { CTE_NS } from '../build/build.ts';
import { cteHostsDoAmbiente } from '../endpoints.ts';
import type {
  ClienteCte,
  EventoRegistradoCte,
  ProtocoloCte,
  ResultadoConsulta,
  ResultadoEventoCte,
} from '../services/cliente.ts';
import type { CancelarCte, CartaCorrecaoCte } from '../services/eventos.ts';
import type { EventoProcuradoCte } from '../services/recuperar.ts';
import { recuperarEventoRegistrado } from '../services/recuperar.ts';
import { DESATIVANDO_MS } from './contingencia.ts';
import type { ConsultaDoEvento } from './evento.ts';
import { pedirEvento } from './evento.ts';
import type { BrutoCte, EntradaCte, PerfilCteOpcoes } from './perfil.ts';
import { perfilCte } from './perfil.ts';

export type { BrutoCte, DesfechoCte, EntradaCte, MontagemCte, PerfilCteOpcoes } from './perfil.ts';
export { ehTransitorioCte, perfilCte } from './perfil.ts';

/** Desfecho de um evento do CT-e: o registro, ou a consulta que o recuperou. */
export type DesfechoEventoCte = DesfechoEvento<EventoRegistradoCte, ResultadoEventoCte | ResultadoConsulta>;

export interface EmissorCteOpcoes extends Omit<EmissorOpcoes<ProtocoloCte, BrutoCte>, 'contingencia'>, PerfilCteOpcoes {
  /**
   * Contingência automática (ADR 0013), desligada por padrão: depois de `limiteFalhas` falhas da SEFAZ da UF na janela,
   * e com a SVC da UF ligada, o CT-e novo sai pela SVC até a SEFAZ voltar ou a SVC ser desligada. Só o CT-e normal vai
   * à SVC. O que já foi gravado nunca muda. Depois de uma recusa 108 ou 109, emita de novo com outro `nCT`: o emissor não
   * troca o número, e o que saiu como normal não se reaproveita. `sondaMs` de no máximo 15 minutos. A SVC não leva `xJust`.
   */
  readonly contingencia?: Omit<ContingenciaOpcoes, 'xJust'>;
}

/** Pedido de cancelamento do emissor. Sem `nProt`, o emissor o tira da consulta da chave. */
export type CancelamentoCteEmissor = Omit<CancelarCte, 'nProt'> & { readonly nProt?: string };

export interface EmissorCte extends Emissor<EntradaCte, ClienteCte, ProtocoloCte, BrutoCte> {
  /**
   * Cancela (110111) com recuperação: sem `nProt`, consulta a chave e, se o CT-e já está cancelado, devolve o evento
   * registrado. Sem resposta, ou com uma recusa que não é do serviço, confirma pela consulta (`recuperado: true`).
   * `recusado` só sai quando a consulta responde sem o evento e a recusa é do próprio pedido. O resto é `pendente`: a
   * SEFAZ pode ter registrado o evento. Abortado antes de o pedido sair, lança o `cancelado`. Abortado depois, é
   * `pendente`.
   */
  cancelar(pedido: CancelamentoCteEmissor, opcoes?: EnvioOpcoes): Promise<DesfechoEventoCte>;
  /**
   * Carta de correção (110110) com a mesma recuperação. O evento registrado com este sequencial só é o seu quando as
   * correções são as mesmas. Com outras, o desfecho é `recusado`, e a carta seguinte leva o próximo `nSeqEvento`.
   */
  cartaCorrecao(pedido: CartaCorrecaoCte, opcoes?: EnvioOpcoes): Promise<DesfechoEventoCte>;
}

/** As correções do `procEventoCTe`, ou as do pedido, numa forma comparável. */
const chaveDaCorrecao = (partes: readonly (string | number | undefined)[]): string =>
  JSON.stringify(partes.map((p) => (p === undefined ? '' : String(p))));

const CAMPOS_DA_CORRECAO = ['grupoAlterado', 'campoAlterado', 'valorAlterado', 'nroItemAlterado'] as const;

function correcoesRegistradas(procEventoCTe: string): string {
  let el = primeiroFilho(lerXml(procEventoCTe).raiz, 'eventoCTe', CTE_NS);
  for (const nome of ['infEvento', 'detEvento', 'evCCeCTe']) {
    el = el === undefined ? undefined : primeiroFilho(el, nome, CTE_NS);
  }
  const lista = el === undefined ? [] : elementosFilhos(el).filter((e) => e.local === 'infCorrecao');
  return lista
    .map((c) =>
      chaveDaCorrecao(
        CAMPOS_DA_CORRECAO.map((n) => {
          const campo = primeiroFilho(c, n, CTE_NS);
          if (campo === undefined) return undefined;
          return n === 'nroItemAlterado' ? Number(textoDe(campo)) : textoDe(campo);
        }),
      ),
    )
    .join();
}

const correcoesDoPedido = (p: CartaCorrecaoCte): string =>
  p.correcoes.map((c) => chaveDaCorrecao(CAMPOS_DA_CORRECAO.map((n) => c[n]))).join();

const CANCELAMENTO = '110111';

type Bruto = ResultadoEventoCte | ResultadoConsulta;

function registrado(evento: EventoRegistradoCte, recuperado: boolean, bruto: Bruto): DesfechoEventoCte {
  const inf = primeiroFilho(lerXml(evento.retEventoCTe).raiz, 'infEvento', CTE_NS);
  const campo = (nome: string): string => {
    const el = inf === undefined ? undefined : primeiroFilho(inf, nome, CTE_NS);
    return el === undefined ? '' : textoDe(el).trim();
  };
  const [cStat, xMotivo] = [campo('cStat'), campo('xMotivo')];
  return { tipo: 'registrado', cStat, xMotivo, evento, procEvento: evento.procEventoCTe, recuperado, bruto };
}

/** O evento procurado e o que prova que o registrado é o deste pedido. */
interface Busca extends EventoProcuradoCte {
  readonly confere?: (e: EventoRegistradoCte) => boolean;
}

/** Transporte com os hosts do CT-e, que o `hostsDoAmbiente` do `@sinete/transport` ainda não tem. */
function comHostsDoCte(opcoes: EmissorCteOpcoes): (padrao: CriarTransporteOpcoes) => Transporte {
  const { ambiente, transporte = criarTransporte } = opcoes;
  const politica = politicaDeHostsPermitidos({
    hosts: cteHostsDoAmbiente(ambiente),
    tpAmb: tpAmbDoAmbiente(ambiente),
  });
  return (padrao: CriarTransporteOpcoes): Transporte => transporte({ ...padrao, politica });
}

/**
 * Abre o PFX e devolve o emissor de CT-e. Nada vai à rede até a primeira operação que precisa dela. O certificado fora da
 * validade é recusado aqui (`ErroCertificado`).
 */
export async function criarEmissorCte(opcoes: EmissorCteOpcoes): Promise<EmissorCte> {
  const { sondaMs } = opcoes.contingencia ?? {};
  if (sondaMs !== undefined && sondaMs > DESATIVANDO_MS) {
    throw new ErroDeConfiguracao('no CT-e, a sonda da contingência (sondaMs) é de no máximo 15 minutos');
  }
  const base = await criarEmissor(perfilCte(opcoes), { ...opcoes, transporte: comHostsDoCte(opcoes) });

  /** Pergunta a quem recebeu o pedido: o cancelamento do CT-e da SVC é procurado nela, e a carta, na UF. */
  async function consultarEvento(
    chave: string,
    busca: Busca,
    env?: EnvioOpcoes,
  ): Promise<ConsultaDoEvento<EventoRegistradoCte, Bruto>> {
    const rec = await recuperarEventoRegistrado(base.cliente, chave, busca, env);
    const c = rec.consulta;
    if (rec.registrado) {
      return { leitura: (busca.confere?.(rec.evento) ?? true) ? 'este' : 'outro', evento: rec.evento, bruto: c };
    }
    if (c.tipo !== 'autorizado') return { leitura: 'nada', bruto: c };
    if (c.valor.situacao === 'autorizado') return { leitura: 'livre', nProt: c.valor.protocolo?.nProt, bruto: c };
    return { leitura: busca.tpEvento === CANCELAMENTO ? 'feito' : 'impedido', bruto: c };
  }

  const eventoDe = (r: ResultadoEventoCte): EventoRegistradoCte | undefined =>
    r.tipo === 'autorizado' ? r.valor : undefined;

  const cancelar = async (p: CancelamentoCteEmissor, env?: EnvioOpcoes): Promise<DesfechoEventoCte> =>
    pedirEvento<EventoRegistradoCte, Bruto, ResultadoEventoCte>({
      operacao: 'cancelar',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, { tpEvento: CANCELAMENTO, nSeqEvento: 1 }, env),
      nProt: p.nProt,
      enviar: (nProt: string): Promise<ResultadoEventoCte> => base.cliente.cancelar({ ...p, nProt }, env),
      eventoDe,
      registrado,
    });

  const cartaCorrecao = async (p: CartaCorrecaoCte, env?: EnvioOpcoes): Promise<DesfechoEventoCte> => {
    const confere = (e: EventoRegistradoCte): boolean => correcoesRegistradas(e.procEventoCTe) === correcoesDoPedido(p);
    return pedirEvento<EventoRegistradoCte, Bruto, ResultadoEventoCte>({
      operacao: 'cartaCorrecao',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, { tpEvento: '110110', nSeqEvento: p.nSeqEvento, confere }, env),
      nProt: null,
      enviar: (): Promise<ResultadoEventoCte> => base.cliente.cartaCorrecao(p, env),
      eventoDe,
      registrado,
    });
  };

  return {
    tipo: base.tipo,
    titular: base.titular,
    emitir: base.emitir,
    assinar: base.assinar,
    retomar: base.retomar,
    fechar: base.fechar,
    get cliente(): ClienteCte {
      return base.cliente;
    },
    cancelar,
    cartaCorrecao,
  };
}
