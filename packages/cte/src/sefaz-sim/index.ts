/**
 * `@sinete/cte/sefaz-sim`: SEFAZ simulada do CT-e, com estado e relógio injetado, para testes. Atende recepção,
 * consulta, status e eventos nos seis autorizadores e nas duas SVC, cada um com base própria, sobre o contrato `TratadorSim` do
 * `@sinete/sefaz-sim`: use com o `transporteSim` e o servidor HTTPS dele. Muda para lá quando o CT-e for publicado (ADR
 * 0017).
 */

import type { Ambiente, Relogio, Uf } from '@sinete/core';
import { ErroDeConfiguracao, ehUf, tpAmbDoAmbiente, ufPorSigla } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { ErroXml, elementosFilhos, lerXml, textoDe } from '@sinete/core/xml';
import type { FalhaSim, PedidoSim, RespostaSim, TratadorSim } from '@sinete/sefaz-sim';
import { conferirTransmissor } from '@sinete/sefaz-sim';
import type { EndpointResolvido, PedidoTransporte, RespostaTransporte, Transporte } from '@sinete/transport';
import { SOAP12_NS } from '@sinete/transport';
import endpoints from '../data/endpoints.json' with { type: 'json' };
import servicos from '../data/servicos.json' with { type: 'json' };
import { DOCUMENTO_CTE } from '../documento.ts';
import type { CteServicoCliente } from '../services/soap.ts';
import { consulta, status } from './consultas.ts';
import type { AutorizadorCteSim, EstadoCteSim, PedidoCteSim, RegistroCte, RegistroEventoCte } from './contexto.ts';
import { evento } from './evento.ts';
import { recepcao } from './recepcao.ts';

export type { AutorizadorCteSim, RegistroCte, RegistroEventoCte } from './contexto.ts';

/** Serviço que o simulador atende. */
export type CteServicoSim = CteServicoCliente;

export interface SefazSimCteOpcoes {
  /** Relógio da SEFAZ simulada. Nos testes, um `relogioManual` do `@sinete/core`. */
  readonly relogio: Relogio;
  /** Padrão: `homologacao`. */
  readonly ambiente?: Ambiente;
}

export interface AlvoDaFalhaCte {
  /** Só este serviço; padrão: todos. */
  readonly servico?: CteServicoSim;
  readonly autorizador?: AutorizadorCteSim;
  /** Quantas vezes a falha acontece. Padrão: 1. */
  readonly vezes?: number;
}

export interface SefazSimCte extends TratadorSim {
  /** Caminho do serviço no autorizador (`/cte/SVRS/CTeConsultaV4`). */
  caminho(servico: CteServicoSim, autorizador: AutorizadorCteSim): string;
  injetarFalha(falha: FalhaSim, alvo?: AlvoDaFalhaCte): void;
  limparFalhas(): void;
  /** Serviço paralisado no autorizador (108 ou 109); `undefined` volta à operação. */
  definirParalisacao(cStat: '108' | '109' | undefined, autorizador: AutorizadorCteSim): void;
  /**
   * Liga a SVC da UF, ou desliga (o padrão: 114 na recepção e no status). Com `ate` (texto livre da mensagem), o status
   * responde 113 com a hora prevista da desativação; sem ele, 107.
   */
  definirSvc(uf: Uf, ativa: boolean, ate?: string): void;
  cte(chave: string): RegistroCte | undefined;
  ctes(): readonly RegistroCte[];
  eventos(chave: string): readonly RegistroEventoCte[];
}

const TRATADORES: Readonly<Record<CteServicoSim, (p: PedidoCteSim) => Promise<string>>> = {
  CTeRecepcaoSincV4: recepcao,
  CTeRecepcaoSimpV4: recepcao,
  CTeRecepcaoOSV4: recepcao,
  CTeConsultaV4: consulta,
  CTeStatusServicoV4: status,
  CTeRecepcaoEventoV4: evento,
};
const AUTORIZADORES: readonly string[] = [...Object.keys(endpoints.mapaDeUfs), ...Object.keys(endpoints.contingencia)];

const SOAP = 'application/soap+xml; charset=utf-8';

function resposta(httpStatus: number, corpo: string, tipo = 'text/plain; charset=utf-8'): RespostaSim {
  return { status: httpStatus, cabecalhos: { 'content-type': tipo }, corpo, efeito: 'responder', atrasoMs: 0 };
}

