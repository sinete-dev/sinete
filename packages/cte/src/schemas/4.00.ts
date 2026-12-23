// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_CTe_400_NT2026.005_RTC_SN_1.01. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * CT-e 4.00, modelo 57 (NT 2026.005 v1.01): CTe, cteProc e retCTe (retorno da recepção síncrona), com o infModal (xs:any) ligado aos modais como dado.
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - cte/PL_CTe_400_NT2026.005_RTC_SN_1.01 (PL_CTe_400_NT2026.005 RTC SN_1.01.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "@sinete/schemas";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "cte/4.00",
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
 * Indicador do "papel" do tomador do serviço no CT-e
 * xsd: tipo anônimo de TCTe.infCte.ide.toma3
 */
export type TCTe_infCte_ide_toma3 = {
  /**
   * Tomador do Serviço
   * Preencher com:
   * 0-Remetente;
   * 1-Expedidor;
   * 2-Recebedor;
   * 3-Destinatário
   * Serão utilizadas as informações contidas no respectivo grupo, conforme indicado pelo conteúdo deste campo
   */
  toma: "0" | "1" | "2" | "3";
};

/**
 * Tipo Sigla da UF
 * xsd:TUf
 */
export type TUf = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO" | "EX";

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
 * Indicador do "papel" do tomador do serviço no CT-e
 * xsd: tipo anônimo de TCTe.infCte.ide.toma4
 */
export type TCTe_infCte_ide_toma4 = {
  /**
   * Tomador do Serviço
   * Preencher com:
   * 4 - Outros
   * Obs: Informar os dados cadastrais do tomador do serviço
   */
  toma: "4";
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
   * Nome Fantasia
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
 * xsd: tipo anônimo de TCTe.infCte.ide.gPagAntecipado
 */
export type TCTe_infCte_ide_gPagAntecipado = {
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
 * xsd: tipo anônimo de TCTe.infCte.ide.gMultaJuros
 */
export type TCTe_infCte_ide_gMultaJuros = {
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
 * Tipo Finalidade da CT-e
 * xsd:TFinCTe
 */
export type TFinCTe = "0" | "1" | "3";

/**
 * Tipo processo de emissão do CTe e CTe Simplificado
 * xsd:TProcEmiCTe
 */
export type TProcEmiCTe = "0" | "3" | "4";

/**
 * Tipo Modal transporte
 * xsd:TModTransp
 */
export type TModTransp = "01" | "02" | "03" | "04" | "05" | "06";

/**
 * Tipo Pagamento ou Pagamento Antecipado
 * xsd:TPagAnt, tamanho 1..1
 */
export type TPagAnt = "1" | "3";

/**
 * Identificação do CT-e
 * xsd: tipo anônimo de TCTe.infCte.ide
 */
export type TCTe_infCte_ide = {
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
   * 1 - Normal
   * 2 - Contingencia OffLine
   * 4 - EPEC - Em desativação
   * 3 - Regime Especial NFF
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
   * Tipo do CT-e
   * Preencher com:
   * 0 - CT-e Normal;
   * 1 - CT-e de Complemento de Valores;
   * 3 - CT-e de Substituição
   * xsd:TFinCTe
   */
  tpCTe: TFinCTe;
  /**
   * Identificador do processo de emissão do CTe
   * Preencher com:
   * 0 -emissão de CTe com aplicativo do contribuinte;
   * 3- emissão CTe pelo contribuinte com aplicativo fornecido pelo SEBRAE.
   * 4- emissão de CTe por Provedor de Assinatura e Autorização - PAA
   * xsd:TProcEmiCTe
   */
  procEmi: TProcEmiCTe;
  /**
   * Versão do processo de emissão
   * Iinformar a versão do aplicativo emissor de CT-e.
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verProc: string;
  /**
   * Indicador de CT-e Globalizado
   * Informar valor 1 quando for Globalizado e não informar a tag quando não tratar de CT-e Globalizado
   */
  indGlobalizado?: "1";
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
   * Preencher com:01-Rodoviário;
   * 02-Aéreo;03-Aquaviário;04-Ferroviário;05-Dutoviário;06-Multimodal;
   * xsd:TModTransp
   */
  modal: TModTransp;
  /**
   * Tipo do Serviço
   * Preencher com:
   * 0 - Normal;
   * 1 - Subcontratação;
   * 2 - Redespacho;
   * 3 - Redespacho Intermediário;
   * 4 - Serviço Vinculado a Multimodal
   */
  tpServ: "0" | "1" | "2" | "3" | "4";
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
   * UF do início da prestação
   * Informar 'EX' para operações com o exterior.
   * xsd:TUf
   */
  UFIni: TUf;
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
   * Indicador do papel do tomador na prestação do serviço:
   * 1 – Contribuinte ICMS;
   * 2 – Contribuinte isento de inscrição;
   * 9 – Não Contribuinte
   * Aplica-se ao tomador que for indicado no toma3 ou toma4
   */
  indIEToma: "1" | "2" | "9";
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
  gPagAntecipado?: TCTe_infCte_ide_gPagAntecipado;
  /** Grupo de informações de multa e juros */
  gMultaJuros?: TCTe_infCte_ide_gMultaJuros;
} & (
  ({
  /** Indicador do "papel" do tomador do serviço no CT-e */
  toma3: TCTe_infCte_ide_toma3;
  toma4?: never;
})
  | ({
  /** Indicador do "papel" do tomador do serviço no CT-e */
  toma4: TCTe_infCte_ide_toma4;
  toma3?: never;
})
);

/** xsd: tipo anônimo de TCTe.infCte.compl.fluxo.pass */
export type TCTe_infCte_compl_fluxo_pass = {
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
 * xsd: tipo anônimo de TCTe.infCte.compl.fluxo
 */
export type TCTe_infCte_compl_fluxo = {
  /**
   * Sigla ou código interno da Filial/Porto/Estação/ Aeroporto de Origem
   * Observações para o modal aéreo:
   * - Preenchimento obrigatório para o modal aéreo.
   * - O código de três letras IATA do aeroporto de partida deverá ser incluído como primeira anotação. Quando não for possível, utilizar a sigla OACI.
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xOrig?: string;
  /** ocorre 0..n */
  pass?: TCTe_infCte_compl_fluxo_pass[];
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
 * Entrega sem data definida
 * Esta opção é proibida para o modal aéreo.
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.semData
 */
export type TCTe_infCte_compl_Entrega_semData = {
  /**
   * Tipo de data/período programado para entrega
   * 0- Sem data definida
   */
  tpPer: "0";
};

/**
 * Entrega com data definida
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.comData
 */
export type TCTe_infCte_compl_Entrega_comData = {
  /**
   * Tipo de data/período programado para entrega
   * Preencher com:
   * 1-Na data;
   * 2-Até a data;
   * 3-A partir da data
   */
  tpPer: "1" | "2" | "3";
  /**
   * Data programada
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dProg: string;
};

/**
 * Entrega no período definido
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.noPeriodo
 */
export type TCTe_infCte_compl_Entrega_noPeriodo = {
  /**
   * Tipo período
   * 4-no período
   */
  tpPer: "4";
  /**
   * Data inicial
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dIni: string;
  /**
   * Data final
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dFim: string;
};

/**
 * Entrega sem hora definida
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.semHora
 */
export type TCTe_infCte_compl_Entrega_semHora = {
  /**
   * Tipo de hora
   * 0- Sem hora definida
   */
  tpHor: "0";
};

/**
 * Entrega com hora definida
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.comHora
 */
export type TCTe_infCte_compl_Entrega_comHora = {
  /**
   * Tipo de hora
   * Preencher com:
   * 1 - No horário;
   * 2 - Até o horário;
   * 3 - A partir do horário.
   */
  tpHor: "1" | "2" | "3";
  /**
   * Hora programada
   * Formato HH:MM:SS
   * xsd:TTime, pattern `(([0-1][0-9])|([2][0-3])):([0-5][0-9]):([0-5][0-9])`
   */
  hProg: string;
};

/**
 * Entrega no intervalo de horário definido
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega.noInter
 */
export type TCTe_infCte_compl_Entrega_noInter = {
  /**
   * Tipo de hora
   * 4 - No intervalo de tempo
   */
  tpHor: "4";
  /**
   * Hora inicial
   * Formato HH:MM:SS
   * xsd:TTime, pattern `(([0-1][0-9])|([2][0-3])):([0-5][0-9]):([0-5][0-9])`
   */
  hIni: string;
  /**
   * Hora final
   * Formato HH:MM:SS
   * xsd:TTime, pattern `(([0-1][0-9])|([2][0-3])):([0-5][0-9]):([0-5][0-9])`
   */
  hFim: string;
};

/**
 * Informações ref. a previsão de entrega
 * xsd: tipo anônimo de TCTe.infCte.compl.Entrega
 */
export type TCTe_infCte_compl_Entrega = {

} & (
  ({
  /**
   * Entrega sem data definida
   * Esta opção é proibida para o modal aéreo.
   */
  semData: TCTe_infCte_compl_Entrega_semData;
  comData?: never; noPeriodo?: never;
})
  | ({
  /** Entrega com data definida */
  comData: TCTe_infCte_compl_Entrega_comData;
  semData?: never; noPeriodo?: never;
})
  | ({
  /** Entrega no período definido */
  noPeriodo: TCTe_infCte_compl_Entrega_noPeriodo;
  semData?: never; comData?: never;
})
) & (
  ({
  /** Entrega sem hora definida */
  semHora: TCTe_infCte_compl_Entrega_semHora;
  comHora?: never; noInter?: never;
})
  | ({
  /** Entrega com hora definida */
  comHora: TCTe_infCte_compl_Entrega_comHora;
  semHora?: never; noInter?: never;
})
  | ({
  /** Entrega no intervalo de horário definido */
  noInter: TCTe_infCte_compl_Entrega_noInter;
  semHora?: never; comHora?: never;
})
);

/**
 * Campo de uso livre do contribuinte
 * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
 * xsd: tipo anônimo de TCTe.infCte.compl.ObsCont
 */
export type TCTe_infCte_compl_ObsCont = {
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
 * xsd: tipo anônimo de TCTe.infCte.compl.ObsFisco
 */
export type TCTe_infCte_compl_ObsFisco = {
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
 * xsd: tipo anônimo de TCTe.infCte.compl
 */
export type TCTe_infCte_compl = {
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
   * Previsão do fluxo da carga
   * Preenchimento obrigatório para o modal aéreo.
   */
  fluxo?: TCTe_infCte_compl_fluxo;
  /** Informações ref. a previsão de entrega */
  Entrega?: TCTe_infCte_compl_Entrega;
  /**
   * Município de origem para efeito de cálculo do frete
   * xsd:TString, tamanho 2..40, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  origCalc?: string;
  /**
   * Município de destino para efeito de cálculo do frete
   * xsd:TString, tamanho 2..40, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  destCalc?: string;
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
  ObsCont?: TCTe_infCte_compl_ObsCont[];
  /**
   * Campo de uso livre do contribuinte
   * Informar o nome do campo no atributo xCampo e o conteúdo do campo no XTexto
   * ocorre 0..10
   */
  ObsFisco?: TCTe_infCte_compl_ObsFisco[];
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
 * xsd: tipo anônimo de TCTe.infCte.emit
 */
export type TCTe_infCte_emit = {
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
 * Informações do Remetente das mercadorias transportadas pelo CT-e
 * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
 * xsd: tipo anônimo de TCTe.infCte.rem
 */
export type TCTe_infCte_rem = {
  /**
   * Inscrição Estadual
   * Informar a IE do remetente ou ISENTO se remetente é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o remetente não seja contribuinte do ICMS não informar a tag.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão social ou nome do remetente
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
  enderReme: TEndereco;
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
 * Informações do Expedidor da Carga
 * xsd: tipo anônimo de TCTe.infCte.exped
 */
export type TCTe_infCte_exped = {
  /**
   * Inscrição Estadual
   * Informar a IE do expedidor ou ISENTO se expedidor é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o expedidor não seja contribuinte do ICMS não informar a tag.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão Social ou Nome
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
  /** Dados do endereço */
  enderExped: TEndereco;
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
 * Informações do Recebedor da Carga
 * xsd: tipo anônimo de TCTe.infCte.receb
 */
export type TCTe_infCte_receb = {
  /**
   * Inscrição Estadual
   * Informar a IE do recebedor ou ISENTO se recebedor é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o recebedor não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão Social ou Nome
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
  /** Dados do endereço */
  enderReceb: TEndereco;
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
 * Informações do Destinatário do CT-e
 * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
 * xsd: tipo anônimo de TCTe.infCte.dest
 */
export type TCTe_infCte_dest = {
  /**
   * Inscrição Estadual
   * Informar a IE do destinatário ou ISENTO se destinatário é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o destinatário não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Razão Social ou Nome do destinatário
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Telefone
   * xsd:TFone, pattern `[0-9]{6,14}`
   */
  fone?: string;
  /**
   * Inscrição na SUFRAMA
   * (Obrigatório nas operações com as áreas com benefícios de incentivos fiscais sob controle da SUFRAMA)
   * pattern `[0-9]{8,9}`
   */
  ISUF?: string;
  /** Dados do endereço */
  enderDest: TEndereco;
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
 * xsd: tipo anônimo de TCTe.infCte.vPrest.Comp
 */
export type TCTe_infCte_vPrest_Comp = {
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
 * xsd: tipo anônimo de TCTe.infCte.vPrest
 */
export type TCTe_infCte_vPrest = {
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
  Comp?: TCTe_infCte_vPrest_Comp[];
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
 * xsd: tipo anônimo de TCTe.infCte.imp.ICMSUFFim
 */
export type TCTe_infCte_imp_ICMSUFFim = {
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
 * xsd: tipo anônimo de TCTe.infCte.imp
 */
export type TCTe_infCte_imp = {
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
  ICMSUFFim?: TCTe_infCte_imp_ICMSUFFim;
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
 * xsd: tipo anônimo de TCTe.infCte.pgtoVinc
 */
export type TCTe_infCte_pgtoVinc = {
  /**
   * Dados de cada pagamento previsto
   * ocorre 1..99
   */
  pgto: TPagamentoRTC[];
};

/**
 * Informações de quantidades da Carga do CT-e
 * Para o Aéreo é obrigatório o preenchimento desse campo da seguinte forma.
 * 1 - Peso Bruto, sempre em quilogramas (obrigatório);
 * 2 - Peso Cubado; sempre em quilogramas;
 * 3 - Quantidade de volumes, sempre em unidades (obrigatório);
 * 4 - Cubagem, sempre em metros cúbicos (obrigatório apenas quando for impossível preencher as dimensões da(s) embalagem(ens) na tag xDime do leiaute do Aéreo).
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infCarga.infQ
 */
export type TCTe_infCte_infCTeNorm_infCarga_infQ = {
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
   * Exemplos:
   * PESO BRUTO, PESO DECLARADO, PESO CUBADO, PESO AFORADO, PESO AFERIDO, PESO BASE DE CÁLCULO, LITRAGEM, CAIXAS e etc
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  tpMed: string;
  /**
   * Quantidade
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qCarga: string;
};

/**
 * Informações da Carga do CT-e
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infCarga
 */
export type TCTe_infCte_infCTeNorm_infCarga = {
  /**
   * Valor total da carga
   * Dever ser informado para todos os modais, com exceção para o Dutoviário.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCarga?: string;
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
  infQ: TCTe_infCte_infCTeNorm_infCarga_infQ[];
  /**
   * Valor da Carga para efeito de averbação
   * Normalmente igual ao valor declarado da mercadoria, diferente por exemplo, quando a mercadoria transportada é isenta de tributos nacionais para exportação, onde é preciso averbar um valor maior, pois no caso de indenização, o valor a ser pago será maior
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCargaAverb?: string;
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
 * Tipo Modelo Documento Fiscal - NF Remetente
 * xsd:TModNF
 */
export type TModNF = "01" | "04";

/**
 * Informações das NF
 * Este grupo deve ser informado quando o documento originário for NF
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infDoc.infNF
 */
export type TCTe_infCte_infCTeNorm_infDoc_infNF = {
  /**
   * Número do Romaneio da NF
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nRoma?: string;
  /**
   * Número do Pedido da NF
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nPed?: string;
  /**
   * Modelo da Nota Fiscal
   * Preencher com:
   * 01 - NF Modelo 01/1A e Avulsa;
   * 04 - NF de Produtor
   * xsd:TModNF
   */
  mod: TModNF;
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
   * Data de Emissão
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dEmi: string;
  /**
   * Valor da Base de Cálculo do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Valor Total do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor da Base de Cálculo do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Valor Total do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vST: string;
  /**
   * Valor Total dos Produtos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vProd: string;
  /**
   * Valor Total da NF
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vNF: string;
  /**
   * CFOP Predominante
   * CFOP da NF ou, na existência de mais de um, predominância pelo critério de valor econômico.
   * xsd:TCfop, pattern `[123567][0-9]([0-9][1-9]|[1-9][0-9])`
   */
  nCFOP: string;
  /**
   * Peso total em Kg
   * xsd:TDec_1203Opc
   */
  nPeso?: string;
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

/**
 * Informações das NF-e
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infDoc.infNFe
 */
export type TCTe_infCte_infCTeNorm_infDoc_infNFe = {
  /**
   * Chave de acesso da NF-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chave: string;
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

/**
 * Informações dos demais documentos
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infDoc.infOutros
 */
export type TCTe_infCte_infCTeNorm_infDoc_infOutros = {
  /**
   * Tipo de documento originário
   * Preencher com:
   * 00 - Declaração;
   * 10 - Dutoviário;
   * 59 - CF-e SAT;
   * 65 - NFC-e;
   * 99 - Outros
   */
  tpDoc: "00" | "10" | "59" | "65" | "99";
  /**
   * Descrição do documento
   * xsd:TString, tamanho 1..100, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  descOutros?: string;
  /**
   * Número
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc?: string;
  /**
   * Data de Emissão
   * Formato AAAA-MM-DD
   * xsd:TData
   */
  dEmi?: string;
  /**
   * Valor do documento
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDocFisc?: string;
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

/**
 * Informações das DCe
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infDoc.infDCe
 */
export type TCTe_infCte_infCTeNorm_infDoc_infDCe = {
  /**
   * Chave de acesso da DCe
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chave: string;
};

/**
 * Informações dos documentos transportados pelo CT-e
 * Opcional para Redespacho Intermediario e Serviço vinculado a multimodal.
 * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infDoc
 */
export type TCTe_infCte_infCTeNorm_infDoc = {

} & (
  ({
  /**
   * Informações das NF
   * Este grupo deve ser informado quando o documento originário for NF
   * ocorre 1..n
   */
  infNF: TCTe_infCte_infCTeNorm_infDoc_infNF[];
  infNFe?: never; infOutros?: never; infDCe?: never;
})
  | ({
  /**
   * Informações das NF-e
   * ocorre 1..n
   */
  infNFe: TCTe_infCte_infCTeNorm_infDoc_infNFe[];
  infNF?: never; infOutros?: never; infDCe?: never;
})
  | ({
  /**
   * Informações dos demais documentos
   * ocorre 1..n
   */
  infOutros: TCTe_infCte_infCTeNorm_infDoc_infOutros[];
  infNF?: never; infNFe?: never; infDCe?: never;
})
  | ({
  /**
   * Informações das DCe
   * ocorre 1..n
   */
  infDCe: TCTe_infCte_infCTeNorm_infDoc_infDCe[];
  infNF?: never; infNFe?: never; infOutros?: never;
})
);

/**
 * Documentos de transporte anterior em papel
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt.idDocAntPap
 */
export type TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntPap = {
  /**
   * Tipo do Documento de Transporte Anterior
   * Preencher com:
   * 07-ATRE;
   * 08-DTA (Despacho de Transito Aduaneiro);
   * 09-Conhecimento Aéreo Internacional;
   * 10 – Conhecimento - Carta de Porte Internacional;
   * 11 – Conhecimento Avulso;
   * 12-TIF (Transporte Internacional Ferroviário); 13-BL (Bill of Lading)
   * xsd:TDocAssoc
   */
  tpDoc: "07" | "08" | "09" | "10" | "11" | "12" | "13";
  /**
   * Série do Documento Fiscal
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  serie: string;
  /**
   * Série do Documento Fiscal
   * xsd:TString, tamanho 1..2, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  subser?: string;
  /**
   * Número do Documento Fiscal
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc: string;
  /**
   * Data de emissão (AAAA-MM-DD)
   * xsd:TData
   */
  dEmi: string;
};

/**
 * Documentos de transporte anterior eletrônicos
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt.idDocAntEle
 */
export type TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntEle = {
  /**
   * Chave de acesso do CT-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
};

/**
 * Informações de identificação dos documentos de Transporte Anterior
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt
 */
export type TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt = {

} & (
  ({
  /**
   * Documentos de transporte anterior em papel
   * ocorre 1..n
   */
  idDocAntPap: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntPap[];
  idDocAntEle?: never;
})
  | ({
  /**
   * Documentos de transporte anterior eletrônicos
   * ocorre 1..n
   */
  idDocAntEle: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntEle[];
  idDocAntPap?: never;
})
);

/**
 * Emissor do documento anterior
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.docAnt.emiDocAnt
 */
export type TCTe_infCte_infCTeNorm_docAnt_emiDocAnt = {
  /**
   * Inscrição Estadual
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE?: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF?: TUf;
  /**
   * Razão Social ou Nome do expedidor
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Informações de identificação dos documentos de Transporte Anterior
   * ocorre 1..2
   */
  idDocAnt: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt[];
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
 * Documentos de Transporte Anterior
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.docAnt
 */
export type TCTe_infCte_infCTeNorm_docAnt = {
  /**
   * Emissor do documento anterior
   * ocorre 1..n
   */
  emiDocAnt: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt[];
};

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
 * Tipo Dados do Endereço
 * xsd: TEnderFer
 */
export type TEnderFer = {
  /**
   * Logradouro
   * xsd:TString, tamanho 2..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLgr: string;
  /**
   * Número
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nro?: string;
  /**
   * Complemento
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCpl?: string;
  /**
   * Bairro
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xBairro?: string;
  /**
   * Código do município
   * Utilizar a tabela do IBGE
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
   * pattern `[0-9]{8}`
   */
  CEP: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
};

/**
 * Informações das Ferrovias Envolvidas
 * xsd: tipo anônimo de ferrov.trafMut.ferroEnv
 */
export type ferrov_trafMut_ferroEnv = {
  /**
   * Número do CNPJ
   * Informar o CNPJ da Ferrovia Envolvida. Caso a Ferrovia envolvida não seja inscrita no CNPJ o campo deverá preenchido com zeros.
   * Informar os zeros não significativos.
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Código interno da Ferrovia envolvida
   * Uso da transportadora
   * xsd:TString, tamanho 1..10, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cInt?: string;
  /**
   * Inscrição Estadual
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE?: string;
  /**
   * Razão Social ou Nome
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /** Dados do endereço da ferrovia envolvida */
  enderFerro: TEnderFer;
};

/**
 * Detalhamento de informações para o tráfego mútuo
 * xsd: tipo anônimo de ferrov.trafMut
 */
export type ferrov_trafMut = {
  /**
   * Responsável pelo Faturamento
   * Preencher com:
   * 1-Ferrovia de origem;
   * 2-Ferrovia de destino
   */
  respFat: "1" | "2";
  /**
   * Ferrovia Emitente do CTe
   * Preencher com:
   * 1-Ferrovia de origem;
   * 2-Ferrovia de destino
   */
  ferrEmi: "1" | "2";
  /**
   * Valor do Frete do Tráfego Mútuo
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFrete: string;
  /**
   * Chave de acesso do CT-e emitido pelo ferrovia de origem
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTeFerroOrigem?: string;
  /**
   * Informações das Ferrovias Envolvidas
   * ocorre 0..n
   */
  ferroEnv?: ferrov_trafMut_ferroEnv[];
};

/**
 * Informações do modal Ferroviário
 * xsd: tipo anônimo de ferrov
 */
export type ferrov = {
  /**
   * Tipo de Tráfego
   * Preencher com:
   * 0-Próprio;
   * 1-Mútuo;
   * 2-Rodoferroviário;
   * 3-Rodoviário.
   */
  tpTraf: "0" | "1" | "2" | "3";
  /** Detalhamento de informações para o tráfego mútuo */
  trafMut?: ferrov_trafMut;
  /**
   * Fluxo Ferroviário
   * Trata-se de um número identificador do contrato firmado com o cliente
   * xsd:TString, tamanho 1..10, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  fluxo: string;
};

/**
 * Informações do modal Dutoviário
 * xsd: tipo anônimo de duto
 */
export type duto = {
  /**
   * Valor da tarifa
   * xsd:TDec_0906Opc
   */
  vTar?: string;
  /**
   * Data de Início da prestação do serviço
   * xsd:TData
   */
  dIni: string;
  /**
   * Data de Fim da prestação do serviço
   * xsd:TData
   */
  dFim: string;
  /**
   * Data de referênica do pagamento
   * xsd:TData
   */
  dRefPgto?: string;
  /**
   * Classificação do Dutoviário
   * Informar: 1 - Gasoduto 2 - Mineroduto 3 - Oleoduto
   */
  classDuto?: "1" | "2" | "3";
  /**
   * Tipo de contratação do serviço de transporte (apenas para gasoduto)
   * Informar:
   * 0 - Ponta a ponto
   * 1 - Capacidade de Entrada
   * 2 - Capacidade de Saida
   */
  tpContratacao?: "0" | "1" | "2";
  /**
   * Código do Ponto de Entrada
   * xsd:TString, tamanho 2..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  codPontoEntrada?: string;
  /**
   * Código do Ponto de Saída
   * xsd:TString, tamanho 2..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  codPontoSaida?: string;
  /**
   * Número do Contrato de Capacidade
   * xsd:TString, tamanho 2..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nContrato?: string;
};

/**
 * Informações da seguradora
 * xsd: tipo anônimo de multimodal.seg.infSeg
 */
export type multimodal_seg_infSeg = {
  /**
   * Nome da Seguradora
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xSeg: string;
  /**
   * Número do CNPJ da seguradora
   * Obrigatório apenas se responsável pelo seguro for (2) responsável pela contratação do transporte - pessoa jurídica
   * xsd:TCnpjOpc, pattern `[0-9]{0}|[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
};

/**
 * Informações de Seguro do Multimodal
 * xsd: tipo anônimo de multimodal.seg
 */
export type multimodal_seg = {
  /** Informações da seguradora */
  infSeg: multimodal_seg_infSeg;
  /**
   * Número da Apólice
   * Obrigatório pela lei 11.442/07 (RCTRC)
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nApol: string;
  /**
   * Número da Averbação
   * Não é obrigatório, pois muitas averbações ocorrem aapós a emissão do CT, mensalmente, por exemplo.
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nAver: string;
};

/**
 * Informações do Multimodal
 * xsd: tipo anônimo de multimodal
 */
export type multimodal = {
  /**
   * Número do Certificado do Operador de Transporte Multimodal
   * tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  COTM: string;
  /**
   * Indicador Negociável
   * Preencher com: 0 - Não Negociável; 1 - Negociável
   */
  indNegociavel: "0" | "1";
  /** Informações de Seguro do Multimodal */
  seg?: multimodal_seg;
};

/**
 * Informações do modal
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infModal
 */
export type TCTe_infCte_infCTeNorm_infModal = {
  /**
   * Versão do leiaute específico para o Modal
   * @attribute pattern `4\.(0[0-9]|[1-9][0-9])`
   */
  versaoModal: string;
} & (
  ({
  /** Informações do modal Rodoviário */
  rodo: rodo;
  aereo?: never; aquav?: never; ferrov?: never; duto?: never; multimodal?: never;
})
  | ({
  /** Informações do modal Aéreo */
  aereo: aereo;
  rodo?: never; aquav?: never; ferrov?: never; duto?: never; multimodal?: never;
})
  | ({
  /** Informações do modal Aquaviário */
  aquav: aquav;
  rodo?: never; aereo?: never; ferrov?: never; duto?: never; multimodal?: never;
})
  | ({
  /** Informações do modal Ferroviário */
  ferrov: ferrov;
  rodo?: never; aereo?: never; aquav?: never; duto?: never; multimodal?: never;
})
  | ({
  /** Informações do modal Dutoviário */
  duto: duto;
  rodo?: never; aereo?: never; aquav?: never; ferrov?: never; multimodal?: never;
})
  | ({
  /** Informações do Multimodal */
  multimodal: multimodal;
  rodo?: never; aereo?: never; aquav?: never; ferrov?: never; duto?: never;
})
);

/**
 * informações dos veículos transportados
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.veicNovos
 */
export type TCTe_infCte_infCTeNorm_veicNovos = {
  /**
   * Chassi do veículo
   * tamanho 17, pattern `[A-Z0-9]+`
   */
  chassi: string;
  /**
   * Cor do veículo
   * Código de cada montadora
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cCor: string;
  /**
   * Descrição da cor
   * xsd:TString, tamanho 1..40, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCor: string;
  /**
   * Código Marca Modelo
   * Utilizar tabela RENAVAM
   * xsd:TString, tamanho 1..6, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cMod: string;
  /**
   * Valor Unitário do Veículo
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vUnit: string;
  /**
   * Frete Unitário
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFrete: string;
};

/**
 * Dados da fatura
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.cobr.fat
 */
export type TCTe_infCte_infCTeNorm_cobr_fat = {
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
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.cobr.dup
 */
export type TCTe_infCte_infCTeNorm_cobr_dup = {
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
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.cobr
 */
export type TCTe_infCte_infCTeNorm_cobr = {
  /** Dados da fatura */
  fat?: TCTe_infCte_infCTeNorm_cobr_fat;
  /**
   * Dados das duplicatas
   * ocorre 0..n
   */
  dup?: TCTe_infCte_infCTeNorm_cobr_dup[];
};

/**
 * Informações do CT-e de substituição
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infCteSub
 */
export type TCTe_infCte_infCTeNorm_infCteSub = {
  /**
   * Chave de acesso do CT-e a ser substituído (original)
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCte: string;
  /** Indicador de CT-e Alteração de Tomador */
  indAlteraToma?: "1";
};

/**
 * Informações do CT-e Globalizado
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infGlobalizado
 */
export type TCTe_infCte_infCTeNorm_infGlobalizado = {
  /**
   * Preencher com informações adicionais, legislação do regime especial, etc
   * xsd:TString, tamanho 15..256, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xObs: string;
};

/**
 * informações do CT-e multimodal vinculado
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infServVinc.infCTeMultimodal
 */
export type TCTe_infCte_infCTeNorm_infServVinc_infCTeMultimodal = {
  /**
   * Chave de acesso do CT-e Multimodal
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTeMultimodal: string;
};

/**
 * Informações do Serviço Vinculado a Multimodal
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm.infServVinc
 */
export type TCTe_infCte_infCTeNorm_infServVinc = {
  /**
   * informações do CT-e multimodal vinculado
   * ocorre 1..n
   */
  infCTeMultimodal: TCTe_infCte_infCTeNorm_infServVinc_infCTeMultimodal[];
};

/**
 * Grupo de informações do CT-e Normal e Substituto
 * xsd: tipo anônimo de TCTe.infCte.infCTeNorm
 */
export type TCTe_infCte_infCTeNorm = {
  /** Informações da Carga do CT-e */
  infCarga: TCTe_infCte_infCTeNorm_infCarga;
  /**
   * Informações dos documentos transportados pelo CT-e
   * Opcional para Redespacho Intermediario e Serviço vinculado a multimodal.
   * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
   */
  infDoc?: TCTe_infCte_infCTeNorm_infDoc;
  /** Documentos de Transporte Anterior */
  docAnt?: TCTe_infCte_infCTeNorm_docAnt;
  /** Informações do modal */
  infModal: TCTe_infCte_infCTeNorm_infModal;
  /**
   * informações dos veículos transportados
   * ocorre 0..n
   */
  veicNovos?: TCTe_infCte_infCTeNorm_veicNovos[];
  /** Dados da cobrança do CT-e */
  cobr?: TCTe_infCte_infCTeNorm_cobr;
  /** Informações do CT-e de substituição */
  infCteSub?: TCTe_infCte_infCTeNorm_infCteSub;
  /** Informações do CT-e Globalizado */
  infGlobalizado?: TCTe_infCte_infCTeNorm_infGlobalizado;
  /** Informações do Serviço Vinculado a Multimodal */
  infServVinc?: TCTe_infCte_infCTeNorm_infServVinc;
};

/**
 * Detalhamento do CT-e complementado
 * xsd: tipo anônimo de TCTe.infCte.infCteComp
 */
export type TCTe_infCte_infCteComp = {
  /**
   * Chave do CT-e complementado
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
};

/**
 * Autorizados para download do XML do DF-e
 * Informar CNPJ ou CPF. Preencher os zeros não significativos.
 * xsd: tipo anônimo de TCTe.infCte.autXML
 */
export type TCTe_infCte_autXML = {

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
 * xsd: tipo anônimo de TCTe.infCte.infSolicNFF
 */
export type TCTe_infCte_infSolicNFF = {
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
 * xsd: tipo anônimo de TCTe.infCte.infPAA.PAASignature
 */
export type TCTe_infCte_infPAA_PAASignature = {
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
 * xsd: tipo anônimo de TCTe.infCte.infPAA
 */
export type TCTe_infCte_infPAA = {
  /**
   * CNPJ do Provedor de Assinatura e Autorização
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJPAA: string;
  /** Assinatura RSA do Emitente para DFe gerados por PAA */
  PAASignature: TCTe_infCte_infPAA_PAASignature;
};

/**
 * Informações do CT-e
 * xsd: tipo anônimo de TCTe.infCte
 */
export type TCTe_infCte = {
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
  ide: TCTe_infCte_ide;
  /** Dados complementares do CT-e para fins operacionais ou comerciais */
  compl?: TCTe_infCte_compl;
  /** Identificação do Emitente do CT-e */
  emit: TCTe_infCte_emit;
  /**
   * Informações do Remetente das mercadorias transportadas pelo CT-e
   * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
   */
  rem?: TCTe_infCte_rem;
  /** Informações do Expedidor da Carga */
  exped?: TCTe_infCte_exped;
  /** Informações do Recebedor da Carga */
  receb?: TCTe_infCte_receb;
  /**
   * Informações do Destinatário do CT-e
   * Poderá não ser informado para os CT-e de redespacho intermediário e serviço vinculado a multimodal. Nos demais casos deverá sempre ser informado.
   */
  dest?: TCTe_infCte_dest;
  /** Valores da Prestação de Serviço */
  vPrest: TCTe_infCte_vPrest;
  /** Informações relativas aos Impostos */
  imp: TCTe_infCte_imp;
  /** Grupo de informações da vínculação com a transação de pagamento */
  pgtoVinc?: TCTe_infCte_pgtoVinc;
  /**
   * Autorizados para download do XML do DF-e
   * Informar CNPJ ou CPF. Preencher os zeros não significativos.
   * ocorre 0..10
   */
  autXML?: TCTe_infCte_autXML[];
  /** Informações do Responsável Técnico pela emissão do DF-e */
  infRespTec?: TRespTec;
  /** Grupo de informações do pedido de emissão da Nota Fiscal Fácil */
  infSolicNFF?: TCTe_infCte_infSolicNFF;
  /** Grupo de Informação do Provedor de Assinatura e Autorização */
  infPAA?: TCTe_infCte_infPAA;
} & (
  ({
  /** Grupo de informações do CT-e Normal e Substituto */
  infCTeNorm: TCTe_infCte_infCTeNorm;
  infCteComp?: never;
})
  | ({
  /**
   * Detalhamento do CT-e complementado
   * ocorre 1..10
   */
  infCteComp: TCTe_infCte_infCteComp[];
  infCTeNorm?: never;
})
);

/**
 * Informações suplementares do CT-e
 * xsd: tipo anônimo de TCTe.infCTeSupl
 */
export type TCTe_infCTeSupl = {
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
 * Tipo Conhecimento de Transporte Eletrônico (Modelo 57)
 * xsd: TCTe
 */
export type TCTe = {
  /** Informações do CT-e */
  infCte: TCTe_infCte;
  /** Informações suplementares do CT-e */
  infCTeSupl?: TCTe_infCTeSupl;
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
 * CT-e processado
 * xsd: tipo anônimo de cteProc
 */
export type cteProc = {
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
  CTe: TCTe;
  protCTe: TProtCTe;
};

/**
 * Tipo Retorno do Pedido de Autorização de CT-e (Modelo 57)
 * xsd: TRetCTe
 */
export type TRetCTe = {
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
const st_TFinCTe: SimpleType = { b: "string", e: ["0","1","3"], nm: "TFinCTe" };
const st_TProcEmiCTe: SimpleType = { b: "string", e: ["0","3","4"], nm: "TProcEmiCTe" };
const st$8: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TString" };
const st$9: SimpleType = { b: "string", e: ["1"] };
const st_TCodMunIBGE: SimpleType = { b: "string", p: [["[0-9]{7}"]], nm: "TCodMunIBGE" };
const st$10: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 60, nm: "TString" };
const st_TUf: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX"], nm: "TUf" };
const st_TModTransp: SimpleType = { b: "string", e: ["01","02","03","04","05","06"], nm: "TModTransp" };
const st$11: SimpleType = { b: "string", e: ["0","1","2","3","4"] };
const st$12: SimpleType = { b: "string", e: ["0","1"] };
const st$13: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 160, nm: "TString" };
const st$14: SimpleType = { b: "string", e: ["1","2","9"] };
const st$15: SimpleType = { b: "string", e: ["0","1","2","3"] };
const st$16: SimpleType = { b: "string", e: ["4"] };
const st_TCnpjOpc: SimpleType = { b: "string", p: [["[0-9]{0}|[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjOpc" };
const st_TCpf: SimpleType = { b: "string", p: [["[0-9]{11}"]], nm: "TCpf" };
const st$17: SimpleType = { b: "string", p: [["[0-9]{0,14}|ISENTO"]], mx: 14, nm: "TIeDest" };
const st_TFone: SimpleType = { b: "string", p: [["[0-9]{6,14}"]], nm: "TFone" };
const st$18: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 255, nm: "TString" };
const st$19: SimpleType = { b: "string", p: [["[0-9]{1,4}"]] };
const st_TEmail: SimpleType = { b: "string", p: [["[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}"]], mn: 1, mx: 60, nm: "TEmail" };
const st$20: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 256, nm: "TString" };
const st_TEnteGov: SimpleType = { b: "string", e: ["1","2","3","4","5","6"], nm: "TEnteGov" };
const st_TDec_0302_04RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302_04RTC" };
const st_TOperCompraGov: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TOperCompraGov" };
const st_TChDFeRTC: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFeRTC" };
const st_TPagAnt: SimpleType = { b: "string", e: ["1","3"], mn: 1, mx: 1, nm: "TPagAnt" };
const st_TChDFe: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st$21: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 15, nm: "TString" };
const st$22: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 30, nm: "TString" };
const st$23: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 10, nm: "TString" };
const st$24: SimpleType = { b: "string", e: ["0"] };
const st$25: SimpleType = { b: "string", e: ["1","2","3"] };
const st_TData: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TData" };
const st_TTime: SimpleType = { b: "string", p: [["(([0-1][0-9])|([2][0-3])):([0-5][0-9]):([0-5][0-9])"]], nm: "TTime" };
const st$26: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 40, nm: "TString" };
const st$27: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2000, nm: "TString" };
const st_TCnpj: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpj" };
const st$28: SimpleType = { b: "string", p: [["[0-9]{2,14}"]], mx: 14, nm: "TIe" };
const st_TUF_sem_EX: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"], nm: "TUF_sem_EX" };
const st_TCRT: SimpleType = { b: "string", e: ["1","2","3","4"], mn: 1, mx: 1, nm: "TCRT" };
const st$29: SimpleType = { b: "string", mn: 8, mx: 9 };
const st_TRegimeIBSCBS: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TRegimeIBSCBS" };
const st$30: SimpleType = { b: "string", p: [["[0-9]{8,9}"]] };
const st_TDec_1302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302" };
const st$31: SimpleType = { b: "string", e: ["00"] };
const st_TDec_0302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302" };
const st$32: SimpleType = { b: "string", e: ["20"] };
const st_TDec_0302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2})?"]], nm: "TDec_0302Opc" };
const st$33: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[!-ÿ]{8}|[!-ÿ]{10}"]], mx: 10, nm: "TString" };
const st$34: SimpleType = { b: "string", e: ["40","41","51"] };
const st$35: SimpleType = { b: "string", e: ["60"] };
const st$36: SimpleType = { b: "string", e: ["90"] };
const st_TCST: SimpleType = { b: "string", p: [["\\d{3}"]], nm: "TCST" };
const st_TcClassTrib: SimpleType = { b: "string", p: [["\\d{6}"]], nm: "TcClassTrib" };
const st_TIndDoacao: SimpleType = { b: "string", e: ["1"], nm: "TIndDoacao" };
const st_TDec1302RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec1302RTC" };
const st$37: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}"]] };
const st$38: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 35, nm: "TStringRTC" };
const st$39: SimpleType = { b: "string", p: [["[0-9]{2}"]] };
const st_TCnpjRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjRTC" };
const st_TCnpjBaseRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{8}"]], nm: "TCnpjBaseRTC" };
const st$40: SimpleType = { b: "string", e: ["00","01","02","03","04","05"] };
const st_TDec_1104: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104" };
const st_TDec_1302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302Opc" };
const st_TModNF: SimpleType = { b: "string", e: ["01","04"], nm: "TModNF" };
const st$41: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 3, nm: "TString" };
const st_TDec_1203Opc: SimpleType = { b: "string", p: [["0\\.[1-9]{1}[0-9]{2}|0\\.[0-9]{2}[1-9]{1}|0\\.[0-9]{1}[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,11}(\\.[0-9]{3})?"]], nm: "TDec_1203Opc" };
const st$42: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{1,8}"]], mn: 2, mx: 9 };
const st_TtipoUnidCarga: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TtipoUnidCarga" };
const st_TContainer: SimpleType = { b: "string", p: [["[A-Z0-9]+"]], mn: 1, mx: 20, nm: "TContainer" };
const st_TDec_0302_0303: SimpleType = { b: "string", p: [["[0-9]{1,3}(\\.[0-9]{2,3})?"]], nm: "TDec_0302_0303" };
const st_TtipoUnidTransp: SimpleType = { b: "string", e: ["1","2","3","4","5","6","7"], nm: "TtipoUnidTransp" };
const st$43: SimpleType = { b: "string", e: ["00","10","59","65","99"] };
const st$44: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 100, nm: "TString" };
const st$45: SimpleType = { b: "string", e: ["07","08","09","10","11","12","13"], nm: "TDocAssoc" };
const st$46: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2, nm: "TString" };
const st$47: SimpleType = { b: "string", p: [["4\\.(0[0-9]|[1-9][0-9])"]] };
const st$48: SimpleType = { b: "string", p: [["[0-9]{8}|ISENTO"]], nm: "TRNTRC" };
const st$49: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,5}"]] };
const st$50: SimpleType = { b: "string", p: [["[0-9]{9}"]] };
const st$51: SimpleType = { b: "string", p: [["[0-9]{11}"]] };
const st$52: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 5, mx: 14, nm: "TString" };
const st$53: SimpleType = { b: "string", e: ["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","99"] };
const st$54: SimpleType = { b: "string", p: [["M","G","E"]], l: 1 };
const st$55: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 4, nm: "TString" };
const st$56: SimpleType = { b: "string", p: [["[0-9]{4}|ND"]] };
const st$57: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["1","2","3","4","5"], mn: 1, mx: 1, nm: "TString" };
const st$58: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,9}"]] };
const st$59: SimpleType = { b: "string", e: ["N","S","L","O"] };
const st$60: SimpleType = { b: "string", mn: 1, mx: 10 };
const st_TDec_0906Opc: SimpleType = { b: "string", p: [["0\\.[1-9]{1}[0-9]{5}|0\\.[0-9]{1}[1-9]{1}[0-9]{4}|0\\.[0-9]{2}[1-9]{1}[0-9]{3}|0\\.[0-9]{3}[1-9]{1}[0-9]{2}|0\\.[0-9]{4}[1-9]{1}[0-9]{1}|0\\.[0-9]{5}[1-9]{1}|[1-9]{1}[0-9]{0,8}(\\.[0-9]{6})?"]], nm: "TDec_0906Opc" };
const st$61: SimpleType = { b: "string", e: ["0","1","2"] };
const st$62: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 20, nm: "TString" };
const st$63: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20 };
const st$64: SimpleType = { b: "string", p: [["[A-Z0-9]+"]], l: 17 };
const st$65: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 40, nm: "TString" };
const st$66: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 6, nm: "TString" };
const st$67: SimpleType = { b: "string", p: [["[0-9]{7,12}"]] };
const st$68: SimpleType = { b: "string", p: [["[0-9]{3}"]] };
const st$69: SimpleType = { b: "base64Binary", l: 20 };
const st$70: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 8000, nm: "TString" };
const st$71: SimpleType = { b: "base64Binary" };
const st$72: SimpleType = { b: "string", p: [["((HTTPS?|https?)://.*\\?chCTe=[0-9]{6}[A-Z0-9]{12}[0-9]{26}&tpAmb=[1-2](&sign=[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1})?)"]], mn: 50, mx: 1000 };
const st$73: SimpleType = { b: "ID" };
const st$74: SimpleType = { b: "anyURI" };
const st$75: SimpleType = { b: "anyURI", mn: 2 };
const st_TTransformURI: SimpleType = { b: "anyURI", e: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature","http://www.w3.org/TR/2001/REC-xml-c14n-20010315"], nm: "TTransformURI" };
const st$76: SimpleType = { b: "string" };
const st_DigestValueType: SimpleType = { b: "base64Binary", nm: "DigestValueType" };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st_TProt: SimpleType = { b: "string", p: [["[0-9]{15}"]], nm: "TProt" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const TCTe_infCte_ide_toma3: ComplexType<TCTe_infCte_ide_toma3> = { id: "TCTe.infCte.ide.toma3", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "toma", t: st$15 }] } };
export const TEndereco: ComplexType<TEndereco> = { id: "TEndereco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$18 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$10 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$10 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUf }, { e: "cPais", t: st$19, n: 0 }, { e: "xPais", t: st$10, n: 0 }] } };
export const TCTe_infCte_ide_toma4: ComplexType<TCTe_infCte_ide_toma4> = { id: "TCTe.infCte.ide.toma4", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "toma", t: st$16 }, { g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$17, n: 0 }, { g: "s", i: [{ e: "xNome", t: st$10 }, { e: "xFant", t: st$10, n: 0 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderToma", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] }] } };
export const TCompraGovReduzido: ComplexType<TCompraGovReduzido> = { id: "TCompraGovReduzido", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpEnteGov", t: st_TEnteGov }, { e: "pRedutor", t: st_TDec_0302_04RTC }, { e: "tpOperGov", t: st_TOperCompraGov }, { e: "refDFeAnt", t: st_TChDFeRTC, n: 0, x: 99 }] } };
export const TCTe_infCte_ide_gPagAntecipado: ComplexType<TCTe_infCte_ide_gPagAntecipado> = { id: "TCTe.infCte.ide.gPagAntecipado", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chDFePagAnt", t: st_TChDFe }], x: 99 } };
export const TCTe_infCte_ide_gMultaJuros: ComplexType<TCTe_infCte_ide_gMultaJuros> = { id: "TCTe.infCte.ide.gMultaJuros", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTeRef", t: st_TChDFe }] } };
export const TCTe_infCte_ide: ComplexType<TCTe_infCte_ide> = { id: "TCTe.infCte.ide", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "cCT", t: st$2 }, { e: "CFOP", t: st_TCfop }, { e: "natOp", t: st$3 }, { e: "mod", t: st_TModCT }, { e: "serie", t: st$4 }, { e: "nCT", t: st_TNF }, { e: "dhEmi", t: st_TDateTimeUTC }, { e: "tpImp", t: st$5 }, { e: "tpEmis", t: st$6 }, { e: "cDV", t: st$7 }, { e: "tpAmb", t: st_TAmb }, { e: "tpCTe", t: st_TFinCTe }, { e: "procEmi", t: st_TProcEmiCTe }, { e: "verProc", t: st$8 }, { e: "indGlobalizado", t: st$9, n: 0 }, { e: "cMunEnv", t: st_TCodMunIBGE }, { e: "xMunEnv", t: st$10 }, { e: "UFEnv", t: st_TUf }, { e: "modal", t: st_TModTransp }, { e: "tpServ", t: st$11 }, { e: "cMunIni", t: st_TCodMunIBGE }, { e: "xMunIni", t: st$10 }, { e: "UFIni", t: st_TUf }, { e: "cMunFim", t: st_TCodMunIBGE }, { e: "xMunFim", t: st$10 }, { e: "UFFim", t: st_TUf }, { e: "retira", t: st$12 }, { e: "xDetRetira", t: st$13, n: 0 }, { e: "indIEToma", t: st$14 }, { g: "c", i: [{ e: "toma3", t: TCTe_infCte_ide_toma3 }, { e: "toma4", t: TCTe_infCte_ide_toma4 }] }, { g: "s", i: [{ e: "dhCont", t: st_TDateTimeUTC }, { e: "xJust", t: st$20 }], n: 0 }, { e: "gCompraGov", t: TCompraGovReduzido, n: 0 }, { e: "tpPagAnt", t: st_TPagAnt, n: 0 }, { e: "gPagAntecipado", t: TCTe_infCte_ide_gPagAntecipado, n: 0 }, { e: "gMultaJuros", t: TCTe_infCte_ide_gMultaJuros, n: 0 }] } };
export const TCTe_infCte_compl_fluxo_pass: ComplexType<TCTe_infCte_compl_fluxo_pass> = { id: "TCTe.infCte.compl.fluxo.pass", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xPass", t: st$21, n: 0 }] } };
export const TCTe_infCte_compl_fluxo: ComplexType<TCTe_infCte_compl_fluxo> = { id: "TCTe.infCte.compl.fluxo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xOrig", t: st$3, n: 0 }, { e: "pass", t: TCTe_infCte_compl_fluxo_pass, n: 0, x: -1 }, { e: "xDest", t: st$3, n: 0 }, { e: "xRota", t: st$23, n: 0 }] } };
export const TCTe_infCte_compl_Entrega_semData: ComplexType<TCTe_infCte_compl_Entrega_semData> = { id: "TCTe.infCte.compl.Entrega.semData", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpPer", t: st$24 }] } };
export const TCTe_infCte_compl_Entrega_comData: ComplexType<TCTe_infCte_compl_Entrega_comData> = { id: "TCTe.infCte.compl.Entrega.comData", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpPer", t: st$25 }, { e: "dProg", t: st_TData }] } };
export const TCTe_infCte_compl_Entrega_noPeriodo: ComplexType<TCTe_infCte_compl_Entrega_noPeriodo> = { id: "TCTe.infCte.compl.Entrega.noPeriodo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpPer", t: st$16 }, { e: "dIni", t: st_TData }, { e: "dFim", t: st_TData }] } };
export const TCTe_infCte_compl_Entrega_semHora: ComplexType<TCTe_infCte_compl_Entrega_semHora> = { id: "TCTe.infCte.compl.Entrega.semHora", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpHor", t: st$24 }] } };
export const TCTe_infCte_compl_Entrega_comHora: ComplexType<TCTe_infCte_compl_Entrega_comHora> = { id: "TCTe.infCte.compl.Entrega.comHora", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpHor", t: st$25 }, { e: "hProg", t: st_TTime }] } };
export const TCTe_infCte_compl_Entrega_noInter: ComplexType<TCTe_infCte_compl_Entrega_noInter> = { id: "TCTe.infCte.compl.Entrega.noInter", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpHor", t: st$16 }, { e: "hIni", t: st_TTime }, { e: "hFim", t: st_TTime }] } };
export const TCTe_infCte_compl_Entrega: ComplexType<TCTe_infCte_compl_Entrega> = { id: "TCTe.infCte.compl.Entrega", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "semData", t: TCTe_infCte_compl_Entrega_semData }, { e: "comData", t: TCTe_infCte_compl_Entrega_comData }, { e: "noPeriodo", t: TCTe_infCte_compl_Entrega_noPeriodo }] }, { g: "c", i: [{ e: "semHora", t: TCTe_infCte_compl_Entrega_semHora }, { e: "comHora", t: TCTe_infCte_compl_Entrega_comHora }, { e: "noInter", t: TCTe_infCte_compl_Entrega_noInter }] }] } };
export const TCTe_infCte_compl_ObsCont: ComplexType<TCTe_infCte_compl_ObsCont> = { id: "TCTe.infCte.compl.ObsCont", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$13 }] } };
export const TCTe_infCte_compl_ObsFisco: ComplexType<TCTe_infCte_compl_ObsFisco> = { id: "TCTe.infCte.compl.ObsFisco", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "xCampo", t: st$8, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$3 }] } };
export const TCTe_infCte_compl: ComplexType<TCTe_infCte_compl> = { id: "TCTe.infCte.compl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xCaracAd", t: st$21, n: 0 }, { e: "xCaracSer", t: st$22, n: 0 }, { e: "xEmi", t: st$8, n: 0 }, { e: "fluxo", t: TCTe_infCte_compl_fluxo, n: 0 }, { e: "Entrega", t: TCTe_infCte_compl_Entrega, n: 0 }, { e: "origCalc", t: st$26, n: 0 }, { e: "destCalc", t: st$26, n: 0 }, { e: "xObs", t: st$27, n: 0 }, { e: "ObsCont", t: TCTe_infCte_compl_ObsCont, n: 0, x: 10 }, { e: "ObsFisco", t: TCTe_infCte_compl_ObsFisco, n: 0, x: 10 }] } };
export const TEndeEmi: ComplexType<TEndeEmi> = { id: "TEndeEmi", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$10 }, { e: "nro", t: st$3 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$10 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$10 }, { e: "CEP", t: st$2, n: 0 }, { e: "UF", t: st_TUF_sem_EX }, { e: "fone", t: st_TFone, n: 0 }] } };
export const TCTe_infCte_emit: ComplexType<TCTe_infCte_emit> = { id: "TCTe.infCte.emit", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$28, n: 0 }, { e: "IEST", t: st$28, n: 0 }, { e: "xNome", t: st$10 }, { e: "xFant", t: st$10, n: 0 }, { e: "enderEmit", t: TEndeEmi }, { e: "CRT", t: st_TCRT }, { e: "ISUFEmit", t: st$29, n: 0 }, { e: "tpRegimeIBSCBS", t: st_TRegimeIBSCBS, n: 0 }] } };
export const TCTe_infCte_rem: ComplexType<TCTe_infCte_rem> = { id: "TCTe.infCte.rem", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$17, n: 0 }, { e: "xNome", t: st$10 }, { e: "xFant", t: st$10, n: 0 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderReme", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] } };
export const TCTe_infCte_exped: ComplexType<TCTe_infCte_exped> = { id: "TCTe.infCte.exped", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$17, n: 0 }, { e: "xNome", t: st$10 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderExped", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] } };
export const TCTe_infCte_receb: ComplexType<TCTe_infCte_receb> = { id: "TCTe.infCte.receb", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$17, n: 0 }, { e: "xNome", t: st$10 }, { e: "fone", t: st_TFone, n: 0 }, { e: "enderReceb", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] } };
export const TCTe_infCte_dest: ComplexType<TCTe_infCte_dest> = { id: "TCTe.infCte.dest", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$17, n: 0 }, { e: "xNome", t: st$10 }, { e: "fone", t: st_TFone, n: 0 }, { e: "ISUF", t: st$30, n: 0 }, { e: "enderDest", t: TEndereco }, { e: "email", t: st_TEmail, n: 0 }] } };
export const TCTe_infCte_vPrest_Comp: ComplexType<TCTe_infCte_vPrest_Comp> = { id: "TCTe.infCte.vPrest.Comp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xNome", t: st$21 }, { e: "vComp", t: st_TDec_1302 }] } };
export const TCTe_infCte_vPrest: ComplexType<TCTe_infCte_vPrest> = { id: "TCTe.infCte.vPrest", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vTPrest", t: st_TDec_1302 }, { e: "vTPrestLiq", t: st_TDec_1302, n: 0 }, { e: "vRec", t: st_TDec_1302 }, { e: "Comp", t: TCTe_infCte_vPrest_Comp, n: 0, x: -1 }] } };
export const TImp_ICMS00: ComplexType<TImp_ICMS00> = { id: "TImp.ICMS00", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$31 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }] } };
export const TImp_ICMS20: ComplexType<TImp_ICMS20> = { id: "TImp.ICMS20", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$32 }, { e: "pRedBC", t: st_TDec_0302Opc }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$33 }], n: 0 }] } };
export const TImp_ICMS45: ComplexType<TImp_ICMS45> = { id: "TImp.ICMS45", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$34 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$33 }], n: 0 }] } };
export const TImp_ICMS60: ComplexType<TImp_ICMS60> = { id: "TImp.ICMS60", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$35 }, { e: "vBCSTRet", t: st_TDec_1302 }, { e: "vICMSSTRet", t: st_TDec_1302 }, { e: "pICMSSTRet", t: st_TDec_0302 }, { e: "vCred", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$33 }], n: 0 }] } };
export const TImp_ICMS90: ComplexType<TImp_ICMS90> = { id: "TImp.ICMS90", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$36 }, { e: "pRedBC", t: st_TDec_0302Opc, n: 0 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302 }, { e: "vICMS", t: st_TDec_1302 }, { e: "vCred", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$33 }], n: 0 }] } };
export const TImp_ICMSOutraUF: ComplexType<TImp_ICMSOutraUF> = { id: "TImp.ICMSOutraUF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$36 }, { e: "pRedBCOutraUF", t: st_TDec_0302Opc, n: 0 }, { e: "vBCOutraUF", t: st_TDec_1302 }, { e: "pICMSOutraUF", t: st_TDec_0302 }, { e: "vICMSOutraUF", t: st_TDec_1302 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "cBenef", t: st$33 }], n: 0 }] } };
export const TImp_ICMSSN: ComplexType<TImp_ICMSSN> = { id: "TImp.ICMSSN", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CST", t: st$36 }, { e: "indSN", t: st$9 }] } };
export const TImp_gICMSPrevistoPagtoAntecip: ComplexType<TImp_gICMSPrevistoPagtoAntecip> = { id: "TImp.gICMSPrevistoPagtoAntecip", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vICMSPrevisto", t: st_TDec_1302 }] } };
export const TImp: ComplexType<TImp> = { id: "TImp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "ICMS00", t: TImp_ICMS00 }, { e: "ICMS20", t: TImp_ICMS20 }, { e: "ICMS45", t: TImp_ICMS45 }, { e: "ICMS60", t: TImp_ICMS60 }, { e: "ICMS90", t: TImp_ICMS90 }, { e: "ICMSOutraUF", t: TImp_ICMSOutraUF }, { e: "ICMSSN", t: TImp_ICMSSN }, { e: "gICMSPrevistoPagtoAntecip", t: TImp_gICMSPrevistoPagtoAntecip }] } };
export const TCTe_infCte_imp_ICMSUFFim: ComplexType<TCTe_infCte_imp_ICMSUFFim> = { id: "TCTe.infCte.imp.ICMSUFFim", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vBCUFFim", t: st_TDec_1302 }, { e: "pFCPUFFim", t: st_TDec_0302 }, { e: "pICMSUFFim", t: st_TDec_0302 }, { e: "pICMSInter", t: st_TDec_0302 }, { e: "vFCPUFFim", t: st_TDec_1302 }, { e: "vICMSUFFim", t: st_TDec_1302 }, { e: "vICMSUFIni", t: st_TDec_1302 }] } };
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
export const TCTe_infCte_imp: ComplexType<TCTe_infCte_imp> = { id: "TCTe.infCte.imp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "ICMS", t: TImp }, { e: "vTotTrib", t: st_TDec_1302, n: 0 }, { e: "infAdFisco", t: st$27, n: 0 }, { e: "ICMSUFFim", t: TCTe_infCte_imp_ICMSUFFim, n: 0 }, { e: "IBSCBS", t: TTribCTe, n: 0 }, { e: "vTotDFe", t: st_TDec_1302, n: 0 }] } };
export const TPagamentoRTC: ComplexType<TPagamentoRTC> = { id: "TPagamentoRTC", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "nPag", t: st$37, r: 1 }, { a: "idTransacao", t: st$38, r: 1 }], c: { g: "s", i: [{ e: "tpMeioPgto", t: st$39 }, { e: "CNPJReceb", t: st_TCnpjRTC }, { e: "CNPJBasePSP", t: st_TCnpjBaseRTC }] } };
export const TCTe_infCte_pgtoVinc: ComplexType<TCTe_infCte_pgtoVinc> = { id: "TCTe.infCte.pgtoVinc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pgto", t: TPagamentoRTC, x: 99 }] } };
export const TCTe_infCte_infCTeNorm_infCarga_infQ: ComplexType<TCTe_infCte_infCTeNorm_infCarga_infQ> = { id: "TCTe.infCte.infCTeNorm.infCarga.infQ", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cUnid", t: st$40 }, { e: "tpMed", t: st$8 }, { e: "qCarga", t: st_TDec_1104 }] } };
export const TCTe_infCte_infCTeNorm_infCarga: ComplexType<TCTe_infCte_infCTeNorm_infCarga> = { id: "TCTe.infCte.infCTeNorm.infCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vCarga", t: st_TDec_1302, n: 0 }, { e: "proPred", t: st$3 }, { e: "xOutCat", t: st$22, n: 0 }, { e: "infQ", t: TCTe_infCte_infCTeNorm_infCarga_infQ, x: -1 }, { e: "vCargaAverb", t: st_TDec_1302Opc, n: 0 }] } };
export const TUnidCarga_lacUnidCarga: ComplexType<TUnidCarga_lacUnidCarga> = { id: "TUnidCarga.lacUnidCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const TUnidCarga: ComplexType<TUnidCarga> = { id: "TUnidCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpUnidCarga", t: st_TtipoUnidCarga }, { e: "idUnidCarga", t: st_TContainer }, { e: "lacUnidCarga", t: TUnidCarga_lacUnidCarga, n: 0, x: -1 }, { e: "qtdRat", t: st_TDec_0302_0303, n: 0 }] } };
export const TUnidadeTransp_lacUnidTransp: ComplexType<TUnidadeTransp_lacUnidTransp> = { id: "TUnidadeTransp.lacUnidTransp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const TUnidadeTransp: ComplexType<TUnidadeTransp> = { id: "TUnidadeTransp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpUnidTransp", t: st_TtipoUnidTransp }, { e: "idUnidTransp", t: st_TContainer }, { e: "lacUnidTransp", t: TUnidadeTransp_lacUnidTransp, n: 0, x: -1 }, { e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "qtdRat", t: st_TDec_0302_0303, n: 0 }] } };
export const TCTe_infCte_infCTeNorm_infDoc_infNF: ComplexType<TCTe_infCte_infCTeNorm_infDoc_infNF> = { id: "TCTe.infCte.infCTeNorm.infDoc.infNF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nRoma", t: st$8, n: 0 }, { e: "nPed", t: st$8, n: 0 }, { e: "mod", t: st_TModNF }, { e: "serie", t: st$41 }, { e: "nDoc", t: st$8 }, { e: "dEmi", t: st_TData }, { e: "vBC", t: st_TDec_1302 }, { e: "vICMS", t: st_TDec_1302 }, { e: "vBCST", t: st_TDec_1302 }, { e: "vST", t: st_TDec_1302 }, { e: "vProd", t: st_TDec_1302 }, { e: "vNF", t: st_TDec_1302 }, { e: "nCFOP", t: st_TCfop }, { e: "nPeso", t: st_TDec_1203Opc, n: 0 }, { e: "PIN", t: st$42, n: 0 }, { e: "dPrev", t: st_TData, n: 0 }, { g: "c", i: [{ e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "infUnidTransp", t: TUnidadeTransp, n: 0, x: -1 }] }] } };
export const TCTe_infCte_infCTeNorm_infDoc_infNFe: ComplexType<TCTe_infCte_infCTeNorm_infDoc_infNFe> = { id: "TCTe.infCte.infCTeNorm.infDoc.infNFe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chave", t: st_TChDFe }, { e: "PIN", t: st$42, n: 0 }, { e: "dPrev", t: st_TData, n: 0 }, { g: "c", i: [{ e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "infUnidTransp", t: TUnidadeTransp, n: 0, x: -1 }] }] } };
export const TCTe_infCte_infCTeNorm_infDoc_infOutros: ComplexType<TCTe_infCte_infCTeNorm_infDoc_infOutros> = { id: "TCTe.infCte.infCTeNorm.infDoc.infOutros", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpDoc", t: st$43 }, { e: "descOutros", t: st$44, n: 0 }, { e: "nDoc", t: st$8, n: 0 }, { e: "dEmi", t: st_TData, n: 0 }, { e: "vDocFisc", t: st_TDec_1302Opc, n: 0 }, { e: "dPrev", t: st_TData, n: 0 }, { g: "c", i: [{ e: "infUnidCarga", t: TUnidCarga, n: 0, x: -1 }, { e: "infUnidTransp", t: TUnidadeTransp, n: 0, x: -1 }] }] } };
export const TCTe_infCte_infCTeNorm_infDoc_infDCe: ComplexType<TCTe_infCte_infCTeNorm_infDoc_infDCe> = { id: "TCTe.infCte.infCTeNorm.infDoc.infDCe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chave", t: st_TChDFe }] } };
export const TCTe_infCte_infCTeNorm_infDoc: ComplexType<TCTe_infCte_infCTeNorm_infDoc> = { id: "TCTe.infCte.infCTeNorm.infDoc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "infNF", t: TCTe_infCte_infCTeNorm_infDoc_infNF, x: -1 }, { e: "infNFe", t: TCTe_infCte_infCTeNorm_infDoc_infNFe, x: -1 }, { e: "infOutros", t: TCTe_infCte_infCTeNorm_infDoc_infOutros, x: -1 }, { e: "infDCe", t: TCTe_infCte_infCTeNorm_infDoc_infDCe, x: -1 }] }] } };
export const TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntPap: ComplexType<TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntPap> = { id: "TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt.idDocAntPap", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpDoc", t: st$45 }, { e: "serie", t: st$41 }, { e: "subser", t: st$46, n: 0 }, { e: "nDoc", t: st$22 }, { e: "dEmi", t: st_TData }] } };
export const TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntEle: ComplexType<TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntEle> = { id: "TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt.idDocAntEle", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTe", t: st_TChDFe }] } };
export const TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt: ComplexType<TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt> = { id: "TCTe.infCte.infCTeNorm.docAnt.emiDocAnt.idDocAnt", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "idDocAntPap", t: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntPap, x: -1 }, { e: "idDocAntEle", t: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt_idDocAntEle, x: -1 }] } };
export const TCTe_infCte_infCTeNorm_docAnt_emiDocAnt: ComplexType<TCTe_infCte_infCTeNorm_docAnt_emiDocAnt> = { id: "TCTe.infCte.infCTeNorm.docAnt.emiDocAnt", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { g: "s", i: [{ e: "IE", t: st$28 }, { e: "UF", t: st_TUf }], n: 0 }, { e: "xNome", t: st$3 }, { e: "idDocAnt", t: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt_idDocAnt, x: 2 }] } };
export const TCTe_infCte_infCTeNorm_docAnt: ComplexType<TCTe_infCte_infCTeNorm_docAnt> = { id: "TCTe.infCte.infCTeNorm.docAnt", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "emiDocAnt", t: TCTe_infCte_infCTeNorm_docAnt_emiDocAnt, x: -1 }] } };
export const rodo_occ_emiOcc: ComplexType<rodo_occ_emiOcc> = { id: "rodo.occ.emiOcc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "cInt", t: st$23, n: 0 }, { e: "IE", t: st$28 }, { e: "UF", t: st_TUf }, { e: "fone", t: st_TFone, n: 0 }] } };
export const rodo_occ: ComplexType<rodo_occ> = { id: "rodo.occ", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "serie", t: st$41, n: 0 }, { e: "nOcc", t: st$49 }, { e: "dEmi", t: st_TData }, { e: "emiOcc", t: rodo_occ_emiOcc }] } };
export const rodo: ComplexType<rodo> = { id: "rodo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "RNTRC", t: st$48 }, { e: "occ", t: rodo_occ, n: 0, x: 10 }] } };
export const aereo_natCarga: ComplexType<aereo_natCarga> = { id: "aereo.natCarga", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xDime", t: st$52, n: 0 }, { e: "cInfManu", t: st$53, n: 0, x: -1 }] } };
export const aereo_tarifa: ComplexType<aereo_tarifa> = { id: "aereo.tarifa", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CL", t: st$54 }, { e: "cTar", t: st$55, n: 0 }, { e: "vTar", t: st_TDec_1302 }] } };
export const aereo_peri_infTotAP: ComplexType<aereo_peri_infTotAP> = { id: "aereo.peri.infTotAP", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qTotProd", t: st_TDec_1104 }, { e: "uniAP", t: st$57 }] } };
export const aereo_peri: ComplexType<aereo_peri> = { id: "aereo.peri", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nONU", t: st$56 }, { e: "qTotEmb", t: st$8 }, { e: "infTotAP", t: aereo_peri_infTotAP }] } };
export const aereo: ComplexType<aereo> = { id: "aereo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nMinu", t: st$50, n: 0 }, { e: "nOCA", t: st$51, n: 0 }, { e: "dPrevAereo", t: st_TData }, { e: "natCarga", t: aereo_natCarga }, { e: "tarifa", t: aereo_tarifa }, { e: "peri", t: aereo_peri, n: 0, x: -1 }] } };
export const aquav_balsa: ComplexType<aquav_balsa> = { id: "aquav.balsa", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xBalsa", t: st$3 }] } };
export const aquav_detCont_lacre: ComplexType<aquav_detCont_lacre> = { id: "aquav.detCont.lacre", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nLacre", t: st$8 }] } };
export const aquav_detCont_infDoc_infNF: ComplexType<aquav_detCont_infDoc_infNF> = { id: "aquav.detCont.infDoc.infNF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "serie", t: st$41 }, { e: "nDoc", t: st$8 }, { e: "unidRat", t: st_TDec_0302_0303, n: 0 }] } };
export const aquav_detCont_infDoc_infNFe: ComplexType<aquav_detCont_infDoc_infNFe> = { id: "aquav.detCont.infDoc.infNFe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chave", t: st_TChDFe }, { e: "unidRat", t: st_TDec_0302_0303, n: 0 }] } };
export const aquav_detCont_infDoc: ComplexType<aquav_detCont_infDoc> = { id: "aquav.detCont.infDoc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "c", i: [{ e: "infNF", t: aquav_detCont_infDoc_infNF, x: -1 }, { e: "infNFe", t: aquav_detCont_infDoc_infNFe, x: -1 }] } };
export const aquav_detCont: ComplexType<aquav_detCont> = { id: "aquav.detCont", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nCont", t: st_TContainer }, { e: "lacre", t: aquav_detCont_lacre, n: 0, x: 3 }, { e: "infDoc", t: aquav_detCont_infDoc, n: 0 }] } };
export const aquav: ComplexType<aquav> = { id: "aquav", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vPrest", t: st_TDec_1302 }, { e: "vAFRMM", t: st_TDec_1302 }, { e: "xNavio", t: st$3 }, { e: "balsa", t: aquav_balsa, n: 0, x: 3 }, { e: "nViag", t: st$58, n: 0 }, { e: "direc", t: st$59 }, { e: "irin", t: st$60 }, { e: "detCont", t: aquav_detCont, n: 0, x: -1 }, { e: "tpNav", t: st$12, n: 0 }] } };
export const TEnderFer: ComplexType<TEnderFer> = { id: "TEnderFer", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xLgr", t: st$18 }, { e: "nro", t: st$3, n: 0 }, { e: "xCpl", t: st$3, n: 0 }, { e: "xBairro", t: st$10, n: 0 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$10 }, { e: "CEP", t: st$2 }, { e: "UF", t: st_TUf }] } };
export const ferrov_trafMut_ferroEnv: ComplexType<ferrov_trafMut_ferroEnv> = { id: "ferrov.trafMut.ferroEnv", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "cInt", t: st$23, n: 0 }, { e: "IE", t: st$28, n: 0 }, { e: "xNome", t: st$10 }, { e: "enderFerro", t: TEnderFer }] } };
export const ferrov_trafMut: ComplexType<ferrov_trafMut> = { id: "ferrov.trafMut", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "respFat", t: st$5 }, { e: "ferrEmi", t: st$5 }, { e: "vFrete", t: st_TDec_1302 }, { e: "chCTeFerroOrigem", t: st_TChDFe, n: 0 }, { e: "ferroEnv", t: ferrov_trafMut_ferroEnv, n: 0, x: -1 }] } };
export const ferrov: ComplexType<ferrov> = { id: "ferrov", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpTraf", t: st$15 }, { e: "trafMut", t: ferrov_trafMut, n: 0 }, { e: "fluxo", t: st$23 }] } };
export const duto: ComplexType<duto> = { id: "duto", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "vTar", t: st_TDec_0906Opc, n: 0 }, { e: "dIni", t: st_TData }, { e: "dFim", t: st_TData }, { e: "dRefPgto", t: st_TData, n: 0 }, { e: "classDuto", t: st$25, n: 0 }, { e: "tpContratacao", t: st$61, n: 0 }, { e: "codPontoEntrada", t: st$62, n: 0 }, { e: "codPontoSaida", t: st$62, n: 0 }, { e: "nContrato", t: st$62, n: 0 }] } };
export const multimodal_seg_infSeg: ComplexType<multimodal_seg_infSeg> = { id: "multimodal.seg.infSeg", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xSeg", t: st$22 }, { e: "CNPJ", t: st_TCnpjOpc }] } };
export const multimodal_seg: ComplexType<multimodal_seg> = { id: "multimodal.seg", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infSeg", t: multimodal_seg_infSeg }, { e: "nApol", t: st$8 }, { e: "nAver", t: st$8 }] } };
export const multimodal: ComplexType<multimodal> = { id: "multimodal", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "COTM", t: st$63 }, { e: "indNegociavel", t: st$12 }, { e: "seg", t: multimodal_seg, n: 0 }] } };
export const TCTe_infCte_infCTeNorm_infModal: ComplexType<TCTe_infCte_infCTeNorm_infModal> = { id: "TCTe.infCte.infCTeNorm.infModal", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versaoModal", t: st$47, r: 1 }], c: { g: "s", i: [{ g: "c", i: [{ e: "rodo", t: rodo }, { e: "aereo", t: aereo }, { e: "aquav", t: aquav }, { e: "ferrov", t: ferrov }, { e: "duto", t: duto }, { e: "multimodal", t: multimodal }] }] } };
export const TCTe_infCte_infCTeNorm_veicNovos: ComplexType<TCTe_infCte_infCTeNorm_veicNovos> = { id: "TCTe.infCte.infCTeNorm.veicNovos", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chassi", t: st$64 }, { e: "cCor", t: st$55 }, { e: "xCor", t: st$65 }, { e: "cMod", t: st$66 }, { e: "vUnit", t: st_TDec_1302 }, { e: "vFrete", t: st_TDec_1302 }] } };
export const TCTe_infCte_infCTeNorm_cobr_fat: ComplexType<TCTe_infCte_infCTeNorm_cobr_fat> = { id: "TCTe.infCte.infCTeNorm.cobr.fat", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nFat", t: st$3, n: 0 }, { e: "vOrig", t: st_TDec_1302Opc, n: 0 }, { e: "vDesc", t: st_TDec_1302Opc, n: 0 }, { e: "vLiq", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTe_infCte_infCTeNorm_cobr_dup: ComplexType<TCTe_infCte_infCTeNorm_cobr_dup> = { id: "TCTe.infCte.infCTeNorm.cobr.dup", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nDup", t: st$3, n: 0 }, { e: "dVenc", t: st_TData, n: 0 }, { e: "vDup", t: st_TDec_1302Opc, n: 0 }] } };
export const TCTe_infCte_infCTeNorm_cobr: ComplexType<TCTe_infCte_infCTeNorm_cobr> = { id: "TCTe.infCte.infCTeNorm.cobr", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "fat", t: TCTe_infCte_infCTeNorm_cobr_fat, n: 0 }, { e: "dup", t: TCTe_infCte_infCTeNorm_cobr_dup, n: 0, x: -1 }] } };
export const TCTe_infCte_infCTeNorm_infCteSub: ComplexType<TCTe_infCte_infCTeNorm_infCteSub> = { id: "TCTe.infCte.infCTeNorm.infCteSub", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCte", t: st_TChDFe }, { e: "indAlteraToma", t: st$9, n: 0 }] } };
export const TCTe_infCte_infCTeNorm_infGlobalizado: ComplexType<TCTe_infCte_infCTeNorm_infGlobalizado> = { id: "TCTe.infCte.infCTeNorm.infGlobalizado", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xObs", t: st$20 }] } };
export const TCTe_infCte_infCTeNorm_infServVinc_infCTeMultimodal: ComplexType<TCTe_infCte_infCTeNorm_infServVinc_infCTeMultimodal> = { id: "TCTe.infCte.infCTeNorm.infServVinc.infCTeMultimodal", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTeMultimodal", t: st_TChDFe }] } };
export const TCTe_infCte_infCTeNorm_infServVinc: ComplexType<TCTe_infCte_infCTeNorm_infServVinc> = { id: "TCTe.infCte.infCTeNorm.infServVinc", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infCTeMultimodal", t: TCTe_infCte_infCTeNorm_infServVinc_infCTeMultimodal, x: -1 }] } };
export const TCTe_infCte_infCTeNorm: ComplexType<TCTe_infCte_infCTeNorm> = { id: "TCTe.infCte.infCTeNorm", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infCarga", t: TCTe_infCte_infCTeNorm_infCarga }, { e: "infDoc", t: TCTe_infCte_infCTeNorm_infDoc, n: 0 }, { e: "docAnt", t: TCTe_infCte_infCTeNorm_docAnt, n: 0 }, { e: "infModal", t: TCTe_infCte_infCTeNorm_infModal }, { e: "veicNovos", t: TCTe_infCte_infCTeNorm_veicNovos, n: 0, x: -1 }, { e: "cobr", t: TCTe_infCte_infCTeNorm_cobr, n: 0 }, { e: "infCteSub", t: TCTe_infCte_infCTeNorm_infCteSub, n: 0 }, { e: "infGlobalizado", t: TCTe_infCte_infCTeNorm_infGlobalizado, n: 0 }, { e: "infServVinc", t: TCTe_infCte_infCTeNorm_infServVinc, n: 0 }] } };
export const TCTe_infCte_infCteComp: ComplexType<TCTe_infCte_infCteComp> = { id: "TCTe.infCte.infCteComp", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chCTe", t: st_TChDFe }] } };
export const TCTe_infCte_autXML: ComplexType<TCTe_infCte_autXML> = { id: "TCTe.infCte.autXML", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }] } };
export const TRespTec: ComplexType<TRespTec> = { id: "TRespTec", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "xContato", t: st$10 }, { e: "email", t: st_TEmail }, { e: "fone", t: st$67 }, { g: "s", i: [{ e: "idCSRT", t: st$68 }, { e: "hashCSRT", t: st$69 }], n: 0 }] } };
export const TCTe_infCte_infSolicNFF: ComplexType<TCTe_infCte_infSolicNFF> = { id: "TCTe.infCte.infSolicNFF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xSolic", t: st$70 }] } };
export const TRSAKeyValueType: ComplexType<TRSAKeyValueType> = { id: "TRSAKeyValueType", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "Modulus", t: st$71 }, { e: "Exponent", t: st$71 }] } };
export const TCTe_infCte_infPAA_PAASignature: ComplexType<TCTe_infCte_infPAA_PAASignature> = { id: "TCTe.infCte.infPAA.PAASignature", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "SignatureValue", t: st$71 }, { e: "RSAKeyValue", t: TRSAKeyValueType }] } };
export const TCTe_infCte_infPAA: ComplexType<TCTe_infCte_infPAA> = { id: "TCTe.infCte.infPAA", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJPAA", t: st_TCnpj }, { e: "PAASignature", t: TCTe_infCte_infPAA_PAASignature }] } };
export const TCTe_infCte: ComplexType<TCTe_infCte> = { id: "TCTe.infCte", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "Id", t: st$1, r: 1 }], c: { g: "s", i: [{ e: "ide", t: TCTe_infCte_ide }, { e: "compl", t: TCTe_infCte_compl, n: 0 }, { e: "emit", t: TCTe_infCte_emit }, { e: "rem", t: TCTe_infCte_rem, n: 0 }, { e: "exped", t: TCTe_infCte_exped, n: 0 }, { e: "receb", t: TCTe_infCte_receb, n: 0 }, { e: "dest", t: TCTe_infCte_dest, n: 0 }, { e: "vPrest", t: TCTe_infCte_vPrest }, { e: "imp", t: TCTe_infCte_imp }, { e: "pgtoVinc", t: TCTe_infCte_pgtoVinc, n: 0, u: ["nPag","idTransacao"] }, { g: "c", i: [{ e: "infCTeNorm", t: TCTe_infCte_infCTeNorm }, { e: "infCteComp", t: TCTe_infCte_infCteComp, x: 10 }] }, { e: "autXML", t: TCTe_infCte_autXML, n: 0, x: 10 }, { e: "infRespTec", t: TRespTec, n: 0 }, { e: "infSolicNFF", t: TCTe_infCte_infSolicNFF, n: 0 }, { e: "infPAA", t: TCTe_infCte_infPAA, n: 0 }] } };
export const TCTe_infCTeSupl: ComplexType<TCTe_infCTeSupl> = { id: "TCTe.infCTeSupl", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "qrCodCTe", t: st$72 }] } };
export const SignedInfoType_CanonicalizationMethod: ComplexType<SignedInfoType_CanonicalizationMethod> = { id: "SignedInfoType.CanonicalizationMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$74, r: 1, f: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" }] };
export const SignedInfoType_SignatureMethod: ComplexType<SignedInfoType_SignatureMethod> = { id: "SignedInfoType.SignatureMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$74, r: 1, f: "http://www.w3.org/2000/09/xmldsig#rsa-sha1" }] };
export const TransformType: ComplexType<TransformType> = { id: "TransformType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st_TTransformURI, r: 1 }], c: { g: "s", i: [{ e: "XPath", t: st$76 }], n: 0, x: -1 } };
export const TransformsType: ComplexType<TransformsType> = { id: "TransformsType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "Transform", t: TransformType, n: 2, x: 2 }] } };
export const ReferenceType_DigestMethod: ComplexType<ReferenceType_DigestMethod> = { id: "ReferenceType.DigestMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$74, r: 1, f: "http://www.w3.org/2000/09/xmldsig#sha1" }] };
export const ReferenceType: ComplexType<ReferenceType> = { id: "ReferenceType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$73 }, { a: "URI", t: st$75, r: 1 }, { a: "Type", t: st$74 }], c: { g: "s", i: [{ e: "Transforms", t: TransformsType, u: ["Algorithm"] }, { e: "DigestMethod", t: ReferenceType_DigestMethod }, { e: "DigestValue", t: st_DigestValueType }] } };
export const SignedInfoType: ComplexType<SignedInfoType> = { id: "SignedInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$73 }], c: { g: "s", i: [{ e: "CanonicalizationMethod", t: SignedInfoType_CanonicalizationMethod }, { e: "SignatureMethod", t: SignedInfoType_SignatureMethod }, { e: "Reference", t: ReferenceType }] } };
export const SignatureValueType: ComplexType<SignatureValueType> = { id: "SignatureValueType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$73 }], tx: st$71 };
export const X509DataType: ComplexType<X509DataType> = { id: "X509DataType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "X509Certificate", t: st$71 }] } };
export const KeyInfoType: ComplexType<KeyInfoType> = { id: "KeyInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$73 }], c: { g: "s", i: [{ e: "X509Data", t: X509DataType }] } };
export const SignatureType: ComplexType<SignatureType> = { id: "SignatureType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$73 }], c: { g: "s", i: [{ e: "SignedInfo", t: SignedInfoType }, { e: "SignatureValue", t: SignatureValueType }, { e: "KeyInfo", t: KeyInfoType }] } };
export const TCTe: ComplexType<TCTe> = { id: "TCTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "infCte", t: TCTe_infCte }, { e: "infCTeSupl", t: TCTe_infCTeSupl, n: 0 }, { e: "Signature", t: SignatureType, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TProtCTe_infProt: ComplexType<TProtCTe_infProt> = { id: "TProtCTe.infProt", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "Id", t: st$73 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "chCTe", t: st_TChDFe }, { e: "dhRecbto", t: st_TDateTimeUTC }, { e: "nProt", t: st_TProt, n: 0 }, { e: "digVal", t: st_DigestValueType, n: 0 }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }] } };
export const TProtCTe_infFisco: ComplexType<TProtCTe_infFisco> = { id: "TProtCTe.infFisco", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "cMsg", t: st_TStat }, { e: "xMsg", t: st_TMotivo }] } };
export const TProtCTe: ComplexType<TProtCTe> = { id: "TProtCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "infProt", t: TProtCTe_infProt }, { e: "infFisco", t: TProtCTe_infFisco, n: 0 }, { e: "Signature", t: SignatureType, n: 0, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const cteProc: ComplexType<cteProc> = { id: "cteProc", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }, { a: "ipTransmissor", t: st_TIPv4 }, { a: "nPortaCon", t: st$0 }, { a: "dhConexao", t: st_TDateTimeUTC }], c: { g: "s", i: [{ e: "CTe", t: TCTe }, { e: "protCTe", t: TProtCTe }] } };
export const TRetCTe: ComplexType<TRetCTe> = { id: "TRetCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerCTe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "cUF", t: st_TCodUfIBGE }, { e: "verAplic", t: st_TVerAplic }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "protCTe", t: TProtCTe, n: 0 }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `cteProc` (tipo cteProc). */
export const cteProcElement: ElementoRaiz<cteProc> = { nome: "cteProc", ns: "http://www.portalfiscal.inf.br/cte", tipo: cteProc };
/** Elemento raiz `CTe` (tipo TCTe). */
export const CTeElement: ElementoRaiz<TCTe> = { nome: "CTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TCTe };
/** Elemento raiz `retCTe` (tipo TRetCTe). */
export const retCTeElement: ElementoRaiz<TRetCTe> = { nome: "retCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetCTe };
