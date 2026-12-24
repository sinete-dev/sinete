/**
 * Cliente da NFS-e Nacional sobre o `@sinete/transport`: emissão síncrona na Sefin Nacional (`POST /nfse`),
 * substituição, consultas por chave e por Id da DPS, eventos (registro e consulta) e parâmetros municipais com cache.
 * O DANFSe não vem mais do ADN, cuja API de geração foi suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026, 1): ele sai
 * do XML da NFS-e pelo `danfse` de `@sinete/da/nfse`.
 *
 * mTLS com o certificado do próprio emitente: a Sefin autoriza pelo certificado do canal e exige que a DPS seja
 * assinada pelo emitente (E0718); o sinete não usa transmissor terceiro na NFS-e. O `Transporte` recebido é quem
 * apresenta o certificado; confira que é o mesmo e-CNPJ ou e-CPF que assina a DPS.
 *
 * Mensagens (REST com JSON; documentos em gzip e base64): `{"dpsXmlGZipB64"}` na emissão, `{"nfseXmlGZipB64",
 * "chaveAcesso", "idDps", "alertas"}` na resposta; `{"pedidoRegistroEventoXmlGZipB64"}` no evento e
 * `{"eventoXmlGZipB64"}` na resposta; na consulta de eventos, `{"eventos":[{"arquivoXml"}]}` com o XML em base64 do
 * gzip em base64. A rejeição é HTTP 4xx com `erros` (ver `respostas.ts`).
 *
 * Idempotência: grave a DPS assinada antes de enviar. Sem resposta (timeout, conexão caída), nunca monte outra DPS
 * para o mesmo número: `resolverEnvioSemResposta` consulta a DPS pelo Id e, se ela não gerou NFS-e, manda reenviar
 * os mesmos bytes.
 */

import type { Ambiente, Assinador, Autorizado, Logger, Relogio } from '@sinete/core';
import {
  criarAutorizado,
  ErroDeConfiguracao,
  ErroDeValidacao,
  ErroRespostaInvalida,
  loggerSilencioso,
  tpAmbDoAmbiente,
} from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { atributoDe, descendentes, lerXml, primeiroFilho, textoDe, XMLDSIG_NS } from '@sinete/core/xml';
import type { TCNFSe } from '@sinete/schemas/nfse/1.01-20260727';
import type { TCNFSe as TCNFSe102 } from '@sinete/schemas/nfse/1.02-20261208';
import type { EndpointResolvido, NfseApi, RespostaTransporte, Transporte } from '@sinete/transport';
import { nfseEndpoint } from '@sinete/transport';
import { lerChaveNfse } from './codigos.ts';
import situacoes from './data/situacoes.json' with { type: 'json' };
import type {
  DistribuicaoNfse,
  DistribuicaoNfseConsulta,
  DistribuicaoNfseOpcoes,
  EventosDistribuidosNfse,
} from './distribuicao.ts';
import { caminhoDaDistribuicao, lerDistribuicao, lerEventosDistribuidos } from './distribuicao.ts';
import type { AnaliseFiscalPedido, CancelamentoPedido, ManifestacaoPedido, PedidoEventoOpcoes } from './evento.ts';
import {
  assinarPedidoEvento,
  montarPedidoAnaliseFiscal,
  montarPedidoCancelamento,
  montarPedidoManifestacao,
} from './evento.ts';
import { comprimirGzipBase64, descomprimirGzipBase64, gunzipBase64Duplo } from './gzip.ts';
import type { VersaoLeiauteNfse } from './leiaute.ts';
import { NFSE_NS, versaoLeiauteDe } from './leiaute.ts';
import { lerEvento, lerNfse, versaoDe } from './leitura.ts';
import type { CacheParametros, ParametrosMunicipais } from './parametros.ts';
import { criarParametrosMunicipais } from './parametros.ts';
import type { MensagemNfse, ResultadoNfse } from './respostas.ts';
import { documentosDosEventos, exigirTexto, lerJson, mensagens, rejeicao, texto } from './respostas.ts';

export interface ClienteNfseOpcoes {
  /** Transporte com a identidade TLS do emitente (e-CNPJ ou e-CPF A1, ou A3 pelo helper). */
  readonly transporte: Transporte;
  /** `homologacao` é a produção restrita. */
  readonly ambiente: Ambiente;
  /** Relógio de emissão: `dhEvento` e validade do cache de parâmetros. */
  readonly relogio: Relogio;
  /** Assina os pedidos de evento em `cancelar`, `solicitarAnaliseFiscal` e `manifestar`. */
  readonly assinador?: Assinador;
  readonly logger?: Logger;
  /** Prazo por requisição; padrão o do transporte. */
  readonly timeoutMs?: number;
  /** Cache da parametrização municipal; `false` desliga. Padrão: em memória. */
  readonly cacheParametros?: CacheParametros | false;
  /** Validade de uma consulta de parâmetro com resposta. Padrão: 6 horas. */
  readonly validadeParametrosMs?: number;
  /**
   * Versão do leiaute das consultas e dos pedidos de evento que o cliente monta. Padrão `1.01`. O envio de uma DPS ou de
   * um pedido pronto segue sempre a versão do próprio documento, então uma DPS gravada em 1.01 continua indo para o
   * endereço do 1.01 depois da troca.
   */
  readonly versaoLeiaute?: VersaoLeiauteNfse;
  /** Sobrepõe a base de uma API (padrão: `nfseEndpoint` do `@sinete/transport`). */
  readonly endpoint?: (api: NfseApi, ambiente: Ambiente, versao: VersaoLeiauteNfse) => EndpointResolvido;
  /** `verAplic` repassado ao `cancelar`, ao `solicitarAnaliseFiscal` e ao `manifestar`; sem valor, cada um usa seu próprio padrão. */
  readonly verAplic?: string;
}

/** Leitura da NFS-e: a forma do 1.01 ou a do 1.02, pela `versao` do documento. */
export type NfseLida = TCNFSe | TCNFSe102;

/** NFS-e gerada pela Sefin. `xml` é a string recebida, nunca reserializada; `nfse` é a leitura tolerante dela. */
export interface NfseGerada {
  readonly chaveAcesso: string;
  readonly idDps: string;
  readonly xml: string;
  readonly nfse: NfseLida;
  readonly nNFSe: string;
  readonly dhProc: string;
  readonly alertas: readonly MensagemNfse[];
  readonly dataHoraProcessamento: string | undefined;
  readonly versaoAplicativo: string | undefined;
}

/** NFS-e lida numa consulta por chave. */
export interface NfseConsultada {
  readonly chaveAcesso: string;
  readonly xml: string;
  readonly nfse: NfseLida;
}

/** Evento registrado (`evento` do Anexo II), com o XML como veio. */
export interface EventoRegistrado {
  readonly xml: string;
  readonly id: string;
  readonly chaveAcesso: string;
  /** Código do evento (`101101`, `105102`...), lido do grupo `e<código>` do pedido. */
  readonly tpEvento: string;
  readonly nSeqEvento: string;
  readonly dhProc: string;
}

/**
 * Tipo e sequência do evento procurado, os dois obrigatórios. Na produção restrita (28/09/2026) a Sefin respondeu 405
 * a `GET /nfse/{chave}/eventos` e 404 (página HTML do IIS) a `GET /nfse/{chave}/eventos/{tipo}`; só o caminho com a
 * sequência devolveu o evento. O cancelamento (e101101) é sempre a sequência 1.
 */
export interface FiltroEventos {
  /** Código do evento, 6 dígitos (`101101`, `105102`...). */
  readonly tpEvento: string;
  /** Sequência do evento, a partir de 1. */
  readonly nSeqEvento: number;
}

export interface EnvioOpcoes {
  readonly signal?: AbortSignal;
}

/**
 * Opções de uma operação sobre uma nota já emitida (consulta, evento). `versaoLeiaute` é a versão da própria nota e troca,
 * só nessa chamada, a do cliente: informe quando a nota saiu na outra versão, porque o endereço e o schema são outros.
 */
export interface OperacaoNfseOpcoes extends EnvioOpcoes {
  readonly versaoLeiaute?: VersaoLeiauteNfse;
}

/** Opções da consulta da DPS. */
export interface ConsultaDpsOpcoes extends OperacaoNfseOpcoes {
  /**
   * `true`: o 404 só vale como "a DPS não gerou NFS-e" com o corpo vazio ou em JSON. Com outro corpo, como a página de
   * erro do servidor web para rota fora do ar, lança `ErroRespostaInvalida`. Use antes de apagar a DPS ou de liberar o
   * número. Padrão `false`: qualquer 404 é ausência, o que basta para reenviar os mesmos bytes, porque a Sefin recusa a
   * DPS que já gerou NFS-e (E0014).
   */
  readonly ausenciaConfirmada?: boolean;
}

/** Opções da consulta de um evento. */
export interface ConsultaEventosNfseOpcoes extends OperacaoNfseOpcoes {
  /**
   * `true`: o 404 só vale como "evento não registrado" com o corpo vazio ou em JSON. Com outro corpo, como a página de
   * erro do servidor web para rota fora do ar, lança `ErroRespostaInvalida`. Use antes de concluir que um evento não
   * existe. Padrão `false`: qualquer 404 é ausência.
   */
  readonly ausenciaConfirmada?: boolean;
}

