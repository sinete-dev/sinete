// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_010i_v1.03. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * NF-e 4.00 (NT 2025.002 v1.60, NT 2026.005 v1.01, NT 2026.006 v1.02 e NT 2026.008 v1.02): NFe, nfeProc, enviNFe, retEnviNFe, consReciNFe e retConsReciNFe.
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - nfe/PL_010i_v1.03 (PL_010i_v1.03.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "../runtime/desc.ts";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "nfe/PL_010i",
  "documento": "nfe",
  "pl": "PL_010i_v1.03",
  "fontes": [
    {
      "pacote": "nfe/PL_010i_v1.03",
      "arquivo": "PL_010i_v1.03.zip",
      "sha256": "dcc86a2234395c6bb8ef8d45ca78adadc41bc384893c96dbf6100bafa134ce61",
      "url": "https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=2ZYbFrRFKL8="
    }
  ]
};

// ---------- tipos ----------

/**
 * Tipo Código da UF da tabela do IBGE
 * xsd:TCodUfIBGE
 */
export type TCodUfIBGE = "11" | "12" | "13" | "14" | "15" | "16" | "17" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "31" | "32" | "33" | "35" | "41" | "42" | "43" | "50" | "51" | "52" | "53";

/**
 * Dados da NF modelo 1/1A referenciada ou NF modelo 2 referenciada
 * xsd: tipo anônimo de TNFe.infNFe.ide.NFref.refNF
 */
export type TNFe_infNFe_ide_NFref_refNF = {
  /**
   * Código da UF do emitente do Documento Fiscal. Utilizar a Tabela do IBGE.
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * AAMM da emissão
   * pattern `[0-9]{2}[0]{1}[1-9]{1}|[0-9]{2}[1]{1}[0-2]{1}`
   */
  AAMM: string;
  /**
   * CNPJ do emitente do documento fiscal referenciado
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  /** Código do modelo do Documento Fiscal. Utilizar 01 para NF modelo 1/1A e 02 para NF modelo 02 */
  mod: "01" | "02";
  /**
   * Série do Documento Fiscal, informar zero se inexistente
   * xsd:TSerie, pattern `0|[1-9]{1}[0-9]{0,2}`
   */
  serie: string;
  /**
   * Número do Documento Fiscal
   * xsd:TNF, pattern `[1-9]{1}[0-9]{0,8}`
   */
  nNF: string;
};

/**
 * Grupo com as informações NF de produtor referenciada
 * xsd: tipo anônimo de TNFe.infNFe.ide.NFref.refNFP
 */
