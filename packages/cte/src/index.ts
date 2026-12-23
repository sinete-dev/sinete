/**
 * `@sinete/cte`: CT-e modelo 57, leiaute 4.00. Pacote privado, em construção (ADR 0017).
 *
 * - `montarCte`: a entrada do domínio (`DadosCte`, tipo normal, modal rodoviário) vira o `<CTe>` canônico validado
 *   contra o schema, com a chave de acesso e as regras do MOC conferidas antes de serializar.
 * - `rotuloDoCaminho`: o nome em português do campo de cada ocorrência.
 */

export type { CteMontado, MontarCteOpcoes, ResultadoMontagemCte } from './build/build.ts';
export { CTE_NS, montarCte } from './build/build.ts';
export { XNOME_HOMOLOGACAO } from './build/participantes.ts';
export type { DecimalInput } from './decimal.ts';
export { Decimal } from './decimal.ts';
export type { CodigoOcorrenciaCte } from './issues.ts';
export { CODIGOS_OCORRENCIA_CTE } from './issues.ts';
export type {
  BeneficioFiscal,
  CampoDeObservacao,
  Carga,
  Cobranca,
  Complemento,
  DadosCte,
  DataDeEntrega,
  Destinatario,
  DocumentoAnteriorEmPapel,
  DocumentoParticipante,
  DocumentoPessoa,
  Documentos,
  Emitente,
  EnderecoEmitente,
  EnderecoParticipante,
  HoraDeEntrega,
  Icms,
  IcmsUfFim,
  Impostos,
  IndicadorIeTomador,
  Municipio,
  NfEmPapel,
  NfeTransportada,
  OrdemDeColeta,
  OutroDocumento,
  Participante,
  Prestacao,
  QuantidadeDeCarga,
  Remetente,
  ResponsavelTecnico,
  Rodoviario,
  TipoDeServico,
  Tomador,
  TransporteAnterior,
  UfCte,
  UnidadesDoDocumento,
  VeiculoNovo,
} from './model.ts';
export { rotuloDoCaminho } from './rotulo.ts';