export interface ClienteNfse {
  /** As opções com que o cliente foi criado, como `ClienteNfe.opcoes` e `ClienteMdfe.opcoes`. */
  readonly opcoes: ClienteNfseOpcoes;
  /** O mesmo que `opcoes.ambiente`. */
  readonly ambiente: Ambiente;
  /** Envia a DPS assinada (com a declaração UTF-8) e devolve a NFS-e gerada ou a rejeição. */
  autorizar(dpsAssinada: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<NfseGerada>>;
  /**
   * Emite a DPS substituta (com o grupo `subst`). A Sefin gera a nova NFS-e e registra sozinha o cancelamento por
   * substituição (e105102) na substituída.
   */
  substituir(dpsAssinada: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<NfseGerada>>;
  /** NFS-e pela chave, ou `undefined` se a Sefin responder 404. */
  consultar(chave: string, opcoes?: OperacaoNfseOpcoes): Promise<NfseConsultada | undefined>;
  /** Chave da NFS-e gerada a partir da DPS de Id `idDps`, ou `undefined` se a DPS não gerou NFS-e. */
  consultarDps(
    idDps: string,
    opcoes?: ConsultaDpsOpcoes,
  ): Promise<{ readonly idDps: string; readonly chaveAcesso: string } | undefined>;
  /** Registra um pedido de evento já assinado. */
  registrarEvento(pedidoAssinado: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<EventoRegistrado>>;
  /** Monta, assina (com `opcoes.assinador`) e registra o cancelamento (e101101). */
  cancelar(pedido: CancelamentoPedido, opcoes?: OperacaoNfseOpcoes): Promise<ResultadoNfse<EventoRegistrado>>;
  /** Monta, assina e registra a solicitação de análise fiscal para cancelamento (e101103). */
  solicitarAnaliseFiscal(
    pedido: AnaliseFiscalPedido,
    opcoes?: OperacaoNfseOpcoes,
  ): Promise<ResultadoNfse<EventoRegistrado>>;
  /**
   * Monta, assina e registra a manifestação de quem não emitiu a nota: confirmação ou rejeição do prestador, do tomador
   * ou do intermediário. A rejeição não cancela a nota.
   *
   * **Não conferido no ambiente real.** As fontes divergem sobre quem recebe: o Anexo II diz que é o ADN, e o manual da
   * API da Sefin (v1.0) diz que o `POST /nfse/{chave}/eventos` aceita os não emitentes e dá a confirmação do tomador como
   * exemplo. É essa a rota usada, porque a API do ADN para contribuintes não publica nenhuma que receba evento.
   */
  manifestar(pedido: ManifestacaoPedido, opcoes?: OperacaoNfseOpcoes): Promise<ResultadoNfse<EventoRegistrado>>;
  /**
   * Evento de um tipo e de uma sequência (`GET /nfse/{chave}/eventos/{tipo}/{seq}`), ou lista vazia se a Sefin
   * responder 404. A Sefin real não lista os eventos sem os dois (ver `FiltroEventos`). O 404 também pode ser da nota
   * que ela não acha: antes de concluir que o evento não existe, use `ausenciaConfirmada` e consulte a nota.
   */
  consultarEventos(
    chave: string,
    filtro: FiltroEventos,
    opcoes?: ConsultaEventosNfseOpcoes,
  ): Promise<readonly EventoRegistrado[]>;
  /**
   * Documentos do ADN em que o interessado é emitente, tomador ou intermediário (`GET /contribuintes/DFe/{NSU}`): NFS-e
   * e eventos, a partir de um NSU. Fim da fila é `autorizado` com `documentos` vazio. Para percorrer a fila inteira, use
   * `sincronizarDistribuicao`. O que o manual não define está em `DistribuicaoNfse`.
   *
   * **Não conferido no ambiente real.** Os nomes dos campos da resposta vêm de uma cópia do Swagger publicada por
   * terceiro, porque a oficial exige certificado, e nada foi enviado ao ADN. Se o serviço responder com outros nomes, a
   * leitura pode falhar com `ErroRespostaInvalida`, devolver o documento como `outro` ou deixar o `NSU` ausente, e então
   * `ultNSU` não avança.
   */
  distribuicaoDFe(
    consulta: DistribuicaoNfseConsulta,
    opcoes?: DistribuicaoNfseOpcoes,
  ): Promise<ResultadoNfse<DistribuicaoNfse>>;
  /**
   * Todos os eventos de uma NFS-e no ADN (`GET /contribuintes/NFSe/{chave}/Eventos`), sem precisar do tipo e da
   * sequência que `consultarEventos` exige. Sem evento, `documentos` vem vazio. Chave que não referencia o titular do
   * certificado é `recusado` com E2241.
   *
   * **Não conferido no ambiente real**, pelo mesmo motivo de `distribuicaoDFe`: os nomes dos campos da resposta vêm de
   * uma cópia do Swagger publicada por terceiro, a oficial exige certificado, e nada foi enviado ao ADN. Se o serviço
   * responder com outros nomes, a leitura pode falhar com `ErroRespostaInvalida` ou devolver o evento como `outro`.
   */
  distribuicaoEventos(chave: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<EventosDistribuidosNfse>>;
  readonly parametros: ParametrosMunicipais;
}

interface DpsLida {
  readonly id: string;
  readonly tpAmb: string;
  readonly versao: VersaoLeiauteNfse;
  readonly substituta: boolean;
}

function lerDps(xml: string): DpsLida {
  if (!xml.startsWith('<?xml')) {
    throw new ErroDeConfiguracao(
      'DPS sem a declaração XML: a Sefin recusa com E1229; monte com montarDps, que já a inclui, e assine a string dele',
    );
  }
  let root: ElementoXml;
  try {
    root = lerXml(xml).raiz;
  } catch (cause) {
    throw new ErroDeConfiguracao('DPS não é XML bem formado', { cause });
  }
  const inf = primeiroFilho(root, 'infDPS', NFSE_NS);
  if (root.local !== 'DPS' || root.ns !== NFSE_NS || inf === undefined)
    throw new ErroDeConfiguracao('o documento não é uma DPS');
  const tpAmb = primeiroFilho(inf, 'tpAmb', NFSE_NS);
  return {
    id: atributoDe(inf, 'Id') ?? '',
    tpAmb: tpAmb === undefined ? '' : textoDe(tpAmb),
    versao: versaoDe(root),
    substituta: primeiroFilho(inf, 'subst', NFSE_NS) !== undefined,
  };
}

function conferirChave(chave: string): void {
  lerChaveNfse(chave);
}

/** Desfecho `autorizado` da NFS-e gerada, com o `cStat` do documento e o texto da tabela de situações. */
function geradaAutorizada(nfse: NfseLida, v: Omit<NfseGerada, 'nfse' | 'nNFSe' | 'dhProc'>): Autorizado<NfseGerada> {
  const inf = nfse.infNFSe;
  const cStat = inf.cStat;
  const xMotivo = (situacoes.nfse as Record<string, string>)[cStat] ?? 'NFS-e gerada';
  return criarAutorizado({ cStat, xMotivo }, { ...v, nfse, nNFSe: inf.nNFSe, dhProc: inf.dhProc });
}

/** Cria o cliente. Nada é enviado até a primeira operação. */
export function criarClienteNfse(opcoesDoCliente: ClienteNfseOpcoes): ClienteNfse {
  const { transporte: transport, ambiente } = opcoesDoCliente;
  const logger = opcoesDoCliente.logger ?? loggerSilencioso;
  const versaoPadrao = versaoLeiauteDe(opcoesDoCliente.versaoLeiaute);
  const endpointDe = (api: NfseApi, versao: VersaoLeiauteNfse): EndpointResolvido =>
    (
      opcoesDoCliente.endpoint ??
      ((a: NfseApi, amb: Ambiente, v: VersaoLeiauteNfse): EndpointResolvido =>
        nfseEndpoint({ ambiente: amb, api: a, versao: v }))
    )(api, ambiente, versao);
  const tpAmb = tpAmbDoAmbiente(ambiente);

  async function enviar(
    api: NfseApi,
    caminho: string,
    corpo: Record<string, string> | undefined,
    opcoes: EnvioOpcoes | undefined,
    operacao: string,
    versao: VersaoLeiauteNfse = versaoPadrao,
  ): Promise<RespostaTransporte> {
    const endpoint = endpointDe(api, versao);
    const url = `${endpoint.url.replace(/\/+$/, '')}${caminho}`;
    const started = opcoesDoCliente.relogio.agora().getTime();
    const res = await transport.enviar({
      url,
      metodo: corpo === undefined ? 'GET' : 'POST',
      cabecalhos:
        corpo === undefined
          ? { accept: 'application/json' }
          : { accept: 'application/json', 'content-type': 'application/json' },
      ...(corpo === undefined ? {} : { corpo: JSON.stringify(corpo) }),
      endpoint,
      ...(opcoes?.signal === undefined ? {} : { signal: opcoes.signal }),
      ...(opcoesDoCliente.timeoutMs === undefined ? {} : { timeoutMs: opcoesDoCliente.timeoutMs }),
    });
    logger.debug('nfse.envio', {
      operacao,
      status: res.status,
      ms: opcoesDoCliente.relogio.agora().getTime() - started,
    });
    return res;
  }

  function foraDoContrato(operacao: string, res: RespostaTransporte): ErroRespostaInvalida {
    const json = lerJson(res.texto());
    return new ErroRespostaInvalida(`${operacao}: HTTP ${res.status} inesperado`, {
      detalhes: {
        operacao,
        status: res.status,
        codigos: json === undefined ? [] : mensagens(json, 'erros').map((e) => e.codigo),
      },
    });
  }

  async function nfseDe(json: Record<string, unknown>, operacao: string): Promise<{ xml: string; nfse: NfseLida }> {
    const xml = await descomprimirGzipBase64(exigirTexto(json, 'nfseXmlGZipB64', operacao), 'nfseXmlGZipB64');
    return { xml, nfse: lerNfse(xml, operacao) };
  }

  async function emitirDps(
    dps: string,
    opcoes: EnvioOpcoes | undefined,
    operacao: string,
  ): Promise<ResultadoNfse<NfseGerada>> {
    const lida = lerDps(dps);
    if (lida.tpAmb !== tpAmb) {
      throw new ErroDeConfiguracao(`DPS com tpAmb ${lida.tpAmb} num cliente de ${ambiente} (tpAmb ${tpAmb})`, {
        detalhes: { tpAmb: lida.tpAmb, ambiente },
      });
    }
    if (operacao === 'substituir' && !lida.substituta) throw new ErroDeConfiguracao('DPS substituta sem o grupo subst');
    const res = await enviar(
      'sefin',
      '/nfse',
      { dpsXmlGZipB64: await comprimirGzipBase64(dps) },
      opcoes,
      operacao,
      lida.versao,
    );
    const json = lerJson(res.texto());
    if (res.status >= 400 && res.status < 500) return rejeicao(json, res.status, operacao, { versao: lida.versao });
    if ((res.status !== 200 && res.status !== 201) || json === undefined) throw foraDoContrato(operacao, res);
    const chaveAcesso = exigirTexto(json, 'chaveAcesso', operacao);
    const { xml, nfse } = await nfseDe(json, operacao);
    const inf = nfse.infNFSe;
    // A NFS-e tem de ser a desta DPS: chave igual à do Id e DPS embutida com o mesmo Id.
    if (inf?.Id !== `NFS${chaveAcesso}` || inf.DPS?.infDPS?.Id !== lida.id) {
      throw new ErroRespostaInvalida(`${operacao}: a NFS-e devolvida não corresponde à DPS enviada`, {
        detalhes: { operacao, chaveAcesso, idDps: lida.id },
      });
    }
    return geradaAutorizada(nfse, {
      chaveAcesso,
      idDps: lida.id,
      xml,
      alertas: mensagens(json, 'alertas', lida.versao),
      dataHoraProcessamento: texto(json, 'dataHoraProcessamento'),
      versaoAplicativo: texto(json, 'versaoAplicativo'),
    });
  }

  async function registrar(pedido: string, opcoes: EnvioOpcoes | undefined): Promise<ResultadoNfse<EventoRegistrado>> {
    let root: ElementoXml;
    try {
      root = lerXml(pedido).raiz;
    } catch (cause) {
      throw new ErroDeConfiguracao('pedido de evento não é XML bem formado', { cause });
    }
    const inf = primeiroFilho(root, 'infPedReg', NFSE_NS);
    const ch = inf && primeiroFilho(inf, 'chNFSe', NFSE_NS);
    const amb = inf && primeiroFilho(inf, 'tpAmb', NFSE_NS);
    if (root.local !== 'pedRegEvento' || ch === undefined || amb === undefined) {
      throw new ErroDeConfiguracao('o documento não é um pedido de registro de evento');
    }
    if (textoDe(amb) !== tpAmb)
      throw new ErroDeConfiguracao(`pedido de evento com tpAmb ${textoDe(amb)} num cliente de ${ambiente}`);
    if (!pedido.startsWith('<?xml')) throw new ErroDeConfiguracao('pedido de evento sem a declaração XML UTF-8');
    const chave = textoDe(ch);
    conferirChave(chave);
    const body = { pedidoRegistroEventoXmlGZipB64: await comprimirGzipBase64(pedido) };
    const versao = versaoDe(root);
    const res = await enviar('sefin', `/nfse/${chave}/eventos`, body, opcoes, 'evento', versao);
    const json = lerJson(res.texto());
    if (res.status >= 400 && res.status < 500)
      return rejeicao(json, res.status, 'evento', { versao, documento: 'evento' });
    if ((res.status !== 200 && res.status !== 201) || json === undefined) throw foraDoContrato('evento', res);
    const xml = await descomprimirGzipBase64(exigirTexto(json, 'eventoXmlGZipB64', 'evento'), 'eventoXmlGZipB64');
    const ev = lerEvento(xml, 'evento');
    if (ev.chaveAcesso !== chave) throw new ErroRespostaInvalida('evento: o evento devolvido é de outra NFS-e');
    return criarAutorizado({ cStat: situacoes.evento.cStat, xMotivo: situacoes.evento.xMotivo }, ev);
  }

  function assinante(): Assinador {
    if (opcoesDoCliente.assinador === undefined)
      throw new ErroDeConfiguracao('cancelar, solicitarAnaliseFiscal e manifestar precisam de opcoes.assinador');
    return opcoesDoCliente.assinador;
  }

  const eventoOpts = (opcoes: OperacaoNfseOpcoes | undefined): PedidoEventoOpcoes => ({
    ambiente,
    versaoLeiaute: opcoes?.versaoLeiaute ?? versaoPadrao,
    relogio: opcoesDoCliente.relogio,
    ...(opcoesDoCliente.verAplic === undefined ? {} : { verAplic: opcoesDoCliente.verAplic }),
  });

  const parametros = criarParametrosMunicipais({
    transporte: transport,
    endpoint: endpointDe('parametrizacao', versaoPadrao),
    relogio: opcoesDoCliente.relogio,
    logger,
    ...(opcoesDoCliente.cacheParametros === undefined ? {} : { cache: opcoesDoCliente.cacheParametros }),
    ...(opcoesDoCliente.validadeParametrosMs === undefined ? {} : { validadeMs: opcoesDoCliente.validadeParametrosMs }),
    ...(opcoesDoCliente.timeoutMs === undefined ? {} : { timeoutMs: opcoesDoCliente.timeoutMs }),
  });

  return {
    opcoes: opcoesDoCliente,
    ambiente,
    autorizar: (dps: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<NfseGerada>> =>
      emitirDps(dps, opcoes, 'autorizar'),
    substituir: (dps: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<NfseGerada>> =>
      emitirDps(dps, opcoes, 'substituir'),

    async consultar(chave: string, opcoes?: OperacaoNfseOpcoes): Promise<NfseConsultada | undefined> {
      conferirChave(chave);
      const res = await enviar('sefin', `/nfse/${chave}`, undefined, opcoes, 'consultar', opcoes?.versaoLeiaute);
      if (res.status === 404) return undefined;
      const json = lerJson(res.texto());
      if (res.status !== 200 || json === undefined) throw foraDoContrato('consultar', res);
      const { xml, nfse } = await nfseDe(json, 'consultar');
      if (nfse.infNFSe?.Id !== `NFS${chave}`)
        throw new ErroRespostaInvalida('consultar: a NFS-e devolvida é de outra chave');
      return { chaveAcesso: chave, xml, nfse };
    },

    async consultarDps(
      idDps: string,
      opcoes?: ConsultaDpsOpcoes,
    ): Promise<{ readonly idDps: string; readonly chaveAcesso: string } | undefined> {
      if (!/^DPS\d{8}[0-9A-Z]{14}\d{20}$/.test(idDps)) throw new ErroDeConfiguracao(`Id de DPS inválido: ${idDps}`);
      const res = await enviar('sefin', `/dps/${idDps}`, undefined, opcoes, 'consultarDps', opcoes?.versaoLeiaute);
      const json = lerJson(res.texto());
      if (res.status === 404) {
        if (opcoes?.ausenciaConfirmada === true && json === undefined && res.texto().trim() !== '') {
          throw foraDoContrato('consultarDps', res);
        }
        return undefined;
      }
      if (res.status !== 200 || json === undefined) throw foraDoContrato('consultarDps', res);
      const chaveAcesso = exigirTexto(json, 'chaveAcesso', 'consultarDps');
      conferirChave(chaveAcesso);
      return { idDps, chaveAcesso };
    },

    registrarEvento: registrar,

    async cancelar(pedido: CancelamentoPedido, opcoes?: OperacaoNfseOpcoes): Promise<ResultadoNfse<EventoRegistrado>> {
      const r = montarPedidoCancelamento(pedido, eventoOpts(opcoes));
      if (!r.ok) throw new ErroDeValidacao('pedido de cancelamento inválido', r.ocorrencias);
      return registrar(await assinarPedidoEvento(r.valor, assinante()), opcoes);
    },

    async solicitarAnaliseFiscal(
      pedido: AnaliseFiscalPedido,
      opcoes?: OperacaoNfseOpcoes,
    ): Promise<ResultadoNfse<EventoRegistrado>> {
      const r = montarPedidoAnaliseFiscal(pedido, eventoOpts(opcoes));
      if (!r.ok) throw new ErroDeValidacao('pedido de análise fiscal inválido', r.ocorrencias);
      return registrar(await assinarPedidoEvento(r.valor, assinante()), opcoes);
    },

    async manifestar(
      pedido: ManifestacaoPedido,
      opcoes?: OperacaoNfseOpcoes,
    ): Promise<ResultadoNfse<EventoRegistrado>> {
      const r = montarPedidoManifestacao(pedido, eventoOpts(opcoes));
      if (!r.ok) throw new ErroDeValidacao('pedido de manifestação inválido', r.ocorrencias);
      return registrar(await assinarPedidoEvento(r.valor, assinante()), opcoes);
    },

    async consultarEventos(
      chave: string,
      filtro: FiltroEventos,
      opcoes?: ConsultaEventosNfseOpcoes,
    ): Promise<readonly EventoRegistrado[]> {
      conferirChave(chave);
      const { tpEvento, nSeqEvento } = filtro ?? ({} as Partial<FiltroEventos>);
      if (tpEvento === undefined || nSeqEvento === undefined) {
        throw new ErroDeConfiguracao(
          'consultarEventos precisa de tpEvento e nSeqEvento: a Sefin responde 405 sem o tipo e 404 sem a sequência ' +
            '(GET /nfse/{chave}/eventos/{tipo}/{seq}, observado na produção restrita em 28/09/2026)',
        );
      }
      if (!/^\d{6}$/.test(tpEvento)) throw new ErroDeConfiguracao(`código de evento inválido: ${tpEvento}`);
      if (!Number.isSafeInteger(nSeqEvento) || nSeqEvento < 1) {
        throw new ErroDeConfiguracao(`nSeqEvento inválido: ${nSeqEvento}`);
      }
      const res = await enviar(
        'sefin',
        `/nfse/${chave}/eventos/${tpEvento}/${nSeqEvento}`,
        undefined,
        opcoes,
        'consultarEventos',
        opcoes?.versaoLeiaute,
      );
      const json = lerJson(res.texto());
      // 404 é "evento não registrado", com qualquer corpo: o do evento inexistente não foi observado (o do caminho sem a
      // sequência é a página HTML do IIS). Quem vai concluir que o evento não existe pede `ausenciaConfirmada`.
      if (res.status === 404) {
        if (opcoes?.ausenciaConfirmada === true && json === undefined && res.texto().trim() !== '') {
          throw foraDoContrato('consultarEventos', res);
        }
        return [];
      }
      if (res.status !== 200 || json === undefined) throw foraDoContrato('consultarEventos', res);
      const out: EventoRegistrado[] = [];
      for (const d of documentosDosEventos(json, 'consultarEventos')) {
        const xml = d.duplo
          ? await gunzipBase64Duplo(d.b64, 'arquivoXml')
          : await descomprimirGzipBase64(d.b64, 'eventoXmlGZipB64');
        const ev = lerEvento(xml, 'consultarEventos');
        if (ev.chaveAcesso !== chave)
          throw new ErroRespostaInvalida('consultarEventos: o evento devolvido é de outra NFS-e');
        out.push(ev);
      }
      return out;
    },

    async distribuicaoDFe(
      consulta: DistribuicaoNfseConsulta,
      opcoes: DistribuicaoNfseOpcoes = {},
    ): Promise<ResultadoNfse<DistribuicaoNfse>> {
      const { caminho, nsu } = caminhoDaDistribuicao(consulta, opcoes.interessado);
      const res = await enviar('adnContribuintes', caminho, undefined, opcoes, 'distribuicaoDFe');
      const r = await lerDistribuicao(res, nsu, opcoes.interessado !== undefined);
      logger.info('nfse.distribuicao', {
        cStat: r.cStat,
        ...(r.tipo === 'autorizado' ? { ultNSU: r.valor.ultNSU, documentos: r.valor.documentos.length } : {}),
      });
      return r;
    },

    async distribuicaoEventos(chave: string, opcoes?: EnvioOpcoes): Promise<ResultadoNfse<EventosDistribuidosNfse>> {
      conferirChave(chave);
      const res = await enviar('adnContribuintes', `/NFSe/${chave}/Eventos`, undefined, opcoes, 'distribuicaoEventos');
      return lerEventosDistribuidos(res, chave);
    },

    parametros,
  };
}

/** Desfecho de `resolverEnvioSemResposta`, com a mesma forma do resolvedor da NF-e e do MDF-e. */
export type ResolucaoEnvio =
  /** A DPS gerou NFS-e: `resultado` é o desfecho que a emissão teria devolvido, e `nfse` a leitura da consulta. */
  | {
      readonly acao: 'concluida';
      readonly chaveAcesso: string;
      readonly nfse: NfseConsultada;
      readonly resultado: Autorizado<NfseGerada>;
    }
  /** A Sefin não tem NFS-e para esta DPS: reenvie `dpsAssinada`, exatamente os mesmos bytes. */
  | { readonly acao: 'reenviar'; readonly dpsAssinada: string }
  /**
   * Existe NFS-e para o Id desta DPS, mas de outro conteúdo: a DPS embutida nela tem outro DigestValue. Não reenvie:
   * recupere a NFS-e registrada (`nfse`) e descarte a DPS local.
   */
  | { readonly acao: 'divergente'; readonly chaveAcesso: string; readonly nfse: NfseConsultada }
  /**
   * A consulta respondeu sem decidir: a DPS consta como processada, mas a NFS-e da chave não foi encontrada ou é de
   * outra DPS, ou o envio voltou E0014 e a consulta da DPS não a acha. Tente de novo mais tarde, sem reenviar e sem
   * descartar a DPS local. `motivo` diz o que a consulta mostrou; `chaveAcesso` é a que a consulta da DPS devolveu.
   */
  | { readonly acao: 'indefinida'; readonly motivo: string; readonly chaveAcesso?: string };

/** DigestValue da assinatura de um elemento `DPS` (a própria raiz ou o primeiro descendente). */
function digestDaDps(xml: string): string | undefined {
  let root: ElementoXml;
  try {
    root = lerXml(xml.replace(/^<\?xml[^?]*\?>/, '')).raiz;
  } catch {
    return undefined;
  }
  let dps: ElementoXml | undefined;
  for (const d of descendentes(root)) {
    if (d.local === 'DPS' && d.ns === NFSE_NS) {
      dps = d;
      break;
    }
  }
  const sig = dps && primeiroFilho(dps, 'Signature', XMLDSIG_NS);
  if (sig === undefined) return undefined;
  for (const d of descendentes(sig)) if (d.local === 'DigestValue' && d.ns === XMLDSIG_NS) return textoDe(d).trim();
  return undefined;
}

/**
 * Depois de um envio sem resposta (timeout, conexão caída) ou recusado com E0014, descobre se a DPS gerou NFS-e:
 * consulta pelo Id da DPS e, achando a chave, lê a NFS-e. Nunca monte outra DPS para o mesmo número antes disso: a
 * Sefin responderia E0014 (série e número já usados) ou geraria uma segunda nota se o número mudasse.
 *
 * `anterior` é o desfecho do envio, quando houve um. Com a E0014 (a Sefin diz que a DPS já gerou NFS-e), a DPS que a
 * consulta não acha é `indefinida`, não `reenviar`: o reenvio voltaria E0014 de novo. `opcoes.signal` cancela as
 * consultas (lança o `ErroTransporte` com `code: 'cancelado'`). Se `reenviar` for motivo para apagar a DPS, passe
 * `opcoes.ausenciaConfirmada`.
 */
export async function resolverEnvioSemResposta(
  cliente: ClienteNfse,
  dpsAssinada: string,
  anterior?: ResultadoNfse<NfseGerada>,
  opcoes?: Pick<ConsultaDpsOpcoes, 'signal' | 'ausenciaConfirmada'>,
): Promise<ResolucaoEnvio> {
  const { id, tpAmb, versao } = lerDps(dpsAssinada);
  // A consulta vai ao endereço para onde esta DPS foi, mesmo que o cliente já esteja na outra versão.
  const consulta: ConsultaDpsOpcoes = { ...opcoes, versaoLeiaute: versao };
  // O Id da DPS não carrega o ambiente: série e número repetidos em produção e em homologação dariam outra NFS-e.
  if (tpAmb !== tpAmbDoAmbiente(cliente.ambiente)) {
    throw new ErroDeConfiguracao(
      `DPS com tpAmb ${tpAmb} num cliente de ${cliente.ambiente}: consulte no ambiente da DPS`,
    );
  }
  const dps = await cliente.consultarDps(id, consulta);
  if (dps === undefined) {
    if (anterior?.tipo === 'recusado' && situacoes.duplicidade.codigos.includes(anterior.cStat)) {
      return {
        acao: 'indefinida',
        motivo: `o envio voltou ${anterior.cStat}, mas a consulta da DPS não acha a NFS-e gerada por ela`,
      };
    }
    return { acao: 'reenviar', dpsAssinada };
  }
  const nfse = await cliente.consultar(dps.chaveAcesso, consulta);
  if (nfse === undefined) {
    return {
      acao: 'indefinida',
      motivo: 'a DPS consta como processada, mas a NFS-e não foi encontrada',
      chaveAcesso: dps.chaveAcesso,
    };
  }
  if (nfse.nfse.infNFSe?.DPS?.infDPS?.Id !== id) {
    return { acao: 'indefinida', motivo: 'a NFS-e da consulta não corresponde à DPS', chaveAcesso: dps.chaveAcesso };
  }
  // Mesmo Id não prova o mesmo conteúdo: série e número repetidos com outra DPS também caem aqui. Só um DigestValue
  // presente dos dois lados e diferente prova outra DPS; sem ele (a Sefin não devolver a assinatura), vale o Id.
  const nosso = digestDaDps(dpsAssinada);
  const registrado = digestDaDps(nfse.xml);
  if (nosso !== undefined && registrado !== undefined && nosso !== registrado) {
    return { acao: 'divergente', chaveAcesso: dps.chaveAcesso, nfse };
  }
  const outcome = geradaAutorizada(nfse.nfse, {
    chaveAcesso: dps.chaveAcesso,
    idDps: id,
    xml: nfse.xml,
    alertas: [],
    dataHoraProcessamento: undefined,
    versaoAplicativo: undefined,
  });
  return { acao: 'concluida', chaveAcesso: dps.chaveAcesso, nfse, resultado: outcome };
}