function envelope(corpo: string): string {
  return `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="${SOAP12_NS}"><soap:Body>${corpo}</soap:Body></soap:Envelope>`;
}

function fault(motivo: string): RespostaSim {
  const texto = motivo.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const corpo = `<soap:Fault><soap:Code><soap:Value>soap:Sender</soap:Value></soap:Code><soap:Reason><soap:Text xml:lang="pt-BR">${texto}</soap:Text></soap:Reason></soap:Fault>`;
  return resposta(500, envelope(corpo), SOAP);
}

/** Área de dados do envelope SOAP 1.2, ou o motivo do SOAP Fault. */
function areaDeDados(corpo: string, tipo: string | undefined, servico: CteServicoCliente): string | { motivo: string } {
  const s = servicos.servicos[servico];
  if (!/^application\/soap\+xml\b/i.test(tipo ?? '')) return { motivo: 'Content-Type deve ser application/soap+xml' };
  const action = /;\s*action\s*=\s*"?([^";]+)"?/i.exec(tipo ?? '')?.[1];
  if (action !== undefined && action !== `${s.namespace}/${s.operacao}`) return { motivo: `action ${action}` };
  let raiz: ElementoXml;
  try {
    raiz = lerXml(corpo).raiz;
  } catch (e) {
    if (e instanceof ErroXml) return { motivo: `envelope malformado: ${e.message}` };
    throw e;
  }
  if (raiz.local !== 'Envelope' || raiz.ns !== SOAP12_NS) return { motivo: 'envelope fora do SOAP 1.2' };
  const body = elementosFilhos(raiz).find((e) => e.local === 'Body' && e.ns === SOAP12_NS);
  const msg = body && elementosFilhos(body)[0];
  if (msg?.local !== 'cteDadosMsg' || msg.ns !== s.namespace)
    return { motivo: `Body sem cteDadosMsg de ${s.namespace}` };
  const filhos = elementosFilhos(msg);
  if (s.compactado) {
    return filhos.length === 0 ? textoDe(msg).trim() : { motivo: 'cteDadosMsg deve vir compactado' };
  }
  const [dados] = filhos;
  if (dados === undefined || filhos.length > 1) return { motivo: 'cteDadosMsg deve ter exatamente um elemento' };
  return corpo.slice(dados.inicio, dados.fim);
}

const caminhoDe = (servico: string, autorizador: string): string => `/cte/${autorizador}/${servico}`;

