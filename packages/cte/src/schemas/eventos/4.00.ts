// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_CTe_400_NT2026.005_RTC_SN_1.01. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * Eventos do CT-e 4.00: eventoCTe, retEventoCTe e procEventoCTe, com o detEvento (xs:any) ligado como dado aos schemas específicos do PL que o emitente ou o tomador registra.
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - cte/PL_CTe_400_NT2026.005_RTC_SN_1.01 (PL_CTe_400_NT2026.005 RTC SN_1.01.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "@sinete/schemas";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "cte/eventos/4.00",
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
 * Schema XML de validação do evento do cancelamento
 * 110111
 * xsd: tipo anônimo de evCancCTe
 */
export type evCancCTe = {
  /** Descrição do Evento - “Cancelamento” */
  descEvento: "Cancelamento";
  /**
   * Número do Protocolo de Status do CT-e
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Justificativa do Cancelamento
   * xsd:TJust, tamanho 15..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xJust: string;
};

/**
 * Grupo de Informações de Correção
 * xsd: tipo anônimo de evCCeCTe.infCorrecao
 */
export type evCCeCTe_infCorrecao = {
  /**
   * Indicar o grupo de informações que pertence o campoAlterado. Ex: ide
   * tamanho 1..20
   */
  grupoAlterado: string;
  /**
   * Nome do campo modificado do CT-e Original.
   * tamanho 1..20
   */
  campoAlterado: string;
  /**
   * Valor correspondente à alteração.
   * tamanho 1..500
   */
  valorAlterado: string;
  /**
   * Preencher com o indice do item alterado caso a alteração ocorra em uma lista.
   * OBS: O indice inicia sempre  em 1
   * pattern `[1-9][0-9]|0?[1-9]`
   */
  nroItemAlterado?: string;
};

/**
 * Schema XML de validação do evento carta de correção
 * 110110
 * xsd: tipo anônimo de evCCeCTe
 */
export type evCCeCTe = {
  /** Descrição do Evento - “Carta de Correção” */
  descEvento: "Carta de Correção" | "Carta de Correcao";
  /**
   * Grupo de Informações de Correção
   * ocorre 1..n
   */
  infCorrecao: evCCeCTe_infCorrecao[];
  /**
   * Condições de uso da Carta de Correção,
   * informar a literal :Condições de uso da Carta de Correção, informar a literal:
   * “A Carta de Correção é disciplinada pelo Art. 58-B do CONVÊNIO/SINIEF 06/89: Fica permitida a utilização de carta de correção, para regularização de erro ocorrido na emissão de documentos fiscais relativos à prestação de serviço de transporte, desde que o erro não esteja relacionado com: I - as variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade, valor da prestação;II - a correção de dados cadastrais que implique mudança do emitente, tomador, remetente ou do destinatário;III - a data de emissão ou de saída.” (texto com acentuação)  ou “A Carta de Correcao e disciplinada pelo Art. 58-B do CONVENIO/SINIEF 06/89: Fica permitida a utilizacao de carta de correcao, para regularizacao de erro ocorrido na emissao de documentos fiscais relativos a prestacao de servico de transporte, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da prestacao;II - a correcao de dados cadastrais que implique mudança do emitente, tomador, remetente ou do destinatario;III - a data de emissao ou de saida.” (texto sem acentuação)
   */
  xCondUso: "A Carta de Correção é disciplinada pelo Art. 58-B do CONVÊNIO/SINIEF 06/89: Fica permitida a utilização de carta de correção, para regularização de erro ocorrido na emissão de documentos fiscais relativos à prestação de serviço de transporte, desde que o erro não esteja relacionado com: I - as variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade, valor da prestação;II - a correção de dados cadastrais que implique mudança do emitente, tomador, remetente ou do destinatário;III - a data de emissão ou de saída." | "A Carta de Correcao e disciplinada pelo Art. 58-B do CONVENIO/SINIEF 06/89: Fica permitida a utilizacao de carta de correcao, para regularizacao de erro ocorrido na emissao de documentos fiscais relativos a prestacao de servico de transporte, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da prestacao;II - a correcao de dados cadastrais que implique mudanca do emitente, tomador, remetente ou do destinatario;III - a data de emissao ou de saida.";
};

/**
 * Grupo de informações das NF-e que foram entregues ao Destinatário
 * Informar o grupo apenas para CT-e com tipo de serviço Normal
 * xsd: tipo anônimo de evCECTe.infEntrega
 */
export type evCECTe_infEntrega = {
  /**
   * Chave de acesso da NF-e entregue
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chNFe: string;
};

/**
 * Schema XML de validação do evento comprovante de entrega eletrônico do CT-e
 * 110180
 * xsd: tipo anônimo de evCECTe
 */
export type evCECTe = {
  /** Descrição do Evento - “Comprovante de Entrega do CT-e” */
  descEvento: "Comprovante de Entrega do CT-e";
  /**
   * Número do Protocolo de autorização do CT-e
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Data e hora de conclusão da entrega da NF-e
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhEntrega: string;
  /**
   * Número do Documento de identificação da pessoa que recebeu a entrega
   * xsd:TString, tamanho 2..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc: string;
  /**
   * Nome da pessoa que recebeu a entrega
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
  /**
   * Latitude do ponto de entrega
   * xsd:TLatitude
   */
  latitude?: string;
  /**
   * Longitude do ponto de entrega
   * xsd:TLongitude
   */
  longitude?: string;
  /**
   * Hash (SHA1) no formato Base64 resultante da concatenação: Chave de acesso do CT-e + Base64 da imagem capturada da entrega (Exemplo: imagem capturada da assinatura eletrônica, digital do recebedor, foto, etc)
   * O hashCSRT é o resultado das funções SHA-1 e base64 do token CSRT fornecido pelo fisco + chave de acesso do DF-e. (Implementação em futura NT)
   * Observação: 28 caracteres são representados no schema como 20 bytes do tipo base64Binary
   * tamanho 20
   */
  hashEntrega: string;
  /**
   * Data e hora de geração do hash entrega
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhHashEntrega: string;
  /**
   * Grupo de informações das NF-e que foram entregues ao Destinatário
   * Informar o grupo apenas para CT-e com tipo de serviço Normal
   * ocorre 0..2000
   */
  infEntrega?: evCECTe_infEntrega[];
};

/**
 * Schema XML de validação do evento cancelamento do comprovante de entrega eletrônico do CT-e
 * 110181
 * xsd: tipo anônimo de evCancCECTe
 */
export type evCancCECTe = {
  /** Descrição do Evento - “Cancelamento do Comprovante de Entrega do CT-e” */
  descEvento: "Cancelamento do Comprovante de Entrega do CT-e";
  /**
   * Número do Protocolo de autorização do CT-e
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Número do Protocolo de autorização do evento a ser cancelado
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProtCE: string;
};

/**
 * Grupo de informações das NF-e que não tiveram sucesso na entrega ao Destinatário
 * Informar o grupo apenas para CT-e com tipo de serviço Normal
 * xsd: tipo anônimo de evIECTe.infEntrega
 */
export type evIECTe_infEntrega = {
  /**
   * Chave de acesso da NF-e com insucesso na tentativa de entrega
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chNFe: string;
};

/**
 * Schema XML de validação do evento insucesso na entrega eletrônico do CT-e
 * 110190
 * xsd: tipo anônimo de evIECTe
 */
export type evIECTe = {
  /** Descrição do Evento - “Insucesso na Entrega do CT-e” */
  descEvento: "Insucesso na Entrega do CT-e";
  /**
   * Número do Protocolo de autorização do CT-e
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Data e hora da tentativa da entrega da NF-e
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhTentativaEntrega: string;
  /**
   * Número da tentativa de entrega que não teve insucesso
   * pattern `[0-9]{3}`
   */
  nTentativa?: string;
  /**
   * Motivo do insucesso
   * 1- Recebedor não encontrado;
   * 2- Recusa do recebedor;
   * 3- Endereço inexistente;
   * 4- Outros (exige informar justificativa)
   */
  tpMotivo: "1" | "2" | "3" | "4";
  /**
   * Justificativa do Motivo de insucesso, informar apenas para tpMotivo = 4
   * xsd:TString, tamanho 15..256, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xJustMotivo?: string;
  /**
   * Latitude do ponto de entrega
   * xsd:TLatitude
   */
  latitude?: string;
  /**
   * Longitude do ponto de entrega
   * xsd:TLongitude
   */
  longitude?: string;
  /**
   * Hash (SHA1) no formato Base64 resultante da concatenação: Chave de acesso do CT-e + Base64 da imagem capturada da tentativa com insucesso da entrega (Exemplo: foto do local que não recebeu a entrega ou do local sem recebedor)
   * O hashCSRT é o resultado das funções SHA-1 e base64 do token CSRT fornecido pelo fisco + chave de acesso do DF-e. (Implementação em futura NT)
   * Observação: 28 caracteres são representados no schema como 20 bytes do tipo base64Binary
   * tamanho 20
   */
  hashTentativaEntrega?: string;
  /**
   * Data e hora de geração do hash tentativa entrega
   * Formato AAAA-MM-DDTHH:MM:DD TZD
   * xsd:TDateTimeUTC
   */
  dhHashTentativaEntrega?: string;
  /**
   * Grupo de informações das NF-e que não tiveram sucesso na entrega ao Destinatário
   * Informar o grupo apenas para CT-e com tipo de serviço Normal
   * ocorre 0..2000
   */
  infEntrega?: evIECTe_infEntrega[];
};

/**
 * Schema XML de validação do evento cancelamento do insucesso de entrega eletrônico do CT-e
 * 110191
 * xsd: tipo anônimo de evCancIECTe
 */
export type evCancIECTe = {
  /** Descrição do Evento - “Cancelamento do Insucesso de Entrega do CT-e” */
  descEvento: "Cancelamento do Insucesso de Entrega do CT-e";
  /**
   * Número do Protocolo de autorização do CT-e
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Número do Protocolo de autorização do evento a ser cancelado
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProtIE: string;
};

/**
 * Schema XML de validação do evento Prestação do Serviço em Desacordo 610110
 * xsd: tipo anônimo de evPrestDesacordo
 */
export type evPrestDesacordo = {
  /** Descrição do Evento - “Prestação do Serviço em Desacordo” */
  descEvento: "Prestação do Serviço em Desacordo" | "Prestacao do Servico em Desacordo";
  /** Indicador de operação em desacordo */
  indDesacordoOper: "1";
  /**
   * Observações do tomador
   * tamanho 15..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xObs: string;
};

/**
 * Schema XML de validação do evento Cancelamento Prestação do Serviço em Desacordo 610111
 * xsd: tipo anônimo de evCancPrestDesacordo
 */
export type evCancPrestDesacordo = {
  /** Descrição do Evento - “Cancelamento Prestação do Serviço em Desacordo” */
  descEvento: "Cancelamento Prestação do Serviço em Desacordo" | "Cancelamento Prestacao do Servico em Desacordo";
  /**
   * Protocolo do evento que será cancelado
   * Informar o número do protocolo de autorização do evento de prestação de serviço em desacordo que será cancelado
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProtEvPrestDes: string;
};

/**
 * Schema XML de validação do evento Registro Multimodal 110160
 * xsd: tipo anônimo de evRegMultimodal
 */
export type evRegMultimodal = {
  /** Descrição do Evento - “Registro Multimodal” */
  descEvento: "Registro Multimodal";
  /**
   * Informação complementar sobre o registro, indicação do tipo de documento utilizado e demais situações ocorridas no Multimodal (Texto Livre).
   * tamanho 15..1000, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xRegistro: string;
  /**
   * Numero do Documento lançado no CT-e Multimodal
   * tamanho 1..44, pattern `[0-9]{1,44}`
   */
  nDoc?: string;
};

/**
 * Informações das Espécies transportadas
 * xsd: tipo anônimo de evGTV.infGTV.infEspecie
 */
export type evGTV_infGTV_infEspecie = {
  /**
   * Tipo da Espécie
   * 1 - Numerário
   * 2 - Cheque
   * 3 - Moeda
   * 4 - Outros
   */
  tpEspecie: "1" | "2" | "3" | "4";
  /**
   * Valor Transportada em Espécie indicada
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vEspecie?: string;
};

/**
 * Tipo Sigla da UF
 * xsd:TUf
 */
export type TUf = "AC" | "AL" | "AM" | "AP" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MG" | "MS" | "MT" | "PA" | "PB" | "PE" | "PI" | "PR" | "RJ" | "RN" | "RO" | "RR" | "RS" | "SC" | "SE" | "SP" | "TO" | "EX";

/**
 * Informações do Remetente da GTV
 * xsd: tipo anônimo de evGTV.infGTV.rem
 */
export type evGTV_infGTV_rem = {
  /**
   * Inscrição Estadual
   * Informar a IE do remetente ou ISENTO se remetente é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o remetente não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
  /**
   * Razão social ou nome do remetente
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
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
 * Informações do Destinatário da GTV
 * xsd: tipo anônimo de evGTV.infGTV.dest
 */
export type evGTV_infGTV_dest = {
  /**
   * Inscrição Estadual
   * Informar a IE do destinatário ou ISENTO se remetente é contribuinte do ICMS isento de inscrição no cadastro de contribuintes do ICMS. Caso o remetente não seja contribuinte do ICMS não informar o conteúdo.
   * xsd:TIeDest, tamanho 0..14, pattern `[0-9]{0,14}|ISENTO`
   */
  IE?: string;
  /**
   * Sigla da UF
   * Informar EX para operações com o exterior.
   * xsd:TUf
   */
  UF: TUf;
  /**
   * Razão social ou nome do destinatário
   * xsd:TString, tamanho 2..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xNome: string;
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
 * Grupo de Informações das GTV
 * xsd: tipo anônimo de evGTV.infGTV
 */
export type evGTV_infGTV = {
  /**
   * Número da GTV
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDoc: string;
  /**
   * Identificador para diferenciar GTV de mesmo número (Usar número do AIDF ou  identificador interno da empresa),
   * xsd:TString, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  id: string;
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
   * Número Dígito Verificador
   * xsd:TString, tamanho 1..1, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  nDV: string;
  /**
   * Quantidade de volumes/malotes
   * xsd:TDec_1104, pattern `0|0\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\.[0-9]{4})?`
   */
  qCarga: string;
  /**
   * Informações das Espécies transportadas
   * ocorre 1..n
   */
  infEspecie: evGTV_infGTV_infEspecie[];
  /** Informações do Remetente da GTV */
  rem: evGTV_infGTV_rem;
  /** Informações do Destinatário da GTV */
  dest: evGTV_infGTV_dest;
  /**
   * Placa do veículo
   * xsd:TPlaca, pattern `[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}`
   */
  placa?: string;
  /**
   * UF em que veículo está licenciado
   * Sigla da UF de licenciamento do veículo.
   * xsd:TUf
   */
  UF?: TUf;
  /**
   * RNTRC do transportador
   * pattern `[0-9]{8}|ISENTO`
   */
  RNTRC?: string;
};

/**
 * Schema XML de validação do evento informações da GTV 110170
 * xsd: tipo anônimo de evGTV
 */
export type evGTV = {
  /** Descrição do Evento - “Informações da GTV” */
  descEvento: "Informações da GTV" | "Informacoes da GTV";
  /**
   * Grupo de Informações das GTV
   * ocorre 1..n
   */
  infGTV: evGTV_infGTV[];
};

/**
 * Grupo de informações do crédito presumido do IBS
 * xsd: tipo anônimo de evApropriaCredPres.gIBSCredPres
 */
export type evApropriaCredPres_gIBSCredPres = {
  /**
   * Percentual do Crédito Presumido
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredPres: string;
  /**
   * Valor do Crédito Presumido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPres: string;
};

/**
 * Grupo de informações do crédito presumido da CBS
 * xsd: tipo anônimo de evApropriaCredPres.gCBSCredPres
 */
export type evApropriaCredPres_gCBSCredPres = {
  /**
   * Percentual do Crédito Presumido
   * xsd:TDec_0302_04RTC, pattern `0|0\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\.[0-9]{2,4})?`
   */
  pCredPres: string;
  /**
   * Valor do Crédito Presumido
   * xsd:TDec1302RTC, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPres: string;
};

/**
 * Schema XML de validação do evento de Apropriação de crédito presumido - 211110
 * xsd: tipo anônimo de evApropriaCredPres
 */
export type evApropriaCredPres = {
  /** Descrição do Evento - “Apropriação Credito Presumido” */
  descEvento: "Apropriação Credito Presumido" | "Apropriacao Credito Presumido";
  /**
   * Valor da base de cálculo do item
   * Valor total da base de cálculo da operação do crédito presumido
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vBCCredPres: string;
  /**
   * Código de Classificação do Crédito presumido, conforme tabela cCredPres (Anexo IV)
   * pattern `\d{2}`
   */
  cCredPres: string;
  /** Grupo de informações do crédito presumido do IBS */
  gIBSCredPres?: evApropriaCredPres_gIBSCredPres;
  /** Grupo de informações do crédito presumido da CBS */
  gCBSCredPres?: evApropriaCredPres_gCBSCredPres;
  /**
   * Declaração de Pagamento ao TAC/MEI.
   * Preencher conforme exigência do indicador ind_xDecPag da tabela cCredPres, mediante o uso de um dos literais apresentados a seguir:
   * “Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico a que se refere este evento: I – já ter efetuado o pagamento integral do valor da prestação do serviço ao transportador, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II – estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais.” (texto com acentuação)
   * “Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico a que se refere este evento: I – ja ter efetuado o pagamento integral do valor da prestacao do servico ao transportador, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II – estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.” (texto sem acentuação)
   */
  xDecPag?: "Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico a que se refere este evento: I – já ter efetuado o pagamento integral do valor da prestação do serviço ao transportador, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II – estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais." | "Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico a que se refere este evento: I – ja ter efetuado o pagamento integral do valor da prestacao do servico ao transportador, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II – estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.";
};

/**
 * Schema XML de validação do evento estorno de apropriação do crédito presumido 211111
 * xsd: tipo anônimo de evEstornoApropCredPres
 */
export type evEstornoApropCredPres = {
  /**
   * Descrição do Evento - “Estorno
   * da Apropriação do Crédito
   * Presumido”
   */
  descEvento: "Estorno da Apropriação do Crédito Presumido" | "Estorno da Apropriacao do Credito Presumido";
  /**
   * Número do Protocolo de autorização do DFe
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt: string;
  /**
   * Número do Protocolo de autorização do evento de apropriação de credito presumido
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProtApropCredPres: string;
  /**
   * Identificação do evento composta por Chave de acesso + codigo do tipo de evento + número sequencial do evento
   * xsd:TString
   */
  idEvento: string;
  /**
   * Valor do estorno do crédito presumido de IBS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresIBS: string;
  /**
   * Valor do estorno do crédito presumido da CBS
   * xsd:TDec_1302, pattern `0|0\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\.[0-9]{2})?`
   */
  vCredPresCBS: string;
};

/**
 * Detalhamento do evento específico
 * xsd: tipo anônimo de TEvento.infEvento.detEvento
 */
export type TEvento_infEvento_detEvento = {
  /** @attribute pattern `4\.(0[0-9]|[1-9][0-9])` */
  versaoEvento: string;
} & (
  ({
  /**
   * Schema XML de validação do evento do cancelamento
   * 110111
   */
  evCancCTe: evCancCTe;
  evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /**
   * Schema XML de validação do evento carta de correção
   * 110110
   */
  evCCeCTe: evCCeCTe;
  evCancCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /**
   * Schema XML de validação do evento comprovante de entrega eletrônico do CT-e
   * 110180
   */
  evCECTe: evCECTe;
  evCancCTe?: never; evCCeCTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /**
   * Schema XML de validação do evento cancelamento do comprovante de entrega eletrônico do CT-e
   * 110181
   */
  evCancCECTe: evCancCECTe;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /**
   * Schema XML de validação do evento insucesso na entrega eletrônico do CT-e
   * 110190
   */
  evIECTe: evIECTe;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /**
   * Schema XML de validação do evento cancelamento do insucesso de entrega eletrônico do CT-e
   * 110191
   */
  evCancIECTe: evCancIECTe;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento Prestação do Serviço em Desacordo 610110 */
  evPrestDesacordo: evPrestDesacordo;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento Cancelamento Prestação do Serviço em Desacordo 610111 */
  evCancPrestDesacordo: evCancPrestDesacordo;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento Registro Multimodal 110160 */
  evRegMultimodal: evRegMultimodal;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evGTV?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento informações da GTV 110170 */
  evGTV: evGTV;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evApropriaCredPres?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento de Apropriação de crédito presumido - 211110 */
  evApropriaCredPres: evApropriaCredPres;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evEstornoApropCredPres?: never;
})
  | ({
  /** Schema XML de validação do evento estorno de apropriação do crédito presumido 211111 */
  evEstornoApropCredPres: evEstornoApropCredPres;
  evCancCTe?: never; evCCeCTe?: never; evCECTe?: never; evCancCECTe?: never; evIECTe?: never; evCancIECTe?: never; evPrestDesacordo?: never; evCancPrestDesacordo?: never; evRegMultimodal?: never; evGTV?: never; evApropriaCredPres?: never;
})
);

/**
 * Grupo de informações do pedido de registro de evento da Nota Fiscal Fácil
 * xsd: tipo anônimo de TEvento.infEvento.infSolicNFF
 */
export type TEvento_infEvento_infSolicNFF = {
  /**
   * Solicitação do pedido de registro de evento da NFF.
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
 * xsd: tipo anônimo de TEvento.infEvento.infPAA.PAASignature
 */
export type TEvento_infEvento_infPAA_PAASignature = {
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
 * xsd: tipo anônimo de TEvento.infEvento.infPAA
 */
export type TEvento_infEvento_infPAA = {
  /**
   * CNPJ do Provedor de Assinatura e Autorização
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJPAA: string;
  /** Assinatura RSA do Emitente para DFe gerados por PAA */
  PAASignature: TEvento_infEvento_infPAA_PAASignature;
};

/**
 * Tipo Código de orgão (UF da tabela do IBGE + 90 SUFRAMA + 91 RFB +  94 SVC-RS + 95 SVC-SP + 96  Sinc. Chaves do RS para SVSP
 * xsd:TCOrgaoIBGE
 */
export type TCOrgaoIBGE = "11" | "12" | "13" | "14" | "15" | "16" | "17" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "31" | "32" | "33" | "35" | "41" | "42" | "43" | "50" | "51" | "52" | "53" | "90" | "91" | "93" | "94" | "95" | "96";

/**
 * Tipo Ambiente
 * xsd:TAmb
 */
export type TAmb = "1" | "2";

/** xsd: tipo anônimo de TEvento.infEvento */
export type TEvento_infEvento = {
  /**
   * Identificador da TAG a ser assinada, a regra de formação do Id é:
   * “ID” + tpEvento +  chave do CT-e + nSeqEvento
   * @attribute pattern `ID[0-9]{12}[A-Z0-9]{12}[0-9]{29}`
   */
  Id: string;
  /**
   * Código do órgão de recepção do Evento. Utilizar a Tabela do IBGE extendida, utilizar 90 para identificar SUFRAMA
   * xsd:TCOrgaoIBGE
   */
  cOrgao: TCOrgaoIBGE;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Chave de Acesso do CT-e vinculado ao evento
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
  /**
   * Data e Hora do Evento, formato UTC (AAAA-MM-DDThh:mm:ssTZD)
   * xsd:TDateTimeUTC
   */
  dhEvento: string;
  /**
   * Tipo do Evento
   * pattern `[0-9]{6}`
   */
  tpEvento: string;
  /**
   * Seqüencial do evento para o mesmo tipo de evento.  Para maioria dos eventos será 1, nos casos em que possa existir mais de um evento o autor do evento deve numerar de forma seqüencial.
   * pattern `[0-9]{1,3}`
   */
  nSeqEvento: string;
  /** Detalhamento do evento específico */
  detEvento: TEvento_infEvento_detEvento;
  /** Grupo de informações do pedido de registro de evento da Nota Fiscal Fácil */
  infSolicNFF?: TEvento_infEvento_infSolicNFF;
  /** Grupo de Informação do Provedor de Assinatura e Autorização */
  infPAA?: TEvento_infEvento_infPAA;
} & (
  ({
  /**
   * CNPJ do emissor do evento
   * xsd:TCnpj, pattern `[A-Z0-9]{12}[0-9]{2}`
   */
  CNPJ: string;
  CPF?: never;
})
  | ({
  /**
   * CPF do emissor do evento
   * Informar zeros não significativos.
   * Usar com série específica 920-969 para emitente pessoa física com inscrição estadual
   * xsd:TCpf, pattern `[0-9]{11}`
   */
  CPF: string;
  CNPJ?: never;
})
);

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
 * Tipo Evento
 * xsd: TEvento
 */
export type TEvento = {
  /** @attribute xsd:TVerEvento, pattern `4\.00` */
  versao: string;
  infEvento: TEvento_infEvento;
  Signature: SignatureType;
};

/** xsd: tipo anônimo de TRetEvento.infEvento */
export type TRetEvento_infEvento = {
  /** @attribute pattern `ID[0-9]{15}` */
  Id?: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que recebeu o Evento
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Código do órgão de recepção do Evento. Utilizar a Tabela do IBGE extendida, utilizar 90 para identificar SUFRAMA
   * xsd:TCOrgaoIBGE
   */
  cOrgao: TCOrgaoIBGE;
  /**
   * Código do status da registro do Evento
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do registro do Evento
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * Chave de Acesso CT-e vinculado
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe?: string;
  /**
   * Tipo do Evento vinculado
   * pattern `[0-9]{6}`
   */
  tpEvento?: string;
  /**
   * Descrição do Evento
   * xsd:TString, tamanho 4..60, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xEvento?: string;
  /**
   * Seqüencial do evento
   * pattern `[0-9]{1,3}`
   */
  nSeqEvento?: string;
  /**
   * Data e Hora de do recebimento do evento ou do registro do evento formato AAAA-MM-DDThh:mm:ssTZD
   * xsd:TDateTimeUTC
   */
  dhRegEvento?: string;
  /**
   * Número do protocolo de registro do evento
   * xsd:TProt, pattern `[0-9]{15}`
   */
  nProt?: string;
};

/**
 * Tipo retorno do Evento
 * xsd: TRetEvento
 */
export type TRetEvento = {
  /** @attribute xsd:TVerEvento, pattern `4\.00` */
  versao: string;
  infEvento: TRetEvento_infEvento;
  Signature?: SignatureType;
};

/**
 * Pedido de Registro de Eventos de CT-e processado
 * xsd: tipo anônimo de procEventoCTe
 */
export type procEventoCTe = {
  /** @attribute xsd:TVerEvento, pattern `4\.00` */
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
  eventoCTe: TEvento;
  retEventoCTe: TRetEvento;
};


// ---------- descritores de tipo simples ----------
const st_TVerEvento: SimpleType = { b: "string", p: [["4\\.00"]], nm: "TVerEvento" };
const st$0: SimpleType = { b: "ID", p: [["ID[0-9]{12}[A-Z0-9]{12}[0-9]{29}"]] };
const st_TCOrgaoIBGE: SimpleType = { b: "string", e: ["11","12","13","14","15","16","17","21","22","23","24","25","26","27","28","29","31","32","33","35","41","42","43","50","51","52","53","90","91","93","94","95","96"], nm: "TCOrgaoIBGE" };
const st_TAmb: SimpleType = { b: "string", e: ["1","2"], nm: "TAmb" };
const st_TCnpj: SimpleType = { b: "string", p: [["[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpj" };
const st_TCpf: SimpleType = { b: "string", p: [["[0-9]{11}"]], nm: "TCpf" };
const st_TChDFe: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st_TDateTimeUTC: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))T(20|21|22|23|[0-1]\\d):[0-5]\\d:[0-5]\\d([\\-,\\+](0[0-9]|10|11):00|([\\+](12):00))"]], nm: "TDateTimeUTC" };
const st$1: SimpleType = { b: "string", p: [["[0-9]{6}"]] };
const st$2: SimpleType = { b: "string", p: [["[0-9]{1,3}"]] };
const st$3: SimpleType = { b: "string", p: [["4\\.(0[0-9]|[1-9][0-9])"]] };
const st$4: SimpleType = { b: "string", e: ["Cancelamento"] };
const st_TProt: SimpleType = { b: "string", p: [["[0-9]{15}"]], nm: "TProt" };
const st_TJust: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 255, nm: "TJust" };
const st$5: SimpleType = { b: "string", e: ["Carta de Correção","Carta de Correcao"] };
const st$6: SimpleType = { b: "string", mn: 1, mx: 20 };
const st$7: SimpleType = { b: "string", mn: 1, mx: 500 };
const st$8: SimpleType = { b: "string", p: [["[1-9][0-9]|0?[1-9]"]] };
const st$9: SimpleType = { b: "string", e: ["A Carta de Correção é disciplinada pelo Art. 58-B do CONVÊNIO/SINIEF 06/89: Fica permitida a utilização de carta de correção, para regularização de erro ocorrido na emissão de documentos fiscais relativos à prestação de serviço de transporte, desde que o erro não esteja relacionado com: I - as variáveis que determinam o valor do imposto tais como: base de cálculo, alíquota, diferença de preço, quantidade, valor da prestação;II - a correção de dados cadastrais que implique mudança do emitente, tomador, remetente ou do destinatário;III - a data de emissão ou de saída.","A Carta de Correcao e disciplinada pelo Art. 58-B do CONVENIO/SINIEF 06/89: Fica permitida a utilizacao de carta de correcao, para regularizacao de erro ocorrido na emissao de documentos fiscais relativos a prestacao de servico de transporte, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da prestacao;II - a correcao de dados cadastrais que implique mudanca do emitente, tomador, remetente ou do destinatario;III - a data de emissao ou de saida."] };
const st$10: SimpleType = { b: "string", e: ["Comprovante de Entrega do CT-e"] };
const st$11: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 20, nm: "TString" };
const st$12: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 60, nm: "TString" };
const st_TLatitude: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[0-9]\\.[0-9]{6}|[1-8][0-9]\\.[0-9]{6}|90\\.[0-9]{6}|-[0-9]\\.[0-9]{6}|-[1-8][0-9]\\.[0-9]{6}|-90\\.[0-9]{6}"]], nm: "TLatitude" };
const st_TLongitude: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[0-9]\\.[0-9]{6}|[1-9][0-9]\\.[0-9]{6}|1[0-7][0-9]\\.[0-9]{6}|180\\.[0-9]{6}|-[0-9]\\.[0-9]{6}|-[1-9][0-9]\\.[0-9]{6}|-1[0-7][0-9]\\.[0-9]{6}|-180\\.[0-9]{6}"]], nm: "TLongitude" };
const st$13: SimpleType = { b: "base64Binary", l: 20 };
const st$14: SimpleType = { b: "string", e: ["Cancelamento do Comprovante de Entrega do CT-e"] };
const st$15: SimpleType = { b: "string", e: ["Insucesso na Entrega do CT-e"] };
const st$16: SimpleType = { b: "string", p: [["[0-9]{3}"]] };
const st$17: SimpleType = { b: "string", e: ["1","2","3","4"] };
const st$18: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 256, nm: "TString" };
const st$19: SimpleType = { b: "string", e: ["Cancelamento do Insucesso de Entrega do CT-e"] };
const st$20: SimpleType = { b: "string", e: ["Prestação do Serviço em Desacordo","Prestacao do Servico em Desacordo"] };
const st$21: SimpleType = { b: "string", e: ["1"] };
const st$22: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 255 };
const st$23: SimpleType = { b: "string", e: ["Cancelamento Prestação do Serviço em Desacordo","Cancelamento Prestacao do Servico em Desacordo"] };
const st$24: SimpleType = { b: "string", e: ["Registro Multimodal"] };
const st$25: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 15, mx: 1000 };
const st$26: SimpleType = { b: "string", p: [["[0-9]{1,44}"]], mn: 1, mx: 44 };
const st$27: SimpleType = { b: "string", e: ["Informações da GTV","Informacoes da GTV"] };
const st$28: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TString" };
const st$29: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 3, nm: "TString" };
const st_TData: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))"]], nm: "TData" };
const st$30: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 1, nm: "TString" };
const st_TDec_1104: SimpleType = { b: "string", p: [["0|0\\.[0-9]{4}|[1-9]{1}[0-9]{0,10}(\\.[0-9]{4})?"]], nm: "TDec_1104" };
const st_TDec_1302: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec_1302" };
const st_TCnpjOpc: SimpleType = { b: "string", p: [["[0-9]{0}|[A-Z0-9]{12}[0-9]{2}"]], nm: "TCnpjOpc" };
const st$31: SimpleType = { b: "string", p: [["[0-9]{0,14}|ISENTO"]], mx: 14, nm: "TIeDest" };
const st_TUf: SimpleType = { b: "string", e: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO","EX"], nm: "TUf" };
const st_TPlaca: SimpleType = { b: "string", p: [["[A-Z]{2,3}[0-9]{4}|[A-Z]{3,4}[0-9]{3}|[A-Z0-9]{7}"]], nm: "TPlaca" };
const st$32: SimpleType = { b: "string", p: [["[0-9]{8}|ISENTO"]] };
const st$33: SimpleType = { b: "string", e: ["Apropriação Credito Presumido","Apropriacao Credito Presumido"] };
const st$34: SimpleType = { b: "string", p: [["\\d{2}"]] };
const st_TDec_0302_04RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2,4}|[1-9]{1}[0-9]{0,2}(\\.[0-9]{2,4})?"]], nm: "TDec_0302_04RTC" };
const st_TDec1302RTC: SimpleType = { b: "string", p: [["0|0\\.[0-9]{2}|[1-9]{1}[0-9]{0,12}(\\.[0-9]{2})?"]], nm: "TDec1302RTC" };
const st$35: SimpleType = { b: "string", e: ["Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico a que se refere este evento: I – já ter efetuado o pagamento integral do valor da prestação do serviço ao transportador, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II – estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais.","Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico a que se refere este evento: I – ja ter efetuado o pagamento integral do valor da prestacao do servico ao transportador, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II – estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais."] };
const st$36: SimpleType = { b: "string", e: ["Estorno da Apropriação do Crédito Presumido","Estorno da Apropriacao do Credito Presumido"] };
const st$37: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"],["[0-9]{12}[A-Z0-9]{12}[0-9]{29}"]], nm: "TString" };
const st$38: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 2, mx: 8000, nm: "TString" };
const st$39: SimpleType = { b: "base64Binary" };
const st$40: SimpleType = { b: "ID" };
const st$41: SimpleType = { b: "anyURI" };
const st$42: SimpleType = { b: "anyURI", mn: 2 };
const st_TTransformURI: SimpleType = { b: "anyURI", e: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature","http://www.w3.org/TR/2001/REC-xml-c14n-20010315"], nm: "TTransformURI" };
const st$43: SimpleType = { b: "string" };
const st_DigestValueType: SimpleType = { b: "base64Binary", nm: "DigestValueType" };
const st$44: SimpleType = { b: "ID", p: [["ID[0-9]{15}"]] };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };
const st$45: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 4, mx: 60, nm: "TString" };
const st_TIPv4: SimpleType = { b: "string", p: [["(([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\\.){3}([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])"]], nm: "TIPv4" };
const st$46: SimpleType = { b: "string", p: [["[0-9]{1,5}"]] };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const evCancCTe: ComplexType<evCancCTe> = { id: "evCancCTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$4 }, { e: "nProt", t: st_TProt }, { e: "xJust", t: st_TJust }] } };
export const evCCeCTe_infCorrecao: ComplexType<evCCeCTe_infCorrecao> = { id: "evCCeCTe.infCorrecao", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "grupoAlterado", t: st$6 }, { e: "campoAlterado", t: st$6 }, { e: "valorAlterado", t: st$7 }, { e: "nroItemAlterado", t: st$8, n: 0 }] } };
export const evCCeCTe: ComplexType<evCCeCTe> = { id: "evCCeCTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$5 }, { e: "infCorrecao", t: evCCeCTe_infCorrecao, x: -1 }, { e: "xCondUso", t: st$9 }] } };
export const evCECTe_infEntrega: ComplexType<evCECTe_infEntrega> = { id: "evCECTe.infEntrega", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chNFe", t: st_TChDFe }] } };
export const evCECTe: ComplexType<evCECTe> = { id: "evCECTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$10 }, { e: "nProt", t: st_TProt }, { e: "dhEntrega", t: st_TDateTimeUTC }, { e: "nDoc", t: st$11 }, { e: "xNome", t: st$12 }, { e: "latitude", t: st_TLatitude, n: 0 }, { e: "longitude", t: st_TLongitude, n: 0 }, { e: "hashEntrega", t: st$13 }, { e: "dhHashEntrega", t: st_TDateTimeUTC }, { e: "infEntrega", t: evCECTe_infEntrega, n: 0, x: 2000 }] } };
export const evCancCECTe: ComplexType<evCancCECTe> = { id: "evCancCECTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$14 }, { e: "nProt", t: st_TProt }, { e: "nProtCE", t: st_TProt }] } };
export const evIECTe_infEntrega: ComplexType<evIECTe_infEntrega> = { id: "evIECTe.infEntrega", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "chNFe", t: st_TChDFe }] } };
export const evIECTe: ComplexType<evIECTe> = { id: "evIECTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$15 }, { e: "nProt", t: st_TProt }, { e: "dhTentativaEntrega", t: st_TDateTimeUTC }, { e: "nTentativa", t: st$16, n: 0 }, { e: "tpMotivo", t: st$17 }, { e: "xJustMotivo", t: st$18, n: 0 }, { e: "latitude", t: st_TLatitude, n: 0 }, { e: "longitude", t: st_TLongitude, n: 0 }, { e: "hashTentativaEntrega", t: st$13, n: 0 }, { e: "dhHashTentativaEntrega", t: st_TDateTimeUTC, n: 0 }, { e: "infEntrega", t: evIECTe_infEntrega, n: 0, x: 2000 }] } };
export const evCancIECTe: ComplexType<evCancIECTe> = { id: "evCancIECTe", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$19 }, { e: "nProt", t: st_TProt }, { e: "nProtIE", t: st_TProt }] } };
export const evPrestDesacordo: ComplexType<evPrestDesacordo> = { id: "evPrestDesacordo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$20 }, { e: "indDesacordoOper", t: st$21 }, { e: "xObs", t: st$22 }] } };
export const evCancPrestDesacordo: ComplexType<evCancPrestDesacordo> = { id: "evCancPrestDesacordo", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$23 }, { e: "nProtEvPrestDes", t: st_TProt }] } };
export const evRegMultimodal: ComplexType<evRegMultimodal> = { id: "evRegMultimodal", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$24 }, { e: "xRegistro", t: st$25 }, { e: "nDoc", t: st$26, n: 0 }] } };
export const evGTV_infGTV_infEspecie: ComplexType<evGTV_infGTV_infEspecie> = { id: "evGTV.infGTV.infEspecie", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "tpEspecie", t: st$17 }, { e: "vEspecie", t: st_TDec_1302, n: 0 }] } };
export const evGTV_infGTV_rem: ComplexType<evGTV_infGTV_rem> = { id: "evGTV.infGTV.rem", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$31, n: 0 }, { e: "UF", t: st_TUf }, { e: "xNome", t: st$12 }] } };
export const evGTV_infGTV_dest: ComplexType<evGTV_infGTV_dest> = { id: "evGTV.infGTV.dest", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ g: "c", i: [{ e: "CNPJ", t: st_TCnpjOpc }, { e: "CPF", t: st_TCpf }] }, { e: "IE", t: st$31, n: 0 }, { e: "UF", t: st_TUf }, { e: "xNome", t: st$12 }] } };
export const evGTV_infGTV: ComplexType<evGTV_infGTV> = { id: "evGTV.infGTV", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "nDoc", t: st$28 }, { e: "id", t: st$28 }, { e: "serie", t: st$29, n: 0 }, { e: "subserie", t: st$29, n: 0 }, { e: "dEmi", t: st_TData }, { e: "nDV", t: st$30 }, { e: "qCarga", t: st_TDec_1104 }, { e: "infEspecie", t: evGTV_infGTV_infEspecie, x: -1 }, { e: "rem", t: evGTV_infGTV_rem }, { e: "dest", t: evGTV_infGTV_dest }, { e: "placa", t: st_TPlaca, n: 0 }, { e: "UF", t: st_TUf, n: 0 }, { e: "RNTRC", t: st$32, n: 0 }] } };
export const evGTV: ComplexType<evGTV> = { id: "evGTV", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$27 }, { e: "infGTV", t: evGTV_infGTV, x: -1 }] } };
export const evApropriaCredPres_gIBSCredPres: ComplexType<evApropriaCredPres_gIBSCredPres> = { id: "evApropriaCredPres.gIBSCredPres", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pCredPres", t: st_TDec_0302_04RTC }, { e: "vCredPres", t: st_TDec1302RTC }] } };
export const evApropriaCredPres_gCBSCredPres: ComplexType<evApropriaCredPres_gCBSCredPres> = { id: "evApropriaCredPres.gCBSCredPres", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "pCredPres", t: st_TDec_0302_04RTC }, { e: "vCredPres", t: st_TDec1302RTC }] } };
export const evApropriaCredPres: ComplexType<evApropriaCredPres> = { id: "evApropriaCredPres", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$33 }, { e: "vBCCredPres", t: st_TDec_1302 }, { e: "cCredPres", t: st$34 }, { e: "gIBSCredPres", t: evApropriaCredPres_gIBSCredPres, n: 0 }, { e: "gCBSCredPres", t: evApropriaCredPres_gCBSCredPres, n: 0 }, { e: "xDecPag", t: st$35, n: 0 }] } };
export const evEstornoApropCredPres: ComplexType<evEstornoApropCredPres> = { id: "evEstornoApropCredPres", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "descEvento", t: st$36 }, { e: "nProt", t: st_TProt }, { e: "nProtApropCredPres", t: st_TProt }, { e: "idEvento", t: st$37 }, { e: "vCredPresIBS", t: st_TDec_1302 }, { e: "vCredPresCBS", t: st_TDec_1302 }] } };
export const TEvento_infEvento_detEvento: ComplexType<TEvento_infEvento_detEvento> = { id: "TEvento.infEvento.detEvento", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versaoEvento", t: st$3, r: 1 }], c: { g: "s", i: [{ g: "c", i: [{ e: "evCancCTe", t: evCancCTe }, { e: "evCCeCTe", t: evCCeCTe }, { e: "evCECTe", t: evCECTe }, { e: "evCancCECTe", t: evCancCECTe }, { e: "evIECTe", t: evIECTe }, { e: "evCancIECTe", t: evCancIECTe }, { e: "evPrestDesacordo", t: evPrestDesacordo }, { e: "evCancPrestDesacordo", t: evCancPrestDesacordo }, { e: "evRegMultimodal", t: evRegMultimodal }, { e: "evGTV", t: evGTV }, { e: "evApropriaCredPres", t: evApropriaCredPres }, { e: "evEstornoApropCredPres", t: evEstornoApropCredPres }] }] } };
export const TEvento_infEvento_infSolicNFF: ComplexType<TEvento_infEvento_infSolicNFF> = { id: "TEvento.infEvento.infSolicNFF", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "xSolic", t: st$38 }] } };
export const TRSAKeyValueType: ComplexType<TRSAKeyValueType> = { id: "TRSAKeyValueType", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "Modulus", t: st$39 }, { e: "Exponent", t: st$39 }] } };
export const TEvento_infEvento_infPAA_PAASignature: ComplexType<TEvento_infEvento_infPAA_PAASignature> = { id: "TEvento.infEvento.infPAA.PAASignature", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "SignatureValue", t: st$39 }, { e: "RSAKeyValue", t: TRSAKeyValueType }] } };
export const TEvento_infEvento_infPAA: ComplexType<TEvento_infEvento_infPAA> = { id: "TEvento.infEvento.infPAA", ns: "http://www.portalfiscal.inf.br/cte", c: { g: "s", i: [{ e: "CNPJPAA", t: st_TCnpj }, { e: "PAASignature", t: TEvento_infEvento_infPAA_PAASignature }] } };
export const TEvento_infEvento: ComplexType<TEvento_infEvento> = { id: "TEvento.infEvento", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "Id", t: st$0, r: 1 }], c: { g: "s", i: [{ e: "cOrgao", t: st_TCOrgaoIBGE }, { e: "tpAmb", t: st_TAmb }, { g: "c", i: [{ e: "CNPJ", t: st_TCnpj }, { e: "CPF", t: st_TCpf }] }, { e: "chCTe", t: st_TChDFe }, { e: "dhEvento", t: st_TDateTimeUTC }, { e: "tpEvento", t: st$1 }, { e: "nSeqEvento", t: st$2 }, { e: "detEvento", t: TEvento_infEvento_detEvento }, { e: "infSolicNFF", t: TEvento_infEvento_infSolicNFF, n: 0 }, { e: "infPAA", t: TEvento_infEvento_infPAA, n: 0 }] } };
export const SignedInfoType_CanonicalizationMethod: ComplexType<SignedInfoType_CanonicalizationMethod> = { id: "SignedInfoType.CanonicalizationMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$41, r: 1, f: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" }] };
export const SignedInfoType_SignatureMethod: ComplexType<SignedInfoType_SignatureMethod> = { id: "SignedInfoType.SignatureMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$41, r: 1, f: "http://www.w3.org/2000/09/xmldsig#rsa-sha1" }] };
export const TransformType: ComplexType<TransformType> = { id: "TransformType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st_TTransformURI, r: 1 }], c: { g: "s", i: [{ e: "XPath", t: st$43 }], n: 0, x: -1 } };
export const TransformsType: ComplexType<TransformsType> = { id: "TransformsType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "Transform", t: TransformType, n: 2, x: 2 }] } };
export const ReferenceType_DigestMethod: ComplexType<ReferenceType_DigestMethod> = { id: "ReferenceType.DigestMethod", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Algorithm", t: st$41, r: 1, f: "http://www.w3.org/2000/09/xmldsig#sha1" }] };
export const ReferenceType: ComplexType<ReferenceType> = { id: "ReferenceType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$40 }, { a: "URI", t: st$42, r: 1 }, { a: "Type", t: st$41 }], c: { g: "s", i: [{ e: "Transforms", t: TransformsType, u: ["Algorithm"] }, { e: "DigestMethod", t: ReferenceType_DigestMethod }, { e: "DigestValue", t: st_DigestValueType }] } };
export const SignedInfoType: ComplexType<SignedInfoType> = { id: "SignedInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$40 }], c: { g: "s", i: [{ e: "CanonicalizationMethod", t: SignedInfoType_CanonicalizationMethod }, { e: "SignatureMethod", t: SignedInfoType_SignatureMethod }, { e: "Reference", t: ReferenceType }] } };
export const SignatureValueType: ComplexType<SignatureValueType> = { id: "SignatureValueType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$40 }], tx: st$39 };
export const X509DataType: ComplexType<X509DataType> = { id: "X509DataType", ns: "http://www.w3.org/2000/09/xmldsig#", c: { g: "s", i: [{ e: "X509Certificate", t: st$39 }] } };
export const KeyInfoType: ComplexType<KeyInfoType> = { id: "KeyInfoType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$40 }], c: { g: "s", i: [{ e: "X509Data", t: X509DataType }] } };
export const SignatureType: ComplexType<SignatureType> = { id: "SignatureType", ns: "http://www.w3.org/2000/09/xmldsig#", a: [{ a: "Id", t: st$40 }], c: { g: "s", i: [{ e: "SignedInfo", t: SignedInfoType }, { e: "SignatureValue", t: SignatureValueType }, { e: "KeyInfo", t: KeyInfoType }] } };
export const TEvento: ComplexType<TEvento> = { id: "TEvento", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerEvento, r: 1 }], c: { g: "s", i: [{ e: "infEvento", t: TEvento_infEvento }, { e: "Signature", t: SignatureType, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const TRetEvento_infEvento: ComplexType<TRetEvento_infEvento> = { id: "TRetEvento.infEvento", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "Id", t: st$44 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "cOrgao", t: st_TCOrgaoIBGE }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "chCTe", t: st_TChDFe, n: 0 }, { e: "tpEvento", t: st$1, n: 0 }, { e: "xEvento", t: st$45, n: 0 }, { e: "nSeqEvento", t: st$2, n: 0 }, { e: "dhRegEvento", t: st_TDateTimeUTC, n: 0 }, { e: "nProt", t: st_TProt, n: 0 }] } };
export const TRetEvento: ComplexType<TRetEvento> = { id: "TRetEvento", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerEvento, r: 1 }], c: { g: "s", i: [{ e: "infEvento", t: TRetEvento_infEvento }, { e: "Signature", t: SignatureType, n: 0, ns: "http://www.w3.org/2000/09/xmldsig#" }] } };
export const procEventoCTe: ComplexType<procEventoCTe> = { id: "procEventoCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st_TVerEvento, r: 1 }, { a: "ipTransmissor", t: st_TIPv4 }, { a: "nPortaCon", t: st$46 }, { a: "dhConexao", t: st_TDateTimeUTC }], c: { g: "s", i: [{ e: "eventoCTe", t: TEvento }, { e: "retEventoCTe", t: TRetEvento }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `eventoCTe` (tipo TEvento). */
export const eventoCTeElement: ElementoRaiz<TEvento> = { nome: "eventoCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TEvento };
/** Elemento raiz `retEventoCTe` (tipo TRetEvento). */
export const retEventoCTeElement: ElementoRaiz<TRetEvento> = { nome: "retEventoCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetEvento };
/** Elemento raiz `procEventoCTe` (tipo procEventoCTe). */
export const procEventoCTeElement: ElementoRaiz<procEventoCTe> = { nome: "procEventoCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: procEventoCTe };
