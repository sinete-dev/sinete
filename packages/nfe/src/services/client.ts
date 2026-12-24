/**
 * Serviços da NF-e 4.00 sobre o `@sinete/transport` e a assinatura do `@sinete/core/xml`: status, autorização síncrona e
 * assíncrona (recibo e consulta do recibo com política de espera), consulta protocolo, eventos (cancelamento,
 * cancelamento por substituição, CC-e, manifestação do destinatário no AN), inutilização, consulta cadastro e
 * Distribuição DF-e. Contingência SVC por dado: o autorizador SVC-AN ou SVC-RS de cada UF vem do `@sinete/transport`.
 *
 * Todo desfecho que chega a uma resposta da SEFAZ é um `ResultadoSefaz` do core (autorizado, rejeitado, denegado,
 * pendente), com a dica do `@sinete/rejeicoes` na rejeição. Os documentos processados (`nfeProc`, `procEventoNFe`,
 * `ProcInutNFe`) são montados por splice: o XML assinado entra byte a byte, o protocolo entra como fatia da resposta.
 *
 * Idempotência da autorização (MOC 7.0, Visão Geral; RV de duplicidade 204 e 539): grave o XML assinado antes de
 * enviar; se o envio ficar sem resposta (timeout, conexão caída), nunca gere outro `cNF` nem outro `dhEmi` para o mesmo
 * número. Consulte a chave (`resolverEnvioSemResposta`) e, se ela não constar, reenvie exatamente os mesmos bytes.
 */

import type { Ambiente, Assinador, CUf, Logger, Recusado, Relogio, ResultadoSefaz, Uf } from '@sinete/core';
import {
  criarAutorizado,
  criarDenegado,
  criarPendente,
  ErroDeConfiguracao,
  ErroDeValidacao,
  ErroRespostaInvalida,
  ErroServicoNaoOferecido,
  loggerSilencioso,
  tpAmbDoAmbiente,
  ufPorCUf,
  ufPorSigla,
} from '@sinete/core';
import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { assinarXml, elementosFilhos, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import type { ComplexType, OcorrenciaSchema } from '@sinete/schemas';
import { decodificar, decodificarXml, serializar, serializarRaiz, validar } from '@sinete/schemas';
import type { TRetConsCad_infCons_infCad } from '@sinete/schemas/nfe/consulta-cadastro/PL_010d';
import { ConsCadElement, TRetConsCad } from '@sinete/schemas/nfe/consulta-cadastro/PL_010d';
import { consSitNFeElement, TProtNFe, TRetConsSitNFe } from '@sinete/schemas/nfe/consulta-protocolo/PL_010d';
import type { distDFeInt, resEvento, resNFe } from '@sinete/schemas/nfe/dist-dfe/PL_NFeDistDFe_104';
import {
  distDFeIntElement,
  resEventoElement,
  resNFeElement,
  retDistDFeInt,
} from '@sinete/schemas/nfe/dist-dfe/PL_NFeDistDFe_104';
import { TEvento_infEvento as TEventoAceiteNotaCredito } from '@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d';
import { TEvento_infEvento as TEventoCanc, TRetEnvEvento } from '@sinete/schemas/nfe/evento-cancelamento/PL_010d';
import { TEvento_infEvento as TEventoCancelamentoDeEvento } from '@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d';
import type { TEvento_infEvento_detEvento as DetCancSubst } from '@sinete/schemas/nfe/evento-cancelamento-substituicao/PL_010d';
import { TEvento_infEvento as TEventoCancSubst } from '@sinete/schemas/nfe/evento-cancelamento-substituicao/PL_010d';
import type { TEvento_infEvento_detEvento as DetCce } from '@sinete/schemas/nfe/evento-cce/PL_010d';
import { TEvento_infEvento as TEventoCce } from '@sinete/schemas/nfe/evento-cce/PL_010d';
import { TEvento_infEvento as TEventoCiencia } from '@sinete/schemas/nfe/evento-ciencia-operacao/PL_010d';
import { TEvento_infEvento as TEventoConfirmacao } from '@sinete/schemas/nfe/evento-confirmacao-operacao/PL_010d';
import { TEvento_infEvento as TEventoCreditoAtividade } from '@sinete/schemas/nfe/evento-credito-atividade/PL_010d';
import { TEvento_infEvento as TEventoCreditoCombustivel } from '@sinete/schemas/nfe/evento-credito-combustivel/PL_010d';
import { TEvento_infEvento as TEventoCreditoPresumido } from '@sinete/schemas/nfe/evento-credito-presumido/PL_010d';
import { TEvento_infEvento as TEventoDesconhecimento } from '@sinete/schemas/nfe/evento-desconhecimento-operacao/PL_010d';
import { TEvento_infEvento as TEventoFornecimentoNaoRealizado } from '@sinete/schemas/nfe/evento-fornecimento-nao-realizado/PL_010d';
import { TEvento_infEvento as TEventoImobilizacao } from '@sinete/schemas/nfe/evento-imobilizacao/PL_010d';
import { TEvento_infEvento as TEventoImportacaoNaoIsenta } from '@sinete/schemas/nfe/evento-importacao-nao-isenta/PL_010d';
import { TEvento_infEvento as TEventoNaoRealizada } from '@sinete/schemas/nfe/evento-operacao-nao-realizada/PL_010d';
import { TEvento_infEvento as TEventoPerdaTransporteAdquirente } from '@sinete/schemas/nfe/evento-perda-transporte-adquirente/PL_010d';
import { TEvento_infEvento as TEventoPerdaTransporteFornecedor } from '@sinete/schemas/nfe/evento-perda-transporte-fornecedor/PL_010d';
import { TEvento_infEvento as TEventoPrevisaoEntrega } from '@sinete/schemas/nfe/evento-previsao-entrega/PL_010d';
import { TEvento_infEvento as TEventoQuitacao } from '@sinete/schemas/nfe/evento-quitacao/PL_010d';
import type { TEvento_infEvento_detEvento as DetSucessaoCbs } from '@sinete/schemas/nfe/evento-sucessao-cbs/PL_010d';
import { TEvento_infEvento as TEventoSucessaoCbs } from '@sinete/schemas/nfe/evento-sucessao-cbs/PL_010d';
import type { TEvento_infEvento_detEvento as DetSucessaoIbs } from '@sinete/schemas/nfe/evento-sucessao-ibs/PL_010d';
import { TEvento_infEvento as TEventoSucessaoIbs } from '@sinete/schemas/nfe/evento-sucessao-ibs/PL_010d';
import { TInutNFe_infInut, TRetInutNFe } from '@sinete/schemas/nfe/inutilizacao/PL_010d';
import { TRetConsReciNFe, TRetEnviNFe } from '@sinete/schemas/nfe/PL_010i';
import { consStatServElement, TRetConsStatServ } from '@sinete/schemas/nfe/status-servico/PL_009q';
import type { EndpointResolvido, NfeServico, Transporte } from '@sinete/transport';
import { inutilizacaoEncerrada, nfceEndpoint, nfeContingenciaDaUf, nfeEndpoint } from '@sinete/transport';
import type { ChaveAcesso } from '@sinete/validators';
import { lerChaveAcesso, lerCnpj, lerCpf } from '@sinete/validators';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import type { ItemDoCreditoPresumido } from './credito-presumido.ts';
import { detCreditoPresumido } from './credito-presumido.ts';
import type {
  EventoCancelavel,
  ItemDeCombustivelConsumido,
  ItemDoCreditoDaAtividade,
  ItemImobilizado,
  ItemNaoFornecido,
  ItemNaoIsento,
  ItemPerdido,
  ItemPerdidoPeloFornecedor,
} from './eventos-rtc.ts';
import {
  detAceiteNotaCredito,
  detCancelamentoDeEvento,
  detCreditoAtividade,
  detCreditoCombustivel,
  detFornecimentoNaoRealizado,
  detImobilizacao,
  detImportacaoNaoIsenta,
  detPerdaDoAdquirente,
  detPerdaDoFornecedor,
  detPrevisaoEntrega,
  detQuitacao,
  detRespostaDaSucessao,
} from './eventos-rtc.ts';
import { descomprimirGzipBase64 } from './gzip.ts';
import { cstatEm, exigeProtocolo, rejeitado } from './outcome.ts';
import type { DocumentoAssinado } from './proc.ts';
import { documentoAssinado, envelope, NFE_NS, recortarElemento } from './proc.ts';
import type { RespostaSoap } from './soap.ts';
import { chamar } from './soap.ts';

// ---------------------------------------------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------------------------------------------

/** CNPJ ou CPF de quem assina um evento ou consulta a distribuição. */
export type AutorDocumento =
  | { readonly CNPJ: string; readonly CPF?: never }
  | { readonly CPF: string; readonly CNPJ?: never };

/** Espera injetável (testes passam uma que não dorme). */
export type Espera = (ms: number, signal?: AbortSignal) => Promise<void>;

export interface ClienteNfeOpcoes {
  readonly transporte: Transporte;
  /** Assina NF-e, eventos e inutilização (A1 WebCrypto, A3 via PKCS#11, HSM). */
  readonly assinador: Assinador;
  readonly ambiente: Ambiente;
  /**
   * UF dos serviços que não partem de um documento: status do serviço, inutilização, recibo consultado sem a NF-e,
   * `cUFAutor` padrão da distribuição e fuso da manifestação. Autorização, consulta, recibo com a NF-e e eventos da
   * própria nota vão ao autorizador da chave (cUF e tpEmis), seja qual for esta UF; sem ela, os serviços que precisam
   * dela lançam `ErroDeConfiguracao`.
   */
  readonly uf?: Uf;
  /** Relógio de emissão: `dhEvento`, número do lote. */
  readonly relogio: Relogio;
  readonly logger?: Logger;
  /** Prazo por requisição; padrão o do transporte. */
  readonly timeoutMs?: number;
  /** Fuso do emitente em minutos; padrão o da UF da chave nos eventos e o de `uf` na manifestação (`data/fusos.json`). */
  readonly deslocamentoMin?: number;
  /**
   * `svc`: o status do serviço e o recibo consultado sem a NF-e vão ao SVC-AN ou SVC-RS de `uf`. Não vale para o que
   * parte de um documento: a NF-e assinada em SVC (tpEmis 6 ou 7, na chave) vai ao SVC que a chave diz, e a assinada
   * fora dele vai à UF, com ou sem esta opção.
   */
  readonly contingencia?: 'svc';
  /** CNPJ ou CPF do titular do certificado: autor da manifestação, interessado da distribuição, emitente da inutilização. */
  readonly autor?: AutorDocumento;
  readonly esperar?: Espera;
  /**
   * Sobrepõe o endpoint da NFC-e (modelo 65) por serviço e UF. Sem ela, vale a tabela da NFC-e do `@sinete/transport`
   * (`nfceEndpoint`), que em várias UFs (SP, MG, PR, RS, SVRS) é outro host que o da NF-e. A NFC-e não tem SVC: com
   * `contingencia: 'svc'`, o documento modelo 65 continua indo ao autorizador normal da NFC-e.
   */
  readonly endpointNfce?: (servico: NfeServico, uf: Uf) => EndpointResolvido;
  /** Gerador de `idLote` (até 15 dígitos); padrão: os milissegundos do relógio. */
  readonly idLote?: () => string;
  /**
   * O titular emite NF-e sem inscrição estadual, como contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). A
   * autorização dessa NF-e é só na SVRS (RV C17-11, rejeição 166), e os eventos de autoria do emitente dela também
   * (RV 1P10-40, rejeição 188), menos na série 890 a 919. Com a NF-e assinada na mão (`autorizar`, `consultar` e
   * `consultarRecibo` com ela) o cliente vê a falta de `emit/IE` sozinho; esta opção é para o que parte só da chave:
   * cancelamento, carta de correção, consulta e recibo sem a nota (o recibo sem a nota vai à SVRS no modelo 55). A série 890 a
   * 919 é exceção só dos eventos. Não vale para a NFC-e, que não admite emitente sem
   * IE (RV C17-42, rejeição 156).
   */
  readonly contribuinteExclusivoIbsCbs?: boolean;
}

/** Opções de toda chamada que vai à rede. */
export interface EnvioOpcoes {
  /** Cancela a requisição em curso. */
  readonly signal?: AbortSignal;
}

/** Opções da consulta de um recibo. */
export interface ConsultaReciboOpcoes extends EnvioOpcoes {
  /**
   * Modelo do lote, para escolher o serviço (NFC-e vai pelo `nfceEndpoint`). Com a NF-e assinada o modelo vem da
   * chave e este campo, se vier, tem de bater; sem ela, é obrigatório para NFC-e e o padrão é 55.
   */
  readonly mod?: '55' | '65';
}

/** Política de consulta do recibo (autorização assíncrona). */
export interface PoliticaRecibo extends ConsultaReciboOpcoes {
  /** Consultas no máximo. Padrão 10. */
  readonly maxTentativas?: number;
  /** Espera antes da primeira consulta e mínima entre consultas. Padrão 2 000 ms (o MOC pede aguardar o tMed). */
  readonly esperaMinimaMs?: number;
  /** Fator de crescimento da espera. Padrão 1,5. */
  readonly multiplicador?: number;
  /** Teto da espera. Padrão 30 000 ms. */
  readonly esperaMaximaMs?: number;
}

// ---------------------------------------------------------------------------------------------------------------
// Valores dos desfechos
// ---------------------------------------------------------------------------------------------------------------

/** Status do serviço (cStat 107). */
export interface StatusServico {
  readonly cUF: string;
  readonly verAplic: string;
  readonly dhRecbto: string;
  /** Tempo médio de resposta, em segundos. */
  readonly tMed?: string;
  readonly dhRetorno?: string;
  readonly xObs?: string;
}

/** Protocolo de uma NF-e (autorização ou denegação). */
export interface ProtocoloNfe {
  readonly chNFe: string;
  readonly cStat: string;
  readonly xMotivo: string;
  readonly nProt?: string;
  readonly dhRecbto: string;
  readonly digVal?: string;
  readonly verAplic: string;
  /** `protNFe` como veio na resposta (fatia do texto). */
  readonly protNFe: string;
  /**
   * `nfeProc` com a NF-e assinada byte a byte e o `protNFe`; presente quando a NF-e assinada é conhecida e o `digVal`
   * do protocolo confere com o DigestValue dela.
   */
  readonly nfeProc?: string;
}

/**
 * Rejeição da NF-e. `loteProcessado` quer dizer que ela veio no protocolo da nota, com o lote já julgado. Sem o campo, a
 * recusa é do pedido (o envio ou a consulta do recibo), e um lote recebido antes ainda pode estar na fila.
 */
export interface RecusadoAutorizacao extends Recusado {
  readonly loteProcessado?: true;
}

/** Desfecho da autorização: autorizada, denegada (número consumido), rejeitada ou pendente (recibo em `referencia`). */
export type ResultadoAutorizacao = Exclude<ResultadoSefaz<ProtocoloNfe, ProtocoloNfe>, Recusado> | RecusadoAutorizacao;

/** Situação da NF-e na consulta protocolo. */
export interface ConsultaNfe {
  readonly chNFe: string;
  readonly situacao: 'autorizada' | 'cancelada' | 'denegada';
  readonly protocolo?: ProtocoloNfe;
  /** `procEventoNFe` devolvidos, como fatias da resposta. */
  readonly eventos: readonly string[];
  /** Com a NF-e assinada dada: o `digVal` do protocolo é o DigestValue dela. */
  readonly digValConfere?: boolean;
}

/** Recusa da consulta. No 124 (a chave só tem o EPEC), `eventos` traz o `procEventoNFe` do EPEC. */
export interface RecusadoConsulta extends Recusado {
  readonly eventos?: readonly string[];
}

export type ResultadoConsulta = Exclude<ResultadoSefaz<ConsultaNfe, ConsultaNfe>, Recusado> | RecusadoConsulta;

/** Evento registrado (cStat 135, 136 ou 155). */
export interface EventoRegistrado {
  readonly chNFe: string;
  readonly tpEvento: string;
  readonly nSeqEvento: string;
  readonly nProt?: string;
  readonly dhRegEvento: string;
  /** `retEvento` como veio na resposta. */
  readonly retEvento: string;
  /** Evento assinado + `retEvento`. */
  readonly procEventoNFe: string;
}

export type ResultadoEvento = ResultadoSefaz<EventoRegistrado, never>;

/** Recusa do EPEC. No 142 (emitente bloqueado), `pendentes` traz as chaves dos EPEC sem NF-e, até 50 (`chNFePend`). */
export interface RecusadoEpec extends Recusado {
  readonly pendentes?: readonly string[];
}

export type ResultadoEpec = Exclude<ResultadoEvento, Recusado> | RecusadoEpec;

/** Inutilização homologada (cStat 102). */
export interface Inutilizacao {
  readonly nProt?: string;
  readonly dhRecbto: string;
  readonly retInutNFe: string;
  readonly procInutNFe: string;
}

/**
 * Protocolo da inutilização que já valia para a mesma faixa, trazido pelo 563 (MOC 7.0 Visão Geral, tabela 5-12,
 * regra I07). Não existe consulta de inutilização na NF-e 4.00: depois de um pedido sem resposta, reenviar a mesma
 * faixa e ler este campo é o único caminho para guardar o `nProt` que valeu. O `procInutNFe` não se monta com ele,
 * porque a resposta 563 não é a homologação.
 */
export interface InutilizacaoAnterior {
  readonly nProt: string;
  /** `retInutNFe` do 563 como veio na resposta. */
  readonly retInutNFe: string;
}

/** Recusa da inutilização; no 563 com protocolo, `anterior` traz o protocolo da faixa já inutilizada. */
export interface RecusadoInutilizacao extends Recusado {
  readonly anterior?: InutilizacaoAnterior;
}

export type ResultadoInutilizacao = Exclude<ResultadoSefaz<Inutilizacao, never>, Recusado> | RecusadoInutilizacao;

export interface Cadastro {
  readonly UF: string;
  readonly dhCons: string;
  readonly infCad: readonly TRetConsCad_infCons_infCad[];
}

/** Documento devolvido pela Distribuição DF-e, já descompactado. */
export interface DocumentoDistribuido {
  readonly NSU: string;
  /** Schema que o AN informa (`resNFe_v1.01.xsd`, `procNFe_v4.00.xsd`...). */
  readonly schema: string;
  readonly tipo: 'resNFe' | 'resEvento' | 'procNFe' | 'procEventoNFe' | 'outro';
  /** XML como veio dentro do gzip. Guarde este texto; não reserialize. */
  readonly xml: string;
  readonly resNFe?: resNFe;
  readonly resEvento?: resEvento;
}

export interface Distribuicao {
  readonly ultNSU: string;
  readonly maxNSU: string;
  readonly dhResp: string;
  readonly documentos: readonly DocumentoDistribuido[];
}

export type ManifestacaoTipo = 'ciencia' | 'confirmacao' | 'desconhecimento' | 'nao-realizada';

export interface AutorizarOpcoes extends EnvioOpcoes {
  /**
   * `indSinc` 1 (padrão) ou 0 (lote assíncrono com recibo). O assíncrono acaba até 01/02/2027 em homologação e em
   * 05/04/2027 em produção: depois disso, a SEFAZ recusa o `false` com 129 (NT 2023.002 v1.02, regra GAP03a-6).
   */
  readonly sincrono?: boolean;
}

/** Opções do status do serviço. */
export interface StatusServicoOpcoes extends EnvioOpcoes {
  /** `65` consulta o autorizador da NFC-e. Padrão 55. */
  readonly mod?: '55' | '65';
}

export interface CancelamentoPedido {
  readonly chave: string;
  readonly nProt: string;
  readonly xJust: string;
  /** Padrão: o CNPJ ou CPF do emitente na chave. */
  readonly autor?: AutorDocumento;
}

export interface CancelamentoSubstituicaoPedido {
  readonly chave: string;
  readonly nProt: string;
  readonly xJust: string;
  /** Chave da NFC-e que substitui a cancelada. */
  readonly chNFeRef: string;
  readonly cOrgaoAutor: string;
  readonly tpAutor?: '1';
  readonly verAplic: string;
  readonly autor?: AutorDocumento;
}

export interface CartaCorrecaoPedido {
  readonly chave: string;
  readonly xCorrecao: string;
  /** 1 a 20; cada CC-e nova substitui a anterior e leva o sequencial seguinte. */
  readonly nSeqEvento: number;
  readonly autor?: AutorDocumento;
}

export interface ManifestacaoPedido {
  readonly chave: string;
  readonly tipo: ManifestacaoTipo;
  /** Obrigatória na operação não realizada (15 a 255 caracteres). */
  readonly xJust?: string;
  readonly autor?: AutorDocumento;
}

/** O que os eventos da reforma tributária (NT 2026.011) têm em comum no pedido. */
export interface EventoRtcOpcoes {
  /**
   * `cOrgao` do evento. A NT 2026.011 só diz "código da UF para este evento", e só no cancelamento (110001), então o
   * padrão é a UF de quem solicita. Não foi conferido na SEFAZ: se ela recusar com 250 ou 657, informe aqui o código que
   * ela pedir.
   */
  readonly cOrgao?: string;
  /** Versão do aplicativo (`verAplic`, até 20 caracteres); padrão `sinete <versão do @sinete/nfe>`. */
  readonly verAplic?: string;
  /**
   * Recebe o `<evento>` assinado antes do envio, que espera a promessa. Guarde-o: se a resposta se perder, o reenvio com
   * o mesmo número volta com 573, sem o protocolo, e este texto é o que diz o que foi pedido. O reenvio monta e
   * assina outro evento, e chama esta função de novo: guarde cada um, sem trocar o anterior. Se lançar, nada é enviado.
   */
  readonly aoAssinar?: (eventoAssinado: string) => void | Promise<void>;
}

export interface CreditoPresumidoPedido extends EventoRtcOpcoes {
  /** Chave da NF-e de aquisição que dá direito ao crédito. */
  readonly chave: string;
  /**
   * Quem solicita: `1` o emitente, na nota de entrada que ele mesmo emitiu (tpNF 0), ou `2` o destinatário, na nota de
   * saída do fornecedor (tpNF 1). Trocado, é recusado: 1347, 574, 575 ou 213.
   */
  readonly tpAutor: '1' | '2';
  readonly itens: readonly ItemDoCreditoPresumido[];
  /** UF de quem solicita (`cOrgaoAutor`). Padrão: a da chave para o emitente e `ClienteNfeOpcoes.uf` para o destinatário. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. O evento não se cancela, e cada solicitação nova da mesma nota soma às anteriores e leva o número
   * seguinte. Sem resposta, reenvie com o mesmo número: 573 quer dizer que ele já está registrado, e o seguinte pediria o
   * crédito de novo.
   */
  readonly nSeqEvento?: number;
  /** Padrão: o emitente da chave ou, para o destinatário, `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
  /**
   * Com o dataset do IBS/CBS (`carregarDatasetEmbarcado()`), confere cada código com a tabela `cCredPres` antes de
   * assinar: se existe, se é de evento e quais tributos exige ou veda. Sem ele, quem confere é a SEFAZ.
   */
  readonly dataset?: DatasetIbsCbs;
}

export interface QuitacaoPedido extends EventoRtcOpcoes {
  /** Chave da NF-e paga por inteiro. */
  readonly chave: string;
  /**
   * Quem informa: `1` o emitente, na nota de saída (tpNF 1), ou `2` o destinatário, na nota de entrada (tpNF 0). Trocado,
   * o evento é recusado, e o código varia: 1347, 574, 575 ou 213.
   */
  readonly tpAutor: '1' | '2';
  /** UF de quem informa (`cOrgaoAutor`). Padrão: a da chave para o emitente e `ClienteNfeOpcoes.uf` para o destinatário. */
  readonly ufAutor?: Uf;
  /** 1 a 99, padrão 1. Sem resposta, reenvie com o mesmo número: 573 quer dizer que ele já está registrado. */
  readonly nSeqEvento?: number;
  /** Padrão: o emitente da chave ou, para o destinatário, `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
}

export interface PrevisaoEntregaPedido extends EventoRtcOpcoes {
  /** Chave da NF-e emitida. */
  readonly chave: string;
  /** Nova previsão de entrega ou de disponibilização (`AAAA-MM-DD`), da emissão até 3 meses depois dela. */
  readonly dPrevEntrega: string;
  /** UF do emitente (`cOrgaoAutor`). Padrão: a da chave. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. Cada atualização da mesma nota substitui a anterior e leva o número seguinte. Sem resposta,
   * reenvie com o mesmo número: 573 quer dizer que ele já está registrado.
   */
  readonly nSeqEvento?: number;
  /** Padrão: o CNPJ ou CPF do emitente na chave. */
  readonly autor?: AutorDocumento;
}

export interface AceiteNotaCreditoPedido extends EventoRtcOpcoes {
  /** Chave da nota de crédito recebida (`finNFe` 5), do tipo 01 (multa e juros) ou 04 (redução de valores). */
  readonly chave: string;
  /** `true` concorda com os valores lançados a débito na apuração, e `false` não concorda. */
  readonly aceita: boolean;
  /** UF do destinatário (`cOrgaoAutor`). Padrão: `ClienteNfeOpcoes.uf`. */
  readonly ufAutor?: Uf;
  /** 1 a 99, padrão 1. Uma resposta nova substitui a anterior e leva o número seguinte. */
  readonly nSeqEvento?: number;
  /** O destinatário da nota de crédito. Padrão: `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
}

export interface ImobilizacaoPedido extends EventoRtcOpcoes {
  /** Chave da NF-e de compra. */
  readonly chave: string;
  readonly itens: readonly ItemImobilizado[];
  /** UF de quem comprou (`cOrgaoAutor`). Padrão: `ClienteNfeOpcoes.uf`. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. Cada imobilização nova da mesma nota soma às anteriores e leva o número seguinte. Sem resposta,
   * reenvie com o mesmo número: 573 quer dizer que ele já está registrado.
   */
  readonly nSeqEvento?: number;
  /** Quem comprou. Padrão: `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
}

/** Evento da reforma com valores por item da nota, informado por quem a emitiu. */
export interface EventoDoEmitentePorItem<I> extends EventoRtcOpcoes {
  /** Chave da NF-e emitida. */
  readonly chave: string;
  readonly itens: readonly I[];
  /** UF do emitente (`cOrgaoAutor`). Padrão: a da chave. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. Cada evento novo da mesma nota soma aos anteriores e leva o número seguinte. Sem resposta, reenvie
   * com o mesmo número: 573 quer dizer que ele já está registrado, e o número seguinte repetiria os valores.
   */
  readonly nSeqEvento?: number;
  /** Padrão: o CNPJ ou CPF do emitente na chave. */
  readonly autor?: AutorDocumento;
}

/** Evento da reforma com valores por item da nota, informado por quem a recebeu. */
export interface EventoDoDestinatarioPorItem<I> extends EventoRtcOpcoes {
  /** Chave da nota recebida. */
  readonly chave: string;
  readonly itens: readonly I[];
  /** UF do destinatário (`cOrgaoAutor`). Padrão: `ClienteNfeOpcoes.uf`. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. Cada evento novo da mesma nota soma aos anteriores e leva o número seguinte. Sem resposta, reenvie
   * com o mesmo número: 573 quer dizer que ele já está registrado, e o número seguinte repetiria os valores.
   */
  readonly nSeqEvento?: number;
  /** O destinatário da nota. Padrão: `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
}

/** Importação em área incentivada que não virou isenção (evento 112120). */
export type ImportacaoNaoIsentaPedido = EventoDoEmitentePorItem<ItemNaoIsento>;
/** Fornecimento pago antes e não realizado (evento 112140). A chave é a da nota de débito 06. */
export type FornecimentoNaoRealizadoPedido = EventoDoEmitentePorItem<ItemNaoFornecido>;
/** Pedido de crédito do combustível consumido (evento 211140). */
export type CreditoCombustivelPedido = EventoDoDestinatarioPorItem<ItemDeCombustivelConsumido>;
/** Pedido de crédito que depende da atividade de quem compra (evento 211150). A chave pode ser de NFC-e. */
export type CreditoAtividadePedido = EventoDoDestinatarioPorItem<ItemDoCreditoDaAtividade>;

/** Perda no transporte contratado por quem vende, o frete CIF (evento 112130). */
export type PerdaDoFornecedorPedido = EventoDoEmitentePorItem<ItemPerdidoPeloFornecedor>;
/** Perda no transporte contratado por quem compra, o frete FOB (evento 211124). */
export type PerdaDoAdquirentePedido = EventoDoDestinatarioPorItem<ItemPerdido>;

/** Resposta de uma sucessora à transferência de crédito pedida por outra (eventos 212110 e 212120). */
export interface RespostaSucessaoPedido extends EventoRtcOpcoes {
  /** Chave da nota de transferência de crédito emitida pela outra sucessora. */
  readonly chave: string;
  /** O tributo da transferência: IBS (212110) ou CBS (212120). Cada um tem a própria resposta. */
  readonly tributo: 'IBS' | 'CBS';
  /** `true` aceita o valor da transferência, e `false` não aceita. */
  readonly aceita: boolean;
  /** UF de quem responde (`cOrgaoAutor`). Padrão: `ClienteNfeOpcoes.uf`. */
  readonly ufAutor?: Uf;
  /**
   * 1 a 99, padrão 1. A numeração é da nota e do tributo, comum a todas as sucessoras, porque o autor não entra no `Id`
   * do evento. Havendo mais de uma a responder, combinem os números. Um 573 pode ser a resposta de outra sucessora, com
   * o valor contrário: confira de quem é antes de dar a sua por registrada. Uma resposta nova leva o número seguinte.
   */
  readonly nSeqEvento?: number;
  /** A sucessora que responde. Padrão: `ClienteNfeOpcoes.autor`. */
  readonly autor?: AutorDocumento;
}

export interface CancelamentoDeEventoPedido extends EventoRtcOpcoes {
  /** Chave da NF-e a que o evento está ligado. */
  readonly chave: string;
  /** Tipo do evento a cancelar. O da nota (110111) é `cancelar`, e a solicitação de crédito presumido não se cancela. */
  readonly tpEvento: EventoCancelavel;
  /** Sequencial do evento a cancelar. O cancelamento leva o mesmo número. */
  readonly nSeqEvento: number;
  /** Protocolo de registro do evento a cancelar. */
  readonly nProt: string;
  /**
   * UF do autor, a mesma do evento a cancelar (rejeição 1178). Padrão: a da chave nos eventos do emitente (1121xx), e
   * `ClienteNfeOpcoes.uf` nos outros.
   */
  readonly ufAutor?: Uf;
  /**
   * O mesmo autor do evento a cancelar (rejeição 1113). Padrão: o emitente da chave nos eventos dele (1121xx), e
   * `ClienteNfeOpcoes.autor` nos outros.
   */
  readonly autor?: AutorDocumento;
}

export interface InutilizacaoPedido {
  /** Ano com 2 ou 4 dígitos. */
  readonly ano: number | string;
  readonly serie: number | string;
  readonly nNFIni: number | string;
  readonly nNFFin: number | string;
  readonly xJust: string;
  readonly mod?: '55' | '65';
  readonly autor?: AutorDocumento;
}

export type CadastroPedido = { readonly uf: Uf } & (
  | { readonly CNPJ: string }
  | { readonly CPF: string }
  | { readonly IE: string }
);

export type DistribuicaoConsulta =
  | { readonly ultNSU: string | number }
  | { readonly NSU: string | number }
  | { readonly chNFe: string };

export interface DistribuicaoOpcoes extends EnvioOpcoes {
  /** UF do interessado; padrão a UF do cliente. */
  readonly cUFAutor?: string;
  readonly autor?: AutorDocumento;
}

export interface ClienteNfe {
  readonly opcoes: ClienteNfeOpcoes;
  /**
   * Status do serviço de autorização na UF das opções (MOC 7.0, tabela 4.4.1: 107 em operação, 108 e 109 paralisado).
   * Com `mod: '65'`, o do autorizador da NFC-e, que em várias UFs é outro host.
   */
  statusServico(opcoes?: StatusServicoOpcoes): Promise<ResultadoSefaz<StatusServico, never>>;
  /** Envia uma NF-e assinada (a string devolvida pela assinatura, sem outra alteração). Padrão síncrono. */
  autorizar(nfeAssinada: string, opcoes?: AutorizarOpcoes): Promise<ResultadoAutorizacao>;
  /** Consulta o recibo de um lote assíncrono; com a NF-e assinada, monta o `nfeProc`. */
  consultarRecibo(nRec: string, nfeAssinada?: string, opcoes?: ConsultaReciboOpcoes): Promise<ResultadoAutorizacao>;
  /** Consulta o recibo até sair de pendente ou esgotar a política. */
  aguardarRecibo(nRec: string, nfeAssinada?: string, politica?: PoliticaRecibo): Promise<ResultadoAutorizacao>;
  consultar(chave: string, nfeAssinada?: string, opcoes?: EnvioOpcoes): Promise<ResultadoConsulta>;
  cancelar(p: CancelamentoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /** Cancelamento por substituição (110112): só NFC-e (modelo 65). */
  cancelarPorSubstituicao(p: CancelamentoSubstituicaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  cartaCorrecao(p: CartaCorrecaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Envia ao Ambiente Nacional o EPEC assinado (`assinarEpec`), sem mudar os bytes. Registrado, volta com 136 e o
   * `procEventoNFe`; a NF-e continua sem autorização, e é ela que se transmite com `autorizar` quando a SEFAZ voltar,
   * até `prazoContingencia`. Grave o EPEC antes de enviar: sem resposta, reenvie os mesmos bytes. O 573 no reenvio diz
   * que a chave já tem um EPEC, e o protocolo dele vem de `recuperarEventoRegistrado`, quando a UF voltar a responder.
   */
  registrarEpec(epecAssinado: string, opcoes?: EnvioOpcoes): Promise<ResultadoEpec>;
  /** Manifestação do destinatário, registrada no Ambiente Nacional (cOrgao 91). */
  manifestar(p: ManifestacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Solicita a apropriação de crédito presumido do IBS e da CBS (evento 211110, NT 2026.011), registrada na SVRS para
   * qualquer UF. Não diz quem tem direito: o código, a base e o percentual são de quem solicita. O evento não se
   * cancela, e o estorno (211118) só entra em produção em 05/04/2027.
   */
  solicitarCreditoPresumido(p: CreditoPresumidoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa o pagamento integral da nota, que libera o crédito presumido de quem compra (evento 112110, NT 2026.011), na
   * SVRS. Em produção só a partir de 2028: antes, pelo `relogio`, é recusado sem assinar. Não se cancela.
   */
  informarQuitacao(p: QuitacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa que itens comprados passaram ao ativo imobilizado (evento 211130, NT 2026.011), registrado na SVRS para
   * qualquer UF. Quem informa é o destinatário da nota. Cancela-se com `cancelarEvento`.
   */
  informarImobilizacao(p: ImobilizacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Atualiza a data de previsão de entrega de uma nota já autorizada (evento 112150, NT 2026.011), na SVRS. Quem informa é
   * o emitente. Não se cancela: outra atualização substitui esta.
   */
  atualizarPrevisaoEntrega(p: PrevisaoEntregaPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Diz se o destinatário concorda com o débito que uma nota de crédito lançou na apuração dele (evento 211128,
   * NT 2026.011), na SVRS. Não se cancela: outra resposta substitui esta.
   */
  responderNotaCredito(p: AceiteNotaCreditoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa que a importação em área de livre comércio ou na Zona Franca não atendeu às condições da isenção (evento
   * 112120, NT 2026.011), na SVRS. Quem informa é o emitente da nota de importação. Cancela-se com `cancelarEvento`.
   */
  informarImportacaoNaoIsenta(p: ImportacaoNaoIsentaPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa que o fornecimento pago antes não aconteceu (evento 112140, NT 2026.011), na SVRS. Quem informa é o emitente da
   * nota de débito de pagamento antecipado (`tpNFDebito` 06). Cancela-se com `cancelarEvento`.
   */
  informarFornecimentoNaoRealizado(p: FornecimentoNaoRealizadoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Pede o crédito do combustível que uma empresa da cadeia consumiu na própria atividade (evento 211140, NT 2026.011;
   * LC 214/2025, arts. 172 e 180), na SVRS. Não se cancela.
   */
  solicitarCreditoCombustivel(p: CreditoCombustivelPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Pede o crédito de bens e serviços que só o dão conforme a atividade de quem compra (evento 211150, NT 2026.011), na
   * SVRS. Não se cancela.
   */
  solicitarCreditoAtividade(p: CreditoAtividadePedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa a perda, o roubo, o furto ou o perecimento no transporte contratado por quem vende (evento 112130, NT 2026.011),
   * na SVRS. Cancela-se com `cancelarEvento`.
   */
  informarPerdaDoFornecedor(p: PerdaDoFornecedorPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Informa a perda, o roubo, o furto ou o perecimento no transporte contratado por quem compra (evento 211124, NT
   * 2026.011), na SVRS. Cancela-se com `cancelarEvento`.
   */
  informarPerdaDoAdquirente(p: PerdaDoAdquirentePedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Responde, como sucessora, à transferência de crédito de outra sucessora da mesma empresa (eventos 212110, IBS, e
   * 212120, CBS, NT 2026.011), na SVRS. Não se cancela: uma resposta nova substitui a anterior.
   */
  responderTransferenciaSucessao(p: RespostaSucessaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /** Cancela um evento da reforma tributária (110001, NT 2026.011), na SVRS. Quem cancela é o autor do evento. */
  cancelarEvento(p: CancelamentoDeEventoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento>;
  /**
   * Inutiliza uma faixa de números no autorizador normal da UF. AC e BA desligaram o serviço em 11/11/2026: a partir
   * daí, lança `ErroServicoNaoOferecido` sem enviar (NT 2023.002 v1.02, itens 2.5 e 5.1). Em SP o pedido sai: a SEFAZ-SP
   * mantém o serviço até março de 2027.
   */
  inutilizar(p: InutilizacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoInutilizacao>;
  consultarCadastro(p: CadastroPedido, opcoes?: EnvioOpcoes): Promise<ResultadoSefaz<Cadastro, never>>;
  distribuicaoDFe(
    consulta: DistribuicaoConsulta,
    opcoes?: DistribuicaoOpcoes,
  ): Promise<ResultadoSefaz<Distribuicao, never>>;
}

// ---------------------------------------------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------------------------------------------

/** Autorizador SVC da UF e o `tpEmis` que a NF-e emitida nele leva (6 SVC-AN, 7 SVC-RS; MOC 7.0, B22). */
export function autorizadorContingencia(
  uf: Uf,
  ambiente: Ambiente,
): { readonly autorizador: 'SVC-AN' | 'SVC-RS'; readonly tpEmis: '6' | '7' } {
  const autorizador = nfeContingenciaDaUf(uf, ambiente);
  return { autorizador, tpEmis: autorizador === 'SVC-AN' ? '6' : '7' };
}

const defaultSleep: Espera = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    // O listener sai também quando o prazo vence: um signal longo reaproveitado entre esperas não acumula listeners.
    const onAbort = (): void => {
      clearTimeout(t);
      reject(signal?.reason);
    };
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });

function chaveValida(chave: string, path: string): ChaveAcesso {
  const r = lerChaveAcesso(chave, { caminho: path });
  if (!r.ok) throw new ErroDeValidacao(`chave de acesso inválida: ${r.erro.mensagem}`, [r.erro]);
  return r.valor;
}

function schemaIssues(what: string, issues: readonly OcorrenciaSchema[]): void {
  if (issues.length > 0) throw new ErroDeValidacao(`${what} não confere com o schema`, issues);
}

function documentoAutor(a: AutorDocumento, path: string): { CNPJ: string } | { CPF: string } {
  if (a.CNPJ !== undefined) {
    const r = lerCnpj(a.CNPJ, { caminho: `${path}.CNPJ` });
    if (!r.ok) throw new ErroDeValidacao('CNPJ do autor inválido', [r.erro]);
    return { CNPJ: r.valor };
  }
  const r = lerCpf(a.CPF ?? '', { caminho: `${path}.CPF` });
  if (!r.ok) throw new ErroDeValidacao('CPF do autor inválido', [r.erro]);
  return { CPF: r.valor };
}

function autorDaChave(c: ChaveAcesso): { CNPJ: string } | { CPF: string } {
  // lerChaveAcesso já exigiu CNPJ ou "000" + CPF válido nas 14 posições do emitente.
  return c.cnpj !== undefined ? { CNPJ: c.cnpj } : { CPF: c.cpf ?? c.emitente.slice(3) };
}

/**
 * Autor de um evento do emitente (cancelamento, cancelamento por substituição, CC-e): o informado tem de ser o CNPJ ou
 * o CPF do emitente na chave, senão a SEFAZ rejeita com 574 (MOC 7.0 Visão Geral, RV P12-44); sem autor, é o da chave.
 */
function autorDoEmitente(a: AutorDocumento | undefined, c: ChaveAcesso): { CNPJ: string } | { CPF: string } {
  const daChave = autorDaChave(c);
  if (a === undefined) return daChave;
  const autor = documentoAutor(a, 'autor');
  const [campo, valor] = 'CNPJ' in autor ? ['CNPJ', autor.CNPJ] : ['CPF', autor.CPF];
  if (valor !== ('CNPJ' in daChave ? daChave.CNPJ : daChave.CPF) || campo !== ('CNPJ' in daChave ? 'CNPJ' : 'CPF')) {
    throw new ErroDeValidacao('o autor do evento não é o emitente da NF-e', [
      {
        caminho: `autor.${campo}`,
        code: 'autor_difere_do_emitente',
        mensagem: `o autor de um evento do emitente é o ${'CNPJ' in daChave ? 'CNPJ' : 'CPF'} da chave (P12-44, rejeição 574)`,
        origem: 'entrada',
      },
    ]);
  }
  return autor;
}

/**
 * Autorizador SVC pelo tpEmis da chave (MOC 7.0, B22: 6 SVC-AN, 7 SVC-RS). A nota assinada em contingência é
 * autorizada, consultada e cancelada no SVC que a autorizou, seja qual for a contingência de agora (NT 2013.007).
 */
const SVC_DO_TPEMIS: Readonly<Record<string, 'SVC-AN' | 'SVC-RS'>> = { '6': 'SVC-AN', '7': 'SVC-RS' };

/** A NF-e tem o grupo `emit` e ele não traz `IE`: contribuinte exclusivo do IBS/CBS (NT 2026.007). */
function emitenteSemIe(a: DocumentoAssinado): boolean {
  const inf = primeiroFilho(a.documento.raiz, 'infNFe', NFE_NS);
  const emit = inf === undefined ? undefined : primeiroFilho(inf, 'emit', NFE_NS);
  return emit !== undefined && primeiroFilho(emit, 'IE', NFE_NS) === undefined;
}

/** Chave do documento assinado, lida para rotear: o emitente é conferido pela SEFAZ, não aqui. */
function chaveDoDocumento(a: DocumentoAssinado): ChaveAcesso {
  const r = lerChaveAcesso(a.id.slice(3), { caminho: 'infNFe.Id', conferirEmitente: false });
  if (!r.ok) throw new ErroDeConfiguracao(`Id da NF-e assinada não é uma chave de acesso: ${r.erro.mensagem}`);
  return r.valor;
}

/** Fatia autossuficiente (com o `xmlns` do elemento), para devolver ao chamador fora de um envelope. */
function avulso(doc: DocumentoXml, el: ElementoXml): string {
  return recortarElemento(doc, el, '');
}

/** Protocolo lido e a fatia sem `xmlns` redundante, para entrar no `nfeProc`. */
interface ProtocoloLido {
  readonly p: Omit<ProtocoloNfe, 'nfeProc'>;
  readonly embutido: string;
}

/** Monta o protocolo a partir do `protNFe` da resposta. */
function lerProtocolo(doc: DocumentoXml, el: ElementoXml): ProtocoloLido {
  const { valor: value } = decodificar(TProtNFe, el, doc.texto);
  const inf = value.infProt;
  if (!inf) throw new ErroRespostaInvalida('protNFe sem infProt');
  const p = {
    chNFe: inf.chNFe,
    cStat: inf.cStat,
    xMotivo: inf.xMotivo,
    dhRecbto: inf.dhRecbto,
    verAplic: inf.verAplic,
    protNFe: avulso(doc, el),
    ...(inf.nProt === undefined ? {} : { nProt: inf.nProt }),
    ...(inf.digVal === undefined ? {} : { digVal: inf.digVal }),
  };
  return { p, embutido: recortarElemento(doc, el) };
}

/**
 * Protocolo de uma NF-e que este cliente enviou: o `digVal` tem de ser o DigestValue da nota assinada, senão o
 * protocolo é de outro conteúdo e nenhum `nfeProc` é montado (`ErroRespostaInvalida`). Sem `digVal` não há como provar que o
 * protocolo é deste conteúdo: o desfecho volta sem `nfeProc` (confirme com `consultar`).
 */
function desfechoDoProtocolo({ p, embutido }: ProtocoloLido, a: DocumentoAssinado | undefined): ResultadoAutorizacao {
  const status = { cStat: p.cStat, xMotivo: p.xMotivo };
  const autorizada = cstatEm(p.cStat, 'autorizada');
  const denegada = cstatEm(p.cStat, 'denegada');
  if (!autorizada && !denegada) return { ...rejeitado(status), loteProcessado: true };
  let full: ProtocoloNfe = p;
  if (a) {
    if (`NFe${p.chNFe}` !== a.id) {
      throw new ErroRespostaInvalida('protocolo de outra chave de acesso', { detalhes: { chNFe: p.chNFe } });
    }
    if (p.digVal !== undefined && p.digVal !== a.digestValue) {
      throw new ErroRespostaInvalida('digVal do protocolo difere do DigestValue da NF-e enviada', {
        detalhes: { chNFe: p.chNFe, cStat: p.cStat },
      });
    }
    if (p.digVal !== undefined) full = { ...p, nfeProc: envelope('nfeProc', '4.00', [a.xml, embutido]) };
  }
  return autorizada ? criarAutorizado(status, full) : criarDenegado(status, full);
}

function protNFeDaChave(parent: ElementoXml, a: DocumentoAssinado | undefined): ElementoXml | undefined {
  const prots = elementosFilhos(parent).filter((e) => e.local === 'protNFe' && e.ns === NFE_NS);
  if (!a) return prots[0];
  const chave = a.id.slice(3);
  return (
    prots.find((e) => {
      const inf = primeiroFilho(e, 'infProt', NFE_NS);
      const ch = inf && primeiroFilho(inf, 'chNFe', NFE_NS);
      return ch !== undefined && textoDe(ch).trim() === chave;
    }) ?? (prots.length === 1 ? prots[0] : undefined)
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Cliente
// ---------------------------------------------------------------------------------------------------------------

const EVENTO_VERSAO = '1.00';
/**
 * Texto fixo das condições de uso da CC-e na forma sem acento do enum do schema e110110 (o schema aceita as duas). A
 * SEFAZ-MT rejeita com 402 qualquer caractere acentuado no evento; a forma sem acento vale em todas as UFs.
 */
const XCONDUSO: DetCce['xCondUso'] =
  'A Carta de Correcao e disciplinada pelo paragrafo 1o-A do art. 7o do Convenio S/N, de 15 de dezembro de 1970 e pode ser utilizada para regularizacao de erro ocorrido na emissao de documento fiscal, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da operacao ou da prestacao; II - a correcao de dados cadastrais que implique mudanca do remetente ou do destinatario; III - a data de emissao ou de saida.';

/** Manifestação do destinatário (NT 2012.002): tipo de evento, descrição e schema do `detEvento`. */
const MANIFESTACOES: Readonly<
  Record<ManifestacaoTipo, { readonly tpEvento: string; readonly descEvento: string; readonly ct: ComplexType }>
> = {
  confirmacao: { tpEvento: '210200', descEvento: 'Confirmacao da Operacao', ct: TEventoConfirmacao },
  ciencia: { tpEvento: '210210', descEvento: 'Ciencia da Operacao', ct: TEventoCiencia },
  desconhecimento: { tpEvento: '210220', descEvento: 'Desconhecimento da Operacao', ct: TEventoDesconhecimento },
  'nao-realizada': { tpEvento: '210240', descEvento: 'Operacao nao Realizada', ct: TEventoNaoRealizada },
};

interface EventoPedido {
  readonly ct: ComplexType;
  readonly tpEvento: string;
  readonly chave: string;
  readonly nSeqEvento: number;
  readonly cOrgao: string;
  readonly autor: { CNPJ: string } | { CPF: string };
  readonly detEvento: Readonly<Record<string, unknown>>;
  readonly endpoint: EndpointResolvido;
  /** Fuso do `dhEvento`. */
  readonly offsetMinutes: number;
  readonly signal: AbortSignal | undefined;
  readonly aoAssinar?: EventoRtcOpcoes['aoAssinar'];
}

/** Cria o cliente dos serviços da NF-e. */
export function criarClienteNfe(opcoesDoCliente: ClienteNfeOpcoes): ClienteNfe {
  const logger = (opcoesDoCliente.logger ?? loggerSilencioso).child({
    modulo: 'nfe',
    ambiente: opcoesDoCliente.ambiente,
  });
  const sleep = opcoesDoCliente.esperar ?? defaultSleep;
  const tpAmb = tpAmbDoAmbiente(opcoesDoCliente.ambiente);
  const ufInfo = opcoesDoCliente.uf === undefined ? undefined : ufPorSigla(opcoesDoCliente.uf);
  if (opcoesDoCliente.uf !== undefined && !ufInfo)
    throw new ErroDeConfiguracao(`UF inválida: ${String(opcoesDoCliente.uf)}`);
  /** UF dos serviços sem documento; sem `opcoesDoCliente.uf`, `ErroDeConfiguracao` nomeando o serviço. */
  const ufPadrao = (servico: string): { readonly uf: Uf; readonly cUF: CUf } => {
    if (opcoesDoCliente.uf === undefined || ufInfo === undefined) {
      throw new ErroDeConfiguracao(
        `${servico} precisa da UF: informe uf nas opções do emissor ou do cliente (ClienteNfeOpcoes.uf)`,
      );
    }
    return { uf: opcoesDoCliente.uf, cUF: ufInfo.cUF };
  };
  /** Fuso de um evento pela UF de quem o registra. */
  const offsetDe = (uf: Uf): number => opcoesDoCliente.deslocamentoMin ?? deslocamentoDaUf(uf);

  const idLote = (): string => {
    const id = opcoesDoCliente.idLote
      ? opcoesDoCliente.idLote()
      : String(opcoesDoCliente.relogio.agora().getTime()).slice(-15);
    if (!/^[0-9]{1,15}$/.test(id)) throw new ErroDeConfiguracao(`idLote inválido: ${id}`);
    return id;
  };

  /** Endpoint da NFC-e: a opção `endpointNfce` ou a tabela da NFC-e do transporte, sempre no autorizador normal. */
  const endpointNfce = (servico: NfeServico, uf: Uf): EndpointResolvido =>
    opcoesDoCliente.endpointNfce
      ? opcoesDoCliente.endpointNfce(servico, uf)
      : nfceEndpoint({ ambiente: opcoesDoCliente.ambiente, servico, uf });

  /**
   * Endpoint de um serviço sem documento, pela UF das opções: NF-e com SVC quando `contingencia` pede; NFC-e no
   * autorizador normal.
   */
  const endpoint = (servico: NfeServico, mod = '55'): EndpointResolvido => {
    const { uf } = ufPadrao(servico);
    if (mod === '65') return endpointNfce(servico, uf);
    return nfeEndpoint({
      ambiente: opcoesDoCliente.ambiente,
      servico,
      uf,
      ...(opcoesDoCliente.contingencia === undefined ? {} : { contingencia: opcoesDoCliente.contingencia }),
    });
  };

  /**
   * Endpoint de um serviço sobre um documento, pelo autorizador da chave: a UF do cUF e, no tpEmis 6 ou 7, o SVC que
   * autorizou a nota. `naUf` força o autorizador da UF (a CC-e não existe no SVC). A NFC-e vai sempre ao autorizador
   * normal da NFC-e.
   */
  const endpointDaChave = (
    servico: NfeServico,
    c: ChaveAcesso,
    naUf = false,
    semIe = opcoesDoCliente.contribuinteExclusivoIbsCbs === true,
  ): EndpointResolvido => {
    if (c.mod === '65') return endpointNfce(servico, c.uf);
    // Contribuinte exclusivo do IBS/CBS (NT 2026.007): autorização, consulta e eventos do emitente só na SVRS (RV
    // C17-11 e 1P10-40). A série 890 a 919 é exceção só dos eventos (exceção 1 da RV 1P10-40).
    const serie = Number(c.serie);
    if (semIe && !(servico === 'RecepcaoEvento' && serie >= 890 && serie <= 919))
      return nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico, autorizador: 'SVRS' });
    const svc = naUf || c.tpEmis === undefined ? undefined : SVC_DO_TPEMIS[c.tpEmis];
    return nfeEndpoint({
      ambiente: opcoesDoCliente.ambiente,
      servico,
      ...(svc === undefined ? { uf: c.uf } : { autorizador: svc }),
    });
  };

  /** A NF-e assinada diz se o emitente tem IE; sem ela, vale a opção `contribuinteExclusivoIbsCbs`. */
  const semIeOuOpcao = (a: DocumentoAssinado | undefined): boolean =>
    a === undefined ? opcoesDoCliente.contribuinteExclusivoIbsCbs === true : emitenteSemIe(a);

  const call = (
    ep: EndpointResolvido,
    servico: NfeServico,
    mensagem: string,
    retorno: string,
    signal?: AbortSignal,
  ): Promise<RespostaSoap> =>
    chamar({
      transport: opcoesDoCliente.transporte,
      endpoint: ep,
      servico,
      mensagem,
      retorno,
      logger,
      ...(opcoesDoCliente.timeoutMs === undefined ? {} : { timeoutMs: opcoesDoCliente.timeoutMs }),
      ...(signal === undefined ? {} : { signal }),
    });

  const autorPadrao = (a: AutorDocumento | undefined, path: string): { CNPJ: string } | { CPF: string } => {
    const autor = a ?? opcoesDoCliente.autor;
    if (!autor) throw new ErroDeConfiguracao(`informe o CNPJ ou CPF do autor (${path} ou ClienteNfeOpcoes.autor)`);
    return documentoAutor(autor, path);
  };

  async function consultarRecibo(
    nRec: string,
    nfeAssinada?: string,
    opcoes: ConsultaReciboOpcoes = {},
  ): Promise<ResultadoAutorizacao> {
    if (!/^[0-9]{15}$/.test(nRec)) throw new ErroDeConfiguracao(`número de recibo inválido: ${nRec}`);
    const a = nfeAssinada === undefined ? undefined : documentoAssinado(nfeAssinada, 'NFe', 'infNFe');
    const c = a === undefined ? undefined : chaveDoDocumento(a);
    if (c !== undefined && opcoes.mod !== undefined && opcoes.mod !== c.mod) {
      throw new ErroDeConfiguracao(`mod ${opcoes.mod} não é o da NF-e assinada (${c.mod})`);
    }
    const msg = envelope('consReciNFe', '4.00', [`<tpAmb>${tpAmb}</tpAmb><nRec>${nRec}</nRec>`]);
    // O recibo é do autorizador que recebeu o lote: com a NF-e, o da chave; sem ela, o das opções.
    const ep =
      c === undefined
        ? (opcoes.mod ?? '55') === '55' && opcoesDoCliente.contribuinteExclusivoIbsCbs === true
          ? nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'NFeRetAutorizacao', autorizador: 'SVRS' })
          : endpoint('NFeRetAutorizacao', opcoes.mod ?? '55')
        : endpointDaChave('NFeRetAutorizacao', c, false, semIeOuOpcao(a));
    const r = await call(ep, 'NFeRetAutorizacao', msg, 'retConsReciNFe', opcoes.signal);
    const v = decodificar(TRetConsReciNFe, r.ret, r.doc.texto).valor;
    const status = { cStat: v.cStat, xMotivo: v.xMotivo };
    logger.info('nfe.recibo', { ...(a === undefined ? {} : { chNFe: a.id.slice(3) }), nRec, cStat: v.cStat });
    const doLote =
      cstatEm(v.cStat, 'loteEmProcessamento') || cstatEm(v.cStat, 'loteRecebido') || cstatEm(v.cStat, 'loteProcessado');
    // Rejeição da consulta antes de conferir o recibo: ela pode vir com o nRec vazio, e conferir antes a descartaria.
    if (!doLote && !exigeProtocolo(v.cStat)) return rejeitado(status);
    if (v.nRec !== undefined && v.nRec !== nRec) {
      throw new ErroRespostaInvalida('retorno de outro recibo', { detalhes: { nRec: v.nRec } });
    }
    if (cstatEm(v.cStat, 'loteEmProcessamento') || cstatEm(v.cStat, 'loteRecebido'))
      return criarPendente(status, { referencia: nRec });
    if (exigeProtocolo(v.cStat)) {
      const el = protNFeDaChave(r.ret, a);
      if (!el)
        throw new ErroRespostaInvalida('lote processado sem o protNFe da NF-e', { detalhes: { nRec, cStat: v.cStat } });
      return desfechoDoProtocolo(lerProtocolo(r.doc, el), a);
    }
    return rejeitado(status);
  }

  async function consultar(chave: string, nfeAssinada?: string, opcoes?: EnvioOpcoes): Promise<ResultadoConsulta> {
    const c = chaveValida(chave, 'chNFe');
    const a = nfeAssinada === undefined ? undefined : documentoAssinado(nfeAssinada, 'NFe', 'infNFe');
    if (a && a.id !== `NFe${c.chave}`) throw new ErroDeConfiguracao('a NF-e assinada não é a da chave consultada');
    const msg = serializarRaiz(consSitNFeElement, { versao: '4.00', tpAmb, xServ: 'CONSULTAR', chNFe: c.chave });
    const ep = endpointDaChave('NfeConsultaProtocolo', c, false, semIeOuOpcao(a));
    const r = await call(ep, 'NfeConsultaProtocolo', msg, 'retConsSitNFe', opcoes?.signal);
    const v = decodificar(TRetConsSitNFe, r.ret, r.doc.texto).valor;
    const status = { cStat: v.cStat, xMotivo: v.xMotivo };
    logger.info('nfe.consulta', { chNFe: c.chave, cStat: v.cStat });
    const situacao = cstatEm(v.cStat, 'autorizada')
      ? 'autorizada'
      : cstatEm(v.cStat, 'cancelada')
        ? 'cancelada'
        : cstatEm(v.cStat, 'denegada')
          ? 'denegada'
          : undefined;
    const eventos = elementosFilhos(r.ret)
      .filter((e) => e.local === 'procEventoNFe' && e.ns === NFE_NS)
      .map((e) => avulso(r.doc, e));
    // NT 2014.001 v1.41, item 5.6: a chave que só tem o EPEC volta com 124 e o evento, sem protocolo da NF-e.
    if (situacao === undefined)
      return cstatEm(v.cStat, 'soEpec') ? { ...rejeitado(status), eventos } : rejeitado(status);
    const protEl = primeiroFilho(r.ret, 'protNFe', NFE_NS);
    let protocolo: ProtocoloNfe | undefined;
    let digValConfere: boolean | undefined;
    if (protEl) {
      const { p, embutido } = lerProtocolo(r.doc, protEl);
      if (p.chNFe !== c.chave) {
        throw new ErroRespostaInvalida('protocolo de outra chave de acesso na consulta', {
          detalhes: { chNFe: p.chNFe },
        });
      }
      protocolo = p;
      if (a) {
        digValConfere = p.digVal !== undefined && p.digVal === a.digestValue;
        if (digValConfere) protocolo = { ...p, nfeProc: envelope('nfeProc', '4.00', [a.xml, embutido]) };
      }
    }
    const value: ConsultaNfe = {
      chNFe: c.chave,
      situacao,
      eventos,
      ...(protocolo === undefined ? {} : { protocolo }),
      ...(digValConfere === undefined ? {} : { digValConfere }),
    };
    return situacao === 'denegada' ? criarDenegado(status, value) : criarAutorizado(status, value);
  }

  async function enviarEvento(p: EventoPedido): Promise<ResultadoEvento> {
    const nSeq = p.nSeqEvento;
    if (!Number.isInteger(nSeq) || nSeq < 1 || nSeq > 99) throw new ErroDeConfiguracao(`nSeqEvento inválido: ${nSeq}`);
    const nSeqEvento = String(nSeq);
    // Id = "ID" + tpEvento + chave + nSeqEvento com 2 dígitos (leiaute do evento, atributo Id de infEvento).
    const id = `ID${p.tpEvento}${p.chave}${nSeqEvento.padStart(2, '0')}`;
    const inf = {
      Id: id,
      cOrgao: p.cOrgao,
      tpAmb,
      ...p.autor,
      chNFe: p.chave,
      dhEvento: formatarDh(opcoesDoCliente.relogio.agora(), p.offsetMinutes),
      tpEvento: p.tpEvento,
      nSeqEvento,
      verEvento: EVENTO_VERSAO,
      detEvento: p.detEvento,
    };
    const infXml = serializar(p.ct, 'infEvento', inf, NFE_NS);
    const evento = `<evento xmlns="${NFE_NS}" versao="${EVENTO_VERSAO}">${infXml}</evento>`;
    const infEl = primeiroFilho(lerXml(evento).raiz, 'infEvento', NFE_NS) as ElementoXml;
    schemaIssues('evento', validar(p.ct, infEl));
    const assinado = await assinarXml(evento, { id }, opcoesDoCliente.assinador);
    await p.aoAssinar?.(assinado);
    return (await transmitirEvento({ ...p, assinado })).resultado;
  }

  /** UF de quem assina um evento da reforma: a informada ou a das opções do cliente. */
  const ufDoAutor = (uf: Uf | undefined, tpEvento: string): { readonly uf: Uf; readonly cUF: CUf } => {
    if (uf === undefined) return ufPadrao(`o evento ${tpEvento}`);
    const cUF = ufPorSigla(uf)?.cUF;
    if (cUF === undefined) throw new ErroDeConfiguracao(`UF inválida: ${String(uf)}`);
    return { uf, cUF };
  };

  /** NT 2026.011, item 2.1: os eventos da reforma são autorizados na SVRS, seja qual for a UF. */
  const enviarEventoRtc = (
    p: EventoRtcOpcoes,
    c: ChaveAcesso,
    autor: { readonly uf: Uf; readonly cUF: CUf },
    opcoes: EnvioOpcoes | undefined,
    evento: Pick<EventoPedido, 'ct' | 'tpEvento' | 'nSeqEvento' | 'detEvento' | 'autor'>,
  ): Promise<ResultadoEvento> =>
    enviarEvento({
      ...evento,
      chave: c.chave,
      cOrgao: p.cOrgao ?? autor.cUF,
      aoAssinar: p.aoAssinar,
      endpoint: nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'RecepcaoEvento', autorizador: 'SVRS' }),
      offsetMinutes: offsetDe(autor.uf),
      signal: opcoes?.signal,
    });

  /** Envia um evento já assinado. `retorno` é o `infEvento` do `retEvento`, quando o lote foi processado. */
  async function transmitirEvento(
    p: Pick<EventoPedido, 'chave' | 'tpEvento' | 'nSeqEvento' | 'endpoint' | 'signal'> & { readonly assinado: string },
  ): Promise<{ readonly resultado: ResultadoEvento; readonly retorno?: ElementoXml }> {
    const { assinado } = p;
    const nSeqEvento = String(p.nSeqEvento);
    const msg = envelope('envEvento', EVENTO_VERSAO, [`<idLote>${idLote()}</idLote>`, assinado]);
    const r = await call(p.endpoint, 'RecepcaoEvento', msg, 'retEnvEvento', p.signal);
    const v = decodificar(TRetEnvEvento, r.ret, r.doc.texto).valor;
    logger.info('nfe.evento', { chNFe: p.chave, tpEvento: p.tpEvento, cStat: v.cStat });
    if (!cstatEm(v.cStat, 'loteEventoProcessado'))
      return { resultado: rejeitado({ cStat: v.cStat, xMotivo: v.xMotivo }) };
    const retEl = elementosFilhos(r.ret).find((e) => e.local === 'retEvento' && e.ns === NFE_NS);
    const ret = v.retEvento?.[0]?.infEvento;
    if (!retEl || !ret) throw new ErroRespostaInvalida('lote de evento processado sem retEvento');
    const status = { cStat: ret.cStat, xMotivo: ret.xMotivo };
    // Rejeição antes de qualquer conferência: o retEvento de uma rejeição pode vir sem repetir chave, tipo e sequência
    // (SEFAZ-MT, CC-e rejeitada com 402), e conferir antes descartaria a mensagem real.
    const retorno = primeiroFilho(retEl, 'infEvento', NFE_NS) as ElementoXml;
    if (!cstatEm(ret.cStat, 'eventoRegistrado')) return { resultado: rejeitado(status), retorno };
    // O evento registrado tem de ser este: chave, tipo e sequência, quando vierem, iguais aos enviados.
    const divergentes = (
      [
        ['chNFe', ret.chNFe, p.chave],
        ['tpEvento', ret.tpEvento, p.tpEvento],
        ['nSeqEvento', ret.nSeqEvento === undefined ? undefined : String(Number(ret.nSeqEvento)), nSeqEvento],
      ] as const
    ).filter(([, veio, enviado]) => veio !== undefined && veio !== enviado);
    if (divergentes.length > 0) {
      throw new ErroRespostaInvalida('retEvento de outro evento', {
        detalhes: Object.fromEntries(divergentes.map(([k, veio]) => [k, veio])),
      });
    }
    const resultado = criarAutorizado(status, {
      chNFe: p.chave,
      tpEvento: p.tpEvento,
      nSeqEvento,
      dhRegEvento: ret.dhRegEvento,
      retEvento: avulso(r.doc, retEl),
      procEventoNFe: envelope('procEventoNFe', EVENTO_VERSAO, [assinado, recortarElemento(r.doc, retEl)]),
      ...(ret.nProt === undefined ? {} : { nProt: ret.nProt }),
    });
    return { resultado, retorno };
  }

  const client: ClienteNfe = {
    opcoes: opcoesDoCliente,

    async statusServico(opcoes?: StatusServicoOpcoes): Promise<ResultadoSefaz<StatusServico, never>> {
      const { cUF } = ufPadrao('NfeStatusServico');
      const msg = serializarRaiz(consStatServElement, { versao: '4.00', tpAmb, cUF, xServ: 'STATUS' });
      const r = await call(
        endpoint('NfeStatusServico', opcoes?.mod),
        'NfeStatusServico',
        msg,
        'retConsStatServ',
        opcoes?.signal,
      );
      const v = decodificar(TRetConsStatServ, r.ret, r.doc.texto).valor;
      const status = { cStat: v.cStat, xMotivo: v.xMotivo };
      logger.info('nfe.status', { cStat: v.cStat });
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

    async autorizar(nfeAssinada: string, opcoes: AutorizarOpcoes = {}): Promise<ResultadoAutorizacao> {
      const a = documentoAssinado(nfeAssinada, 'NFe', 'infNFe');
      const sincrono = opcoes.sincrono ?? true;
      const msg = envelope('enviNFe', '4.00', [
        `<idLote>${idLote()}</idLote><indSinc>${sincrono ? '1' : '0'}</indSinc>`,
        a.xml,
      ]);
      // O autorizador é o do documento: a UF do cUF e, assinada em SVC (tpEmis 6 ou 7), o SVC da chave.
      const ep = endpointDaChave('NFeAutorizacao', chaveDoDocumento(a), false, semIeOuOpcao(a));
      const r = await call(ep, 'NFeAutorizacao', msg, 'retEnviNFe', opcoes.signal);
      const v = decodificar(TRetEnviNFe, r.ret, r.doc.texto).valor;
      const status = { cStat: v.cStat, xMotivo: v.xMotivo };
      const recibo = v.infRec?.nRec;
      logger.info('nfe.autorizacao', {
        chNFe: a.id.slice(3),
        cStat: v.cStat,
        sincrono,
        ...(recibo === undefined ? {} : { nRec: recibo }),
      });
      if (cstatEm(v.cStat, 'loteRecebido')) {
        const nRec = v.infRec?.nRec;
        if (!nRec) throw new ErroRespostaInvalida('lote recebido sem número de recibo');
        const tMed = Number(v.infRec?.tMed ?? '0');
        return criarPendente(status, { referencia: nRec, aguardarMs: Math.max(1, tMed) * 1000 });
      }
      const protEl = protNFeDaChave(r.ret, a);
      if (protEl) return desfechoDoProtocolo(lerProtocolo(r.doc, protEl), a);
      if (exigeProtocolo(v.cStat)) {
        throw new ErroRespostaInvalida('resposta da autorização sem o protNFe da NF-e', {
          detalhes: { cStat: v.cStat },
        });
      }
      return rejeitado(status);
    },

    consultarRecibo,

    async aguardarRecibo(
      nRec: string,
      nfeAssinada?: string,
      politica: PoliticaRecibo = {},
    ): Promise<ResultadoAutorizacao> {
      const max = politica.maxTentativas ?? 10;
      const minimo = politica.esperaMinimaMs ?? 2000;
      const mult = politica.multiplicador ?? 1.5;
      const teto = politica.esperaMaximaMs ?? 30_000;
      if (!(max >= 1) || !(minimo >= 0) || !(mult >= 1) || !(teto >= minimo)) {
        throw new ErroDeConfiguracao('política de consulta do recibo inválida', {
          detalhes: { max, minimo, mult, teto },
        });
      }
      let espera = minimo;
      let ultimo: ResultadoAutorizacao | undefined;
      for (let i = 0; i < max; i++) {
        await sleep(espera, politica.signal);
        // O mesmo signal cancela a espera e a requisição em curso.
        ultimo = await consultarRecibo(nRec, nfeAssinada, politica);
        if (ultimo.tipo !== 'pendente') return ultimo;
        espera = Math.min(teto, Math.max(minimo, Math.round(espera * mult), ultimo.aguardarMs ?? 0));
      }
      return ultimo as ResultadoAutorizacao;
    },

    consultar,

    async cancelar(p: CancelamentoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      return enviarEvento({
        ct: TEventoCanc,
        tpEvento: '110111',
        chave: c.chave,
        nSeqEvento: 1,
        cOrgao: c.cUF,
        autor: autorDoEmitente(p.autor, c),
        detEvento: { versao: EVENTO_VERSAO, descEvento: 'Cancelamento', nProt: p.nProt, xJust: p.xJust },
        // No autorizador da nota: o SVC só cancela a NF-e que ele autorizou, e a da UF só se cancela na UF.
        endpoint: endpointDaChave('RecepcaoEvento', c),
        offsetMinutes: offsetDe(c.uf),
        signal: opcoes?.signal,
      });
    },

    async cancelarPorSubstituicao(p: CancelamentoSubstituicaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      if (c.mod !== '65') {
        throw new ErroDeValidacao('cancelamento por substituição só existe para NFC-e', [
          {
            caminho: 'chave',
            code: 'modelo_nao_suportado',
            mensagem: 'O evento 110112 é exclusivo da NFC-e (modelo 65)',
          },
        ]);
      }
      const ref = chaveValida(p.chNFeRef, 'chNFeRef');
      // detEvento do e110112_v1.00.xsd (Evento_CancSubst_v1.01, NT 2018.004), validado com o envelope.
      const detEvento: DetCancSubst = {
        versao: EVENTO_VERSAO,
        descEvento: 'Cancelamento por substituicao',
        cOrgaoAutor: p.cOrgaoAutor as DetCancSubst['cOrgaoAutor'],
        tpAutor: p.tpAutor ?? '1',
        verAplic: p.verAplic,
        nProt: p.nProt,
        xJust: p.xJust,
        chNFeRef: ref.chave,
      };
      return enviarEvento({
        ct: TEventoCancSubst,
        tpEvento: '110112',
        chave: c.chave,
        nSeqEvento: 1,
        cOrgao: c.cUF,
        autor: autorDoEmitente(p.autor, c),
        detEvento,
        endpoint: endpointDaChave('RecepcaoEvento', c),
        offsetMinutes: offsetDe(c.uf),
        signal: opcoes?.signal,
      });
    },

    async cartaCorrecao(p: CartaCorrecaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      if (!Number.isInteger(p.nSeqEvento) || p.nSeqEvento < 1 || p.nSeqEvento > 20) {
        throw new ErroDeConfiguracao(`nSeqEvento da CC-e vai de 1 a 20: ${p.nSeqEvento}`);
      }
      return enviarEvento({
        ct: TEventoCce,
        tpEvento: '110110',
        chave: c.chave,
        nSeqEvento: p.nSeqEvento,
        cOrgao: c.cUF,
        autor: autorDoEmitente(p.autor, c),
        detEvento: {
          versao: EVENTO_VERSAO,
          descEvento: 'Carta de Correcao',
          xCorrecao: p.xCorrecao,
          xCondUso: XCONDUSO,
        },
        // A CC-e vai sempre à UF: o SVC só recebe o cancelamento (NT 2013.007).
        endpoint: endpointDaChave('RecepcaoEvento', c, true),
        offsetMinutes: offsetDe(c.uf),
        signal: opcoes?.signal,
      });
    },

    async registrarEpec(epecAssinado: string, opcoes?: EnvioOpcoes): Promise<ResultadoEpec> {
      const a = documentoAssinado(epecAssinado, 'evento', 'infEvento');
      const partes = /^ID110140([0-9]{6}[0-9A-Z]{12}[0-9]{26})01$/.exec(a.id);
      if (partes === null) throw new ErroDeConfiguracao(`o evento assinado não é um EPEC: ${a.id}`);
      const inf = primeiroFilho(a.documento.raiz, 'infEvento', NFE_NS) as ElementoXml;
      const doEvento = primeiroFilho(inf, 'tpAmb', NFE_NS);
      if (doEvento === undefined || textoDe(doEvento) !== tpAmb)
        throw new ErroDeConfiguracao(`o EPEC não é do ambiente ${opcoesDoCliente.ambiente} deste cliente`);
      const { resultado, retorno } = await transmitirEvento({
        assinado: a.xml,
        chave: partes[1] as string,
        tpEvento: '110140',
        nSeqEvento: 1,
        endpoint: nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'RecepcaoEvento', autorizador: 'AN' }),
        signal: opcoes?.signal,
      });
      if (resultado.tipo !== 'recusado' || retorno === undefined) return resultado;
      const pendentes = elementosFilhos(retorno)
        .filter((e) => e.local === 'chNFePend' && e.ns === NFE_NS)
        .map((e) => textoDe(e).trim());
      return pendentes.length === 0 ? resultado : { ...resultado, pendentes };
    },

    async manifestar(p: ManifestacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const m = MANIFESTACOES[p.tipo];
      if (!m) throw new ErroDeConfiguracao(`tipo de manifestação desconhecido: ${String(p.tipo)}`);
      return enviarEvento({
        ct: m.ct,
        tpEvento: m.tpEvento,
        chave: c.chave,
        nSeqEvento: 1,
        // Manifestação do destinatário: registrada no Ambiente Nacional, cOrgao 91 (NT 2012.002).
        cOrgao: '91',
        autor: autorPadrao(p.autor, 'autor'),
        detEvento: {
          versao: EVENTO_VERSAO,
          descEvento: m.descEvento,
          ...(p.xJust === undefined ? {} : { xJust: p.xJust }),
        },
        endpoint: nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'RecepcaoEvento', autorizador: 'AN' }),
        // Quem manifesta é o destinatário: o fuso é o da UF dele, quando informada.
        offsetMinutes: offsetDe(opcoesDoCliente.uf ?? c.uf),
        signal: opcoes?.signal,
      });
    },

    async solicitarCreditoPresumido(p: CreditoPresumidoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const doEmitente = p.tpAutor === '1';
      const uf = ufDoAutor(p.ufAutor ?? (doEmitente ? c.uf : undefined), '211110');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoCreditoPresumido,
        tpEvento: '211110',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detCreditoPresumido(p, c, uf.cUF),
        autor: doEmitente ? autorDoEmitente(p.autor, c) : autorPadrao(p.autor, 'autor'),
      });
    },

    async informarQuitacao(p: QuitacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const doEmitente = p.tpAutor === '1';
      const uf = ufDoAutor(p.ufAutor ?? (doEmitente ? c.uf : undefined), '112110');
      const ano = Number(formatarDh(opcoesDoCliente.relogio.agora(), offsetDe(uf.uf)).slice(0, 4));
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoQuitacao,
        tpEvento: '112110',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detQuitacao(p, c, uf.cUF, opcoesDoCliente.ambiente === 'producao' ? ano : undefined),
        autor: doEmitente ? autorDoEmitente(p.autor, c) : autorPadrao(p.autor, 'autor'),
      });
    },

    async informarImobilizacao(p: ImobilizacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor, '211130');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoImobilizacao,
        tpEvento: '211130',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detImobilizacao(p, c, uf.cUF),
        autor: autorPadrao(p.autor, 'autor'),
      });
    },

    async atualizarPrevisaoEntrega(p: PrevisaoEntregaPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor ?? c.uf, '112150');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoPrevisaoEntrega,
        tpEvento: '112150',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detPrevisaoEntrega(p, c, uf.cUF),
        autor: autorDoEmitente(p.autor, c),
      });
    },

    async responderNotaCredito(p: AceiteNotaCreditoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor, '211128');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoAceiteNotaCredito,
        tpEvento: '211128',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detAceiteNotaCredito(p, c, uf.cUF),
        autor: autorPadrao(p.autor, 'autor'),
      });
    },

    async informarImportacaoNaoIsenta(p: ImportacaoNaoIsentaPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor ?? c.uf, '112120');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoImportacaoNaoIsenta,
        tpEvento: '112120',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detImportacaoNaoIsenta(p, c, uf.cUF),
        autor: autorDoEmitente(p.autor, c),
      });
    },

    async informarFornecimentoNaoRealizado(
      p: FornecimentoNaoRealizadoPedido,
      opcoes?: EnvioOpcoes,
    ): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor ?? c.uf, '112140');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoFornecimentoNaoRealizado,
        tpEvento: '112140',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detFornecimentoNaoRealizado(p, c, uf.cUF),
        autor: autorDoEmitente(p.autor, c),
      });
    },

    async solicitarCreditoCombustivel(p: CreditoCombustivelPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor, '211140');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoCreditoCombustivel,
        tpEvento: '211140',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detCreditoCombustivel(p, c, uf.cUF),
        autor: autorPadrao(p.autor, 'autor'),
      });
    },

    async solicitarCreditoAtividade(p: CreditoAtividadePedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor, '211150');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoCreditoAtividade,
        tpEvento: '211150',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detCreditoAtividade(p, uf.cUF),
        autor: autorPadrao(p.autor, 'autor'),
      });
    },

    async informarPerdaDoFornecedor(p: PerdaDoFornecedorPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor ?? c.uf, '112130');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoPerdaTransporteFornecedor,
        tpEvento: '112130',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detPerdaDoFornecedor(p, c, uf.cUF),
        autor: autorDoEmitente(p.autor, c),
      });
    },

    async informarPerdaDoAdquirente(p: PerdaDoAdquirentePedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      const uf = ufDoAutor(p.ufAutor, '211124');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoPerdaTransporteAdquirente,
        tpEvento: '211124',
        nSeqEvento: p.nSeqEvento ?? 1,
        detEvento: detPerdaDoAdquirente(p, c, uf.cUF),
        autor: autorPadrao(p.autor, 'autor'),
      });
    },

    async responderTransferenciaSucessao(p: RespostaSucessaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      if (p.tributo !== 'IBS' && p.tributo !== 'CBS')
        throw new ErroDeValidacao('resposta à transferência de crédito inválida', [
          { caminho: 'tributo', code: 'campo_invalido', mensagem: 'informe IBS ou CBS', origem: 'entrada' },
        ]);
      const tpEvento = p.tributo === 'IBS' ? '212110' : '212120';
      const uf = ufDoAutor(p.ufAutor, tpEvento);
      const comum = { nSeqEvento: p.nSeqEvento ?? 1, autor: autorPadrao(p.autor, 'autor') };
      return tpEvento === '212110'
        ? enviarEventoRtc(p, c, uf, opcoes, {
            ct: TEventoSucessaoIbs,
            tpEvento,
            detEvento: detRespostaDaSucessao<DetSucessaoIbs>(p, c, tpEvento, uf.cUF),
            ...comum,
          })
        : enviarEventoRtc(p, c, uf, opcoes, {
            ct: TEventoSucessaoCbs,
            tpEvento,
            detEvento: detRespostaDaSucessao<DetSucessaoCbs>(p, c, tpEvento, uf.cUF),
            ...comum,
          });
    },

    async cancelarEvento(p: CancelamentoDeEventoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoEvento> {
      const c = chaveValida(p.chave, 'chave');
      // Os 1121xx são só do emitente, e o registro deles já tira a UF e o autor da chave.
      const doEmitente = String(p.tpEvento).startsWith('1121');
      const uf = ufDoAutor(p.ufAutor ?? (doEmitente ? c.uf : undefined), '110001');
      return enviarEventoRtc(p, c, uf, opcoes, {
        ct: TEventoCancelamentoDeEvento,
        tpEvento: '110001',
        // P15: o número do evento a ser cancelado.
        nSeqEvento: p.nSeqEvento,
        detEvento: detCancelamentoDeEvento(p, c, uf.cUF),
        autor: doEmitente ? autorDoEmitente(p.autor, c) : autorPadrao(p.autor, 'autor'),
      });
    },

    async inutilizar(p: InutilizacaoPedido, opcoes?: EnvioOpcoes): Promise<ResultadoInutilizacao> {
      const autor = autorPadrao(p.autor, 'autor');
      // NT 2018.001 v1.10, item 6.1: o controle de inutilização não se aplica ao emitente pessoa física, e o leiaute do
      // pedido não prevê o CPF; a série 910 a 969 (emitente CPF) é rejeitada com 266 (regra I02a, item 6.2).
      if (!('CNPJ' in autor)) {
        throw new ErroDeValidacao('inutilização não se aplica ao emitente pessoa física', [
          {
            caminho: 'autor.CPF',
            code: 'inutilizacao_emitente_cpf',
            mensagem: 'O pedido de inutilização só existe para emitente CNPJ (NT 2018.001 v1.10, item 6.1)',
          },
        ]);
      }
      const cnpj = autor.CNPJ;
      const { uf, cUF } = ufPadrao('NfeInutilizacao');
      const encerrada = inutilizacaoEncerrada(uf, opcoesDoCliente.ambiente);
      if (
        encerrada !== undefined &&
        formatarDh(opcoesDoCliente.relogio.agora(), offsetDe(uf)).slice(0, 10) >= encerrada.desde
      ) {
        throw new ErroServicoNaoOferecido(`${uf} não oferece mais a inutilização desde ${encerrada.desde}`, {
          detalhes: { servico: 'NfeInutilizacao', uf, ambiente: opcoesDoCliente.ambiente, ...encerrada },
        });
      }
      const anoTxt = String(p.ano);
      const ano = anoTxt.length === 4 ? anoTxt.slice(2) : anoTxt.padStart(2, '0');
      const mod = p.mod ?? '55';
      const serie = String(p.serie);
      const ini = String(p.nNFIni);
      const fin = String(p.nNFFin);
      for (const [k, x, re] of [
        ['ano', ano, /^[0-9]{2}$/],
        ['serie', serie, /^(0|[1-9][0-9]{0,2})$/],
        ['nNFIni', ini, /^[1-9][0-9]{0,8}$/],
        ['nNFFin', fin, /^[1-9][0-9]{0,8}$/],
      ] as const) {
        if (!re.test(x)) throw new ErroDeConfiguracao(`${k} inválido para inutilização: ${x}`);
      }
      if (Number(fin) < Number(ini)) throw new ErroDeConfiguracao('nNFFin menor que nNFIni');
      if (Number(serie) >= 910 && Number(serie) <= 969) {
        throw new ErroDeValidacao('série de emitente pessoa física não se inutiliza', [
          {
            caminho: 'serie',
            code: 'inutilizacao_serie_cpf',
            mensagem:
              'Série 910 a 969 identifica emitente CPF: a SEFAZ rejeita com 266 (NT 2018.001 v1.10, regra I02a)',
          },
        ]);
      }
      // Id = "ID" + cUF + ano + CNPJ + mod + série (3) + número inicial (9) + número final (9) (leiaute infInut).
      const id = `ID${cUF}${ano}${cnpj}${mod}${serie.padStart(3, '0')}${ini.padStart(9, '0')}${fin.padStart(9, '0')}`;
      const inf = {
        Id: id,
        tpAmb,
        xServ: 'INUTILIZAR' as const,
        cUF,
        ano,
        CNPJ: cnpj,
        mod,
        serie,
        nNFIni: ini,
        nNFFin: fin,
        xJust: p.xJust,
      };
      const infXml = serializar(TInutNFe_infInut, 'infInut', inf, NFE_NS);
      const inut = envelope('inutNFe', '4.00', [infXml]);
      const infEl = primeiroFilho(lerXml(inut).raiz, 'infInut', NFE_NS) as ElementoXml;
      schemaIssues('pedido de inutilização', validar(TInutNFe_infInut, infEl));
      const assinado = await assinarXml(inut, { id }, opcoesDoCliente.assinador);
      // A inutilização não existe no SVC (o SVC-RS nem publica o serviço): vai sempre ao autorizador normal da UF.
      const ep =
        mod === '65'
          ? endpointNfce('NfeInutilizacao', uf)
          : nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'NfeInutilizacao', uf });
      const r = await call(ep, 'NfeInutilizacao', assinado, 'retInutNFe', opcoes?.signal);
      const v = decodificar(TRetInutNFe, r.ret, r.doc.texto).valor;
      const status = { cStat: v.infInut.cStat, xMotivo: v.infInut.xMotivo };
      logger.info('nfe.inutilizacao', { id, cStat: status.cStat });
      const homologada = cstatEm(status.cStat, 'inutilizacaoHomologada');
      // `<nProt></nProt>` vazio não é protocolo: sem ele, o 563 fica como a recusa simples.
      const anterior = cstatEm(status.cStat, 'inutilizacaoJaHomologada') ? v.infInut.nProt || undefined : undefined;
      if (!homologada && anterior === undefined) return rejeitado(status);
      // A homologação (ou a anterior, no 563) tem de ser desta faixa: os campos que o retorno trouxer, iguais aos do pedido.
      const r0 = v.infInut;
      const n = (x: string | undefined): string | undefined => (x === undefined ? undefined : String(Number(x)));
      const confere: readonly (readonly [string, string | undefined, string])[] = [
        ['ano', r0.ano, ano],
        ['CNPJ', r0.CNPJ ?? (r0 as { CPF?: string }).CPF, cnpj],
        ['mod', r0.mod, mod],
        ['serie', n(r0.serie), String(Number(serie))],
        ['nNFIni', n(r0.nNFIni), String(Number(ini))],
        ['nNFFin', n(r0.nNFFin), String(Number(fin))],
      ];
      const fora = confere.filter(([, veio, pedido]) => veio !== undefined && veio !== pedido);
      if (fora.length > 0) {
        throw new ErroRespostaInvalida('retInutNFe de outra faixa', {
          detalhes: Object.fromEntries(fora.map(([k, v]) => [k, v])),
        });
      }
      if (anterior !== undefined) {
        return { ...rejeitado(status), anterior: { nProt: anterior, retInutNFe: avulso(r.doc, r.ret) } };
      }
      return criarAutorizado(status, {
        dhRecbto: v.infInut.dhRecbto,
        retInutNFe: avulso(r.doc, r.ret),
        procInutNFe: envelope('ProcInutNFe', '4.00', [assinado, recortarElemento(r.doc, r.ret)]),
        ...(v.infInut.nProt === undefined ? {} : { nProt: v.infInut.nProt }),
      });
    },

    async consultarCadastro(p: CadastroPedido, opcoes?: EnvioOpcoes): Promise<ResultadoSefaz<Cadastro, never>> {
      const doc =
        'CNPJ' in p
          ? documentoAutor({ CNPJ: p.CNPJ }, 'CNPJ')
          : 'CPF' in p
            ? documentoAutor({ CPF: p.CPF }, 'CPF')
            : { IE: p.IE.replace(/[^0-9A-Za-z]/g, '').toUpperCase() };
      const msg = serializarRaiz(ConsCadElement, { versao: '2.00', infCons: { xServ: 'CONS-CAD', UF: p.uf, ...doc } });
      const ep = nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'NfeConsultaCadastro', uf: p.uf });
      const r = await call(ep, 'NfeConsultaCadastro', msg, 'retConsCad', opcoes?.signal);
      const v = decodificar(TRetConsCad, r.ret, r.doc.texto).valor;
      const i = v.infCons;
      const status = { cStat: i.cStat, xMotivo: i.xMotivo };
      logger.info('nfe.cadastro', { uf: p.uf, cStat: i.cStat });
      if (!cstatEm(i.cStat, 'cadastroEncontrado')) return rejeitado(status);
      return criarAutorizado(status, { UF: i.UF, dhCons: i.dhCons, infCad: i.infCad ?? [] });
    },

    async distribuicaoDFe(
      consulta: DistribuicaoConsulta,
      opcoes: DistribuicaoOpcoes = {},
    ): Promise<ResultadoSefaz<Distribuicao, never>> {
      const autor = autorPadrao(opcoes.autor, 'autor');
      const nsu = (x: string | number, k: string): string => {
        const s = String(x);
        if (!/^[0-9]{1,15}$/.test(s)) throw new ErroDeConfiguracao(`${k} inválido: ${s}`);
        return s.padStart(15, '0');
      };
      const grupo =
        'ultNSU' in consulta
          ? { distNSU: { ultNSU: nsu(consulta.ultNSU, 'ultNSU') } }
          : 'NSU' in consulta
            ? { consNSU: { NSU: nsu(consulta.NSU, 'NSU') } }
            : { consChNFe: { chNFe: chaveValida(consulta.chNFe, 'chNFe').chave } };
      const cUFAutor = opcoes.cUFAutor ?? ufPadrao('NFeDistribuicaoDFe').cUF;
      if (ufPorCUf(cUFAutor) === undefined) throw new ErroDeConfiguracao(`cUFAutor inválido: ${cUFAutor}`);
      const msg = serializarRaiz(distDFeIntElement, {
        versao: '1.01',
        tpAmb,
        cUFAutor: cUFAutor as CUf,
        ...autor,
        ...grupo,
      } as distDFeInt);
      const ep = nfeEndpoint({ ambiente: opcoesDoCliente.ambiente, servico: 'NFeDistribuicaoDFe' });
      const r = await call(ep, 'NFeDistribuicaoDFe', msg, 'retDistDFeInt', opcoes.signal);
      const v = decodificar(retDistDFeInt, r.ret, r.doc.texto).valor;
      const status = { cStat: v.cStat, xMotivo: v.xMotivo };
      logger.info('nfe.distribuicao', { cStat: v.cStat, ultNSU: v.ultNSU, maxNSU: v.maxNSU });
      const base = { ultNSU: v.ultNSU, maxNSU: v.maxNSU, dhResp: v.dhResp };
      if (cstatEm(v.cStat, 'distribuicaoNenhumDocumento')) return criarAutorizado(status, { ...base, documentos: [] });
      if (!cstatEm(v.cStat, 'distribuicaoDocumentos')) return rejeitado(status);
      const documentos: DocumentoDistribuido[] = [];
      for (const z of v.loteDistDFeInt?.docZip ?? []) {
        const xml = await descomprimirGzipBase64(z.$text);
        documentos.push(documentoDistribuido(z.NSU ?? '', z.schema, xml));
      }
      return criarAutorizado(status, { ...base, documentos });
    },
  };
  return client;
}

/** Classifica e, nos resumos, decodifica o documento da distribuição pelo nome do schema. */
function documentoDistribuido(NSU: string, schema: string, xml: string): DocumentoDistribuido {
  const nome = schema.replace(/_v?\d.*$/, '');
  const base = { NSU, schema, xml };
  if (nome === 'resNFe') return { ...base, tipo: 'resNFe', resNFe: decodificarXml(resNFeElement, xml).valor };
  if (nome === 'resEvento')
    return { ...base, tipo: 'resEvento', resEvento: decodificarXml(resEventoElement, xml).valor };
  if (nome === 'procNFe') return { ...base, tipo: 'procNFe' };
  if (nome === 'procEventoNFe') return { ...base, tipo: 'procEventoNFe' };
  return { ...base, tipo: 'outro' };
}