/** Cria a SEFAZ simulada do CT-e. Cada instância tem estado próprio. */
export function criarSefazSimCte(opcoes: SefazSimCteOpcoes): SefazSimCte {
  const sequenciais = new Map<string, number>();
  const estado: EstadoCteSim = {
    tpAmb: tpAmbDoAmbiente(opcoes.ambiente ?? 'homologacao'),
    ctes: new Map(),
    eventos: [],
    svcAtiva: new Map(),
    paralisacao: new Map(),
    proximoProtocolo(inicio: string): string {
      const n = (sequenciais.get(inicio) ?? 0) + 1;
      sequenciais.set(inicio, n);
      return `${inicio}${String(n).padStart(10, '0')}`;
    },
  };
  const falhas: { readonly falha: FalhaSim; readonly alvo: AlvoDaFalhaCte; resta: number }[] = [];
  // Um pedido por vez: a conferência da assinatura é assíncrona, e dois intercalados não veriam a duplicidade.
  let fila: Promise<unknown> = Promise.resolve();

  function tirarFalha(servico: string, autorizador: string): FalhaSim | undefined {
    const i = falhas.findIndex(
      ({ alvo }) => (alvo.servico ?? servico) === servico && (alvo.autorizador ?? autorizador) === autorizador,
    );
    const armada = falhas[i];
    if (armada === undefined) return undefined;
    armada.resta -= 1;
    if (armada.resta <= 0) falhas.splice(i, 1);
    return armada.falha;
  }

  async function atender(pedido: PedidoSim): Promise<RespostaSim> {
    const [, prefixo, autorizador = '', servico = ''] = (pedido.caminho.split('?')[0] ?? '').split('/');
    if (prefixo !== 'cte' || !AUTORIZADORES.includes(autorizador) || !Object.hasOwn(TRATADORES, servico)) {
      return resposta(404, 'serviço não encontrado');
    }
    const s = servico as CteServicoSim;
    const falha = tirarFalha(s, autorizador);
    if (falha?.tipo === 'http') return resposta(falha.status, `HTTP ${falha.status}`);
    const rede = falha?.tipo === 'derrubar' || falha?.tipo === 'travar' ? falha : undefined;
    if (rede?.fase === 'antes') return { ...resposta(0, ''), efeito: rede.tipo };
    if ((pedido.metodo ?? 'POST').toUpperCase() !== 'POST') return resposta(405, 'use POST');
    const agora = opcoes.relogio.agora();
    if (pedido.certificadoDoCliente === undefined) return resposta(403, 'certificado de cliente obrigatório');
    const transmissor = conferirTransmissor(pedido.certificadoDoCliente, agora.getTime());
    const corpo = typeof pedido.corpo === 'string' ? pedido.corpo : new TextDecoder().decode(pedido.corpo);
    const dados = areaDeDados(corpo, pedido.cabecalhos?.['content-type'], s);
    if (typeof dados !== 'string') return fault(dados.motivo);
    const ret = await TRATADORES[s]({
      estado,
      servico: s,
      autorizador: autorizador as AutorizadorCteSim,
      dados,
      agora,
      ...(transmissor.ok ? {} : { transmissorRecusado: transmissor.cStat }),
    });
    const { namespace, operacao } = servicos.servicos[s];
    return {
      ...resposta(200, envelope(`<${operacao}Result xmlns="${namespace}">${ret}</${operacao}Result>`), SOAP),
      efeito: rede?.tipo ?? 'responder',
      atrasoMs: falha?.tipo === 'atraso' ? falha.ms : 0,
    };
  }

  return {
    atender(pedido: PedidoSim): Promise<RespostaSim> {
      const vez = fila.then(() => atender(pedido));
      fila = vez.catch(() => undefined);
      return vez;
    },
    caminho: caminhoDe,
    injetarFalha(falha: FalhaSim, alvo: AlvoDaFalhaCte = {}): void {
      falhas.push({ falha, alvo, resta: alvo.vezes ?? 1 });
    },
    limparFalhas(): void {
      falhas.length = 0;
    },
    definirParalisacao(cStat: '108' | '109' | undefined, autorizador: AutorizadorCteSim): void {
      if (cStat === undefined) estado.paralisacao.delete(autorizador);
      else estado.paralisacao.set(autorizador, cStat);
    },
    definirSvc(uf: Uf, ativa: boolean, ate?: string): void {
      const cUF = ehUf(uf) ? ufPorSigla(uf)?.cUF : undefined;
      if (cUF === undefined) throw new ErroDeConfiguracao(`UF inválida: ${String(uf)}`);
      if (ativa) estado.svcAtiva.set(cUF, ate === undefined ? {} : { ate });
      else estado.svcAtiva.delete(cUF);
    },
    cte: (chave: string): RegistroCte | undefined => estado.ctes.get(chave),
    ctes: (): readonly RegistroCte[] => [...estado.ctes.values()],
    eventos: (chave: string): readonly RegistroEventoCte[] => estado.eventos.filter((e) => e.chave === chave),
  };
}

/**
 * Manda ao simulador os pedidos que o cliente do CT-e resolveu pela tabela de endpoints: a URL vira `urlBase` + o caminho
 * do serviço no autorizador. Pedido sem endpoint, de outro documento ou de serviço que o simulador não atende é
 * `ErroDeConfiguracao`: nada escapa para a SEFAZ.
 */
export function redirecionarCteParaSim(transporte: Transporte, urlBase: string): Transporte {
  const base = new URL(urlBase);
  if (base.protocol !== 'https:') throw new ErroDeConfiguracao(`urlBase do simulador precisa ser https: ${urlBase}`);
  return {
    capacidades: transporte.capacidades,
    async enviar(pedido: PedidoTransporte): Promise<RespostaTransporte> {
      const ep = pedido.endpoint;
      if (ep?.documento !== DOCUMENTO_CTE || !Object.hasOwn(TRATADORES, ep.servico)) {
        throw new ErroDeConfiguracao(
          `o simulador do CT-e não atende ${ep?.documento ?? ''} ${ep?.servico ?? pedido.url}`,
        );
      }
      const url = `${base.origin}${caminhoDe(ep.servico, ep.autorizador)}`;
      const endpoint: EndpointResolvido = { ...ep, url, host: base.hostname, tls: undefined };
      return transporte.enviar({ ...pedido, url, endpoint });
    },
    fechar: (): Promise<void> => transporte.fechar(),
  };
}
