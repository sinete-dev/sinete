/**
 * Rótulo em português do caminho de uma ocorrência do CT-e (ADR 0011), para mostrar a quem preencheu o conhecimento:
 * `Remetente, Inscrição estadual` em vez de `remetente.IE`. Aceita os caminhos da entrada (`DadosCte`) e os do
 * documento montado (`/infCte/rem/IE`).
 */

import type { GrupoDeCaminho } from '@sinete/core';
import { criarRotuloDoCaminho } from '@sinete/core';

const numerado =
  (prefixo: string) =>
  (n: number): string =>
    `${prefixo} ${n}`;

const fixo = (padrao: RegExp, rotulo: string): GrupoDeCaminho => ({ padrao, rotulo });
const comNumero = (padrao: RegExp, rotulo: string): GrupoDeCaminho => ({ padrao, rotulo: numerado(rotulo) });

/** Do mais específico ao mais geral. Os índices chegam somados de um. */
const GRUPOS: readonly GrupoDeCaminho[] = [
  // Entrada (DadosCte)
  fixo(/^emitente\b/, 'Emitente'),
  fixo(/^remetente\b/, 'Remetente'),
  fixo(/^expedidor\b/, 'Expedidor'),
  fixo(/^recebedor\b/, 'Recebedor'),
  fixo(/^destinatario\b/, 'Destinatário'),
  fixo(/^tomador\b/, 'Tomador do serviço'),
  fixo(/^envio\b/, 'Município de envio'),
  fixo(/^inicio\b/, 'Início da prestação'),
  fixo(/^fim\b/, 'Fim da prestação'),
  fixo(/^complemento\.entrega\b/, 'Previsão de entrega'),
  fixo(/^complemento\b/, 'Dados complementares'),
  comNumero(/^prestacao\.componentes\[(\d+)\]/, 'Componente do valor'),
  fixo(/^prestacao\b/, 'Valor da prestação'),
  fixo(/^impostos\.icmsUfFim\b/, 'ICMS da UF de fim'),
  fixo(/^impostos\.icms\b/, 'ICMS'),
  fixo(/^impostos\.ibsCbs\b/, 'IBS e CBS'),
  fixo(/^impostos\b/, 'Impostos'),
  comNumero(/^carga\.quantidades\[(\d+)\]/, 'Quantidade da carga'),
  fixo(/^carga\b/, 'Carga'),
  comNumero(/^documentos\.nfe\[(\d+)\]/, 'NF-e'),
  comNumero(/^documentos\.nf\[(\d+)\]/, 'Nota fiscal'),
  comNumero(/^documentos\.outros\[(\d+)\]/, 'Documento'),
  fixo(/^documentos\b/, 'Documentos transportados'),
  {
    padrao: /^transportesAnteriores\[(\d+)\]\.cte\[(\d+)\]/,
    rotulo: (t: number, n: number): string => `CT-e ${n} do transporte anterior ${t}`,
  },
  comNumero(/^transportesAnteriores\[(\d+)\]/, 'Transporte anterior'),
  fixo(/^transportesAnteriores\b/, 'Transportes anteriores'),
  comNumero(/^rodoviario\.ordensDeColeta\[(\d+)\]/, 'Ordem de coleta'),
  fixo(/^rodoviario\b/, 'Transporte rodoviário'),
  comNumero(/^veiculosNovos\[(\d+)\]/, 'Veículo novo'),
  fixo(/^cobranca\.fatura\b/, 'Fatura'),
  comNumero(/^cobranca\.duplicatas\[(\d+)\]/, 'Duplicata'),
  fixo(/^cobranca\b/, 'Cobrança'),
  comNumero(/^complementados\[(\d+)\]/, 'CT-e complementado'),
  fixo(/^complementados\b/, 'CT-e complementados'),
  fixo(/^substituicao\b/, 'CT-e substituído'),
  fixo(/^autXML\b/, 'Autorizados a baixar o XML'),
  fixo(/^respTec\b/, 'Responsável técnico'),
  fixo(/^contingencia\b/, 'Contingência'),
  // Documento montado (infCte)
  fixo(/^infCte\.ide\.toma[34]\b/, 'Tomador do serviço'),
  fixo(/^infCte\.ide\b/, 'Identificação do CT-e'),
  fixo(/^infCte\.compl\b/, 'Dados complementares'),
  fixo(/^infCte\.emit\b/, 'Emitente'),
  fixo(/^infCte\.rem\b/, 'Remetente'),
  fixo(/^infCte\.exped\b/, 'Expedidor'),
  fixo(/^infCte\.receb\b/, 'Recebedor'),
  fixo(/^infCte\.dest\b/, 'Destinatário'),
  fixo(/^infCte\.vPrest\b/, 'Valor da prestação'),
  fixo(/^infCte\.imp\.IBSCBS\b/, 'IBS e CBS'),
  fixo(/^infCte\.imp\b/, 'Impostos'),
  fixo(/^infCte\.infCTeNorm\.infCarga\b/, 'Carga'),
  fixo(/^infCte\.infCTeNorm\.infDoc\b/, 'Documentos transportados'),
  fixo(/^infCte\.infCTeNorm\.docAnt\b/, 'Transportes anteriores'),
  fixo(/^infCte\.infCTeNorm\.infModal\b/, 'Transporte rodoviário'),
  fixo(/^infCte\.infCTeNorm\.cobr\b/, 'Cobrança'),
  fixo(/^infCte\.autXML\b/, 'Autorizados a baixar o XML'),
  fixo(/^infCte\.infRespTec\b/, 'Responsável técnico'),
];

