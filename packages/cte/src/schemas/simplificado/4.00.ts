// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_CTe_400_NT2026.005_RTC_SN_1.01. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * CT-e Simplificado 4.00, modelo 57 (NT 2024.002 v1.05 e NT 2026.004): CTeSimp, cteSimpProc e retCTeSimp, com o infModal (xs:any) ligado como dado aos três modais que ele aceita.
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - cte/PL_CTe_400_NT2026.005_RTC_SN_1.01 (PL_CTe_400_NT2026.005 RTC SN_1.01.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "@sinete/schemas";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "cte/simplificado/4.00",
  "documento": "cte",
  "pl": "PL_CTe_400_NT2026.005_RTC_SN_1.01",
  "fontes": [
    {
      "pacote": "cte/PL_CTe_400_NT2026.005_RTC_SN_1.01",
      "arquivo": "PL_CTe_400_NT2026.005 RTC SN_1.01.zip",
      "sha256": "e2a29a7123e4eaf45b0409a1b6b6a74463579e646a78665eaccf0443dfd3a21e",
      "url": "https://dfe-portal.svrs.rs.gov.br/CTE/DownloadArquivoEstatico/?sistema=CTE&tipoArquivo=2&nomeArquivo=PL_CTe_400_NT2026.005%20RTC%20SN_1.01.zip"
    }
  ]
};

// ---------- tipos ----------

/**
 * Tipo de Ente Governamental
 * xsd:TEnteGov
 */
export type TEnteGov = "1" | "2" | "3" | "4" | "5" | "6";

/**
 * Tipo da Operação com Ente Governamental
 * xsd:TOperCompraGov
 */
export type TOperCompraGov = "1" | "2" | "3" | "4";

/**
 * Tipo Compras Governamentais
 * Cada DFe que utilizar deverá utilizar esses tipo no grupo ide
 * xsd: TCompraGovReduzido
 */
export type TCompraGovReduzido = {
  /**
   * Para administração pública direta e suas autarquias e fundações:
   * 1=União
   * 2=Estados
   * 3=Distrito Federal
   * 4=Municípios
   * 5=Consórcio Público
   * 6=Comitê Gestor do IBS
   * xsd:TEnteGov
   */
  tpEnteGov: TEnteGov;
  /**
   * Percentual de redução de aliquota em compra governamental
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedutor: string;
  /**
   * Tipo da operação com ente governamental:
   * 1 – Fornecimento com pagamento posterior;
   * 2 - Recebimento do pagamento com fornecimento já realizado;
   * 3 – Fornecimento com pagamento já realizado;
   * 4 – Recebimento do pagamento com fornecimento posterior;
   * xsd:TOperCompraGov
   */
  tpOperGov: TOperCompraGov;
  /**
   * Chave de acesso do documento fiscal anterior.
   * Deverá ser informado para tpOperGov 2 e 3 e vedado para os tipos 1 e 4.
   * No caso do tpOperGov 2 aceitará apenas uma chave referenciada, no tipo 3 poderá aceitar múltiplas chaves
   * Obs: a chave de acesso deverá ser de um emitente com o mesmo CNPJ base
   * xsd:TChDFeRTC, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   * ocorre 0..99
   */
  refDFeAnt?: string[];
};

/**
 * Grupo de antecipação de pagamento
 * Permite informar apenas quando tpPagAnt=3
 * Informado para abater as parcelas de antecipação de
 * pagamento, conforme Art. 10. § 4º
 * xsd: tipo anônimo de TCTeSimp.infCte.ide.gPagAntecipado
 */
export type TCTeSimp_infCte_ide_gPagAntecipado = {
  /**
   * Chave de acesso do DFe de antecipação de pagamento (com tpPagAnt=1)
   * Referência a CTe emitido anteriormente, referente a pagamento antecipado
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   * ocorre 1..1
   */
  chDFePagAnt: string[];
};

/**
 * Grupo de informações de multa e juros
 * xsd: tipo anônimo de TCTeSimp.infCte.ide.gMultaJuros
 */