export type TNFe_infNFe_ide_NFref_refNFP = {
  /**
   * Código da UF do emitente do Documento FiscalUtilizar a Tabela do IBGE (Anexo IV - Tabela de UF, Município e País)
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * AAMM da emissão da NF de produtor
   * pattern `[0-9]{2}[0]{1}[1-9]{1}|[0-9]{2}[1]{1}[0-2]{1}`
   */
  AAMM: string;
  /**
   * IE do emitente da NF de Produtor
   * xsd:TIeDest, tamanho 0..14, pattern `ISENTO|[0-9]{2,14}`
   */
  IE: string;
  /** Código do modelo do Documento Fiscal - utilizar 04 para NF de produtor  ou 01 para NF Avulsa */
  mod: "01" | "04";
  /**
   * Série do Documento Fiscal, informar zero se inexistentesérie
   * xsd:TSerie, pattern `0|[1-9]{1}[0-9]{0,2}`
   */
  serie: string;
  /**
   * Número do Documento Fiscal - 1 – 999999999
   * xsd:TNF, pattern `[1-9]{1}[0-9]{0,8}`
   */
  nNF: string;
} & (
  ({
  /**
   * CNPJ do emitente da NF de produtor
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do emitente da NF de produtor
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Grupo do Cupom Fiscal vinculado à NF-e
 * xsd: tipo anônimo de TNFe.infNFe.ide.NFref.refECF
 */
export type TNFe_infNFe_ide_NFref_refECF = {
  /**
   * Código do modelo do Documento Fiscal
   * Preencher com "2B", quando se tratar de Cupom Fiscal emitido por máquina registradora (não ECF), com "2C", quando se tratar de Cupom Fiscal PDV, ou "2D", quando se tratar de Cupom Fiscal (emitido por ECF)
   */
  mod: "2B" | "2C" | "2D";
  /**
   * Informar o número de ordem seqüencial do ECF que emitiu o Cupom Fiscal vinculado à NF-e
   * pattern `[0-9]{1,3}`
   */
  nECF: string;
  /**
   * Informar o Número do Contador de Ordem de Operação - COO vinculado à NF-e
   * pattern `[0-9]{1,6}`
   */
  nCOO: string;
};

/**
 * Grupo de infromações da NF referenciada
 * xsd: tipo anônimo de TNFe.infNFe.ide.NFref
 */
export type TNFe_infNFe_ide_NFref = {

} & (
  ({
  /**
   * Chave de acesso das NF-e referenciadas. Chave de acesso compostas por Código da UF (tabela do IBGE) + AAMM da emissão + CNPJ do Emitente + modelo, série e número da NF-e Referenciada + Código Numérico + DV.
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  refNFe: string;
  refNFeSig?: never; refNF?: never; refNFP?: never; refCTe?: never; refECF?: never;
})
  | ({
  /**
   * Referencia uma NF-e (modelo 55) emitida anteriormente pela sua Chave de Acesso com código numérico zerado, permitindo manter o sigilo da NF-e referenciada.
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  refNFeSig: string;
  refNFe?: never; refNF?: never; refNFP?: never; refCTe?: never; refECF?: never;
})
  | ({
  /** Dados da NF modelo 1/1A referenciada ou NF modelo 2 referenciada */
  refNF: TNFe_infNFe_ide_NFref_refNF;
  refNFe?: never; refNFeSig?: never; refNFP?: never; refCTe?: never; refECF?: never;
})
  | ({
  /** Grupo com as informações NF de produtor referenciada */
  refNFP: TNFe_infNFe_ide_NFref_refNFP;
  refNFe?: never; refNFeSig?: never; refNF?: never; refCTe?: never; refECF?: never;
})
  | ({
  /**
   * Utilizar esta TAG para referenciar um CT-e emitido anteriormente, vinculada a NF-e atual
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  refCTe: string;
  refNFe?: never; refNFeSig?: never; refNF?: never; refNFP?: never; refECF?: never;
})
  | ({
  /** Grupo do Cupom Fiscal vinculado à NF-e */
  refECF: TNFe_infNFe_ide_NFref_refECF;
  refNFe?: never; refNFeSig?: never; refNF?: never; refNFP?: never; refCTe?: never;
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
 * xsd: TCompraGov
 */
export type TCompraGov = {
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
   * Percentual de redução de alíquota em compra governamental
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
 * Informado para abater as parcelas de antecipação de pagamento, conforme Art. 10. § 4º
 * xsd: tipo anônimo de TNFe.infNFe.ide.gPagAntecipado
 */
export type TNFe_infNFe_ide_gPagAntecipado = {
  /**
   * Chave de acesso da NF-e de antecipação de pagamento
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   * ocorre 1..99
   */
  refNFe: string[];
};

/**
 * Tipo Modelo Documento Fiscal
 * xsd:TMod
 */
export type TMod = "55" | "65";

/**
 * Tipo Ambiente
 * xsd:TAmb
 */
export type TAmb = "1" | "2";

/**
 * Tipo Finalidade da NF-e (1=Normal; 2=Complementar; 3=Ajuste; 4=Devolução/Retorno)
 * xsd:TFinNFe
 */
export type TFinNFe = "1" | "2" | "3" | "4" | "5" | "6";

/**
 * Tipo de Nota de Débito:
 * 01=Transferência de créditos para Cooperativas;
 * 02=Anulação de Crédito por Saídas Imunes/Isentas;
 * 03=Débitos de notas fiscais não processadas na apuração;
 * 04=Multa e juros;
 * 05=Transferência de crédito na sucessão;
 * 06=Pagamento antecipado;
 * 07=Perda em estoque (Perecimento, Perda, Furto, Roubo);
 * 08=Desenquadramento do SN;
 * 09=Retorno por recusa parcial na entrega (emitida pelo Destinatário);
 * xsd:TTpNFDebito
 */
export type TTpNFDebito = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09";

/**
 * Tipo de Nota de Crédito:
 * 01=Multa e juros;
 * 02=Apropriação de crédito presumido de IBS sobre o saldo devedor na ZFM (art. 450, § 1º, LC 214/25);
 * 03=Retorno por recusa na entrega ou por não localização do destinatário na tentativa de entrega;
 * 04=Redução de valores ou quantidades;
 * 05=Transferência de crédito na sucessão;
 * 06=Retorno por recusa parcial na entrega;
 * xsd:TTpNFCredito
 */
export type TTpNFCredito = "01" | "02" | "03" | "04" | "05" | "06";

/**
 * Tipo processo de emissão da NF-e
 * xsd:TProcEmi
 */
export type TProcEmi = "0" | "1" | "2" | "3" | "4";

/**
 * identificação da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.ide
 */
export type TNFe_infNFe_ide = {
  /**
   * Código da UF do emitente do Documento Fiscal. Utilizar a Tabela do IBGE.
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Código numérico que compõe a Chave de Acesso. Número aleatório gerado pelo emitente para cada NF-e.
   * pattern `[0-9]{8}`
   */
  cNF: string;
  /**
   * Descrição da Natureza da Operação
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  natOp: string;
  /**
   * Código do modelo do Documento Fiscal. 55 = NF-e; 65 = NFC-e.
   * xsd:TMod
   */
  mod: TMod;
  /**
   * Série do Documento Fiscal
   * xsd:TSerie, pattern `0|[1-9]{1}[0-9]{0,2}`
   */
  serie: string;
  /**
   * Número do Documento Fiscal
   * xsd:TNF, pattern `[1-9]{1}[0-9]{0,8}`
   */
  nNF: string;
  /**
   * Data e Hora de emissão do Documento Fiscal (AAAA-MM-DDThh:mm:ssTZD) ex.: 2012-09-01T13:00:00-03:00
   * xsd:TDateTimeUTC
   */
  dhEmi: string;
  /**
   * Data e Hora da saída ou de entrada da mercadoria / produto (AAAA-MM-DDTHH:mm:ssTZD)
   * xsd:TDateTimeUTC
   */
  dhSaiEnt?: string;
  /**
   * Data da previsão de entrega ou disponibilização do bem (AAAA-MM-DD)
   * xsd:TData
   */
  dPrevEntrega?: string;
  /** Tipo do Documento Fiscal (0 - entrada; 1 - saída) */
  tpNF: "0" | "1";
  /** Identificador de Local de destino da operação (1-Interna;2-Interestadual;3-Exterior) */
  idDest: "1" | "2" | "3";
  /**
   * Código do Município de Ocorrência do Fato Gerador (utilizar a tabela do IBGE)
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFG: string;
  /**
   * Informar o município de ocorrência do fato gerador do fato gerador do IBS / CBS.
   * Campo preenchido somente quando "indPres = 5 (Operação presencial, fora do estabelecimento)", e não estiver preenchido o endereço do destinatário (grupo: E05) nem o local de entrega (grupo: G01).
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFGIBS?: string;
  /**
   * Formato de impressão do DANFE:
   * 0 - Sem DANFE;
   * 1 - DANFE Retrato;
   * 2 - DANFE Paisagem;
   * 3 - DANFE Simplificado;
   * 4 - DANFE NFC-e;
   * 5 - DANFE NFC-e em mensagem eletrônica;
   * 6 - DANFE Simplificado Tipo 2 (nas condições do Ajuste SINIEF 13/26).
   */
  tpImp: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Forma de emissão da NF-e:
   * 1 - Normal;
   * 2 - Contingência FS;
   * 3 - Regime Especial NFF (NT 2021.002);
   * 4 - Contingência DPEC;
   * 5 - Contingência FSDA;
   * 6 - Contingência SVC - AN;
   * 7 - Contingência SVC - RS;
   * 9 - Contingência off-line da NFC-e e da NF-e com DANFE Simplificado Tipo 2.
   */
  tpEmis: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "9";
  /**
   * Digito Verificador da Chave de Acesso da NF-e
   * pattern `[0-9]{1}`
   */
  cDV: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Finalidade da emissão da NF-e:
   * 1 - NFe normal
   * 2 - NFe complementar
   * 3 - NFe de ajuste
   * 4 - Devolução/Retorno
   * 5 - Nota de crédito
   * 6 - Nota de débito
   * xsd:TFinNFe
   */
  finNFe: TFinNFe;
  /**
   * Tipo de Nota de Débito
   * xsd:TTpNFDebito
   */
  tpNFDebito?: TTpNFDebito;
  /**
   * Tipo de Nota de Crédito
   * xsd:TTpNFCredito
   */
  tpNFCredito?: TTpNFCredito;
  /** Indica operação com consumidor final (0-Não;1-Consumidor Final) */
  indFinal: "0" | "1";
  /**
   * Indicador de presença do comprador no estabelecimento comercial no momento da oepração:
   * 0 - Não se aplica (ex.: Nota Fiscal complementar ou de ajuste);
   * 1 - Operação presencial;
   * 2 - Operação não presencial, internet;
   * 3 - Operação não presencial, teleatendimento;
   * 4 - Operação não presencial com NFC-e e NFe com DANFE Simplificado Tipo 2 (com entrega);
   * 5 - Operação presencial, fora do estabelecimento;
   * 9 - Operação não presencial, outros.
   */
  indPres: "0" | "1" | "2" | "3" | "4" | "5" | "9";
  /**
   * Indicador de intermediador/marketplace
   * 0=Operação sem intermediador (em site ou plataforma própria)
   * 1=Operação em site ou plataforma de terceiros (intermediadores/marketplace)
   */
  indIntermed?: "0" | "1";
  /**
   * Código indicador do local da operação de fornecimento
   * pattern `[0-9]{6}`
   */
  cIndOp?: string;
  /**
   * Processo de emissão utilizado com a seguinte codificação:
   * 0 - emissão de NF-e com aplicativo do contribuinte;
   * 1 - emissão de NF-e avulsa pelo Fisco;
   * 2 - emissão de NF-e avulsa, pelo contribuinte com seu certificado digital, através do site
   * do Fisco;
   * 3 - emissão de NF-e pelo contribuinte com aplicativo fornecido pelo Fisco;
   * 4 - emissão de NF-e por Provedor de Assinatura e Autorização - PAA.
   * xsd:TProcEmi
   */
  procEmi: TProcEmi;
  /**
   * versão do aplicativo utilizado no processo de
   * emissão
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verProc: string;
  /**
   * Informar a data e hora de entrada em contingência contingência no formato  (AAAA-MM-DDThh:mm:ssTZD) ex.: 2012-09-01T13:00:00-03:00.
   * xsd:TDateTimeUTC
   */
  dhCont?: string;
  /**
   * Informar a Justificativa da entrada
   * xsd:TString, tamanho 15..256, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xJust?: string;
  /**
   * Grupo de infromações da NF referenciada
   * ocorre 0..999
   */
  NFref?: TNFe_infNFe_ide_NFref[];
  /** Grupo de Compras Governamentais */
  gCompraGov?: TCompraGov;
  /** Informado para abater as parcelas de antecipação de pagamento, conforme Art. 10. § 4º */
  gPagAntecipado?: TNFe_infNFe_ide_gPagAntecipado;
};

/**
 * Tipo Sigla da UF de emissor // acrescentado em 24/10/08
 * xsd:TUfEmi
 */
export type TUfEmi = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO";

/**
 * Tipo Dados do Endereço do Emitente  // 24/10/08 - desmembrado / tamanho mínimo
 * xsd: TEnderEmi
 */
export type TEnderEmi = {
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
   * Código do município
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMun: string;
  /**
   * Nome do município
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMun: string;
  /**
   * Sigla da UF
   * xsd:TUfEmi
   */
  UF: TUfEmi;
  /**
   * CEP - NT 2011/004
   * pattern `[0-9]{8}`
   */
  CEP: string;
  /**
   * Código do país
   * xsd:TString, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cPais?: "1058";
  /**
   * Nome do país
   * xsd:TString, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPais?: "Brasil" | "BRASIL";
  /**
   * Preencher com Código DDD + número do telefone (v.2.0)
   * pattern `[0-9]{6,14}`
   */
  fone?: string;
};

/**
 * Tipo Identificação Adicional
 * xsd: TIdentificacaoAdicional
 */
export type TIdentificacaoAdicional = {

} & (
  ({
  /** xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}` */
  CPFAdicional: string;
  CNPJAdicional?: never;
})
  | ({
  /** xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}` */
  CNPJAdicional: string;
  CPFAdicional?: never;
})
);

/**
 * Código do tipo de operação da contranota de produtor rural:
 * 1=Contranota de fixação: quando a quantidade e/ou o valor definitivos da operação só são apurados depois do recebimento da mercadoria (ex.: preço a fixar, pesagem ou classificação no destino). Informa as quantidades e os valores totais efetivos da operação, que podem ser diferentes dos que constam na nota do produtor rural referenciada;
 * 2=Contranota simples: quando as quantidades e os valores da operação são os mesmos que constam na nota do produtor rural referenciada, sem ajuste;
 * 3=NF-e de Entrada de complementação: quando as quantidades e valores são complementares, referenciando a nota do produtor rural complementada;
 * 4=NF-e de Entrada, sem emissão de nota pelo produtor rural;
 * 5=NF-e de Entrada, com emissão de nota posterior pelo produtor rural referenciando a NF-e de Entrada.
 * xsd:TcIndOpCN
 */
export type TcIndOpCN = "1" | "2" | "3" | "4" | "5";

/**
 * Grupo de informações de Contranota de Produtor Rural
 * xsd: tipo anônimo de TNFe.infNFe.emit.gContranotaPR
 */
export type TNFe_infNFe_emit_gContranotaPR = {
  /**
   * Código do tipo de operação da contranota de produtor rural
   * xsd:TcIndOpCN
   */
  cIndOpCN: TcIndOpCN;
};

/**
 * Identificação do emitente
 * xsd: tipo anônimo de TNFe.infNFe.emit
 */
export type TNFe_infNFe_emit = {
  /**
   * Razão Social ou Nome do emitente
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Nome fantasia
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xFant?: string;
  /** Endereço do emitente */
  enderEmit: TEnderEmi;
  /**
   * Inscrição Estadual do Emitente
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}|ISENTO`
   */
  IE?: string;
  /**
   * Inscricao Estadual do Substituto Tributário
   * xsd:TIeST, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IEST?: string;
  /**
   * Inscrição Municipal
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  IM?: string;
  /**
   * CNAE Fiscal
   * pattern `[0-9]{7}`
   */
  CNAE?: string;
  /**
   * Código de Regime Tributário.
   * Este campo será obrigatoriamente preenchido com:
   * 1 – Simples Nacional;
   * 2 – Simples Nacional – excesso de sublimite de receita bruta;
   * 3 – Regime Normal.
   * 4 - Simples Nacional - Microempreendedor individual - MEI
   */
  CRT: "1" | "2" | "3" | "4";
  /**
   * Tipo de Regime de Apuração do IBS e da CBS:
   * 1 - Contribuinte do Simples Nacional (CRT=1 ou 2) com opção pelo regime regular do IBS e da CBS;
   * 2 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo CRT="1-Simples Nacional" sem regime regular do IBS e da CBS;
   * 3 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo CRT="2-Simples Nacional, excesso sublimite de receita bruta" sem regime regular do IBS e da CBS;
   * 4 - Contribuinte do Regime Normal (CRT=3) com opção pendente pelo Simples Nacional (CRT=1 ou 2), com regime regular do IBS e da CBS.
   */
  tpRegimeIBSCBS?: "1" | "2" | "3" | "4";
  /**
   * Inscrição do emitente na Suframa
   * pattern `[0-9]{8,9}`
   */
  ISUFEmit?: string;
  /** Grupo de Identificação Adicional */
  gIdentificacaoAdicional?: TIdentificacaoAdicional;
  /** Grupo de informações de Contranota de Produtor Rural */
  gContranotaPR?: TNFe_infNFe_emit_gContranotaPR;
} & (
  ({
  /**
   * Número do CNPJ do emitente
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * Número do CPF do emitente
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Emissão de avulsa, informar os dados do Fisco emitente
 * xsd: tipo anônimo de TNFe.infNFe.avulsa
 */
export type TNFe_infNFe_avulsa = {
  /**
   * CNPJ do Órgão emissor
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Órgão emitente
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xOrgao: string;
  /**
   * Matrícula do agente
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  matr: string;
  /**
   * Nome do agente
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xAgente: string;
  /**
   * Telefone
   * pattern `[0-9]{6,14}`
   */
  fone?: string;
  /**
   * Sigla da Unidade da Federação
   * xsd:TUfEmi
   */
  UF: TUfEmi;
  /**
   * Número do Documento de Arrecadação de Receita
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDAR?: string;
  /**
   * Data de emissão do DAR (AAAA-MM-DD)
   * xsd:TData
   */
  dEmi?: string;
  /**
   * Valor Total constante no DAR
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDAR?: string;
  /**
   * Repartição Fiscal emitente
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  repEmi: string;
  /**
   * Data de pagamento do DAR (AAAA-MM-DD)
   * xsd:TData
   */
  dPag?: string;
};

/**
 * Tipo Sigla da UF
 * xsd:TUf
 */
export type TUf = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO" | "EX";

/**
 * Tipo Dados do Endereço  // 24/10/08 - tamanho mínimo
 * xsd: TEndereco
 */
export type TEndereco = {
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
   * Código do município (utilizar a tabela do IBGE), informar 9999999 para operações com o exterior.
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMun: string;
  /**
   * Nome do município, informar EXTERIOR para operações com o exterior.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMun: string;
  /**
   * Sigla da UF, informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
  /**
   * CEP
   * pattern `[0-9]{8}`
   */
  CEP?: string;
  /**
   * Código de Pais
   * pattern `[0-9]{1,4}`
   */
  cPais?: string;
  /**
   * Nome do país
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPais?: string;
  /**
   * Telefone, preencher com Código DDD + número do telefone , nas operações com exterior é permtido informar o código do país + código da localidade + número do telefone
   * pattern `[0-9]{6,14}`
   */
  fone?: string;
};

/**
 * Identificação do Destinatário
 * xsd: tipo anônimo de TNFe.infNFe.dest
 */
export type TNFe_infNFe_dest = {
  /**
   * Razão Social ou nome do destinatário
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome?: string;
  /** Dados do endereço */
  enderDest?: TEndereco;
  /**
   * Indicador da IE do destinatário:
   * 1 – Contribuinte ICMSpagamento à vista;
   * 2 – Contribuinte isento de inscrição;
   * 9 – Não Contribuinte
   */
  indIEDest: "1" | "2" | "9";
  /**
   * Inscrição Estadual (obrigatório nas operações com contribuintes do ICMS)
   * xsd:TIeDestNaoIsento, tamanho 0..14, pattern `[0-9]{2,14}`
   */
  IE?: string;
  /**
   * Inscrição na SUFRAMA (Obrigatório nas operações com as áreas com benefícios de incentivos fiscais sob controle da SUFRAMA) PL_005d - 11/08/09 - alterado para aceitar 8 ou 9 dígitos
   * pattern `[0-9]{8,9}`
   */
  ISUF?: string;
  /**
   * Inscrição Municipal do tomador do serviço
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  IM?: string;
  /**
   * Informar o e-mail do destinatário. O campo pode ser utilizado para informar o e-mail
   * de recepção da NF-e indicada pelo destinatário
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  email?: string;
  /**
   * Código do CIB-Obras -Cadastro Imobiliário Brasileiro para Obras (Sinter), ou número do CNO - Cadastro Nacional de Obras
   * xsd:TString, tamanho 12, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cCIBObra?: string;
  /** Grupo de Identificação Adicional */
  gIdentificacaoAdicional?: TIdentificacaoAdicional;
} & (
  ({
  /**
   * Número do CNPJ
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never; idEstrangeiro?: never;
})
  | ({
  /**
   * Número do CPF
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never; idEstrangeiro?: never;
})
  | ({
  /**
   * Identificador do destinatário, em caso de comprador estrangeiro
   * pattern `([!-ÿ]{0}|[!-ÿ]{5,20})?`
   */
  idEstrangeiro: string;
  CNPJ?: never; CPF?: never;
})
);

/**
 * Tipo Dados do Local de Retirada ou Entrega // 24/10/08 - tamanho mínimo // v2.0
 * xsd: TLocal
 */
export type TLocal = {
  /**
   * Razão Social ou Nome do Expedidor/Recebedor
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome?: string;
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
   * Sigla da UF
   * xsd:TUf
   */
  UF: TUf;
  /**
   * CEP
   * pattern `[0-9]{8}`
   */
  CEP?: string;
  /**
   * Código de Pais
   * pattern `[0-9]{1,4}`
   */
  cPais?: string;
  /**
   * Nome do país
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPais?: string;
  /**
   * Telefone, preencher com Código DDD + número do telefone , nas operações com exterior é permtido informar o código do país + código da localidade + número do telefone
   * pattern `[0-9]{6,14}`
   */
  fone?: string;
  /**
   * Informar o e-mail do expedidor/Recebedor. O campo pode ser utilizado para informar o e-mail de recepção da NF-e indicada pelo expedidor
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  email?: string;
  /**
   * Inscrição Estadual (v2.0)
   * xsd:TIe, tamanho 0..14, pattern `[0-9]{2,14}|ISENTO`
   */
  IE?: string;
} & (
  ({
  /**
   * CNPJ
   * xsd:TCnpjOpc, tamanho 0..14, pattern `[0-9]{0}|[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF (v2.0)
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Pessoas autorizadas para o download do XML da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.autXML
 */
export type TNFe_infNFe_autXML = {

} & (
  ({
  /**
   * CNPJ Autorizado
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF Autorizado
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

/**
 * Grupo de informações sobre o CréditoPresumido
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.gCred
 */
export type TNFe_infNFe_det_prod_gCred = {
  /**
   * Código de Benefício Fiscal de Crédito Presumido na UF aplicado ao item
   * pattern `[!-ÿ]{8}|[!-ÿ]{10}`
   */
  cCredPresumido: string;
  /**
   * Percentual do Crédito Presumido
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredPresumido: string;
  /**
   * Valor do Crédito Presumido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresumido: string;
};

/**
 * Adições (NT 2011/004)
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.DI.adi
 */
export type TNFe_infNFe_det_prod_DI_adi = {
  /**
   * Número da Adição
   * pattern `[1-9]{1}[0-9]{0,2}`
   */
  nAdicao?: string;
  /**
   * Número seqüencial do item
   * pattern `[1-9]{1}[0-9]{0,4}`
   */
  nSeqAdic: string;
  /**
   * Código do fabricante estrangeiro (usado nos sistemas internos de informação do emitente da NF-e)
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cFabricante: string;
  /**
   * Valor do desconto do item
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDescDI?: string;
  /**
   * Número do ato concessório de Drawback
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDraw?: string;
};

/**
 * Declaração de Importação (NT 2011/004)
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.DI
 */
export type TNFe_infNFe_det_prod_DI = {
  /**
   * Número do Documento de Importação (DI, DSI, DIRE, DUImp) (NT2011/004)
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDI: string;
  /**
   * Data de registro da DI/DSI/DA (AAAA-MM-DD)
   * xsd:TData
   */
  dDI: string;
  /**
   * Local do desembaraço aduaneiro
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLocDesemb: string;
  /**
   * UF onde ocorreu o desembaraço aduaneiro
   * xsd:TUfEmi
   */
  UFDesemb: TUfEmi;
  /**
   * Data do desembaraço aduaneiro (AAAA-MM-DD)
   * xsd:TData
   */
  dDesemb: string;
  /**
   * Via de transporte internacional informada na DI ou na Declaração Única de Importação (DUImp):
   * 1-Maritima;2-Fluvial;3-Lacustre;4-Aerea;5-Postal;6-Ferroviaria;7-Rodoviaria;8-Conduto;9-Meios Proprios;10-Entrada/Saida Ficta;
   * 11-Courier;12-Em maos;13-Por reboque.
   */
  tpViaTransp: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12" | "13";
  /**
   * Valor Adicional ao frete para renovação de marinha mercante
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vAFRMM?: string;
  /**
   * Forma de Importação quanto a intermediação
   * 1-por conta propria;2-por conta e ordem;3-encomenda
   */
  tpIntermedio: "1" | "2" | "3";
  /**
   * Sigla da UF do adquirente ou do encomendante
   * xsd:TUfEmi
   */
  UFTerceiro?: TUfEmi;
  /**
   * Código do exportador (usado nos sistemas internos de informação do emitente da NF-e)
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cExportador: string;
  /**
   * Adições (NT 2011/004)
   * ocorre 1..999
   */
  adi: TNFe_infNFe_det_prod_DI_adi[];
} & (
  ({
  /**
   * CNPJ do adquirente ou do encomendante
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do adquirente ou do encomendante
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
  | ({ CNPJ?: never; CPF?: never })
);

/**
 * Exportação indireta
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.detExport.exportInd
 */
export type TNFe_infNFe_det_prod_detExport_exportInd = {
  /**
   * Registro de exportação
   * pattern `[0-9]{0,12}`
   */
  nRE: string;
  /**
   * Chave de acesso da NF-e recebida para exportação
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  chNFe: string;
  /**
   * Quantidade do item efetivamente exportado
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qExport: string;
};

/**
 * Detalhe da exportação
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.detExport
 */
export type TNFe_infNFe_det_prod_detExport = {
  /**
   * Número do ato concessório de Drawback
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDraw?: string;
  /** Exportação indireta */
  exportInd?: TNFe_infNFe_det_prod_detExport_exportInd;
};

/** xsd: tipo anônimo de TNFe.infNFe.det.prod.rastro */
export type TNFe_infNFe_det_prod_rastro = {
  /**
   * Número do lote do produto.
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nLote: string;
  /**
   * Quantidade de produto no lote.
   * xsd:TDec_0803v, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,7}(\.[0-9]{1,3})?`
   */
  qLote: string;
  /**
   * Data de fabricação/produção. Formato "AAAA-MM-DD".
   * xsd:TData
   */
  dFab: string;
  /**
   * Data de validade. Informar o último dia do mês caso a validade não especifique o dia. Formato "AAAA-MM-DD".
   * xsd:TData
   */
  dVal: string;
  /** xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  cAgreg?: string;
};

/**
 * Informações mais detalhadas do produto (usada na NFF)
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.infProdNFF
 */
export type TNFe_infNFe_det_prod_infProdNFF = {
  /**
   * Código Fiscal do Produto
   * xsd:TString, tamanho 14, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cProdFisco: string;
  /**
   * Código da operação selecionada na NFF e relacionada ao item
   * pattern `[0-9]{1,5}`
   */
  cOperNFF: string;
};

/**
 * Informações mais detalhadas do produto (usada na NFF)
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.infProdEmb
 */
export type TNFe_infNFe_det_prod_infProdEmb = {
  /**
   * Embalagem do produto
   * xsd:TString, tamanho 1..8, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xEmb: string;
  /**
   * Volume do produto na embalagem
   * xsd:TDec_0803v, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,7}(\.[0-9]{1,3})?`
   */
  qVolEmb: string;
  /**
   * Unidade de Medida da Embalagem
   * xsd:TString, tamanho 1..8, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  uEmb: string;
};

/**
 * Veículos novos
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.veicProd
 */
export type TNFe_infNFe_det_prod_veicProd = {
  /** Tipo da Operação (1 - Venda concessionária; 2 - Faturamento direto; 3 - Venda direta; 0 - Outros) */
  tpOp: "0" | "1" | "2" | "3";
  /**
   * Chassi do veículo - VIN (código-identificação-veículo)
   * tamanho 17, pattern `[A-Z0-9]+`
   */
  chassi: string;
  /**
   * Cor do veículo (código de cada montadora)
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cCor: string;
  /**
   * Descrição da cor
   * xsd:TString, tamanho 1..40, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCor: string;
  /**
   * Potência máxima do motor do veículo em cavalo vapor (CV). (potência-veículo)
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  pot: string;
  /**
   * Capacidade voluntária do motor expressa em centímetros cúbicos (CC). (cilindradas)
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cilin: string;
  /**
   * Peso líquido
   * xsd:TString, tamanho 1..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  pesoL: string;
  /**
   * Peso bruto
   * xsd:TString, tamanho 1..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  pesoB: string;
  /**
   * Serial (série)
   * xsd:TString, tamanho 1..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nSerie: string;
  /**
   * Tipo de combustível-Tabela RENAVAM: 01-Álcool; 02-Gasolina; 03-Diesel; 16-Álcool/Gas.; 17-Gas./Álcool/GNV; 18-Gasolina/Elétrico
   * xsd:TString, tamanho 1..2, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  tpComb: string;
  /**
   * Número do motor
   * xsd:TString, tamanho 1..21, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nMotor: string;
  /**
   * CMT-Capacidade Máxima de Tração - em Toneladas 4 casas decimais
   * xsd:TString, tamanho 1..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  CMT: string;
  /**
   * Distância entre eixos
   * xsd:TString, tamanho 1..4, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  dist: string;
  /**
   * Ano Modelo de Fabricação
   * pattern `[0-9]{4}`
   */
  anoMod: string;
  /**
   * Ano de Fabricação
   * pattern `[0-9]{4}`
   */
  anoFab: string;
  /**
   * Tipo de pintura
   * xsd:TString, tamanho 1, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  tpPint: string;
  /**
   * Tipo de veículo (utilizar tabela RENAVAM)
   * pattern `[0-9]{1,2}`
   */
  tpVeic: string;
  /**
   * Espécie de veículo (utilizar tabela RENAVAM)
   * pattern `[0-9]{1}`
   */
  espVeic: string;
  /**
   * Informa-se o veículo tem VIN (chassi) remarcado.
   * R-Remarcado
   * N-NormalVIN
   * xsd:TString, tamanho 1, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  VIN: "R" | "N";
  /** Condição do veículo (1 - acabado; 2 - inacabado; 3 - semi-acabado) */
  condVeic: "1" | "2" | "3";
  /**
   * Código Marca Modelo (utilizar tabela RENAVAM)
   * pattern `[0-9]{1,6}`
   */
  cMod: string;
  /**
   * Código da Cor Segundo as regras de pré-cadastro do DENATRAN: 01-AMARELO;02-AZUL;03-BEGE;04-BRANCA;05-CINZA;06-DOURADA;07-GRENA
   * 08-LARANJA;09-MARROM;10-PRATA;11-PRETA;12-ROSA;13-ROXA;14-VERDE;15-VERMELHA;16-FANTASIA
   * tamanho 1..2, pattern `[0-9]{1,2}`
   */
  cCorDENATRAN: string;
  /**
   * Quantidade máxima de permitida de passageiros sentados, inclusive motorista.
   * tamanho 1..3, pattern `[0-9]{1,3}`
   */
  lota: string;
  /**
   * Restrição
   * 0 - Não há;
   * 1 - Alienação Fiduciária;
   * 2 - Arrendamento Mercantil;
   * 3 - Reserva de Domínio;
   * 4 - Penhor de Veículos;
   * 9 - outras.
   */
  tpRest: "0" | "1" | "2" | "3" | "4" | "9";
};

/**
 * grupo do detalhamento de Medicamentos e de matérias-primas farmacêuticas
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.med
 */
export type TNFe_infNFe_det_prod_med = {
  /**
   * Utilizar o número do registro ANVISA  ou preencher com o literal “ISENTO”, no caso de medicamento isento de registro na ANVISA.
   * xsd:TString
   */
  cProdANVISA: string;
  /**
   * Obs.: Para medicamento isento de registro na ANVISA, informar o número da decisão que o isenta, como por exemplo o número da Resolução da Diretoria Colegiada da ANVISA (RDC).
   * xsd:TString, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivoIsencao?: string;
  /**
   * Preço Máximo ao Consumidor.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPMC: string;
};

/**
 * Armamentos
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.arma
 */
export type TNFe_infNFe_det_prod_arma = {
  /** Indicador do tipo de arma de fogo (0 - Uso permitido; 1 - Uso restrito) */
  tpArma: "0" | "1";
  /**
   * Número de série da arma
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nSerie: string;
  /**
   * Número de série do cano
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nCano: string;
  /**
   * Descrição completa da arma, compreendendo: calibre, marca, capacidade, tipo de funcionamento, comprimento e demais elementos que permitam a sua perfeita identificação.
   * xsd:TString, tamanho 1..256, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  descr: string;
};

/**
 * CIDE Combustíveis
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.comb.CIDE
 */
export type TNFe_infNFe_det_prod_comb_CIDE = {
  /**
   * BC do CIDE ( Quantidade comercializada)
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do CIDE  (em reais)
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  vAliqProd: string;
  /**
   * Valor do CIDE
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCIDE: string;
};

/**
 * Informações do grupo de "encerrante"
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.comb.encerrante
 */
export type TNFe_infNFe_det_prod_comb_encerrante = {
  /**
   * Numero de identificação do Bico utilizado no abastecimento
   * pattern `[0-9]{1,3}`
   */
  nBico: string;
  /**
   * Numero de identificação da bomba ao qual o bico está interligado
   * pattern `[0-9]{1,3}`
   */
  nBomba?: string;
  /**
   * Numero de identificação do tanque ao qual o bico está interligado
   * pattern `[0-9]{1,3}`
   */
  nTanque: string;
  /**
   * Valor do Encerrante no ínicio do abastecimento
   * xsd:TDec_1203, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,11}(\.[0-9]{3})?`
   */
  vEncIni: string;
  /**
   * Valor do Encerrante no final do abastecimento
   * xsd:TDec_1203, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,11}(\.[0-9]{3})?`
   */
  vEncFin: string;
};

/**
 * Grupo indicador da origem do combustível
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.comb.origComb
 */
export type TNFe_infNFe_det_prod_comb_origComb = {
  /** Indicador de importação 0=Nacional; 1=Importado; */
  indImport: "0" | "1";
  /**
   * UF de origem do produtor ou do importado
   * xsd:TCodUfIBGE
   */
  cUFOrig: TCodUfIBGE;
  /**
   * Percentual originário para a UF
   * xsd:TDec_03v00a04Max100Opc
   */
  pOrig: string;
};

/**
 * Informar apenas para operações com combustíveis líquidos
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.comb
 */
export type TNFe_infNFe_det_prod_comb = {
  /**
   * Código de produto da ANP. codificação de produtos do SIMP (http://www.anp.gov.br)
   * pattern `[0-9]{9}`
   */
  cProdANP: string;
  /**
   * Descrição do Produto conforme ANP. Utilizar a descrição de produtos do Sistema de Informações de Movimentação de Produtos - SIMP (http://www.anp.gov.br/simp/).
   * xsd:TString, tamanho 2..95, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  descANP: string;
  /**
   * Percentual do GLP derivado do petróleo no produto GLP (cProdANP=210203001). Informar em número decimal o percentual do GLP derivado de petróleo no produto GLP. Valores 0 a 100.
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pGLP?: string;
  /**
   * Percentual de gás natural nacional - GLGNn para o produto GLP (cProdANP=210203001). Informar em número decimal o percentual do Gás Natural Nacional - GLGNn para o produto GLP. Valores de 0 a 100.
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pGNn?: string;
  /**
   * Percentual de gás natural importado GLGNi para o produto GLP (cProdANP=210203001). Informar em número deciaml o percentual do Gás Natural Importado - GLGNi para o produto GLP. Valores de 0 a 100.
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pGNi?: string;
  /**
   * Valor de partida (cProdANP=210203001). Deve ser informado neste campo o valor por quilograma sem ICMS.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPart?: string;
  /**
   * Código de autorização / registro do CODIF. Informar apenas quando a UF utilizar o CODIF (Sistema de Controle do 			Diferimento do Imposto nas Operações com AEAC - Álcool Etílico Anidro Combustível).
   * pattern `[0-9]{1,21}`
   */
  CODIF?: string;
  /**
   * Quantidade de combustível
   * faturada à temperatura ambiente.
   * Informar quando a quantidade
   * faturada informada no campo
   * qCom (I10) tiver sido ajustada para
   * uma temperatura diferente da
   * ambiente.
   * xsd:TDec_1204temperatura
   */
  qTemp?: string;
  /**
   * Sigla da UF de Consumo
   * xsd:TUf
   */
  UFCons: TUf;
  /** CIDE Combustíveis */
  CIDE?: TNFe_infNFe_det_prod_comb_CIDE;
  /** Informações do grupo de "encerrante" */
  encerrante?: TNFe_infNFe_det_prod_comb_encerrante;
  /**
   * Percentual do índice de mistura do Biodiesel (B100) no Óleo Diesel B instituído pelo órgão regulamentador
   * xsd:TDec_03v00a04Max100Opc
   */
  pBio?: string;
  /**
   * Grupo indicador da origem do combustível
   * ocorre 0..30
   */
  origComb?: TNFe_infNFe_det_prod_comb_origComb[];
};

/**
 * Identificação do Produto
 * xsd: tipo anônimo de TNFe.infNFe.det.prod.identProd
 */
export type TNFe_infNFe_det_prod_identProd = {
  /**
   * Tipo da Identificação do Produto:
   * 01=RENAVAM;
   * 02=TIE / PRPM (Embarcações);
   * 03=RAB (Aeronaves);
   * 04=IMEI (Celulares / Dispositivos móveis);
   * 05=Número de Série / NS (Máquinas, equipamentos, eletrônicos);
   * 90=Numeração ou sistema de rastreamento fornecido por fabricante, órgão público ou entidade reconhecida;
   * 91=Outra forma de comprovação;
   * 99=Sem controle de identificação;
   */
  tpIdentProd?: "01" | "02" | "03" | "04" | "05" | "90" | "91" | "99";
  /**
   * Código de Identificação do Produto
   * xsd:TString, tamanho 2..50, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   * ocorre 0..500
   */
  cIdentProd?: string[];
  /**
   * Identificador de Veículo Automotor:
   * 0=Não é veículo automotor;
   * 1=Veículo automotor;
   */
  indAutomotor?: "0" | "1";
};

/**
 * Tipo de classificação do Crédito Presumido IBS ZFM
 * xsd:TTpCredPresIBSZFM
 */
export type TTpCredPresIBSZFM = "0" | "1" | "2" | "3" | "4";

/**
 * Dados dos produtos e serviços da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.det.prod
 */
export type TNFe_infNFe_det_prod = {
  /**
   * Código do produto ou serviço. Preencher com CFOP caso se trate de itens não relacionados com mercadorias/produto e que o contribuinte não possua codificação própria
   * Formato ”CFOP9999”.
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cProd: string;
  /**
   * GTIN (Global Trade Item Number) do produto, antigo código EAN ou código de barras
   * pattern `SEM GTIN|[0-9]{0}|[0-9]{8}|[0-9]{12,14}`
   */
  cEAN: string;
  /**
   * Codigo de barras diferente do padrão GTIN
   * xsd:TString, tamanho 3..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cBarra?: string;
  /**
   * Descrição do produto ou serviço
   * xsd:TString, tamanho 1..120, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xProd: string;
  /**
   * Código NCM (8 posições), será permitida a informação do gênero (posição do capítulo do NCM) quando a operação não for de comércio exterior (importação/exportação) ou o produto não seja tributado pelo IPI. Em caso de item de serviço ou item que não tenham produto (Ex. transferência de crédito, crédito do ativo imobilizado, etc.), informar o código 00 (zeros) (v2.0)
   * pattern `[0-9]{2}|[0-9]{8}`
   */
  NCM: string;
  /**
   * Nomenclatura de Valor aduaneio e Estatístico
   * pattern `[A-Z]{2}[0-9]{4}`
   * ocorre 0..8
   */
  NVE?: string[];
  /**
   * Codigo especificador da Substuicao Tributaria - CEST, que identifica a mercadoria sujeita aos regimes de  substituicao tributária e de antecipação do recolhimento  do imposto
   * pattern `[0-9]{7}`
   */
  CEST?: string;
  indEscala?: "S" | "N";
  /**
   * CNPJ do Fabricante da Mercadoria, obrigatório para produto em escala NÃO relevante.
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJFab?: string;
  /** pattern `([!-ÿ]{8}|[!-ÿ]{10}|SEM CBENEF)?` */
  cBenef?: string;
  /**
   * Grupo de informações sobre o CréditoPresumido
   * ocorre 0..4
   */
  gCred?: TNFe_infNFe_det_prod_gCred[];
  /**
   * Classificação para subapuração do IBS na ZFM
   * xsd:TTpCredPresIBSZFM
   */
  tpCredPresIBSZFM?: TTpCredPresIBSZFM;
  /**
   * Código EX TIPI (3 posições)
   * pattern `[0-9]{2,3}`
   */
  EXTIPI?: string;
  /**
   * Número do DPI - Demonstrativo de Produto Internado
   * pattern `20[0-9]{13}`
   */
  nDPI?: string;
  /**
   * Cfop
   * pattern `[1,2,3,5,6,7]{1}[0-9]{3}`
   */
  CFOP: string;
  /**
   * Unidade comercial
   * xsd:TString, tamanho 1..6, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  uCom: string;
  /**
   * Quantidade Comercial  do produto, alterado para aceitar de 0 a 4 casas decimais e 11 inteiros.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qCom: string;
  /**
   * Valor unitário de comercialização  - alterado para aceitar 0 a 10 casas decimais e 11 inteiros
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  vUnCom: string;
  /**
   * Valor bruto do produto ou serviço.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vProd: string;
  /**
   * Valor Líquido Unitário do Produto ou Serviço (sem tributos)
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  vUnComLiq?: string;
  /**
   * Valor Líquido do Produto ou Serviço (sem tributos)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vProdLiq?: string;
  /**
   * GTIN (Global Trade Item Number) da unidade tributável, antigo código EAN ou código de barras
   * pattern `SEM GTIN|[0-9]{0}|[0-9]{8}|[0-9]{12,14}`
   */
  cEANTrib: string;
  /**
   * Código de barras da unidade tributável diferente do padrão GTIN
   * xsd:TString, tamanho 3..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cBarraTrib?: string;
  /**
   * Unidade Tributável
   * xsd:TString, tamanho 1..6, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  uTrib: string;
  /**
   * Quantidade Tributável - alterado para aceitar de 0 a 4 casas decimais e 11 inteiros
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qTrib: string;
  /**
   * Valor unitário de tributação - alterado para aceitar 0 a 10 casas decimais e 11 inteiros
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  vUnTrib: string;
  /**
   * Valor Total do Frete
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFrete?: string;
  /**
   * Valor Total do Seguro
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vSeg?: string;
  /**
   * Valor do Desconto
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDesc?: string;
  /**
   * Outras despesas acessórias
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOutro?: string;
  /**
   * Este campo deverá ser preenchido com:
   * 0 – o valor do item (vProd) não compõe o valor total da NF-e (vProd)
   * 1  – o valor do item (vProd) compõe o valor total da NF-e (vProd)
   */
  indTot: "0" | "1";
  /**
   * Indicador de fornecimento de bem móvel usado:
   * 1 - Aquisição ou revenda de Bem Móvel Usado: somente para aquisição ou fornecimento de bem móvel usado adquirido de pessoa física que não seja contribuinte ou que seja inscrita como MEI, nos termos do art. 171 da LC 214/25;
   * 2 - Venda de Bens de Capital Usados: máquinas, veículos e equipamentos usados adquiridos, nos termos do art. 406 da LC 214/25;
   * 3 - Revenda de Bens de Capital: máquinas, veículos e equipamentos usados adquiridos, nos termos do art. 407 da LC 214/25;
   */
  indBemMovelUsado?: "1" | "2" | "3";
  /**
   * Código de atividade do Simples Nacional:
   * 01 - Revenda de mercadorias, venda de mercadorias industrializadas pelo contribuinte - Anexo I.
   * 02 - Operações com os demais bens materiais, sem incidência de ICMS – Anexo I.
   * 03 - Venda de mercadorias industrializadas pelo contribuinte, com industrialização incentivada na Zona Franca de Manaus - Anexo II.
   * 04 - Operações com os demais bens materiais, com industrialização incentivada na Zona Franca de Manaus, sem incidência de ICMS - Anexo II.
   * 90 - Operações não Tributáveis.
   * Observação: informar somente quando o emitente for optante do Simples Nacional ou estiver com opção pendente.
   */
  cAtivSN?: "01" | "02" | "03" | "04" | "90";
  /**
   * Declaração de Importação (NT 2011/004)
   * ocorre 0..100
   */
  DI?: TNFe_infNFe_det_prod_DI[];
  /**
   * Detalhe da exportação
   * ocorre 0..500
   */
  detExport?: TNFe_infNFe_det_prod_detExport[];
  /**
   * pedido de compra - Informação de interesse do emissor para controle do B2B.
   * xsd:TString, tamanho 1..15, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPed?: string;
  /**
   * Número do Item do Pedido de Compra - Identificação do número do item do pedido de Compra
   * pattern `[0-9]{1,6}`
   */
  nItemPed?: string;
  /**
   * Número de controle da FCI - Ficha de Conteúdo de Importação.
   * xsd:TGuid, pattern `[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}`
   */
  nFCI?: string;
  /** ocorre 0..500 */
  rastro?: TNFe_infNFe_det_prod_rastro[];
  /** Informações mais detalhadas do produto (usada na NFF) */
  infProdNFF?: TNFe_infNFe_det_prod_infProdNFF;
  /** Informações mais detalhadas do produto (usada na NFF) */
  infProdEmb?: TNFe_infNFe_det_prod_infProdEmb;
} & (
  ({
  /** Veículos novos */
  veicProd: TNFe_infNFe_det_prod_veicProd;
  med?: never; arma?: never; comb?: never; nRECOPI?: never; identProd?: never;
})
  | ({
  /** grupo do detalhamento de Medicamentos e de matérias-primas farmacêuticas */
  med: TNFe_infNFe_det_prod_med;
  veicProd?: never; arma?: never; comb?: never; nRECOPI?: never; identProd?: never;
})
  | ({
  /**
   * Armamentos
   * ocorre 1..500
   */
  arma: TNFe_infNFe_det_prod_arma[];
  veicProd?: never; med?: never; comb?: never; nRECOPI?: never; identProd?: never;
})
  | ({
  /** Informar apenas para operações com combustíveis líquidos */
  comb: TNFe_infNFe_det_prod_comb;
  veicProd?: never; med?: never; arma?: never; nRECOPI?: never; identProd?: never;
})
  | ({
  /**
   * Número do RECOPI
   * tamanho 0..20, pattern `[0-9]{20}`
   */
  nRECOPI: string;
  veicProd?: never; med?: never; arma?: never; comb?: never; identProd?: never;
})
  | ({
  /** Identificação do Produto */
  identProd: TNFe_infNFe_det_prod_identProd;
  veicProd?: never; med?: never; arma?: never; comb?: never; nRECOPI?: never;
})
  | ({ veicProd?: never; med?: never; arma?: never; comb?: never; nRECOPI?: never; identProd?: never })
);

/**
 * Tipo Origem da mercadoria CST ICMS  origem da mercadoria: 0-Nacional exceto as indicadas nos códigos 3, 4, 5 e 8;1-Estrangeira - Importação direta; 2-Estrangeira - Adquirida no mercado interno; 3-Nacional, conteudo superior 40% e inferior ou igual a 70%; 4-Nacional, processos produtivos básicos; 5-Nacional, conteudo inferior 40%; 6-Estrangeira - Importação direta, com similar nacional, lista CAMEX; 7-Estrangeira - mercado interno, sem simular,lista CAMEX;8-Nacional, Conteúdo de Importação superior a 70%.
 * xsd:Torig
 */
export type Torig = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8";

/**
 * Tributação pelo ICMS
 * 00 - Tributada integralmente
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS00
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS00 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 00 - Tributada integralmente
   */
  CST: "00";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC: "0" | "1" | "2" | "3";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
};

/**
 * Tributação monofásica própria sobre combustíveis
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS02
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS02 = {
  /**
   * origem da mercadoria
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 02= Tributação monofásica própria sobre combustíveis;
   */
  CST: "02";
  /**
   * Quantidade tributada.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMono?: string;
  /**
   * Alíquota ad rem do imposto.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMS: string;
  /**
   * Valor do ICMS própri
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMono: string;
};

/**
 * Tributação pelo ICMS
 * 10 - Tributada e com cobrança do ICMS por substituição tributária
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS10
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS10 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /** 10 - Tributada e com cobrança do ICMS por substituição tributária */
  CST: "10";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC: "0" | "1" | "2" | "3";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCP?: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor)
   * 6-Valor da Operação;
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP retido por substituicao tributaria.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Valor do ICMS-ST desonerado.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTDeson?: string;
  /** Motivo da desoneração do ICMS-ST: 3-Uso na agropecuária; 9-Outros; 12-Fomento agropecuário. */
  motDesICMSST?: "3" | "9" | "12";
};

/**
 * Tributação monofásica própria e com responsabilidade pela retenção sobre combustíveis
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS15
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS15 = {
  /**
   * origem da mercadoria
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 15= Tributação monofásica própria e com responsabilidade pela retenção sobre combustíveis;
   */
  CST: "15";
  /**
   * Quantidade tributada.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMono?: string;
  /**
   * Alíquota ad rem do imposto.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMS: string;
  /**
   * Valor do ICMS próprio
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMono: string;
  /**
   * Quantidade tributada sujeita a retenção.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMonoReten?: string;
  /**
   * Alíquota ad rem do imposto com retenção.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMSReten: string;
  /**
   * Valor do ICMS com retenção
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoReten: string;
  /**
   * Percentual de redução do valor da alíquota ad rem do ICMS.
   * xsd:TDec_0302Max100, pattern `0(\.[0-9]{2})?|100(\.00)?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2})?`
   */
  pRedAdRem?: string;
  /**
   * Motivo da redução do adrem
   * 1= Transporte coletivo de passageiros; 9=Outros;
   */
  motRedAdRem?: "1" | "9";
};

/**
 * Tributação pelo ICMS
 * 20 - Com redução de base de cálculo
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS20
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS20 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 20 - Com redução de base de cálculo
   */
  CST: "20";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC: "0" | "1" | "2" | "3";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCP?: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /** Motivo da desoneração do ICMS:3-Uso na agropecuária;9-Outros; 10=Deficiente Condutor (Convênio ICMS 38/12); 11=Deficiente Não Condutor (Convênio ICMS 38/12);  12-Fomento agropecuário */
  motDesICMS?: "3" | "9" | "10" | "11" | "12";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
};

/**
 * Tributação pelo ICMS
 * 30 - Isenta ou não tributada e com cobrança do ICMS por substituição tributária
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS30
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS30 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 30 - Isenta ou não tributada e com cobrança do ICMS por substituição tributária
   */
  CST: "30";
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor).
   * 6 - Valor da Operação
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /** Motivo da desoneração do ICMS:6-Utilitários Motocicleta AÁrea Livre;7-SUFRAMA;9-Outros */
  motDesICMS?: "6" | "7" | "9";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
};

/**
 * Tributação pelo ICMS
 * 40 - Isenta
 * 41 - Não tributada
 * 50 - Suspensão
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS40
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS40 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 40 - Isenta
   * 41 - Não tributada
   * 50 - Suspensão
   * 51 - Diferimento
   */
  CST: "40" | "41" | "50";
  /**
   * O valor do ICMS será informado apenas nas operações com veículos beneficiados com a desoneração condicional do ICMS.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /**
   * Este campo será preenchido quando o campo anterior estiver preenchido.
   * Informar o motivo da desoneração:
   * 1 – Táxi;
   * 3 – Produtor Agropecuário;
   * 4 – Frotista/Locadora;
   * 5 – Diplomático/Consular;
   * 6 – Utilitários e Motocicletas da Amazônia Ocidental e Áreas de Livre Comércio (Resolução 714/88 e 790/94 – CONTRAN e suas alterações);
   * 7 – SUFRAMA;
   * 8 - Venda a órgão Público;
   * 9 – Outros
   * 10- Deficiente Condutor
   * 11- Deficiente não condutor
   * 16 - Olimpíadas Rio 2016
   * 90 - Solicitado pelo Fisco
   */
  motDesICMS?: "1" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "16" | "90";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
};

/**
 * Tributação pelo ICMS 51 - Diferimento. A exigência do preenchimento das informações do ICMS diferido fica à critério de cada UF.
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS51
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS51 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /** Tributação pelo ICMS 51 - Tributação com Diferimento */
  CST: "51";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC?: "0" | "1" | "2" | "3";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC?: string;
  /**
   * Código de Benefício Fiscal na UF aplicado ao item quando houver RBC.
   * pattern `[!-ÿ]{8}|[!-ÿ]{10}`
   */
  cBenefRBC?: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC?: string;
  /**
   * Alíquota do imposto
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS?: string;
  /**
   * Valor do ICMS da Operação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSOp?: string;
  /**
   * Percentual do diferemento
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pDif?: string;
  /**
   * Valor do ICMS da diferido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDif?: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS?: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCP?: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
  /**
   * Percentual do diferimento do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPDif?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP) diferido.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPDif?: string;
  /**
   * Valor efetivo do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPEfet?: string;
};

/**
 * Tributação monofásica sobre combustíveis com recolhimento diferido
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS53
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS53 = {
  /**
   * origem da mercadoria
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 53= Tributação monofásica sobre combustíveis com recolhimento diferido;
   */
  CST: "53";
  /**
   * Quantidade tributada.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMono?: string;
  /**
   * Alíquota ad rem do imposto.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMS?: string;
  /**
   * Valor do ICMS da operação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoOp?: string;
  /**
   * Percentual do diferemento
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pDif?: string;
  /**
   * Valor do ICMS diferido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoDif?: string;
  /**
   * Valor do ICMS próprio devido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMono?: string;
  /**
   * Quantidade tributada diferida.
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMonoDif?: string;
  /**
   * Alíquota ad rem do imposto diferido
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMSDif?: string;
};

/**
 * Tributação pelo ICMS
 * 60 - ICMS cobrado anteriormente por substituição tributária
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS60
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS60 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 60 - ICMS cobrado anteriormente por substituição tributária
   */
  CST: "60";
  /**
   * Valor da BC do ICMS ST retido anteriormente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCSTRet?: string;
  /**
   * Aliquota suportada pelo consumidor final.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pST?: string;
  /**
   * Valor do ICMS Próprio do Substituto cobrado em operação anterior
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSubstituto?: string;
  /**
   * Valor do ICMS ST retido anteriormente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTRet?: string;
  /**
   * Valor da Base de cálculo do FCP retido anteriormente por ST.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPSTRet?: string;
  /**
   * Percentual de FCP retido anteriormente por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPSTRet?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPSTRet?: string;
  /**
   * Percentual de redução da base de cálculo efetiva.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCEfet?: string;
  /**
   * Valor da base de cálculo efetiva.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCEfet?: string;
  /**
   * Alíquota do ICMS efetiva.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSEfet?: string;
  /**
   * Valor do ICMS efetivo.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSEfet?: string;
};

/**
 * Tributação monofásica sobre combustíveis cobrada anteriormente;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS61
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS61 = {
  /**
   * origem da mercadoria
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 61= Tributação monofásica sobre combustíveis cobrada anteriormente
   */
  CST: "61";
  /**
   * Quantidade tributada retida anteriormente
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  qBCMonoRet?: string;
  /**
   * Alíquota ad rem do imposto retido anteriormente
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemICMSRet: string;
  /**
   * Valor do ICMS retido anteriormente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoRet: string;
};

/**
 * Tributação pelo ICMS
 * 70 - Com redução de base de cálculo e cobrança do ICMS por substituição tributária
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS70
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS70 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 70 - Com redução de base de cálculo e cobrança do ICMS por substituição tributária
   */
  CST: "70";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC: "0" | "1" | "2" | "3";
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC: string;
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCP?: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor);
   * 6 - Valor da Operação.
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /** Motivo da desoneração do ICMS:3-Uso na agropecuária;9-Outros;12-Fomento agropecuário */
  motDesICMS?: "3" | "9" | "12";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
  /**
   * Valor do ICMS-ST desonerado.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTDeson?: string;
  /** Motivo da desoneração do ICMS-ST: 3-Uso na agropecuária; 9-Outros; 12-Fomento agropecuário. */
  motDesICMSST?: "3" | "9" | "12";
};

/**
 * Tributação pelo ICMS
 * 90 - Outras
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMS90
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMS90 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 90 - Outras
   */
  CST: "90";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC?: "0" | "1" | "2" | "3";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC?: string;
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC?: string;
  /**
   * Código de Benefício Fiscal na UF aplicado ao item quando houver RBC.
   * pattern `[!-ÿ]{8}|[!-ÿ]{10}`
   */
  cBenefRBC?: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS?: string;
  /**
   * Valor do ICMS da Operação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSOp?: string;
  /**
   * Percentual do diferemento
   * xsd:TDec_0302a04Max100, pattern `0(\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2,4})?|100(\.0{2,4})?`
   */
  pDif?: string;
  /**
   * Valor do ICMS da diferido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDif?: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS?: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCP?: string;
  /**
   * Percentual de ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCP?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP?: string;
  /**
   * Percentual do diferimento do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPDif?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP) diferido.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPDif?: string;
  /**
   * Valor efetivo do ICMS relativo ao Fundo de Combate à Pobreza (FCP).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPEfet?: string;
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor);
   * 6 - Valor da Operação.
   */
  modBCST?: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST?: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST?: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST?: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /** Motivo da desoneração do ICMS:3-Uso na agropecuária;9-Outros;12-Fomento agropecuário */
  motDesICMS?: "3" | "9" | "12";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
  /**
   * Valor do ICMS-ST desonerado.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTDeson?: string;
  /** Motivo da desoneração do ICMS-ST: 3-Uso na agropecuária; 9-Outros; 12-Fomento agropecuário. */
  motDesICMSST?: "3" | "9" | "12";
};

/**
 * Partilha do ICMS entre a UF de origem e UF de destino ou a UF definida na legislação
 * Operação interestadual para consumidor final com partilha do ICMS  devido na operação entre a UF de origem e a UF do destinatário ou ou a UF definida na legislação. (Ex. UF da concessionária de entrega do  veículos)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSPart
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSPart = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 10 - Tributada e com cobrança do ICMS por substituição tributária;
   * 20 – Redução de base de cálculo
   * 90 – Outros.
   */
  CST: "10" | "20" | "90";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC: "0" | "1" | "2" | "3";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC?: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor).
   * 6 - Valor da Operação
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP retido por substituicao tributaria.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Percentual para determinação do valor  da Base de Cálculo da operação própria.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pBCOp: string;
  /**
   * Sigla da UF para qual é devido o ICMS ST da operação.
   * xsd:TUf
   */
  UFST: TUf;
  /**
   * Valor do ICMS de desoneração
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson?: string;
  /** Motivo da desoneração do ICMS:9-Outros;10=Deficiente Condutor (Convênio ICMS 38/12) 11=Deficiente Não Condutor (Convênio ICMS 38/12) */
  motDesICMS?: "9" | "10" | "11";
  /**
   * Indica se o valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd):
   * 0=Valor do ICMS desonerado (vICMSDeson) não deduz do valor do item (vProd) / total da NF-e;
   * 1=Valor do ICMS desonerado (vICMSDeson) deduz do valor do item (vProd) / total da NF-e.
   */
  indDeduzDeson?: "0" | "1";
};

/**
 * Grupo de informação do ICMSST devido para a UF de destino, nas operações interestaduais de produtos que tiveram retenção antecipada de ICMS por ST na UF do remetente. Repasse via Substituto Tributário.
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSST
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSST = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * Tributação pelo ICMS
   * 41-Não Tributado.
   * 60-Cobrado anteriormente por substituição tributária.
   */
  CST: "41" | "60";
  /**
   * Informar o valor da BC do ICMS ST retido na UF remetente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCSTRet: string;
  /**
   * Aliquota suportada pelo consumidor final.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pST?: string;
  /**
   * Valor do ICMS Próprio do Substituto cobrado em operação anterior
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSubstituto?: string;
  /**
   * Informar o valor do ICMS ST retido na UF remetente (iv2.0))
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTRet: string;
  /**
   * Informar o valor da Base de Cálculo do FCP retido anteriormente por ST.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPSTRet?: string;
  /**
   * Percentual relativo ao Fundo de Combate à Pobreza (FCP) retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPSTRet?: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP) retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPSTRet?: string;
  /**
   * Informar o valor da BC do ICMS ST da UF destino
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCSTDest: string;
  /**
   * Informar o valor da BC do ICMS ST da UF destino (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTDest: string;
  /**
   * Percentual de redução da base de cálculo efetiva.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCEfet?: string;
  /**
   * Valor da base de cálculo efetiva.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCEfet?: string;
  /**
   * Alíquota do ICMS efetivo.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSEfet?: string;
  /**
   * Valor do ICMS efetivo.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSEfet?: string;
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=101 (v.2.0)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN101
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN101 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * (v2.0)
   * xsd:Torig
   */
  orig: Torig;
  /** 101- Tributada pelo Simples Nacional com permissão de crédito. (v.2.0) */
  CSOSN: "101";
  /**
   * Alíquota aplicável de cálculo do crédito (Simples Nacional). (v2.0)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredSN: string;
  /**
   * Valor crédito do ICMS que pode ser aproveitado nos termos do art. 23 da LC 123 (Simples Nacional) (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredICMSSN: string;
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=102, 103, 300 ou 400 (v.2.0))
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN102
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN102 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * (v2.0)
   * xsd:Torig
   */
  orig?: Torig;
  /**
   * 102- Tributada pelo Simples Nacional sem permissão de crédito.
   * 103 – Isenção do ICMS  no Simples Nacional para faixa de receita bruta.
   * 300 – Imune.
   * 400 – Não tributda pelo Simples Nacional (v.2.0) (v.2.0)
   */
  CSOSN: "102" | "103" | "300" | "400";
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=201 (v.2.0)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN201
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN201 = {
  /**
   * Origem da mercadoria:
   * 0 – Nacional;
   * 1 – Estrangeira – Importação direta;
   * 2 – Estrangeira – Adquirida no mercado interno. (v2.0)
   * xsd:Torig
   */
  orig: Torig;
  /** 201- Tributada pelo Simples Nacional com permissão de crédito e com cobrança do ICMS por Substituição Tributária (v.2.0) */
  CSOSN: "201";
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor). (v2.0)
   * 6 - Valor da Operação
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST (v2.0)
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST  (v2.0)
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST (v2.0)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Alíquota aplicável de cálculo do crédito (Simples Nacional). (v2.0)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredSN: string;
  /**
   * Valor crédito do ICMS que pode ser aproveitado nos termos do art. 23 da LC 123 (Simples Nacional) (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredICMSSN: string;
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=202 ou 203 (v.2.0)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN202
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN202 = {
  /**
   * Origem da mercadoria:
   * 0 – Nacional;
   * 1 – Estrangeira – Importação direta;
   * 2 – Estrangeira – Adquirida no mercado interno. (v2.0)
   * xsd:Torig
   */
  orig: Torig;
  /**
   * 202- Tributada pelo Simples Nacional sem permissão de crédito e com cobrança do ICMS por Substituição Tributária;
   * 203-  Isenção do ICMS nos Simples Nacional para faixa de receita bruta e com cobrança do ICMS por Substituição Tributária (v.2.0)
   */
  CSOSN: "202" | "203";
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor). (v2.0)
   * 6 - Valor da Operação
   */
  modBCST: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST (v2.0)
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST  (v2.0)
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Alíquota do ICMS ST (v2.0)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST: string;
  /**
   * Valor do ICMS ST (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL,CRT=1 – Simples Nacional e CSOSN=500 (v.2.0)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN500
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN500 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig: Torig;
  /**
   * 500 – ICMS cobrado anterirmente por substituição tributária (substituído) ou por antecipação
   * (v.2.0)
   */
  CSOSN: "500";
  /**
   * Valor da BC do ICMS ST retido anteriormente (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCSTRet?: string;
  /**
   * Aliquota suportada pelo consumidor final.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pST?: string;
  /**
   * Valor do ICMS próprio do substituto
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSubstituto?: string;
  /**
   * Valor do ICMS ST retido anteriormente  (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSSTRet?: string;
  /**
   * Valor da Base de cálculo do FCP retido anteriormente.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPSTRet?: string;
  /**
   * Percentual de FCP retido anteriormente por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPSTRet?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPSTRet?: string;
  /**
   * Percentual de redução da base de cálculo efetiva.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCEfet?: string;
  /**
   * Valor da base de cálculo efetiva.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCEfet?: string;
  /**
   * Alíquota do ICMS efetiva.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSEfet?: string;
  /**
   * Valor do ICMS efetivo.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSEfet?: string;
};

/**
 * Tributação do ICMS pelo SIMPLES NACIONAL, CRT=1 – Simples Nacional, CRT=4 - MEI e CSOSN=900 (v2.0)
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSSN900
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSSN900 = {
  /**
   * origem da mercadoria: 0 - Nacional
   * 1 - Estrangeira - Importação direta
   * 2 - Estrangeira - Adquirida no mercado interno
   * xsd:Torig
   */
  orig?: Torig;
  /** Tributação pelo ICMS 900 - Outros(v2.0) */
  CSOSN: "900";
  /**
   * Modalidade de determinação da BC do ICMS:
   * 0 - Margem Valor Agregado (%);
   * 1 - Pauta (valor);
   * 2 - Preço Tabelado Máximo (valor);
   * 3 - Valor da Operação.
   */
  modBC?: "0" | "1" | "2" | "3";
  /**
   * Valor da BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC?: string;
  /**
   * Percentual de redução da BC
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBC?: string;
  /**
   * Alíquota do ICMS
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMS?: string;
  /**
   * Valor do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS?: string;
  /**
   * Modalidade de determinação da BC do ICMS ST:
   * 0 – Preço tabelado ou máximo  sugerido;
   * 1 - Lista Negativa (valor);
   * 2 - Lista Positiva (valor);
   * 3 - Lista Neutra (valor);
   * 4 - Margem Valor Agregado (%);
   * 5 - Pauta (valor).
   * 6 - Valor da Operação
   */
  modBCST?: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /**
   * Percentual da Margem de Valor Adicionado ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pMVAST?: string;
  /**
   * Percentual de redução da BC ICMS ST
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pRedBCST?: string;
  /**
   * Valor da BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST?: string;
  /**
   * Alíquota do ICMS ST
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSST?: string;
  /**
   * Valor do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSST?: string;
  /**
   * Valor da Base de cálculo do FCP.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPST?: string;
  /**
   * Percentual de FCP retido por substituição tributária.
   * xsd:TDec_0302a04Opc, pattern `0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPST?: string;
  /**
   * Valor do FCP retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST?: string;
  /**
   * Alíquota aplicável de cálculo do crédito (Simples Nacional). (v2.0)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredSN?: string;
  /**
   * Valor crédito do ICMS que pode ser aproveitado nos termos do art. 23 da LC 123 (Simples Nacional) (v2.0)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredICMSSN?: string;
};

/**
 * Grupo do ICMS Previsto no Pagamento Antecipado
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS.ICMSPrevistoPagtoAntecip
 */
export type TNFe_infNFe_det_imposto_ICMS_ICMSPrevistoPagtoAntecip = {
  /**
   * Valor do ICMS que incidirá no momento do fornecimento futuro
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSPrevisto: string;
};

/**
 * Dados do ICMS Normal e ST
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMS
 */
export type TNFe_infNFe_det_imposto_ICMS = {

} & (
  ({
  /**
   * Tributação pelo ICMS
   * 00 - Tributada integralmente
   */
  ICMS00: TNFe_infNFe_det_imposto_ICMS_ICMS00;
  ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação monofásica própria sobre combustíveis */
  ICMS02: TNFe_infNFe_det_imposto_ICMS_ICMS02;
  ICMS00?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 10 - Tributada e com cobrança do ICMS por substituição tributária
   */
  ICMS10: TNFe_infNFe_det_imposto_ICMS_ICMS10;
  ICMS00?: never; ICMS02?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação monofásica própria e com responsabilidade pela retenção sobre combustíveis */
  ICMS15: TNFe_infNFe_det_imposto_ICMS_ICMS15;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 20 - Com redução de base de cálculo
   */
  ICMS20: TNFe_infNFe_det_imposto_ICMS_ICMS20;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 30 - Isenta ou não tributada e com cobrança do ICMS por substituição tributária
   */
  ICMS30: TNFe_infNFe_det_imposto_ICMS_ICMS30;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 40 - Isenta
   * 41 - Não tributada
   * 50 - Suspensão
   */
  ICMS40: TNFe_infNFe_det_imposto_ICMS_ICMS40;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação pelo ICMS 51 - Diferimento. A exigência do preenchimento das informações do ICMS diferido fica à critério de cada UF. */
  ICMS51: TNFe_infNFe_det_imposto_ICMS_ICMS51;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação monofásica sobre combustíveis com recolhimento diferido */
  ICMS53: TNFe_infNFe_det_imposto_ICMS_ICMS53;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 60 - ICMS cobrado anteriormente por substituição tributária
   */
  ICMS60: TNFe_infNFe_det_imposto_ICMS_ICMS60;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação monofásica sobre combustíveis cobrada anteriormente; */
  ICMS61: TNFe_infNFe_det_imposto_ICMS_ICMS61;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 70 - Com redução de base de cálculo e cobrança do ICMS por substituição tributária
   */
  ICMS70: TNFe_infNFe_det_imposto_ICMS_ICMS70;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Tributação pelo ICMS
   * 90 - Outras
   */
  ICMS90: TNFe_infNFe_det_imposto_ICMS_ICMS90;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /**
   * Partilha do ICMS entre a UF de origem e UF de destino ou a UF definida na legislação
   * Operação interestadual para consumidor final com partilha do ICMS  devido na operação entre a UF de origem e a UF do destinatário ou ou a UF definida na legislação. (Ex. UF da concessionária de entrega do  veículos)
   */
  ICMSPart: TNFe_infNFe_det_imposto_ICMS_ICMSPart;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Grupo de informação do ICMSST devido para a UF de destino, nas operações interestaduais de produtos que tiveram retenção antecipada de ICMS por ST na UF do remetente. Repasse via Substituto Tributário. */
  ICMSST: TNFe_infNFe_det_imposto_ICMS_ICMSST;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=101 (v.2.0) */
  ICMSSN101: TNFe_infNFe_det_imposto_ICMS_ICMSSN101;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=102, 103, 300 ou 400 (v.2.0)) */
  ICMSSN102: TNFe_infNFe_det_imposto_ICMS_ICMSSN102;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=201 (v.2.0) */
  ICMSSN201: TNFe_infNFe_det_imposto_ICMS_ICMSSN201;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL e CSOSN=202 ou 203 (v.2.0) */
  ICMSSN202: TNFe_infNFe_det_imposto_ICMS_ICMSSN202;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN500?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL,CRT=1 – Simples Nacional e CSOSN=500 (v.2.0) */
  ICMSSN500: TNFe_infNFe_det_imposto_ICMS_ICMSSN500;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN900?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Tributação do ICMS pelo SIMPLES NACIONAL, CRT=1 – Simples Nacional, CRT=4 - MEI e CSOSN=900 (v2.0) */
  ICMSSN900: TNFe_infNFe_det_imposto_ICMS_ICMSSN900;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSPrevistoPagtoAntecip?: never;
})
  | ({
  /** Grupo do ICMS Previsto no Pagamento Antecipado */
  ICMSPrevistoPagtoAntecip: TNFe_infNFe_det_imposto_ICMS_ICMSPrevistoPagtoAntecip;
  ICMS00?: never; ICMS02?: never; ICMS10?: never; ICMS15?: never; ICMS20?: never; ICMS30?: never; ICMS40?: never; ICMS51?: never; ICMS53?: never; ICMS60?: never; ICMS61?: never; ICMS70?: never; ICMS90?: never; ICMSPart?: never; ICMSST?: never; ICMSSN101?: never; ICMSSN102?: never; ICMSSN201?: never; ICMSSN202?: never; ICMSSN500?: never; ICMSSN900?: never;
})
);

/** xsd: tipo anônimo de TIpi.IPITrib */
export type TIpi_IPITrib = {
  /**
   * Código da Situação Tributária do IPI:
   * 00-Entrada com recuperação de crédito
   * 49 - Outras entradas
   * 50-Saída tributada
   * 99-Outras saídas
   */
  CST: "00" | "49" | "50" | "99";
  /**
   * Valor do IPI
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIPI: string;
} & (
  ({
  /**
   * Valor da BC do IPI
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do IPI
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIPI: string;
  qUnid?: never; vUnid?: never;
})
  | ({
  /**
   * Quantidade total na unidade padrão para tributação
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qUnid: string;
  /**
   * Valor por Unidade Tributável. Informar o valor do imposto Pauta por unidade de medida.
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  vUnid: string;
  vBC?: never; pIPI?: never;
})
);

/** xsd: tipo anônimo de TIpi.IPINT */
export type TIpi_IPINT = {
  /**
   * Código da Situação Tributária do IPI:
   * 01-Entrada tributada com alíquota zero
   * 02-Entrada isenta
   * 03-Entrada não-tributada
   * 04-Entrada imune
   * 05-Entrada com suspensão
   * 51-Saída tributada com alíquota zero
   * 52-Saída isenta
   * 53-Saída não-tributada
   * 54-Saída imune
   * 55-Saída com suspensão
   */
  CST: "01" | "02" | "03" | "04" | "05" | "51" | "52" | "53" | "54" | "55";
};

/**
 * Tipo: Dados do IPI
 * xsd: TIpi
 */
export type TIpi = {
  /**
   * CNPJ do produtor da mercadoria, quando diferente do emitente. Somente para os casos de exportação direta ou indireta.
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJProd?: string;
  /**
   * Código do selo de controle do IPI
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cSelo?: string;
  /**
   * Quantidade de selo de controle do IPI
   * pattern `[0-9]{1,12}`
   */
  qSelo?: string;
  /**
   * Código de Enquadramento Legal do IPI (tabela a ser criada pela RFB)
   * xsd:TString, tamanho 1..3, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cEnq: string;
} & (
  ({
  IPITrib: TIpi_IPITrib;
  IPINT?: never;
})
  | ({
  IPINT: TIpi_IPINT;
  IPITrib?: never;
})
);

/**
 * Dados do Imposto de Importação
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.II
 */
export type TNFe_infNFe_det_imposto_II = {
  /**
   * Base da BC do Imposto de Importação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Valor das despesas aduaneiras
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDespAdu: string;
  /**
   * Valor do Imposto de Importação
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vII: string;
  /**
   * Valor do Imposto sobre Operações Financeiras
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIOF: string;
};

/**
 * ISSQN
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ISSQN
 */
export type TNFe_infNFe_det_imposto_ISSQN = {
  /**
   * Valor da BC do ISSQN
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do ISSQN
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  vAliq: string;
  /**
   * Valor da do ISSQN
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vISSQN: string;
  /**
   * Informar o município de ocorrência do fato gerador do ISSQN. Utilizar a Tabela do IBGE (Anexo VII - Tabela de UF, Município e País). “Atenção, não vincular com os campos B12, C10 ou E10” v2.0
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFG: string;
  /**
   * Informar o Item da lista de serviços da LC 116/03 em que se classifica o serviço.
   * xsd:TCListServ, pattern `[0-9]{2}.[0-9]{2}`
   */
  cListServ: string;
  /**
   * Valor dedução para redução da base de cálculo
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDeducao?: string;
  /**
   * Valor outras retenções
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOutro?: string;
  /**
   * Valor desconto incondicionado
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDescIncond?: string;
  /**
   * Valor desconto condicionado
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDescCond?: string;
  /**
   * Valor Retenção ISS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vISSRet?: string;
  /** Exibilidade do ISS:1-Exigível;2-Não incidente;3-Isenção;4-Exportação;5-Imunidade;6-Exig.Susp. Judicial;7-Exig.Susp. ADM */
  indISS: "1" | "2" | "3" | "4" | "5" | "6" | "7";
  /**
   * Código do serviço prestado dentro do município
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cServico?: string;
  /**
   * Código do Município de Incidência do Imposto
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMun?: string;
  /**
   * Código de Pais
   * pattern `[0-9]{1,4}`
   */
  cPais?: string;
  /**
   * Número do Processo administrativo ou judicial de suspenção do processo
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nProcesso?: string;
  /** Indicador de Incentivo Fiscal. 1=Sim; 2=Não */
  indIncentivo: "1" | "2";
};

/**
 * Código de Situação Tributária do PIS.
 * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
 * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PIS.PISAliq
 */
export type TNFe_infNFe_det_imposto_PIS_PISAliq = {
  /**
   * Código de Situação Tributária do PIS.
   * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
   * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
   */
  CST: "01" | "02";
  /**
   * Valor da BC do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do PIS (em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pPIS: string;
  /**
   * Valor do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS: string;
};

/**
 * Código de Situação Tributária do PIS.
 * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PIS.PISQtde
 */
export type TNFe_infNFe_det_imposto_PIS_PISQtde = {
  /**
   * Código de Situação Tributária do PIS.
   * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
   */
  CST: "03";
  /**
   * Quantidade Vendida  (NT2011/004)
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do PIS (em reais) (NT2011/004)
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  vAliqProd: string;
  /**
   * Valor do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS: string;
};

/**
 * Código de Situação Tributária do PIS.
 * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
 * 06 - Operação Tributável - Alíquota Zero;
 * 07 - Operação Isenta da contribuição;
 * 08 - Operação Sem Incidência da contribuição;
 * 09 - Operação com suspensão da contribuição;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PIS.PISNT
 */
export type TNFe_infNFe_det_imposto_PIS_PISNT = {
  /**
   * Código de Situação Tributária do PIS.
   * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
   * 05 - Operação Tributável (ST);
   * 06 - Operação Tributável - Alíquota Zero;
   * 07 - Operação Isenta da contribuição;
   * 08 - Operação Sem Incidência da contribuição;
   * 09 - Operação com suspensão da contribuição;
   */
  CST: "04" | "05" | "06" | "07" | "08" | "09";
};

/**
 * Código de Situação Tributária do PIS.
 * 99 - Outras Operações.
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PIS.PISOutr
 */
export type TNFe_infNFe_det_imposto_PIS_PISOutr = {
  /**
   * Código de Situação Tributária do PIS.
   * 99 - Outras Operações.
   */
  CST: "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "70" | "71" | "72" | "73" | "74" | "75" | "98" | "99";
  /**
   * Valor do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS: string;
} & (
  ({
  /**
   * Valor da BC do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do PIS (em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pPIS: string;
  qBCProd?: never; vAliqProd?: never;
})
  | ({
  /**
   * Quantidade Vendida (NT2011/004)
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do PIS (em reais) (NT2011/004)
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  vAliqProd: string;
  vBC?: never; pPIS?: never;
})
);

/**
 * Dados do PIS
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PIS
 */
export type TNFe_infNFe_det_imposto_PIS = {

} & (
  ({
  /**
   * Código de Situação Tributária do PIS.
   * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
   * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
   */
  PISAliq: TNFe_infNFe_det_imposto_PIS_PISAliq;
  PISQtde?: never; PISNT?: never; PISOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do PIS.
   * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
   */
  PISQtde: TNFe_infNFe_det_imposto_PIS_PISQtde;
  PISAliq?: never; PISNT?: never; PISOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do PIS.
   * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
   * 06 - Operação Tributável - Alíquota Zero;
   * 07 - Operação Isenta da contribuição;
   * 08 - Operação Sem Incidência da contribuição;
   * 09 - Operação com suspensão da contribuição;
   */
  PISNT: TNFe_infNFe_det_imposto_PIS_PISNT;
  PISAliq?: never; PISQtde?: never; PISOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do PIS.
   * 99 - Outras Operações.
   */
  PISOutr: TNFe_infNFe_det_imposto_PIS_PISOutr;
  PISAliq?: never; PISQtde?: never; PISNT?: never;
})
);

/**
 * Dados do PIS Substituição Tributária
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.PISST
 */
export type TNFe_infNFe_det_imposto_PISST = {
  /**
   * Valor do PIS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS: string;
  /** Indica se o valor do PISST compõe o valor total da NF-e */
  indSomaPISST?: "0" | "1";
} & (
  ({
  /**
   * Valor da BC do PIS ST
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do PIS ST (em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pPIS: string;
  qBCProd?: never; vAliqProd?: never;
})
  | ({
  /**
   * Quantidade Vendida
   * xsd:TDec_1204, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do PIS ST (em reais)
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  vAliqProd: string;
  vBC?: never; pPIS?: never;
})
);

/**
 * Código de Situação Tributária do COFINS.
 * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
 * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINS.COFINSAliq
 */
export type TNFe_infNFe_det_imposto_COFINS_COFINSAliq = {
  /**
   * Código de Situação Tributária do COFINS.
   * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
   * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
   */
  CST: "01" | "02";
  /**
   * Valor da BC do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do COFINS (em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCOFINS: string;
  /**
   * Valor do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS: string;
};

/**
 * Código de Situação Tributária do COFINS.
 * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINS.COFINSQtde
 */
export type TNFe_infNFe_det_imposto_COFINS_COFINSQtde = {
  /**
   * Código de Situação Tributária do COFINS.
   * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
   */
  CST: "03";
  /**
   * Quantidade Vendida (NT2011/004)
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do COFINS (em reais) (NT2011/004)
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  vAliqProd: string;
  /**
   * Valor do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS: string;
};

/**
 * Código de Situação Tributária do COFINS:
 * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
 * 06 - Operação Tributável - Alíquota Zero;
 * 07 - Operação Isenta da contribuição;
 * 08 - Operação Sem Incidência da contribuição;
 * 09 - Operação com suspensão da contribuição;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINS.COFINSNT
 */
export type TNFe_infNFe_det_imposto_COFINS_COFINSNT = {
  /**
   * Código de Situação Tributária do COFINS:
   * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
   * 05 - Operação Tributável (ST);
   * 06 - Operação Tributável - Alíquota Zero;
   * 07 - Operação Isenta da contribuição;
   * 08 - Operação Sem Incidência da contribuição;
   * 09 - Operação com suspensão da contribuição;
   */
  CST: "04" | "05" | "06" | "07" | "08" | "09";
};

/**
 * Código de Situação Tributária do COFINS:
 * 49 - Outras Operações de Saída
 * 50 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita Tributada no Mercado Interno
 * 51 - Operação com Direito a Crédito – Vinculada Exclusivamente a Receita Não Tributada no Mercado Interno
 * 52 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita de Exportação
 * 53 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
 * 54 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
 * 55 - Operação com Direito a Crédito - Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
 * 56 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
 * 60 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Tributada no Mercado Interno
 * 61 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Não-Tributada no Mercado Interno
 * 62 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita de Exportação
 * 63 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
 * 64 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
 * 65 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
 * 66 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
 * 67 - Crédito Presumido - Outras Operações
 * 70 - Operação de Aquisição sem Direito a Crédito
 * 71 - Operação de Aquisição com Isenção
 * 72 - Operação de Aquisição com Suspensão
 * 73 - Operação de Aquisição a Alíquota Zero
 * 74 - Operação de Aquisição sem Incidência da Contribuição
 * 75 - Operação de Aquisição por Substituição Tributária
 * 98 - Outras Operações de Entrada
 * 99 - Outras Operações.
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINS.COFINSOutr
 */
export type TNFe_infNFe_det_imposto_COFINS_COFINSOutr = {
  /**
   * Código de Situação Tributária do COFINS:
   * 49 - Outras Operações de Saída
   * 50 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita Tributada no Mercado Interno
   * 51 - Operação com Direito a Crédito – Vinculada Exclusivamente a Receita Não Tributada no Mercado Interno
   * 52 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita de Exportação
   * 53 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
   * 54 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
   * 55 - Operação com Direito a Crédito - Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
   * 56 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
   * 60 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Tributada no Mercado Interno
   * 61 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Não-Tributada no Mercado Interno
   * 62 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita de Exportação
   * 63 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
   * 64 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
   * 65 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
   * 66 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
   * 67 - Crédito Presumido - Outras Operações
   * 70 - Operação de Aquisição sem Direito a Crédito
   * 71 - Operação de Aquisição com Isenção
   * 72 - Operação de Aquisição com Suspensão
   * 73 - Operação de Aquisição a Alíquota Zero
   * 74 - Operação de Aquisição sem Incidência da Contribuição
   * 75 - Operação de Aquisição por Substituição Tributária
   * 98 - Outras Operações de Entrada
   * 99 - Outras Operações.
   */
  CST: "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "70" | "71" | "72" | "73" | "74" | "75" | "98" | "99";
  /**
   * Valor do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS: string;
} & (
  ({
  /**
   * Valor da BC do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do COFINS (em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCOFINS: string;
  qBCProd?: never; vAliqProd?: never;
})
  | ({
  /**
   * Quantidade Vendida (NT2011/004)
   * xsd:TDec_1204v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{1,4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do COFINS (em reais) (NT2011/004)
   * xsd:TDec_1104v, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,4})?`
   */
  vAliqProd: string;
  vBC?: never; pCOFINS?: never;
})
);

/**
 * Dados do COFINS
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINS
 */
export type TNFe_infNFe_det_imposto_COFINS = {

} & (
  ({
  /**
   * Código de Situação Tributária do COFINS.
   * 01 – Operação Tributável - Base de Cálculo = Valor da Operação Alíquota Normal (Cumulativo/Não Cumulativo);
   * 02 - Operação Tributável - Base de Calculo = Valor da Operação (Alíquota Diferenciada);
   */
  COFINSAliq: TNFe_infNFe_det_imposto_COFINS_COFINSAliq;
  COFINSQtde?: never; COFINSNT?: never; COFINSOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do COFINS.
   * 03 - Operação Tributável - Base de Calculo = Quantidade Vendida x Alíquota por Unidade de Produto;
   */
  COFINSQtde: TNFe_infNFe_det_imposto_COFINS_COFINSQtde;
  COFINSAliq?: never; COFINSNT?: never; COFINSOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do COFINS:
   * 04 - Operação Tributável - Tributação Monofásica - (Alíquota Zero);
   * 06 - Operação Tributável - Alíquota Zero;
   * 07 - Operação Isenta da contribuição;
   * 08 - Operação Sem Incidência da contribuição;
   * 09 - Operação com suspensão da contribuição;
   */
  COFINSNT: TNFe_infNFe_det_imposto_COFINS_COFINSNT;
  COFINSAliq?: never; COFINSQtde?: never; COFINSOutr?: never;
})
  | ({
  /**
   * Código de Situação Tributária do COFINS:
   * 49 - Outras Operações de Saída
   * 50 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita Tributada no Mercado Interno
   * 51 - Operação com Direito a Crédito – Vinculada Exclusivamente a Receita Não Tributada no Mercado Interno
   * 52 - Operação com Direito a Crédito - Vinculada Exclusivamente a Receita de Exportação
   * 53 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
   * 54 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
   * 55 - Operação com Direito a Crédito - Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
   * 56 - Operação com Direito a Crédito - Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
   * 60 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Tributada no Mercado Interno
   * 61 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita Não-Tributada no Mercado Interno
   * 62 - Crédito Presumido - Operação de Aquisição Vinculada Exclusivamente a Receita de Exportação
   * 63 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno
   * 64 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas no Mercado Interno e de Exportação
   * 65 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Não-Tributadas no Mercado Interno e de Exportação
   * 66 - Crédito Presumido - Operação de Aquisição Vinculada a Receitas Tributadas e Não-Tributadas no Mercado Interno, e de Exportação
   * 67 - Crédito Presumido - Outras Operações
   * 70 - Operação de Aquisição sem Direito a Crédito
   * 71 - Operação de Aquisição com Isenção
   * 72 - Operação de Aquisição com Suspensão
   * 73 - Operação de Aquisição a Alíquota Zero
   * 74 - Operação de Aquisição sem Incidência da Contribuição
   * 75 - Operação de Aquisição por Substituição Tributária
   * 98 - Outras Operações de Entrada
   * 99 - Outras Operações.
   */
  COFINSOutr: TNFe_infNFe_det_imposto_COFINS_COFINSOutr;
  COFINSAliq?: never; COFINSQtde?: never; COFINSNT?: never;
})
);

/**
 * Dados do COFINS da
 * Substituição Tributaria;
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.COFINSST
 */
export type TNFe_infNFe_det_imposto_COFINSST = {
  /**
   * Valor do COFINS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS: string;
  /** Indica se o valor da COFINS ST compõe o valor total da NFe */
  indSomaCOFINSST?: "0" | "1";
} & (
  ({
  /**
   * Valor da BC do COFINS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Alíquota do COFINS ST(em percentual)
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCOFINS: string;
  qBCProd?: never; vAliqProd?: never;
})
  | ({
  /**
   * Quantidade Vendida
   * xsd:TDec_1204, pattern `0|0\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\.[0-9]{4})?`
   */
  qBCProd: string;
  /**
   * Alíquota do COFINS ST(em reais)
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  vAliqProd: string;
  vBC?: never; pCOFINS?: never;
})
);

/**
 * Grupo a ser informado nas vendas interestarduais para consumidor final, não contribuinte de ICMS
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto.ICMSUFDest
 */
export type TNFe_infNFe_det_imposto_ICMSUFDest = {
  /**
   * Valor da Base de Cálculo do ICMS na UF do destinatário.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCUFDest: string;
  /**
   * Valor da Base de Cálculo do FCP na UF do destinatário.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCFCPUFDest?: string;
  /**
   * Percentual adicional inserido na alíquota interna da UF de destino, relativo ao Fundo de Combate à Pobreza (FCP) naquela UF.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pFCPUFDest?: string;
  /**
   * Alíquota adotada nas operações internas na UF do destinatário para o produto / mercadoria.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSUFDest: string;
  /** Alíquota interestadual das UF envolvidas: - 4% alíquota interestadual para produtos importados; - 7% para os Estados de origem do Sul e Sudeste (exceto ES), destinado para os Estados do Norte e Nordeste  ou ES; - 12% para os demais casos. */
  pICMSInter: "4.00" | "7.00" | "12.00";
  /**
   * Percentual de partilha para a UF do destinatário: - 40% em 2016; - 60% em 2017; - 80% em 2018; - 100% a partir de 2019.
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSInterPart: string;
  /**
   * Valor do ICMS relativo ao Fundo de Combate à Pobreza (FCP) da UF de destino.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPUFDest?: string;
  /**
   * Valor do ICMS de partilha para a UF do destinatário.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFDest: string;
  /**
   * Valor do ICMS de partilha para a UF do remetente. Nota: A partir de 2019, este valor será zero.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFRemet: string;
};

/**
 * Grupo de informações do Imposto Seletivo
 * xsd: TIS
 */
export type TIS = {
  /**
   * Código Situação Tributária do Imposto Seletivo
   * xsd:TCST, pattern `\d{3}`
   */
  CSTIS: string;
  /** xsd:TcClassTrib, pattern `\d{6}` */
  cClassTribIS: string;
  /**
   * Valor do BC
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCIS?: string;
  /**
   * Alíquota do Imposto Seletivo (percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIS?: string;
  /**
   * Alíquota do Imposto Seletivo (por valor)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemIS?: string;
  /**
   * Unidade de medida apropriada especificada em Lei Ordinaria para fins de apuração do Imposto Seletivo
   * xsd:TStringRTC, tamanho 1..6, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  uTrib?: string;
  /**
   * Quantidade com abse no campo uTrib informado
   * xsd:TDec_1104OpRTC
   */
  qTrib?: string;
  /**
   * Valor do Imposto Seletivo calculado
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIS?: string;
};

/**
 * Grupo de Redução da Base de Cálculo. Preenchimento conforme definido nos artigos 406 e 407 da LC 214/25. Observação: preenchimento permitido se:
 * - indBemMovelUsado = 2-Venda de Bens de Capital;
 * - indBemMovelUsado = 3-Revenda de bens de Capital;
 * xsd: tipo anônimo de TCIBS_NFe.gRedBC
 */
export type TCIBS_NFe_gRedBC = {
  /**
   * Valor da Redução da base de cálculo do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRedBCIBS?: string;
  /**
   * Valor da Redução da base de cálculo da CBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRedBCCBS?: string;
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
 * xsd: tipo anônimo de TCIBS_NFe.gIBSUF
 */
export type TCIBS_NFe_gIBSUF = {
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
 * xsd: tipo anônimo de TCIBS_NFe.gIBSMun
 */
export type TCIBS_NFe_gIBSMun = {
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
 * Tipo Operações em áreas incentivadas (ALC/ZFM) - CBS (alíquota zero)
 * xsd: TALCZFMCBS_NFe
 */
export type TALCZFMCBS_NFe = {
  /** Tipo de aplicação da alíquota zero da CBS. */
  tpALCZFMCBS: "1" | "2";
  /**
   * Número do processo na Suframa para o item
   * comercializado.
   * xsd:TStringRTC, tamanho 8..12, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nProcSuframa?: string;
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
 * xsd: tipo anônimo de TCIBS_NFe.gCBS
 */
export type TCIBS_NFe_gCBS = {
  /**
   * Aliquota da CBS (em percentual)
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCBS: string;
  /** Indicador de que o fornecimento se enquadra na situação do Artigo 408 da LC 214/25 (fornecimento tributado pelo PIS e COFINS) */
  indTransicao408?: "1";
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
  gALCZFMCBS?: TALCZFMCBS_NFe;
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
 * Tipo CBS IBS Completo NFe
 * xsd: TCIBS_NFe
 */
export type TCIBS_NFe = {
  /**
   * Valor do BC
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Grupo de Redução da Base de Cálculo. Preenchimento conforme definido nos artigos 406 e 407 da LC 214/25. Observação: preenchimento permitido se:
   * - indBemMovelUsado = 2-Venda de Bens de Capital;
   * - indBemMovelUsado = 3-Revenda de bens de Capital;
   */
  gRedBC?: TCIBS_NFe_gRedBC;
  /** Grupo de informações do IBS na UF */
  gIBSUF: TCIBS_NFe_gIBSUF;
  /** Grupo de Informações do IBS no Município */
  gIBSMun: TCIBS_NFe_gIBSMun;
  /**
   * Valor do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
  /** Grupo de Tributação da CBS */
  gCBS: TCIBS_NFe_gCBS;
  /** Grupo de informações da Tributação Regular. Informar como seria a tributação caso não cumprida a condição resolutória/suspensiva. Exemplo 1: Art. 442, §4. Operações com ZFM e ALC. Exemplo 2: Operações com suspensão do tributo. */
  gTribRegular?: TTribRegular;
  /** Grupo de informações da composição do valor do IBS e da CBS em compras governamental */
  gTribCompraGov?: TTribCompraGov;
};

/**
 * Grupo de informações da Tributação Monofásica Padrão
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdRem.gMonoPadrao
 */
export type TMonofasia_gIBSMonoAdRem_gMonoPadrao = {
  /**
   * Quantidade tributada na monofasia
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCMono: string;
  /**
   * Alíquota ad rem do IBS
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemIBS: string;
  /**
   * Valor do IBS monofásico
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMono: string;
};

/**
 * Grupo de informações da Tributação Monofásica Sujeita à Retenção
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdRem.gMonoReten
 */
export type TMonofasia_gIBSMonoAdRem_gMonoReten = {
  /**
   * Quantidade tributada sujeita à retenção na monofasia
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCMonoReten: string;
  /**
   * Alíquota ad rem do IBS sujeito à retenção
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemIBSReten: string;
  /**
   * Valor do IBS monofásico sujeito à retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoReten: string;
};

/**
 * Grupo de informações da Tributação Monofásica Retida Anteriormente
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdRem.gMonoRet
 */
export type TMonofasia_gIBSMonoAdRem_gMonoRet = {
  /**
   * Valor do IBS retido anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoRet: string;
};

/**
 * Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdRem.gpBioDiferenca
 */
export type TMonofasia_gIBSMonoAdRem_gpBioDiferenca = {
  /**
   * Quantidade de Biocombustível (EAC) a recolher ou a ressarcir
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCBioComb: string;
  /**
   * Valor do IBS correspondente a diferença em relação ao pBioObrigatorio
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSDiferenca: string;
};

/**
 * Grupo de informações da Tributação Monofásica Ad Rem do IBS
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdRem
 */
export type TMonofasia_gIBSMonoAdRem = {
  /** Grupo de informações da Tributação Monofásica Padrão */
  gMonoPadrao?: TMonofasia_gIBSMonoAdRem_gMonoPadrao;
  /** Grupo de informações da Tributação Monofásica Sujeita à Retenção */
  gMonoReten?: TMonofasia_gIBSMonoAdRem_gMonoReten;
  /** Grupo de informações da Tributação Monofásica Retida Anteriormente */
  gMonoRet?: TMonofasia_gIBSMonoAdRem_gMonoRet;
  /** Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório */
  gpBioDiferenca?: TMonofasia_gIBSMonoAdRem_gpBioDiferenca;
};

/**
 * Grupo de informações da Tributação Monofásica Padrão
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdValorem.gMonoPadrao
 */
export type TMonofasia_gIBSMonoAdValorem_gMonoPadrao = {
  /**
   * Valor tributado na monofasia
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCMono: string;
  /**
   * Alíquota ad valorem do IBS Estadual
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqMonoUF: string;
  /**
   * Valor do IBS monofásico Estadual
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoUF: string;
  /**
   * Alíquota ad valorem do IBS Municipal
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqMonoMun: string;
  /**
   * Valor do IBS monofásico do Municipal
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoMun: string;
  /**
   * Valor do IBS monofásico
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMono: string;
};

/**
 * Grupo de informações da Tributação Monofásica Sujeita à Retenção
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdValorem.gMonoReten
 */
export type TMonofasia_gIBSMonoAdValorem_gMonoReten = {
  /**
   * Valor tributado sujeito à retenção na monofasia
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCMonoReten: string;
  /**
   * Alíquota ad valorem do IBS sujeito à retenção
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqMonoReten: string;
  /**
   * Valor do IBS monofásico sujeito à retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoReten: string;
};

/**
 * Grupo de informações da Tributação Monofásica Retida Anteriormente
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdValorem.gMonoRet
 */
export type TMonofasia_gIBSMonoAdValorem_gMonoRet = {
  /**
   * Valor do IBS retido anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoRet: string;
};

/**
 * Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdValorem.gpBioDiferenca
 */
export type TMonofasia_gIBSMonoAdValorem_gpBioDiferenca = {
  /** xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?` */
  qBCBioComb: string;
  /** xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?` */
  vIBSDiferenca: string;
};

/**
 * Grupo de informações da Tributação Monofásica Ad Valorem do IBS
 * xsd: tipo anônimo de TMonofasia.gIBSMonoAdValorem
 */
export type TMonofasia_gIBSMonoAdValorem = {
  /** Grupo de informações da Tributação Monofásica Padrão */
  gMonoPadrao?: TMonofasia_gIBSMonoAdValorem_gMonoPadrao;
  /** Grupo de informações da Tributação Monofásica Sujeita à Retenção */
  gMonoReten?: TMonofasia_gIBSMonoAdValorem_gMonoReten;
  /** Grupo de informações da Tributação Monofásica Retida Anteriormente */
  gMonoRet?: TMonofasia_gIBSMonoAdValorem_gMonoRet;
  /** Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório */
  gpBioDiferenca?: TMonofasia_gIBSMonoAdValorem_gpBioDiferenca;
};

/**
 * Grupo de informações da Tributação Monofásica Padrão
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdRem.gMonoPadrao
 */
export type TMonofasia_gCBSMonoAdRem_gMonoPadrao = {
  /**
   * Quantidade tributada na monofasia
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCMono: string;
  /**
   * Alíquota ad rem da CBS
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemCBS: string;
  /**
   * Valor da CBS monofásica
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMono: string;
};

/**
 * Grupo de informações da Tributação Monofásica Sujeita à Retenção
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdRem.gMonoReten
 */
export type TMonofasia_gCBSMonoAdRem_gMonoReten = {
  /**
   * Quantidade tributada sujeita à retenção na monofasia
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCMonoReten: string;
  /**
   * Alíquota ad rem da CBS sujeita à retenção
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  adRemCBSReten: string;
  /**
   * Valor da CBS monofásica sujeita à retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoReten: string;
};

/**
 * Grupo de informações da Tributação Monofásica Retida Anteriormente
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdRem.gMonoRet
 */
export type TMonofasia_gCBSMonoAdRem_gMonoRet = {
  /**
   * Valor da CBS retida anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoRet: string;
};

/**
 * Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdRem.gpBioDiferenca
 */
export type TMonofasia_gCBSMonoAdRem_gpBioDiferenca = {
  /**
   * Quantidade de Biocombustível (EAC) a recolher ou a ressarcir
   * xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qBCBioComb: string;
  /**
   * Valor da CBS correspondente a diferença em relação ao pBioObrigatorio
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSDiferenca: string;
};

/**
 * Grupo de informações da Tributação Monofásica Ad Rem da CBS
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdRem
 */
export type TMonofasia_gCBSMonoAdRem = {
  /** Grupo de informações da Tributação Monofásica Padrão */
  gMonoPadrao?: TMonofasia_gCBSMonoAdRem_gMonoPadrao;
  /** Grupo de informações da Tributação Monofásica Sujeita à Retenção */
  gMonoReten?: TMonofasia_gCBSMonoAdRem_gMonoReten;
  /** Grupo de informações da Tributação Monofásica Retida Anteriormente */
  gMonoRet?: TMonofasia_gCBSMonoAdRem_gMonoRet;
  /** Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório */
  gpBioDiferenca?: TMonofasia_gCBSMonoAdRem_gpBioDiferenca;
};

/**
 * Grupo de informações da Tributação Monofásica Padrão
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdValorem.gMonoPadrao
 */
export type TMonofasia_gCBSMonoAdValorem_gMonoPadrao = {
  /**
   * Valor tributado na monofasia
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCMono: string;
  /**
   * Alíquota ad valorem da CBS
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqMonoCBS: string;
  /**
   * Valor da CBS monofásica
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMono: string;
};

/**
 * Grupo de informações da Tributação Monofásica Sujeita à Retenção
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdValorem.gMonoReten
 */
export type TMonofasia_gCBSMonoAdValorem_gMonoReten = {
  /**
   * Valor tributado sujeito à retenção na monofasia
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCMonoReten: string;
  /**
   * Alíquota ad valorem da CBS sujeita à retenção
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pAliqMonoReten: string;
  /**
   * Valor da CBS monofásica sujeita à retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoReten: string;
};

/**
 * Grupo de informações da Tributação Monofásica Retida Anteriormente
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdValorem.gMonoRet
 */
export type TMonofasia_gCBSMonoAdValorem_gMonoRet = {
  /**
   * Valor da CBS retida anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoRet: string;
};

/**
 * Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdValorem.gpBioDiferenca
 */
export type TMonofasia_gCBSMonoAdValorem_gpBioDiferenca = {
  /** xsd:TDec1104RTC, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?` */
  qBCBioComb: string;
  /** xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?` */
  vCBSDiferenca: string;
};

/**
 * Grupo de informações da Tributação Monofásica Ad Valorem da CBS
 * xsd: tipo anônimo de TMonofasia.gCBSMonoAdValorem
 */
export type TMonofasia_gCBSMonoAdValorem = {
  /** Grupo de informações da Tributação Monofásica Padrão */
  gMonoPadrao?: TMonofasia_gCBSMonoAdValorem_gMonoPadrao;
  /** Grupo de informações da Tributação Monofásica Sujeita à Retenção */
  gMonoReten?: TMonofasia_gCBSMonoAdValorem_gMonoReten;
  /** Grupo de informações da Tributação Monofásica Retida Anteriormente */
  gMonoRet?: TMonofasia_gCBSMonoAdValorem_gMonoRet;
  /** Grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório */
  gpBioDiferenca?: TMonofasia_gCBSMonoAdValorem_gpBioDiferenca;
};

/**
 * Grupo de Informações do IBS e CBS em operações com imposto monofásico  (CST 620)
 * xsd: TMonofasia
 */
export type TMonofasia = {
  /**
   * Total de IBS Monofásico.
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotIBSMonoItem: string;
  /**
   * Total da CBS Monofásica.
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotCBSMonoItem: string;
} & (
  ({
  /** Grupo de informações da Tributação Monofásica Ad Rem do IBS */
  gIBSMonoAdRem?: TMonofasia_gIBSMonoAdRem;
  gIBSMonoAdValorem?: never;
})
  | ({
  /** Grupo de informações da Tributação Monofásica Ad Valorem do IBS */
  gIBSMonoAdValorem?: TMonofasia_gIBSMonoAdValorem;
  gIBSMonoAdRem?: never;
})
  | ({ gIBSMonoAdRem?: never; gIBSMonoAdValorem?: never })
) & (
  ({
  /** Grupo de informações da Tributação Monofásica Ad Rem da CBS */
  gCBSMonoAdRem?: TMonofasia_gCBSMonoAdRem;
  gCBSMonoAdValorem?: never;
})
  | ({
  /** Grupo de informações da Tributação Monofásica Ad Valorem da CBS */
  gCBSMonoAdValorem?: TMonofasia_gCBSMonoAdValorem;
  gCBSMonoAdRem?: never;
})
  | ({ gCBSMonoAdRem?: never; gCBSMonoAdValorem?: never })
);

/**
 * Tipo Transferência de Crédito
 * xsd: TTransfCred
 */
export type TTransfCred = {
  /**
   * Ano e mês referência do período de apuração (AAAA-MM)
   * xsd:TCompetApur
   */
  competApur: string;
  /**
   * Valor do IBS a ser transferido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
  /**
   * Valor da CBS a ser transferida
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBS: string;
};

/**
 * Tipo Ajuste de Competência
 * xsd: TAjusteCompet
 */
export type TAjusteCompet = {
  /**
   * Ano e mês referência do período de apuração (AAAA-MM)
   * xsd:TCompetApur
   */
  competApur: string;
  /**
   * Valor do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
  /**
   * Valor da CBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBS: string;
};

/**
 * Grupo de informações da composição do valor do IBS para o Simples Nacional
 * xsd: tipo anônimo de TTribSN.gIBSSN
 */
export type TTribSN_gIBSSN = {
  /**
   * Alíquota efetiva do IBS para os Optantes do Simples
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pIBSSN: string;
  /**
   * Valor do IBS para os Optantes do Simples Nacional
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSSN: string;
};

/**
 * Grupo de informações da composição do valor da CBS para o Simples Nacional
 * xsd: tipo anônimo de TTribSN.gCBSSN
 */
export type TTribSN_gCBSSN = {
  /**
   * Alíquota efetiva da CBS para os Optantes do Simples
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCBSSN: string;
  /**
   * Valor da CBS para os Optantes do Simples Nacional
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSSN: string;
};

/**
 * Tipo Detalhamento dos Tributos por Item
 * xsd: TTribSN
 */
export type TTribSN = {
  /** Grupo de informações da composição do valor do IBS para o Simples Nacional */
  gIBSSN?: TTribSN_gIBSSN;
  /** Grupo de informações da composição do valor da CBS para o Simples Nacional */
  gCBSSN: TTribSN_gCBSSN;
};

/**
 * Tipo Estorno de Crédito
 * xsd: TEstornoCred_NFe
 */
export type TEstornoCred_NFe = {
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
  /**
   * Data (atual ou retroativa) da ocorrência do perecimento, perda, roubo ou furto (AAAA-MM-DD)
   * xsd:TDataRTC
   */
  dPerda?: string;
};

/**
 * Tipo Crédito Presumido
 * xsd: TCredPres
 */
export type TCredPres = {
  /**
   * Percentual do Crédito Presumido
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredPres: string;
} & (
  ({
  /**
   * Valor do Crédito Presumido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPres: string;
  vCredPresCondSus?: never;
})
  | ({
  /**
   * Valor do Crédito Presumido Condição Suspensiva
   * Preencher somente quando cCredPres=04 e tpNF=0-Entrada
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresCondSus: string;
  vCredPres?: never;
})
);

/**
 * Tipo Crédito Presumido da Operação
 * xsd: TCredPresOper
 */
export type TCredPresOper = {
  /**
   * Valor da Base de Cálculo do Crédito Presumido da Operação
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCCredPres: string;
  /**
   * Código de Classificação do Crédito Presumido do IBS e da CBS
   * xsd:TcCredPres, pattern `\d{2}`
   */
  cCredPres: string;
  /** Declaração de Pagamento ao Fornecedor */
  xDecPag?: "Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico: I - já ter efetuado o pagamento integral do valor da operação ao fornecedor, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II - estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais." | "Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico: I - ja ter efetuado o pagamento integral do valor da operacao ao fornecedor, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II - estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.";
  /** Grupo de Informações do Crédito Presumido referente ao IBS, quando aproveitado pelo emitente do documento. */
  gIBSCredPres?: TCredPres;
  /** Grupo de Informações do Crédito Presumido referente a CBS, quando aproveitado pelo emitente do documento. */
  gCBSCredPres?: TCredPres;
};

/**
 * Tipo Informações do crédito presumido de IBS para fornecimentos a partir da ZFM
 * xsd: TCredPresIBSZFM
 */
export type TCredPresIBSZFM = {
  /**
   * Ano e mês referência do período de apuração (AAAA-MM)
   * xsd:TCompetApur
   */
  competApur: string;
  /**
   * Classificação de acordo com o art. 450, § 1º, da LC 214/25 para o cálculo do crédito presumido na ZFM
   * 0 - Sem crédito presumido;
   * 1 - Bens de consumo final (55%);
   * 2 - Bens de capital (75%);
   * 3 - Bens intermediários (90,25%);
   * 4 - Bens de informática e outros definidos em legislação (100%).
   * OBS: Percentuais definidos no art. 450, § 1º, da LC 214/25 para o cálculo do crédito presumido
   * xsd:TTpCredPresIBSZFM
   */
  tpCredPresIBSZFM: TTpCredPresIBSZFM;
  /**
   * Valor do crédito presumido calculado sobre o saldo devedor apurado
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresIBSZFM: string;
};

/**
 * Tipo Indicador de Doação
 * xsd:TIndDoacao
 */
export type TIndDoacao = "1";

/**
 * Grupo de informações da Tributação da NFe
 * xsd: TTribNFe
 */
export type TTribNFe = {
  /**
   * Código Situação Tributária do IBS/CBS
   * xsd:TCST, pattern `\d{3}`
   */
  CST: string;
  /** xsd:TcClassTrib, pattern `\d{6}` */
  cClassTrib: string;
  /**
   * Indica se a operação é de doação ou amostra grátis
   * xsd:TIndDoacao
   */
  indDoacao?: TIndDoacao;
  /** Grupo de informações da composição do valor do IBS e da CBS para o Simples Nacional */
  gTribSN?: TTribSN;
  /** Informado conforme indicador no cClassTrib */
  gEstornoCred?: TEstornoCred_NFe;
} & (
  ({
  gIBSCBS: TCIBS_NFe;
  gIBSCBSMono?: never; gTransfCred?: never; gAjusteCompet?: never;
})
  | ({
  /** Grupo de Informações do IBS e CBS em operações com imposto monofásico (CST 620) */
  gIBSCBSMono: TMonofasia;
  gIBSCBS?: never; gTransfCred?: never; gAjusteCompet?: never;
})
  | ({
  /** Informar essa opção da Choice para o CST 800 */
  gTransfCred: TTransfCred;
  gIBSCBS?: never; gIBSCBSMono?: never; gAjusteCompet?: never;
})
  | ({
  /** Informar essa opção da Choice para o CST 811 */
  gAjusteCompet: TAjusteCompet;
  gIBSCBS?: never; gIBSCBSMono?: never; gTransfCred?: never;
})
  | ({ gIBSCBS?: never; gIBSCBSMono?: never; gTransfCred?: never; gAjusteCompet?: never })
) & (
  ({
  /** Crédito Presumido da Operação. Informado conforme indicador no cClassTrib. */
  gCredPresOper: TCredPresOper;
  gCredPresIBSZFM?: never;
})
  | ({
  /** Classificação de acordo com o art. 450, § 1º, da LC 214/25 para o cálculo do crédito presumido na ZFM. Informado conforme indicador no cClassTrib. */
  gCredPresIBSZFM: TCredPresIBSZFM;
  gCredPresOper?: never;
})
  | ({ gCredPresOper?: never; gCredPresIBSZFM?: never })
);

/**
 * Tributos incidentes nos produtos ou serviços da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.det.imposto
 */
export type TNFe_infNFe_det_imposto = {
  /**
   * Valor estimado total de impostos federais, estaduais e municipais
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotTrib?: string;
  /** Dados do PIS */
  PIS?: TNFe_infNFe_det_imposto_PIS;
  /** Dados do PIS Substituição Tributária */
  PISST?: TNFe_infNFe_det_imposto_PISST;
  /** Dados do COFINS */
  COFINS?: TNFe_infNFe_det_imposto_COFINS;
  /**
   * Dados do COFINS da
   * Substituição Tributaria;
   */
  COFINSST?: TNFe_infNFe_det_imposto_COFINSST;
  /** Grupo a ser informado nas vendas interestarduais para consumidor final, não contribuinte de ICMS */
  ICMSUFDest?: TNFe_infNFe_det_imposto_ICMSUFDest;
  /** Grupo de informações do Imposto Seletivo */
  IS?: TIS;
  /** Grupo de informações dos tributos IBS, CBS e Imposto Seletivo */
  IBSCBS?: TTribNFe;
} & (
  ({
  /** Dados do ICMS Normal e ST */
  ICMS: TNFe_infNFe_det_imposto_ICMS;
  IPI?: TIpi;
  /** Dados do Imposto de Importação */
  II?: TNFe_infNFe_det_imposto_II;
  ISSQN?: never;
})
  | ({
  IPI?: TIpi;
  /** ISSQN */
  ISSQN: TNFe_infNFe_det_imposto_ISSQN;
  ICMS?: never; II?: never;
})
  | ({ ICMS?: never; IPI?: never; II?: never; ISSQN?: never })
);

/**
 * Informação de IPI devolvido
 * xsd: tipo anônimo de TNFe.infNFe.det.impostoDevol.IPI
 */
export type TNFe_infNFe_det_impostoDevol_IPI = {
  /**
   * Valor do IPI devolvido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIPIDevol: string;
};

/** xsd: tipo anônimo de TNFe.infNFe.det.impostoDevol */
export type TNFe_infNFe_det_impostoDevol = {
  /**
   * Percentual de mercadoria devolvida
   * xsd:TDec_0302Max100, pattern `0(\.[0-9]{2})?|100(\.00)?|[1-9]{1}[0-9]{0,1}(\.[0-9]{2})?`
   */
  pDevol: string;
  /** Informação de IPI devolvido */
  IPI: TNFe_infNFe_det_impostoDevol_IPI;
};

/**
 * Grupo de observações de uso livre (para o item da NF-e)
 * xsd: tipo anônimo de TNFe.infNFe.det.obsItem.obsCont
 */
export type TNFe_infNFe_det_obsItem_obsCont = {
  /** @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xCampo: string;
  /** xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xTexto: string;
};

/**
 * Grupo de observações de uso livre (para o item da NF-e)
 * xsd: tipo anônimo de TNFe.infNFe.det.obsItem.obsFisco
 */
export type TNFe_infNFe_det_obsItem_obsFisco = {
  /** @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xCampo: string;
  /** xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xTexto: string;
};

/**
 * Grupo de observações de uso livre (para o item da NF-e)
 * xsd: tipo anônimo de TNFe.infNFe.det.obsItem
 */
export type TNFe_infNFe_det_obsItem = {
  /** Grupo de observações de uso livre (para o item da NF-e) */
  obsCont?: TNFe_infNFe_det_obsItem_obsCont;
  /** Grupo de observações de uso livre (para o item da NF-e) */
  obsFisco?: TNFe_infNFe_det_obsItem_obsFisco;
};

/**
 * Referenciamento de item de outros DFe
 * xsd: tipo anônimo de TNFe.infNFe.det.DFeReferenciado
 */
export type TNFe_infNFe_det_DFeReferenciado = {
  /**
   * Chave de Acesso do DFe referenciado
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  chaveAcesso: string;
  /**
   * Número do item do documento referenciado. Corresponde ao atributo nItem do elemento det do documento original.
   * pattern `[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}`
   */
  nItem?: string;
  /**
   * Indicador do tributo a ser estornado do DF-e referenciado:
   * 1=IBS/CBS;
   * 2=ICMS;
   * 3=IBS/CBS e ICMS
   */
  indRefPerda?: "1" | "2" | "3";
};

/**
 * Grupo de referências de notas de antecipação de pagamento
 * xsd: tipo anônimo de TNFe.infNFe.det.gPagAntecipado.gRefNFe
 */
export type TNFe_infNFe_det_gPagAntecipado_gRefNFe = {
  /**
   * Chave de acesso da NF-e de antecipação de pagamento
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  refNFe: string;
};

/**
 * Grupo de notas de antecipação de
 * pagamento
 * xsd: tipo anônimo de TNFe.infNFe.det.gPagAntecipado
 */
export type TNFe_infNFe_det_gPagAntecipado = {
  /**
   * Grupo de referências de notas de antecipação de pagamento
   * ocorre 1..99
   */
  gRefNFe: TNFe_infNFe_det_gPagAntecipado_gRefNFe[];
};

/**
 * Dados dos detalhes da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.det
 */
export type TNFe_infNFe_det = {
  /**
   * Número do item do NF
   * @attribute pattern `[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}`
   */
  nItem: string;
  /** Dados dos produtos e serviços da NF-e */
  prod: TNFe_infNFe_det_prod;
  /** Tributos incidentes nos produtos ou serviços da NF-e */
  imposto: TNFe_infNFe_det_imposto;
  impostoDevol?: TNFe_infNFe_det_impostoDevol;
  /**
   * Informações adicionais do produto (norma referenciada, informações complementares, etc)
   * xsd:TString, tamanho 1..500, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  infAdProd?: string;
  /** Grupo de observações de uso livre (para o item da NF-e) */
  obsItem?: TNFe_infNFe_det_obsItem;
  /**
   * Valor total do Item, correspondente à sua participação no total da nota. A soma dos itens deverá corresponder ao total da nota.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vItem?: string;
  /**
   * Referenciamento de item de outros DFe
   * ocorre 0..99
   */
  DFeReferenciado?: TNFe_infNFe_det_DFeReferenciado[];
  /**
   * Grupo de notas de antecipação de
   * pagamento
   */
  gPagAntecipado?: TNFe_infNFe_det_gPagAntecipado;
};

/**
 * Totais referentes ao ICMS
 * xsd: tipo anônimo de TNFe.infNFe.total.ICMSTot
 */
export type TNFe_infNFe_total_ICMSTot = {
  /**
   * BC do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC: string;
  /**
   * Valor Total do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMS: string;
  /**
   * Valor Total do ICMS desonerado
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSDeson: string;
  /**
   * Valor total do ICMS relativo ao Fundo de Combate à Pobreza (FCP) para a UF de destino.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPUFDest?: string;
  /**
   * Valor total do ICMS de partilha para a UF do destinatário
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFDest?: string;
  /**
   * Valor total do ICMS de partilha para a UF do remetente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSUFRemet?: string;
  /**
   * Valor Total do FCP (Fundo de Combate à Pobreza).
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCP: string;
  /**
   * BC do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCST: string;
  /**
   * Valor Total do ICMS ST
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vST: string;
  /**
   * Valor Total do FCP (Fundo de Combate à Pobreza) retido por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPST: string;
  /**
   * Valor Total do FCP (Fundo de Combate à Pobreza) retido anteriormente por substituição tributária.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFCPSTRet: string;
  /**
   * Valor total da quantidade tributada do ICMS monofásico próprio
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  qBCMono?: string;
  /**
   * Valor total do ICMS monofásico próprio
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMono?: string;
  /**
   * Valor total da quantidade tributada do ICMS monofásico sujeito a retenção
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  qBCMonoReten?: string;
  /**
   * Valor total do ICMS monofásico sujeito a retenção
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoReten?: string;
  /**
   * Valor total da quantidade tributada do ICMS monofásico retido anteriormente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  qBCMonoRet?: string;
  /**
   * Valor do ICMS monofásico retido anteriormente
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSMonoRet?: string;
  /**
   * Valor Total dos produtos e serviços
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vProd: string;
  /**
   * Valor Total do Frete
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFrete: string;
  /**
   * Valor Total do Seguro
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vSeg: string;
  /**
   * Valor Total do Desconto
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDesc: string;
  /**
   * Valor Total do II
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vII: string;
  /**
   * Valor Total do IPI
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIPI: string;
  /**
   * Valor Total do IPI devolvido. Deve ser informado quando preenchido o Grupo Tributos Devolvidos na emissão de nota finNFe=4 (devolução) nas operações com não contribuintes do IPI. Corresponde ao total da soma dos campos id: UA04.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIPIDevol: string;
  /**
   * Valor do PIS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS: string;
  /**
   * Valor do COFINS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS: string;
  /**
   * Outras Despesas acessórias
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOutro: string;
  /**
   * Valor Total da NF-e
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vNF: string;
  /**
   * Valor estimado total de impostos federais, estaduais e municipais
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotTrib?: string;
};

/**
 * Totais referentes ao ISSQN
 * xsd: tipo anônimo de TNFe.infNFe.total.ISSQNtot
 */
export type TNFe_infNFe_total_ISSQNtot = {
  /**
   * Valor Total dos Serviços sob não-incidência ou não tributados pelo ICMS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vServ?: string;
  /**
   * Base de Cálculo do ISS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBC?: string;
  /**
   * Valor Total do ISS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vISS?: string;
  /**
   * Valor do PIS sobre serviços
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPIS?: string;
  /**
   * Valor do COFINS sobre serviços
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCOFINS?: string;
  /**
   * Data da prestação do serviço  (AAAA-MM-DD)
   * xsd:TData
   */
  dCompet: string;
  /**
   * Valor dedução para redução da base de cálculo
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDeducao?: string;
  /**
   * Valor outras retenções
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOutro?: string;
  /**
   * Valor desconto incondicionado
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDescIncond?: string;
  /**
   * Valor desconto condicionado
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDescCond?: string;
  /**
   * Valor Total Retenção ISS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vISSRet?: string;
  /** Código do regime especial de tributação */
  cRegTrib?: "1" | "2" | "3" | "4" | "5" | "6";
};

/**
 * Retenção de Tributos Federais
 * xsd: tipo anônimo de TNFe.infNFe.total.retTrib
 */
export type TNFe_infNFe_total_retTrib = {
  /**
   * Valor Retido de PIS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRetPIS?: string;
  /**
   * Valor Retido de COFINS
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRetCOFINS?: string;
  /**
   * Valor Retido de CSLL
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRetCSLL?: string;
  /**
   * Base de Cálculo do IRRF
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCIRRF?: string;
  /**
   * Valor Retido de IRRF
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIRRF?: string;
  /**
   * Base de Cálculo da Retenção da Previdêncica Social
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCRetPrev?: string;
  /**
   * Valor da Retenção da Previdêncica Social
   * xsd:TDec_1302Opc, pattern `0\.[0-9]{1}[1-9]{1}|0\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vRetPrev?: string;
};

/**
 * Grupo de informações de totais do Imposto Seletivo
 * xsd: TISTot
 */
export type TISTot = {
  /**
   * Valor Total do Imposto Seletivo
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIS: string;
};

/**
 * Totalização do IBS de competência da UF
 * xsd: tipo anônimo de TIBSCBSMonoTot.gIBS.gIBSUF
 */
export type TIBSCBSMonoTot_gIBS_gIBSUF = {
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
 * xsd: tipo anônimo de TIBSCBSMonoTot.gIBS.gIBSMun
 */
export type TIBSCBSMonoTot_gIBS_gIBSMun = {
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
 * xsd: tipo anônimo de TIBSCBSMonoTot.gIBS
 */
export type TIBSCBSMonoTot_gIBS = {
  /** Totalização do IBS de competência da UF */
  gIBSUF: TIBSCBSMonoTot_gIBS_gIBSUF;
  /** Totalização do IBS de competência Municipal */
  gIBSMun: TIBSCBSMonoTot_gIBS_gIBSMun;
  /**
   * Valor total do IBS
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBS: string;
  /**
   * Total do Crédito Presumido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPres: string;
  /**
   * Total do Crédito Presumido Condição Suspensiva
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresCondSus: string;
};

/**
 * Totalização da CBS
 * xsd: tipo anônimo de TIBSCBSMonoTot.gCBS
 */
export type TIBSCBSMonoTot_gCBS = {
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
  /**
   * Total do Crédito Presumido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPres: string;
  /**
   * Total do Crédito Presumido Condição Suspensiva
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresCondSus: string;
};

/**
 * Totais da Monofasia
 * Só deverá ser utilizado para DFe modelos 55 e 65
 * xsd: tipo anônimo de TIBSCBSMonoTot.gMono
 */
export type TIBSCBSMonoTot_gMono = {
  /**
   * Valor total do IBS monofásico
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMono: string;
  /**
   * Valor total da CBS monofásica
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMono: string;
  /**
   * Valor total do IBS monofásico sujeito a retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoReten: string;
  /**
   * Valor total da CBS monofásica sujeita a retenção
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoReten: string;
  /**
   * Valor do IBS monofásico retido anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSMonoRet: string;
  /**
   * Valor da CBS monofásica retida anteriormente
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSMonoRet: string;
};

/**
 * Totalização do estorno de crédito
 * xsd: tipo anônimo de TIBSCBSMonoTot.gEstornoCred
 */
export type TIBSCBSMonoTot_gEstornoCred = {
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
 * Grupo de totais da composição do valor do IBS e da CBS para o Simples Nacional
 * xsd: tipo anônimo de TIBSCBSMonoTot.gTribSN
 */
export type TIBSCBSMonoTot_gTribSN = {
  /**
   * Valor Total do IBS para os Optantes do Simples Nacional
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vIBSSN: string;
  /**
   * Valor Total da CBS para os Optantes do Simples Nacional
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCBSSN: string;
};

/**
 * Grupo de informações de totais da CBS/IBS com monofasia
 * xsd: TIBSCBSMonoTot
 */
export type TIBSCBSMonoTot = {
  /**
   * Total Base de Calculo
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCIBSCBS?: string;
  /** Totalização do IBS */
  gIBS?: TIBSCBSMonoTot_gIBS;
  /** Totalização da CBS */
  gCBS?: TIBSCBSMonoTot_gCBS;
  /**
   * Totais da Monofasia
   * Só deverá ser utilizado para DFe modelos 55 e 65
   */
  gMono?: TIBSCBSMonoTot_gMono;
  /** Totalização do estorno de crédito */
  gEstornoCred?: TIBSCBSMonoTot_gEstornoCred;
  /** Grupo de totais da composição do valor do IBS e da CBS para o Simples Nacional */
  gTribSN?: TIBSCBSMonoTot_gTribSN;
};

/**
 * Dados dos totais da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.total
 */
export type TNFe_infNFe_total = {
  /**
   * Valor Total Líquido dos Produtos ou Serviços (sem tributos)
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vProdLiqTot?: string;
  /** Totais referentes ao ICMS */
  ICMSTot: TNFe_infNFe_total_ICMSTot;
  /** Totais referentes ao ISSQN */
  ISSQNtot?: TNFe_infNFe_total_ISSQNtot;
  /** Retenção de Tributos Federais */
  retTrib?: TNFe_infNFe_total_retTrib;
  /** Valores totais da NF com Imposto Seletivo */
  ISTot?: TISTot;
  /** Valores totais da NF com IBS / CBS */
  IBSCBSTot?: TIBSCBSMonoTot;
  /**
   * Valor Total da NF considerando os impostos por fora IBS, CBS e IS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vNFTot?: string;
};

/**
 * Dados do transportador
 * xsd: tipo anônimo de TNFe.infNFe.transp.transporta
 */
export type TNFe_infNFe_transp_transporta = {
  /**
   * Razão Social ou nome do transportador
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome?: string;
  /**
   * Inscrição Estadual (v2.0)
   * xsd:TIeDest, tamanho 0..14, pattern `ISENTO|[0-9]{2,14}`
   */
  IE?: string;
  /**
   * Endereço completo
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xEnder?: string;
  /**
   * Nome do munícipio
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMun?: string;
  /**
   * Sigla da UF
   * xsd:TUf
   */
  UF?: TUf;
} & (
  ({
  /**
   * CNPJ do transportador
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do transportador
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
  | ({ CNPJ?: never; CPF?: never })
);

/**
 * Dados da retenção  ICMS do Transporte
 * xsd: tipo anônimo de TNFe.infNFe.transp.retTransp
 */
export type TNFe_infNFe_transp_retTransp = {
  /**
   * Valor do Serviço
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vServ: string;
  /**
   * BC da Retenção do ICMS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCRet: string;
  /**
   * Alíquota da Retenção
   * xsd:TDec_0302a04, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pICMSRet: string;
  /**
   * Valor do ICMS Retido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vICMSRet: string;
  /**
   * Código Fiscal de Operações e Prestações
   * pattern `[1,2,3,5,6,7]{1}[0-9]{3}`
   */
  CFOP: string;
  /**
   * Código do Município de Ocorrência do Fato Gerador (utilizar a tabela do IBGE)
   * xsd:TCodMunIBGE, pattern `[0-9]{7}`
   */
  cMunFG: string;
};

/**
 * Tipo Dados do Veículo
 * xsd: TVeiculo
 */
export type TVeiculo = {
  /**
   * Placa do veículo (NT2011/004)
   * pattern `[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}`
   */
  placa: string;
  /**
   * Sigla da UF
   * xsd:TUf
   */
  UF?: TUf;
  /**
   * Registro Nacional de Transportador de Carga (ANTT)
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  RNTC?: string;
};

/** xsd: tipo anônimo de TNFe.infNFe.transp.vol.lacres */
export type TNFe_infNFe_transp_vol_lacres = {
  /**
   * Número dos Lacres
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nLacre: string;
};

/**
 * Dados dos volumes
 * xsd: tipo anônimo de TNFe.infNFe.transp.vol
 */
export type TNFe_infNFe_transp_vol = {
  /**
   * Quantidade de volumes transportados
   * pattern `[0-9]{1,15}`
   */
  qVol?: string;
  /**
   * Espécie dos volumes transportados
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  esp?: string;
  /**
   * Marca dos volumes transportados
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  marca?: string;
  /**
   * Numeração dos volumes transportados
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nVol?: string;
  /**
   * Peso líquido (em kg)
   * xsd:TDec_1203, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,11}(\.[0-9]{3})?`
   */
  pesoL?: string;
  /**
   * Peso bruto (em kg)
   * xsd:TDec_1203, pattern `0|0\.[0-9]{3}|[1-9]{1}[0-9]{0,11}(\.[0-9]{3})?`
   */
  pesoB?: string;
  /** ocorre 0..5000 */
  lacres?: TNFe_infNFe_transp_vol_lacres[];
};

/**
 * Dados dos transportes da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.transp
 */
export type TNFe_infNFe_transp = {
  /**
   * Modalidade do frete
   * 0- Contratação do Frete por conta do Remetente (CIF);
   * 1- Contratação do Frete por conta do destinatário/remetente (FOB);
   * 2- Contratação do Frete por conta de terceiros;
   * 3- Transporte próprio por conta do remetente;
   * 4- Transporte próprio por conta do destinatário;
   * 9- Sem Ocorrência de transporte.
   */
  modFrete: "0" | "1" | "2" | "3" | "4" | "9";
  /** Dados do transportador */
  transporta?: TNFe_infNFe_transp_transporta;
  /** Dados da retenção  ICMS do Transporte */
  retTransp?: TNFe_infNFe_transp_retTransp;
  /**
   * Dados dos volumes
   * ocorre 0..5000
   */
  vol?: TNFe_infNFe_transp_vol[];
} & (
  ({
  /** Dados do veículo */
  veicTransp?: TVeiculo;
  /**
   * Dados do reboque/Dolly (v2.0)
   * ocorre 0..5
   */
  reboque?: TVeiculo[];
  vagao?: never; balsa?: never;
})
  | ({
  /**
   * Identificação do vagão (v2.0)
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  vagao?: string;
  veicTransp?: never; reboque?: never; balsa?: never;
})
  | ({
  /**
   * Identificação da balsa (v2.0)
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  balsa?: string;
  veicTransp?: never; reboque?: never; vagao?: never;
})
);

/**
 * Dados da fatura
 * xsd: tipo anônimo de TNFe.infNFe.cobr.fat
 */
export type TNFe_infNFe_cobr_fat = {
  /**
   * Número da fatura
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nFat?: string;
  /**
   * Valor original da fatura
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vOrig?: string;
  /**
   * Valor do desconto da fatura
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDesc?: string;
  /**
   * Valor líquido da fatura
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vLiq?: string;
};

/**
 * Dados das duplicatas NT 2011/004
 * xsd: tipo anônimo de TNFe.infNFe.cobr.dup
 */
export type TNFe_infNFe_cobr_dup = {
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
  vDup: string;
};

/**
 * Dados da cobrança da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.cobr
 */
export type TNFe_infNFe_cobr = {
  /** Dados da fatura */
  fat?: TNFe_infNFe_cobr_fat;
  /**
   * Dados das duplicatas NT 2011/004
   * ocorre 0..120
   */
  dup?: TNFe_infNFe_cobr_dup[];
};

/**
 * Grupo de Cartões, PIX, Boletos e outros Pagamentos Eletrônicos
 * xsd: tipo anônimo de TNFe.infNFe.pag.detPag.card
 */
export type TNFe_infNFe_pag_detPag_card = {
  /**
   * Tipo de Integração do processo de pagamento com o sistema de automação da empresa:
   * 1 - Pagamento integrado com o sistema de automação da empresa (Ex.: equipamento TEF, Comércio Eletrônico, POS Integrado);
   * 2 - Pagamento não integrado com o sistema de automação da empresa (Ex.: equipamento POS Simples).
   */
  tpIntegra: "1" | "2";
  /**
   * CNPJ da instituição de pagamento
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ?: string;
  /**
   * Bandeira da operadora de cartão
   * pattern `[0-9]{2}`
   */
  tBand?: string;
  /**
   * Número de autorização da operação com cartões, PIX, boletos e outros pagamentos eletrônicos
   * xsd:TString, tamanho 1..128, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  cAut?: string;
  /**
   * CNPJ do beneficiário do pagamento
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJReceb?: string;
  /**
   * Identificador do terminal de pagamento
   * xsd:TString, tamanho 1..40, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  idTermPag?: string;
};

/**
 * Grupo de detalhamento da forma de pagamento.
 * xsd: tipo anônimo de TNFe.infNFe.pag.detPag
 */
export type TNFe_infNFe_pag_detPag = {
  /** Indicador da Forma de Pagamento:0-Pagamento à Vista;1-Pagamento à Prazo; */
  indPag?: "0" | "1";
  /**
   * Forma de Pagamento:
   * pattern `[0-9]{2}`
   */
  tPag: string;
  /**
   * Descrição do Meio de Pagamento
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPag?: string;
  /**
   * Valor do Pagamento. Esta tag poderá ser omitida quando a tag tPag=90 (Sem Pagamento), caso contrário deverá ser preenchida.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vPag: string;
  /**
   * Data do Pagamento
   * xsd:TData
   */
  dPag?: string;
  /**
   * CNPJ transacional do pagamento - Preencher informando o CNPJ do estabelecimento onde o pagamento foi processado/transacionado/recebido quando a emissão do documento fiscal ocorrer em estabelecimento distinto
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJPag?: string;
  /**
   * UF do CNPJ do estabelecimento onde o pagamento foi processado/transacionado/recebido.
   * xsd:TUfEmi
   */
  UFPag?: TUfEmi;
  /** Grupo de Cartões, PIX, Boletos e outros Pagamentos Eletrônicos */
  card?: TNFe_infNFe_pag_detPag_card;
};

/**
 * Dados de Pagamento. Obrigatório apenas para (NFC-e) NT 2012/004
 * xsd: tipo anônimo de TNFe.infNFe.pag
 */
export type TNFe_infNFe_pag = {
  /**
   * Grupo de detalhamento da forma de pagamento.
   * ocorre 1..100
   */
  detPag: TNFe_infNFe_pag_detPag[];
  /**
   * Valor do Troco.
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTroco?: string;
};

/**
 * Grupo de Informações do Intermediador da Transação
 * xsd: tipo anônimo de TNFe.infNFe.infIntermed
 */
export type TNFe_infNFe_infIntermed = {
  /**
   * CNPJ do Intermediador da Transação (agenciador, plataforma de delivery, marketplace e similar) de serviços e de negócios.
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Identificador cadastrado no intermediador
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  idCadIntTran: string;
};

/** xsd: tipo anônimo de TPgtoVinc.gPgto */
export type TPgtoVinc_gPgto = {
  /**
   * Número sequencial do pagamento
   * @attribute pattern `[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}`
   */
  nPag: string;
  /**
   * Identificador da transação financeira, de acordo com a transação de pagamento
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
 * Tipo Informações da Vinculação com a Transação de Pagamento
 * xsd: TPgtoVinc
 */
export type TPgtoVinc = {
  /** ocorre 1..99 */
  gPgto: TPgtoVinc_gPgto[];
};

/**
 * Campo de uso livre do contribuinte
 * informar o nome do campo no atributo xCampo
 * e o conteúdo do campo no xTexto
 * xsd: tipo anônimo de TNFe.infNFe.infAdic.obsCont
 */
export type TNFe_infNFe_infAdic_obsCont = {
  /** @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xCampo: string;
  /** xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xTexto: string;
};

/**
 * Campo de uso exclusivo do Fisco
 * informar o nome do campo no atributo xCampo
 * e o conteúdo do campo no xTexto
 * xsd: tipo anônimo de TNFe.infNFe.infAdic.obsFisco
 */
export type TNFe_infNFe_infAdic_obsFisco = {
  /** @attribute xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xCampo: string;
  /** xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}` */
  xTexto: string;
};

/**
 * Grupo de informações do  processo referenciado
 * xsd: tipo anônimo de TNFe.infNFe.infAdic.procRef
 */
export type TNFe_infNFe_infAdic_procRef = {
  /**
   * Indentificador do processo ou ato
   * concessório
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nProc: string;
  /**
   * Origem do processo, informar com:
   * 0 - SEFAZ;
   * 1 - Justiça Federal;
   * 2 - Justiça Estadual;
   * 3 - Secex/RFB;
   * 4 - CONFAZ;
   * 9 - Outros.
   */
  indProc: "0" | "1" | "2" | "3" | "4" | "9";
  /**
   * Tipo do ato concessório
   * Para origem do Processo na SEFAZ (indProc=0), informar o
   * tipo de ato concessório:
   * 08 - Termo de Acordo;
   * 10 - Regime Especial;
   * 12 - Autorização específica;
   * 14 - Ajuste SINIEF;
   * 15 - Convênio ICMS.
   */
  tpAto?: "08" | "10" | "12" | "14" | "15";
};

/**
 * Informações adicionais da NF-e
 * xsd: tipo anônimo de TNFe.infNFe.infAdic
 */
export type TNFe_infNFe_infAdic = {
  /**
   * Informações adicionais de interesse do Fisco (v2.0)
   * xsd:TString, tamanho 1..2000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  infAdFisco?: string;
  /**
   * Informações complementares de interesse do Contribuinte
   * xsd:TString, tamanho 1..5000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  infCpl?: string;
  /**
   * Campo de uso livre do contribuinte
   * informar o nome do campo no atributo xCampo
   * e o conteúdo do campo no xTexto
   * ocorre 0..10
   */
  obsCont?: TNFe_infNFe_infAdic_obsCont[];
  /**
   * Campo de uso exclusivo do Fisco
   * informar o nome do campo no atributo xCampo
   * e o conteúdo do campo no xTexto
   * ocorre 0..10
   */
  obsFisco?: TNFe_infNFe_infAdic_obsFisco[];
  /**
   * Grupo de informações do  processo referenciado
   * ocorre 0..100
   */
  procRef?: TNFe_infNFe_infAdic_procRef[];
};

/**
 * Informações de exportação
 * xsd: tipo anônimo de TNFe.infNFe.exporta
 */
export type TNFe_infNFe_exporta = {
  /**
   * Sigla da UF de Embarque ou de transposição de fronteira
   * xsd:TUfEmi
   */
  UFSaidaPais: TUfEmi;
  /**
   * Local de Embarque ou de transposição de fronteira
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLocExporta: string;
  /**
   * Descrição do local de despacho
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xLocDespacho?: string;
};

/**
 * Informações de compras  (Nota de Empenho, Pedido e Contrato)
 * xsd: tipo anônimo de TNFe.infNFe.compra
 */
export type TNFe_infNFe_compra = {
  /**
   * Informação da Nota de Empenho de compras públicas (NT2011/004)
   * xsd:TString, tamanho 1..22, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNEmp?: string;
  /**
   * Informação do pedido
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xPed?: string;
  /**
   * Informação do contrato
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xCont?: string;
};

/**
 * Fornecimentos diários
 * xsd: tipo anônimo de TNFe.infNFe.cana.forDia
 */
export type TNFe_infNFe_cana_forDia = {
  /**
   * Número do dia
   * @attribute pattern `[1-9]|[1][0-9]|[2][0-9]|[3][0-1]`
   */
  dia: string;
  /**
   * Quantidade em quilogramas - peso líquido
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  qtde: string;
};

/**
 * Deduções - Taxas e Contribuições
 * xsd: tipo anônimo de TNFe.infNFe.cana.deduc
 */
export type TNFe_infNFe_cana_deduc = {
  /**
   * Descrição da Dedução
   * xsd:TString, tamanho 1..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xDed: string;
  /**
   * valor da dedução
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vDed: string;
};

/**
 * Informações de registro aquisições de cana
 * xsd: tipo anônimo de TNFe.infNFe.cana
 */
export type TNFe_infNFe_cana = {
  /**
   * Identificação da safra
   * xsd:TString, tamanho 4..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  safra: string;
  /**
   * Mês e Ano de Referência, formato: MM/AAAA
   * pattern `(0[1-9]|1[0-2])([/][2][0-9][0-9][0-9])`
   */
  ref: string;
  /**
   * Fornecimentos diários
   * ocorre 1..31
   */
  forDia: TNFe_infNFe_cana_forDia[];
  /**
   * Total do mês
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  qTotMes: string;
  /**
   * Total Anterior
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  qTotAnt: string;
  /**
   * Total Geral
   * xsd:TDec_1110v, pattern `0|0\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\.[0-9]{1,10})?`
   */
  qTotGer: string;
  /**
   * Deduções - Taxas e Contribuições
   * ocorre 0..10
   */
  deduc?: TNFe_infNFe_cana_deduc[];
  /**
   * Valor  dos fornecimentos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vFor: string;
  /**
   * Valor Total das Deduções
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vTotDed: string;
  /**
   * Valor Líquido dos fornecimentos
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vLiqFor: string;
};

/**
 * Grupo de informações do responsável técnico pelo sistema de emissão de DF-e
 * xsd: TInfRespTec
 */
export type TInfRespTec = {
  /**
   * CNPJ
   * xsd:TCnpjOpc, tamanho 0..14, pattern `[0-9]{0}|[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJ: string;
  /**
   * Informar o nome da pessoa a ser contatada na empresa desenvolvedora do sistema utilizado na emissão do documento fiscal eletrônico.
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xContato: string;
  /**
   * Informar o e-mail da pessoa a ser contatada na empresa desenvolvedora do sistema.
   * xsd:TString, tamanho 6..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  email: string;
  /**
   * Informar o telefone da pessoa a ser contatada na empresa desenvolvedora do sistema. Preencher com o Código DDD + número do telefone.
   * pattern `[0-9]{6,14}`
   */
  fone: string;
  /**
   * Identificador do CSRT utilizado para montar o hash do CSRT
   * pattern `[0-9]{2}`
   */
  idCSRT?: string;
  /**
   * O hashCSRT é o resultado da função hash (SHA-1 – Base64) do CSRT fornecido pelo fisco mais a Chave de Acesso da NFe.
   * tamanho 20
   */
  hashCSRT?: string;
};

/**
 * Grupo para informações da solicitação da NFF
 * xsd: tipo anônimo de TNFe.infNFe.infSolicNFF
 */
export type TNFe_infNFe_infSolicNFF = {
  /**
   * Solicitação do pedido de emissão da NFF
   * xsd:TString, tamanho 2..5000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xSolic: string;
};

/**
 * Defensivo Agrícola / Agrotóxico
 * xsd: tipo anônimo de TNFe.infNFe.agropecuario.defensivo
 */
export type TNFe_infNFe_agropecuario_defensivo = {
  /**
   * Número do Receituário ou Receita do Defensivo / Agrotóxico
   * xsd:TString, tamanho 1..30, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nReceituario: string;
  /**
   * CPF do Responsável Técnico pelo receituário
   * xsd:TCpf, tamanho 0..11, pattern `[0-9]{11}`
   */
  CPFRespTec: string;
};

/**
 * Guias De Trânsito de produtos agropecurários animais, vegetais e de origem florestal.
 * xsd: tipo anônimo de TNFe.infNFe.agropecuario.guiaTransito
 */
export type TNFe_infNFe_agropecuario_guiaTransito = {
  /** Tipo da Guia: 1 - GTA; 2 - TTA; 3 - DTA; 4 - ATV; 5 - PTV; 6 - GTV; 7 - Guia Florestal (DOF, SisFlora - PA e MT, SIAM - MG) */
  tpGuia: "1" | "2" | "3" | "4" | "5" | "6" | "7";
  /** xsd:TUfEmi */
  UFGuia: TUfEmi;
  /**
   * Série da Guia
   * xsd:TString, tamanho 1..9, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  serieGuia?: string;
  /**
   * Número da Guia
   * pattern `[0-9]{1,9}`
   */
  nGuia: string;
};

/**
 * Produtos Agropecurários Animais, Vegetais e Florestais
 * xsd: tipo anônimo de TNFe.infNFe.agropecuario
 */
export type TNFe_infNFe_agropecuario = {

} & (
  ({
  /**
   * Defensivo Agrícola / Agrotóxico
   * ocorre 1..20
   */
  defensivo: TNFe_infNFe_agropecuario_defensivo[];
  guiaTransito?: never;
})
  | ({
  /** Guias De Trânsito de produtos agropecurários animais, vegetais e de origem florestal. */
  guiaTransito: TNFe_infNFe_agropecuario_guiaTransito;
  defensivo?: never;
})
);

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
 * xsd: tipo anônimo de TNFe.infNFe.infPAA.PAASignature
 */
export type TNFe_infNFe_infPAA_PAASignature = {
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
 * xsd: tipo anônimo de TNFe.infNFe.infPAA
 */
export type TNFe_infNFe_infPAA = {
  /**
   * CNPJ do Provedor de Assinatura e Autorização
   * xsd:TCnpj, tamanho 0..14, pattern `[0-9A-Z]{12}[0-9]{2}`
   */
  CNPJPAA: string;
  /** Assinatura RSA do Emitente para DFe gerados por PAA */
  PAASignature: TNFe_infNFe_infPAA_PAASignature;
};

/**
 * Informações da Nota Fiscal eletrônica
 * xsd: tipo anônimo de TNFe.infNFe
 */
export type TNFe_infNFe = {
  /**
   * Versão do leiaute (v4.00)
   * @attribute xsd:TVerNFe, pattern `4\.00`
   */
  versao: string;
  /**
   * PL_005d - 11/08/09 - validação do Id
   * @attribute pattern `NFe[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  Id: string;
  /** identificação da NF-e */
  ide: TNFe_infNFe_ide;
  /** Identificação do emitente */
  emit: TNFe_infNFe_emit;
  /** Emissão de avulsa, informar os dados do Fisco emitente */
  avulsa?: TNFe_infNFe_avulsa;
  /** Identificação do Destinatário */
  dest?: TNFe_infNFe_dest;
  /** Identificação do Local de Retirada (informar apenas quando for diferente do endereço do remetente) */
  retirada?: TLocal;
  /** Identificação do Local de Entrega (informar apenas quando for diferente do endereço do destinatário) */
  entrega?: TLocal;
  /**
   * Pessoas autorizadas para o download do XML da NF-e
   * ocorre 0..10
   */
  autXML?: TNFe_infNFe_autXML[];
  /**
   * Dados dos detalhes da NF-e
   * ocorre 1..990
   */
  det: TNFe_infNFe_det[];
  /** Dados dos totais da NF-e */
  total: TNFe_infNFe_total;
  /** Dados dos transportes da NF-e */
  transp: TNFe_infNFe_transp;
  /** Dados da cobrança da NF-e */
  cobr?: TNFe_infNFe_cobr;
  /** Dados de Pagamento. Obrigatório apenas para (NFC-e) NT 2012/004 */
  pag: TNFe_infNFe_pag;
  /** Grupo de Informações do Intermediador da Transação */
  infIntermed?: TNFe_infNFe_infIntermed;
  /** Informações da Vinculação com a Transação de Pagamento */
  gPgtoVinc?: TPgtoVinc;
  /** Informações adicionais da NF-e */
  infAdic?: TNFe_infNFe_infAdic;
  /** Informações de exportação */
  exporta?: TNFe_infNFe_exporta;
  /** Informações de compras  (Nota de Empenho, Pedido e Contrato) */
  compra?: TNFe_infNFe_compra;
  /** Informações de registro aquisições de cana */
  cana?: TNFe_infNFe_cana;
  /** Informações do Responsável Técnico pela emissão do DF-e */
  infRespTec?: TInfRespTec;
  /** Grupo para informações da solicitação da NFF */
  infSolicNFF?: TNFe_infNFe_infSolicNFF;
  /** Produtos Agropecurários Animais, Vegetais e Florestais */
  agropecuario?: TNFe_infNFe_agropecuario;
  /** Grupo de Informação do Provedor de Assinatura e Autorização */
  infPAA?: TNFe_infNFe_infPAA;
};

/**
 * Informações suplementares Nota Fiscal
 * xsd: tipo anônimo de TNFe.infNFeSupl
 */
export type TNFe_infNFeSupl = {
  /**
   * Texto com o QR-Code impresso no DANFE NFC-e
   * tamanho 60..1000
   */
  qrCode: string;
  /**
   * Informar a URL da "Consulta por chave de acesso da NFC-e". A mesma URL que deve estar informada no DANFE NFC-e para consulta por chave de acesso.
   * xsd:TString, tamanho 21..85, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  urlChave: string;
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
 * Tipo Nota Fiscal Eletrônica
 * xsd: TNFe
 */
export type TNFe = {
  /** Informações da Nota Fiscal eletrônica */
  infNFe: TNFe_infNFe;
  /** Informações suplementares Nota Fiscal */
  infNFeSupl?: TNFe_infNFeSupl;
  Signature: SignatureType;
};

/**
 * Dados do protocolo de status
 * xsd: tipo anônimo de TProtNFe.infProt
 */
export type TProtNFe_infProt = {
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
   * Versão do Aplicativo que processou a NF-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Chaves de acesso da NF-e, compostas por: UF do emitente, AAMM da emissão da NFe, CNPJ do emitente, modelo, série e número da NF-e e código numérico+DV.
   * xsd:TChNFe, tamanho 0..44, pattern `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`
   */
  chNFe: string;
  /**
   * Data e hora de processamento, no formato AAAA-MM-DDTHH:MM:SSTZD. Deve ser preenchida com data e hora da gravação no Banco em caso de Confirmação. Em caso de Rejeição, com data e hora do recebimento do Lote de NF-e enviado.
   * xsd:TDateTimeUTC
   */
  dhRecbto: string;
  /**
   * Número do Protocolo de Status da NF-e. 1 posição (1 – Secretaria de Fazenda Estadual 2 – Receita Federal); 2 - códiga da UF - 2 posições ano; 10 seqüencial no ano.
   * xsd:TProt, tamanho 0..17, pattern `[0-9]{15}|[0-9]{17}`
   */
  nProt?: string;
  /**
   * Digest Value da NF-e processada. Utilizado para conferir a integridade da NF-e original.
   * xsd:DigestValueType
   */
  digVal?: string;
  /**
   * Código do status da mensagem enviada.
   * xsd:TStat, tamanho 0..4, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do serviço solicitado.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * Código da Mensagem.
   * pattern `[0-9]{1,4}`
   * ocorre 1..1
   */
  cMsg?: string[];
  /**
   * Mensagem da SEFAZ para o emissor.
   * xsd:TString, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   * ocorre 1..1
   */
  xMsg?: string[];
};

/**
 * Tipo Protocolo de status resultado do processamento da NF-e
 * xsd: TProtNFe
 */
export type TProtNFe = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  /** Dados do protocolo de status */
  infProt: TProtNFe_infProt;
  Signature?: SignatureType;
};

/**
 * Tipo da NF-e processada
 * xsd: TNfeProc
 */
export type TNfeProc = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  NFe: TNFe;
  protNFe: TProtNFe;
};

/**
 * Tipo Pedido de Concessão de Autorização da Nota Fiscal Eletrônica
 * xsd: TEnviNFe
 */
export type TEnviNFe = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  /** xsd:TIdLote, pattern `[0-9]{1,15}` */
  idLote: string;
  /** Indicador de processamento síncrono. 0=NÃO; 1=SIM=Síncrono */
  indSinc: "0" | "1";
  /** ocorre 1..50 */
  NFe: TNFe[];
};

/**
 * Dados do Recibo do Lote
 * xsd: tipo anônimo de TRetEnviNFe.infRec
 */
export type TRetEnviNFe_infRec = {
  /**
   * Número do Recibo
   * xsd:TRec, tamanho 0..15, pattern `[0-9]{15}`
   */
  nRec: string;
  /**
   * Tempo médio de resposta do serviço (em segundos) dos últimos 5 minutos
   * xsd:TMed, pattern `[0-9]{1,4}`
   */
  tMed: string;
};

/**
 * Tipo Retorno do Pedido de Autorização da Nota Fiscal Eletrônica
 * xsd: TRetEnviNFe
 */
export type TRetEnviNFe = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que recebeu o Lote.
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Código do status da mensagem enviada.
   * xsd:TStat, tamanho 0..4, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do serviço solicitado.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * código da UF de atendimento
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Data e hora do recebimento, no formato AAAA-MM-DDTHH:MM:SSTZD
   * xsd:TDateTimeUTC
   */
  dhRecbto: string;
} & (
  ({
  /** Dados do Recibo do Lote */
  infRec?: TRetEnviNFe_infRec;
  protNFe?: never;
})
  | ({
  /** Protocolo de status resultado do processamento sincrono da NFC-e */
  protNFe?: TProtNFe;
  infRec?: never;
})
);

/**
 * Tipo Pedido de Consulta do Recido do Lote de Notas Fiscais Eletrônicas
 * xsd: TConsReciNFe
 */
export type TConsReciNFe = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Número do Recibo
   * xsd:TRec, tamanho 0..15, pattern `[0-9]{15}`
   */
  nRec: string;
};

/**
 * Tipo Retorno do Pedido de  Consulta do Recido do Lote de Notas Fiscais Eletrônicas
 * xsd: TRetConsReciNFe
 */
export type TRetConsReciNFe = {
  /** @attribute xsd:TVerNFe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que processou a NF-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Número do Recibo Consultado
   * xsd:TRec, tamanho 0..15, pattern `[0-9]{15}`
   */
  nRec: string;
  /**
   * Código do status da mensagem enviada.
   * xsd:TStat, tamanho 0..4, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do serviço solicitado.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * código da UF de atendimento
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Data e hora de processamento, no formato AAAA-MM-DDTHH:MM:SSTZD. Em caso de Rejeição, com data e hora do recebimento do Lote de NF-e enviado.
   * xsd:TDateTimeUTC
   */
  dhRecbto: string;
  /**
   * Código da Mensagem (v2.0)
   * alterado para tamanho variavel 1-4. (NT2011/004)
   * pattern `[0-9]{1,4}`
   */
  cMsg?: string;
  /**
   * Mensagem da SEFAZ para o emissor. (v2.0)
   * xsd:TString, tamanho 1..200, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMsg?: string;
  /**
   * Protocolo de status resultado do processamento da NF-e
   * ocorre 0..50
   */
  protNFe?: TProtNFe[];
};


// ---------- descritores de tipo simples ----------
const st_TVerNFe: SimpleType = { b: "string", p: [["4\\.00"]], nm: "TVerNFe" };
const st$0: SimpleType = { b: "ID", p: [["NFe[0-9]{6}[0-9A-Z]{12}[0-9]{26}"]] };
const st_TCodUfIBGE: SimpleType = { b: "string", e: ["11","12","13","14","15","16","17","21","22","23","24","25","26","27","28","29","31","32","33","35","41","42","43","50","51","52","53"], nm: "TCodUfIBGE" };
const st$1: SimpleType = { b: "string", p: [["[0-9]{8}"]] };
const st$2: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 60, nm: "TString" };
const st_TMod: SimpleType = { b: "string", e: ["55","65"], nm: "TMod" };
const st_TSerie: SimpleType = { b: "string", p: [["0|[1-9]{1}[0-9]{0,2}"]], nm: "TSerie" };
const st_TNF: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,8}"]], nm: "TNF" };
const st_TDateTimeUTC: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))T(20|21|22|23|[0-1]\\d):[0-5]\\d:[0-5]\\d([\\-,\\+](0[0-9]|10|11):00|([\\+](12):00))"]], nm: "TDateTimeUTC" };
const st_TData: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TData" };
const st$3: SimpleType = { b: "string", e: ["0","1"] };
const st$4: SimpleType = { b: "string", e: ["1","2","3"] };
const st_TCodMunIBGE: SimpleType = { b: "string", p: [["[0-9]{7}"]], nm: "TCodMunIBGE" };
const st$5: SimpleType = { b: "string", e: ["0","1","2","3","4","5","6"] };
const st$6: SimpleType = { b: "string", e: ["1","2","3","4","5","6","7","9"] };
const st$7: SimpleType = { b: "string", p: [["[0-9]{1}"]] };
const st_TAmb: SimpleType = { b: "string", e: ["1","2"], nm: "TAmb" };
const st_TFinNFe: SimpleType = { b: "string", e: ["1","2","3","4","5","6"], nm: "TFinNFe" };
const st_TTpNFDebito: SimpleType = { b: "string", e: ["01","02","03","04","05","06","07","08","09"], nm: "TTpNFDebito" };
const st_TTpNFCredito: SimpleType = { b: "string", e: ["01","02","03","04","05","06"], nm: "TTpNFCredito" };
const st$8: SimpleType = { b: "string", e: ["0","1","2","3","4","5","9"] };
const st$9: SimpleType = { b: "string", p: [["[0-9]{6}"]] };
const st_TProcEmi: SimpleType = { b: "string", e: ["0","1","2","3","4"], nm: "TProcEmi" };
const st$10: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TString" };
const st$11: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 256, nm: "TString" };
const st_TChNFe: SimpleType = { b: "string", p: [["[0-9]{6}[0-9A-Z]{12}[0-9]{26}"]], mx: 44, nm: "TChNFe" };
const st$12: SimpleType = { b: "string", p: [["[0-9]{2}[0]{1}[1-9]{1}|[0-9]{2}[1]{1}[0-2]{1}"]] };
const st_TCnpj: SimpleType = { b: "string", p: [["[0-9A-Z]{12}[0-9]{2}"]], mx: 14, nm: "TCnpj" };
const st$13: SimpleType = { b: "string", e: ["01","02"] };
const st_TCpf: SimpleType = { b: "string", p: [["[0-9]{11}"]], mx: 11, nm: "TCpf" };
const st_TIeDest: SimpleType = { b: "string", p: [["ISENTO|[0-9]{2,14}"]], mx: 14, nm: "TIeDest" };
const st$14: SimpleType = { b: "string", e: ["01","04"] };
const st$15: SimpleType = { b: "string", e: ["2B","2C","2D"] };
const st$16: SimpleType = { b: "string", p: [["[0-9]{1,3}"]] };
const st$17: SimpleType = { b: "string", p: [["[0-9]{1,6}"]] };
const st_TEnteGov: SimpleType = { b: "string", e: ["1","2","3","4","5","6"], nm: "TEnteGov" };
const st_TDec_0302_04RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302_04RTC" };
const st_TOperCompraGov: SimpleType = { b: "string", e: ["1","2","3","4"], nm: "TOperCompraGov" };
const st_TChDFeRTC: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFeRTC" };
const st$18: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 60, nm: "TString" };
const st_TUfEmi: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"], nm: "TUfEmi" };
const st$19: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["1058"], nm: "TString" };
const st$20: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["Brasil","BRASIL"], nm: "TString" };
const st$21: SimpleType = { b: "string", p: [["[0-9]{6,14}"]] };
const st_TIe: SimpleType = { b: "string", p: [["[0-9]{2,14}|ISENTO"]], mx: 14, nm: "TIe" };
const st_TIeST: SimpleType = { b: "string", p: [["[0-9]{2,14}"]], mx: 14, nm: "TIeST" };
const st$22: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 15, nm: "TString" };
const st$23: SimpleType = { b: "string", p: [["[0-9]{7}"]] };
const st$24: SimpleType = { b: "string", e: ["1","2","3","4"] };
const st$25: SimpleType = { b: "string", p: [["[0-9]{8,9}"]] };
const st_TcIndOpCN: SimpleType = { b: "string", e: ["1","2","3","4","5"], nm: "TcIndOpCN" };
const st_TDec_1302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302" };
const st$26: SimpleType = { b: "string", p: [["([!-ÿ]{0}|[!-ÿ]{5,20})?"]] };
const st_TUf: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX"], nm: "TUf" };
const st$27: SimpleType = { b: "string", p: [["[0-9]{1,4}"]] };
const st$28: SimpleType = { b: "string", e: ["1","2","9"] };
const st_TIeDestNaoIsento: SimpleType = { b: "string", p: [["[0-9]{2,14}"]], mx: 14, nm: "TIeDestNaoIsento" };
const st$29: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], l: 12, nm: "TString" };
const st_TCnpjOpc: SimpleType = { b: "string", p: [["[0-9]{0}|[0-9A-Z]{12}[0-9]{2}"]], mx: 14, nm: "TCnpjOpc" };
const st$30: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,1}|[1-8]{1}[0-9]{2}|[9]{1}[0-8]{1}[0-9]{1}|[9]{1}[9]{1}[0]{1}"]] };
const st$31: SimpleType = { b: "string", p: [["SEM GTIN|[0-9]{0}|[0-9]{8}|[0-9]{12,14}"]] };
const st$32: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 3, mx: 30, nm: "TString" };
const st$33: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 120, nm: "TString" };
const st$34: SimpleType = { b: "string", p: [["[0-9]{2}|[0-9]{8}"]] };
const st$35: SimpleType = { b: "string", p: [["[A-Z]{2}[0-9]{4}"]] };
const st$36: SimpleType = { b: "string", e: ["S","N"] };
const st$37: SimpleType = { b: "string", p: [["([!-ÿ]{8}|[!-ÿ]{10}|SEM CBENEF)?"]] };
const st$38: SimpleType = { b: "string", p: [["[!-ÿ]{8}|[!-ÿ]{10}"]] };
const st_TDec_0302a04: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302a04" };
const st_TTpCredPresIBSZFM: SimpleType = { b: "string", e: ["0","1","2","3","4"], nm: "TTpCredPresIBSZFM" };
const st$39: SimpleType = { b: "string", p: [["[0-9]{2,3}"]] };
const st$40: SimpleType = { b: "string", p: [["20[0-9]{13}"]] };
const st$41: SimpleType = { b: "string", p: [["[1,2,3,5,6,7]{1}[0-9]{3}"]] };
const st$42: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 6, nm: "TString" };
const st_TDec_1104v: SimpleType = { b: "string", p: [["0|0\\.[0-9]{1,4}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{1,4})?"]], nm: "TDec_1104v" };
const st_TDec_1110v: SimpleType = { b: "string", p: [["0|0\\.[0-9]{1,10}|[1-9]{1}[0-9]{0,10}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{1,10})?"]], nm: "TDec_1110v" };
const st_TDec_1302Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{1}[1-9]{1}|0\\.[1-9]{1}[0-9]{1}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302Opc" };
const st$43: SimpleType = { b: "string", e: ["01","02","03","04","90"] };
const st$44: SimpleType = { b: "string", e: ["1","2","3","4","5","6","7","8","9","10","11","12","13"] };
const st$45: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,2}"]] };
const st$46: SimpleType = { b: "string", p: [["[1-9]{1}[0-9]{0,4}"]] };
const st$47: SimpleType = { b: "string", p: [["[0-9]{0,12}"]] };
const st_TGuid: SimpleType = { b: "string", p: [["[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}"]], nm: "TGuid" };
const st_TDec_0803v: SimpleType = { b: "string", p: [["0|0\\.[0-9]{3}|[1-9]{1}[0-9]{0,7}(\\.[0-9]{1,3})?"]], nm: "TDec_0803v" };
const st$48: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], l: 14, nm: "TString" };
const st$49: SimpleType = { b: "string", p: [["[0-9]{1,5}"]] };
const st$50: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 8, nm: "TString" };
const st$51: SimpleType = { b: "string", e: ["0","1","2","3"] };
const st$52: SimpleType = { b: "string", p: [["[A-Z0-9]+"]], l: 17 };
const st$53: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 4, nm: "TString" };
const st$54: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 40, nm: "TString" };
const st$55: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 9, nm: "TString" };
const st$56: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2, nm: "TString" };
const st$57: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 21, nm: "TString" };
const st$58: SimpleType = { b: "string", p: [["[0-9]{4}"]] };
const st$59: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], l: 1, nm: "TString" };
const st$60: SimpleType = { b: "string", p: [["[0-9]{1,2}"]] };
const st$61: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], e: ["R","N"], l: 1, nm: "TString" };
const st$62: SimpleType = { b: "string", p: [["[0-9]{1,2}"]], mn: 1, mx: 2 };
const st$63: SimpleType = { b: "string", p: [["[0-9]{1,3}"]], mn: 1, mx: 3 };
const st$64: SimpleType = { b: "string", e: ["0","1","2","3","4","9"] };
const st$65: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[0-9]{11}|[0-9]{13}|ISENTO"]], nm: "TString" };
const st$66: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TString" };
const st$67: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 256, nm: "TString" };
const st$68: SimpleType = { b: "string", p: [["[0-9]{9}"]] };
const st$69: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 95, nm: "TString" };
const st_TDec_0302a04Max100: SimpleType = { b: "string", p: [["0(\\.[0-9]{2,4})?|[1-9]{1}[0-9]{0,1}(\\.[0-9]{2,4})?|100(\\.0{2,4})?"]], nm: "TDec_0302a04Max100" };
const st$70: SimpleType = { b: "string", p: [["[0-9]{1,21}"]] };
const st_TDec_1204temperatura: SimpleType = { b: "string", p: [["0\\.[1-9]{1}[0-9]{3}|0\\.[0-9]{3}[1-9]{1}|0\\.[0-9]{2}[1-9]{1}[0-9]{1}|0\\.[0-9]{1}[1-9]{1}[0-9]{2}|[1-9]{1}[0-9]{0,11}(\\.[0-9]{4})?"]], nm: "TDec_1204temperatura" };
const st_TDec_1204v: SimpleType = { b: "string", p: [["0|0\\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\\.[0-9]{1,4})?"]], nm: "TDec_1204v" };
const st_TDec_1104: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104" };
const st_TDec_1203: SimpleType = { b: "string", p: [["0|0\\.[0-9]{3}|[1-9]{1}[0-9]{0,11}(\\.[0-9]{3})?"]], nm: "TDec_1203" };
const st_TDec_03v00a04Max100Opc: SimpleType = { b: "string", p: [["0(\\.[1-9][0-9]{0,3})|0(\\.[0][1-9][0-9]{0,2})|0(\\.[0][0][1-9][0-9]{0,1})|0(\\.[0][0][0][1-9])|100(\\.[0]{1,4})?|[1-9]{1}[0-9]{0,1}(\\.[0-9]{1,4})?"]], nm: "TDec_03v00a04Max100Opc" };
const st$71: SimpleType = { b: "string", p: [["[0-9]{20}"]], mx: 20 };
const st$72: SimpleType = { b: "string", e: ["01","02","03","04","05","90","91","99"] };
const st$73: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 50, nm: "TString" };
const st_Torig: SimpleType = { b: "string", e: ["0","1","2","3","4","5","6","7","8"], nm: "Torig" };
const st$74: SimpleType = { b: "string", e: ["00"] };
const st_TDec_0302a04Opc: SimpleType = { b: "string", p: [["0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302a04Opc" };
const st$75: SimpleType = { b: "string", e: ["02"] };
const st$76: SimpleType = { b: "string", e: ["10"] };
const st$77: SimpleType = { b: "string", e: ["3","9","12"] };
const st$78: SimpleType = { b: "string", e: ["15"] };
const st_TDec_0302Max100: SimpleType = { b: "string", p: [["0(\\.[0-9]{2})?|100(\\.00)?|[1-9]{1}[0-9]{0,1}(\\.[0-9]{2})?"]], nm: "TDec_0302Max100" };
const st$79: SimpleType = { b: "string", e: ["1","9"] };
const st$80: SimpleType = { b: "string", e: ["20"] };
const st$81: SimpleType = { b: "string", e: ["3","9","10","11","12"] };
const st$82: SimpleType = { b: "string", e: ["30"] };
const st$83: SimpleType = { b: "string", e: ["6","7","9"] };
const st$84: SimpleType = { b: "string", e: ["40","41","50"] };
const st$85: SimpleType = { b: "string", e: ["1","3","4","5","6","7","8","9","10","11","16","90"] };
const st$86: SimpleType = { b: "string", e: ["51"] };
const st$87: SimpleType = { b: "string", e: ["53"] };
const st$88: SimpleType = { b: "string", e: ["60"] };
const st$89: SimpleType = { b: "string", e: ["61"] };
const st$90: SimpleType = { b: "string", e: ["70"] };
const st$91: SimpleType = { b: "string", e: ["90"] };
const st$92: SimpleType = { b: "string", e: ["10","20","90"] };
const st$93: SimpleType = { b: "string", e: ["9","10","11"] };
const st$94: SimpleType = { b: "string", e: ["41","60"] };
const st$95: SimpleType = { b: "string", e: ["101"] };
const st$96: SimpleType = { b: "string", e: ["102","103","300","400"] };
const st$97: SimpleType = { b: "string", e: ["201"] };
const st$98: SimpleType = { b: "string", e: ["202","203"] };
const st$99: SimpleType = { b: "string", e: ["500"] };
const st$100: SimpleType = { b: "string", e: ["900"] };
const st$101: SimpleType = { b: "string", p: [["[0-9]{1,12}"]] };
const st$102: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 3, nm: "TString" };
const st$103: SimpleType = { b: "string", e: ["00","49","50","99"] };
const st$104: SimpleType = { b: "string", e: ["01","02","03","04","05","51","52","53","54","55"] };
const st_TCListServ: SimpleType = { b: "string", p: [["[0-9]{2}.[0-9]{2}"]], nm: "TCListServ" };
const st$105: SimpleType = { b: "string", e: ["1","2","3","4","5","6","7"] };
const st$106: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 30, nm: "TString" };
const st$107: SimpleType = { b: "string", e: ["1","2"] };
const st$108: SimpleType = { b: "string", e: ["03"] };
const st$109: SimpleType = { b: "string", e: ["04","05","06","07","08","09"] };
const st$110: SimpleType = { b: "string", e: ["49","50","51","52","53","54","55","56","60","61","62","63","64","65","66","67","70","71","72","73","74","75","98","99"] };
const st_TDec_1204: SimpleType = { b: "string", p: [["0|0\\.[0-9]{1,4}|[1-9]{1}[0-9]{0,11}|[1-9]{1}[0-9]{0,11}(\\.[0-9]{4})?"]], nm: "TDec_1204" };
const st$111: SimpleType = { b: "string", e: ["4.00","7.00","12.00"] };
const st_TCST: SimpleType = { b: "string", p: [["\\d{3}"]], nm: "TCST" };
const st_TcClassTrib: SimpleType = { b: "string", p: [["\\d{6}"]], nm: "TcClassTrib" };
const st_TDec1302RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec1302RTC" };
const st$112: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 6, nm: "TStringRTC" };
const st_TDec_1104OpRTC: SimpleType = { b: "string", p: [["0\\.[1-9]{1}[0-9]{3}|0\\.[0-9]{3}[1-9]{1}|0\\.[0-9]{2}[1-9]{1}[0-9]{1}|0\\.[0-9]{1}[1-9]{1}[0-9]{2}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104OpRTC" };
const st_TIndDoacao: SimpleType = { b: "string", e: ["1"], nm: "TIndDoacao" };
const st$113: SimpleType = { b: "string", e: ["1"] };
const st$114: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 8, mx: 12, nm: "TStringRTC" };
const st_TDec1104RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec1104RTC" };
const st_TCompetApur: SimpleType = { b: "gYearMonth", mi: "2025-01", nm: "TCompetApur" };
const st_TDataRTC: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TDataRTC" };
const st_TcCredPres: SimpleType = { b: "string", p: [["\\d{2}"]], nm: "TcCredPres" };
const st$115: SimpleType = { b: "string", e: ["Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico: I - já ter efetuado o pagamento integral do valor da operação ao fornecedor, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II - estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais.","Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico: I - ja ter efetuado o pagamento integral do valor da operacao ao fornecedor, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II - estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais."] };
const st$116: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 500, nm: "TString" };
const st$117: SimpleType = { b: "string", e: ["1","2","3","4","5","6"] };
const st$118: SimpleType = { b: "string", p: [["[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}"]] };
const st$119: SimpleType = { b: "string", p: [["[0-9]{1,15}"]] };
const st$120: SimpleType = { b: "string", p: [["[0-9]{2}"]] };
const st$121: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 128, nm: "TString" };
const st$122: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 35, nm: "TStringRTC" };
const st_TCnpjRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjRTC" };
const st_TCnpjBaseRTC: SimpleType = { b: "string", p: [["[A-Z0-9]{8}"]], nm: "TCnpjBaseRTC" };
const st$123: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 2000, nm: "TString" };
const st$124: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 5000, nm: "TString" };
const st$125: SimpleType = { b: "string", e: ["08","10","12","14","15"] };
const st$126: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 22, nm: "TString" };
const st$127: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 4, mx: 9, nm: "TString" };
const st$128: SimpleType = { b: "string", p: [["(0[1-9]|1[0-2])([/][2][0-9][0-9][0-9])"]] };
const st$129: SimpleType = { b: "string", p: [["[1-9]|[1][0-9]|[2][0-9]|[3][0-1]"]] };
const st$130: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 6, mx: 60, nm: "TString" };
const st$131: SimpleType = { b: "base64Binary", l: 20 };
const st$132: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 5000, nm: "TString" };
const st$133: SimpleType = { b: "string", p: [["[0-9]{1,9}"]] };
const st$134: SimpleType = { b: "base64Binary" };
const st$135: SimpleType = { b: "string", p: [["((HTTPS?|https?)://.*\\?chNFe=[0-9]{6}[0-9A-Z]{12}[0-9]{26}&nVersao=100&tpAmb=[1-2](&cDest=([A-Za-z0-9.:+-/)(]{0}|[A-Za-z0-9.:+-/)(]{5,20})?)?&dhEmi=[A-Fa-f0-9]{50}&vNF=(0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?)&vICMS=(0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?)&digVal=[A-Fa-f0-9]{56}&cIdToken=[0-9]{6}&cHashQRCode=[A-Fa-f0-9]{40})","((HTTPS?|https?)://.*\\?p=([0-9]{6}[0-9A-Z]{12}[0-9]{16}(1|3|4)[0-9]{9})\\|[2]\\|[1-2]\\|(0|[1-9]{1}([0-9]{1,5})?)\\|[A-Fa-f0-9]{40})","((HTTPS?|https?)://.*\\?p=([0-9]{6}[0-9A-Z]{12}[0-9]{16}9[0-9]{9})\\|[2]\\|[1-2]\\|([0]{1}[1-9]{1}|[1-2]{1}[0-9]{1}|[3]{1}[0-1]{1})\\|(0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?)\\|[A-Fa-f0-9]{56}\\|(0|[1-9]{1}([0-9]{1,5})?)\\|[A-Fa-f0-9]{40})","((HTTPS?|https?)://.*\\?p=([0-9]{6}[0-9A-Z]{12}[0-9]{16}(1|3|4)[0-9]{9})\\|[3]\\|[1-2])","((HTTPS?|https?)://.*\\?p=([0-9]{6}[0-9A-Z]{12}[0-9]{16}(9)[0-9]{9})\\|[3]\\|[1-2]\\|([0]{1}[1-9]{1}|[1-2]{1}[0-9]{1}|[3]{1}[0-1]{1})\\|(0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?)\\|((1|2|3)?)\\|((([0-9A-Z]{12}[0-9]{2})|([0-9]{11}))?)\\|([a-zA-Z0-9+/]+[=]{0,2}))"]], mn: 60, mx: 1000 };
const st$136: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 21, mx: 85, nm: "TString" };
const st$137: SimpleType = { b: "ID" };
const st$138: SimpleType = { b: "anyURI" };
const st$139: SimpleType = { b: "anyURI", mn: 2 };
const st_TTransformURI: SimpleType = { b: "anyURI", e: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature","http://www.w3.org/TR/2001/REC-xml-c14n-20010315"], nm: "TTransformURI" };
const st$140: SimpleType = { b: "string" };
const st_DigestValueType: SimpleType = { b: "base64Binary", nm: "DigestValueType" };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st_TProt: SimpleType = { b: "string", p: [["[0-9]{15}|[0-9]{17}"]], mx: 17, nm: "TProt" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], mx: 4, nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };
const st_TIdLote: SimpleType = { b: "string", p: [["[0-9]{1,15}"]], nm: "TIdLote" };
const st_TRec: SimpleType = { b: "string", p: [["[0-9]{15}"]], mx: 15, nm: "TRec" };
const st_TMed: SimpleType = { b: "string", p: [["[0-9]{1,4}"]], nm: "TMed" };
const st$141: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 200, nm: "TString" };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const TNFe_infNFe_ide_NFref_refNF: ComplexType<TNFe_infNFe_ide_NFref_refNF> = { id: "TNFe.infNFe.ide.NFref.refNF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "AAMM", t: st$12 }, { e: "CNPJ", t: st_TCnpj }, { e: "mod", t: st$13 }, { e: "serie", t: st_TSerie }, { e: "nNF", t: st_TNF }] } };
export const TNFe_infNFe_ide_NFref_refNFP: ComplexType<TNFe_infNFe_ide_NFref_refNFP> = { id: "TNFe.infNFe.ide.NFref.refNFP", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "AAMM", t: st$12 }, { g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st_TIeDest }, { e: "mod", t: st$14 }, { e: "serie", t: st_TSerie }, { e: "nNF", t: st_TNF }] } };
export const TNFe_infNFe_ide_NFref_refECF: ComplexType<TNFe_infNFe_ide_NFref_refECF> = { id: "TNFe.infNFe.ide.NFref.refECF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "mod", t: st$15 }, { e: "nECF", t: st$16 }, { e: "nCOO", t: st$17 }] } };
export const TNFe_infNFe_ide_NFref: ComplexType<TNFe_infNFe_ide_NFref> = { id: "TNFe.infNFe.ide.NFref", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "refNFe", t: st_TChNFe }, { e: "refNFeSig", t: st_TChNFe }, { e: "refNF", t: TNFe_infNFe_ide_NFref_refNF }, { e: "refNFP", t: TNFe_infNFe_ide_NFref_refNFP }, { e: "refCTe", t: st_TChNFe }, { e: "refECF", t: TNFe_infNFe_ide_NFref_refECF }] } };
export const TCompraGov: ComplexType<TCompraGov> = { id: "TCompraGov", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpEnteGov", t: st_TEnteGov }, { e: "pRedutor", t: st_TDec_0302_04RTC }, { e: "tpOperGov", t: st_TOperCompraGov }, { e: "refDFeAnt", t: st_TChDFeRTC, n: 0, x: 99 }] } };
export const TNFe_infNFe_ide_gPagAntecipado: ComplexType<TNFe_infNFe_ide_gPagAntecipado> = { id: "TNFe.infNFe.ide.gPagAntecipado", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "refNFe", t: st_TChNFe, x: 99 }] } };
export const TNFe_infNFe_ide: ComplexType<TNFe_infNFe_ide> = { id: "TNFe.infNFe.ide", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cUF", t: st_TCodUfIBGE }, { e: "cNF", t: st$1 }, { e: "natOp", t: st$2 }, { e: "mod", t: st_TMod }, { e: "serie", t: st_TSerie }, { e: "nNF", t: st_TNF }, { e: "dhEmi", t: st_TDateTimeUTC }, { e: "dhSaiEnt", t: st_TDateTimeUTC, n: 0 }, { e: "dPrevEntrega", t: st_TData, n: 0 }, { e: "tpNF", t: st$3 }, { e: "idDest", t: st$4 }, { e: "cMunFG", t: st_TCodMunIBGE }, { e: "cMunFGIBS", t: st_TCodMunIBGE, n: 0 }, { e: "tpImp", t: st$5 }, { e: "tpEmis", t: st$6 }, { e: "cDV", t: st$7 }, { e: "tpAmb", t: st_TAmb }, { e: "finNFe", t: st_TFinNFe }, { e: "tpNFDebito", t: st_TTpNFDebito, n: 0 }, { e: "tpNFCredito", t: st_TTpNFCredito, n: 0 }, { e: "indFinal", t: st$3 }, { e: "indPres", t: st$8 }, { e: "indIntermed", t: st$3, n: 0 }, { e: "cIndOp", t: st$9, n: 0 }, { e: "procEmi", t: st_TProcEmi }, { e: "verProc", t: st$10 }, { g: "s", i: [{ e: "dhCont", t: st_TDateTimeUTC }, { e: "xJust", t: st$11 }], n: 0 }, { e: "NFref", t: TNFe_infNFe_ide_NFref, n: 0, x: 999 }, { e: "gCompraGov", t: TCompraGov, n: 0 }, { e: "gPagAntecipado", t: TNFe_infNFe_ide_gPagAntecipado, n: 0 }] } };
export const TEnderEmi: ComplexType<TEnderEmi> = { id: "TEnderEmi", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xLgr", t: st$18 }, { e: "nro", t: st$2 }, { e: "xCpl", t: st$2, n: 0 }, { e: "xBairro", t: st$18 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$18 }, { e: "UF", t: st_TUfEmi }, { e: "CEP", t: st$1 }, { e: "cPais", t: st$19, n: 0 }, { e: "xPais", t: st$20, n: 0 }, { e: "fone", t: st$21, n: 0 }] } };
export const TIdentificacaoAdicional: ComplexType<TIdentificacaoAdicional> = { id: "TIdentificacaoAdicional", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "CPFAdicional", t: st_TCpf }, { e: "CNPJAdicional", t: st_TCnpj }] } };
export const TNFe_infNFe_emit_gContranotaPR: ComplexType<TNFe_infNFe_emit_gContranotaPR> = { id: "TNFe.infNFe.emit.gContranotaPR", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cIndOpCN", t: st_TcIndOpCN }] } };
export const TNFe_infNFe_emit: ComplexType<TNFe_infNFe_emit> = { id: "TNFe.infNFe.emit", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }, { e: "xNome", t: st$18 }, { e: "xFant", t: st$2, n: 0 }, { e: "enderEmit", t: TEnderEmi }, { e: "IE", t: st_TIe, n: 0 }, { e: "IEST", t: st_TIeST, n: 0 }, { g: "s", i: [{ e: "IM", t: st$22 }, { e: "CNAE", t: st$23, n: 0 }], n: 0 }, { e: "CRT", t: st$24 }, { e: "tpRegimeIBSCBS", t: st$24, n: 0 }, { e: "ISUFEmit", t: st$25, n: 0 }, { e: "gIdentificacaoAdicional", t: TIdentificacaoAdicional, n: 0 }, { e: "gContranotaPR", t: TNFe_infNFe_emit_gContranotaPR, n: 0 }] } };
export const TNFe_infNFe_avulsa: ComplexType<TNFe_infNFe_avulsa> = { id: "TNFe.infNFe.avulsa", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "xOrgao", t: st$2 }, { e: "matr", t: st$2 }, { e: "xAgente", t: st$2 }, { e: "fone", t: st$21, n: 0 }, { e: "UF", t: st_TUfEmi }, { e: "nDAR", t: st$2, n: 0 }, { e: "dEmi", t: st_TData, n: 0 }, { e: "vDAR", t: st_TDec_1302, n: 0 }, { e: "repEmi", t: st$2 }, { e: "dPag", t: st_TData, n: 0 }] } };
export const TEndereco: ComplexType<TEndereco> = { id: "TEndereco", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xLgr", t: st$18 }, { e: "nro", t: st$2 }, { e: "xCpl", t: st$2, n: 0 }, { e: "xBairro", t: st$18 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$18 }, { e: "UF", t: st_TUf }, { e: "CEP", t: st$1, n: 0 }, { e: "cPais", t: st$27, n: 0 }, { e: "xPais", t: st$18, n: 0 }, { e: "fone", t: st$21, n: 0 }] } };
export const TNFe_infNFe_dest: ComplexType<TNFe_infNFe_dest> = { id: "TNFe.infNFe.dest", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }, { e: "idEstrangeiro", t: st$26 }] }, { e: "xNome", t: st$18, n: 0 }, { e: "enderDest", t: TEndereco, n: 0 }, { e: "indIEDest", t: st$28 }, { e: "IE", t: st_TIeDestNaoIsento, n: 0 }, { e: "ISUF", t: st$25, n: 0 }, { e: "IM", t: st$22, n: 0 }, { e: "email", t: st$2, n: 0 }, { e: "cCIBObra", t: st$29, n: 0 }, { e: "gIdentificacaoAdicional", t: TIdentificacaoAdicional, n: 0 }] } };
export const TLocal: ComplexType<TLocal> = { id: "TLocal", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "xNome", t: st$18, n: 0 }, { e: "xLgr", t: st$18 }, { e: "nro", t: st$2 }, { e: "xCpl", t: st$2, n: 0 }, { e: "xBairro", t: st$18 }, { e: "cMun", t: st_TCodMunIBGE }, { e: "xMun", t: st$18 }, { e: "UF", t: st_TUf }, { e: "CEP", t: st$1, n: 0 }, { e: "cPais", t: st$27, n: 0 }, { e: "xPais", t: st$18, n: 0 }, { e: "fone", t: st$21, n: 0 }, { e: "email", t: st$2, n: 0 }, { e: "IE", t: st_TIe, n: 0 }] } };
export const TNFe_infNFe_autXML: ComplexType<TNFe_infNFe_autXML> = { id: "TNFe.infNFe.autXML", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] } };
export const TNFe_infNFe_det_prod_gCred: ComplexType<TNFe_infNFe_det_prod_gCred> = { id: "TNFe.infNFe.det.prod.gCred", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cCredPresumido", t: st$38 }, { e: "pCredPresumido", t: st_TDec_0302a04 }, { e: "vCredPresumido", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_prod_DI_adi: ComplexType<TNFe_infNFe_det_prod_DI_adi> = { id: "TNFe.infNFe.det.prod.DI.adi", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nAdicao", t: st$45, n: 0 }, { e: "nSeqAdic", t: st$46 }, { e: "cFabricante", t: st$2 }, { e: "vDescDI", t: st_TDec_1302Opc, n: 0 }, { e: "nDraw", t: st$10, n: 0 }] } };
export const TNFe_infNFe_det_prod_DI: ComplexType<TNFe_infNFe_det_prod_DI> = { id: "TNFe.infNFe.det.prod.DI", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nDI", t: st$22 }, { e: "dDI", t: st_TData }, { e: "xLocDesemb", t: st$2 }, { e: "UFDesemb", t: st_TUfEmi }, { e: "dDesemb", t: st_TData }, { e: "tpViaTransp", t: st$44 }, { e: "vAFRMM", t: st_TDec_1302, n: 0 }, { e: "tpIntermedio", t: st$4 }, { g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }], n: 0 }, { e: "UFTerceiro", t: st_TUfEmi, n: 0 }, { e: "cExportador", t: st$2 }, { e: "adi", t: TNFe_infNFe_det_prod_DI_adi, x: 999 }] } };
export const TNFe_infNFe_det_prod_detExport_exportInd: ComplexType<TNFe_infNFe_det_prod_detExport_exportInd> = { id: "TNFe.infNFe.det.prod.detExport.exportInd", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nRE", t: st$47 }, { e: "chNFe", t: st_TChNFe }, { e: "qExport", t: st_TDec_1104v }] } };
export const TNFe_infNFe_det_prod_detExport: ComplexType<TNFe_infNFe_det_prod_detExport> = { id: "TNFe.infNFe.det.prod.detExport", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nDraw", t: st$10, n: 0 }, { e: "exportInd", t: TNFe_infNFe_det_prod_detExport_exportInd, n: 0 }] } };
export const TNFe_infNFe_det_prod_rastro: ComplexType<TNFe_infNFe_det_prod_rastro> = { id: "TNFe.infNFe.det.prod.rastro", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nLote", t: st$10 }, { e: "qLote", t: st_TDec_0803v }, { e: "dFab", t: st_TData }, { e: "dVal", t: st_TData }, { e: "cAgreg", t: st$10, n: 0 }] } };
export const TNFe_infNFe_det_prod_infProdNFF: ComplexType<TNFe_infNFe_det_prod_infProdNFF> = { id: "TNFe.infNFe.det.prod.infProdNFF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cProdFisco", t: st$48 }, { e: "cOperNFF", t: st$49 }] } };
export const TNFe_infNFe_det_prod_infProdEmb: ComplexType<TNFe_infNFe_det_prod_infProdEmb> = { id: "TNFe.infNFe.det.prod.infProdEmb", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xEmb", t: st$50 }, { e: "qVolEmb", t: st_TDec_0803v }, { e: "uEmb", t: st$50 }] } };
export const TNFe_infNFe_det_prod_veicProd: ComplexType<TNFe_infNFe_det_prod_veicProd> = { id: "TNFe.infNFe.det.prod.veicProd", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpOp", t: st$51 }, { e: "chassi", t: st$52 }, { e: "cCor", t: st$53 }, { e: "xCor", t: st$54 }, { e: "pot", t: st$53 }, { e: "cilin", t: st$53 }, { e: "pesoL", t: st$55 }, { e: "pesoB", t: st$55 }, { e: "nSerie", t: st$55 }, { e: "tpComb", t: st$56 }, { e: "nMotor", t: st$57 }, { e: "CMT", t: st$55 }, { e: "dist", t: st$53 }, { e: "anoMod", t: st$58 }, { e: "anoFab", t: st$58 }, { e: "tpPint", t: st$59 }, { e: "tpVeic", t: st$60 }, { e: "espVeic", t: st$7 }, { e: "VIN", t: st$61 }, { e: "condVeic", t: st$4 }, { e: "cMod", t: st$17 }, { e: "cCorDENATRAN", t: st$62 }, { e: "lota", t: st$63 }, { e: "tpRest", t: st$64 }] } };
export const TNFe_infNFe_det_prod_med: ComplexType<TNFe_infNFe_det_prod_med> = { id: "TNFe.infNFe.det.prod.med", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cProdANVISA", t: st$65 }, { e: "xMotivoIsencao", t: st$66, n: 0 }, { e: "vPMC", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_prod_arma: ComplexType<TNFe_infNFe_det_prod_arma> = { id: "TNFe.infNFe.det.prod.arma", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpArma", t: st$3 }, { e: "nSerie", t: st$22 }, { e: "nCano", t: st$22 }, { e: "descr", t: st$67 }] } };
export const TNFe_infNFe_det_prod_comb_CIDE: ComplexType<TNFe_infNFe_det_prod_comb_CIDE> = { id: "TNFe.infNFe.det.prod.comb.CIDE", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCProd", t: st_TDec_1204v }, { e: "vAliqProd", t: st_TDec_1104 }, { e: "vCIDE", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_prod_comb_encerrante: ComplexType<TNFe_infNFe_det_prod_comb_encerrante> = { id: "TNFe.infNFe.det.prod.comb.encerrante", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nBico", t: st$16 }, { e: "nBomba", t: st$16, n: 0 }, { e: "nTanque", t: st$16 }, { e: "vEncIni", t: st_TDec_1203 }, { e: "vEncFin", t: st_TDec_1203 }] } };
export const TNFe_infNFe_det_prod_comb_origComb: ComplexType<TNFe_infNFe_det_prod_comb_origComb> = { id: "TNFe.infNFe.det.prod.comb.origComb", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "indImport", t: st$3 }, { e: "cUFOrig", t: st_TCodUfIBGE }, { e: "pOrig", t: st_TDec_03v00a04Max100Opc }] } };
export const TNFe_infNFe_det_prod_comb: ComplexType<TNFe_infNFe_det_prod_comb> = { id: "TNFe.infNFe.det.prod.comb", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cProdANP", t: st$68 }, { e: "descANP", t: st$69 }, { e: "pGLP", t: st_TDec_0302a04Max100, n: 0 }, { e: "pGNn", t: st_TDec_0302a04Max100, n: 0 }, { e: "pGNi", t: st_TDec_0302a04Max100, n: 0 }, { e: "vPart", t: st_TDec_1302, n: 0 }, { e: "CODIF", t: st$70, n: 0 }, { e: "qTemp", t: st_TDec_1204temperatura, n: 0 }, { e: "UFCons", t: st_TUf }, { e: "CIDE", t: TNFe_infNFe_det_prod_comb_CIDE, n: 0 }, { e: "encerrante", t: TNFe_infNFe_det_prod_comb_encerrante, n: 0 }, { e: "pBio", t: st_TDec_03v00a04Max100Opc, n: 0 }, { e: "origComb", t: TNFe_infNFe_det_prod_comb_origComb, n: 0, x: 30 }] } };
export const TNFe_infNFe_det_prod_identProd: ComplexType<TNFe_infNFe_det_prod_identProd> = { id: "TNFe.infNFe.det.prod.identProd", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpIdentProd", t: st$72, n: 0 }, { e: "cIdentProd", t: st$73, n: 0, x: 500 }, { e: "indAutomotor", t: st$3, n: 0 }] } };
export const TNFe_infNFe_det_prod: ComplexType<TNFe_infNFe_det_prod> = { id: "TNFe.infNFe.det.prod", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "cProd", t: st$2 }, { e: "cEAN", t: st$31 }, { e: "cBarra", t: st$32, n: 0 }, { e: "xProd", t: st$33 }, { e: "NCM", t: st$34 }, { e: "NVE", t: st$35, n: 0, x: 8 }, { g: "s", i: [{ e: "CEST", t: st$23 }, { e: "indEscala", t: st$36, n: 0 }, { e: "CNPJFab", t: st_TCnpj, n: 0 }], n: 0 }, { e: "cBenef", t: st$37, n: 0 }, { e: "gCred", t: TNFe_infNFe_det_prod_gCred, n: 0, x: 4 }, { e: "tpCredPresIBSZFM", t: st_TTpCredPresIBSZFM, n: 0 }, { e: "EXTIPI", t: st$39, n: 0 }, { e: "nDPI", t: st$40, n: 0 }, { e: "CFOP", t: st$41 }, { e: "uCom", t: st$42 }, { e: "qCom", t: st_TDec_1104v }, { e: "vUnCom", t: st_TDec_1110v }, { e: "vProd", t: st_TDec_1302 }, { g: "s", i: [{ e: "vUnComLiq", t: st_TDec_1110v }, { e: "vProdLiq", t: st_TDec_1302 }], n: 0 }, { e: "cEANTrib", t: st$31 }, { e: "cBarraTrib", t: st$32, n: 0 }, { e: "uTrib", t: st$42 }, { e: "qTrib", t: st_TDec_1104v }, { e: "vUnTrib", t: st_TDec_1110v }, { e: "vFrete", t: st_TDec_1302Opc, n: 0 }, { e: "vSeg", t: st_TDec_1302Opc, n: 0 }, { e: "vDesc", t: st_TDec_1302Opc, n: 0 }, { e: "vOutro", t: st_TDec_1302Opc, n: 0 }, { e: "indTot", t: st$3 }, { e: "indBemMovelUsado", t: st$4, n: 0 }, { e: "cAtivSN", t: st$43, n: 0 }, { e: "DI", t: TNFe_infNFe_det_prod_DI, n: 0, x: 100 }, { e: "detExport", t: TNFe_infNFe_det_prod_detExport, n: 0, x: 500 }, { e: "xPed", t: st$22, n: 0 }, { e: "nItemPed", t: st$17, n: 0 }, { e: "nFCI", t: st_TGuid, n: 0 }, { e: "rastro", t: TNFe_infNFe_det_prod_rastro, n: 0, x: 500 }, { e: "infProdNFF", t: TNFe_infNFe_det_prod_infProdNFF, n: 0 }, { e: "infProdEmb", t: TNFe_infNFe_det_prod_infProdEmb, n: 0 }, { g: "c", i: [{ e: "veicProd", t: TNFe_infNFe_det_prod_veicProd }, { e: "med", t: TNFe_infNFe_det_prod_med }, { e: "arma", t: TNFe_infNFe_det_prod_arma, x: 500 }, { e: "comb", t: TNFe_infNFe_det_prod_comb }, { e: "nRECOPI", t: st$71 }, { e: "identProd", t: TNFe_infNFe_det_prod_identProd }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS00: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS00> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS00", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$74 }, { e: "modBC", t: st$51 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS02: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS02> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS02", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$75 }, { e: "qBCMono", t: st_TDec_1104v, n: 0 }, { e: "adRemICMS", t: st_TDec_0302a04 }, { e: "vICMSMono", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS10: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS10> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS10", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$76 }, { e: "modBC", t: st$51 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCP", t: st_TDec_1302 }, { e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vICMSSTDeson", t: st_TDec_1302 }, { e: "motDesICMSST", t: st$77 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS15: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS15> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS15", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$78 }, { e: "qBCMono", t: st_TDec_1104v, n: 0 }, { e: "adRemICMS", t: st_TDec_0302a04 }, { e: "vICMSMono", t: st_TDec_1302 }, { e: "qBCMonoReten", t: st_TDec_1104v, n: 0 }, { e: "adRemICMSReten", t: st_TDec_0302a04 }, { e: "vICMSMonoReten", t: st_TDec_1302 }, { g: "s", i: [{ e: "pRedAdRem", t: st_TDec_0302Max100 }, { e: "motRedAdRem", t: st$79 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS20: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS20> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS20", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$80 }, { e: "modBC", t: st$51 }, { e: "pRedBC", t: st_TDec_0302a04 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCP", t: st_TDec_1302 }, { e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$81 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS30: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS30> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS30", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$82 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$83 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS40: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS40> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS40", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$84 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$85 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS51: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS51> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS51", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$86 }, { e: "modBC", t: st$51, n: 0 }, { e: "pRedBC", t: st_TDec_0302a04, n: 0 }, { e: "cBenefRBC", t: st$38, n: 0 }, { e: "vBC", t: st_TDec_1302, n: 0 }, { e: "pICMS", t: st_TDec_0302a04, n: 0 }, { e: "vICMSOp", t: st_TDec_1302, n: 0 }, { e: "pDif", t: st_TDec_0302a04Max100, n: 0 }, { e: "vICMSDif", t: st_TDec_1302, n: 0 }, { e: "vICMS", t: st_TDec_1302, n: 0 }, { g: "s", i: [{ e: "vBCFCP", t: st_TDec_1302 }, { e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "pFCPDif", t: st_TDec_0302a04Opc }, { e: "vFCPDif", t: st_TDec_1302 }, { e: "vFCPEfet", t: st_TDec_1302, n: 0 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS53: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS53> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS53", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$87 }, { e: "qBCMono", t: st_TDec_1104v, n: 0 }, { e: "adRemICMS", t: st_TDec_0302a04, n: 0 }, { e: "vICMSMonoOp", t: st_TDec_1302, n: 0 }, { e: "pDif", t: st_TDec_0302a04Max100, n: 0 }, { e: "vICMSMonoDif", t: st_TDec_1302, n: 0 }, { e: "vICMSMono", t: st_TDec_1302, n: 0 }, { e: "qBCMonoDif", t: st_TDec_1104v, n: 0 }, { e: "adRemICMSDif", t: st_TDec_0302a04, n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS60: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS60> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS60", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$88 }, { g: "s", i: [{ e: "vBCSTRet", t: st_TDec_1302 }, { e: "pST", t: st_TDec_0302a04Opc }, { e: "vICMSSubstituto", t: st_TDec_1302, n: 0 }, { e: "vICMSSTRet", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vBCFCPSTRet", t: st_TDec_1302 }, { e: "pFCPSTRet", t: st_TDec_0302a04Opc }, { e: "vFCPSTRet", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "pRedBCEfet", t: st_TDec_0302a04Opc }, { e: "vBCEfet", t: st_TDec_1302 }, { e: "pICMSEfet", t: st_TDec_0302a04Opc }, { e: "vICMSEfet", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS61: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS61> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS61", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$89 }, { e: "qBCMonoRet", t: st_TDec_1104v, n: 0 }, { e: "adRemICMSRet", t: st_TDec_0302a04 }, { e: "vICMSMonoRet", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS70: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS70> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS70", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$90 }, { e: "modBC", t: st$51 }, { e: "pRedBC", t: st_TDec_0302a04 }, { e: "vBC", t: st_TDec_1302 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCP", t: st_TDec_1302 }, { e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$77 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }, { g: "s", i: [{ e: "vICMSSTDeson", t: st_TDec_1302 }, { e: "motDesICMSST", t: st$77 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMS90: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMS90> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMS90", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$91 }, { g: "s", i: [{ e: "modBC", t: st$51 }, { e: "vBC", t: st_TDec_1302 }, { e: "pRedBC", t: st_TDec_0302a04Opc, n: 0 }, { e: "cBenefRBC", t: st$38, n: 0 }, { e: "pICMS", t: st_TDec_0302a04 }, { g: "s", i: [{ e: "vICMSOp", t: st_TDec_1302 }, { e: "pDif", t: st_TDec_0302a04Max100 }, { e: "vICMSDif", t: st_TDec_1302 }], n: 0 }, { e: "vICMS", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCP", t: st_TDec_1302 }, { e: "pFCP", t: st_TDec_0302a04Opc }, { e: "vFCP", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "pFCPDif", t: st_TDec_0302a04Opc }, { e: "vFCPDif", t: st_TDec_1302 }, { e: "vFCPEfet", t: st_TDec_1302, n: 0 }], n: 0 }], n: 0 }, { g: "s", i: [{ e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }], n: 0 }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$77 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }, { g: "s", i: [{ e: "vICMSSTDeson", t: st_TDec_1302 }, { e: "motDesICMSST", t: st$77 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSPart: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSPart> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSPart", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$92 }, { e: "modBC", t: st$51 }, { e: "vBC", t: st_TDec_1302 }, { e: "pRedBC", t: st_TDec_0302a04Opc, n: 0 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }, { e: "pBCOp", t: st_TDec_0302a04Opc }, { e: "UFST", t: st_TUf }, { g: "s", i: [{ e: "vICMSDeson", t: st_TDec_1302 }, { e: "motDesICMS", t: st$93 }, { e: "indDeduzDeson", t: st$3, n: 0 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSST: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSST> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSST", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CST", t: st$94 }, { e: "vBCSTRet", t: st_TDec_1302 }, { e: "pST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vICMSSubstituto", t: st_TDec_1302, n: 0 }, { e: "vICMSSTRet", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPSTRet", t: st_TDec_1302 }, { e: "pFCPSTRet", t: st_TDec_0302a04Opc }, { e: "vFCPSTRet", t: st_TDec_1302 }], n: 0 }, { e: "vBCSTDest", t: st_TDec_1302 }, { e: "vICMSSTDest", t: st_TDec_1302 }, { g: "s", i: [{ e: "pRedBCEfet", t: st_TDec_0302a04Opc }, { e: "vBCEfet", t: st_TDec_1302 }, { e: "pICMSEfet", t: st_TDec_0302a04Opc }, { e: "vICMSEfet", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN101: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN101> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN101", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CSOSN", t: st$95 }, { e: "pCredSN", t: st_TDec_0302a04 }, { e: "vCredICMSSN", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN102: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN102> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN102", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig, n: 0 }, { e: "CSOSN", t: st$96 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN201: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN201> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN201", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CSOSN", t: st$97 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }, { e: "pCredSN", t: st_TDec_0302a04 }, { e: "vCredICMSSN", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN202: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN202> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN202", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CSOSN", t: st$98 }, { e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN500: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN500> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN500", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig }, { e: "CSOSN", t: st$99 }, { g: "s", i: [{ e: "vBCSTRet", t: st_TDec_1302 }, { e: "pST", t: st_TDec_0302a04Opc }, { e: "vICMSSubstituto", t: st_TDec_1302, n: 0 }, { e: "vICMSSTRet", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "vBCFCPSTRet", t: st_TDec_1302 }, { e: "pFCPSTRet", t: st_TDec_0302a04Opc }, { e: "vFCPSTRet", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "pRedBCEfet", t: st_TDec_0302a04Opc }, { e: "vBCEfet", t: st_TDec_1302 }, { e: "pICMSEfet", t: st_TDec_0302a04Opc }, { e: "vICMSEfet", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSSN900: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSSN900> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSSN900", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "orig", t: st_Torig, n: 0 }, { e: "CSOSN", t: st$100 }, { g: "s", i: [{ e: "modBC", t: st$51 }, { e: "vBC", t: st_TDec_1302 }, { e: "pRedBC", t: st_TDec_0302a04Opc, n: 0 }, { e: "pICMS", t: st_TDec_0302a04 }, { e: "vICMS", t: st_TDec_1302 }], n: 0 }, { g: "s", i: [{ e: "modBCST", t: st$5 }, { e: "pMVAST", t: st_TDec_0302a04Opc, n: 0 }, { e: "pRedBCST", t: st_TDec_0302a04Opc, n: 0 }, { e: "vBCST", t: st_TDec_1302 }, { e: "pICMSST", t: st_TDec_0302a04 }, { e: "vICMSST", t: st_TDec_1302 }, { g: "s", i: [{ e: "vBCFCPST", t: st_TDec_1302 }, { e: "pFCPST", t: st_TDec_0302a04Opc }, { e: "vFCPST", t: st_TDec_1302 }], n: 0 }], n: 0 }, { g: "s", i: [{ e: "pCredSN", t: st_TDec_0302a04 }, { e: "vCredICMSSN", t: st_TDec_1302 }], n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMS_ICMSPrevistoPagtoAntecip: ComplexType<TNFe_infNFe_det_imposto_ICMS_ICMSPrevistoPagtoAntecip> = { id: "TNFe.infNFe.det.imposto.ICMS.ICMSPrevistoPagtoAntecip", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vICMSPrevisto", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ICMS: ComplexType<TNFe_infNFe_det_imposto_ICMS> = { id: "TNFe.infNFe.det.imposto.ICMS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "ICMS00", t: TNFe_infNFe_det_imposto_ICMS_ICMS00 }, { e: "ICMS02", t: TNFe_infNFe_det_imposto_ICMS_ICMS02 }, { e: "ICMS10", t: TNFe_infNFe_det_imposto_ICMS_ICMS10 }, { e: "ICMS15", t: TNFe_infNFe_det_imposto_ICMS_ICMS15 }, { e: "ICMS20", t: TNFe_infNFe_det_imposto_ICMS_ICMS20 }, { e: "ICMS30", t: TNFe_infNFe_det_imposto_ICMS_ICMS30 }, { e: "ICMS40", t: TNFe_infNFe_det_imposto_ICMS_ICMS40 }, { e: "ICMS51", t: TNFe_infNFe_det_imposto_ICMS_ICMS51 }, { e: "ICMS53", t: TNFe_infNFe_det_imposto_ICMS_ICMS53 }, { e: "ICMS60", t: TNFe_infNFe_det_imposto_ICMS_ICMS60 }, { e: "ICMS61", t: TNFe_infNFe_det_imposto_ICMS_ICMS61 }, { e: "ICMS70", t: TNFe_infNFe_det_imposto_ICMS_ICMS70 }, { e: "ICMS90", t: TNFe_infNFe_det_imposto_ICMS_ICMS90 }, { e: "ICMSPart", t: TNFe_infNFe_det_imposto_ICMS_ICMSPart }, { e: "ICMSST", t: TNFe_infNFe_det_imposto_ICMS_ICMSST }, { e: "ICMSSN101", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN101 }, { e: "ICMSSN102", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN102 }, { e: "ICMSSN201", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN201 }, { e: "ICMSSN202", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN202 }, { e: "ICMSSN500", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN500 }, { e: "ICMSSN900", t: TNFe_infNFe_det_imposto_ICMS_ICMSSN900 }, { e: "ICMSPrevistoPagtoAntecip", t: TNFe_infNFe_det_imposto_ICMS_ICMSPrevistoPagtoAntecip }] } };
export const TIpi_IPITrib: ComplexType<TIpi_IPITrib> = { id: "TIpi.IPITrib", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$103 }, { g: "c", i: [{ g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "pIPI", t: st_TDec_0302a04 }] }, { g: "s", i: [{ e: "qUnid", t: st_TDec_1204v }, { e: "vUnid", t: st_TDec_1104 }] }] }, { e: "vIPI", t: st_TDec_1302 }] } };
export const TIpi_IPINT: ComplexType<TIpi_IPINT> = { id: "TIpi.IPINT", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$104 }] } };
export const TIpi: ComplexType<TIpi> = { id: "TIpi", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CNPJProd", t: st_TCnpj, n: 0 }, { e: "cSelo", t: st$2, n: 0 }, { e: "qSelo", t: st$101, n: 0 }, { e: "cEnq", t: st$102 }, { g: "c", i: [{ e: "IPITrib", t: TIpi_IPITrib }, { e: "IPINT", t: TIpi_IPINT }] }] } };
export const TNFe_infNFe_det_imposto_II: ComplexType<TNFe_infNFe_det_imposto_II> = { id: "TNFe.infNFe.det.imposto.II", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "vDespAdu", t: st_TDec_1302 }, { e: "vII", t: st_TDec_1302 }, { e: "vIOF", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_ISSQN: ComplexType<TNFe_infNFe_det_imposto_ISSQN> = { id: "TNFe.infNFe.det.imposto.ISSQN", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "vAliq", t: st_TDec_0302a04 }, { e: "vISSQN", t: st_TDec_1302 }, { e: "cMunFG", t: st_TCodMunIBGE }, { e: "cListServ", t: st_TCListServ }, { e: "vDeducao", t: st_TDec_1302Opc, n: 0 }, { e: "vOutro", t: st_TDec_1302Opc, n: 0 }, { e: "vDescIncond", t: st_TDec_1302Opc, n: 0 }, { e: "vDescCond", t: st_TDec_1302Opc, n: 0 }, { e: "vISSRet", t: st_TDec_1302Opc, n: 0 }, { e: "indISS", t: st$105 }, { e: "cServico", t: st$10, n: 0 }, { e: "cMun", t: st_TCodMunIBGE, n: 0 }, { e: "cPais", t: st$27, n: 0 }, { e: "nProcesso", t: st$106, n: 0 }, { e: "indIncentivo", t: st$107 }] } };
export const TNFe_infNFe_det_imposto_PIS_PISAliq: ComplexType<TNFe_infNFe_det_imposto_PIS_PISAliq> = { id: "TNFe.infNFe.det.imposto.PIS.PISAliq", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$13 }, { e: "vBC", t: st_TDec_1302 }, { e: "pPIS", t: st_TDec_0302a04 }, { e: "vPIS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_PIS_PISQtde: ComplexType<TNFe_infNFe_det_imposto_PIS_PISQtde> = { id: "TNFe.infNFe.det.imposto.PIS.PISQtde", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$108 }, { e: "qBCProd", t: st_TDec_1204v }, { e: "vAliqProd", t: st_TDec_1104v }, { e: "vPIS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_PIS_PISNT: ComplexType<TNFe_infNFe_det_imposto_PIS_PISNT> = { id: "TNFe.infNFe.det.imposto.PIS.PISNT", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$109 }] } };
export const TNFe_infNFe_det_imposto_PIS_PISOutr: ComplexType<TNFe_infNFe_det_imposto_PIS_PISOutr> = { id: "TNFe.infNFe.det.imposto.PIS.PISOutr", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$110 }, { g: "c", i: [{ g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "pPIS", t: st_TDec_0302a04 }] }, { g: "s", i: [{ e: "qBCProd", t: st_TDec_1204v }, { e: "vAliqProd", t: st_TDec_1104v }] }] }, { e: "vPIS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_PIS: ComplexType<TNFe_infNFe_det_imposto_PIS> = { id: "TNFe.infNFe.det.imposto.PIS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "PISAliq", t: TNFe_infNFe_det_imposto_PIS_PISAliq }, { e: "PISQtde", t: TNFe_infNFe_det_imposto_PIS_PISQtde }, { e: "PISNT", t: TNFe_infNFe_det_imposto_PIS_PISNT }, { e: "PISOutr", t: TNFe_infNFe_det_imposto_PIS_PISOutr }] } };
export const TNFe_infNFe_det_imposto_PISST: ComplexType<TNFe_infNFe_det_imposto_PISST> = { id: "TNFe.infNFe.det.imposto.PISST", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ g: "s", i: [{ e: "vBC", t: st_TDec_1302Opc }, { e: "pPIS", t: st_TDec_0302a04 }] }, { g: "s", i: [{ e: "qBCProd", t: st_TDec_1204 }, { e: "vAliqProd", t: st_TDec_1104 }] }] }, { e: "vPIS", t: st_TDec_1302 }, { e: "indSomaPISST", t: st$3, n: 0 }] } };
export const TNFe_infNFe_det_imposto_COFINS_COFINSAliq: ComplexType<TNFe_infNFe_det_imposto_COFINS_COFINSAliq> = { id: "TNFe.infNFe.det.imposto.COFINS.COFINSAliq", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$13 }, { e: "vBC", t: st_TDec_1302 }, { e: "pCOFINS", t: st_TDec_0302a04 }, { e: "vCOFINS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_COFINS_COFINSQtde: ComplexType<TNFe_infNFe_det_imposto_COFINS_COFINSQtde> = { id: "TNFe.infNFe.det.imposto.COFINS.COFINSQtde", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$108 }, { e: "qBCProd", t: st_TDec_1204v }, { e: "vAliqProd", t: st_TDec_1104v }, { e: "vCOFINS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_COFINS_COFINSNT: ComplexType<TNFe_infNFe_det_imposto_COFINS_COFINSNT> = { id: "TNFe.infNFe.det.imposto.COFINS.COFINSNT", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$109 }] } };
export const TNFe_infNFe_det_imposto_COFINS_COFINSOutr: ComplexType<TNFe_infNFe_det_imposto_COFINS_COFINSOutr> = { id: "TNFe.infNFe.det.imposto.COFINS.COFINSOutr", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st$110 }, { g: "c", i: [{ g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "pCOFINS", t: st_TDec_0302a04 }] }, { g: "s", i: [{ e: "qBCProd", t: st_TDec_1204v }, { e: "vAliqProd", t: st_TDec_1104v }] }] }, { e: "vCOFINS", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_imposto_COFINS: ComplexType<TNFe_infNFe_det_imposto_COFINS> = { id: "TNFe.infNFe.det.imposto.COFINS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "COFINSAliq", t: TNFe_infNFe_det_imposto_COFINS_COFINSAliq }, { e: "COFINSQtde", t: TNFe_infNFe_det_imposto_COFINS_COFINSQtde }, { e: "COFINSNT", t: TNFe_infNFe_det_imposto_COFINS_COFINSNT }, { e: "COFINSOutr", t: TNFe_infNFe_det_imposto_COFINS_COFINSOutr }] } };
export const TNFe_infNFe_det_imposto_COFINSST: ComplexType<TNFe_infNFe_det_imposto_COFINSST> = { id: "TNFe.infNFe.det.imposto.COFINSST", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "pCOFINS", t: st_TDec_0302a04 }] }, { g: "s", i: [{ e: "qBCProd", t: st_TDec_1204 }, { e: "vAliqProd", t: st_TDec_1104 }] }] }, { e: "vCOFINS", t: st_TDec_1302 }, { e: "indSomaCOFINSST", t: st$3, n: 0 }] } };
export const TNFe_infNFe_det_imposto_ICMSUFDest: ComplexType<TNFe_infNFe_det_imposto_ICMSUFDest> = { id: "TNFe.infNFe.det.imposto.ICMSUFDest", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCUFDest", t: st_TDec_1302 }, { e: "vBCFCPUFDest", t: st_TDec_1302, n: 0 }, { e: "pFCPUFDest", t: st_TDec_0302a04, n: 0 }, { e: "pICMSUFDest", t: st_TDec_0302a04 }, { e: "pICMSInter", t: st$111 }, { e: "pICMSInterPart", t: st_TDec_0302a04 }, { e: "vFCPUFDest", t: st_TDec_1302, n: 0 }, { e: "vICMSUFDest", t: st_TDec_1302 }, { e: "vICMSUFRemet", t: st_TDec_1302 }] } };
export const TIS: ComplexType<TIS> = { id: "TIS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CSTIS", t: st_TCST }, { e: "cClassTribIS", t: st_TcClassTrib }, { g: "s", i: [{ e: "vBCIS", t: st_TDec1302RTC }, { e: "pIS", t: st_TDec_0302_04RTC }, { e: "adRemIS", t: st_TDec_0302_04RTC, n: 0 }, { g: "s", i: [{ e: "uTrib", t: st$112 }, { e: "qTrib", t: st_TDec_1104OpRTC }], n: 0 }, { e: "vIS", t: st_TDec1302RTC }], n: 0 }] } };
export const TCIBS_NFe_gRedBC: ComplexType<TCIBS_NFe_gRedBC> = { id: "TCIBS_NFe.gRedBC", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vRedBCIBS", t: st_TDec1302RTC, n: 0 }, { e: "vRedBCCBS", t: st_TDec1302RTC, n: 0 }] } };
export const TDif: ComplexType<TDif> = { id: "TDif", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pDif", t: st_TDec_0302_04RTC }, { e: "vDif", t: st_TDec1302RTC }] } };
export const TDevTrib: ComplexType<TDevTrib> = { id: "TDevTrib", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pDevTrib", t: st_TDec_0302_04RTC, n: 0 }, { e: "vDevTrib", t: st_TDec1302RTC }] } };
export const TRed: ComplexType<TRed> = { id: "TRed", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pRedAliq", t: st_TDec_0302_04RTC }, { e: "pAliqEfet", t: st_TDec_0302_04RTC }] } };
export const TCIBS_NFe_gIBSUF: ComplexType<TCIBS_NFe_gIBSUF> = { id: "TCIBS_NFe.gIBSUF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pIBSUF", t: st_TDec_0302_04RTC }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "vIBSUF", t: st_TDec1302RTC }] } };
export const TCIBS_NFe_gIBSMun: ComplexType<TCIBS_NFe_gIBSMun> = { id: "TCIBS_NFe.gIBSMun", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pIBSMun", t: st_TDec_0302_04RTC }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "vIBSMun", t: st_TDec1302RTC }] } };
export const TALCZFMCBS_NFe: ComplexType<TALCZFMCBS_NFe> = { id: "TALCZFMCBS_NFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpALCZFMCBS", t: st$107 }, { e: "nProcSuframa", t: st$114, n: 0 }, { e: "pAliqEfetRegCBS", t: st_TDec_0302_04RTC }, { e: "vTribRegCBS", t: st_TDec1302RTC }] } };
export const TCIBS_NFe_gCBS: ComplexType<TCIBS_NFe_gCBS> = { id: "TCIBS_NFe.gCBS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pCBS", t: st_TDec_0302_04RTC }, { e: "indTransicao408", t: st$113, n: 0 }, { e: "gDif", t: TDif, n: 0 }, { e: "gDevTrib", t: TDevTrib, n: 0 }, { e: "gRed", t: TRed, n: 0 }, { e: "gALCZFMCBS", t: TALCZFMCBS_NFe, n: 0 }, { e: "vCBS", t: st_TDec1302RTC }] } };
export const TTribRegular: ComplexType<TTribRegular> = { id: "TTribRegular", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CSTReg", t: st_TCST }, { e: "cClassTribReg", t: st_TcClassTrib }, { e: "pAliqEfetRegIBSUF", t: st_TDec_0302_04RTC }, { e: "vTribRegIBSUF", t: st_TDec1302RTC }, { e: "pAliqEfetRegIBSMun", t: st_TDec_0302_04RTC }, { e: "vTribRegIBSMun", t: st_TDec1302RTC }, { e: "pAliqEfetRegCBS", t: st_TDec_0302_04RTC }, { e: "vTribRegCBS", t: st_TDec1302RTC }] } };
export const TTribCompraGov: ComplexType<TTribCompraGov> = { id: "TTribCompraGov", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pAliqIBSUF", t: st_TDec_0302_04RTC }, { e: "vTribIBSUF", t: st_TDec1302RTC }, { e: "pAliqIBSMun", t: st_TDec_0302_04RTC }, { e: "vTribIBSMun", t: st_TDec1302RTC }, { e: "pAliqCBS", t: st_TDec_0302_04RTC }, { e: "vTribCBS", t: st_TDec1302RTC }] } };
export const TCIBS_NFe: ComplexType<TCIBS_NFe> = { id: "TCIBS_NFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBC", t: st_TDec1302RTC }, { e: "gRedBC", t: TCIBS_NFe_gRedBC, n: 0 }, { g: "s", i: [{ e: "gIBSUF", t: TCIBS_NFe_gIBSUF }, { e: "gIBSMun", t: TCIBS_NFe_gIBSMun }, { e: "vIBS", t: st_TDec1302RTC }] }, { e: "gCBS", t: TCIBS_NFe_gCBS }, { e: "gTribRegular", t: TTribRegular, n: 0 }, { e: "gTribCompraGov", t: TTribCompraGov, n: 0 }] } };
export const TMonofasia_gIBSMonoAdRem_gMonoPadrao: ComplexType<TMonofasia_gIBSMonoAdRem_gMonoPadrao> = { id: "TMonofasia.gIBSMonoAdRem.gMonoPadrao", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCMono", t: st_TDec1104RTC }, { e: "adRemIBS", t: st_TDec_0302_04RTC }, { e: "vIBSMono", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdRem_gMonoReten: ComplexType<TMonofasia_gIBSMonoAdRem_gMonoReten> = { id: "TMonofasia.gIBSMonoAdRem.gMonoReten", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCMonoReten", t: st_TDec1104RTC }, { e: "adRemIBSReten", t: st_TDec_0302_04RTC }, { e: "vIBSMonoReten", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdRem_gMonoRet: ComplexType<TMonofasia_gIBSMonoAdRem_gMonoRet> = { id: "TMonofasia.gIBSMonoAdRem.gMonoRet", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSMonoRet", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdRem_gpBioDiferenca: ComplexType<TMonofasia_gIBSMonoAdRem_gpBioDiferenca> = { id: "TMonofasia.gIBSMonoAdRem.gpBioDiferenca", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCBioComb", t: st_TDec1104RTC }, { e: "vIBSDiferenca", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdRem: ComplexType<TMonofasia_gIBSMonoAdRem> = { id: "TMonofasia.gIBSMonoAdRem", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gMonoPadrao", t: TMonofasia_gIBSMonoAdRem_gMonoPadrao, n: 0 }, { e: "gMonoReten", t: TMonofasia_gIBSMonoAdRem_gMonoReten, n: 0 }, { e: "gMonoRet", t: TMonofasia_gIBSMonoAdRem_gMonoRet, n: 0 }, { e: "gpBioDiferenca", t: TMonofasia_gIBSMonoAdRem_gpBioDiferenca, n: 0 }] } };
export const TMonofasia_gIBSMonoAdValorem_gMonoPadrao: ComplexType<TMonofasia_gIBSMonoAdValorem_gMonoPadrao> = { id: "TMonofasia.gIBSMonoAdValorem.gMonoPadrao", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCMono", t: st_TDec1302RTC }, { e: "pAliqMonoUF", t: st_TDec_0302_04RTC }, { e: "vIBSMonoUF", t: st_TDec1302RTC }, { e: "pAliqMonoMun", t: st_TDec_0302_04RTC }, { e: "vIBSMonoMun", t: st_TDec1302RTC }, { e: "vIBSMono", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdValorem_gMonoReten: ComplexType<TMonofasia_gIBSMonoAdValorem_gMonoReten> = { id: "TMonofasia.gIBSMonoAdValorem.gMonoReten", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCMonoReten", t: st_TDec1302RTC }, { e: "pAliqMonoReten", t: st_TDec_0302_04RTC }, { e: "vIBSMonoReten", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdValorem_gMonoRet: ComplexType<TMonofasia_gIBSMonoAdValorem_gMonoRet> = { id: "TMonofasia.gIBSMonoAdValorem.gMonoRet", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSMonoRet", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdValorem_gpBioDiferenca: ComplexType<TMonofasia_gIBSMonoAdValorem_gpBioDiferenca> = { id: "TMonofasia.gIBSMonoAdValorem.gpBioDiferenca", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCBioComb", t: st_TDec1104RTC }, { e: "vIBSDiferenca", t: st_TDec1302RTC }] } };
export const TMonofasia_gIBSMonoAdValorem: ComplexType<TMonofasia_gIBSMonoAdValorem> = { id: "TMonofasia.gIBSMonoAdValorem", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gMonoPadrao", t: TMonofasia_gIBSMonoAdValorem_gMonoPadrao, n: 0 }, { e: "gMonoReten", t: TMonofasia_gIBSMonoAdValorem_gMonoReten, n: 0 }, { e: "gMonoRet", t: TMonofasia_gIBSMonoAdValorem_gMonoRet, n: 0 }, { e: "gpBioDiferenca", t: TMonofasia_gIBSMonoAdValorem_gpBioDiferenca, n: 0 }] } };
export const TMonofasia_gCBSMonoAdRem_gMonoPadrao: ComplexType<TMonofasia_gCBSMonoAdRem_gMonoPadrao> = { id: "TMonofasia.gCBSMonoAdRem.gMonoPadrao", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCMono", t: st_TDec1104RTC }, { e: "adRemCBS", t: st_TDec_0302_04RTC }, { e: "vCBSMono", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdRem_gMonoReten: ComplexType<TMonofasia_gCBSMonoAdRem_gMonoReten> = { id: "TMonofasia.gCBSMonoAdRem.gMonoReten", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCMonoReten", t: st_TDec1104RTC }, { e: "adRemCBSReten", t: st_TDec_0302_04RTC }, { e: "vCBSMonoReten", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdRem_gMonoRet: ComplexType<TMonofasia_gCBSMonoAdRem_gMonoRet> = { id: "TMonofasia.gCBSMonoAdRem.gMonoRet", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vCBSMonoRet", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdRem_gpBioDiferenca: ComplexType<TMonofasia_gCBSMonoAdRem_gpBioDiferenca> = { id: "TMonofasia.gCBSMonoAdRem.gpBioDiferenca", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCBioComb", t: st_TDec1104RTC }, { e: "vCBSDiferenca", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdRem: ComplexType<TMonofasia_gCBSMonoAdRem> = { id: "TMonofasia.gCBSMonoAdRem", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gMonoPadrao", t: TMonofasia_gCBSMonoAdRem_gMonoPadrao, n: 0 }, { e: "gMonoReten", t: TMonofasia_gCBSMonoAdRem_gMonoReten, n: 0 }, { e: "gMonoRet", t: TMonofasia_gCBSMonoAdRem_gMonoRet, n: 0 }, { e: "gpBioDiferenca", t: TMonofasia_gCBSMonoAdRem_gpBioDiferenca, n: 0 }] } };
export const TMonofasia_gCBSMonoAdValorem_gMonoPadrao: ComplexType<TMonofasia_gCBSMonoAdValorem_gMonoPadrao> = { id: "TMonofasia.gCBSMonoAdValorem.gMonoPadrao", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCMono", t: st_TDec1302RTC }, { e: "pAliqMonoCBS", t: st_TDec_0302_04RTC }, { e: "vCBSMono", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdValorem_gMonoReten: ComplexType<TMonofasia_gCBSMonoAdValorem_gMonoReten> = { id: "TMonofasia.gCBSMonoAdValorem.gMonoReten", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCMonoReten", t: st_TDec1302RTC }, { e: "pAliqMonoReten", t: st_TDec_0302_04RTC }, { e: "vCBSMonoReten", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdValorem_gMonoRet: ComplexType<TMonofasia_gCBSMonoAdValorem_gMonoRet> = { id: "TMonofasia.gCBSMonoAdValorem.gMonoRet", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vCBSMonoRet", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdValorem_gpBioDiferenca: ComplexType<TMonofasia_gCBSMonoAdValorem_gpBioDiferenca> = { id: "TMonofasia.gCBSMonoAdValorem.gpBioDiferenca", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qBCBioComb", t: st_TDec1104RTC }, { e: "vCBSDiferenca", t: st_TDec1302RTC }] } };
export const TMonofasia_gCBSMonoAdValorem: ComplexType<TMonofasia_gCBSMonoAdValorem> = { id: "TMonofasia.gCBSMonoAdValorem", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gMonoPadrao", t: TMonofasia_gCBSMonoAdValorem_gMonoPadrao, n: 0 }, { e: "gMonoReten", t: TMonofasia_gCBSMonoAdValorem_gMonoReten, n: 0 }, { e: "gMonoRet", t: TMonofasia_gCBSMonoAdValorem_gMonoRet, n: 0 }, { e: "gpBioDiferenca", t: TMonofasia_gCBSMonoAdValorem_gpBioDiferenca, n: 0 }] } };
export const TMonofasia: ComplexType<TMonofasia> = { id: "TMonofasia", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "s", i: [{ g: "c", i: [{ e: "gIBSMonoAdRem", t: TMonofasia_gIBSMonoAdRem, n: 0 }, { e: "gIBSMonoAdValorem", t: TMonofasia_gIBSMonoAdValorem, n: 0 }] }], n: 0 }, { g: "s", i: [{ g: "c", i: [{ e: "gCBSMonoAdRem", t: TMonofasia_gCBSMonoAdRem, n: 0 }, { e: "gCBSMonoAdValorem", t: TMonofasia_gCBSMonoAdValorem, n: 0 }] }], n: 0 }, { e: "vTotIBSMonoItem", t: st_TDec1302RTC }, { e: "vTotCBSMonoItem", t: st_TDec1302RTC }] } };
export const TTransfCred: ComplexType<TTransfCred> = { id: "TTransfCred", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "competApur", t: st_TCompetApur }, { e: "vIBS", t: st_TDec1302RTC }, { e: "vCBS", t: st_TDec1302RTC }] } };
export const TAjusteCompet: ComplexType<TAjusteCompet> = { id: "TAjusteCompet", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "competApur", t: st_TCompetApur }, { e: "vIBS", t: st_TDec1302RTC }, { e: "vCBS", t: st_TDec1302RTC }] } };
export const TTribSN_gIBSSN: ComplexType<TTribSN_gIBSSN> = { id: "TTribSN.gIBSSN", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pIBSSN", t: st_TDec_0302_04RTC }, { e: "vIBSSN", t: st_TDec1302RTC }] } };
export const TTribSN_gCBSSN: ComplexType<TTribSN_gCBSSN> = { id: "TTribSN.gCBSSN", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pCBSSN", t: st_TDec_0302_04RTC }, { e: "vCBSSN", t: st_TDec1302RTC }] } };
export const TTribSN: ComplexType<TTribSN> = { id: "TTribSN", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gIBSSN", t: TTribSN_gIBSSN, n: 0 }, { e: "gCBSSN", t: TTribSN_gCBSSN }] } };
export const TEstornoCred_NFe: ComplexType<TEstornoCred_NFe> = { id: "TEstornoCred_NFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSEstCred", t: st_TDec1302RTC }, { e: "vCBSEstCred", t: st_TDec1302RTC }, { e: "dPerda", t: st_TDataRTC, n: 0 }] } };
export const TCredPres: ComplexType<TCredPres> = { id: "TCredPres", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pCredPres", t: st_TDec_0302_04RTC }, { g: "c", i: [{ e: "vCredPres", t: st_TDec1302RTC }, { e: "vCredPresCondSus", t: st_TDec1302RTC }] }] } };
export const TCredPresOper: ComplexType<TCredPresOper> = { id: "TCredPresOper", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCCredPres", t: st_TDec1302RTC }, { e: "cCredPres", t: st_TcCredPres }, { e: "xDecPag", t: st$115, n: 0 }, { e: "gIBSCredPres", t: TCredPres, n: 0 }, { e: "gCBSCredPres", t: TCredPres, n: 0 }] } };
export const TCredPresIBSZFM: ComplexType<TCredPresIBSZFM> = { id: "TCredPresIBSZFM", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "competApur", t: st_TCompetApur }, { e: "tpCredPresIBSZFM", t: st_TTpCredPresIBSZFM }, { e: "vCredPresIBSZFM", t: st_TDec1302RTC }] } };
export const TTribNFe: ComplexType<TTribNFe> = { id: "TTribNFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CST", t: st_TCST }, { e: "cClassTrib", t: st_TcClassTrib }, { e: "indDoacao", t: st_TIndDoacao, n: 0 }, { g: "c", i: [{ e: "gIBSCBS", t: TCIBS_NFe }, { e: "gIBSCBSMono", t: TMonofasia }, { e: "gTransfCred", t: TTransfCred }, { e: "gAjusteCompet", t: TAjusteCompet }], n: 0 }, { e: "gTribSN", t: TTribSN, n: 0 }, { e: "gEstornoCred", t: TEstornoCred_NFe, n: 0 }, { g: "c", i: [{ e: "gCredPresOper", t: TCredPresOper }, { e: "gCredPresIBSZFM", t: TCredPresIBSZFM }], n: 0 }] } };
export const TNFe_infNFe_det_imposto: ComplexType<TNFe_infNFe_det_imposto> = { id: "TNFe.infNFe.det.imposto", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vTotTrib", t: st_TDec_1302, n: 0 }, { g: "c", i: [{ g: "s", i: [{ e: "ICMS", t: TNFe_infNFe_det_imposto_ICMS }, { e: "IPI", t: TIpi, n: 0 }, { e: "II", t: TNFe_infNFe_det_imposto_II, n: 0 }] }, { g: "s", i: [{ e: "IPI", t: TIpi, n: 0 }, { e: "ISSQN", t: TNFe_infNFe_det_imposto_ISSQN }] }], n: 0 }, { e: "PIS", t: TNFe_infNFe_det_imposto_PIS, n: 0 }, { e: "PISST", t: TNFe_infNFe_det_imposto_PISST, n: 0 }, { e: "COFINS", t: TNFe_infNFe_det_imposto_COFINS, n: 0 }, { e: "COFINSST", t: TNFe_infNFe_det_imposto_COFINSST, n: 0 }, { e: "ICMSUFDest", t: TNFe_infNFe_det_imposto_ICMSUFDest, n: 0 }, { e: "IS", t: TIS, n: 0 }, { e: "IBSCBS", t: TTribNFe, n: 0 }] } };
export const TNFe_infNFe_det_impostoDevol_IPI: ComplexType<TNFe_infNFe_det_impostoDevol_IPI> = { id: "TNFe.infNFe.det.impostoDevol.IPI", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIPIDevol", t: st_TDec_1302 }] } };
export const TNFe_infNFe_det_impostoDevol: ComplexType<TNFe_infNFe_det_impostoDevol> = { id: "TNFe.infNFe.det.impostoDevol", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "pDevol", t: st_TDec_0302Max100 }, { e: "IPI", t: TNFe_infNFe_det_impostoDevol_IPI }] } };
export const TNFe_infNFe_det_obsItem_obsCont: ComplexType<TNFe_infNFe_det_obsItem_obsCont> = { id: "TNFe.infNFe.det.obsItem.obsCont", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "xCampo", t: st$10, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$2 }] } };
export const TNFe_infNFe_det_obsItem_obsFisco: ComplexType<TNFe_infNFe_det_obsItem_obsFisco> = { id: "TNFe.infNFe.det.obsItem.obsFisco", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "xCampo", t: st$10, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$2 }] } };
export const TNFe_infNFe_det_obsItem: ComplexType<TNFe_infNFe_det_obsItem> = { id: "TNFe.infNFe.det.obsItem", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "obsCont", t: TNFe_infNFe_det_obsItem_obsCont, n: 0 }, { e: "obsFisco", t: TNFe_infNFe_det_obsItem_obsFisco, n: 0 }] } };
export const TNFe_infNFe_det_DFeReferenciado: ComplexType<TNFe_infNFe_det_DFeReferenciado> = { id: "TNFe.infNFe.det.DFeReferenciado", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "chaveAcesso", t: st_TChNFe }, { e: "nItem", t: st$30, n: 0 }, { e: "indRefPerda", t: st$4, n: 0 }] } };
export const TNFe_infNFe_det_gPagAntecipado_gRefNFe: ComplexType<TNFe_infNFe_det_gPagAntecipado_gRefNFe> = { id: "TNFe.infNFe.det.gPagAntecipado.gRefNFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "refNFe", t: st_TChNFe }] } };
export const TNFe_infNFe_det_gPagAntecipado: ComplexType<TNFe_infNFe_det_gPagAntecipado> = { id: "TNFe.infNFe.det.gPagAntecipado", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gRefNFe", t: TNFe_infNFe_det_gPagAntecipado_gRefNFe, x: 99 }] } };
export const TNFe_infNFe_det: ComplexType<TNFe_infNFe_det> = { id: "TNFe.infNFe.det", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "nItem", t: st$30, r: 1 }], c: { g: "s", i: [{ e: "prod", t: TNFe_infNFe_det_prod }, { e: "imposto", t: TNFe_infNFe_det_imposto }, { e: "impostoDevol", t: TNFe_infNFe_det_impostoDevol, n: 0 }, { e: "infAdProd", t: st$116, n: 0 }, { e: "obsItem", t: TNFe_infNFe_det_obsItem, n: 0 }, { e: "vItem", t: st_TDec_1302, n: 0 }, { e: "DFeReferenciado", t: TNFe_infNFe_det_DFeReferenciado, n: 0, x: 99 }, { e: "gPagAntecipado", t: TNFe_infNFe_det_gPagAntecipado, n: 0 }] } };
export const TNFe_infNFe_total_ICMSTot: ComplexType<TNFe_infNFe_total_ICMSTot> = { id: "TNFe.infNFe.total.ICMSTot", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBC", t: st_TDec_1302 }, { e: "vICMS", t: st_TDec_1302 }, { e: "vICMSDeson", t: st_TDec_1302 }, { e: "vFCPUFDest", t: st_TDec_1302, n: 0 }, { e: "vICMSUFDest", t: st_TDec_1302, n: 0 }, { e: "vICMSUFRemet", t: st_TDec_1302, n: 0 }, { e: "vFCP", t: st_TDec_1302 }, { e: "vBCST", t: st_TDec_1302 }, { e: "vST", t: st_TDec_1302 }, { e: "vFCPST", t: st_TDec_1302 }, { e: "vFCPSTRet", t: st_TDec_1302 }, { e: "qBCMono", t: st_TDec_1302, n: 0 }, { e: "vICMSMono", t: st_TDec_1302, n: 0 }, { e: "qBCMonoReten", t: st_TDec_1302, n: 0 }, { e: "vICMSMonoReten", t: st_TDec_1302, n: 0 }, { e: "qBCMonoRet", t: st_TDec_1302, n: 0 }, { e: "vICMSMonoRet", t: st_TDec_1302, n: 0 }, { e: "vProd", t: st_TDec_1302 }, { e: "vFrete", t: st_TDec_1302 }, { e: "vSeg", t: st_TDec_1302 }, { e: "vDesc", t: st_TDec_1302 }, { e: "vII", t: st_TDec_1302 }, { e: "vIPI", t: st_TDec_1302 }, { e: "vIPIDevol", t: st_TDec_1302 }, { e: "vPIS", t: st_TDec_1302 }, { e: "vCOFINS", t: st_TDec_1302 }, { e: "vOutro", t: st_TDec_1302 }, { e: "vNF", t: st_TDec_1302 }, { e: "vTotTrib", t: st_TDec_1302, n: 0 }] } };
export const TNFe_infNFe_total_ISSQNtot: ComplexType<TNFe_infNFe_total_ISSQNtot> = { id: "TNFe.infNFe.total.ISSQNtot", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vServ", t: st_TDec_1302Opc, n: 0 }, { e: "vBC", t: st_TDec_1302Opc, n: 0 }, { e: "vISS", t: st_TDec_1302Opc, n: 0 }, { e: "vPIS", t: st_TDec_1302Opc, n: 0 }, { e: "vCOFINS", t: st_TDec_1302Opc, n: 0 }, { e: "dCompet", t: st_TData }, { e: "vDeducao", t: st_TDec_1302Opc, n: 0 }, { e: "vOutro", t: st_TDec_1302Opc, n: 0 }, { e: "vDescIncond", t: st_TDec_1302Opc, n: 0 }, { e: "vDescCond", t: st_TDec_1302Opc, n: 0 }, { e: "vISSRet", t: st_TDec_1302Opc, n: 0 }, { e: "cRegTrib", t: st$117, n: 0 }] } };
export const TNFe_infNFe_total_retTrib: ComplexType<TNFe_infNFe_total_retTrib> = { id: "TNFe.infNFe.total.retTrib", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vRetPIS", t: st_TDec_1302Opc, n: 0 }, { e: "vRetCOFINS", t: st_TDec_1302Opc, n: 0 }, { e: "vRetCSLL", t: st_TDec_1302Opc, n: 0 }, { e: "vBCIRRF", t: st_TDec_1302Opc, n: 0 }, { e: "vIRRF", t: st_TDec_1302Opc, n: 0 }, { e: "vBCRetPrev", t: st_TDec_1302Opc, n: 0 }, { e: "vRetPrev", t: st_TDec_1302Opc, n: 0 }] } };
export const TISTot: ComplexType<TISTot> = { id: "TISTot", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIS", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gIBS_gIBSUF: ComplexType<TIBSCBSMonoTot_gIBS_gIBSUF> = { id: "TIBSCBSMonoTot.gIBS.gIBSUF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vIBSUF", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gIBS_gIBSMun: ComplexType<TIBSCBSMonoTot_gIBS_gIBSMun> = { id: "TIBSCBSMonoTot.gIBS.gIBSMun", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vIBSMun", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gIBS: ComplexType<TIBSCBSMonoTot_gIBS> = { id: "TIBSCBSMonoTot.gIBS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gIBSUF", t: TIBSCBSMonoTot_gIBS_gIBSUF }, { e: "gIBSMun", t: TIBSCBSMonoTot_gIBS_gIBSMun }, { e: "vIBS", t: st_TDec1302RTC }, { e: "vCredPres", t: st_TDec1302RTC }, { e: "vCredPresCondSus", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gCBS: ComplexType<TIBSCBSMonoTot_gCBS> = { id: "TIBSCBSMonoTot.gCBS", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vDif", t: st_TDec1302RTC }, { e: "vDevTrib", t: st_TDec1302RTC }, { e: "vCBS", t: st_TDec1302RTC }, { e: "vCredPres", t: st_TDec1302RTC }, { e: "vCredPresCondSus", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gMono: ComplexType<TIBSCBSMonoTot_gMono> = { id: "TIBSCBSMonoTot.gMono", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSMono", t: st_TDec1302RTC }, { e: "vCBSMono", t: st_TDec1302RTC }, { e: "vIBSMonoReten", t: st_TDec1302RTC }, { e: "vCBSMonoReten", t: st_TDec1302RTC }, { e: "vIBSMonoRet", t: st_TDec1302RTC }, { e: "vCBSMonoRet", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gEstornoCred: ComplexType<TIBSCBSMonoTot_gEstornoCred> = { id: "TIBSCBSMonoTot.gEstornoCred", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSEstCred", t: st_TDec1302RTC }, { e: "vCBSEstCred", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot_gTribSN: ComplexType<TIBSCBSMonoTot_gTribSN> = { id: "TIBSCBSMonoTot.gTribSN", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vIBSSN", t: st_TDec1302RTC }, { e: "vCBSSN", t: st_TDec1302RTC }] } };
export const TIBSCBSMonoTot: ComplexType<TIBSCBSMonoTot> = { id: "TIBSCBSMonoTot", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vBCIBSCBS", t: st_TDec1302RTC, n: 0 }, { e: "gIBS", t: TIBSCBSMonoTot_gIBS, n: 0 }, { e: "gCBS", t: TIBSCBSMonoTot_gCBS, n: 0 }, { e: "gMono", t: TIBSCBSMonoTot_gMono, n: 0 }, { e: "gEstornoCred", t: TIBSCBSMonoTot_gEstornoCred, n: 0 }, { e: "gTribSN", t: TIBSCBSMonoTot_gTribSN, n: 0 }] } };
export const TNFe_infNFe_total: ComplexType<TNFe_infNFe_total> = { id: "TNFe.infNFe.total", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vProdLiqTot", t: st_TDec_1302, n: 0 }, { e: "ICMSTot", t: TNFe_infNFe_total_ICMSTot }, { e: "ISSQNtot", t: TNFe_infNFe_total_ISSQNtot, n: 0 }, { e: "retTrib", t: TNFe_infNFe_total_retTrib, n: 0 }, { e: "ISTot", t: TISTot, n: 0 }, { e: "IBSCBSTot", t: TIBSCBSMonoTot, n: 0 }, { e: "vNFTot", t: st_TDec_1302, n: 0 }] } };
export const TNFe_infNFe_transp_transporta: ComplexType<TNFe_infNFe_transp_transporta> = { id: "TNFe.infNFe.transp.transporta", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }], n: 0 }, { e: "xNome", t: st$18, n: 0 }, { e: "IE", t: st_TIeDest, n: 0 }, { e: "xEnder", t: st$2, n: 0 }, { e: "xMun", t: st$2, n: 0 }, { e: "UF", t: st_TUf, n: 0 }] } };
export const TNFe_infNFe_transp_retTransp: ComplexType<TNFe_infNFe_transp_retTransp> = { id: "TNFe.infNFe.transp.retTransp", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "vServ", t: st_TDec_1302 }, { e: "vBCRet", t: st_TDec_1302 }, { e: "pICMSRet", t: st_TDec_0302a04 }, { e: "vICMSRet", t: st_TDec_1302 }, { e: "CFOP", t: st$41 }, { e: "cMunFG", t: st_TCodMunIBGE }] } };
export const TVeiculo: ComplexType<TVeiculo> = { id: "TVeiculo", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "placa", t: st$118 }, { e: "UF", t: st_TUf, n: 0 }, { e: "RNTC", t: st$10, n: 0 }] } };
export const TNFe_infNFe_transp_vol_lacres: ComplexType<TNFe_infNFe_transp_vol_lacres> = { id: "TNFe.infNFe.transp.vol.lacres", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nLacre", t: st$2 }] } };
export const TNFe_infNFe_transp_vol: ComplexType<TNFe_infNFe_transp_vol> = { id: "TNFe.infNFe.transp.vol", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qVol", t: st$119, n: 0 }, { e: "esp", t: st$2, n: 0 }, { e: "marca", t: st$2, n: 0 }, { e: "nVol", t: st$2, n: 0 }, { e: "pesoL", t: st_TDec_1203, n: 0 }, { e: "pesoB", t: st_TDec_1203, n: 0 }, { e: "lacres", t: TNFe_infNFe_transp_vol_lacres, n: 0, x: 5000 }] } };
export const TNFe_infNFe_transp: ComplexType<TNFe_infNFe_transp> = { id: "TNFe.infNFe.transp", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "modFrete", t: st$64 }, { e: "transporta", t: TNFe_infNFe_transp_transporta, n: 0 }, { e: "retTransp", t: TNFe_infNFe_transp_retTransp, n: 0 }, { g: "c", i: [{ g: "s", i: [{ e: "veicTransp", t: TVeiculo, n: 0 }, { e: "reboque", t: TVeiculo, n: 0, x: 5 }], n: 0 }, { e: "vagao", t: st$10, n: 0 }, { e: "balsa", t: st$10, n: 0 }] }, { e: "vol", t: TNFe_infNFe_transp_vol, n: 0, x: 5000 }] } };
export const TNFe_infNFe_cobr_fat: ComplexType<TNFe_infNFe_cobr_fat> = { id: "TNFe.infNFe.cobr.fat", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nFat", t: st$2, n: 0 }, { e: "vOrig", t: st_TDec_1302, n: 0 }, { e: "vDesc", t: st_TDec_1302, n: 0 }, { e: "vLiq", t: st_TDec_1302, n: 0 }] } };
export const TNFe_infNFe_cobr_dup: ComplexType<TNFe_infNFe_cobr_dup> = { id: "TNFe.infNFe.cobr.dup", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nDup", t: st$2, n: 0 }, { e: "dVenc", t: st_TData, n: 0 }, { e: "vDup", t: st_TDec_1302Opc }] } };
export const TNFe_infNFe_cobr: ComplexType<TNFe_infNFe_cobr> = { id: "TNFe.infNFe.cobr", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "fat", t: TNFe_infNFe_cobr_fat, n: 0 }, { e: "dup", t: TNFe_infNFe_cobr_dup, n: 0, x: 120 }] } };
export const TNFe_infNFe_pag_detPag_card: ComplexType<TNFe_infNFe_pag_detPag_card> = { id: "TNFe.infNFe.pag.detPag.card", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpIntegra", t: st$107 }, { e: "CNPJ", t: st_TCnpj, n: 0 }, { e: "tBand", t: st$120, n: 0 }, { e: "cAut", t: st$121, n: 0 }, { e: "CNPJReceb", t: st_TCnpj, n: 0 }, { e: "idTermPag", t: st$54, n: 0 }] } };
export const TNFe_infNFe_pag_detPag: ComplexType<TNFe_infNFe_pag_detPag> = { id: "TNFe.infNFe.pag.detPag", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "indPag", t: st$3, n: 0 }, { e: "tPag", t: st$120 }, { e: "xPag", t: st$18, n: 0 }, { e: "vPag", t: st_TDec_1302 }, { e: "dPag", t: st_TData, n: 0 }, { g: "s", i: [{ e: "CNPJPag", t: st_TCnpj }, { e: "UFPag", t: st_TUfEmi }], n: 0 }, { e: "card", t: TNFe_infNFe_pag_detPag_card, n: 0 }] } };
export const TNFe_infNFe_pag: ComplexType<TNFe_infNFe_pag> = { id: "TNFe.infNFe.pag", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "detPag", t: TNFe_infNFe_pag_detPag, x: 100 }, { e: "vTroco", t: st_TDec_1302, n: 0 }] } };
export const TNFe_infNFe_infIntermed: ComplexType<TNFe_infNFe_infIntermed> = { id: "TNFe.infNFe.infIntermed", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "idCadIntTran", t: st$18 }] } };
export const TPgtoVinc_gPgto: ComplexType<TPgtoVinc_gPgto> = { id: "TPgtoVinc.gPgto", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "nPag", t: st$30, r: 1 }, { a: "idTransacao", t: st$122, r: 1 }], c: { g: "s", i: [{ e: "tpMeioPgto", t: st$120 }, { e: "CNPJReceb", t: st_TCnpjRTC }, { e: "CNPJBasePSP", t: st_TCnpjBaseRTC }] } };
export const TPgtoVinc: ComplexType<TPgtoVinc> = { id: "TPgtoVinc", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "gPgto", t: TPgtoVinc_gPgto, x: 99 }] } };
export const TNFe_infNFe_infAdic_obsCont: ComplexType<TNFe_infNFe_infAdic_obsCont> = { id: "TNFe.infNFe.infAdic.obsCont", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "xCampo", t: st$10, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$2 }] } };
export const TNFe_infNFe_infAdic_obsFisco: ComplexType<TNFe_infNFe_infAdic_obsFisco> = { id: "TNFe.infNFe.infAdic.obsFisco", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "xCampo", t: st$10, r: 1 }], c: { g: "s", i: [{ e: "xTexto", t: st$2 }] } };
export const TNFe_infNFe_infAdic_procRef: ComplexType<TNFe_infNFe_infAdic_procRef> = { id: "TNFe.infNFe.infAdic.procRef", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nProc", t: st$2 }, { e: "indProc", t: st$64 }, { e: "tpAto", t: st$125, n: 0 }] } };
export const TNFe_infNFe_infAdic: ComplexType<TNFe_infNFe_infAdic> = { id: "TNFe.infNFe.infAdic", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "infAdFisco", t: st$123, n: 0 }, { e: "infCpl", t: st$124, n: 0 }, { e: "obsCont", t: TNFe_infNFe_infAdic_obsCont, n: 0, x: 10 }, { e: "obsFisco", t: TNFe_infNFe_infAdic_obsFisco, n: 0, x: 10 }, { e: "procRef", t: TNFe_infNFe_infAdic_procRef, n: 0, x: 100 }] } };
export const TNFe_infNFe_exporta: ComplexType<TNFe_infNFe_exporta> = { id: "TNFe.infNFe.exporta", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "UFSaidaPais", t: st_TUfEmi }, { e: "xLocExporta", t: st$2 }, { e: "xLocDespacho", t: st$2, n: 0 }] } };
export const TNFe_infNFe_compra: ComplexType<TNFe_infNFe_compra> = { id: "TNFe.infNFe.compra", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xNEmp", t: st$126, n: 0 }, { e: "xPed", t: st$2, n: 0 }, { e: "xCont", t: st$2, n: 0 }] } };
export const TNFe_infNFe_cana_forDia: ComplexType<TNFe_infNFe_cana_forDia> = { id: "TNFe.infNFe.cana.forDia", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "dia", t: st$129, r: 1 }], c: { g: "s", i: [{ e: "qtde", t: st_TDec_1110v }] } };
export const TNFe_infNFe_cana_deduc: ComplexType<TNFe_infNFe_cana_deduc> = { id: "TNFe.infNFe.cana.deduc", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xDed", t: st$2 }, { e: "vDed", t: st_TDec_1302 }] } };
export const TNFe_infNFe_cana: ComplexType<TNFe_infNFe_cana> = { id: "TNFe.infNFe.cana", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "safra", t: st$127 }, { e: "ref", t: st$128 }, { e: "forDia", t: TNFe_infNFe_cana_forDia, x: 31, u: ["dia"] }, { e: "qTotMes", t: st_TDec_1110v }, { e: "qTotAnt", t: st_TDec_1110v }, { e: "qTotGer", t: st_TDec_1110v }, { e: "deduc", t: TNFe_infNFe_cana_deduc, n: 0, x: 10 }, { e: "vFor", t: st_TDec_1302 }, { e: "vTotDed", t: st_TDec_1302 }, { e: "vLiqFor", t: st_TDec_1302 }] } };
export const TInfRespTec: ComplexType<TInfRespTec> = { id: "TInfRespTec", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "xContato", t: st$18 }, { e: "email", t: st$130 }, { e: "fone", t: st$21 }, { g: "s", i: [{ e: "idCSRT", t: st$120 }, { e: "hashCSRT", t: st$131 }], n: 0 }] } };
export const TNFe_infNFe_infSolicNFF: ComplexType<TNFe_infNFe_infSolicNFF> = { id: "TNFe.infNFe.infSolicNFF", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "xSolic", t: st$132 }] } };
export const TNFe_infNFe_agropecuario_defensivo: ComplexType<TNFe_infNFe_agropecuario_defensivo> = { id: "TNFe.infNFe.agropecuario.defensivo", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nReceituario", t: st$106 }, { e: "CPFRespTec", t: st_TCpf }] } };
export const TNFe_infNFe_agropecuario_guiaTransito: ComplexType<TNFe_infNFe_agropecuario_guiaTransito> = { id: "TNFe.infNFe.agropecuario.guiaTransito", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "tpGuia", t: st$105 }, { e: "UFGuia", t: st_TUfEmi }, { e: "serieGuia", t: st$55, n: 0 }, { e: "nGuia", t: st$133 }] } };
export const TNFe_infNFe_agropecuario: ComplexType<TNFe_infNFe_agropecuario> = { id: "TNFe.infNFe.agropecuario", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "c", i: [{ e: "defensivo", t: TNFe_infNFe_agropecuario_defensivo, x: 20 }, { e: "guiaTransito", t: TNFe_infNFe_agropecuario_guiaTransito }] } };
export const TRSAKeyValueType: ComplexType<TRSAKeyValueType> = { id: "TRSAKeyValueType", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "Modulus", t: st$134 }, { e: "Exponent", t: st$134 }] } };
export const TNFe_infNFe_infPAA_PAASignature: ComplexType<TNFe_infNFe_infPAA_PAASignature> = { id: "TNFe.infNFe.infPAA.PAASignature", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "SignatureValue", t: st$134 }, { e: "RSAKeyValue", t: TRSAKeyValueType }] } };
export const TNFe_infNFe_infPAA: ComplexType<TNFe_infNFe_infPAA> = { id: "TNFe.infNFe.infPAA", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "CNPJPAA", t: st_TCnpj }, { e: "PAASignature", t: TNFe_infNFe_infPAA_PAASignature }] } };
export const TNFe_infNFe: ComplexType<TNFe_infNFe> = { id: "TNFe.infNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }, { a: "Id", t: st$0, r: 1 }], c: { g: "s", i: [{ e: "ide", t: TNFe_infNFe_ide }, { e: "emit", t: TNFe_infNFe_emit }, { e: "avulsa", t: TNFe_infNFe_avulsa, n: 0 }, { e: "dest", t: TNFe_infNFe_dest, n: 0 }, { e: "retirada", t: TLocal, n: 0 }, { e: "entrega", t: TLocal, n: 0 }, { e: "autXML", t: TNFe_infNFe_autXML, n: 0, x: 10 }, { e: "det", t: TNFe_infNFe_det, x: 990 }, { e: "total", t: TNFe_infNFe_total }, { e: "transp", t: TNFe_infNFe_transp }, { e: "cobr", t: TNFe_infNFe_cobr, n: 0 }, { e: "pag", t: TNFe_infNFe_pag }, { e: "infIntermed", t: TNFe_infNFe_infIntermed, n: 0 }, { e: "gPgtoVinc", t: TPgtoVinc, n: 0, u: ["nPag","idTransacao"] }, { e: "infAdic", t: TNFe_infNFe_infAdic, n: 0 }, { e: "exporta", t: TNFe_infNFe_exporta, n: 0 }, { e: "compra", t: TNFe_infNFe_compra, n: 0 }, { e: "cana", t: TNFe_infNFe_cana, n: 0 }, { e: "infRespTec", t: TInfRespTec, n: 0 }, { e: "infSolicNFF", t: TNFe_infNFe_infSolicNFF, n: 0 }, { e: "agropecuario", t: TNFe_infNFe_agropecuario, n: 0 }, { e: "infPAA", t: TNFe_infNFe_infPAA, n: 0 }] } };
export const TNFe_infNFeSupl: ComplexType<TNFe_infNFeSupl> = { id: "TNFe.infNFeSupl", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "qrCode", t: st$135 }, { e: "urlChave", t: st$136 }] } };
export const SignedInfoType_CanonicalizationMethod: ComplexType<SignedInfoType_CanonicalizationMethod> = { id: "SignedInfoType.CanonicalizationMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$138, r: 1, f: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" }] };
export const SignedInfoType_SignatureMethod: ComplexType<SignedInfoType_SignatureMethod> = { id: "SignedInfoType.SignatureMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$138, r: 1, f: "http://www.w3.org/2000/09/xmldsig#rsa-sha1" }] };
export const TransformType: ComplexType<TransformType> = { id: "TransformType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st_TTransformURI, r: 1 }], c: { g: "s", i: [{ e: "XPath", t: st$140 }], n: 0, x: -1 } };
export const TransformsType: ComplexType<TransformsType> = { id: "TransformsType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "Transform", t: TransformType, n: 2, x: 2 }] } };
export const ReferenceType_DigestMethod: ComplexType<ReferenceType_DigestMethod> = { id: "ReferenceType.DigestMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$138, r: 1, f: "http://www.w3.org/2000/09/xmldsig#sha1" }] };
export const ReferenceType: ComplexType<ReferenceType> = { id: "ReferenceType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$137 }, { a: "URI", t: st$139, r: 1 }, { a: "Type", t: st$138 }], c: { g: "s", i: [{ e: "Transforms", t: TransformsType, u: ["Algorithm"] }, { e: "DigestMethod", t: ReferenceType_DigestMethod }, { e: "DigestValue", t: st_DigestValueType }] } };
export const SignedInfoType: ComplexType<SignedInfoType> = { id: "SignedInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$137 }], c: { g: "s", i: [{ e: "CanonicalizationMethod", t: SignedInfoType_CanonicalizationMethod }, { e: "SignatureMethod", t: SignedInfoType_SignatureMethod }, { e: "Reference", t: ReferenceType }] } };
export const SignatureValueType: ComplexType<SignatureValueType> = { id: "SignatureValueType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$137 }], tx: st$134 };
export const X509DataType: ComplexType<X509DataType> = { id: "X509DataType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "X509Certificate", t: st$134 }] } };
export const KeyInfoType: ComplexType<KeyInfoType> = { id: "KeyInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$137 }], c: { g: "s", i: [{ e: "X509Data", t: X509DataType }] } };
export const SignatureType: ComplexType<SignatureType> = { id: "SignatureType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$137 }], c: { g: "s", i: [{ e: "SignedInfo", t: SignedInfoType }, { e: "SignatureValue", t: SignatureValueType }, { e: "KeyInfo", t: KeyInfoType }] } };
export const TNFe: ComplexType<TNFe> = { id: "TNFe", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "infNFe", t: TNFe_infNFe, u: ["nItem"] }, { e: "infNFeSupl", t: TNFe_infNFeSupl, n: 0 }, { e: "Signature", t: SignatureType, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TProtNFe_infProt: ComplexType<TProtNFe_infProt> = { id: "TProtNFe.infProt", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "Id", t: st$137 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "chNFe", t: st_TChNFe }, { e: "dhRecbto", t: st_TDateTimeUTC }, { e: "nProt", t: st_TProt, n: 0 }, { e: "digVal", t: st_DigestValueType, n: 0 }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { g: "s", i: [{ e: "cMsg", t: st$27 }, { e: "xMsg", t: st$66 }], n: 0, x: 5 }] } };
export const TProtNFe: ComplexType<TProtNFe> = { id: "TProtNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "infProt", t: TProtNFe_infProt }, { e: "Signature", t: SignatureType, n: 0, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TNfeProc: ComplexType<TNfeProc> = { id: "TNfeProc", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "NFe", t: TNFe }, { e: "protNFe", t: TProtNFe }] } };
export const TEnviNFe: ComplexType<TEnviNFe> = { id: "TEnviNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "idLote", t: st_TIdLote }, { e: "indSinc", t: st$3 }, { e: "NFe", t: TNFe, x: 50 }] } };
export const TRetEnviNFe_infRec: ComplexType<TRetEnviNFe_infRec> = { id: "TRetEnviNFe.infRec", ns: "http://www.portalfiscal.inf.br/nfe", c: { g: "s", i: [{ e: "nRec", t: st_TRec }, { e: "tMed", t: st_TMed }] } };
export const TRetEnviNFe: ComplexType<TRetEnviNFe> = { id: "TRetEnviNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "cUF", t: st_TCodUfIBGE }, { e: "dhRecbto", t: st_TDateTimeUTC }, { g: "c", i: [{ e: "infRec", t: TRetEnviNFe_infRec, n: 0 }, { e: "protNFe", t: TProtNFe, n: 0 }] }] } };
export const TConsReciNFe: ComplexType<TConsReciNFe> = { id: "TConsReciNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "nRec", t: st_TRec }] } };
export const TRetConsReciNFe: ComplexType<TRetConsReciNFe> = { id: "TRetConsReciNFe", ns: "http://www.portalfiscal.inf.br/nfe", a: [{ a: "versao", t: st_TVerNFe, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "nRec", t: st_TRec }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "cUF", t: st_TCodUfIBGE }, { e: "dhRecbto", t: st_TDateTimeUTC }, { g: "s", i: [{ e: "cMsg", t: st$27 }, { e: "xMsg", t: st$141 }], n: 0 }, { e: "protNFe", t: TProtNFe, n: 0, x: 50 }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `NFe` (tipo TNFe). */
export const NFeElement: ElementoRaiz<TNFe> = { nome: "NFe", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TNFe };
/** Elemento raiz `nfeProc` (tipo TNfeProc). */
export const nfeProcElement: ElementoRaiz<TNfeProc> = { nome: "nfeProc", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TNfeProc };
/** Elemento raiz `enviNFe` (tipo TEnviNFe). */
export const enviNFeElement: ElementoRaiz<TEnviNFe> = { nome: "enviNFe", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TEnviNFe };
/** Elemento raiz `retEnviNFe` (tipo TRetEnviNFe). */
export const retEnviNFeElement: ElementoRaiz<TRetEnviNFe> = { nome: "retEnviNFe", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TRetEnviNFe };
/** Elemento raiz `consReciNFe` (tipo TConsReciNFe). */
export const consReciNFeElement: ElementoRaiz<TConsReciNFe> = { nome: "consReciNFe", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TConsReciNFe };
/** Elemento raiz `retConsReciNFe` (tipo TRetConsReciNFe). */
export const retConsReciNFeElement: ElementoRaiz<TRetConsReciNFe> = { nome: "retConsReciNFe", ns: "http://www.portalfiscal.inf.br/nfe", tipo: TRetConsReciNFe };
