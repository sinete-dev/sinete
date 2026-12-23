/**
 * `@sinete/cte/emissor`: o emissor de CT-e (`criarEmissorCte`), sobre o motor do `@sinete/emissor`. Vai para
 * `@sinete/emissor/cte` na publicação do CT-e (ADR 0017).
 *
 * Grava os bytes assinados antes do envio, trava o documento entre processos e retoma sempre com os mesmos bytes. O
 * cancelamento e a carta de correção que ficam sem resposta são confirmados pela consulta da chave.
 */

import type { Recusado } from '@sinete/core';
import { ErroDeConfiguracao, tpAmbDoAmbiente } from '@sinete/core';
import { elementosFilhos, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import type { ContingenciaOpcoes, DesfechoEvento, Emissor, EmissorOpcoes, EnvioOpcoes } from '@sinete/emissor';
import { criarEmissor } from '@sinete/emissor/perfil';
import type { CriarTransporteOpcoes, Transporte } from '@sinete/transport';
import { criarTransporte, politicaDeHostsPermitidos } from '@sinete/transport';
import { CTE_NS } from '../build/build.ts';
import codigos from '../data/emissor.json' with { type: 'json' };
import { cteHostsDoAmbiente } from '../endpoints.ts';
import type {
  ClienteCte,
  EventoRegistradoCte,
  ProtocoloCte,
  ResultadoConsulta,
  ResultadoEventoCte,
} from '../services/cliente.ts';
import type { CancelarCte, CartaCorrecaoCte } from '../services/eventos.ts';
import type { EventoProcuradoCte, RecuperacaoEventoCte } from '../services/recuperar.ts';
import { recuperarEventoRegistrado } from '../services/recuperar.ts';
import { abortado, causaDaPendencia, conferirSinal, eventoRecusado, falhaSemResposta } from './comum.ts';
import { DESATIVANDO_MS } from './contingencia.ts';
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
   * registrado. Sem resposta, com 631 ou com 218, confirma pela consulta (`recuperado: true`). Nunca conclui pelo
   * `cStat` sozinho. Abortado antes de o pedido sair, lança o `cancelado`. Abortado depois, é `pendente`.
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

/** CT-e já cancelado: no cancelamento, o evento já existe. Nos outros eventos, a recusa é definitiva. */
const JA_CANCELADO = '218';
const jaRegistrado: ReadonlySet<string> = new Set(codigos.eventoJaRegistrado);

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

const indefinido = ({ cStat, xMotivo }: Bruto, bruto: Bruto): DesfechoEventoCte => ({
  tipo: 'pendente',
  motivo: 'consulta-indefinida',
  cStat,
  xMotivo,
  bruto,
});

/** O evento procurado e o que prova que o registrado é o deste pedido. */
interface Busca extends EventoProcuradoCte {
  readonly confere: (e: EventoRegistradoCte) => boolean;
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

  /** Depois de um pedido sem resposta, ou recusado porque o evento já existe: a consulta decide. */
  async function recuperar(
    chave: string,
    falha: { readonly erro: unknown } | Recusado,
    busca: Busca,
    env?: EnvioOpcoes,
  ): Promise<DesfechoEventoCte> {
    const erro = 'erro' in falha ? falha.erro : undefined;
    const semResposta = (outro?: unknown): DesfechoEventoCte => ({
      tipo: 'pendente',
      motivo: 'sem-resposta',
      causa: causaDaPendencia(env?.signal, erro, outro),
    });
    if (abortado(env?.signal)) return semResposta();
    let rec: RecuperacaoEventoCte;
    try {
      rec = await recuperarEventoRegistrado(base.cliente, chave, busca, env);
    } catch (e) {
      return semResposta(falhaSemResposta(e));
    }
    const { consulta } = rec;
    if (rec.registrado && busca.confere(rec.evento)) return registrado(rec.evento, true, consulta);
    // Cancelado, mas sem o evento legível: a consulta não decidiu.
    const cancelado = consulta.tipo === 'autorizado' && consulta.valor.situacao === 'cancelado';
    if (busca.tpEvento === '110111' && cancelado) return indefinido(consulta, consulta);
    if ('erro' in falha) return { ...semResposta(), bruto: consulta } as DesfechoEventoCte;
    // Só o evento lido, com outro conteúdo, prova que o registrado não é este. A consulta que não o mostra contradiz a
    // recusa e não decide nada. No 218 da carta de correção é o contrário: a consulta que mostra o CT-e cancelado confirma.
    const confirmada = falha.cStat === JA_CANCELADO && cancelado;
    return rec.registrado || confirmada ? eventoRecusado(falha, consulta) : indefinido(consulta, consulta);
  }

  async function enviar(
    chave: string,
    busca: Busca,
    pedir: () => Promise<ResultadoEventoCte>,
    env?: EnvioOpcoes,
  ): Promise<DesfechoEventoCte> {
    let r: ResultadoEventoCte;
    try {
      r = await pedir();
    } catch (e) {
      return recuperar(chave, { erro: falhaSemResposta(e) }, busca, env);
    }
    if (r.tipo === 'autorizado') return registrado(r.valor, false, r);
    if (r.tipo !== 'recusado') return indefinido(r, r);
    return jaRegistrado.has(r.cStat) ? recuperar(chave, r, busca, env) : eventoRecusado(r, r);
  }

  async function cancelar(p: CancelamentoCteEmissor, env?: EnvioOpcoes): Promise<DesfechoEventoCte> {
    conferirSinal(env?.signal, 'cancelar');
    const busca: Busca = { tpEvento: '110111', nSeqEvento: 1, confere: () => true };
    let { nProt } = p;
    if (nProt === undefined) {
      let rec: RecuperacaoEventoCte;
      try {
        rec = await recuperarEventoRegistrado(base.cliente, p.chave, busca, env);
      } catch (e) {
        const causa = falhaSemResposta(e);
        // Abortado antes de o pedido sair: nada foi enviado.
        if (abortado(env?.signal)) throw causa;
        return { tipo: 'pendente', motivo: 'sem-resposta', causa };
      }
      const { consulta: c } = rec;
      if (rec.registrado) return registrado(rec.evento, true, c);
      if (c.tipo === 'recusado') return eventoRecusado(c, c);
      nProt = c.tipo === 'autorizado' && c.valor.situacao === 'autorizado' ? c.valor.protocolo?.nProt : undefined;
      if (nProt === undefined) return indefinido(c, c);
      conferirSinal(env?.signal, 'cancelar');
    }
    const pedido = { ...p, nProt };
    return enviar(p.chave, busca, () => base.cliente.cancelar(pedido, env), env);
  }

  async function cartaCorrecao(p: CartaCorrecaoCte, env?: EnvioOpcoes): Promise<DesfechoEventoCte> {
    conferirSinal(env?.signal, 'cartaCorrecao');
    const confere = (e: EventoRegistradoCte): boolean => correcoesRegistradas(e.procEventoCTe) === correcoesDoPedido(p);
    const busca: Busca = { tpEvento: '110110', nSeqEvento: p.nSeqEvento, confere };
    return enviar(p.chave, busca, () => base.cliente.cartaCorrecao(p, env), env);
  }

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