/** Campos pelo nome do leiaute (os mesmos na entrada e no XML, quando existem nos dois). */
const CAMPOS: Readonly<Record<string, string>> = {
  tpEmis: 'Tipo de emissão',
  dhCont: 'Entrada em contingência',
  xJust: 'Justificativa',
  IE: 'Inscrição estadual',
  IEST: 'Inscrição estadual do substituto tributário',
  CNPJ: 'CNPJ',
  CPF: 'CPF',
  xNome: 'Nome',
  xFant: 'Nome fantasia',
  xLgr: 'Logradouro',
  nro: 'Número',
  xCpl: 'Complemento',
  xBairro: 'Bairro',
  cMun: 'Município',
  xMun: 'Município',
  UF: 'UF',
  CEP: 'CEP',
  cPais: 'País',
  xPais: 'País',
  fone: 'Telefone',
  email: 'E-mail',
  CRT: 'Regime tributário',
  tpRegimeIBSCBS: 'Regime de apuração do IBS e da CBS',
  ISUF: 'Inscrição na Suframa',
  serie: 'Série',
  nCT: 'Número do CT-e',
  cCT: 'Código numérico',
  CFOP: 'CFOP',
  natOp: 'Natureza da operação',
  tpServ: 'Tipo do serviço',
  papel: 'Papel no CT-e',
  indIEToma: 'Indicador de contribuinte',
  xDetRetira: 'Detalhe da retirada',
  xObs: 'Observações',
  dProg: 'Data programada',
  vTPrest: 'Valor total',
  vTPrestLiq: 'Valor líquido',
  vRec: 'Valor a receber',
  vComp: 'Valor',
  CST: 'CST',
  cClassTrib: 'Classificação tributária',
  indDoacao: 'Indicação de doação',
  gTribSN: 'Simples Nacional',
  gIBSSN: 'IBS do Simples Nacional',
  gCBSSN: 'CBS do Simples Nacional',
  vBC: 'Base de cálculo',
  pICMS: 'Alíquota',
  vICMS: 'Valor do ICMS',
  pRedBC: 'Redução da base',
  vCred: 'Crédito outorgado ou presumido',
  vICMSDeson: 'ICMS desonerado',
  cBenef: 'Código do benefício fiscal',
  vCarga: 'Valor da carga',
  vCargaAverb: 'Valor para averbação',
  proPred: 'Produto predominante',
  xOutCat: 'Outras características',
  qCarga: 'Quantidade',
  tpMed: 'Tipo da medida',
  chave: 'Chave de acesso',
  chCTe: 'Chave de acesso',
  tpDoc: 'Tipo do documento',
  nDoc: 'Número',
  dEmi: 'Data de emissão',
  dPrev: 'Previsão de entrega',
  vNF: 'Valor da nota',
  RNTRC: 'RNTRC',
  nOcc: 'Número da ordem',
  chassi: 'Chassi',
  nFat: 'Número da fatura',
  nDup: 'Número da duplicata',
  dVenc: 'Vencimento',
  vDup: 'Valor da duplicata',
  xContato: 'Contato',
};

const rotular = criarRotuloDoCaminho({ grupos: GRUPOS, campos: CAMPOS, padrao: 'Dados do CT-e' });

/** Rótulo em português do caminho de uma ocorrência do CT-e: `Grupo, Campo`, o que for conhecido dos dois. */
export function rotuloDoCaminho(caminho: string): string {
  return rotular(caminho);
}