export type TCTeSimp_infCte_ide_gMultaJuros = {
  /**
   * Chave de acesso do CTe Referenciado para cobrar multa e juros
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTeRef: string;
};

/**
 * Tipo Código da UF da tabela do IBGE
 * xsd:TCodUfIBGE
 */
export type TCodUfIBGE = "11" | "12" | "13" | "14" | "15" | "16" | "17" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "31" | "32" | "33" | "35" | "41" | "42" | "43" | "50" | "51" | "52" | "53";

/**
 * Tipo Modelo Documento Fiscal
 * xsd:TModCT
 */
export type TModCT = "57";

/**
 * Tipo Ambiente
 * xsd:TAmb
 */
export type TAmb = "1" | "2";

/**
 * Tipos Finalidade de CT-e Simplificado
 * xsd:TFinCTeSimp
 */
export type TFinCTeSimp = "5" | "6";

/**
 * Tipo processo de emissão do CTe e CTe Simplificado
 * xsd:TProcEmiCTe
 */
export type TProcEmiCTe = "0" | "3" | "4";

/**
 * Tipo Sigla da UF
 * xsd:TUf
 */
export type TUf = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO" | "EX";

/**
 * Tipo Modal transporte do CTe Simplificado
 * xsd:TModTranspSimp
 */
export type TModTranspSimp = "01" | "02" | "03";

/**
 * Tipo Pagamento ou Pagamento Antecipado
 * xsd:TPagAnt, tamanho 1..1
 */
export type TPagAnt = "1" | "3";

/**
 * Identificação do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte.ide
 */
export type TCTeSimp_infCte_ide = {
  /**
   * Código da UF do emitente do CT-e.
   * Utilizar a Tabela do IBGE.
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Código numérico que compõe a Chave de Acesso.
   * Número aleatório gerado pelo emitente para cada CT-e, com o objetivo de evitar acessos indevidos ao documento.
   * pattern `[0-9]{8}`
   */
  cCT: string;
  /**
   * Código Fiscal de Operações e Prestações
   * xsd:TCfop, pattern `[123567][0-9]([0-9][1-9]|[1-9][0-9])`
   */
  CFOP: string;
  /**
   * Natureza da Operação
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  natOp: string;
  /**
   * Modelo do documento fiscal
   * Utilizar o código 57 para identificação do CT-e, emitido em substituição aos modelos de conhecimentos em papel.
   * xsd:TModCT
   */
  mod: TModCT;
  /**
   * Série do CT-e
   * Preencher com "0" no caso de série única
   * xsd:TSerie, pattern `0|[1-9]{1}[0-9]{0,2}`
   */
  serie: string;
  /**
   * Número do CT-e
   * xsd:TNF, pattern `[1-9]{1}[0-9]{0,8}`
   */
  nCT: string;
  /**
   * Data e hora de emissão do CT-e
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhEmi: string;
  /**
   * Formato de impressão do DACTE
   * Preencher com: 1 - Retrato; 2 - Paisagem.
   */
  tpImp: "1" | "2";
  /**
   * Forma de emissão do CT-e
   * Preencher com:
   * 1 - Normal;
   * 2 - Contingência Offline
   * 3 - Regime Especial NFF
   * 4 - EPEC - Em desativação
   * 7 - Autorização pela SVC-RS
   * 8 - Autorização pela SVC-SP
   */
  tpEmis: "1" | "2" | "3" | "4" | "7" | "8";
  /**
   * Digito Verificador da chave de acesso do CT-e
   * Informar o dígito  de controle da chave de acesso do CT-e, que deve ser calculado com a aplicação do algoritmo módulo 11 (base 2,9) da chave de acesso.
   * pattern `[0-9]{1}`
   */
  cDV: string;
  /**
   * Tipo do Ambiente
   * Preencher com:1 - Produção; 2 - Homologação.
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Tipo do CT-e Simplificado
   * Preencher com:
   * 5 - CTe Simplificado
   * 6 - Substituição CTe Simplificado
   * xsd:TFinCTeSimp
   */
  tpCTe: TFinCTeSimp;
  /**
   * Identificador do processo de emissão do CT-e
   * Preencher com:
   * 0 - emissão de CTe com aplicativo do contribuinte;
   * 3 - emissão CTe pelo contribuinte com aplicativo fornecido pelo SEBRAE.
   * 4 - emissão CTe pelo Provedor de Autorização e assinatura - PAA
   * xsd:TProcEmiCTe
   */
  procEmi: TProcEmiCTe;
  /**
   * Versão do processo de emissão
   * Informar a versão do aplicativo emissor de CT-e.
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verProc: string;
  /**
   * Código do Município de envio do CT-e (de onde o documento foi transmitido)
   * Utilizar a tabela do IBGE. Informar 9999999 para as operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunEnv: string;
  /**
   * Nome do Município de envio do CT-e (de onde o documento foi transmitido)
   * Informar PAIS/Municipio para as operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMunEnv: string;
  /**
   * Sigla da UF de envio do CT-e (de onde o documento foi transmitido)
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFEnv: TUf;
  /**
   * Modal
   * Preencher com:
   * 01-Rodoviário
   * 02-Aéreo
   * 03-Aquaviário
   * xsd:TModTranspSimp
   */
  modal: TModTranspSimp;
  /**
   * Tipo do Serviço
   * Preencher com:
   * 0 - Normal;
   * 1 - Subcontratação;
   * 2 - Redespacho;
   */
  tpServ: "0" | "1" | "2";
  /**
   * UF do início da prestação
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFIni: TUf;
  /**
   * UF do término da prestação
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFFim: TUf;
  /**
   * Indicador se o Recebedor retira no Aeroporto, Filial, Porto ou Estação de Destino?
   * Preencher com: 0 - sim; 1 - não
   */
  retira: "0" | "1";
  /**
   * Detalhes do retira
   * xsd:TString, tamanho 1..160, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xDetRetira?: string;
  /**
   * Data e Hora da entrada em contingência
   * Informar a data e hora no formato AAAA-MM-DDTHH:MM:SS
   * xsd:TDateTimeUTC
   */
  dhCont?: string;
  /**
   * Justificativa da entrada em contingência
   * xsd:TString, tamanho 15..256, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xJust?: string;
  /** Grupo de Compras Governamentais */
  gCompraGov?: TCompraGovReduzido;
  /**
   * Tipo Pagamento ou Pagamento Antecipado
   * Informar:
   * 1 - Pagamento Antecipado
   * 3 - Fornecimento com pagamento realizado anteriormente
   * Este campo é opcional e apenas deve ser informado em caso de Antecipação de Pagamento e no CTe de fornecimento associada a esses pagamentos antecipados, demais hipóteses de prestação de serviço sem antecipação não devem preencher.
   * xsd:TPagAnt, tamanho 1..1
   */
  tpPagAnt?: TPagAnt;
  /**
   * Grupo de antecipação de pagamento
   * Permite informar apenas quando tpPagAnt=3
   * Informado para abater as parcelas de antecipação de
   * pagamento, conforme Art. 10. § 4º
   */
  gPagAntecipado?: TCTeSimp_infCte_ide_gPagAntecipado;
  /** Grupo de informações de multa e juros */
  gMultaJuros?: TCTeSimp_infCte_ide_gMultaJuros;
};

/** xsd: tipo anônimo de TCTeSimp.infCte.compl.fluxo.pass */
export type TCTeSimp_infCte_compl_fluxo_pass = {
  /**
   * Sigla ou código interno da Filial/Porto/Estação/Aeroporto de Passagem
   * Observação para o modal aéreo:
   * - O código de três letras IATA, referente ao aeroporto de transferência, deverá ser incluído, quando for o caso. Quando não for possível,  utilizar a sigla OACI. Qualquer solicitação de itinerário deverá ser incluída.
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPass?: string;
};

/**
 * Previsão do fluxo da carga
 * Preenchimento obrigatório para o modal aéreo.
 * xsd: tipo anônimo de TCTeSimp.infCte.compl.fluxo
 */
export type TCTeSimp_infCte_compl_fluxo = {
  /**
   * Sigla ou código interno da Filial/Porto/Estação/ Aeroporto de Origem
   * Observações para o modal aéreo:
   * - Preenchimento obrigatório para o modal aéreo.
   * - O código de três letras IATA do aeroporto de partida deverá ser incluído como primeira anotação. Quando não for possível, utilizar a sigla OACI.
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xOrig?: string;
  /** ocorre 0..n */
  pass?: TCTeSimp_infCte_compl_fluxo_pass[];
  /**
   * Sigla ou código interno da Filial/Porto/Estação/Aeroporto de Destino
   * Observações para o modal aéreo:
   * - Preenchimento obrigatório para o modal aéreo.
   * - Deverá ser incluído o código de três letras IATA do aeroporto de destino. Quando não for possível, utilizar a sigla OACI.
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xDest?: string;
  /**
   * Código da Rota de Entrega
   * xsd:TString, tamanho 1..10, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xRota?: string;
};

/**
 * Campo de uso livre do contribuinte
 * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
 * xsd: tipo anônimo de TCTeSimp.infCte.compl.ObsCont
 */
export type TCTeSimp_infCte_compl_ObsCont = {
  /**
   * Identificação do campo
   * @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCampo: string;
  /**
   * Conteúdo do campo
   * xsd:TString, tamanho 1..160, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xTexto: string;
};

/**
 * Campo de uso livre do contribuinte
 * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
 * xsd: tipo anônimo de TCTeSimp.infCte.compl.ObsFisco
 */
export type TCTeSimp_infCte_compl_ObsFisco = {
  /**
   * Identificação do campo
   * @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCampo: string;
  /**
   * Conteúdo do campo
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xTexto: string;
};

/**
 * Dados complementares do CT-e para fins operacionais ou comerciais
 * xsd: tipo anônimo de TCTeSimp.infCte.compl
 */
export type TCTeSimp_infCte_compl = {
  /**
   * Característica adicional do transporte
   * Texto livre:
   * REENTREGA; DEVOLUÇÃO; REFATURAMENTO; etc
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCaracAd?: string;
  /**
   * Característica adicional do serviço
   * Texto livre:
   * ENTREGA EXPRESSA; LOGÍSTICA REVERSA; CONVENCIONAL; EMERGENCIAL; etc
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCaracSer?: string;
  /**
   * Previsão do fluxo da carga
   * Preenchimento obrigatório para o modal aéreo.
   */
  fluxo?: TCTeSimp_infCte_compl_fluxo;
  /**
   * Observações Gerais
   * xsd:TString, tamanho 1..2000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xObs?: string;
  /**
   * Campo de uso livre do contribuinte
   * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
   * ocorre 0..10
   */
  ObsCont?: TCTeSimp_infCte_compl_ObsCont[];
  /**
   * Campo de uso livre do contribuinte
   * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
   * ocorre 0..10
   */
  ObsFisco?: TCTeSimp_infCte_compl_ObsFisco[];
};

/**
 * Tipo Sigla da UF, sem Exterior
 * xsd:TUF_sem_EX
 */
export type TUF_sem_EX = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO";

/**
 * Tipo Dados do Endereço
 * xsd: TEndeEmi
 */
export type TEndeEmi = {
  /**
   * Logradouro
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLgr: string;
  /**
   * Número
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nro: string;
  /**
   * Complemento
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCpl?: string;
  /**
   * Bairro
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xBairro: string;
  /**
   * Código do município (utilizar a tabela do IBGE)
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMun: string;
  /**
   * Nome do município
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMun: string;
  /**
   * CEP
   * Informar zeros não significativos
   * pattern `[0-9]{8}`
   */
  CEP?: string;
  /**
   * Sigla da UF
   * xsd:TUF_sem_EX
   */
  UF: TUF_sem_EX;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
};

/**
 * Tipo Código Regime Tributário
 * xsd:TCRT, tamanho 1..1
 */
export type TCRT = "1" | "2" | "3" | "4";

/**
 * Tipo de Regime de Apuração do IBS e da CBS
 * xsd:TRegimeIBSCBS
 */
export type TRegimeIBSCBS = "1" | "2" | "3" | "4";

/**
 * Identificação do Emitente do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte.emit
 */
export type TCTeSimp_infCte_emit = {
  /**
   * Inscrição Estadual do Emitente
   * A IE do emitente somente ficará sem informação para o caso do Regime Especial da NFF (tpEmis=3)
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE?: string;
  /**
   * Inscrição Estadual do Substituto Tributário
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IEST?: string;
  /**
   * Razão social ou Nome do emitente
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Nome fantasia
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xFant?: string;
  /** Endereço do emitente */
  enderEmit: TEndeEmi;
  /**
   * Código do Regime Tributário
   * Informar: 1=Simples Nacional;
   * 2=Simples Nacional, excesso sublimite de receita bruta;
   * 3=Regime Normal.
   * 4=Simples Nacional - Microempreendedor Individual – MEI.
   * xsd:TCRT, tamanho 1..1
   */
  CRT: TCRT;
  /**
   * Inscrição do emitente da Suframa
   * Informar o número do Cadastro do emitente na Suframa. Campo obrigatório nas operações que se beneficiam de incentivos fiscais existentes nas áreas sob controle da SUFRAMA com alíquota zero da CBS referente aos arts. 451 e 466 da LC 214/25
   * tamanho 8..9
   */
  ISUFEmit?: string;
  /**
   * Tipo de Regime de Apuração do IBS e da CBS
   * 1 - Contribuinte do Simples Nacional (CRT=1 ou 2) com opção pelo regime regular do IBS e da CBS;
   * 2 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo CRT=”1 - Simples Nacional” sem regime regular do IBS e da CBS;
   * 3 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo CRT=”2-Simples Nacional, excesso sublimite de receita bruta” sem regime regular do IBS e da CBS;
   * 4 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo Simples Nacional (CRT=1 ou 2), com regime regular do IBS e da CBS.
   * xsd:TRegimeIBSCBS
   */
  tpRegimeIBSCBS?: TRegimeIBSCBS;
} & (
  ({
  /**
   * CNPJ do emitente
   * Informar zeros não significativos
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do emitente
   * Informar zeros não significativos.
   * Usar com série específica 920-969 para emitente pessoa física com inscrição estadual
   * xsd:TCpf, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Tipo Dados do Endereço
 * xsd: TEndereco
 */
export type TEndereco = {
  /**
   * Logradouro
   * xsd:TString, tamanho 2..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLgr: string;
  /**
   * Número
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nro: string;
  /**
   * Complemento
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCpl?: string;
  /**
   * Bairro
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xBairro: string;
  /**
   * Código do município (utilizar a tabela do IBGE)
   * Informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMun: string;
  /**
   * Nome do município
   * Informar EXTERIOR para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMun: string;
  /**
   * CEP
   * Informar os zeros não significativos
   * pattern `[0-9]{8}`
   */
  CEP?: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
  /**
   * Código do país
   * Utilizar a tabela do BACEN
   * pattern `[0-9]{1,4}`
   */
  cPais?: string;
  /**
   * Nome do país
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPais?: string;
};

/**
 * Identificação do tomador do serviço no CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte.toma
 */
export type TCTeSimp_infCte_toma = {
  /**
   * Tomador do Serviço
   * Preencher com:
   * 0-Remetente;
   * 1-Expedidor;
   * 2-Recebedor;
   * 3-Destinatário
   * 4-Terceiro
   */
  toma: "0" | "1" | "2" | "3" | "4";
  /**
   * Indicador do papel do tomador na prestação do serviço:
   * 1 – Contribuinte ICMS;
   * 2 – Contribuinte isento de inscrição;
   * 9 – Não Contribuinte
   * Aplica-se ao tomador que for indicado no toma
   */
  indIEToma: "1" | "2" | "9";
  /**
   * Inscrição Estadual
   * Informar a IE do tomador ou ISENTO se tomador é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o tomador não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão Social ou Nome
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Inscrição na SUFRAMA
   * (Obrigatório nas operações com as áreas com benefícios de incentivos fiscais sob controle da SUFRAMA)
   * pattern `[0-9]{8,9}`
   */
  ISUF?: string;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
  /** Dados do endereço */
  enderToma: TEndereco;
  /**
   * Endereço de email
   * xsd:TEmail, tamanho 1..60, pattern `[^\s@]+@[^\s@]+\.[^\s@]{2,}`
   */
  email?: string;
} & (
  ({
  /**
   * Número do CNPJ
   * Em caso de empresa não estabelecida no Brasil, será informado o CNPJ com zeros.
   * Informar os zeros não significativos.
   * xsd:TCnpjOpc, pattern `[0-9]{0}|[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * Número do CPF
   * Informar os zeros não significativos.
   * xsd:TCpf, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Informações de quantidades da Carga do CT-e
 * Para o Aéreo é obrigatório o preenchimento desse campo da seguinte forma.
 * 1 - Peso Bruto, sempre em quilogramas (obrigatório);
 * 2 - Peso Cubado; sempre em quilogramas;
 * 3 - Quantidade de volumes, sempre em unidades (obrigatório);
 * 4 - Cubagem, sempre em metros cúbicos (obrigatório apenas quando for impossível preencher as dimensões da(s) embalagem(ens) na tag xDime do leiaute do Aéreo).
 * xsd: tipo anônimo de TCTeSimp.infCte.infCarga.infQ
 */
export type TCTeSimp_infCte_infCarga_infQ = {
  /**
   * Código da Unidade de Medida
   * Preencher com:
   * 00-M3;
   * 01-KG;
   * 02-TON;
   * 03-UNIDADE;
   * 04-LITROS;
   * 05-MMBTU
   */
  cUnid: "00" | "01" | "02" | "03" | "04" | "05";
  /**
   * Tipo da Medida
   * Informar com:
   * 00-Cubagem da NF-e
   * 01-Cubagem Aferida pelo Transportador
   * 02-Peso Bruto da NF-e
   * 03-Peso Bruto Aferido pelo Transportador
   * 04-Peso Cubado
   * 05-Peso Base do Cálculo do Frete
   * 06-Peso para uso Operacional
   * 07-Caixas
   * 08-Paletes
   * 09-Sacas
   * 10-Containers
   * 11-Rolos
   * 12-Bombonas
   * 13-Latas
   * 14-Litragem
   * 15-Milhão de BTU (British Thermal Units)
   * 99-Outros
   * xsd:TString, tamanho 1..2, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  tpMed: "00" | "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "99";
  /**
   * Quantidade
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qCarga: string;
};

/**
 * Informações da Carga do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte.infCarga
 */
export type TCTeSimp_infCte_infCarga = {
  /**
   * Valor total da carga
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCarga: string;
  /**
   * Produto predominante
   * Informar a descrição do produto predominante
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  proPred: string;
  /**
   * Outras características da carga
   * "FRIA", "GRANEL", "REFRIGERADA", "Medidas: 12X12X12"
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xOutCat?: string;
  /**
   * Informações de quantidades da Carga do CT-e
   * Para o Aéreo é obrigatório o preenchimento desse campo da seguinte forma.
   * 1 - Peso Bruto, sempre em quilogramas (obrigatório);
   * 2 - Peso Cubado; sempre em quilogramas;
   * 3 - Quantidade de volumes, sempre em unidades (obrigatório);
   * 4 - Cubagem, sempre em metros cúbicos (obrigatório apenas quando for impossível preencher as dimensões da(s) embalagem(ens) na tag xDime do leiaute do Aéreo).
   * ocorre 1..n
   */
  infQ: TCTeSimp_infCte_infCarga_infQ[];
  /**
   * Valor da Carga para efeito de averbação
   * Normalmente igual ao valor declarado da mercadoria, diferente por exemplo, quando a mercadoria transportada é isenta de tributos nacionais para exportação, onde é preciso averbar um valor maior, pois no caso de indenização, o valor a ser pago será maior
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCargaAverb?: string;
};

/**
 * Componentes do Valor da Prestação
 * xsd: tipo anônimo de TCTeSimp.infCte.det.Comp
 */
export type TCTeSimp_infCte_det_Comp = {
  /**
   * Nome do componente
   * Exxemplos: FRETE PESO, FRETE VALOR, SEC/CAT, ADEME, AGENDAMENTO, etc
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Valor do componente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vComp: string;
};

/**
 * Tipo Diferimento
 * xsd: TDif
 */
export type TDif = {
  /**
   * Percentual do diferimento
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pDif: string;
  /**
   * Valor do diferimento
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDif: string;
};

/**
 * Tipo Devolução Tributo
 * xsd: TDevTrib
 */
export type TDevTrib = {
  /**
   * Percentual de devolução do tributo, conforme LC 214/25 art. 118.
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pDevTrib?: string;
  /**
   * Valor do tributo devolvido ("cashback" de desconto na própria Nota Fiscal / Fatura)
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDevTrib: string;
};

/**
 * Tipo Redução Base de Cálculo
 * xsd: TRed
 */
export type TRed = {
  /**
   * Percentual de redução de aliquota do cClassTrib
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedAliq: string;
  /**
   * Aliquota Efetiva que será aplicada a Base de Calculo (em percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqEfet: string;
};

/**
 * Grupo de informações do IBS na UF
 * xsd: tipo anônimo de TCIBS.gIBSUF
 */
export type TCIBS_gIBSUF = {
  /**
   * Aliquota do IBS de competência das UF (em percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIBSUF: string;
  /** Grupo de campos do Diferimento */
  gDif?: TDif;
  /** Grupo de Informações da devolução de tributos */
  gDevTrib?: TDevTrib;
  /** Grupo de campos da redução de aliquota */
  gRed?: TRed;
  /**
   * Valor do IBS de competência das UF
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSUF: string;
};

/**
 * Grupo de Informações do IBS no Município
 * xsd: tipo anônimo de TCIBS.gIBSMun
 */
export type TCIBS_gIBSMun = {
  /**
   * Aliquota do IBS Municipal (em percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIBSMun: string;
  /** Grupo de campos do Diferimento */
  gDif?: TDif;
  /** Grupo de Informações da devolução de tributos */
  gDevTrib?: TDevTrib;
  /** Grupo de campos da redução de aliquota */
  gRed?: TRed;
  /**
   * Valor do IBS Municipal
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMun: string;
};

/**
 * Tipo Operações em areas incentivadas com CBS Zero
 * xsd: TALCZFMCBS
 */
export type TALCZFMCBS = {
  /**
   * Percentual efetivo sem a redução
   * Alíquota efetiva de referência da CBS aplicável à operação fora de áreas ou regimes incentivados.
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqEfetRegCBS: string;
  /**
   * Valor efetivo sem a redução
   * Valor da CBS calculado para a operação fora de áreas ou regimes incentivado
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribRegCBS: string;
};

/**
 * Grupo de Tributação da CBS
 * xsd: tipo anônimo de TCIBS.gCBS
 */
export type TCIBS_gCBS = {
  /**
   * Aliquota da CBS (em percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCBS: string;
  /** Grupo de campos do Diferimento */
  gDif?: TDif;
  /** Grupo de Informações da devolução de tributos */
  gDevTrib?: TDevTrib;
  /** Grupo de campos da redução de aliquota */
  gRed?: TRed;
  /**
   * Grupo de operações em áreas incentivadas (ALC/ZFM) - CBS (alíquota zero)
   * Grupo de informações para identificação de operações em áreas incentivadas (ALC/ZFM) com alíquota zero da CBS, conforme arts. 451 e 466 da LC 214/2025, quando fornecedor e destinatário estiverem nessas áreas, distinguindo a existência de processo aprovado na Suframa.
   */
  gALCZFMCBS?: TALCZFMCBS;
  /**
   * Valor da CBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBS: string;
};

/**
 * Tipo Tributação Regular
 * xsd: TTribRegular
 */
export type TTribRegular = {
  /**
   * Código da Situação Tributária do IBS e CBS
   * Informar qual seria o CST caso não cumprida a condição resolutória/suspensiva
   * xsd:TCST, pattern `\d{3}`
   */
  CSTReg: string;
  /**
   * Informar qual seria o cClassTrib caso não cumprida a condição resolutória/suspensiva
   * xsd:TcClassTrib, pattern `\d{6}`
   */
  cClassTribReg: string;
  /**
   * Alíquota do IBS da UF
   * Informar como seria a Alíquota caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqEfetRegIBSUF: string;
  /**
   * Valor do IBS da UF
   * Informar como seria o valor do Tributo caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribRegIBSUF: string;
  /**
   * Alíquota do IBS do Município
   * Informar como seria a Alíquota caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqEfetRegIBSMun: string;
  /**
   * Valor do IBS do Município
   * Informar como seria o valor do Tributo caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribRegIBSMun: string;
  /**
   * Alíquota da CBS
   * Informar como seria a Alíquota caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqEfetRegCBS: string;
  /**
   * Valor da CBS
   * Informar como seria o valor do Tributo caso não cumprida a condição resolutória/suspensiva
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribRegCBS: string;
};

/**
 * Tipo Tributação Compra Governamental
 * xsd: TTribCompraGov
 */
export type TTribCompraGov = {
  /** xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?` */
  pAliqIBSUF: string;
  /**
   * Valor que seria devido a UF, sem aplicação do Art. 473. da LC 214/2025
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribIBSUF: string;
  /** xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?` */
  pAliqIBSMun: string;
  /**
   * Valor que seria devido ao município, sem aplicação do Art. 473. da LC 214/2025
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribIBSMun: string;
  /** xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?` */
  pAliqCBS: string;
  /**
   * Valor que seria devido a CBS, sem aplicação do Art. 473. da LC 214/2025
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTribCBS: string;
};

/**
 * Tipo CBS IBS Completo
 * xsd: TCIBS
 */
export type TCIBS = {
  /**
   * Valor do BC
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /** Grupo de informações do IBS na UF */
  gIBSUF: TCIBS_gIBSUF;
  /** Grupo de Informações do IBS no Município */
  gIBSMun: TCIBS_gIBSMun;
  /**
   * Valor do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
  /** Grupo de Tributação da CBS */
  gCBS: TCIBS_gCBS;
  /** Grupo de informações da Tributação Regular. Informar como seria a tributação caso não cumprida a condição resolutória/suspensiva. Exemplo 1: Art. 442, §4. Operações com ZFM e ALC. Exemplo 2: Operações com suspensão do tributo. */
  gTribRegular?: TTribRegular;
  /** Grupo de informações da composição do valor do IBS e da CBS em compras governamental */
  gTribCompraGov?: TTribCompraGov;
};

/**
 * Tributação SN do IBS
 * xsd: tipo anônimo de TTribSN.gIBSSN
 */
export type TTribSN_gIBSSN = {
  /**
   * Aliquota do IBS SN
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIBSSN: string;
  /**
   * Valor do IBS SN
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSSN: string;
};

/**
 * Tributação SN do CBS
 * xsd: tipo anônimo de TTribSN.gCBSSN
 */
export type TTribSN_gCBSSN = {
  /**
   * Aliquota do CBS SN
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCBSSN: string;
  /**
   * Valor do CBS SN
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSSN: string;
};

/**
 * Tipo CBS IBS Completo
 * xsd: TTribSN
 */
export type TTribSN = {
  /** Tributação SN do IBS */
  gIBSSN?: TTribSN_gIBSSN;
  /** Tributação SN do CBS */
  gCBSSN?: TTribSN_gCBSSN;
};

/**
 * Tipo Estorno de Crédito
 * xsd: TEstornoCred
 */
export type TEstornoCred = {
  /**
   * Valor do IBS a ser estornado
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSEstCred: string;
  /**
   * Valor da CBS a ser estornada
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSEstCred: string;
};

/**
 * Tipo Indicador de Doação
 * xsd:TIndDoacao
 */
export type TIndDoacao = "1";

/**
 * Grupo de informações da Tributação do CTe
 * xsd: TTribCTe
 */
export type TTribCTe = {
  /**
   * Código Situação Tributária do IBS/CBS
   * xsd:TCST, pattern `\d{3}`
   */
  CST: string;
  /** xsd:TcClassTrib, pattern `\d{6}` */
  cClassTrib: string;
  /** xsd:TIndDoacao */
  indDoacao?: TIndDoacao;
  gIBSCBS?: TCIBS;
  gTribSN?: TTribSN;
  /** Informado conforme indicador no cClassTrib */
  gEstornoCred?: TEstornoCred;
};

/**
 * Lacres das Unidades de Carga
 * xsd: tipo anônimo de TUnidCarga.lacUnidCarga
 */
export type TUnidCarga_lacUnidCarga = {
  /**
   * Número do lacre
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nLacre: string;
};

/**
 * Tipo da Unidade de Carga
 * xsd:TtipoUnidCarga
 */
export type TtipoUnidCarga = "1" | "2" | "3" | "4";

/**
 * Tipo Dados Unidade de Carga
 * xsd: TUnidCarga
 */
export type TUnidCarga = {
  /**
   * Tipo da Unidade de Carga
   * 1 - Container
   * 2 - ULD
   * 3 - Pallet
   * 4 - Outros
   * xsd:TtipoUnidCarga
   */
  tpUnidCarga: TtipoUnidCarga;
  /**
   * Identificação da Unidade de Carga
   * Informar a identificação da unidade de carga, por exemplo: número do container.
   * xsd:TContainer, tamanho 1..20, pattern `[A-Z0-9]+`
   */
  idUnidCarga: string;
  /**
   * Lacres das Unidades de Carga
   * ocorre 0..n
   */
  lacUnidCarga?: TUnidCarga_lacUnidCarga[];
  /**
   * Quantidade rateada (Peso,Volume)
   * xsd:TDec_0302_0303, pattern `[0-9]{1,3}(\.[0-9]{2,3})?`
   */
  qtdRat?: string;
};

/**
 * Lacres das Unidades de Transporte
 * xsd: tipo anônimo de TUnidadeTransp.lacUnidTransp
 */
export type TUnidadeTransp_lacUnidTransp = {
  /**
   * Número do lacre
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nLacre: string;
};

/**
 * Tipo da Unidade de Transporte
 * xsd:TtipoUnidTransp
 */
export type TtipoUnidTransp = "1" | "2" | "3" | "4" | "5" | "6" | "7";

/**
 * Tipo Dados Unidade de Transporte
 * xsd: TUnidadeTransp
 */
export type TUnidadeTransp = {
  /**
   * Tipo da Unidade de Transporte
   * 1 - Rodoviário Tração
   * 2 - Rodoviário Reboque
   * 3 - Navio
   * 4 - Balsa
   * 5 - Aeronave
   * 6 - Vagão
   * 7 - Outros
   * xsd:TtipoUnidTransp
   */
  tpUnidTransp: TtipoUnidTransp;
  /**
   * Identificação da Unidade de Transporte
   * Informar a identificação conforme o tipo de unidade de transporte.
   * Por exemplo: para rodoviário tração ou reboque deverá preencher com a placa do veículo.
   * xsd:TContainer, tamanho 1..20, pattern `[A-Z0-9]+`
   */
  idUnidTransp: string;
  /**
   * Lacres das Unidades de Transporte
   * ocorre 0..n
   */
  lacUnidTransp?: TUnidadeTransp_lacUnidTransp[];
  /**
   * Informações das Unidades de Carga (Containeres/ULD/Outros)
   * Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu.
   * ocorre 0..n
   */
  infUnidCarga?: TUnidCarga[];
  /**
   * Quantidade rateada (Peso,Volume)
   * xsd:TDec_0302_0303, pattern `[0-9]{1,3}(\.[0-9]{2,3})?`
   */
  qtdRat?: string;
};

/**
 * Informações das NF-e
 * xsd: tipo anônimo de TCTeSimp.infCte.det.infNFe
 */
export type TCTeSimp_infCte_det_infNFe = {
  /**
   * Chave de acesso da NF-e
   * xsd:TChDFe, tamanho 0..44
   */
  chNFe: string;
  /**
   * PIN SUFRAMA
   * PIN atribuído pela SUFRAMA para a operação.
   * tamanho 2..9, pattern `[1-9]{1}[0-9]{1,8}`
   */
  PIN?: string;
  /**
   * Data prevista de entrega
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dPrev?: string;
} & (
  ({
  /**
   * Informações das Unidades de Carga (Containeres/ULD/Outros)
   * Dispositivo de carga utilizada (Unit Load Device - ULD) significa todo tipo de contêiner de carga, vagão, contêiner de avião, palete de aeronave com rede ou palete de aeronave com rede sobre um iglu.
   * ocorre 0..n
   */
  infUnidCarga?: TUnidCarga[];
  infUnidTransp?: never;
})
  | ({
  /**
   * Informações das Unidades de Transporte (Carreta/Reboque/Vagão)
   * Deve ser preenchido com as informações das unidades de transporte utilizadas.
   * ocorre 0..n
   */
  infUnidTransp?: TUnidadeTransp[];
  infUnidCarga?: never;
})
);

/** xsd: tipo anônimo de TCTeSimp.infCte.det.infDocAnt.infNFeTranspParcial */
export type TCTeSimp_infCte_det_infDocAnt_infNFeTranspParcial = {
  /**
   * Chave de acesso da NF-e
   * Informando o tpPrest com “2 – Parcial” deve-se informar as chaves de acesso das NF-e que acobertam a carga transportada.
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chNFe: string;
};

/**
 * Documentos anteriores
 * xsd: tipo anônimo de TCTeSimp.infCte.det.infDocAnt
 */
export type TCTeSimp_infCte_det_infDocAnt = {
  /**
   * Chave de acesso do CT-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
  /**
   * indica se a prestação é total ou parcial em relação as notas do documento anterior
   * Preencher com:
   * 1 - Total
   * 2 - Parcial
   */
  tpPrest: "1" | "2";
  /** ocorre 0..n */
  infNFeTranspParcial?: TCTeSimp_infCte_det_infDocAnt_infNFeTranspParcial[];
};

/**
 * Detalhamento das entregas / prestações do CTe Simplificado
 * xsd: tipo anônimo de TCTeSimp.infCte.det
 */
export type TCTeSimp_infCte_det = {
  /**
   * Número identificador do item agrupador da prestação
   * @attribute pattern `[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}`
   */
  nItem: string;
  /**
   * Código do Município de início da prestação
   * Utilizar a tabela do IBGE. Informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunIni: string;
  /**
   * Nome do Município do início da prestação
   * Informar 'EXTERIOR' para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMunIni: string;
  /**
   * Código do Município de término da prestação
   * Utilizar a tabela do IBGE. Informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFim: string;
  /**
   * Nome do Município do término da prestação
   * Informar 'EXTERIOR' para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMunFim: string;
  /**
   * Valorl da Prestação do Serviço
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPrest: string;
  /**
   * Valor Líquido da Prestação SEM tributos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPrestLiq?: string;
  /**
   * Valor a Receber
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRec: string;
  /**
   * Componentes do Valor da Prestação
   * ocorre 0..n
   */
  Comp?: TCTeSimp_infCte_det_Comp[];
  /** Grupo de informações do IBS e CBS */
  IBSCBS?: TTribCTe;
} & (
  ({
  /**
   * Informações das NF-e
   * ocorre 1..n
   */
  infNFe: TCTeSimp_infCte_det_infNFe[];
  infDocAnt?: never;
})
  | ({
  /**
   * Documentos anteriores
   * ocorre 1..n
   */
  infDocAnt: TCTeSimp_infCte_det_infDocAnt[];
  infNFe?: never;
})
);

/** xsd: tipo anônimo de rodo.occ.emiOcc */
export type rodo_occ_emiOcc = {
  /**
   * Número do CNPJ
   * Informar os zeros não significativos.
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Código interno de uso da transportadora
   * Uso intermo das transportadoras.
   * xsd:TString, tamanho 1..10, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cInt?: string;
  /**
   * Inscrição Estadual
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
};

/**
 * Ordens de Coleta associados
 * xsd: tipo anônimo de rodo.occ
 */
export type rodo_occ = {
  /**
   * Série da OCC
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  serie?: string;
  /**
   * Número da Ordem de coleta
   * pattern `[1-9]{1}[0-9]{0,5}`
   */
  nOcc: string;
  /**
   * Data de emissão da ordem de coleta
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dEmi: string;
  emiOcc: rodo_occ_emiOcc;
};

/**
 * Informações do modal Rodoviário
 * xsd: tipo anônimo de rodo
 */
export type rodo = {
  /**
   * Registro Nacional de Transportadores Rodoviários de Carga
   * Registro obrigatório do emitente do CT-e junto à ANTT para exercer a atividade de transportador rodoviário de cargas por conta de terceiros e mediante remuneração.
   * xsd:TRNTRC, pattern `[0-9]{8}|ISENTO`
   */
  RNTRC: string;
  /**
   * Ordens de Coleta associados
   * ocorre 0..10
   */
  occ?: rodo_occ[];
};

/**
 * Natureza da carga
 * xsd: tipo anônimo de aereo.natCarga
 */
export type aereo_natCarga = {
  /**
   * Dimensão
   * Formato:1234X1234X1234 (cm). Esse campo deve sempre que possível ser preenchido. Entretanto, quando for impossível o preenchimento das dimensões, fica obrigatório o preenchimento da cubagem em metro cúbico do leiaute do CT-e da estrutura genérica (infQ).
   * xsd:TString, tamanho 5..14, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xDime?: string;
  /**
   * Informações de manuseio
   * 01 - certificado do expedidor para embarque de animal vivo;
   * 02 - artigo perigoso conforme Declaração do Expedidor anexa;
   * 03 - somente em aeronave cargueira;
   * 04 - artigo perigoso - declaração do expedidor não requerida;
   * 05 - artigo perigoso em quantidade isenta;
   * 06 - gelo seco para refrigeração (especificar no campo observações a quantidade);
   * 07 - não restrito (especificar a Disposição Especial no campo observações);
   * 08 - artigo perigoso em carga consolidada (especificar a quantidade no campo observações)
   * ;
   * 09 - autorização da autoridade governamental anexa (especificar no campo observações);
   * 10 – baterias de íons de lítio em conformidade com a Seção II da PI965 – CAO
   * ;
   * 11 - baterias de íons de lítio em conformidade com a Seção II da PI966
   * ;
   * 12 - baterias de íons de lítio em conformidade com a Seção II da PI967
   * ;
   * 13 – baterias de metal lítio em conformidade com a Seção II da PI968 — CAO;
   * 14 - baterias de metal lítio em conformidade com a Seção II da PI969;
   * 15 - baterias de metal lítio em conformidade com a Seção II da PI970
   * ;
   * 99 - outro (especificar no campo observações)
   * .
   * ocorre 0..n
   */
  cInfManu?: ("01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "99")[];
};

/**
 * Informações de tarifa
 * xsd: tipo anônimo de aereo.tarifa
 */
export type aereo_tarifa = {
  /**
   * Classe
   * Preencher com:
   * M - Tarifa Mínima;
   * G - Tarifa Geral;
   * E - Tarifa Específica
   * tamanho 1
   */
  CL: string;
  /**
   * Código da Tarifa
   * Deverão ser incluídos os códigos de três dígitos, correspondentes à tarifa.
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cTar?: string;
  /**
   * Valor da Tarifa
   * Valor da tarifa por kg quando for o caso.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTar: string;
};

/**
 * Grupo de informações das quantidades totais de artigos perigosos
 * Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal
 * xsd: tipo anônimo de aereo.peri.infTotAP
 */
export type aereo_peri_infTotAP = {
  /**
   * Quantidade total de artigos perigosos
   * 15 posições, sendo 11 inteiras e 4 decimais.
   * Deve indicar a quantidade total do artigo perigoso, tendo como base a unidade referenciada na Tabela 3-1 do Doc 9284, por exemplo: litros; quilogramas; quilograma bruto etc. O preenchimento não deve, entretanto, incluir a unidade de medida. No caso de transporte de material radioativo, deve-se indicar o somatório dos Índices de Transporte (TI). Não indicar a quantidade do artigo perigoso por embalagem.
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qTotProd: string;
  /**
   * Unidade de medida
   * 1 – KG;
   * 2 – KG G (quilograma bruto);
   * 3 – LITROS;
   * 4 – TI (índice de transporte para radioativos); 5- Unidades (apenas para artigos perigosos medidos em unidades que não se enquadram nos itens acima. Exemplo: baterias, celulares, equipamentos, veículos, dentre outros)
   * xsd:TString, tamanho 1..1, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  uniAP: "1" | "2" | "3" | "4" | "5";
};

/**
 * Preenchido quando for  transporte de produtos classificados pela ONU como perigosos.
 * O preenchimento desses campos não desobriga a empresa aérea de emitir os demais documentos que constam na legislação vigente.
 * xsd: tipo anônimo de aereo.peri
 */
export type aereo_peri = {
  /**
   * Número ONU/UN
   * Ver a legislação de transporte de produtos perigosos aplicadas ao modal
   * pattern `[0-9]{4}|ND`
   */
  nONU: string;
  /**
   * Quantidade total de volumes contendo artigos perigosos
   * Preencher com o número de volumes (unidades) de artigos perigosos, ou seja, cada embalagem devidamente marcada e etiquetada (por ex.: número de caixas, de tambores, de bombonas, dentre outros). Não deve ser preenchido com o número de ULD, pallets ou containers.
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  qTotEmb: string;
  /**
   * Grupo de informações das quantidades totais de artigos perigosos
   * Preencher conforme a legislação de transporte de produtos perigosos aplicada ao modal
   */
  infTotAP: aereo_peri_infTotAP;
};

/**
 * Informações do modal Aéreo
 * xsd: tipo anônimo de aereo
 */
export type aereo = {
  /**
   * Número da Minuta
   * Documento que precede o CT-e, assinado pelo expedidor, espécie de pedido de serviço
   * pattern `[0-9]{9}`
   */
  nMinu?: string;
  /**
   * Número Operacional do Conhecimento Aéreo
   * Representa o número de controle comumente utilizado pelo conhecimento aéreo composto por uma sequência numérica de onze dígitos. Os três primeiros dígitos representam um código que os operadores de transporte aéreo associados à IATA possuem. Em seguida um número de série de sete dígitos determinados pelo operador de transporte aéreo. Para finalizar, um dígito verificador, que é um sistema de módulo sete imponderado o qual divide o número de série do conhecimento aéreo por sete e usa o resto como dígito de verificação.
   * pattern `[0-9]{11}`
   */
  nOCA?: string;
  /**
   * Data prevista da entrega
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dPrevAereo: string;
  /** Natureza da carga */
  natCarga: aereo_natCarga;
  /** Informações de tarifa */
  tarifa: aereo_tarifa;
  /**
   * Preenchido quando for  transporte de produtos classificados pela ONU como perigosos.
   * O preenchimento desses campos não desobriga a empresa aérea de emitir os demais documentos que constam na legislação vigente.
   * ocorre 0..n
   */
  peri?: aereo_peri[];
};

/**
 * Grupo de informações das balsas
 * xsd: tipo anônimo de aquav.balsa
 */
export type aquav_balsa = {
  /**
   * Identificador da Balsa
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xBalsa: string;
};

/**
 * Grupo de informações dos lacres dos cointainers da qtde da carga
 * xsd: tipo anônimo de aquav.detCont.lacre
 */
export type aquav_detCont_lacre = {
  /**
   * Lacre
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nLacre: string;
};

/**
 * Informações das NF
 * xsd: tipo anônimo de aquav.detCont.infDoc.infNF
 */
export type aquav_detCont_infDoc_infNF = {
  /**
   * Série
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  serie: string;
  /**
   * Número
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc: string;
  /**
   * Unidade de medida rateada (Peso,Volume)
   * xsd:TDec_0302_0303, pattern `[0-9]{1,3}(\.[0-9]{2,3})?`
   */
  unidRat?: string;
};

/**
 * Informações das NFe
 * xsd: tipo anônimo de aquav.detCont.infDoc.infNFe
 */
export type aquav_detCont_infDoc_infNFe = {
  /**
   * Chave de acesso da NF-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chave: string;
  /**
   * Unidade de medida rateada (Peso,Volume)
   * xsd:TDec_0302_0303, pattern `[0-9]{1,3}(\.[0-9]{2,3})?`
   */
  unidRat?: string;
};

/**
 * Informações dos documentos dos conteiners
 * xsd: tipo anônimo de aquav.detCont.infDoc
 */
export type aquav_detCont_infDoc = {

} & (
  ({
  /**
   * Informações das NF
   * ocorre 1..n
   */
  infNF: aquav_detCont_infDoc_infNF[];
  infNFe?: never;
})
  | ({
  /**
   * Informações das NFe
   * ocorre 1..n
   */
  infNFe: aquav_detCont_infDoc_infNFe[];
  infNF?: never;
})
);

/**
 * Grupo de informações de detalhamento dos conteiners
 * (Somente para Redespacho Intermediário e Serviço Vinculado a Multimodal)
 * xsd: tipo anônimo de aquav.detCont
 */
export type aquav_detCont = {
  /**
   * Identificação do Container
   * xsd:TContainer, tamanho 1..20, pattern `[A-Z0-9]+`
   */
  nCont: string;
  /**
   * Grupo de informações dos lacres dos cointainers da qtde da carga
   * ocorre 0..3
   */
  lacre?: aquav_detCont_lacre[];
  /** Informações dos documentos dos conteiners */
  infDoc?: aquav_detCont_infDoc;
};

/**
 * Informações do modal Aquaviário
 * xsd: tipo anônimo de aquav
 */
export type aquav = {
  /**
   * Valor da Prestação Base de Cálculo do AFRMM
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPrest: string;
  /**
   * AFRMM (Adicional de Frete para Renovação da Marinha Mercante)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vAFRMM: string;
  /**
   * Identificação do Navio
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNavio: string;
  /**
   * Grupo de informações das balsas
   * ocorre 0..3
   */
  balsa?: aquav_balsa[];
  /**
   * Número da Viagem
   * pattern `[1-9]{1}[0-9]{0,9}`
   */
  nViag?: string;
  /**
   * Direção
   * Preencher com: N-Norte, L-Leste, S-Sul, O-Oeste
   */
  direc: "N" | "S" | "L" | "O";
  /**
   * Irin do navio sempre deverá ser informado
   * tamanho 1..10
   */
  irin: string;
  /**
   * Grupo de informações de detalhamento dos conteiners
   * (Somente para Redespacho Intermediário e Serviço Vinculado a Multimodal)
   * ocorre 0..n
   */
  detCont?: aquav_detCont[];
  /**
   * Tipo de Navegação
   * Preencher com:
   * 0 - Interior;
   * 1 - Cabotagem
   */
  tpNav?: "0" | "1";
};

/**
 * Informações do modal
 * xsd: tipo anônimo de TCTeSimp.infCte.infModal
 */
export type TCTeSimp_infCte_infModal = {
  /**
   * Versão do leiaute específico para o Modal
   * @attribute pattern `4\.(0[0-9]|[1-9][0-9])`
   */
  versaoModal: string;
} & (
  ({
  /** Informações do modal Rodoviário */
  rodo: rodo;
  aereo?: never; aquav?: never;
})
  | ({
  /** Informações do modal Aéreo */
  aereo: aereo;
  rodo?: never; aquav?: never;
})
  | ({
  /** Informações do modal Aquaviário */
  aquav: aquav;
  rodo?: never; aereo?: never;
})
);

/**
 * Dados da fatura
 * xsd: tipo anônimo de TCTeSimp.infCte.cobr.fat
 */
export type TCTeSimp_infCte_cobr_fat = {
  /**
   * Número da fatura
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nFat?: string;
  /**
   * Valor original da fatura
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOrig?: string;
  /**
   * Valor do desconto da fatura
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDesc?: string;
  /**
   * Valor líquido da fatura
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vLiq?: string;
};

/**
 * Dados das duplicatas
 * xsd: tipo anônimo de TCTeSimp.infCte.cobr.dup
 */
export type TCTeSimp_infCte_cobr_dup = {
  /**
   * Número da duplicata
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDup?: string;
  /**
   * Data de vencimento da duplicata (AAAA-MM-DD)
   * xsd:TData
   */
  dVenc?: string;
  /**
   * Valor da duplicata
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDup?: string;
};

/**
 * Dados da cobrança do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte.cobr
 */
export type TCTeSimp_infCte_cobr = {
  /** Dados da fatura */
  fat?: TCTeSimp_infCte_cobr_fat;
  /**
   * Dados das duplicatas
   * ocorre 0..n
   */
  dup?: TCTeSimp_infCte_cobr_dup[];
};

/**
 * Informações do CT-e de substituição
 * xsd: tipo anônimo de TCTeSimp.infCte.infCteSub
 */
export type TCTeSimp_infCte_infCteSub = {
  /**
   * Chave de acesso do CT-e a ser substituído (original)
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCte: string;
  /** Indicador de CT-e Alteração de Tomador */
  indAlteraToma?: "1";
};

/**
 * Prestação sujeito à tributação normal do ICMS
 * xsd: tipo anônimo de TImp.ICMS00
 */
export type TImp_ICMS00 = {
  /**
   * classificação Tributária do Serviço
   * 00 - tributação normal ICMS
   */
  CST: "00";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
};

/**
 * Prestação sujeito à tributação com redução de BC do ICMS
 * xsd: tipo anônimo de TImp.ICMS20
 */
export type TImp_ICMS20 = {
  /**
   * Classificação Tributária do serviço
   * 20 - tributação com BC reduzida do ICMS
   */
  CST: "20";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pRedBC: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Código de Benefício Fiscal na UF
   * Código de Benefício Fiscal utilizado pela UF
   * xsd:TString, tamanho 0..10
   */
  cBenef?: string;
};

/**
 * ICMS  Isento, não Tributado ou diferido
 * xsd: tipo anônimo de TImp.ICMS45
 */
export type TImp_ICMS45 = {
  /**
   * Classificação Tributária do Serviço
   * Preencher com:
   * 40 - ICMS isenção;
   * 41 - ICMS não tributada;
   * 51 - ICMS diferido
   */
  CST: "40" | "41" | "51";
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Código de Benefício Fiscal na UF
   * Código de Benefício Fiscal utilizado pela UF
   * xsd:TString, tamanho 0..10
   */
  cBenef?: string;
};

/**
 * Tributação pelo ICMS60 - ICMS cobrado por substituição tributária.Responsabilidade do recolhimento do ICMS atribuído ao tomador ou 3º por ST
 * xsd: tipo anônimo de TImp.ICMS60
 */
export type TImp_ICMS60 = {
  /**
   * Classificação Tributária do Serviço
   * 60 - ICMS cobrado por substituição tributária
   */
  CST: "60";
  /**
   * Valor da BC do ICMS ST retido
   * Valor do frete sobre o qual será calculado o ICMS a ser substituído na Prestação.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCSTRet: string;
  /**
   * Valor do ICMS ST retido
   * Resultado da multiplicação do “vBCSTRet” x “pICMSSTRet” – que será valor do ICMS a ser retido pelo Substituto. Podendo o valor do ICMS a ser retido efetivamente, sofrer ajustes conforme a opção tributaria do transportador substituído.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTRet: string;
  /**
   * Alíquota do ICMS
   * Percentual de Alíquota incidente na prestação de serviço de transporte.
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMSSTRet: string;
  /**
   * Valor do Crédito outorgado/Presumido
   * Preencher somente quando o transportador substituído, for optante pelo crédito outorgado previsto no Convênio 106/96 e corresponde ao percentual de 20% do valor do ICMS ST retido.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCred?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Código de Benefício Fiscal na UF
   * Código de Benefício Fiscal utilizado pela UF
   * xsd:TString, tamanho 0..10
   */
  cBenef?: string;
};

/**
 * ICMS Outros
 * xsd: tipo anônimo de TImp.ICMS90
 */
export type TImp_ICMS90 = {
  /**
   * Classificação Tributária do Serviço
   * 90 - ICMS outros
   */
  CST: "90";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pRedBC?: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor do Crédito Outorgado/Presumido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCred?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Código de Benefício Fiscal na UF
   * Código de Benefício Fiscal utilizado pela UF
   * xsd:TString, tamanho 0..10
   */
  cBenef?: string;
};

/**
 * ICMS devido à UF de origem da prestação, quando  diferente da UF do emitente
 * xsd: tipo anônimo de TImp.ICMSOutraUF
 */
export type TImp_ICMSOutraUF = {
  /**
   * Classificação Tributária do Serviço
   * 90 - ICMS Outra UF
   */
  CST: "90";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pRedBCOutraUF?: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCOutraUF: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMSOutraUF: string;
  /**
   * Valor do ICMS devido outra UF
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSOutraUF: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Código de Benefício Fiscal na UF
   * Código de Benefício Fiscal utilizado pela UF
   * xsd:TString, tamanho 0..10
   */
  cBenef?: string;
};

/**
 * Simples Nacional
 * xsd: tipo anônimo de TImp.ICMSSN
 */
export type TImp_ICMSSN = {
  /**
   * Classificação Tributária do Serviço
   * 90 - ICMS Simples Nacional
   */
  CST: "90";
  /** Indica se o contribuinte é Simples Nacional			1=Sim */
  indSN: "1";
};

/**
 * Grupo utilizado exclusivamente na determinação da BC de IBS e CBS em cenários específicos de pagamento antecipado
 * informar nas hipóteses:
 * - tpPagAnt = 1 - Pagamento Antecipado
 * - tpOperGov = 4-Recebimento do pagamento com fornecimento posterior.
 * xsd: tipo anônimo de TImp.gICMSPrevistoPagtoAntecip
 */
export type TImp_gICMSPrevistoPagtoAntecip = {
  /**
   * Valor do ICMS a incidir no momento do fornecimento futuro.
   * Observação: Em cenários onde não há valor de ICMS devido, informar 0.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSPrevisto: string;
};

/**
 * Tipo Dados do Imposto CT-e
 * xsd: TImp
 */
export type TImp = {

} & (
  ({
  /** Prestação sujeito à tributação normal do ICMS */
  ICMS00: TImp_ICMS00;
  ICMS20?: never; ICMS45?: never; ICMS60?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Prestação sujeito à tributação com redução de BC do ICMS */
  ICMS20: TImp_ICMS20;
  ICMS00?: never; ICMS45?: never; ICMS60?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS  Isento, não Tributado ou diferido */
  ICMS45: TImp_ICMS45;
  ICMS00?: never; ICMS20?: never; ICMS60?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação pelo ICMS60 - ICMS cobrado por substituição tributária.Responsabilidade do recolhimento do ICMS atribuído ao tomador ou 3º por ST */
  ICMS60: TImp_ICMS60;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS Outros */
  ICMS90: TImp_ICMS90;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS60?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS devido à UF de origem da prestação, quando  diferente da UF do emitente */
  ICMSOutraUF: TImp_ICMSOutraUF;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS60?: never; ICMS90?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Simples Nacional */
  ICMSSN: TImp_ICMSSN;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS60?: never; ICMS90?: never; ICMSOutraUF?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Grupo utilizado exclusivamente na determinação da BC de IBS e CBS em cenários específicos de pagamento antecipado
   * informar nas hipóteses:
   * - tpPagAnt = 1 - Pagamento Antecipado
   * - tpOperGov = 4-Recebimento do pagamento com fornecimento posterior.
   */
  gICMSPrevistoPagtoAntecip: TImp_gICMSPrevistoPagtoAntecip;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS60?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never;
})
);

/**
 * Informações do ICMS de partilha com a UF de término do serviço de transporte na operação interestadual
 * Grupo a ser informado nas prestações interestaduais para consumidor final, não contribuinte do ICMS
 * xsd: tipo anônimo de TCTeSimp.infCte.imp.ICMSUFFim
 */
export type TCTeSimp_infCte_imp_ICMSUFFim = {
  /**
   * Valor da BC do ICMS na UF de término da prestação do serviço de transporte
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCUFFim: string;
  /**
   * Percentual do ICMS relativo ao Fundo de Combate à pobreza (FCP) na UF de término da prestação do serviço de transporte
   * Alíquota adotada nas operações internas na UF do destinatário
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pFCPUFFim: string;
  /**
   * Alíquota interna da UF de término da prestação do serviço de transporte
   * Alíquota adotada nas operações internas na UF do destinatário
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMSUFFim: string;
  /**
   * Alíquota interestadual das UF envolvidas
   * Alíquota interestadual das UF envolvidas
   * xsd:TDec_0302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2})?`
   */
  pICMSInter: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate á Pobreza (FCP) da UF de término da prestação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPUFFim: string;
  /**
   * Valor do ICMS de partilha para a UF de término da prestação do serviço de transporte
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFFim: string;
  /**
   * Valor do ICMS de partilha para a UF de início da prestação do serviço de transporte
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFIni: string;
};

/**
 * Informações relativas aos Impostos
 * xsd: tipo anônimo de TCTeSimp.infCte.imp
 */
export type TCTeSimp_infCte_imp = {
  /** Informações relativas ao ICMS */
  ICMS: TImp;
  /**
   * Valor Total dos Tributos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotTrib?: string;
  /**
   * Informações adicionais de interesse do Fisco
   * Norma referenciada, informações complementares, etc
   * xsd:TString, tamanho 1..2000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  infAdFisco?: string;
  /**
   * Informações do ICMS de partilha com a UF de término do serviço de transporte na operação interestadual
   * Grupo a ser informado nas prestações interestaduais para consumidor final, não contribuinte do ICMS
   */
  ICMSUFFim?: TCTeSimp_infCte_imp_ICMSUFFim;
};

/**
 * Tipo dados do pagamento para o sistema de arrecadação
 * Estrutura a ser utilizada no grupo ide
 * xsd: TPagamentoRTC
 */
export type TPagamentoRTC = {
  /**
   * Número sequencial do pagamento
   * @attribute pattern `[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}`
   */
  nPag: string;
  /**
   * ID específico da transação financeira conforme o meio de pagamento
   * @attribute xsd:TStringRTC, tamanho 2..35, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  idTransacao: string;
  /**
   * Código do meio de pagamento (ver IT DFe 2026.001)
   * pattern `[0-9]{2}`
   */
  tpMeioPgto: string;
  /**
   * CNPJ do recebedor do pagamento
   * Informar zeros não significativos
   * xsd:TCnpjRTC, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJReceb: string;
  /**
   * CNPJ base da instituição financeira ou de pagamento
   * Informar zeros não significativos
   * xsd:TCnpjBaseRTC, pattern `[A-Z0-9]{8}`
   */
  CNPJBasePSP: string;
};

/**
 * Grupo de informações da vínculação com a transação de pagamento
 * xsd: tipo anônimo de TCTeSimp.infCte.pgtoVinc
 */
export type TCTeSimp_infCte_pgtoVinc = {
  /**
   * Dados de cada pagamento previsto
   * ocorre 1..99
   */
  pgto: TPagamentoRTC[];
};

/**
 * Totalização do IBS de competência da UF
 * xsd: tipo anônimo de TIBSCBSTot.gIBS.gIBSUF
 */
export type TIBSCBSTot_gIBS_gIBSUF = {
  /**
   * Total do Diferimento
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDif: string;
  /**
   * Total de devoluções de tributos
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDevTrib: string;
  /**
   * Valor total do IBS Estadual
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSUF: string;
};

/**
 * Totalização do IBS de competência Municipal
 * xsd: tipo anônimo de TIBSCBSTot.gIBS.gIBSMun
 */
export type TIBSCBSTot_gIBS_gIBSMun = {
  /**
   * Total do Diferimento
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDif: string;
  /**
   * Total de devoluções de tributos
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDevTrib: string;
  /**
   * Valor total do IBS Municipal
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMun: string;
};

/**
 * Totalização do IBS
 * xsd: tipo anônimo de TIBSCBSTot.gIBS
 */
export type TIBSCBSTot_gIBS = {
  /** Totalização do IBS de competência da UF */
  gIBSUF: TIBSCBSTot_gIBS_gIBSUF;
  /** Totalização do IBS de competência Municipal */
  gIBSMun: TIBSCBSTot_gIBS_gIBSMun;
  /**
   * Valor total do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
};

/**
 * Totalização da CBS
 * xsd: tipo anônimo de TIBSCBSTot.gCBS
 */
export type TIBSCBSTot_gCBS = {
  /**
   * Total do Diferimento
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDif: string;
  /**
   * Total de devoluções de tributos
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDevTrib: string;
  /**
   * Valor total da CBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBS: string;
};

/**
 * Totalização da CBS
 * xsd: tipo anônimo de TIBSCBSTot.gTribSN
 */
export type TIBSCBSTot_gTribSN = {
  /**
   * Valor total de IBS SN
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSSN: string;
  /**
   * Valor total da CBS SN
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSSN: string;
};

/**
 * Totalização do estorno de crédito
 * xsd: tipo anônimo de TIBSCBSTot.gEstornoCred
 */
export type TIBSCBSTot_gEstornoCred = {
  /**
   * Valor total do IBS estornado
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSEstCred: string;
  /**
   * Valor total da CBS estornada
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSEstCred: string;
};

/**
 * Grupo de informações de totais da CBS/IBS
 * xsd: TIBSCBSTot
 */
export type TIBSCBSTot = {
  /**
   * Total Base de Calculo
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCIBSCBS: string;
  /** Totalização do IBS */
  gIBS: TIBSCBSTot_gIBS;
  /** Totalização da CBS */
  gCBS: TIBSCBSTot_gCBS;
  /** Totalização da CBS */
  gTribSN?: TIBSCBSTot_gTribSN;
  /** Totalização do estorno de crédito */
  gEstornoCred?: TIBSCBSTot_gEstornoCred;
};

/**
 * Valores Totais do CTe
 * xsd: tipo anônimo de TCTeSimp.infCte.total
 */
export type TCTeSimp_infCte_total = {
  /**
   * Valor Total da Prestação do Serviço
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTPrest: string;
  /**
   * Valor Total Líquido da Prestação do Serviço sem tributos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTPrestLiq?: string;
  /**
   * Valor total a Receber
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTRec: string;
  /** Total de IBS e CBS */
  IBSCBSTot?: TIBSCBSTot;
  /**
   * Valor total do documento fiscal (vTPrest + IBS + CBS)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotDFe?: string;
};

/**
 * Autorizados para download do XML do DF-e
 * Informar CNPJ ou CPF. Preencher os zeros não significativos.
 * xsd: tipo anônimo de TCTeSimp.infCte.autXML
 */
export type TCTeSimp_infCte_autXML = {

} & (
  ({
  /**
   * CNPJ do autorizado
   * Informar zeros não significativos
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do autorizado
   * Informar zeros não significativos
   * xsd:TCpf, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Tipo Dados da Responsável Técnico
 * xsd: TRespTec
 */
export type TRespTec = {
  /**
   * CNPJ da pessoa jurídica responsável técnica pelo sistema utilizado na emissão do documento fiscal eletrônico
   * Informar o CNPJ da pessoa jurídica desenvolvedora do sistema utilizado na emissão do documento fiscal eletrônico.
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Nome da pessoa a ser contatada
   * Informar o nome da pessoa a ser contatada na empresa desenvolvedora do sistema utilizado na emissão do documento fiscal eletrônico. No caso de pessoa física, informar o respectivo nome.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xContato: string;
  /**
   * Email da pessoa jurídica a ser contatada
   * xsd:TEmail, tamanho 1..60, pattern `[^\s@]+@[^\s@]+\.[^\s@]{2,}`
   */
  email: string;
  /**
   * Telefone da pessoa jurídica a ser contatada
   * Preencher com o Código DDD + número do telefone.
   * pattern `[0-9]{7,12}`
   */
  fone: string;
  /**
   * Identificador do código de segurança do responsável técnico
   * Identificador do CSRT utilizado para geração do hash
   * pattern `[0-9]{3}`
   */
  idCSRT?: string;
  /**
   * Hash do token do código de segurança do responsável técnico
   * O hashCSRT é o resultado das funções SHA-1 e base64 do token CSRT fornecido pelo fisco + chave de acesso do DF-e. (Implementação em futura NT)
   * Observação: 28 caracteres são representados no schema como 20 bytes do tipo base64Binary
   * tamanho 20
   */
  hashCSRT?: string;
};

/**
 * Grupo de informações do pedido de emissão da Nota Fiscal Fácil
 * xsd: tipo anônimo de TCTeSimp.infCte.infSolicNFF
 */
export type TCTeSimp_infCte_infSolicNFF = {
  /**
   * Solicitação do pedido de emissão da NFF.
   * Será preenchido com a totalidade de campos informados no aplicativo emissor serializado.
   * xsd:TString, tamanho 2..8000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xSolic: string;
};

/**
 * Tipo que representa uma chave publica padrão RSA
 * xsd: TRSAKeyValueType
 */
export type TRSAKeyValueType = {
  Modulus: string;
  Exponent: string;
};

/**
 * Assinatura RSA do Emitente para DFe gerados por PAA
 * xsd: tipo anônimo de TCTeSimp.infCte.infPAA.PAASignature
 */
export type TCTeSimp_infCte_infPAA_PAASignature = {
  /**
   * Assinatura digital padrão RSA
   * Converter o atributo Id do DFe para array de bytes e assinar com a chave privada do RSA com algoritmo SHA1 gerando um valor no formato base64.
   */
  SignatureValue: string;
  /** Chave Publica no padrão XML RSA Key */
  RSAKeyValue: TRSAKeyValueType;
};

/**
 * Grupo de Informação do Provedor de Assinatura e Autorização
 * xsd: tipo anônimo de TCTeSimp.infCte.infPAA
 */
export type TCTeSimp_infCte_infPAA = {
  /**
   * CNPJ do Provedor de Assinatura e Autorização
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJPAA: string;
  /** Assinatura RSA do Emitente para DFe gerados por PAA */
  PAASignature: TCTeSimp_infCte_infPAA_PAASignature;
};

/**
 * Informações do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCte
 */
export type TCTeSimp_infCte = {
  /**
   * Versão do leiaute
   * Ex: "4.00"
   * @attribute xsd:TVerCTe, pattern `4\.00`
   */
  versao: string;
  /**
   * Identificador da tag a ser assinada
   * Informar a chave de acesso do CT-e e precedida do literal "CTe"
   * @attribute pattern `CTe[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  Id: string;
  /** Identificação do CT-e */
  ide: TCTeSimp_infCte_ide;
  /** Dados complementares do CT-e para fins operacionais ou comerciais */
  compl?: TCTeSimp_infCte_compl;
  /** Identificação do Emitente do CT-e */
  emit: TCTeSimp_infCte_emit;
  /** Identificação do tomador do serviço no CT-e */
  toma: TCTeSimp_infCte_toma;
  /** Informações da Carga do CT-e */
  infCarga: TCTeSimp_infCte_infCarga;
  /**
   * Detalhamento das entregas / prestações do CTe Simplificado
   * ocorre 1..999
   */
  det: TCTeSimp_infCte_det[];
  /** Informações do modal */
  infModal: TCTeSimp_infCte_infModal;
  /** Dados da cobrança do CT-e */
  cobr?: TCTeSimp_infCte_cobr;
  /** Informações do CT-e de substituição */
  infCteSub?: TCTeSimp_infCte_infCteSub;
  /** Informações relativas aos Impostos */
  imp: TCTeSimp_infCte_imp;
  /** Grupo de informações da vínculação com a transação de pagamento */
  pgtoVinc?: TCTeSimp_infCte_pgtoVinc;
  /** Valores Totais do CTe */
  total: TCTeSimp_infCte_total;
  /**
   * Autorizados para download do XML do DF-e
   * Informar CNPJ ou CPF. Preencher os zeros não significativos.
   * ocorre 0..10
   */
  autXML?: TCTeSimp_infCte_autXML[];
  /** Informações do Responsável Técnico pela emissão do DF-e */
  infRespTec?: TRespTec;
  /** Grupo de informações do pedido de emissão da Nota Fiscal Fácil */
  infSolicNFF?: TCTeSimp_infCte_infSolicNFF;
  /** Grupo de Informação do Provedor de Assinatura e Autorização */
  infPAA?: TCTeSimp_infCte_infPAA;
};

/**
 * Informações suplementares do CT-e
 * xsd: tipo anônimo de TCTeSimp.infCTeSupl
 */
export type TCTeSimp_infCTeSupl = {
  /**
   * Texto com o QR-Code impresso no DACTE
   * tamanho 50..1000
   */
  qrCodCTe: string;
};

/** xsd: tipo anônimo de SignedInfoType.CanonicalizationMethod */
export type SignedInfoType_CanonicalizationMethod = {
  /** @attribute */
  Algorithm: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
};

/** xsd: tipo anônimo de SignedInfoType.SignatureMethod */
export type SignedInfoType_SignatureMethod = {
  /** @attribute */
  Algorithm: "http://www.w3.org/2000/09/xmldsig#rsa-sha1";
};

/** xsd:TTransformURI */
export type TTransformURI = "http://www.w3.org/2000/09/xmldsig#enveloped-signature" | "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

/** xsd: TransformType */
export type TransformType = {
  /** @attribute xsd:TTransformURI */
  Algorithm: TTransformURI;
  /** ocorre 1..1 */
  XPath?: string[];
};

/** xsd: TransformsType */
export type TransformsType = {
  /** ocorre 2..2 */
  Transform: TransformType[];
};

/** xsd: tipo anônimo de ReferenceType.DigestMethod */
export type ReferenceType_DigestMethod = {
  /** @attribute */
  Algorithm: "http://www.w3.org/2000/09/xmldsig#sha1";
};

/** xsd: ReferenceType */
export type ReferenceType = {
  /** @attribute */
  Id?: string;
  /** @attribute tamanho 2..* */
  URI: string;
  /** @attribute */
  Type?: string;
  Transforms: TransformsType;
  DigestMethod: ReferenceType_DigestMethod;
  /** xsd:DigestValueType */
  DigestValue: string;
};

/** xsd: SignedInfoType */
export type SignedInfoType = {
  /** @attribute */
  Id?: string;
  CanonicalizationMethod: SignedInfoType_CanonicalizationMethod;
  SignatureMethod: SignedInfoType_SignatureMethod;
  Reference: ReferenceType;
};

/** xsd: SignatureValueType */
export type SignatureValueType = {
  /** @attribute */
  Id?: string;
  $text: string;
};

/** xsd: X509DataType */
export type X509DataType = {
  X509Certificate: string;
};

/** xsd: KeyInfoType */
export type KeyInfoType = {
  /** @attribute */
  Id?: string;
  X509Data: X509DataType;
};

/** xsd: SignatureType */
export type SignatureType = {
  /** @attribute */
  Id?: string;
  SignedInfo: SignedInfoType;
  SignatureValue: SignatureValueType;
  KeyInfo: KeyInfoType;
};

/**
 * Tipo Conhecimento de Transporte Eletrônico (Modelo 57) - Modelo Simplificado
 * xsd: TCTeSimp
 */
export type TCTeSimp = {
  /** Informações do CT-e */
  infCte: TCTeSimp_infCte;
  /** Informações suplementares do CT-e */
  infCTeSupl?: TCTeSimp_infCTeSupl;
  Signature: SignatureType;
};

/**
 * Dados do protocolo de status
 * xsd: tipo anônimo de TProtCTe.infProt
 */
export type TProtCTe_infProt = {
  /** @attribute */
  Id?: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que processou o CT-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Chaves de acesso da CT-e,
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
  /**
   * Data e hora de processamento, no formato AAAA-MM-DDTHH:MM:SS TZD.
   * xsd:TDateTimeUTC
   */
  dhRecbto: string;
  /**
   * Número do Protocolo de Status do CT-e.
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt?: string;
  /**
   * Digest Value da CT-e processado. Utilizado para conferir a integridade do CT-e original.
   * xsd:DigestValueType
   */
  digVal?: string;
  /**
   * Código do status do CT-e.
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do CT-e.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
};

/**
 * Mensagem do Fisco
 * xsd: tipo anônimo de TProtCTe.infFisco
 */
export type TProtCTe_infFisco = {
  /**
   * Código do status da mensagem do fisco
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cMsg: string;
  /**
   * Mensagem do Fisco
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMsg: string;
};

/**
 * Tipo Protocolo de status resultado do processamento da CT-e
 * xsd: TProtCTe
 */
export type TProtCTe = {
  /** @attribute xsd:TVerCTe, pattern `4\.00` */
  versao: string;
  /** Dados do protocolo de status */
  infProt: TProtCTe_infProt;
  /** Mensagem do Fisco */
  infFisco?: TProtCTe_infFisco;
  Signature?: SignatureType;
};

/**
 * CT-e Simplificado processado
 * xsd: tipo anônimo de cteSimpProc
 */
export type cteSimpProc = {
  /** @attribute xsd:TVerCTe, pattern `4\.00` */
  versao: string;
  /**
   * IP do transmissor do documento fiscal para o ambiente autorizador
   * @attribute xsd:TIPv4
   */
  ipTransmissor?: string;
  /**
   * Porta de origem utilizada na conexão (De 0 a 65535)
   * @attribute pattern `[0-9]{1,5}`
   */
  nPortaCon?: string;
  /**
   * Data e Hora da Conexão de Origem
   * @attribute xsd:TDateTimeUTC
   */
  dhConexao?: string;
  CTeSimp: TCTeSimp;
  protCTe: TProtCTe;
};

/**
 * Tipo Retorno do Pedido de Autorização de CT-e Simplificado (Modelo 57)
 * xsd: TRetCTeSimp
 */
export type TRetCTeSimp = {
  /** @attribute xsd:TVerCTe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Identificação da UF
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Versão do Aplicativo que processou a CT-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * código do status do retorno da consulta.
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do do retorno da consulta.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /** Reposta ao processamento do CT-e */
  protCTe?: TProtCTe;
};


// ---------- descritores de tipo simples ----------
const st_TVerCTe: SimpleType = { b: "string", p: [["4\\.00"]], nm: "TVerCTe" };
const st_TIPv4: SimpleType = { b: "string", p: [["(([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\\.){3}([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])"]], nm: "TIPv4" };
const st$0: SimpleType = { b: "string", p: [["[0-9]{1,5}"]] };
const st_TDateTimeUTC: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))T(20|21|22|23|[0-1]\\d):[0-5]\\d:[0-5]\\d([\\-,\\+](0[0-9]|10|11):00|([\\+](12):00))"]], nm: "TDateTimeUTC" };
const st$1: SimpleType = { b: "ID", p: [["CTe[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]] };
const st_TCodUfIBGE: SimpleType = { b: "string", e: ["11","12","13","14","15","16","17","21","22","23","24","25","26","27","28","29","31","32","33","35","41","42","43","50","51","52","53"], nm: "TCodUfIBGE" };
const st$2: SimpleType = { b: "string", p: [["[0-9]{8}"]] };
const st_TCfop: SimpleType = { b: "string", p: [["[123567][0-9]([0-9][1-9]|[1-9][0-9])"]], nm: "TCfop" };
const st$3: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 60, nm: "TString" };
const st_TModCT: SimpleType = { b: "string", e: ["57"], nm: "TModCT" };
const st$4: SimpleType = { b: "string", p: [["0|[1-9]{1}[0-9]{0,2}"]], nm: "TSerie" };
const st_TNF: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,8}"]], nm: "TNF" };
const st$5: SimpleType = { b: "string", e: ["1","2"] };
const st$6: SimpleType = { b: "string", e: ["1","2","3","4","7","8"] };
const st$7: SimpleType = { b: "string", p: [["[0-9]{1}"]] };
const st_TAmb: SimpleType = { b: "string", e: ["1","2"], nm: "TAmb" };
const st_TFinCTeSimp: SimpleType = { b: "string", e: ["5","6"], nm: "TFinCTeSimp" };
const st_TProcEmiCTe: SimpleType = { b: "string", e: ["0","3","4"], nm: "TProcEmiCTe" };
const st$8: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TString" };
const st_TCodMunIBGE: SimpleType = { b: "string", p: [["[0-9]{7}"]], nm: "TCodMunIBGE" };
const st$9: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 60, nm: "TString" };
const st_TUf: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX"], nm: "TUf" };
const st_TModTranspSimp: SimpleType = { b: "string", e: ["01","02","03"], nm: "TModTranspSimp" };
const st$10: SimpleType = { b: "string", e: ["0","1","2"] };
const st$11: SimpleType = { b: "string", e: ["0","1"] };
const st$12: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 160, nm: "TString" };
const st$13: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 256, nm: "TString" };
const st_TEnteGov: SimpleType = { b: "string", e: ["1","2","3","4","5","6"], nm: "TEnteGov" };
const st_TDec_0302_04RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302_04RTC" };
const st_TOperCompraGov: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TOperCompraGov" };
const st_TChDFeRTC: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFeRTC" };
const st_TPagAnt: SimpleType = { b: "string", e: ["1","3"], mn: 1, mx: 1, nm: "TPagAnt" };
const st_TChDFe: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st$14: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 15, nm: "TString" };
const st$15: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 30, nm: "TString" };
const st$16: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 10, nm: "TString" };
const st$17: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2000, nm: "TString" };
const st_TCnpj: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpj" };
const st_TCpf: SimpleType = { b: "string", p: [["[0-9]{11}"]], nm: "TCpf" };
const st$18: SimpleType = { b: "string", p: [["[0-9]{2,14}"]], mx: 14, nm: "TIe" };
const st_TUF_sem_EX: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"], nm: "TUF_sem_EX" };
const st_TFone: SimpleType = { b: "string", p: [["[0-9]{6,14}"]], nm: "TFone" };
const st_TCRT: SimpleType = { b: "string", e: ["1","2","3","4"], mn: 1, mx: 1, nm: "TCRT" };
const st$19: SimpleType = { b: "string", mn: 8, mx: 9 };
const st_TRegimeIBSCBS: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TRegimeIBSCBS" };
const st$20: SimpleType = { b: "string", e: ["0","1","2","3","4"] };
const st$21: SimpleType = { b: "string", e: ["1","2","9"] };
const st_TCnpjOpc: SimpleType = { b: "string", p: [["[0-9]{0}|[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjOpc" };
const st$22: SimpleType = { b: "string", p: [["[0-9]{0,14}|ISENTO"]], mx: 14, nm: "TIeDest" };
const st$23: SimpleType = { b: "string", p: [["[0-9]{8,9}"]] };
const st$24: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 255, nm: "TString" };
const st$25: SimpleType = { b: "string", p: [["[0-9]{1,4}"]] };
const st_TEmail: SimpleType = { b: "string", p: [["[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}"]], mn: 1, mx: 60, nm: "TEmail" };
const st_TDec_1302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302" };
const st$26: SimpleType = { b: "string", e: ["00","01","02","03","04","05"] };
const st$27: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["00","01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","99"], mn: 1, mx: 2, nm: "TString" };
const st_TDec_1104: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104" };
const st_TDec_1302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302Opc" };
const st$28: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}"]] };
const st_TCST: SimpleType = { b: "string", p: [["\\d{3}"]], nm: "TCST" };
const st_TcClassTrib: SimpleType = { b: "string", p: [["\\d{6}"]], nm: "TcClassTrib" };
const st_TIndDoacao: SimpleType = { b: "string", e: ["1"], nm: "TIndDoacao" };
const st_TDec1302RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec1302RTC" };
const st$29: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"],["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st$30: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{1,8}"]], mn: 2, mx: 9 };
const st_TData: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TData" };
const st_TtipoUnidCarga: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TtipoUnidCarga" };
const st_TContainer: SimpleType = { b: "string", p: [["[A-Z0-9]+"]], mn: 1, mx: 20, nm: "TContainer" };
const st_TDec_0302_0303: SimpleType = { b: "string", p: [["[0-9]{1,3}(\\.[0-9]{2,3})?"]], nm: "TDec_0302_0303" };
const st_TtipoUnidTransp: SimpleType = { b: "string", e: ["1","2","3","4","5","6","7"], nm: "TtipoUnidTransp" };
const st$31: SimpleType = { b: "string", p: [["4\\.(0[0-9]|[1-9][0-9])"]] };
const st$32: SimpleType = { b: "string", p: [["[0-9]{8}|ISENTO"]], nm: "TRNTRC" };
const st$33: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 3, nm: "TString" };
const st$34: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,5}"]] };
const st$35: SimpleType = { b: "string", p: [["[0-9]{9}"]] };
const st$36: SimpleType = { b: "string", p: [["[0-9]{11}"]] };
const st$37: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 5, mx: 14, nm: "TString" };
const st$38: SimpleType = { b: "string", e: ["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","99"] };
const st$39: SimpleType = { b: "string", p: [["M","G","E"]], l: 1 };
const st$40: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 4, nm: "TString" };
const st$41: SimpleType = { b: "string", p: [["[0-9]{4}|ND"]] };
const st$42: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["1","2","3","4","5"], mn: 1, mx: 1, nm: "TString" };
const st$43: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,9}"]] };
const st$44: SimpleType = { b: "string", e: ["N","S","L","O"] };
const st$45: SimpleType = { b: "string", mn: 1, mx: 10 };
const st$46: SimpleType = { b: "string", e: ["1"] };
const st$47: SimpleType = { b: "string", e: ["00"] };
const st_TDec_0302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302" };
const st$48: SimpleType = { b: "string", e: ["20"] };
const st_TDec_0302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302Opc" };
const st$49: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[!-ÿ]{8}|[!-ÿ]{10}"]], mx: 10, nm: "TString" };
const st$50: SimpleType = { b: "string", e: ["40","41","51"] };
const st$51: SimpleType = { b: "string", e: ["60"] };
const st$52: SimpleType = { b: "string", e: ["90"] };
const st$53: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 35, nm: "TStringRTC" };
const st$54: SimpleType = { b: "string", p: [["[0-9]{2}"]] };
const st_TCnpjRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjRTC" };
const st_TCnpjBaseRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{8}"]], nm: "TCnpjBaseRTC" };
const st$55: SimpleType = { b: "string", p: [["[0-9]{7,12}"]] };
const st$56: SimpleType = { b: "string", p: [["[0-9]{3}"]] };
const st$57: SimpleType = { b: "base64Binary", l: 20 };
const st$58: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 8000, nm: "TString" };
const st$59: SimpleType = { b: "base64Binary" };
const st$60: SimpleType = { b: "string", p: [["((HTTPS?|https?)://.*\\?chCTe=[0-9]{6}[A-Z0-9]{12}[0-9]{26}&tpAmb=[1-2](&sign=[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1})?)"]], mn: 50, mx: 1000 };
const st$61: SimpleType = { b: "ID" };
const st$62: SimpleType = { b: "anyURI" };
const st$63: SimpleType = { b: "anyURI", mn: 2 };
const st_TTransformURI: SimpleType = { b: "anyURI", e: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature","http://www.w3.org/TR/2001/REC-xml-c14n-20010315"], nm: "TTransformURI" };
const st$64: SimpleType = { b: "string" };
const st_DigestValueType: SimpleType = { b: "base64Binary", nm: "DigestValueType" };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st_TProt: SimpleType = { b: "string", p: [["[0-9]{15}"]], nm: "TProt" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const TCompraGovReduzido: ComplexType<TCompraGovReduzido> = { id: "TCompraGovReduzido", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpEnteGov", t: st_TEnteGov }, { e: "pRedutor", t: st_TDec_0302_04RTC }, { e: "tpOperGov", t: st_TOperCompraGov }, { e: "refDFeAnt", t: st_TChDFeRTC, n: 0, x: 99 }] } };
export const TCTeSimp_infCte_ide_gPagAntecipado: ComplexType<TCTeSimp_infCte_ide_gPagAntecipado> = { id: "TCTeSimp.infCte.ide.gPagAntecipado", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chDFePagAnt", t: st_TChDFe }], x: 99 } };
export const TCTeSimp_infCte_ide_gMultaJuros: ComplexType<TCTeSimp_infCte_ide_gMultaJuros> = { id: "TCTeSimp.infCte.ide.gMultaJuros", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTeRef", t: st_TChDFe }] } };
export const TCTeSimp_infCte_ide: ComplexType<TCTeSimp_infCte_ide> = { id: "TCTeSimp.infCte.ide", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "cCT", t: st$2 }, { e: "CFOP", t: st_TCfop }, { e: "natOp", t: st$3 }, { e: "mod", t: st_TModCT }, { e: "serie", t: st$4 }, { e: "nCT", t: st_TNF }, { e: "dhEmi", t: st_TDateTimeUTC }, { e: "tpImp", t: st$5 }, { e: "tpEmis", t: st$6 }, { e: "cDV", t: st$7 }, { e: "tpAmb", t: st_TAmb }, { e: "tpCTe", t: st_TFinCTeSimp }, { e: "procEmi", t: st_TProcEmiCTe }, { e: "verProc", t: st$8 }, { e: "cMunEnv", t: st_TCodMunIBGE }, { e: "xMunEnv", t: st$9 }, { e: "UFEnv", t: st_TUf }, { e: "modal", t: st_TModTranspSimp }, { e: "tpServ", t: st$10 }, { e: "UFIni", t: st_TUf }, { e: "UFFim", t: st_TUf }, { e: "retira", t: st$11 }, { e: "xDetRetira", t: st$12, n: 0 }, { g: "s", i: [{ e: "dhCont", t: st_TDateTimeUTC }, { e: "xJust", t: st$13 }], n: 0 }, { e: "gCompraGov", t: TCompraGovReduzido, n: 0 }, { e: "tpPagAnt", t: st_TPagAnt, n: 0 }, { e: "gPagAntecipado", t: TCTeSimp_infCte_ide_gPagAntecipado, n: 0 }, { e: "gMultaJuros", t: TCTeSimp_infCte_ide_gMultaJuros, n: 0 }] } };
export const TCTeSimp_infCte_compl_fluxo_pass: ComplexType<TCTeSimp_infCte_compl_fluxo_pass> = { id: "TCTeSimp.infCte.compl.fluxo.pass", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xPass", t: st$14, n: 0 }] } };
export const TCTeSimp_infCte_compl_fluxo: ComplexType<TCTeSimp_infCte_compl_fluxo> = { id: "TCTeSimp.infCte.compl.fluxo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xOrig", t: st$3, n: 0 }, { e: "pass", t: TCTeSimp_infCte_compl_fluxo_pass, n: 0, x: -1 }, { e: "xDest", t: st$3, n: 0 }, { e: "xRota", t: st$16, n: 0 }] } };
export const TCTeSimp_infCte_compl_ObsCont: ComplexType<TCTeSimp_infCte_compl_ObsCont> = { id: "TCTeSimp.infCte.compl.ObsCont", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$12 }] } };
export const TCTeSimp_infCte_compl_ObsFisco: ComplexType<TCTeSimp_infCte_compl_ObsFisco> = { id: "TCTeSimp.infCte.compl.ObsFisco", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$3 }] } };
export const TCTeSimp_infCte_compl: ComplexType<TCTeSimp_infCte_compl> = { id: "TCTeSimp.infCte.compl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xCaracAd", t: st$14, n: 0 }, { e: "xCaracSer", t: st$15, n: 0 }, { e: "fluxo", t: TCTeSimp_infCte_compl_fluxo, n: 0 }, { e: "xObs", t: st$17, n: 0 }, { e: "ObsCont", t: TCTeSimp_infCte_compl_ObsCont, n: 0, x: 10 }, { e: "ObsFisco", t: TCTeSimp_infCte_compl_ObsFisco, n: 0, x: 10 }] } };
export const TEndeEmi: ComplexType<TEndeEmi> = { id: "TEndeEmi", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$9 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$9 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$9 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUF_sem_EX }, { e: "fone", t: st_TFone, n: 0 }] } };
export const TCTeSimp_infCte_emit: ComplexType<TCTeSimp_infCte_emit> = { id: "TCTeSimp.infCte.emit", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$18, n: 0 }, { e: "IEST", t: st$18, n: 0 }, { e: "xNome", t: st$9 }, { e: "xFant", t: st$9, n: 0 }, { e: "enderEmit", t: TEndeEmi }, { e: "CRT", t: st_TCRT }, { e: "ISUFEmit", t: st$19, n: 0 }, { e: "tpRegimeIBSCBS", t: st_TRegimeIBSCBS, n: 0 }] } };
export const TEndereco: ComplexType<TEndereco> = { id: "TEndereco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$24 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$9 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$9 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUf }, { e: "cPais", t: st$25, n: 0 }, { e: "xPais", t: st$9, n: 0 }] } };
export const TCTeSimp_infCte_toma: ComplexType<TCTeSimp_infCte_toma> = { id: "TCTeSimp.infCte.toma", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "toma", t: st$20 }, { e: "indIEToma", t: st$21 }, { g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$22, n: 0 }, { e: "xNome", t: st$9 }, { e: "ISUF", t: st$23, n: 0 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderToma", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] } };
export const TCTeSimp_infCte_infCarga_infQ: ComplexType<TCTeSimp_infCte_infCarga_infQ> = { id: "TCTeSimp.infCte.infCarga.infQ", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cUnid", t: st$26 }, { e: "tpMed", t: st$27 }, { e: "qCarga", t: st_TDec_1104 }] } };
export const TCTeSimp_infCte_infCarga: ComplexType<TCTeSimp_infCte_infCarga> = { id: "TCTeSimp.infCte.infCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vCarga", t: st_TDec_1302 }, { e: "proPred", t: st$3 }, { e: "xOutCat", t: st$15, n: 0 }, { e: "infQ", t: TCTeSimp_infCte_infCarga_infQ, x: -1 }, { e: "vCargaAverb", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTeSimp_infCte_det_Comp: ComplexType<TCTeSimp_infCte_det_Comp> = { id: "TCTeSimp.infCte.det.Comp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xNome", t: st$14 }, { e: "vComp", t: st_TDec_1302 }] } };
export const TDif: ComplexType<TDif> = { id: "TDif", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pDif", t: st_TDec_0302_04RTC }, { e: "vDif", t: st_TDec1302RTC }] } };
export const TDevTrib: ComplexType<TDevTrib> = { id: "TDevTrib", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pDevTrib", t: st_TDec_0302_04RTC, n: 0 }, { e: "vDevTrib", t: st_TDec1302RTC }] } };
export const TRed: ComplexType<TRed> = { id: "TRed", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pRedAliq", t: st_TDec_0302_04RTC }, { e: "pAliqEfet", t: st_TDec_0302_04RTC }] } };
export const TCIBS_gIBSUF: ComplexType<TCIBS_gIBSUF> = { id: "TCIBS.gIBSUF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pIBSUF", t: st_TDec_0302_04RTC }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "vIBSUF", t: st_TDec1302RTC }] } };
export const TCIBS_gIBSMun: ComplexType<TCIBS_gIBSMun> = { id: "TCIBS.gIBSMun", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pIBSMun", t: st_TDec_0302_04RTC }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "vIBSMun", t: st_TDec1302RTC }] } };
export const TALCZFMCBS: ComplexType<TALCZFMCBS> = { id: "TALCZFMCBS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pAliqEfetRegCBS", t: st_TDec_0302_04RTC }, { e: "vTribRegCBS", t: st_TDec1302RTC }] } };
export const TCIBS_gCBS: ComplexType<TCIBS_gCBS> = { id: "TCIBS.gCBS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pCBS", t: st_TDec_0302_04RTC }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "gALCZFMCBS", t: TALCZFMCBS, n: 0 }, { e: "vCBS", t: st_TDec1302RTC }] } };
export const TTribRegular: ComplexType<TTribRegular> = { id: "TTribRegular", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CSTReg", t: st_TCST }, { e: "cClassTribReg", t: st_TcClassTrib }, { e: "pAliqEfetRegIBSUF", t: st_TDec_0302_04RTC }, { e: "vTribRegIBSUF", t: st_TDec1302RTC }, { e: "pAliqEfetRegIBSMun", t: st_TDec_0302_04RTC }, { e: "vTribRegIBSMun", t: st_TDec1302RTC }, { e: "pAliqEfetRegCBS", t: st_TDec_0302_04RTC }, { e: "vTribRegCBS", t: st_TDec1302RTC }] } };
export const TTribCompraGov: ComplexType<TTribCompraGov> = { id: "TTribCompraGov", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pAliqIBSUF", t: st_TDec_0302_04RTC }, { e: "vTribIBSUF", t: st_TDec1302RTC }, { e: "pAliqIBSMun", t: st_TDec_0302_04RTC }, { e: "vTribIBSMun", t: st_TDec1302RTC }, { e: "pAliqCBS", t: st_TDec_0302_04RTC }, { e: "vTribCBS", t: st_TDec1302RTC }] } };
export const TCIBS: ComplexType<TCIBS> = { id: "TCIBS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vBC", t: st_TDec1302RTC }, { g: "s", i: [{ e: "gIBSUF", t: TCIBS_gIBSUF }, { e: "gIBSMun", t: TCIBS_gIBSMun }, { e: "vIBS", t: st_TDec1302RTC }] }, { e: "gCBS", t: TCIBS_gCBS }, { e: "gTribRegular", t: TTribRegular, n: 0 }, { e: "gTribCompraGov", t: TTribCompraGov, n: 0 }] } };
export const TTribSN_gIBSSN: ComplexType<TTribSN_gIBSSN> = { id: "TTribSN.gIBSSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pIBSSN", t: st_TDec_0302_04RTC }, { e: "vIBSSN", t: st_TDec1302RTC }] } };
export const TTribSN_gCBSSN: ComplexType<TTribSN_gCBSSN> = { id: "TTribSN.gCBSSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pCBSSN", t: st_TDec_0302_04RTC }, { e: "vCBSSN", t: st_TDec1302RTC }] } };
export const TTribSN: ComplexType<TTribSN> = { id: "TTribSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "gIBSSN", t: TTribSN_gIBSSN, n: 0 }, { e: "gCBSSN", t: TTribSN_gCBSSN, n: 0 }] } };
export const TEstornoCred: ComplexType<TEstornoCred> = { id: "TEstornoCred", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vIBSEstCred", t: st_TDec1302RTC }, { e: "vCBSEstCred", t: st_TDec1302RTC }] } };
export const TTribCTe: ComplexType<TTribCTe> = { id: "TTribCTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st_TCST }, { e: "cClassTrib", t: st_TcClassTrib }, { e: "indDoacao", t: st_TIndDoacao, n: 0 }, { e: "gIBSCBS", t: TCIBS, n: 0 }, { e: "gTribSN", t: TTribSN, n: 0 }, { e: "gEstornoCred", t: TEstornoCred, n: 0 }] } };
export const TUnidCarga_lacUnidCarga: ComplexType<TUnidCarga_lacUnidCarga> = { id: "TUnidCarga.lacUnidCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const TUnidCarga: ComplexType<TUnidCarga> = { id: "TUnidCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpUnidCarga", t: st_TtipoUnidCarga }, { e: "idUnidCarga", t: st_TContainer }, { e: "lacUnidCarga", t: TUnidCarga_lacUnidCarga, n: 0, x: -1 }, { e: "qtdRat", t: st_TDec_0302_0303, n: 0 }] } };
export const TUnidadeTransp_lacUnidTransp: ComplexType<TUnidadeTransp_lacUnidTransp> = { id: "TUnidadeTransp.lacUnidTransp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const TUnidadeTransp: ComplexType<TUnidadeTransp> = { id: "TUnidadeTransp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpUnidTransp", t: st_TtipoUnidTransp }, { e: "idUnidTransp", t: st_TContainer }, { e: "lacUnidTransp", t: TUnidadeTransp_lacUnidTransp, n: 0, x: -1 }, { e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "qtdRat", t: st_TDec_0302_0303, n: 0 }] } };
export const TCTeSimp_infCte_det_infNFe: ComplexType<TCTeSimp_infCte_det_infNFe> = { id: "TCTeSimp.infCte.det.infNFe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chNFe", t: st$29 }, { e: "PIN", t: st$30, n: 0 }, { e: "dPrev", t: st_TData, n: 0 }, { g: "c", i: [{ e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "infUnidTransp", t: TUnidadeTransp, n: 0, x: -1 }] }] } };
export const TCTeSimp_infCte_det_infDocAnt_infNFeTranspParcial: ComplexType<TCTeSimp_infCte_det_infDocAnt_infNFeTranspParcial> = { id: "TCTeSimp.infCte.det.infDocAnt.infNFeTranspParcial", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chNFe", t: st_TChDFe }] } };
export const TCTeSimp_infCte_det_infDocAnt: ComplexType<TCTeSimp_infCte_det_infDocAnt> = { id: "TCTeSimp.infCte.det.infDocAnt", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTe", t: st_TChDFe }, { e: "tpPrest", t: st$5 }, { e: "infNFeTranspParcial", t: TCTeSimp_infCte_det_infDocAnt_infNFeTranspParcial, n: 0, x: -1 }] } };
export const TCTeSimp_infCte_det: ComplexType<TCTeSimp_infCte_det> = { id: "TCTeSimp.infCte.det", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "nItem", t: st$28, r: 1 }], c: { g: "s", i: [{ g: "s", i: [{ e: "cMunIni", t: st_TCodMunIBGE }, { e: "xMunIni", t: st$9 }] }, { g: "s", i: [{ e: "cMunFim", t: st_TCodMunIBGE }, { e: "xMunFim", t: st$9 }] }, { e: "vPrest", t: st_TDec_1302 }, { e: "vPrestLiq", t: st_TDec_1302, n: 0 }, { e: "vRec", t: st_TDec_1302 }, { e: "Comp", t: TCTeSimp_infCte_det_Comp, n: 0, x: -1 }, { e: "IBSCBS", t: TTribCTe, n: 0 }, { g: "c", i: [{ e: "infNFe", t: TCTeSimp_infCte_det_infNFe, x: -1 }, { e: "infDocAnt", t: TCTeSimp_infCte_det_infDocAnt, x: -1 }] }] } };
export const rodo_occ_emiOcc: ComplexType<rodo_occ_emiOcc> = { id: "rodo.occ.emiOcc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "cInt", t: st$16, n: 0 }, { e: "IE", t: st$18 }, { e: "UF", t: st_TUf }, { e: "fone", t: st_TFone, n: 0 }] } };
export const rodo_occ: ComplexType<rodo_occ> = { id: "rodo.occ", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "serie", t: st$33, n: 0 }, { e: "nOcc", t: st$34 }, { e: "dEmi", t: st_TData }, { e: "emiOcc", t: rodo_occ_emiOcc }] } };
export const rodo: ComplexType<rodo> = { id: "rodo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "RNTRC", t: st$32 }, { e: "occ", t: rodo_occ, n: 0, x: 10 }] } };
export const aereo_natCarga: ComplexType<aereo_natCarga> = { id: "aereo.natCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xDime", t: st$37, n: 0 }, { e: "cInfManu", t: st$38, n: 0, x: -1 }] } };
export const aereo_tarifa: ComplexType<aereo_tarifa> = { id: "aereo.tarifa", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CL", t: st$39 }, { e: "cTar", t: st$40, n: 0 }, { e: "vTar", t: st_TDec_1302 }] } };
export const aereo_peri_infTotAP: ComplexType<aereo_peri_infTotAP> = { id: "aereo.peri.infTotAP", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qTotProd", t: st_TDec_1104 }, { e: "uniAP", t: st$42 }] } };
export const aereo_peri: ComplexType<aereo_peri> = { id: "aereo.peri", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nONU", t: st$41 }, { e: "qTotEmb", t: st$8 }, { e: "infTotAP", t: aereo_peri_infTotAP }] } };
export const aereo: ComplexType<aereo> = { id: "aereo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nMinu", t: st$35, n: 0 }, { e: "nOCA", t: st$36, n: 0 }, { e: "dPrevAereo", t: st_TData }, { e: "natCarga", t: aereo_natCarga }, { e: "tarifa", t: aereo_tarifa }, { e: "peri", t: aereo_peri, n: 0, x: -1 }] } };
export const aquav_balsa: ComplexType<aquav_balsa> = { id: "aquav.balsa", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xBalsa", t: st$3 }] } };
export const aquav_detCont_lacre: ComplexType<aquav_detCont_lacre> = { id: "aquav.detCont.lacre", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const aquav_detCont_infDoc_infNF: ComplexType<aquav_detCont_infDoc_infNF> = { id: "aquav.detCont.infDoc.infNF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "serie", t: st$33 }, { e: "nDoc", t: st$8 }, { e: "unidRat", t: st_TDec_0302_0303, n: 0 }] } };
export const aquav_detCont_infDoc_infNFe: ComplexType<aquav_detCont_infDoc_infNFe> = { id: "aquav.detCont.infDoc.infNFe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chave", t: st_TChDFe }, { e: "unidRat", t: st_TDec_0302_0303, n: 0 }] } };
export const aquav_detCont_infDoc: ComplexType<aquav_detCont_infDoc> = { id: "aquav.detCont.infDoc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "infNF", t: aquav_detCont_infDoc_infNF, x: -1 }, { e: "infNFe", t: aquav_detCont_infDoc_infNFe, x: -1 }] } };
export const aquav_detCont: ComplexType<aquav_detCont> = { id: "aquav.detCont", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nCont", t: st_TContainer }, { e: "lacre", t: aquav_detCont_lacre, n: 0, x: 3 }, { e: "infDoc", t: aquav_detCont_infDoc, n: 0 }] } };
export const aquav: ComplexType<aquav> = { id: "aquav", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vPrest", t: st_TDec_1302 }, { e: "vAFRMM", t: st_TDec_1302 }, { e: "xNavio", t: st$3 }, { e: "balsa", t: aquav_balsa, n: 0, x: 3 }, { e: "nViag", t: st$43, n: 0 }, { e: "direc", t: st$44 }, { e: "irin", t: st$45 }, { e: "detCont", t: aquav_detCont, n: 0, x: -1 }, { e: "tpNav", t: st$11, n: 0 }] } };
export const TCTeSimp_infCte_infModal: ComplexType<TCTeSimp_infCte_infModal> = { id: "TCTeSimp.infCte.infModal", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versaoModal", t: st$31, r: 1 }], c: { g: "s", i: [{ g: "c", i: [{ e: "rodo", t: rodo }, { e: "aereo", t: aereo }, { e: "aquav", t: aquav }] }] } };
export const TCTeSimp_infCte_cobr_fat: ComplexType<TCTeSimp_infCte_cobr_fat> = { id: "TCTeSimp.infCte.cobr.fat", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nFat", t: st$3, n: 0 }, { e: "vOrig", t: st_TDec_1302Opc, n: 0 }, { e: "vDesc", t: st_TDec_1302Opc, n: 0 }, { e: "vLiq", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTeSimp_infCte_cobr_dup: ComplexType<TCTeSimp_infCte_cobr_dup> = { id: "TCTeSimp.infCte.cobr.dup", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nDup", t: st$3, n: 0 }, { e: "dVenc", t: st_TData, n: 0 }, { e: "vDup", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTeSimp_infCte_cobr: ComplexType<TCTeSimp_infCte_cobr> = { id: "TCTeSimp.infCte.cobr", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "fat", t: TCTeSimp_infCte_cobr_fat, n: 0 }, { e: "dup", t: TCTeSimp_infCte_cobr_dup, n: 0, x: -1 }] } };
export const TCTeSimp_infCte_infCteSub: ComplexType<TCTeSimp_infCte_infCteSub> = { id: "TCTeSimp.infCte.infCteSub", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCte", t: st_TChDFe }, { e: "indAlteraToma", t: st$46, n: 0 }] } };
export const TImp_ICMS00: ComplexType<TImp_ICMS00> = { id: "TImp.ICMS00", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$47 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }] } };
export const TImp_ICMS20: ComplexType<TImp_ICMS20> = { id: "TImp.ICMS20", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$48 }, { e: "pRedBC", t: st_TDec_0302Opc }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$49 }], n: 0 }] } };
export const TImp_ICMS45: ComplexType<TImp_ICMS45> = { id: "TImp.ICMS45", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$50 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$49 }], n: 0 }] } };
export const TImp_ICMS60: ComplexType<TImp_ICMS60> = { id: "TImp.ICMS60", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$51 }, { e: "vBCSTRet", t: st_TDec_1302 }, { e: "vICMSSTRet", t: st_TDec_1302 }, { e: "pICMSSTRet", t: st_TDec_0302 }, { e: "vCred", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$49 }], n: 0 }] } };
export const TImp_ICMS90: ComplexType<TImp_ICMS90> = { id: "TImp.ICMS90", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$52 }, { e: "pRedBC", t: st_TDec_0302Opc, n: 0 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { e: "vCred", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$49 }], n: 0 }] } };
export const TImp_ICMSOutraUF: ComplexType<TImp_ICMSOutraUF> = { id: "TImp.ICMSOutraUF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$52 }, { e: "pRedBCOutraUF", t: st_TDec_0302Opc, n: 0 }, { e: "vBCOutraUF", t: st_TDec_1302 }, { e: "pICMSOutraUF", t: st_TDec_0302 }, { e: "vICMSOutraUF", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$49 }], n: 0 }] } };
export const TImp_ICMSSN: ComplexType<TImp_ICMSSN> = { id: "TImp.ICMSSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$52 }, { e: "indSN", t: st$46 }] } };
export const TImp_gICMSPrevistoPagtoAntecip: ComplexType<TImp_gICMSPrevistoPagtoAntecip> = { id: "TImp.gICMSPrevistoPagtoAntecip", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vICMSPrevisto", t: st_TDec_1302 }] } };
export const TImp: ComplexType<TImp> = { id: "TImp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "ICMS00", t: TImp_ICMS00 }, { e: "ICMS20", t: TImp_ICMS20 }, { e: "ICMS45", t: TImp_ICMS45 }, { e: "ICMS60", t: TImp_ICMS60 }, { e: "ICMS90", t: TImp_ICMS90 }, { e: "ICMSOutraUF", t: TImp_ICMSOutraUF }, { e: "ICMSSN", t: TImp_ICMSSN }, { e: "gICMSPrevistoPagtoAntecip", t: TImp_gICMSPrevistoPagtoAntecip }] } };
export const TCTeSimp_infCte_imp_ICMSUFFim: ComplexType<TCTeSimp_infCte_imp_ICMSUFFim> = { id: "TCTeSimp.infCte.imp.ICMSUFFim", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vBCUFFim", t: st_TDec_1302 }, { e: "pFCPUFFim", t: st_TDec_0302 }, { e: "pICMSUFFim", t: st_TDec_0302 }, { e: "pICMSInter", t: st_TDec_0302 }, { e: "vFCPUFFim", t: st_TDec_1302 }, { e: "vICMSUFFim", t: st_TDec_1302 }, { e: "vICMSUFIni", t: st_TDec_1302 }] } };
export const TCTeSimp_infCte_imp: ComplexType<TCTeSimp_infCte_imp> = { id: "TCTeSimp.infCte.imp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "ICMS", t: TImp }, { e: "vTotTrib", t: st_TDec_1302, n: 0 }, { e: "infAdFisco", t: st$17, n: 0 }, { e: "ICMSUFFim", t: TCTeSimp_infCte_imp_ICMSUFFim, n: 0 }] } };
export const TPagamentoRTC: ComplexType<TPagamentoRTC> = { id: "TPagamentoRTC", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "nPag", t: st$28, r: 1 }, { a: "idTransacao", t: st$53, r: 1 }], c: { g: "s", i: [{ e: "tpMeioPgto", t: st$54 }, { e: "CNPJReceb", t: st_TCnpjRTC }, { e: "CNPJBasePSP", t: st_TCnpjBaseRTC }] } };
export const TCTeSimp_infCte_pgtoVinc: ComplexType<TCTeSimp_infCte_pgtoVinc> = { id: "TCTeSimp.infCte.pgtoVinc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pgto", t: TPagamentoRTC, x: 99 }] } };
export const TIBSCBSTot_gIBS_gIBSUF: ComplexType<TIBSCBSTot_gIBS_gIBSUF> = { id: "TIBSCBSTot.gIBS.gIBSUF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vIBSUF", t: st_TDec1302RTC }] } };
export const TIBSCBSTot_gIBS_gIBSMun: ComplexType<TIBSCBSTot_gIBS_gIBSMun> = { id: "TIBSCBSTot.gIBS.gIBSMun", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vIBSMun", t: st_TDec1302RTC }] } };
export const TIBSCBSTot_gIBS: ComplexType<TIBSCBSTot_gIBS> = { id: "TIBSCBSTot.gIBS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "gIBSUF", t: TIBSCBSTot_gIBS_gIBSUF }, { e: "gIBSMun", t: TIBSCBSTot_gIBS_gIBSMun }, { e: "vIBS", t: st_TDec1302RTC }] } };
export const TIBSCBSTot_gCBS: ComplexType<TIBSCBSTot_gCBS> = { id: "TIBSCBSTot.gCBS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vCBS", t: st_TDec1302RTC }] } };
export const TIBSCBSTot_gTribSN: ComplexType<TIBSCBSTot_gTribSN> = { id: "TIBSCBSTot.gTribSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vIBSSN", t: st_TDec1302RTC }, { e: "vCBSSN", t: st_TDec1302RTC }] } };
export const TIBSCBSTot_gEstornoCred: ComplexType<TIBSCBSTot_gEstornoCred> = { id: "TIBSCBSTot.gEstornoCred", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vIBSEstCred", t: st_TDec1302RTC }, { e: "vCBSEstCred", t: st_TDec1302RTC }] } };
export const TIBSCBSTot: ComplexType<TIBSCBSTot> = { id: "TIBSCBSTot", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vBCIBSCBS", t: st_TDec1302RTC }, { e: "gIBS", t: TIBSCBSTot_gIBS }, { e: "gCBS", t: TIBSCBSTot_gCBS }, { e: "gTribSN", t: TIBSCBSTot_gTribSN, n: 0 }, { e: "gEstornoCred", t: TIBSCBSTot_gEstornoCred, n: 0 }] } };
export const TCTeSimp_infCte_total: ComplexType<TCTeSimp_infCte_total> = { id: "TCTeSimp.infCte.total", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vTPrest", t: st_TDec_1302 }, { e: "vTPrestLiq", t: st_TDec_1302, n: 0 }, { e: "vTRec", t: st_TDec_1302 }, { e: "IBSCBSTot", t: TIBSCBSTot, n: 0 }, { e: "vTotDFe", t: st_TDec_1302, n: 0 }] } };
export const TCTeSimp_infCte_autXML: ComplexType<TCTeSimp_infCte_autXML> = { id: "TCTeSimp.infCte.autXML", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }] } };
export const TRespTec: ComplexType<TRespTec> = { id: "TRespTec", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "xContato", t: st$9 }, { e: "email", t: st_TEmail }, { e: "fone", t: st$55 }, { g: "s", i: [{ e: "idCSRT", t: st$56 }, { e: "hashCSRT", t: st$57 }], n: 0 }] } };
export const TCTeSimp_infCte_infSolicNFF: ComplexType<TCTeSimp_infCte_infSolicNFF> = { id: "TCTeSimp.infCte.infSolicNFF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xSolic", t: st$58 }] } };
export const TRSAKeyValueType: ComplexType<TRSAKeyValueType> = { id: "TRSAKeyValueType", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "Modulus", t: st$59 }, { e: "Exponent", t: st$59 }] } };
export const TCTeSimp_infCte_infPAA_PAASignature: ComplexType<TCTeSimp_infCte_infPAA_PAASignature> = { id: "TCTeSimp.infCte.infPAA.PAASignature", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "SignatureValue", t: st$59 }, { e: "RSAKeyValue", t: TRSAKeyValueType }] } };
export const TCTeSimp_infCte_infPAA: ComplexType<TCTeSimp_infCte_infPAA> = { id: "TCTeSimp.infCte.infPAA", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJPAA", t: st_TCnpj }, { e: "PAASignature", t: TCTeSimp_infCte_infPAA_PAASignature }] } };
export const TCTeSimp_infCte: ComplexType<TCTeSimp_infCte> = { id: "TCTeSimp.infCte", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "Id", t: st$1, r: 1 }], c: { g: "s", i: [{ e: "ide", t: TCTeSimp_infCte_ide }, { e: "compl", t: TCTeSimp_infCte_compl, n: 0 }, { e: "emit", t: TCTeSimp_infCte_emit }, { e: "toma", t: TCTeSimp_infCte_toma }, { e: "infCarga", t: TCTeSimp_infCte_infCarga }, { e: "det", t: TCTeSimp_infCte_det, x: 999 }, { e: "infModal", t: TCTeSimp_infCte_infModal }, { e: "cobr", t: TCTeSimp_infCte_cobr, n: 0 }, { e: "infCteSub", t: TCTeSimp_infCte_infCteSub, n: 0 }, { e: "imp", t: TCTeSimp_infCte_imp }, { e: "pgtoVinc", t: TCTeSimp_infCte_pgtoVinc, n: 0, u: ["nPag","idTransacao"] }, { e: "total", t: TCTeSimp_infCte_total }, { e: "autXML", t: TCTeSimp_infCte_autXML, n: 0, x: 10 }, { e: "infRespTec", t: TRespTec, n: 0 }, { e: "infSolicNFF", t: TCTeSimp_infCte_infSolicNFF, n: 0 }, { e: "infPAA", t: TCTeSimp_infCte_infPAA, n: 0 }] } };
export const TCTeSimp_infCTeSupl: ComplexType<TCTeSimp_infCTeSupl> = { id: "TCTeSimp.infCTeSupl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qrCodCTe", t: st$60 }] } };
export const SignedInfoType_CanonicalizationMethod: ComplexType<SignedInfoType_CanonicalizationMethod> = { id: "SignedInfoType.CanonicalizationMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$62, r: 1, f: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" }] };
export const SignedInfoType_SignatureMethod: ComplexType<SignedInfoType_SignatureMethod> = { id: "SignedInfoType.SignatureMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$62, r: 1, f: "http://www.w3.org/2000/09/xmldsig#rsa-sha1" }] };
export const TransformType: ComplexType<TransformType> = { id: "TransformType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st_TTransformURI, r: 1 }], c: { g: "s", i: [{ e: "XPath", t: st$64 }], n: 0, x: -1 } };
export const TransformsType: ComplexType<TransformsType> = { id: "TransformsType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "Transform", t: TransformType, n: 2, x: 2 }] } };
export const ReferenceType_DigestMethod: ComplexType<ReferenceType_DigestMethod> = { id: "ReferenceType.DigestMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$62, r: 1, f: "http://www.w3.org/2000/09/xmldsig#sha1" }] };
export const ReferenceType: ComplexType<ReferenceType> = { id: "ReferenceType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$61 }, { a: "URI", t: st$63, r: 1 }, { a: "Type", t: st$62 }], c: { g: "s", i: [{ e: "Transforms", t: TransformsType, u: ["Algorithm"] }, { e: "DigestMethod", t: ReferenceType_DigestMethod }, { e: "DigestValue", t: st_DigestValueType }] } };
export const SignedInfoType: ComplexType<SignedInfoType> = { id: "SignedInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$61 }], c: { g: "s", i: [{ e: "CanonicalizationMethod", t: SignedInfoType_CanonicalizationMethod }, { e: "SignatureMethod", t: SignedInfoType_SignatureMethod }, { e: "Reference", t: ReferenceType }] } };
export const SignatureValueType: ComplexType<SignatureValueType> = { id: "SignatureValueType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$61 }], tx: st$59 };
export const X509DataType: ComplexType<X509DataType> = { id: "X509DataType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "X509Certificate", t: st$59 }] } };
export const KeyInfoType: ComplexType<KeyInfoType> = { id: "KeyInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$61 }], c: { g: "s", i: [{ e: "X509Data", t: X509DataType }] } };
export const SignatureType: ComplexType<SignatureType> = { id: "SignatureType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$61 }], c: { g: "s", i: [{ e: "SignedInfo", t: SignedInfoType }, { e: "SignatureValue", t: SignatureValueType }, { e: "KeyInfo", t: KeyInfoType }] } };
export const TCTeSimp: ComplexType<TCTeSimp> = { id: "TCTeSimp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infCte", t: TCTeSimp_infCte, u: ["nItem"] }, { e: "infCTeSupl", t: TCTeSimp_infCTeSupl, n: 0 }, { e: "Signature", t: SignatureType, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TProtCTe_infProt: ComplexType<TProtCTe_infProt> = { id: "TProtCTe.infProt", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "Id", t: st$61 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "chCTe", t: st_TChDFe }, { e: "dhRecbto", t: st_TDateTimeUTC }, { e: "nProt", t: st_TProt, n: 0 }, { e: "digVal", t: st_DigestValueType, n: 0 }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }] } };
export const TProtCTe_infFisco: ComplexType<TProtCTe_infFisco> = { id: "TProtCTe.infFisco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cMsg", t: st_TStat }, { e: "xMsg", t: st_TMotivo }] } };
export const TProtCTe: ComplexType<TProtCTe> = { id: "TProtCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "infProt", t: TProtCTe_infProt }, { e: "infFisco", t: TProtCTe_infFisco, n: 0 }, { e: "Signature", t: SignatureType, n: 0, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const cteSimpProc: ComplexType<cteSimpProc> = { id: "cteSimpProc", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "ipTransmissor", t: st_TIPv4 }, { a: "nPortaCon", t: st$0 }, { a: "dhConexao", t: st_TDateTimeUTC }], c: { g: "s", i: [{ e: "CTeSimp", t: TCTeSimp }, { e: "protCTe", t: TProtCTe }] } };
export const TRetCTeSimp: ComplexType<TRetCTeSimp> = { id: "TRetCTeSimp", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "cUF", t: st_TCodUfIBGE }, { e: "verAplic", t: st_TVerAplic }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "protCTe", t: TProtCTe, n: 0 }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `cteSimpProc` (tipo cteSimpProc). */
export const cteSimpProcElement: ElementoRaiz<cteSimpProc> = { nome: "cteSimpProc", ns: "http://www.portalfiscal.inf.br/cte", tipo: cteSimpProc };
/** Elemento raiz `CTeSimp` (tipo TCTeSimp). */
export const CTeSimpElement: ElementoRaiz<TCTeSimp> = { nome: "CTeSimp", ns: "http://www.portalfiscal.inf.br/cte", tipo: TCTeSimp };
/** Elemento raiz `retCTeSimp` (tipo TRetCTeSimp). */
export const retCTeSimpElement: ElementoRaiz<TRetCTeSimp> = { nome: "retCTeSimp", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetCTeSimp };
