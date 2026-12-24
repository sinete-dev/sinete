/**
 * Serviços da NF-e (webservices 4.00 da SEFAZ e do Ambiente Nacional). Veja `client.ts` para o contrato de cada
 * operação e `resolver.ts` para a regra de idempotência da autorização.
 */

export type {
  AceiteNotaCreditoPedido,
  AutorDocumento,
  AutorizarOpcoes,
  Cadastro,
  CadastroPedido,
  CancelamentoDeEventoPedido,
  CancelamentoPedido,
  CancelamentoSubstituicaoPedido,
  CartaCorrecaoPedido,
  ClienteNfe,
  ClienteNfeOpcoes,
  ConsultaChaveOpcoes,
  ConsultaNfe,
  ConsultaReciboOpcoes,
  CreditoAtividadePedido,
  CreditoCombustivelPedido,
  CreditoPresumidoPedido,
  Distribuicao,
  DistribuicaoConsulta,
  DistribuicaoOpcoes,
  DocumentoDistribuido,
  EnvioOpcoes,
  Espera,
  EventoDoDestinatarioPorItem,
  EventoDoEmitentePorItem,
  EventoRegistrado,
  EventoRtcOpcoes,
  FornecimentoNaoRealizadoPedido,
  ImobilizacaoPedido,
  ImportacaoNaoIsentaPedido,
  Inutilizacao,
  InutilizacaoPedido,
  ManifestacaoPedido,
  ManifestacaoTipo,
  PerdaDoAdquirentePedido,
  PerdaDoFornecedorPedido,
  PoliticaRecibo,
  PrevisaoEntregaPedido,
  ProtocoloNfe,
  RecusadoConsulta,
  RecusadoEpec,
  RespostaSucessaoPedido,
  ResultadoAutorizacao,
  ResultadoConsulta,
  ResultadoEpec,
  ResultadoEvento,
  ResultadoInutilizacao,
  StatusServico,
  StatusServicoOpcoes,
} from './client.ts';
export { autorizadorContingencia, criarClienteNfe } from './client.ts';
export type { ItemDoCreditoPresumido, PercentualDoCreditoSolicitado } from './credito-presumido.ts';
export type {
  EventoCancelavel,
  ItemDeCombustivelConsumido,
  ItemDoCreditoDaAtividade,
  ItemImobilizado,
  ItemNaoFornecido,
  ItemNaoIsento,
  ItemPerdido,
  ItemPerdidoPeloFornecedor,
} from './eventos-rtc.ts';
export { descomprimirGzipBase64 } from './gzip.ts';
export type { DocumentoAssinado } from './proc.ts';
export { documentoAssinado, nfeAssinadaDoProc, recortarElemento } from './proc.ts';
export type { RecuperacaoEvento } from './recuperar.ts';
export { recuperarEventoRegistrado } from './recuperar.ts';
export type { ConteudoDoProtocolo, ResolucaoEnvio } from './resolver.ts';
export { chaveDaDuplicidade, resolverEnvioSemResposta } from './resolver.ts';
