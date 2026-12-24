/**
 * Serviços do CT-e 4.00 sobre o `@sinete/transport`: status, autorização síncrona, consulta da situação e eventos
 * (cancelamento, carta de correção, comprovante e insucesso de entrega, e prestação em desacordo).
 *
 * O autorizador sai da UF da chave. A chave com `tpEmis` de SVC (7 ou 8) vai à SVC da UF, que é a única que responde por
 * ela: o CT-e autorizado na SVC é consultado nela a qualquer tempo, e o que a UF autorizou só existe na UF (MOC Visão
 * Geral, item 4.5.6).
 *
 * Idempotência (Anexo I, G157 e G158, rejeições 539 e 204): grave o CT-e assinado antes de enviar. Se o envio ficar sem
 * resposta, nunca gere outro `cCT` nem outro `dhEmi` para o mesmo número: use `resolverEnvioSemResposta`.
 */

import type { Ambiente, Assinador, Logger, Ocorrencia, Relogio, ResultadoSefaz, Uf } from '@sinete/core';
import {
  criarAutorizado,
  ErroDeConfiguracao,
  ErroDeValidacao,
  ErroRespostaInvalida,
  ehUf,
  loggerSilencioso,
  tpAmbDoAmbiente,
  ufPorSigla,
} from '@sinete/core';
import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { assinarXml, elementosFilhos, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import { decodificar, serializar, serializarRaiz, validar } from '@sinete/schemas';
import type { EndpointResolvido, Transporte } from '@sinete/transport';
import { ErroPolitica } from '@sinete/transport';
import type { ChaveAcesso } from '@sinete/validators';
import { lerChaveAcesso } from '@sinete/validators';
import { CTE_NS } from '../build/build.ts';
import { carregarDataset } from '../build/ibscbs.ts';
import type { CteAutorizador } from '../endpoints.ts';
import { cteEndpoint, emitidoNaSvc } from '../endpoints.ts';
import { TProtCTe, TRetCTe } from '../schemas/4.00.ts';
import type { TEvento_infEvento as InfEvento } from '../schemas/eventos/4.00.ts';
import { TEvento_infEvento, TRetEvento } from '../schemas/eventos/4.00.ts';
import type { TConsStatServ } from '../schemas/servicos/4.00.ts';
import { consSitCTeElement, consStatServCTeElement, TRetConsStatServ } from '../schemas/servicos/4.00.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import { cstatEm } from './cstat.ts';
import { rejeitado } from './desfecho.ts';
import type { CancelarCte, CartaCorrecaoCte, EventoPronto } from './eventos.ts';
import {
  autorDaChave,
  autorizadorDoEvento,
  elementoDoEvento,
  eventoAceitaModelo,
  exigir,
  prepararCancelamento,
  prepararCartaCorrecao,
  svcAceita,
} from './eventos.ts';
import type { ApropriacaoCreditoPresumidoCte, EstornoCreditoPresumidoCte } from './eventos-credito.ts';
import { prepararApropriacao, prepararEstorno } from './eventos-credito.ts';
import type {
  CancelarComprovanteEntregaCte,
  CancelarInsucessoEntregaCte,
  CancelarPrestacaoDesacordoCte,
  ComprovanteEntregaCte,
  InsucessoEntregaCte,
  PrestacaoDesacordoCte,
  RegistroMultimodalCte,
} from './eventos-operacao.ts';
import {
  prepararCancelamentoDoComprovante,
  prepararCancelamentoDoDesacordo,
  prepararCancelamentoDoInsucesso,
  prepararComprovante,
  prepararDesacordo,
  prepararInsucesso,
  prepararRegistroMultimodal,
} from './eventos-operacao.ts';
import type { CteAssinado, DocumentoAssinado } from './proc.ts';
import { avulso, embutido, envelope, lerCteAssinado } from './proc.ts';
import type { CteServicoCliente, RespostaSoap } from './soap.ts';
import { chamar } from './soap.ts';

/** Para onde vai um pedido: a UF do emitente e se é a SVC dela. */
export interface DestinoCte {
  readonly servico: CteServicoCliente;
  readonly uf: Uf;
  readonly contingencia?: 'svc';
  /** O autorizador que recebe o evento de qualquer UF, quando há um. */
  readonly autorizador?: CteAutorizador;
}

export interface ClienteCteOpcoes {
  /**
   * Transporte mTLS. Os hosts do CT-e ainda não estão no `hostsDoAmbiente`: na `politicaDeHostsPermitidos`, some os do
   * `cteHostsDoAmbiente`.
   */
  readonly transporte: Transporte;
  readonly ambiente: Ambiente;
  /** UF do emitente, para o status do serviço. Nos outros serviços vale a da chave. */
  readonly uf: Uf;
  /** Relógio de emissão: `dhEvento`. */
  readonly relogio: Relogio;
  /** Assina os eventos. */
  readonly assinador: Assinador;
  readonly logger?: Logger;
  /** Prazo por requisição; padrão o do transporte. */
  readonly timeoutMs?: number;
  /** Sobrepõe o endpoint (padrão: a tabela do CT-e deste pacote). */
  readonly endpoint?: (destino: DestinoCte) => EndpointResolvido;
  /** Tabela de crédito presumido (`cCredPres`). Padrão: a embarcada no `@sinete/ibs-cbs-dados`. */
  readonly dataset?: DatasetIbsCbs;
}

/** Opções de toda chamada que vai à rede. */
export interface EnvioOpcoes {
  /** Cancela a requisição em curso. */
  readonly signal?: AbortSignal;
}

export interface ConsultaOpcoes extends EnvioOpcoes {
  /**
   * Pergunta à SEFAZ da UF, mesmo que o CT-e seja da SVC. É ela que registra os eventos que a SVC não aceita. Sem a
   * opção, a consulta vai a quem autorizou o CT-e.
   */
  readonly autorizador?: 'uf' | CteAutorizador;
}

export interface StatusServicoOpcoes extends EnvioOpcoes {
  /** Pergunta à SVC da UF, e não à SEFAZ dela. */
  readonly contingencia?: 'svc';
}

/** Status do serviço em operação (107, ou 113 na SVC com a hora prevista da desativação no `xMotivo`). */
export interface StatusServico {
  readonly cUF: string;
  readonly verAplic: string;
  readonly dhRecbto: string;
  readonly tMed?: string;
  readonly dhRetorno?: string;
  readonly xObs?: string;
}

/** Protocolo de autorização de um CT-e. */
export interface ProtocoloCte {
  readonly chCTe: string;
  readonly cStat: string;
  readonly xMotivo: string;
  readonly nProt?: string;
  readonly dhRecbto: string;
  readonly digVal?: string;
  readonly verAplic: string;
  /** Mensagem do Fisco ao emitente (`infFisco`), quando houver. */
  readonly infFisco?: { readonly cMsg: string; readonly xMsg: string };
  /** `protCTe` como veio na resposta (fatia do texto). */
  readonly protCTe: string;
  /** `cteProc` (no Simplificado, `cteSimpProc`, e no OS, `cteOSProc`) com o CT-e assinado byte a byte e o `protCTe`, quando o `digVal` confere com o CT-e enviado. */
  readonly cteProc?: string;
}

export type ResultadoAutorizacao = ResultadoSefaz<ProtocoloCte, never>;

export interface ConsultaCte {
  readonly chCTe: string;
  readonly situacao: 'autorizado' | 'cancelado';
  readonly protocolo?: ProtocoloCte;
  /** `procEventoCTe` devolvidos, como fatias da resposta. */
  readonly eventos: readonly string[];
  /** Com o CT-e assinado dado: o `digVal` do protocolo é o DigestValue dele. */
  readonly digValConfere?: boolean;
}

export type ResultadoConsulta = ResultadoSefaz<ConsultaCte, never>;

/** Evento registrado pela SEFAZ (cStat 135, 136 ou 134). */
export interface EventoRegistradoCte {
  readonly chCTe: string;
  readonly tpEvento: string;
  readonly nSeqEvento: string;
  readonly nProt?: string;
  readonly dhRegEvento?: string;
  readonly xEvento?: string;
  /** `retEventoCTe` como veio na resposta. */
  readonly retEventoCTe: string;
  /** `procEventoCTe` com o evento assinado byte a byte e o retorno. */
  readonly procEventoCTe: string;
}

export type ResultadoEventoCte = ResultadoSefaz<EventoRegistradoCte, never>;

export interface ClienteCte {
  readonly opcoes: ClienteCteOpcoes;
  statusServico(opcoes?: StatusServicoOpcoes): Promise<ResultadoSefaz<StatusServico, never>>;
  /**
   * Envia um CT-e assinado, normal, Simplificado ou OS (a string do `assinarCte`, sem outra alteração). O `tpAmb` diferente do ambiente do cliente
   * lança `ErroPolitica` antes do envio.
   */
  autorizar(cteAssinado: string, opcoes?: EnvioOpcoes): Promise<ResultadoAutorizacao>;
  /** Situação do CT-e; com o CT-e assinado, confere o `digVal` e monta o `cteProc`. */
  consultar(chave: string, cteAssinado?: string, opcoes?: ConsultaOpcoes): Promise<ResultadoConsulta>;
  /**
   * Cancela o CT-e (110111), em até 168 horas da autorização. O CT-e com carta de correção, comprovante de entrega,
   * MDF-e ou CT-e complementar associado não é cancelável. O autorizado na SVC é cancelado nela.
   */
  cancelar(pedido: CancelarCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /**
   * Carta de correção (110110). Sem resposta, ou com a rejeição 631, use `recuperarEventoRegistrado` com o sequencial enviado antes de mandar
   * outra com o sequencial seguinte.
   */
  cartaCorrecao(pedido: CartaCorrecaoCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /**
   * Registro do multimodal (110160), do operador, no CT-e do modal multimodal. Os registros se somam, até 20. O serviço
   * cujo CT-e já aponta o multimodal (`multimodais`) não precisa dele.
   */
  registroMultimodal(pedido: RegistroMultimodalCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /** Comprovante de entrega (110180): um só por CT-e, até ser cancelado. */
  comprovanteEntrega(pedido: ComprovanteEntregaCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /** Cancela o comprovante de entrega (110181). */
  cancelarComprovanteEntrega(pedido: CancelarComprovanteEntregaCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /** Insucesso na entrega (110190): um só por CT-e, até ser cancelado. */
  insucessoEntrega(pedido: InsucessoEntregaCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /** Cancela o insucesso na entrega (110191). */
  cancelarInsucessoEntrega(pedido: CancelarInsucessoEntregaCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /**
   * Prestação do serviço em desacordo (610110), do tomador, em até 45 dias da autorização. O assinador e o certificado
   * do transporte são os dele.
   */
  prestacaoDesacordo(pedido: PrestacaoDesacordoCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /** Cancela a prestação em desacordo (610111), pelo mesmo tomador. */
  cancelarPrestacaoDesacordo(pedido: CancelarPrestacaoDesacordoCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
  /**
   * Apropriação de crédito presumido (211110), do tomador do CT-e de transportador autônomo ou MEI. Só a SVRS recebe,
   * de qualquer UF. Não se cancela: o que saiu errado se desfaz com o estorno.
   */
  apropriacaoCreditoPresumido(
    pedido: ApropriacaoCreditoPresumidoCte,
    opcoes?: EnvioOpcoes,
  ): Promise<ResultadoEventoCte>;
  /** Estorno da apropriação de crédito presumido (211111), pelo mesmo tomador. */
  estornoCreditoPresumido(pedido: EstornoCreditoPresumidoCte, opcoes?: EnvioOpcoes): Promise<ResultadoEventoCte>;
}

function lerChaveDeCte(chave: string, caminho: string): ChaveAcesso {
  const r = lerChaveAcesso(chave, { caminho });
  if (!r.ok) throw new ErroDeValidacao(`chave de acesso inválida: ${r.erro.mensagem}`, [r.erro]);
  if (r.valor.mod !== '57' && r.valor.mod !== '67') {
    throw new ErroDeValidacao('a chave não é de CT-e', [
      { caminho, code: 'chave_invalida', mensagem: `modelo ${r.valor.mod}, esperado 57 ou 67` },
    ]);
  }
  return r.valor;
}

interface ProtocoloLido {
  readonly p: Omit<ProtocoloCte, 'cteProc'>;
  readonly embutido: string;
}

function lerProtocolo(doc: DocumentoXml, el: ElementoXml): ProtocoloLido {
  const { infProt: inf, infFisco } = decodificar(TProtCTe, el, doc.texto).valor;
  if (!inf) throw new ErroRespostaInvalida('protCTe sem infProt');
  const p = {
    chCTe: inf.chCTe,
    cStat: inf.cStat,
    xMotivo: inf.xMotivo,
    dhRecbto: inf.dhRecbto,
    verAplic: inf.verAplic,
    protCTe: avulso(doc, el),
    ...(inf.nProt === undefined ? {} : { nProt: inf.nProt }),
    ...(inf.digVal === undefined ? {} : { digVal: inf.digVal }),
    ...(infFisco === undefined ? {} : { infFisco: { cMsg: infFisco.cMsg, xMsg: infFisco.xMsg } }),
  };
  return { p, embutido: embutido(doc, el) };
}

/** `cteProc`: CT-e assinado + protocolo, só quando o `digVal` prova que o protocolo é deste conteúdo. */
function comProc({ p, embutido: prot }: ProtocoloLido, a: CteAssinado): ProtocoloCte {
  if (`CTe${p.chCTe}` !== a.id) {
    throw new ErroRespostaInvalida('protocolo de outra chave de acesso', { detalhes: { chCTe: p.chCTe } });
  }
  if (p.digVal === undefined) return p;
  if (p.digVal !== a.digestValue) {
    throw new ErroRespostaInvalida('digVal do protocolo difere do DigestValue do CT-e enviado', {
      detalhes: { chCTe: p.chCTe, cStat: p.cStat },
    });
  }
  return { ...p, cteProc: envelope(a.leiaute.proc, [a.xml, prot]) };
}

/**
 * O CT-e vai compactado, onde a `politicaDeHostsPermitidos` do transporte não enxerga o `tpAmb`. Sem esta conferência,
 * um CT-e de produção iria à homologação, ou o contrário.
 */
function conferirAmbiente(a: DocumentoAssinado, tpAmb: string): void {
  let el: ElementoXml | undefined = a.documento.raiz;
  for (const nome of ['infCte', 'ide', 'tpAmb']) el = el === undefined ? undefined : primeiroFilho(el, nome, CTE_NS);
  const doDocumento = el === undefined ? undefined : textoDe(el).trim();
  if (doDocumento === tpAmb) return;
  throw new ErroPolitica(`tpAmb ${doDocumento ?? 'ausente'} no CT-e, o cliente é do tpAmb ${tpAmb}`, {
    tpAmb: doDocumento ?? '',
    esperado: tpAmb,
  });
}

/** Cria o cliente dos serviços do CT-e. */
export function criarClienteCte(opcoesDoCliente: ClienteCteOpcoes): ClienteCte {
  const { ambiente, uf } = opcoesDoCliente;
  if (!ehUf(uf)) throw new ErroDeConfiguracao(`UF inválida: ${String(uf)}`);
  const logger = (opcoesDoCliente.logger ?? loggerSilencioso).child({ modulo: 'cte', ambiente });
  const tpAmb = tpAmbDoAmbiente(ambiente);

  const call = (destino: DestinoCte, mensagem: string, retorno: string, signal?: AbortSignal): Promise<RespostaSoap> =>
    chamar({
      transporte: opcoesDoCliente.transporte,
      endpoint: opcoesDoCliente.endpoint?.(destino) ?? cteEndpoint({ ambiente, ...destino }),
      servico: destino.servico,
      mensagem,
      retorno,
      logger,
      ...(opcoesDoCliente.timeoutMs === undefined ? {} : { timeoutMs: opcoesDoCliente.timeoutMs }),
      ...(signal === undefined ? {} : { signal }),
    });
  const destinoDaChave = (servico: CteServicoCliente, c: ChaveAcesso): DestinoCte => ({
    servico,
    uf: c.uf,
    ...(c.tpEmis !== undefined && emitidoNaSvc(c.tpEmis) ? { contingencia: 'svc' } : {}),
  });

  async function enviarEvento(chave: string, e: EventoPronto, signal?: AbortSignal): Promise<ResultadoEventoCte> {
    const c = lerChaveDeCte(chave, 'chave');
    if (!eventoAceitaModelo(e.tpEvento, c.mod)) {
      throw new ErroDeValidacao(`o CT-e OS não aceita o evento ${e.tpEvento}`, [
        { caminho: 'chave', code: 'chave_invalida', mensagem: `modelo ${c.mod}, e o evento é só do CT-e modelo 57` },
      ]);
    }
    const nSeqEvento = String(e.nSeqEvento);
    const id = `ID${e.tpEvento}${c.chave}${nSeqEvento.padStart(3, '0')}`;
    const inf = {
      Id: id,
      cOrgao: c.cUF,
      tpAmb,
      ...(e.autor ?? autorDaChave(c)),
      chCTe: c.chave,
      dhEvento: formatarDh(opcoesDoCliente.relogio.agora(), deslocamentoDaUf(c.uf)),
      tpEvento: e.tpEvento,
      nSeqEvento,
      detEvento: { versaoEvento: '4.00', [elementoDoEvento(e.tpEvento)]: e.detalhe },
    } as unknown as InfEvento;
    const evento = `<eventoCTe xmlns="${CTE_NS}" versao="4.00">${serializar(TEvento_infEvento, 'infEvento', inf, CTE_NS)}</eventoCTe>`;
    const infEl = primeiroFilho(lerXml(evento).raiz, 'infEvento', CTE_NS) as ElementoXml;
    const doSchema = (o: Ocorrencia): Ocorrencia => ({ ...o, code: 'schema', origem: 'montagem' });
    exigir('evento do CT-e', validar(TEvento_infEvento, infEl).map(doSchema));
    const assinado = await assinarXml(evento, { id }, opcoesDoCliente.assinador);
    // A SVC só aceita o cancelamento (N09): os outros eventos do CT-e autorizado nela vão ao autorizador da UF.
    const unico = autorizadorDoEvento(e.tpEvento);
    const destino: DestinoCte = svcAceita(e.tpEvento)
      ? destinoDaChave('CTeRecepcaoEventoV4', c)
      : {
          servico: 'CTeRecepcaoEventoV4',
          uf: c.uf,
          ...(unico === undefined ? {} : { autorizador: unico }),
        };
    const r = await call(destino, assinado, 'retEventoCTe', signal);
    const ret = decodificar(TRetEvento, r.ret, r.doc.texto).valor.infEvento;
    logger.info('cte.evento', { chCTe: c.chave, tpEvento: e.tpEvento, cStat: ret.cStat });
    const status = { cStat: ret.cStat, xMotivo: ret.xMotivo };
    if (!cstatEm(ret.cStat, 'eventoRegistrado')) return rejeitado(status);
    // O retorno tem de ser deste evento: chave, tipo e sequência, quando vierem, iguais aos enviados.
    const outro =
      (ret.chCTe ?? c.chave) !== c.chave ||
      (ret.tpEvento ?? e.tpEvento) !== e.tpEvento ||
      Number(ret.nSeqEvento ?? nSeqEvento) !== e.nSeqEvento;
    if (outro) {
      throw new ErroRespostaInvalida('retEventoCTe de outro evento', {
        detalhes: { chCTe: ret.chCTe, tpEvento: ret.tpEvento, nSeqEvento: ret.nSeqEvento },
      });
    }
    return criarAutorizado(status, {
      chCTe: c.chave,
      tpEvento: e.tpEvento,
      nSeqEvento,
      retEventoCTe: avulso(r.doc, r.ret),
      procEventoCTe: envelope('procEventoCTe', [assinado, embutido(r.doc, r.ret)]),
      ...(ret.nProt === undefined ? {} : { nProt: ret.nProt }),
      ...(ret.dhRegEvento === undefined ? {} : { dhRegEvento: ret.dhRegEvento }),
      ...(ret.xEvento === undefined ? {} : { xEvento: ret.xEvento }),
    });
  }

  return {
    opcoes: opcoesDoCliente,

    async cancelar(p: CancelarCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararCancelamento(p), opcoes.signal);
    },

    async cartaCorrecao(p: CartaCorrecaoCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararCartaCorrecao(p), opcoes.signal);
    },

    async comprovanteEntrega(p: ComprovanteEntregaCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararComprovante(p), opcoes.signal);
    },

    async registroMultimodal(p: RegistroMultimodalCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararRegistroMultimodal(p), opcoes.signal);
    },

    async cancelarComprovanteEntrega(
      p: CancelarComprovanteEntregaCte,
      opcoes: EnvioOpcoes = {},
    ): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararCancelamentoDoComprovante(p), opcoes.signal);
    },

    async insucessoEntrega(p: InsucessoEntregaCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararInsucesso(p), opcoes.signal);
    },

    async cancelarInsucessoEntrega(
      p: CancelarInsucessoEntregaCte,
      opcoes: EnvioOpcoes = {},
    ): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararCancelamentoDoInsucesso(p), opcoes.signal);
    },

    async prestacaoDesacordo(p: PrestacaoDesacordoCte, opcoes: EnvioOpcoes = {}): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararDesacordo(p), opcoes.signal);
    },

    async cancelarPrestacaoDesacordo(
      p: CancelarPrestacaoDesacordoCte,
      opcoes: EnvioOpcoes = {},
    ): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararCancelamentoDoDesacordo(p), opcoes.signal);
    },

    async apropriacaoCreditoPresumido(
      p: ApropriacaoCreditoPresumidoCte,
      opcoes: EnvioOpcoes = {},
    ): Promise<ResultadoEventoCte> {
      const dataset = opcoesDoCliente.dataset ?? (await carregarDataset());
      return enviarEvento(p.chave, prepararApropriacao(p, dataset), opcoes.signal);
    },

    async estornoCreditoPresumido(
      p: EstornoCreditoPresumidoCte,
      opcoes: EnvioOpcoes = {},
    ): Promise<ResultadoEventoCte> {
      return enviarEvento(p.chave, prepararEstorno(p), opcoes.signal);
    },

    async statusServico(opcoes: StatusServicoOpcoes = {}): Promise<ResultadoSefaz<StatusServico, never>> {
      const cUF = ufPorSigla(uf)?.cUF as TConsStatServ['cUF'];
      const msg = serializarRaiz(consStatServCTeElement, { versao: '4.00', tpAmb, cUF, xServ: 'STATUS' });
      const destino: DestinoCte = {
        servico: 'CTeStatusServicoV4',
        uf,
        ...(opcoes.contingencia === undefined ? {} : { contingencia: opcoes.contingencia }),
      };
      const r = await call(destino, msg, 'retConsStatServCTe', opcoes.signal);
      const v = decodificar(TRetConsStatServ, r.ret, r.doc.texto).valor;
      const status = { cStat: v.cStat, xMotivo: v.xMotivo };
      logger.info('cte.status', { cStat: v.cStat });
      if (!cstatEm(v.cStat, 'servicoEmOperacao')) return rejeitado(status);
      return criarAutorizado(status, {
        cUF: v.cUF,
        verAplic: v.verAplic,
        dhRecbto: v.dhRecbto,
        ...(v.tMed === undefined ? {} : { tMed: v.tMed }),
        ...(v.dhRetorno === undefined ? {} : { dhRetorno: v.dhRetorno }),
        ...(v.xObs === undefined ? {} : { xObs: v.xObs }),
      });
    },

    async autorizar(cteAssinado: string, opcoes: EnvioOpcoes = {}): Promise<ResultadoAutorizacao> {
      const a = lerCteAssinado(cteAssinado);
      conferirAmbiente(a, tpAmb);
      const c = lerChaveDeCte(a.id.slice(3), 'infCte.Id');
      const r = await call(destinoDaChave(a.leiaute.servico, c), a.xml, a.leiaute.retorno, opcoes.signal);
      // O retCTeSimp e o retCTeOS têm os mesmos campos do retCTe (NT 2024.002, item 2.1.2, e MOC Visão Geral, item 4.3.2).
      const v = decodificar(TRetCTe, r.ret, r.doc.texto).valor;
      logger.info('cte.autorizacao', { chCTe: c.chave, cStat: v.cStat });
      const el = primeiroFilho(r.ret, 'protCTe', CTE_NS);
      if (el === undefined) return rejeitado({ cStat: v.cStat, xMotivo: v.xMotivo });
      const lido = lerProtocolo(r.doc, el);
      const status = { cStat: lido.p.cStat, xMotivo: lido.p.xMotivo };
      if (!cstatEm(lido.p.cStat, 'autorizado')) return rejeitado(status);
      return criarAutorizado(status, comProc(lido, a));
    },

    async consultar(chave: string, cteAssinado?: string, opcoes: ConsultaOpcoes = {}): Promise<ResultadoConsulta> {
      const c = lerChaveDeCte(chave, 'chCTe');
      const a = cteAssinado === undefined ? undefined : lerCteAssinado(cteAssinado);
      if (a !== undefined && a.id !== `CTe${c.chave}`) {
        throw new ErroDeConfiguracao('o CT-e assinado não é o da chave consultada');
      }
      const msg = serializarRaiz(consSitCTeElement, { versao: '4.00', tpAmb, xServ: 'CONSULTAR', chCTe: c.chave });
      const destino: DestinoCte =
        opcoes.autorizador === undefined
          ? destinoDaChave('CTeConsultaV4', c)
          : {
              servico: 'CTeConsultaV4',
              uf: c.uf,
              ...(opcoes.autorizador === 'uf' ? {} : { autorizador: opcoes.autorizador }),
            };
      const r = await call(destino, msg, 'retConsSitCTe', opcoes.signal);
      const texto = (local: string): string => {
        const el = primeiroFilho(r.ret, local, CTE_NS);
        return el === undefined ? '' : textoDe(el).trim();
      };
      const status = { cStat: texto('cStat'), xMotivo: texto('xMotivo') };
      logger.info('cte.consulta', { chCTe: c.chave, cStat: status.cStat });
      const situacao = (['autorizado', 'cancelado'] as const).find((s) => cstatEm(status.cStat, s));
      if (situacao === undefined) return rejeitado(status);
      // No retConsSitCTe, protCTe e procEventoCTe são envelopes com `versao` e um `xs:any` que traz o documento da
      // versão dele (consSitCTeTiposBasico_v4.00.xsd). O retorno com o conteúdo direto no envelope também é aceito.
      const interno = (el: ElementoXml): ElementoXml => primeiroFilho(el, el.local, CTE_NS) ?? el;
      const eventos = elementosFilhos(r.ret)
        .filter((e) => e.local === 'procEventoCTe' && e.ns === CTE_NS)
        .map((e) => avulso(r.doc, interno(e)));
      const el = primeiroFilho(r.ret, 'protCTe', CTE_NS);
      if (el === undefined) return criarAutorizado(status, { chCTe: c.chave, situacao, eventos });
      const lido = lerProtocolo(r.doc, interno(el));
      if (lido.p.chCTe !== c.chave) {
        throw new ErroRespostaInvalida('protocolo de outra chave de acesso na consulta', {
          detalhes: { chCTe: lido.p.chCTe },
        });
      }
      if (a === undefined) return criarAutorizado(status, { chCTe: c.chave, situacao, eventos, protocolo: lido.p });
      const digValConfere = lido.p.digVal !== undefined && lido.p.digVal === a.digestValue;
      const protocolo = digValConfere ? comProc(lido, a) : lido.p;
      return criarAutorizado(status, { chCTe: c.chave, situacao, eventos, protocolo, digValConfere });
    },
  };
}
