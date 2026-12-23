/**
 * `@sinete/cte`: CT-e modelo 57, leiaute 4.00. Pacote privado, em construção (ADR 0017).
 *
 * - `montarCte`: a entrada do domínio (`DadosCte`, normal, complementar ou de substituição, dos seis modais) vira o `<CTe>` canônico validado
 *   contra o schema, com a chave de acesso e as regras do MOC conferidas antes de serializar.
 * - `montarCteSimplificado`: o mesmo para o CT-e Simplificado (`DadosCteSimplificado`), várias prestações de um tomador só.
 * - `montarCteOs`: o mesmo para o CT-e OS, modelo 67 (`DadosCteOs`): transporte de pessoas, de valores e excesso de bagagem.
 * - `assinarCte`: QR Code e assinatura, por splice.
 * - `criarClienteCte`: autorização síncrona, consulta, status e eventos sobre o `@sinete/transport`, com `resolverEnvioSemResposta`
 *   para o envio sem resposta e a duplicidade.
 * - `rotuloDoCaminho`: o nome em português do campo de cada ocorrência.
 */

export { assinarCte, assinaturaQrCodeCte, comQrCode, qrCodeCte } from './assinar.ts';
export type { CteMontado, MontarCteOpcoes, ResultadoMontagemCte } from './build/build.ts';
export { CTE_NS, montarCte } from './build/build.ts';
export type { IbsCbsOpcoes } from './build/ibscbs.ts';
export type { CteOsMontado, ResultadoMontagemCteOs } from './build/os.ts';
export { montarCteOs } from './build/os.ts';
export { XNOME_HOMOLOGACAO } from './build/participantes.ts';
export type { CteSimplificadoMontado, ResultadoMontagemCteSimplificado } from './build/simplificado.ts';
export { montarCteSimplificado } from './build/simplificado.ts';
export type { DecimalInput } from './decimal.ts';
export { Decimal } from './decimal.ts';
export type { BuscaEndpointCte, CteAutorizador, CteServico, CteSvc } from './endpoints.ts';
export {
  cteAutorizadorDaUf,
  cteContingenciaDaUf,
  cteEndpoint,
  cteHostsDoAmbiente,
  cteTpEmisDaSvc,
  cteUrlQrCode,
  emitidoNaSvc,
} from './endpoints.ts';
export type { CodigoOcorrenciaCte } from './issues.ts';
export { CODIGOS_OCORRENCIA_CTE } from './issues.ts';
export type {
  Aereo,
  Aquaviario,
  AutorizacaoDeFretamento,
  BeneficioFiscal,
  CampoDeObservacao,
  Carga,
  Cobranca,
  Complemento,
  Conteiner,
  Contingencia,
  CteAnterior,
  DadosComunsCte,
  DadosComunsCteOs,
  DadosCte,
  DadosCteComplementar,
  DadosCteNormal,
  DadosCteOs,
  DadosCteOsComplementar,
  DadosCteOsNormal,
  DadosCteSimplificado,
  DadosDaPrestacaoCte,
  DataDeEntrega,
  Destinatario,
  DocumentoAnteriorEmPapel,
  DocumentoParticipante,
  DocumentoPessoa,
  DocumentoReferenciado,
  Documentos,
  DocumentosDaPrestacao,
  Dutoviario,
  Emitente,
  EmitenteOs,
  EnderecoEmitente,
  EnderecoParticipante,
  Ferrovia,
  Ferroviario,
  GruposDeModal,
  GtveRelacionada,
  HoraDeEntrega,
  IbsCbs,
  Icms,
  IcmsPrevisto,
  IcmsUfFim,
  Impostos,
  IndicadorIeTomador,
  Modal,
  ModalCte,
  ModalOs,
  MultaJuros,
  Multimodal,
  Municipio,
  NfEmPapel,
  NfeTransportada,
  OrdemDeColeta,
  OutroDocumento,
  PagamentoAntecipado,
  Participante,
  Prestacao,
  PrestacaoDoSimplificado,
  QuantidadeDeCarga,
  Remetente,
  ResponsavelTecnico,
  Rodoviario,
  RodoviarioOs,
  Substituicao,
  TipoDeMedida,
  TipoDeServico,
  TipoDeServicoOs,
  Tomador,
  TomadorDoSimplificado,
  TomadorOs,
  TransporteAnterior,
  TributacaoDoSimples,
  TributosFederais,
  UfCte,
  UnidadesDoDocumento,
  VeiculoNovo,
} from './model.ts';
export { rotuloDoCaminho } from './rotulo.ts';
export type {
  ClienteCte,
  ClienteCteOpcoes,
  ConsultaCte,
  ConsultaOpcoes,
  DestinoCte,
  EnvioOpcoes,
  EventoRegistradoCte,
  ProtocoloCte,
  ResultadoAutorizacao,
  ResultadoConsulta,
  ResultadoEventoCte,
  StatusServico,
  StatusServicoOpcoes,
} from './services/cliente.ts';
export { criarClienteCte } from './services/cliente.ts';
export type { CStatClasseCte } from './services/cstat.ts';
export { cstatEm } from './services/cstat.ts';
export type { CancelarCte, CartaCorrecaoCte, CorrecaoCte, CteTipoDeEvento } from './services/eventos.ts';
export { campoVedadoNaCartaCorrecao } from './services/eventos.ts';
export type {
  ApropriacaoCreditoPresumidoCte,
  CreditoPresumidoCte,
  EstornoCreditoPresumidoCte,
} from './services/eventos-credito.ts';
export type {
  AutorTomador,
  CancelarComprovanteEntregaCte,
  CancelarInsucessoEntregaCte,
  CancelarPrestacaoDesacordoCte,
  ComprovanteEntregaCte,
  InsucessoEntregaCte,
  PrestacaoDesacordoCte,
  RegistroMultimodalCte,
} from './services/eventos-operacao.ts';
export { hashDaEntrega } from './services/eventos-operacao.ts';
export type { DocumentoAssinado } from './services/proc.ts';
export { documentoAssinadoCte } from './services/proc.ts';
export type { EventoProcuradoCte, RecuperacaoEventoCte } from './services/recuperar.ts';
export { recuperarEventoRegistrado } from './services/recuperar.ts';
export type { ResolucaoEnvio } from './services/resolver.ts';
export { chaveDaDuplicidade, resolverEnvioSemResposta } from './services/resolver.ts';
export type { CteServicoCliente } from './services/soap.ts';
