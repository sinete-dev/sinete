// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_CTe_400_NT2026.005_RTC_SN_1.01. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * CT-e OS 4.00, modelo 67 (NT 2026.005 v1.01): CTeOS, cteOSProc e retCTeOS, com o infModal (xs:any) ligado como dado ao rodoviário de outros serviços.
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - cte/PL_CTe_400_NT2026.005_RTC_SN_1.01 (PL_CTe_400_NT2026.005 RTC SN_1.01.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "@sinete/schemas";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "cte/os/4.00",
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
 * Tipo Sigla da UF
 * xsd:TUf
 */
export type TUf = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO" | "EX";

/**
 * Informações do Percurso do CT-e Outros Serviços
 * xsd: tipo anônimo de TCTeOS.infCte.ide.infPercurso
 */
export type TCTeOS_infCte_ide_infPercurso = {
  /**
   * Sigla das Unidades da Federação do percurso do veículo.
   * Não é necessário repetir as UF de Início e Fim
   * xsd:TUf
   */
  UFPer: TUf;
};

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
 * Informado para abater as parcelas de antecipação de
 * pagamento, conforme Art. 10. § 4º
 * xsd: tipo anônimo de TCTeOS.infCte.ide.gPagAntecipado
 */
export type TCTeOS_infCte_ide_gPagAntecipado = {
  /**
   * Chave de acesso do CTe de antecipação de pagamento
   * Referência a CTe emitido anteriormente, referente a pagamento antecipado
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   * ocorre 1..1
   */
  chDFePagAnt: string[];
};

/**
 * Grupo de informações de multa e juros
 * xsd: tipo anônimo de TCTeOS.infCte.ide.gMultaJuros
 */
export type TCTeOS_infCte_ide_gMultaJuros = {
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
 * xsd:TModCTOS
 */
export type TModCTOS = "67";

/**
 * Tipo Ambiente
 * xsd:TAmb
 */
export type TAmb = "1" | "2";

/**
 * Tipo Finalidade da CT-e
 * xsd:TFinCTe
 */
export type TFinCTe = "0" | "1" | "3";

/**
 * Tipo processo de emissão do CT-e
 * xsd:TProcEmi
 */
export type TProcEmi = "0" | "3";

/**
 * Tipo Modal transporte Outros Serviços
 * xsd:TModTranspOS
 */
export type TModTranspOS = "01" | "02" | "03" | "04";

/**
 * Tipo Pagamento ou Pagamento Antecipado
 * xsd:TPagAnt, tamanho 1..1
 */
export type TPagAnt = "1" | "3";

/**
 * Identificação do CT-e Outros Serviços
 * xsd: tipo anônimo de TCTeOS.infCte.ide
 */
export type TCTeOS_infCte_ide = {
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
   * Utilizar o código 67 para identificação do CT-e Outros Serviços, emitido em substituição a Nota Fiscal Modelo 7 para transporte de pessoas, valores e excesso de bagagem.
   * xsd:TModCTOS
   */
  mod: TModCTOS;
  /**
   * Série do CT-e OS
   * Preencher com "0" no caso de série única
   * xsd:TSerie, pattern `0|[1-9]{1}[0-9]{0,2}`
   */
  serie: string;
  /**
   * Número do CT-e OS
   * xsd:TNF, pattern `[1-9]{1}[0-9]{0,8}`
   */
  nCT: string;
  /**
   * Data e hora de emissão do CT-e OS
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhEmi: string;
  /**
   * Formato de impressão do DACTE OS
   * Preencher com: 1 - Retrato; 2 - Paisagem.
   */
  tpImp: "1" | "2";
  /**
   * Forma de emissão do CT-e
   * Preencher com:
   * 1 - Normal;
   * 2 - Contingência Offline;
   * 7 - Autorização pela SVC-RS;
   * 8 - Autorização pela SVC-SP
   */
  tpEmis: "1" | "2" | "7" | "8";
  /**
   * Digito Verificador da chave de acesso do CT-e
   * Informar o dígito  de controle da chave de acesso do CT-e, que deve ser calculado com a aplicação do algoritmo módulo 11 (base 2,9) da chave de acesso.
   * pattern `[0-9]{1}`
   */
  cDV: string;
  /**
   * Tipo do Ambiente
   * Preencher com:1 - Produção; 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Tipo do CT-e OS
   * Preencher com:
   * 0 - CT-e Normal;
   * 1 - CT-e Complementar;
   * 3 - CT-e de Substituição.
   * xsd:TFinCTe
   */
  tpCTe: TFinCTe;
  /**
   * Identificador do processo de emissão do CTe OS
   * Preencher com: 								0 - emissão de CTe com aplicativo do contribuinte;
   * 3 - emissão CTe pelo contribuinte com aplicativo fornecido pelo Fisco.
   * xsd:TProcEmi
   */
  procEmi: TProcEmi;
  /**
   * Versão do processo de emissão
   * Iinformar a versão do aplicativo emissor de CT-e.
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
   * Modal do CT-e OS
   * Preencher com:
   * 01-Rodoviário;
   * 02- Aéreo;
   * 03 - Aquaviário;
   * 04 - Ferroviário.
   * xsd:TModTranspOS
   */
  modal: TModTranspOS;
  /**
   * Tipo do Serviço
   * Preencher com:
   * 6 - Transporte de Pessoas;
   * 7 - Transporte de Valores;
   * 8 - Excesso de Bagagem.
   */
  tpServ: "6" | "7" | "8";
  /**
   * Indicador da IE do tomador:
   * 1 – Contribuinte ICMS;
   * 2 – Contribuinte isento de inscrição;
   * 9 – Não Contribuinte
   * Aplica-se ao tomador que for indicado no toma3 ou toma4
   */
  indIEToma: "1" | "2" | "9";
  /**
   * Código do Município de início da prestação
   * Utilizar a tabela do IBGE. Informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunIni?: string;
  /**
   * Nome do Município do início da prestação
   * Informar 'EXTERIOR' para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMunIni?: string;
  /**
   * UF do início da prestação
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFIni?: TUf;
  /**
   * Código do Município de término da prestação
   * Utilizar a tabela do IBGE. Informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFim?: string;
  /**
   * Nome do Município do término da prestação
   * Informar 'EXTERIOR' para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMunFim?: string;
  /**
   * UF do término da prestação
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFFim?: TUf;
  /**
   * Informações do Percurso do CT-e Outros Serviços
   * ocorre 0..25
   */
  infPercurso?: TCTeOS_infCte_ide_infPercurso[];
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
   * Este campo é opcional e apenas deve ser informado quando pagamento que ocorre antes da prestação do serviço e na DFe de fornecimento associada a esses pagamentos, demais hipóteses de prestação de serviço sem antecipação não devem preencher.
   * xsd:TPagAnt, tamanho 1..1
   */
  tpPagAnt?: TPagAnt;
  /**
   * Grupo de antecipação de pagamento
   * Informado para abater as parcelas de antecipação de
   * pagamento, conforme Art. 10. § 4º
   */
  gPagAntecipado?: TCTeOS_infCte_ide_gPagAntecipado;
  /** Grupo de informações de multa e juros */
  gMultaJuros?: TCTeOS_infCte_ide_gMultaJuros;
};

/**
 * Campo de uso livre do contribuinte
 * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
 * xsd: tipo anônimo de TCTeOS.infCte.compl.ObsCont
 */
export type TCTeOS_infCte_compl_ObsCont = {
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
 * xsd: tipo anônimo de TCTeOS.infCte.compl.ObsFisco
 */
export type TCTeOS_infCte_compl_ObsFisco = {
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
 * xsd: tipo anônimo de TCTeOS.infCte.compl
 */
export type TCTeOS_infCte_compl = {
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
   * Funcionário emissor do CTe
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xEmi?: string;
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
  ObsCont?: TCTeOS_infCte_compl_ObsCont[];
  /**
   * Campo de uso livre do contribuinte
   * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
   * ocorre 0..10
   */
  ObsFisco?: TCTeOS_infCte_compl_ObsFisco[];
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
 * Identificação do Emitente do CT-e OS
 * xsd: tipo anônimo de TCTeOS.infCte.emit
 */
export type TCTeOS_infCte_emit = {
  /**
   * CNPJ do emitente
   * Informar zeros não significativos
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Inscrição Estadual do Emitente
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE: string;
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
   * 3=Regime Normal;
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
};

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
 * Informações do Tomador/Usuário do Serviço
 * Opcional para Excesso de Bagagem
 * xsd: tipo anônimo de TCTeOS.infCte.toma
 */
export type TCTeOS_infCte_toma = {
  /**
   * Inscrição Estadual
   * Informar a IE do tomador ou ISENTO se tomador é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o tomador não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão social ou nome do tomador
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Nome fantasia
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xFant?: string;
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
 * Componentes do Valor da Prestação
 * xsd: tipo anônimo de TCTeOS.infCte.vPrest.Comp
 */
export type TCTeOS_infCte_vPrest_Comp = {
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
 * Valores da Prestação de Serviço
 * xsd: tipo anônimo de TCTeOS.infCte.vPrest
 */
export type TCTeOS_infCte_vPrest = {
  /**
   * Valor Total da Prestação do Serviço
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTPrest: string;
  /**
   * Valor Líquido da Prestação SEM tributos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTPrestLiq?: string;
  /**
   * Valor a Receber
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRec: string;
  /**
   * Componentes do Valor da Prestação
   * ocorre 0..n
   */
  Comp?: TCTeOS_infCte_vPrest_Comp[];
};

/**
 * Prestação sujeito à tributação normal do ICMS
 * xsd: tipo anônimo de TImpOS.ICMS00
 */
export type TImpOS_ICMS00 = {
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
 * xsd: tipo anônimo de TImpOS.ICMS20
 */
export type TImpOS_ICMS20 = {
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
 * xsd: tipo anônimo de TImpOS.ICMS45
 */
export type TImpOS_ICMS45 = {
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
 * ICMS Outros
 * xsd: tipo anônimo de TImpOS.ICMS90
 */
export type TImpOS_ICMS90 = {
  /**
   * Classificação Tributária do Serviço
   * 90 - Outros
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
 * xsd: tipo anônimo de TImpOS.ICMSOutraUF
 */
export type TImpOS_ICMSOutraUF = {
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
 * xsd: tipo anônimo de TImpOS.ICMSSN
 */
export type TImpOS_ICMSSN = {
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
 * xsd: tipo anônimo de TImpOS.gICMSPrevistoPagtoAntecip
 */
export type TImpOS_gICMSPrevistoPagtoAntecip = {
  /**
   * Valor do ICMS a incidir no momento do fornecimento futuro.
   * Observação: Em cenários onde não há valor de ICMS devido, informar 0.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSPrevisto: string;
};

/**
 * Tipo Dados do Imposto para CT-e OS
 * xsd: TImpOS
 */
export type TImpOS = {

} & (
  ({
  /** Prestação sujeito à tributação normal do ICMS */
  ICMS00: TImpOS_ICMS00;
  ICMS20?: never; ICMS45?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Prestação sujeito à tributação com redução de BC do ICMS */
  ICMS20: TImpOS_ICMS20;
  ICMS00?: never; ICMS45?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS  Isento, não Tributado ou diferido */
  ICMS45: TImpOS_ICMS45;
  ICMS00?: never; ICMS20?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS Outros */
  ICMS90: TImpOS_ICMS90;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMSOutraUF?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** ICMS devido à UF de origem da prestação, quando  diferente da UF do emitente */
  ICMSOutraUF: TImpOS_ICMSOutraUF;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS90?: never; ICMSSN?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Simples Nacional */
  ICMSSN: TImpOS_ICMSSN;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS90?: never; ICMSOutraUF?: never; gICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Grupo utilizado exclusivamente na determinação da BC de IBS e CBS em cenários específicos de pagamento antecipado
   * informar nas hipóteses:
   * - tpPagAnt = 1 - Pagamento Antecipado
   * - tpOperGov = 4-Recebimento do pagamento com fornecimento posterior.
   */
  gICMSPrevistoPagtoAntecip: TImpOS_gICMSPrevistoPagtoAntecip;
  ICMS00?: never; ICMS20?: never; ICMS45?: never; ICMS90?: never; ICMSOutraUF?: never; ICMSSN?: never;
})
);

/**
 * Informações do ICMS de partilha com a UF de término do serviço de transporte na operação interestadual
 * Grupo a ser informado nas prestações interestaduais para consumidor final, não contribuinte do ICMS
 * xsd: tipo anônimo de TCTeOS.infCte.imp.ICMSUFFim
 */
export type TCTeOS_infCte_imp_ICMSUFFim = {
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
 * Informações dos tributos federais
 * Grupo a ser informado nas prestações interestaduais para consumidor final, não contribuinte do ICMS
 * xsd: tipo anônimo de TCTeOS.infCte.imp.infTribFed
 */
export type TCTeOS_infCte_imp_infTribFed = {
  /**
   * Valor do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS?: string;
  /**
   * Valor COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS?: string;
  /**
   * Valor de Imposto de Renda
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIR?: string;
  /**
   * Valor do INSS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vINSS?: string;
  /**
   * Valor do CSLL
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCSLL?: string;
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
 * Informações relativas aos Impostos
 * xsd: tipo anônimo de TCTeOS.infCte.imp
 */
export type TCTeOS_infCte_imp = {
  /** Informações relativas ao ICMS */
  ICMS: TImpOS;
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
  ICMSUFFim?: TCTeOS_infCte_imp_ICMSUFFim;
  /**
   * Informações dos tributos federais
   * Grupo a ser informado nas prestações interestaduais para consumidor final, não contribuinte do ICMS
   */
  infTribFed?: TCTeOS_infCte_imp_infTribFed;
  /** Grupo de informações do IBS e CBS */
  IBSCBS?: TTribCTe;
  /**
   * Valor total do documento fiscal (vTPrest + IBS + CBS)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotDFe?: string;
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
 * xsd: tipo anônimo de TCTeOS.infCte.pgtoVinc
 */
export type TCTeOS_infCte_pgtoVinc = {
  /**
   * Dados de cada pagamento previsto
   * ocorre 1..99
   */
  pgto: TPagamentoRTC[];
};

/**
 * Informações de quantidades da Carga do CT-e
 * Para Transporte de Pessoas indicar número de passageiros, para excesso de bagagem e transporte de valores indicar número de Volumes/Malotes
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infServico.infQ
 */
export type TCTeOS_infCte_infCTeNorm_infServico_infQ = {
  /**
   * Quantidade
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qCarga: string;
};

/**
 * Informações da Prestação do Serviço
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infServico
 */
export type TCTeOS_infCte_infCTeNorm_infServico = {
  /**
   * Descrição do Serviço prestado
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xDescServ: string;
  /**
   * Informações de quantidades da Carga do CT-e
   * Para Transporte de Pessoas indicar número de passageiros, para excesso de bagagem e transporte de valores indicar número de Volumes/Malotes
   */
  infQ?: TCTeOS_infCte_infCTeNorm_infServico_infQ;
};

/**
 * Informações dos documentos referenciados
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infDocRef
 */
export type TCTeOS_infCte_infCTeNorm_infDocRef = {

} & (
  ({
  /**
   * Número
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc: string;
  /**
   * Série
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  serie?: string;
  /**
   * Subsérie
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  subserie?: string;
  /**
   * Data de Emissão
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dEmi: string;
  /**
   * Valor Transportado
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDoc?: string;
  chBPe?: never;
})
  | ({
  /**
   * Chave de acesso do BP-e que possui eventos excesso de bagagem
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chBPe: string;
  nDoc?: never; serie?: never; subserie?: never; dEmi?: never; vDoc?: never;
})
);

/**
 * Informações de Seguro da Carga
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.seg
 */
export type TCTeOS_infCte_infCTeNorm_seg = {
  /**
   * Responsável pelo seguro
   * Preencher com:
   * 4 - Emitente do CT-e;
   * 5 - Tomador de Serviço.
   * tamanho 1..1
   */
  respSeg: "4" | "5";
  /**
   * Nome da Seguradora
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xSeg?: string;
  /**
   * Número da Apólice
   * Obrigatório pela lei 11.442/07 (RCTRC)
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nApol?: string;
};

/**
 * Proprietário ou possuidor do Veículo.
 * Só preenchido quando o veículo não pertencer à empresa emitente do CT-e OS
 * xsd: tipo anônimo de rodoOS.veic.prop
 */
export type rodoOS_veic_prop = {
  /**
   * Razão Social ou Nome do proprietário
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Inscrição Estadual
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * UF
   * xsd:TUf
   */
  UF?: TUf;
  /**
   * Tipo Proprietário ou possuidor
   * Preencher com:
   * 0-TAC – Agregado;
   * 1-TAC Independente; ou
   * 2 – Outros.
   */
  tpProp: "0" | "1" | "2";
} & (
  ({
  /**
   * Número do CPF
   * Informar os zeros não significativos.
   * xsd:TCpf, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
  | ({
  /**
   * Número do CNPJ
   * Informar os zeros não significativos.
   * xsd:TCnpjOpc, pattern `[0-9]{0}|[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
) & (
  ({
  /**
   * Termo de Autorização de Fretamento – TAF
   * De acordo com a Resolução ANTT nº 4.777/2015
   * xsd:TTermoAutFreta, tamanho 0..12, pattern `[0-9]{12}`
   */
  TAF: string;
  NroRegEstadual?: never;
})
  | ({
  /**
   * Número do Registro Estadual
   * Registro obrigatório do emitente do CT-e OS junto à Agência Reguladora  Estadual
   * xsd:TNroRegEstadual, tamanho 0..25, pattern `[0-9]{25}`
   */
  NroRegEstadual: string;
  TAF?: never;
})
);

/**
 * Dados do Veículo
 * xsd: tipo anônimo de rodoOS.veic
 */
export type rodoOS_veic = {
  /**
   * Placa do veículo
   * xsd:TPlaca, pattern `[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}`
   */
  placa: string;
  /**
   * RENAVAM do veículo
   * xsd:TString, tamanho 9..11, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  RENAVAM?: string;
  /**
   * Proprietário ou possuidor do Veículo.
   * Só preenchido quando o veículo não pertencer à empresa emitente do CT-e OS
   */
  prop?: rodoOS_veic_prop;
  /**
   * UF em que veículo está licenciado
   * Sigla da UF de licenciamento do veículo.
   * xsd:TUf
   */
  UF?: TUf;
};

/**
 * Dados do fretamento (apenas para Transporte de Pessoas)
 * xsd: tipo anônimo de rodoOS.infFretamento
 */
export type rodoOS_infFretamento = {
  /**
   * Tipo Fretamento
   * Preencher com:
   * 1 - Eventual 2 - Continuo
   */
  tpFretamento: "1" | "2";
  /**
   * Data e hora da viagem (Apenas para fretamento eventual)
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhViagem?: string;
};

/**
 * Informações do modal Rodoviário
 * xsd: tipo anônimo de rodoOS
 */
export type rodoOS = {
  /** Dados do Veículo */
  veic?: rodoOS_veic;
  /** Dados do fretamento (apenas para Transporte de Pessoas) */
  infFretamento?: rodoOS_infFretamento;
} & (
  ({
  /**
   * Termo de Autorização de Fretamento – TAF
   * Registro obrigatório do emitente do CT-e OS junto à ANTT, de acordo com a Resolução ANTT nº 4.777/2015
   * xsd:TTermoAutFreta, tamanho 0..12, pattern `[0-9]{12}`
   */
  TAF: string;
  NroRegEstadual?: never;
})
  | ({
  /**
   * Número do Registro Estadual
   * Registro obrigatório do emitente do CT-e OS junto à Agência Reguladora  Estadual.
   * xsd:TNroRegEstadual, tamanho 0..25, pattern `[0-9]{25}`
   */
  NroRegEstadual: string;
  TAF?: never;
})
);

/**
 * Informações do modal
 * Obrigatório para Pessoas e Bagagem
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infModal
 */
export type TCTeOS_infCte_infCTeNorm_infModal = {
  /**
   * Versão do leiaute específico para o Modal
   * @attribute pattern `4\.(0[0-9]|[1-9][0-9])`
   */
  versaoModal: string;
} & (
  ({
  /** Informações do modal Rodoviário */
  rodoOS: rodoOS;
})
);

/**
 * Informações do CT-e de substituição
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infCteSub
 */
export type TCTeOS_infCte_infCTeNorm_infCteSub = {
  /**
   * Chave de acesso do CT-e a ser substituído (original)
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCte: string;
};

/**
 * Dados da fatura
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.cobr.fat
 */
export type TCTeOS_infCte_infCTeNorm_cobr_fat = {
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
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.cobr.dup
 */
export type TCTeOS_infCte_infCTeNorm_cobr_dup = {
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
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.cobr
 */
export type TCTeOS_infCte_infCTeNorm_cobr = {
  /** Dados da fatura */
  fat?: TCTeOS_infCte_infCTeNorm_cobr_fat;
  /**
   * Dados das duplicatas
   * ocorre 0..n
   */
  dup?: TCTeOS_infCte_infCTeNorm_cobr_dup[];
};

/**
 * Componentes do Valor da GTVe
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infGTVe.Comp
 */
export type TCTeOS_infCte_infCTeNorm_infGTVe_Comp = {
  /**
   * Tipo do Componente
   * 1-Custodia
   * 2-Embarque
   * 3-Tempo de espera
   * 4-Malote
   * 5-Ad Valorem
   * 6-Outros
   */
  tpComp: "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Valor do componente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vComp: string;
  /**
   * Nome do componente (informar apenas para outros)
   * Exemplos: FRETE PESO, FRETE VALOR, SEC/CAT, ADEME, AGENDAMENTO, etc
   * xsd:TString, tamanho 0..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xComp?: string;
};

/**
 * Informações das GTV-e relacionadas ao CT-e OS
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm.infGTVe
 */
export type TCTeOS_infCte_infCTeNorm_infGTVe = {
  /**
   * Chave de acesso da GTV-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
  /**
   * Componentes do Valor da GTVe
   * ocorre 1..n
   */
  Comp: TCTeOS_infCte_infCTeNorm_infGTVe_Comp[];
};

/**
 * Grupo de informações do CT-e OS Normal
 * xsd: tipo anônimo de TCTeOS.infCte.infCTeNorm
 */
export type TCTeOS_infCte_infCTeNorm = {
  /** Informações da Prestação do Serviço */
  infServico: TCTeOS_infCte_infCTeNorm_infServico;
  /**
   * Informações dos documentos referenciados
   * ocorre 0..n
   */
  infDocRef?: TCTeOS_infCte_infCTeNorm_infDocRef[];
  /**
   * Informações de Seguro da Carga
   * ocorre 0..n
   */
  seg?: TCTeOS_infCte_infCTeNorm_seg[];
  /**
   * Informações do modal
   * Obrigatório para Pessoas e Bagagem
   */
  infModal?: TCTeOS_infCte_infCTeNorm_infModal;
  /** Informações do CT-e de substituição */
  infCteSub?: TCTeOS_infCte_infCTeNorm_infCteSub;
  /**
   * Chave de acesso do CT-e Cancelado
   * Somente para Transporte de Valores
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  refCTeCanc?: string;
  /** Dados da cobrança do CT-e */
  cobr?: TCTeOS_infCte_infCTeNorm_cobr;
  /**
   * Informações das GTV-e relacionadas ao CT-e OS
   * ocorre 0..n
   */
  infGTVe?: TCTeOS_infCte_infCTeNorm_infGTVe[];
};

/**
 * Detalhamento do CT-e complementado
 * xsd: tipo anônimo de TCTeOS.infCte.infCteComp
 */
export type TCTeOS_infCte_infCteComp = {
  /**
   * Chave do CT-e complementado
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
};

/**
 * Autorizados para download do XML do DF-e
 * Informar CNPJ ou CPF. Preencher os zeros não significativos.
 * xsd: tipo anônimo de TCTeOS.infCte.autXML
 */
export type TCTeOS_infCte_autXML = {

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
 * Informações do CT-e Outros Serviços
 * xsd: tipo anônimo de TCTeOS.infCte
 */
export type TCTeOS_infCte = {
  /**
   * Versão do leiaute
   * Ex: "4.00"
   * @attribute xsd:TVerCTe, pattern `4\.00`
   */
  versao: string;
  /**
   * Identificador da tag a ser assinada
   * Informar a chave de acesso do CT-e OS e precedida do literal "CTe"
   * @attribute pattern `CTe[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  Id: string;
  /** Identificação do CT-e Outros Serviços */
  ide: TCTeOS_infCte_ide;
  /** Dados complementares do CT-e para fins operacionais ou comerciais */
  compl?: TCTeOS_infCte_compl;
  /** Identificação do Emitente do CT-e OS */
  emit: TCTeOS_infCte_emit;
  /**
   * Informações do Tomador/Usuário do Serviço
   * Opcional para Excesso de Bagagem
   */
  toma?: TCTeOS_infCte_toma;
  /** Valores da Prestação de Serviço */
  vPrest: TCTeOS_infCte_vPrest;
  /** Informações relativas aos Impostos */
  imp: TCTeOS_infCte_imp;
  /** Grupo de informações da vínculação com a transação de pagamento */
  pgtoVinc?: TCTeOS_infCte_pgtoVinc;
  /**
   * Autorizados para download do XML do DF-e
   * Informar CNPJ ou CPF. Preencher os zeros não significativos.
   * ocorre 0..10
   */
  autXML?: TCTeOS_infCte_autXML[];
  /** Informações do Responsável Técnico pela emissão do DF-e */
  infRespTec?: TRespTec;
} & (
  ({
  /** Grupo de informações do CT-e OS Normal */
  infCTeNorm: TCTeOS_infCte_infCTeNorm;
  infCteComp?: never;
})
  | ({
  /**
   * Detalhamento do CT-e complementado
   * ocorre 1..10
   */
  infCteComp: TCTeOS_infCte_infCteComp[];
  infCTeNorm?: never;
})
);

/**
 * Informações suplementares do CT-e
 * xsd: tipo anônimo de TCTeOS.infCTeSupl
 */
export type TCTeOS_infCTeSupl = {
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
 * Tipo Conhecimento de Transporte Eletrônico Outros Serviços (Modelo 67)
 * xsd: TCTeOS
 */
export type TCTeOS = {
  /**
   * Versão do leiaute
   * @attribute xsd:TVerCTe, pattern `4\.00`
   */
  versao: string;
  /** Informações do CT-e Outros Serviços */
  infCte: TCTeOS_infCte;
  /** Informações suplementares do CT-e */
  infCTeSupl?: TCTeOS_infCTeSupl;
  Signature: SignatureType;
};

/**
 * Dados do protocolo de status
 * xsd: tipo anônimo de TProtCTeOS.infProt
 */
export type TProtCTeOS_infProt = {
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
   * Chaves de acesso da CT-e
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
 * xsd: tipo anônimo de TProtCTeOS.infFisco
 */
export type TProtCTeOS_infFisco = {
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
 * Tipo Protocolo de status resultado do processamento do CT-e OS (Modelo 67)
 * xsd: TProtCTeOS
 */
export type TProtCTeOS = {
  /** @attribute xsd:TVerCTe, pattern `4\.00` */
  versao: string;
  /** Dados do protocolo de status */
  infProt: TProtCTeOS_infProt;
  /** Mensagem do Fisco */
  infFisco?: TProtCTeOS_infFisco;
  Signature?: SignatureType;
};

/**
 * CT-e OS processado
 * xsd: tipo anônimo de cteOSProc
 */
export type cteOSProc = {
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
  CTeOS: TCTeOS;
  protCTe: TProtCTeOS;
};

/**
 * Tipo Retorno do Pedido de Autorização de CT-e OS (Modelo 67)
 * xsd: TRetCTeOS
 */
export type TRetCTeOS = {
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
  protCTe?: TProtCTeOS;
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
const st_TModCTOS: SimpleType = { b: "string", e: ["67"], nm: "TModCTOS" };
const st$4: SimpleType = { b: "string", p: [["0|[1-9]{1}[0-9]{0,2}"]], nm: "TSerie" };
const st_TNF: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,8}"]], nm: "TNF" };
const st$5: SimpleType = { b: "string", e: ["1","2"] };
const st$6: SimpleType = { b: "string", e: ["1","2","7","8"] };
const st$7: SimpleType = { b: "string", p: [["[0-9]{1}"]] };
const st_TAmb: SimpleType = { b: "string", e: ["1","2"], nm: "TAmb" };
const st_TFinCTe: SimpleType = { b: "string", e: ["0","1","3"], nm: "TFinCTe" };
const st_TProcEmi: SimpleType = { b: "string", e: ["0","3"], nm: "TProcEmi" };
const st$8: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TString" };
const st_TCodMunIBGE: SimpleType = { b: "string", p: [["[0-9]{7}"]], nm: "TCodMunIBGE" };
const st$9: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 60, nm: "TString" };
const st_TUf: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX"], nm: "TUf" };
const st_TModTranspOS: SimpleType = { b: "string", e: ["01","02","03","04"], nm: "TModTranspOS" };
const st$10: SimpleType = { b: "string", e: ["6","7","8"] };
const st$11: SimpleType = { b: "string", e: ["1","2","9"] };
const st$12: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 256, nm: "TString" };
const st_TEnteGov: SimpleType = { b: "string", e: ["1","2","3","4","5","6"], nm: "TEnteGov" };
const st_TDec_0302_04RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302_04RTC" };
const st_TOperCompraGov: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TOperCompraGov" };
const st_TChDFeRTC: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFeRTC" };
const st_TPagAnt: SimpleType = { b: "string", e: ["1","3"], mn: 1, mx: 1, nm: "TPagAnt" };
const st_TChDFe: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st$13: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 15, nm: "TString" };
const st$14: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 30, nm: "TString" };
const st$15: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2000, nm: "TString" };
const st$16: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 160, nm: "TString" };
const st_TCnpj: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpj" };
const st$17: SimpleType = { b: "string", p: [["[0-9]{2,14}"]], mx: 14, nm: "TIe" };
const st_TUF_sem_EX: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"], nm: "TUF_sem_EX" };
const st_TFone: SimpleType = { b: "string", p: [["[0-9]{6,14}"]], nm: "TFone" };
const st_TCRT: SimpleType = { b: "string", e: ["1","2","3","4"], mn: 1, mx: 1, nm: "TCRT" };
const st$18: SimpleType = { b: "string", mn: 8, mx: 9 };
const st_TRegimeIBSCBS: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TRegimeIBSCBS" };
const st_TCnpjOpc: SimpleType = { b: "string", p: [["[0-9]{0}|[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjOpc" };
const st_TCpf: SimpleType = { b: "string", p: [["[0-9]{11}"]], nm: "TCpf" };
const st$19: SimpleType = { b: "string", p: [["[0-9]{0,14}|ISENTO"]], mx: 14, nm: "TIeDest" };
const st$20: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 255, nm: "TString" };
const st$21: SimpleType = { b: "string", p: [["[0-9]{1,4}"]] };
const st$22: SimpleType = { b: "string", p: [["[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}"]], mn: 1, mx: 60, nm: "TEmail" };
const st_TDec_1302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302" };
const st$23: SimpleType = { b: "string", e: ["00"] };
const st_TDec_0302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302" };
const st$24: SimpleType = { b: "string", e: ["20"] };
const st_TDec_0302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302Opc" };
const st$25: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[!-ÿ]{8}|[!-ÿ]{10}"]], mx: 10, nm: "TString" };
const st$26: SimpleType = { b: "string", e: ["40","41","51"] };
const st$27: SimpleType = { b: "string", e: ["90"] };
const st$28: SimpleType = { b: "string", e: ["1"] };
const st_TCST: SimpleType = { b: "string", p: [["\\d{3}"]], nm: "TCST" };
const st_TcClassTrib: SimpleType = { b: "string", p: [["\\d{6}"]], nm: "TcClassTrib" };
const st_TIndDoacao: SimpleType = { b: "string", e: ["1"], nm: "TIndDoacao" };
const st_TDec1302RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec1302RTC" };
const st$29: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}"]] };
const st$30: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 35, nm: "TStringRTC" };
const st$31: SimpleType = { b: "string", p: [["[0-9]{2}"]] };
const st_TCnpjRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjRTC" };
const st_TCnpjBaseRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{8}"]], nm: "TCnpjBaseRTC" };
const st_TDec_1104: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104" };
const st$32: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 3, nm: "TString" };
const st_TData: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TData" };
const st$33: SimpleType = { b: "string", e: ["4","5"], mn: 1, mx: 1 };
const st$34: SimpleType = { b: "string", p: [["4\\.(0[0-9]|[1-9][0-9])"]] };
const st_TTermoAutFreta: SimpleType = { b: "string", p: [["[0-9]{12}"]], mx: 12, nm: "TTermoAutFreta" };
const st_TNroRegEstadual: SimpleType = { b: "string", p: [["[0-9]{25}"]], mx: 25, nm: "TNroRegEstadual" };
const st$35: SimpleType = { b: "string", p: [["[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}"]], nm: "TPlaca" };
const st$36: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 9, mx: 11, nm: "TString" };
const st$37: SimpleType = { b: "string", e: ["0","1","2"] };
const st_TDec_1302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302Opc" };
const st$38: SimpleType = { b: "string", e: ["1","2","3","4","5","6"] };
const st$39: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 0, mx: 15, nm: "TString" };
const st$40: SimpleType = { b: "string", p: [["[0-9]{7,12}"]] };
const st$41: SimpleType = { b: "string", p: [["[0-9]{3}"]] };
const st$42: SimpleType = { b: "base64Binary", l: 20 };
const st$43: SimpleType = { b: "string", p: [["((HTTPS?|https?)://.*\\?chCTe=[0-9]{6}[A-Z0-9]{12}[0-9]{26}&tpAmb=[1-2](&sign=[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1})?)"]], mn: 50, mx: 1000 };
const st$44: SimpleType = { b: "ID" };
const st$45: SimpleType = { b: "anyURI" };
const st$46: SimpleType = { b: "anyURI", mn: 2 };
const st_TTransformURI: SimpleType = { b: "anyURI", e: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature","http://www.w3.org/TR/2001/REC-xml-c14n-20010315"], nm: "TTransformURI" };
const st$47: SimpleType = { b: "string" };
const st_DigestValueType: SimpleType = { b: "base64Binary", nm: "DigestValueType" };
const st$48: SimpleType = { b: "base64Binary" };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st_TProt: SimpleType = { b: "string", p: [["[0-9]{15}"]], nm: "TProt" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const TCTeOS_infCte_ide_infPercurso: ComplexType<TCTeOS_infCte_ide_infPercurso> = { id: "TCTeOS.infCte.ide.infPercurso", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "UFPer", t: st_TUf }] } };
export const TCompraGovReduzido: ComplexType<TCompraGovReduzido> = { id: "TCompraGovReduzido", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpEnteGov", t: st_TEnteGov }, { e: "pRedutor", t: st_TDec_0302_04RTC }, { e: "tpOperGov", t: st_TOperCompraGov }, { e: "refDFeAnt", t: st_TChDFeRTC, n: 0, x: 99 }] } };
export const TCTeOS_infCte_ide_gPagAntecipado: ComplexType<TCTeOS_infCte_ide_gPagAntecipado> = { id: "TCTeOS.infCte.ide.gPagAntecipado", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chDFePagAnt", t: st_TChDFe }], x: 99 } };
export const TCTeOS_infCte_ide_gMultaJuros: ComplexType<TCTeOS_infCte_ide_gMultaJuros> = { id: "TCTeOS.infCte.ide.gMultaJuros", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTeRef", t: st_TChDFe }] } };
export const TCTeOS_infCte_ide: ComplexType<TCTeOS_infCte_ide> = { id: "TCTeOS.infCte.ide", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "cCT", t: st$2 }, { e: "CFOP", t: st_TCfop }, { e: "natOp", t: st$3 }, { e: "mod", t: st_TModCTOS }, { e: "serie", t: st$4 }, { e: "nCT", t: st_TNF }, { e: "dhEmi", t: st_TDateTimeUTC }, { e: "tpImp", t: st$5 }, { e: "tpEmis", t: st$6 }, { e: "cDV", t: st$7 }, { e: "tpAmb", t: st_TAmb }, { e: "tpCTe", t: st_TFinCTe }, { e: "procEmi", t: st_TProcEmi }, { e: "verProc", t: st$8 }, { e: "cMunEnv", t: st_TCodMunIBGE }, { e: "xMunEnv", t: st$9 }, { e: "UFEnv", t: st_TUf }, { e: "modal", t: st_TModTranspOS }, { e: "tpServ", t: st$10 }, { e: "indIEToma", t: st$11 }, { e: "cMunIni", t: st_TCodMunIBGE, n: 0 }, { e: "xMunIni", t: st$9, n: 0 }, { e: "UFIni", t: st_TUf, n: 0 }, { e: "cMunFim", t: st_TCodMunIBGE, n: 0 }, { e: "xMunFim", t: st$9, n: 0 }, { e: "UFFim", t: st_TUf, n: 0 }, { e: "infPercurso", t: TCTeOS_infCte_ide_infPercurso, n: 0, x: 25 }, { g: "s", i: [{ e: "dhCont", t: st_TDateTimeUTC }, { e: "xJust", t: st$12 }], n: 0 }, { e: "gCompraGov", t: TCompraGovReduzido, n: 0 }, { e: "tpPagAnt", t: st_TPagAnt, n: 0 }, { e: "gPagAntecipado", t: TCTeOS_infCte_ide_gPagAntecipado, n: 0 }, { e: "gMultaJuros", t: TCTeOS_infCte_ide_gMultaJuros, n: 0 }] } };
export const TCTeOS_infCte_compl_ObsCont: ComplexType<TCTeOS_infCte_compl_ObsCont> = { id: "TCTeOS.infCte.compl.ObsCont", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$16 }] } };
export const TCTeOS_infCte_compl_ObsFisco: ComplexType<TCTeOS_infCte_compl_ObsFisco> = { id: "TCTeOS.infCte.compl.ObsFisco", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$3 }] } };
export const TCTeOS_infCte_compl: ComplexType<TCTeOS_infCte_compl> = { id: "TCTeOS.infCte.compl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xCaracAd", t: st$13, n: 0 }, { e: "xCaracSer", t: st$14, n: 0 }, { e: "xEmi", t: st$8, n: 0 }, { e: "xObs", t: st$15, n: 0 }, { e: "ObsCont", t: TCTeOS_infCte_compl_ObsCont, n: 0, x: 10 }, { e: "ObsFisco", t: TCTeOS_infCte_compl_ObsFisco, n: 0, x: 10 }] } };
export const TEndeEmi: ComplexType<TEndeEmi> = { id: "TEndeEmi", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$9 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$9 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$9 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUF_sem_EX }, { e: "fone", t: st_TFone, n: 0 }] } };
export const TCTeOS_infCte_emit: ComplexType<TCTeOS_infCte_emit> = { id: "TCTeOS.infCte.emit", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "IE", t: st$17 }, { e: "IEST", t: st$17, n: 0 }, { e: "xNome", t: st$9 }, { e: "xFant", t: st$9, n: 0 }, { e: "enderEmit", t: TEndeEmi }, { e: "CRT", t: st_TCRT }, { e: "ISUFEmit", t: st$18, n: 0 }, { e: "tpRegimeIBSCBS", t: st_TRegimeIBSCBS, n: 0 }] } };
export const TEndereco: ComplexType<TEndereco> = { id: "TEndereco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$20 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$9 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$9 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUf }, { e: "cPais", t: st$21, n: 0 }, { e: "xPais", t: st$9, n: 0 }] } };
export const TCTeOS_infCte_toma: ComplexType<TCTeOS_infCte_toma> = { id: "TCTeOS.infCte.toma", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$19, n: 0 }, { e: "xNome", t: st$9 }, { e: "xFant", t: st$9, n: 0 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderToma", t: TEndereco }, { e: "email", t: st$22, n: 0 }] } };
export const TCTeOS_infCte_vPrest_Comp: ComplexType<TCTeOS_infCte_vPrest_Comp> = { id: "TCTeOS.infCte.vPrest.Comp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xNome", t: st$13 }, { e: "vComp", t: st_TDec_1302 }] } };
export const TCTeOS_infCte_vPrest: ComplexType<TCTeOS_infCte_vPrest> = { id: "TCTeOS.infCte.vPrest", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vTPrest", t: st_TDec_1302 }, { e: "vTPrestLiq", t: st_TDec_1302, n: 0 }, { e: "vRec", t: st_TDec_1302 }, { e: "Comp", t: TCTeOS_infCte_vPrest_Comp, n: 0, x: -1 }] } };
export const TImpOS_ICMS00: ComplexType<TImpOS_ICMS00> = { id: "TImpOS.ICMS00", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$23 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }] } };
export const TImpOS_ICMS20: ComplexType<TImpOS_ICMS20> = { id: "TImpOS.ICMS20", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$24 }, { e: "pRedBC", t: st_TDec_0302Opc }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$25 }], n: 0 }] } };
export const TImpOS_ICMS45: ComplexType<TImpOS_ICMS45> = { id: "TImpOS.ICMS45", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$26 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$25 }], n: 0 }] } };
export const TImpOS_ICMS90: ComplexType<TImpOS_ICMS90> = { id: "TImpOS.ICMS90", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$27 }, { e: "pRedBC", t: st_TDec_0302Opc, n: 0 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { e: "vCred", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$25 }], n: 0 }] } };
export const TImpOS_ICMSOutraUF: ComplexType<TImpOS_ICMSOutraUF> = { id: "TImpOS.ICMSOutraUF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$27 }, { e: "pRedBCOutraUF", t: st_TDec_0302Opc, n: 0 }, { e: "vBCOutraUF", t: st_TDec_1302 }, { e: "pICMSOutraUF", t: st_TDec_0302 }, { e: "vICMSOutraUF", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$25 }], n: 0 }] } };
export const TImpOS_ICMSSN: ComplexType<TImpOS_ICMSSN> = { id: "TImpOS.ICMSSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$27 }, { e: "indSN", t: st$28 }] } };
export const TImpOS_gICMSPrevistoPagtoAntecip: ComplexType<TImpOS_gICMSPrevistoPagtoAntecip> = { id: "TImpOS.gICMSPrevistoPagtoAntecip", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vICMSPrevisto", t: st_TDec_1302 }] } };
export const TImpOS: ComplexType<TImpOS> = { id: "TImpOS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "ICMS00", t: TImpOS_ICMS00 }, { e: "ICMS20", t: TImpOS_ICMS20 }, { e: "ICMS45", t: TImpOS_ICMS45 }, { e: "ICMS90", t: TImpOS_ICMS90 }, { e: "ICMSOutraUF", t: TImpOS_ICMSOutraUF }, { e: "ICMSSN", t: TImpOS_ICMSSN }, { e: "gICMSPrevistoPagtoAntecip", t: TImpOS_gICMSPrevistoPagtoAntecip }] } };
export const TCTeOS_infCte_imp_ICMSUFFim: ComplexType<TCTeOS_infCte_imp_ICMSUFFim> = { id: "TCTeOS.infCte.imp.ICMSUFFim", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vBCUFFim", t: st_TDec_1302 }, { e: "pFCPUFFim", t: st_TDec_0302 }, { e: "pICMSUFFim", t: st_TDec_0302 }, { e: "pICMSInter", t: st_TDec_0302 }, { e: "vFCPUFFim", t: st_TDec_1302 }, { e: "vICMSUFFim", t: st_TDec_1302 }, { e: "vICMSUFIni", t: st_TDec_1302 }] } };
export const TCTeOS_infCte_imp_infTribFed: ComplexType<TCTeOS_infCte_imp_infTribFed> = { id: "TCTeOS.infCte.imp.infTribFed", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vPIS", t: st_TDec_1302, n: 0 }, { e: "vCOFINS", t: st_TDec_1302, n: 0 }, { e: "vIR", t: st_TDec_1302, n: 0 }, { e: "vINSS", t: st_TDec_1302, n: 0 }, { e: "vCSLL", t: st_TDec_1302, n: 0 }] } };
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
export const TCTeOS_infCte_imp: ComplexType<TCTeOS_infCte_imp> = { id: "TCTeOS.infCte.imp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "ICMS", t: TImpOS }, { e: "vTotTrib", t: st_TDec_1302, n: 0 }, { e: "infAdFisco", t: st$15, n: 0 }, { e: "ICMSUFFim", t: TCTeOS_infCte_imp_ICMSUFFim, n: 0 }, { e: "infTribFed", t: TCTeOS_infCte_imp_infTribFed, n: 0 }, { e: "IBSCBS", t: TTribCTe, n: 0 }, { e: "vTotDFe", t: st_TDec_1302, n: 0 }] } };
export const TPagamentoRTC: ComplexType<TPagamentoRTC> = { id: "TPagamentoRTC", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "nPag", t: st$29, r: 1 }, { a: "idTransacao", t: st$30, r: 1 }], c: { g: "s", i: [{ e: "tpMeioPgto", t: st$31 }, { e: "CNPJReceb", t: st_TCnpjRTC }, { e: "CNPJBasePSP", t: st_TCnpjBaseRTC }] } };
export const TCTeOS_infCte_pgtoVinc: ComplexType<TCTeOS_infCte_pgtoVinc> = { id: "TCTeOS.infCte.pgtoVinc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pgto", t: TPagamentoRTC, x: 99 }] } };
export const TCTeOS_infCte_infCTeNorm_infServico_infQ: ComplexType<TCTeOS_infCte_infCTeNorm_infServico_infQ> = { id: "TCTeOS.infCte.infCTeNorm.infServico.infQ", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qCarga", t: st_TDec_1104 }] } };
export const TCTeOS_infCte_infCTeNorm_infServico: ComplexType<TCTeOS_infCte_infCTeNorm_infServico> = { id: "TCTeOS.infCte.infCTeNorm.infServico", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xDescServ", t: st$14 }, { e: "infQ", t: TCTeOS_infCte_infCTeNorm_infServico_infQ, n: 0 }] } };
export const TCTeOS_infCte_infCTeNorm_infDocRef: ComplexType<TCTeOS_infCte_infCTeNorm_infDocRef> = { id: "TCTeOS.infCte.infCTeNorm.infDocRef", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ g: "s", i: [{ e: "nDoc", t: st$8 }, { e: "serie", t: st$32, n: 0 }, { e: "subserie", t: st$32, n: 0 }, { e: "dEmi", t: st_TData }, { e: "vDoc", t: st_TDec_1302, n: 0 }] }, { e: "chBPe", t: st_TChDFe }] } };
export const TCTeOS_infCte_infCTeNorm_seg: ComplexType<TCTeOS_infCte_infCTeNorm_seg> = { id: "TCTeOS.infCte.infCTeNorm.seg", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "respSeg", t: st$33 }, { e: "xSeg", t: st$14, n: 0 }, { e: "nApol", t: st$8, n: 0 }] } };
export const rodoOS_veic_prop: ComplexType<rodoOS_veic_prop> = { id: "rodoOS.veic.prop", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CPF", t: st_TCpf }, { e: "CNPJ", t: st_TCnpjOpc }] }, { g: "c", i: [{ e: "TAF", t: st_TTermoAutFreta }, { e: "NroRegEstadual", t: st_TNroRegEstadual }] }, { e: "xNome", t: st$9 }, { g: "s", i: [{ e: "IE", t: st$19 }, { e: "UF", t: st_TUf }], n: 0 }, { e: "tpProp", t: st$37 }] } };
export const rodoOS_veic: ComplexType<rodoOS_veic> = { id: "rodoOS.veic", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "placa", t: st$35 }, { e: "RENAVAM", t: st$36, n: 0 }, { e: "prop", t: rodoOS_veic_prop, n: 0 }, { e: "UF", t: st_TUf, n: 0 }] } };
export const rodoOS_infFretamento: ComplexType<rodoOS_infFretamento> = { id: "rodoOS.infFretamento", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpFretamento", t: st$5 }, { e: "dhViagem", t: st_TDateTimeUTC, n: 0 }] } };
export const rodoOS: ComplexType<rodoOS> = { id: "rodoOS", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "TAF", t: st_TTermoAutFreta }, { e: "NroRegEstadual", t: st_TNroRegEstadual }] }, { e: "veic", t: rodoOS_veic, n: 0 }, { e: "infFretamento", t: rodoOS_infFretamento, n: 0 }] } };
export const TCTeOS_infCte_infCTeNorm_infModal: ComplexType<TCTeOS_infCte_infCTeNorm_infModal> = { id: "TCTeOS.infCte.infCTeNorm.infModal", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versaoModal", t: st$34, r: 1 }], c: { g: "s", i: [{ g: "c", i: [{ e: "rodoOS", t: rodoOS }] }] } };
export const TCTeOS_infCte_infCTeNorm_infCteSub: ComplexType<TCTeOS_infCte_infCTeNorm_infCteSub> = { id: "TCTeOS.infCte.infCTeNorm.infCteSub", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCte", t: st_TChDFe }] } };
export const TCTeOS_infCte_infCTeNorm_cobr_fat: ComplexType<TCTeOS_infCte_infCTeNorm_cobr_fat> = { id: "TCTeOS.infCte.infCTeNorm.cobr.fat", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nFat", t: st$3, n: 0 }, { e: "vOrig", t: st_TDec_1302Opc, n: 0 }, { e: "vDesc", t: st_TDec_1302Opc, n: 0 }, { e: "vLiq", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTeOS_infCte_infCTeNorm_cobr_dup: ComplexType<TCTeOS_infCte_infCTeNorm_cobr_dup> = { id: "TCTeOS.infCte.infCTeNorm.cobr.dup", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nDup", t: st$3, n: 0 }, { e: "dVenc", t: st_TData, n: 0 }, { e: "vDup", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTeOS_infCte_infCTeNorm_cobr: ComplexType<TCTeOS_infCte_infCTeNorm_cobr> = { id: "TCTeOS.infCte.infCTeNorm.cobr", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "fat", t: TCTeOS_infCte_infCTeNorm_cobr_fat, n: 0 }, { e: "dup", t: TCTeOS_infCte_infCTeNorm_cobr_dup, n: 0, x: -1 }] } };
export const TCTeOS_infCte_infCTeNorm_infGTVe_Comp: ComplexType<TCTeOS_infCte_infCTeNorm_infGTVe_Comp> = { id: "TCTeOS.infCte.infCTeNorm.infGTVe.Comp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpComp", t: st$38 }, { e: "vComp", t: st_TDec_1302 }, { e: "xComp", t: st$39, n: 0 }] } };
export const TCTeOS_infCte_infCTeNorm_infGTVe: ComplexType<TCTeOS_infCte_infCTeNorm_infGTVe> = { id: "TCTeOS.infCte.infCTeNorm.infGTVe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTe", t: st_TChDFe }, { e: "Comp", t: TCTeOS_infCte_infCTeNorm_infGTVe_Comp, x: -1 }] } };
export const TCTeOS_infCte_infCTeNorm: ComplexType<TCTeOS_infCte_infCTeNorm> = { id: "TCTeOS.infCte.infCTeNorm", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infServico", t: TCTeOS_infCte_infCTeNorm_infServico }, { e: "infDocRef", t: TCTeOS_infCte_infCTeNorm_infDocRef, n: 0, x: -1 }, { e: "seg", t: TCTeOS_infCte_infCTeNorm_seg, n: 0, x: -1 }, { e: "infModal", t: TCTeOS_infCte_infCTeNorm_infModal, n: 0 }, { e: "infCteSub", t: TCTeOS_infCte_infCTeNorm_infCteSub, n: 0 }, { e: "refCTeCanc", t: st_TChDFe, n: 0 }, { e: "cobr", t: TCTeOS_infCte_infCTeNorm_cobr, n: 0 }, { e: "infGTVe", t: TCTeOS_infCte_infCTeNorm_infGTVe, n: 0, x: -1 }] } };
export const TCTeOS_infCte_infCteComp: ComplexType<TCTeOS_infCte_infCteComp> = { id: "TCTeOS.infCte.infCteComp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTe", t: st_TChDFe }] } };
export const TCTeOS_infCte_autXML: ComplexType<TCTeOS_infCte_autXML> = { id: "TCTeOS.infCte.autXML", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }] } };
export const TRespTec: ComplexType<TRespTec> = { id: "TRespTec", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "xContato", t: st$9 }, { e: "email", t: st$22 }, { e: "fone", t: st$40 }, { g: "s", i: [{ e: "idCSRT", t: st$41 }, { e: "hashCSRT", t: st$42 }], n: 0 }] } };
export const TCTeOS_infCte: ComplexType<TCTeOS_infCte> = { id: "TCTeOS.infCte", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "Id", t: st$1, r: 1 }], c: { g: "s", i: [{ e: "ide", t: TCTeOS_infCte_ide }, { e: "compl", t: TCTeOS_infCte_compl, n: 0 }, { e: "emit", t: TCTeOS_infCte_emit }, { e: "toma", t: TCTeOS_infCte_toma, n: 0 }, { e: "vPrest", t: TCTeOS_infCte_vPrest }, { e: "imp", t: TCTeOS_infCte_imp }, { e: "pgtoVinc", t: TCTeOS_infCte_pgtoVinc, n: 0, u: ["nPag","idTransacao"] }, { g: "c", i: [{ e: "infCTeNorm", t: TCTeOS_infCte_infCTeNorm }, { e: "infCteComp", t: TCTeOS_infCte_infCteComp, x: 10 }] }, { e: "autXML", t: TCTeOS_infCte_autXML, n: 0, x: 10 }, { e: "infRespTec", t: TRespTec, n: 0 }] } };
export const TCTeOS_infCTeSupl: ComplexType<TCTeOS_infCTeSupl> = { id: "TCTeOS.infCTeSupl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qrCodCTe", t: st$43 }] } };
export const SignedInfoType_CanonicalizationMethod: ComplexType<SignedInfoType_CanonicalizationMethod> = { id: "SignedInfoType.CanonicalizationMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$45, r: 1, f: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" }] };
export const SignedInfoType_SignatureMethod: ComplexType<SignedInfoType_SignatureMethod> = { id: "SignedInfoType.SignatureMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$45, r: 1, f: "http://www.w3.org/2000/09/xmldsig#rsa-sha1" }] };
export const TransformType: ComplexType<TransformType> = { id: "TransformType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st_TTransformURI, r: 1 }], c: { g: "s", i: [{ e: "XPath", t: st$47 }], n: 0, x: -1 } };
export const TransformsType: ComplexType<TransformsType> = { id: "TransformsType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "Transform", t: TransformType, n: 2, x: 2 }] } };
export const ReferenceType_DigestMethod: ComplexType<ReferenceType_DigestMethod> = { id: "ReferenceType.DigestMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$45, r: 1, f: "http://www.w3.org/2000/09/xmldsig#sha1" }] };
export const ReferenceType: ComplexType<ReferenceType> = { id: "ReferenceType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$44 }, { a: "URI", t: st$46, r: 1 }, { a: "Type", t: st$45 }], c: { g: "s", i: [{ e: "Transforms", t: TransformsType, u: ["Algorithm"] }, { e: "DigestMethod", t: ReferenceType_DigestMethod }, { e: "DigestValue", t: st_DigestValueType }] } };
export const SignedInfoType: ComplexType<SignedInfoType> = { id: "SignedInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$44 }], c: { g: "s", i: [{ e: "CanonicalizationMethod", t: SignedInfoType_CanonicalizationMethod }, { e: "SignatureMethod", t: SignedInfoType_SignatureMethod }, { e: "Reference", t: ReferenceType }] } };
export const SignatureValueType: ComplexType<SignatureValueType> = { id: "SignatureValueType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$44 }], tx: st$48 };
export const X509DataType: ComplexType<X509DataType> = { id: "X509DataType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "X509Certificate", t: st$48 }] } };
export const KeyInfoType: ComplexType<KeyInfoType> = { id: "KeyInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$44 }], c: { g: "s", i: [{ e: "X509Data", t: X509DataType }] } };
export const SignatureType: ComplexType<SignatureType> = { id: "SignatureType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$44 }], c: { g: "s", i: [{ e: "SignedInfo", t: SignedInfoType }, { e: "SignatureValue", t: SignatureValueType }, { e: "KeyInfo", t: KeyInfoType }] } };
export const TCTeOS: ComplexType<TCTeOS> = { id: "TCTeOS", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "infCte", t: TCTeOS_infCte }, { e: "infCTeSupl", t: TCTeOS_infCTeSupl, n: 0 }, { e: "Signature", t: SignatureType, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TProtCTeOS_infProt: ComplexType<TProtCTeOS_infProt> = { id: "TProtCTeOS.infProt", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "Id", t: st$44 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "chCTe", t: st_TChDFe }, { e: "dhRecbto", t: st_TDateTimeUTC }, { e: "nProt", t: st_TProt, n: 0 }, { e: "digVal", t: st_DigestValueType, n: 0 }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }] } };
export const TProtCTeOS_infFisco: ComplexType<TProtCTeOS_infFisco> = { id: "TProtCTeOS.infFisco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cMsg", t: st_TStat }, { e: "xMsg", t: st_TMotivo }] } };
export const TProtCTeOS: ComplexType<TProtCTeOS> = { id: "TProtCTeOS", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "infProt", t: TProtCTeOS_infProt }, { e: "infFisco", t: TProtCTeOS_infFisco, n: 0 }, { e: "Signature", t: SignatureType, n: 0, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const cteOSProc: ComplexType<cteOSProc> = { id: "cteOSProc", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "ipTransmissor", t: st_TIPv4 }, { a: "nPortaCon", t: st$0 }, { a: "dhConexao", t: st_TDateTimeUTC }], c: { g: "s", i: [{ e: "CTeOS", t: TCTeOS }, { e: "protCTe", t: TProtCTeOS }] } };
export const TRetCTeOS: ComplexType<TRetCTeOS> = { id: "TRetCTeOS", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "cUF", t: st_TCodUfIBGE }, { e: "verAplic", t: st_TVerAplic }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "protCTe", t: TProtCTeOS, n: 0 }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `cteOSProc` (tipo cteOSProc). */
export const cteOSProcElement: ElementoRaiz<cteOSProc> = { nome: "cteOSProc", ns: "http://www.portalfiscal.inf.br/cte", tipo: cteOSProc };
/** Elemento raiz `CTeOS` (tipo TCTeOS). */
export const CTeOSElement: ElementoRaiz<TCTeOS> = { nome: "CTeOS", ns: "http://www.portalfiscal.inf.br/cte", tipo: TCTeOS };
/** Elemento raiz `retCTeOS` (tipo TRetCTeOS). */
export const retCTeOSElement: ElementoRaiz<TRetCTeOS> = { nome: "retCTeOS", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetCTeOS };
