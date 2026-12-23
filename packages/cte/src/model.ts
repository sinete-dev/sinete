/**
 * Modelo de entrada do CT-e modelo 57: o que quem emite descreve. O `montarCte` deriva o
 * que o leiaute permite derivar (chave, município de envio, valor a receber, valor do imposto) e confere as regras do
 * MOC antes de serializar.
 *
 * Convenções, as mesmas dos outros pacotes:
 * - Nomes de campo do leiaute onde eles existem (`xNome`, `vTPrest`, `proPred`); nomes em português para os
 *   agrupamentos que o leiaute nomeia por sigla (`remetente`, `prestacao`, `documentos`).
 * - Números entram como `DecimalInput`. Prefira texto.
 * - Documentos, CEP e telefone aceitam máscara; o montador normaliza.
 */

import type { Uf } from '@sinete/core';
import type { DecimalInput } from './decimal.ts';
import type { TUnidadeTransp, TUnidCarga } from './schemas/4.00.ts';
import type { TCTeSimp_infCte_infCarga_infQ } from './schemas/simplificado/4.00.ts';
import type { Instante } from './time.ts';

/** UF do leiaute: as 27 e `EX` para o exterior. */
export type UfCte = Uf | 'EX';

/** CNPJ (numérico ou alfanumérico) ou CPF, exclusivos. */
export type DocumentoPessoa =
  | { readonly CNPJ: string; readonly CPF?: never; readonly exterior?: never }
  | { readonly CPF: string; readonly CNPJ?: never; readonly exterior?: never };

/** Documento de um participante; `exterior: true` é a empresa sem CNPJ (o leiaute manda o CNPJ com zeros). */
export type DocumentoParticipante =
  | DocumentoPessoa
  | { readonly exterior: true; readonly CNPJ?: never; readonly CPF?: never };

/** Endereço do emitente (`TEndeEmi`). */
export interface EnderecoEmitente {
  readonly xLgr: string;
  readonly nro: string;
  readonly xCpl?: string;
  readonly xBairro: string;
  /** Código IBGE do município, 7 dígitos. */
  readonly cMun: string;
  readonly xMun: string;
  readonly CEP?: string;
  readonly UF: Uf;
  readonly fone?: string;
}

/** Endereço de participante (`TEndereco`). No exterior, `UF: 'EX'`, `cMun: '9999999'` e `xMun: 'EXTERIOR'`. */
export interface EnderecoParticipante {
  readonly xLgr: string;
  readonly nro: string;
  readonly xCpl?: string;
  readonly xBairro: string;
  readonly cMun: string;
  readonly xMun: string;
  readonly CEP?: string;
  readonly UF: UfCte;
  /** Código do país no BACEN. */
  readonly cPais?: string;
  readonly xPais?: string;
}

/** Transportador que emite (`emit`). Pessoa física com inscrição estadual usa as séries 920 a 969. */
export type Emitente = DocumentoPessoa & {
  readonly IE: string;
  /** IE do substituto tributário. O MOC não diz de que UF ela é, e por isso o dígito não é conferido. */
  readonly IEST?: string;
  readonly xNome: string;
  readonly xFant?: string;
  /** 1 Simples Nacional; 2 Simples com excesso de sublimite; 3 regime normal; 4 MEI. */
  readonly CRT: '1' | '2' | '3' | '4';
  /**
   * Regime de apuração do IBS e da CBS (NT 2026.005): 1, optante do Simples com o regime regular; 2 a 4, regime normal
   * com a opção pelo Simples pendente (2 como CRT 1, 3 como CRT 2, 4 com o regime regular). Nos outros casos, não informe.
   */
  readonly tpRegimeIBSCBS?: '1' | '2' | '3' | '4';
  /** Inscrição na Suframa, exigida na CBS zero em área incentivada. */
  readonly ISUFEmit?: string;
  readonly endereco: EnderecoEmitente;
};

export type Participante = DocumentoParticipante & {
  /** Inscrição estadual, ou `ISENTO` para o contribuinte isento. Quem não é contribuinte não informa. */
  readonly IE?: string;
  /** Em homologação o montador troca pela literal que a SEFAZ exige (menos no tomador de fora do CT-e). */
  readonly xNome: string;
  readonly fone?: string;
  readonly email?: string;
  readonly endereco: EnderecoParticipante;
};

export type Remetente = Participante & { readonly xFant?: string };

export type Destinatario = Participante & {
  /** Inscrição na Suframa. */
  readonly ISUF?: string;
};

/** Papel do tomador na prestação: 1 contribuinte do ICMS; 2 contribuinte isento de inscrição; 9 não contribuinte. */
export type IndicadorIeTomador = '1' | '2' | '9';

/**
 * Tomador do serviço: um dos participantes do CT-e (`papel`) ou outra pessoa, com os dados dela (`outro`). Quem figura
 * como não contribuinte usa `indIEToma` 9 mesmo que tenha inscrição estadual (observação da regra G064).
 */
export type Tomador =
  | {
      readonly papel: 'remetente' | 'expedidor' | 'recebedor' | 'destinatario';
      readonly indIEToma: IndicadorIeTomador;
      readonly outro?: never;
    }
  | {
      readonly outro: Participante & { readonly xFant?: string };
      readonly indIEToma: IndicadorIeTomador;
      readonly papel?: never;
    };

/** Município de envio, de início ou de fim da prestação. No exterior, `9999999`, `EXTERIOR` e `EX`. */
export interface Municipio {
  readonly cMun: string;
  readonly xMun: string;
  readonly UF: UfCte;
}

/** Data de entrega programada (`Entrega`). */
export type DataDeEntrega =
  | { readonly tpPer: '0' }
  | { readonly tpPer: '1' | '2' | '3'; readonly dProg: string }
  | { readonly tpPer: '4'; readonly dIni: string; readonly dFim: string };

/** Hora de entrega programada (`Entrega`), em `hh:mm:ss`. */
export type HoraDeEntrega =
  | { readonly tpHor: '0' }
  | { readonly tpHor: '1' | '2' | '3'; readonly hProg: string }
  | { readonly tpHor: '4'; readonly hIni: string; readonly hFim: string };

export interface CampoDeObservacao {
  readonly xCampo: string;
  readonly xTexto: string;
}

/** Dados complementares (`compl`). */
export interface Complemento {
  readonly xCaracAd?: string;
  readonly xCaracSer?: string;
  /** Funcionário emissor. */
  readonly xEmi?: string;
  readonly fluxo?: {
    readonly xOrig?: string;
    /** Siglas das passagens (`pass/xPass`). */
    readonly passagens?: readonly string[];
    readonly xDest?: string;
    readonly xRota?: string;
  };
  /** Previsão de entrega; o que não for informado sai como "sem data" ou "sem hora definida". */
  readonly entrega?: { readonly data?: DataDeEntrega; readonly hora?: HoraDeEntrega };
  readonly origCalc?: string;
  readonly destCalc?: string;
  readonly xObs?: string;
  readonly obsCont?: readonly CampoDeObservacao[];
  readonly obsFisco?: readonly CampoDeObservacao[];
}

/** Valores da prestação (`vPrest`). */
export interface Prestacao {
  /** Valor total da prestação; padrão, a soma dos componentes. */
  readonly vTPrest?: DecimalInput;
  /** Valor da prestação sem nenhum tributo (NT 2026.004). */
  readonly vTPrestLiq?: DecimalInput;
  /** Valor a receber; padrão, o total do documento: a prestação e, a partir de 2027, o IBS e a CBS. */
  readonly vRec?: DecimalInput;
  readonly componentes?: readonly { readonly xNome: string; readonly vComp: DecimalInput }[];
}

/** Desoneração e código de benefício fiscal, que andam juntos (NT 2024.001). */
export type BeneficioFiscal =
  | { readonly vICMSDeson: DecimalInput; readonly cBenef: string }
  | { readonly vICMSDeson?: never; readonly cBenef?: never };

/**
 * ICMS da prestação. O valor do imposto é opcional: sem ele, sai da base vezes a alíquota, com arredondamento comercial
 * em duas casas. Três situações usam o CST 90 e se distinguem pelo campo próprio: `outraUF` (imposto devido à UF de
 * início, quando não é a do emitente) e `indSN` (emitente do Simples Nacional).
 */
export type Icms =
  | IcmsPrevisto
  | ((
      | { readonly CST: '00'; readonly vBC: DecimalInput; readonly pICMS: DecimalInput; readonly vICMS?: DecimalInput }
      | ({
          readonly CST: '20';
          readonly pRedBC: DecimalInput;
          readonly vBC: DecimalInput;
          readonly pICMS: DecimalInput;
          readonly vICMS?: DecimalInput;
        } & BeneficioFiscal)
      | ({ readonly CST: '40' | '41' | '51' } & BeneficioFiscal)
      | ({
          readonly CST: '60';
          readonly vBCSTRet: DecimalInput;
          readonly pICMSSTRet: DecimalInput;
          readonly vICMSSTRet?: DecimalInput;
          readonly vCred?: DecimalInput;
        } & BeneficioFiscal)
      | ({
          readonly CST: '90';
          readonly pRedBC?: DecimalInput;
          readonly vBC: DecimalInput;
          readonly pICMS: DecimalInput;
          readonly vICMS?: DecimalInput;
          readonly vCred?: DecimalInput;
          readonly outraUF?: false;
          readonly indSN?: false;
        } & BeneficioFiscal)
      | ({
          readonly CST: '90';
          readonly outraUF: true;
          readonly pRedBC?: DecimalInput;
          readonly vBC: DecimalInput;
          readonly pICMS: DecimalInput;
          readonly vICMS?: DecimalInput;
          readonly indSN?: false;
        } & BeneficioFiscal)
      | { readonly CST: '90'; readonly indSN: true; readonly outraUF?: false }
    ) & { readonly vICMSPrevisto?: never });

/**
 * ICMS que incidirá na prestação futura (`gICMSPrevistoPagtoAntecip`), 0 quando não há. Fica no lugar da CST no CT-e do
 * pagamento antecipado (`tpPagAnt` 1).
 */
export interface IcmsPrevisto {
  readonly vICMSPrevisto: DecimalInput;
  readonly CST?: never;
}

/** Diferencial de alíquota na UF de fim, para tomador não contribuinte (`ICMSUFFim`). Os valores vão como informados. */
export interface IcmsUfFim {
  readonly vBCUFFim: DecimalInput;
  readonly pFCPUFFim: DecimalInput;
  readonly pICMSUFFim: DecimalInput;
  readonly pICMSInter: DecimalInput;
  readonly vFCPUFFim: DecimalInput;
  readonly vICMSUFFim: DecimalInput;
  readonly vICMSUFIni: DecimalInput;
}

/**
 * IBS e CBS do Simples Nacional (`gTribSN`). A alíquota efetiva é a da apuração de quem emite. Sem o valor, ele sai do
 * total da prestação vezes a alíquota.
 */
export interface TributacaoDoSimples {
  readonly gIBSSN?: { readonly pIBSSN: DecimalInput; readonly vIBSSN?: DecimalInput };
  readonly gCBSSN?: { readonly pCBSSN: DecimalInput; readonly vCBSSN?: DecimalInput };
}

/**
 * IBS e CBS (`IBSCBS`): a classificação, a base e o que só quem emite sabe. As alíquotas e os valores saem do
 * `@sinete/ibs-cbs`. Os grupos que o CT-e leva dependem do `CRT` e do `tpRegimeIBSCBS` do emitente.
 */
export interface IbsCbs {
  readonly CST: string;
  readonly cClassTrib: string;
  /** Base de cálculo, já apurada: o sinete não presume uma. Só na CST que tem o `gIBSCBS`. */
  readonly vBC?: DecimalInput;
  /** A prestação é doação. */
  readonly indDoacao?: '1';
  readonly gEstornoCred?: { readonly vIBSEstCred: DecimalInput; readonly vCBSEstCred: DecimalInput };
  readonly gTribSN?: TributacaoDoSimples;
  /**
   * CBS zero na ZFM ou numa ALC (`gALCZFMCBS`, LC 214/2025, arts. 451 e 466). Exige `emitente.ISUFEmit`, e a prestação, o
   * emitente e o tomador pessoa jurídica na mesma área.
   */
  readonly areaIncentivada?: boolean;
}

/** Impostos (`imp`). */
export interface Impostos {
  readonly icms: Icms;
  readonly icmsUfFim?: IcmsUfFim;
  readonly ibsCbs?: IbsCbs;
  /** Total aproximado dos tributos (Lei 12.741/2012). */
  readonly vTotTrib?: DecimalInput;
  readonly infAdFisco?: string;
}

export interface QuantidadeDeCarga {
  /** 00 m³; 01 kg; 02 tonelada; 03 unidade; 04 litros; 05 MMBTU. */
  readonly cUnid: '00' | '01' | '02' | '03' | '04' | '05';
  /** Tipo da medida (`PESO BRUTO`, `CAIXAS`). */
  readonly tpMed: string;
  readonly qCarga: DecimalInput;
}

/** Carga (`infCarga`). */
export interface Carga {
  /** Valor total da carga, obrigatório fora do modal dutoviário. */
  readonly vCarga?: DecimalInput;
  readonly proPred: string;
  readonly xOutCat?: string;
  readonly quantidades: readonly QuantidadeDeCarga[];
  /** Valor para averbação do seguro, quando difere do valor da carga. */
  readonly vCargaAverb?: DecimalInput;
}

/** Unidades em que o documento viaja: ou as de transporte (com as de carga dentro), ou só as de carga. */
export type UnidadesDoDocumento =
  | { readonly infUnidTransp?: readonly TUnidadeTransp[]; readonly infUnidCarga?: never }
  | { readonly infUnidCarga?: readonly TUnidCarga[]; readonly infUnidTransp?: never };

export type NfeTransportada = {
  readonly chave: string;
  readonly PIN?: string;
  readonly dPrev?: string;
} & UnidadesDoDocumento;

/** Nota fiscal em papel, modelo 01, 1A, avulsa ou de produtor. */
export type NfEmPapel = {
  readonly nRoma?: string;
  readonly nPed?: string;
  readonly mod: '01' | '04';
  readonly serie: string;
  readonly nDoc: string;
  readonly dEmi: string;
  readonly vBC: DecimalInput;
  readonly vICMS: DecimalInput;
  readonly vBCST: DecimalInput;
  readonly vST: DecimalInput;
  readonly vProd: DecimalInput;
  readonly vNF: DecimalInput;
  readonly nCFOP: string;
  readonly nPeso?: DecimalInput;
  readonly PIN?: string;
  readonly dPrev?: string;
} & UnidadesDoDocumento;

export type OutroDocumento = {
  /** 00 declaração; 10 dutoviário; 59 CF-e SAT; 65 NFC-e; 99 outros. */
  readonly tpDoc: '00' | '10' | '59' | '65' | '99';
  readonly descOutros?: string;
  readonly nDoc?: string;
  readonly dEmi?: string;
  readonly vDocFisc?: DecimalInput;
  readonly dPrev?: string;
} & UnidadesDoDocumento;

/** DC-e transportada (Declaração de Conteúdo eletrônica, modelo 99). */
export interface DceTransportada {
  /** Chave de acesso, de 2025 em diante. */
  readonly chave: string;
}

/** Documentos transportados (`infDoc`): um tipo só por CT-e. */
export type Documentos =
  | { readonly nfe: readonly NfeTransportada[]; readonly nf?: never; readonly outros?: never; readonly dce?: never }
  | { readonly nf: readonly NfEmPapel[]; readonly nfe?: never; readonly outros?: never; readonly dce?: never }
  | { readonly outros: readonly OutroDocumento[]; readonly nfe?: never; readonly nf?: never; readonly dce?: never }
  | { readonly dce: readonly DceTransportada[]; readonly nfe?: never; readonly nf?: never; readonly outros?: never };

/** Documento de transporte anterior em papel. */
export interface DocumentoAnteriorEmPapel {
  readonly tpDoc: '07' | '08' | '09' | '10' | '11' | '12' | '13';
  readonly serie: string;
  readonly subser?: string;
  readonly nDoc: string;
  readonly dEmi: string;
}

/** Transportador anterior e os documentos dele (`emiDocAnt`), na subcontratação e no redespacho. */
export type TransporteAnterior = DocumentoParticipante & {
  readonly IE?: string;
  readonly UF?: UfCte;
  readonly xNome: string;
  /** Chaves dos CT-e anteriores. */
  readonly cte?: readonly string[];
  readonly papel?: readonly DocumentoAnteriorEmPapel[];
};

/** Ordem de coleta associada (`occ`). */
export interface OrdemDeColeta {
  readonly serie?: string;
  readonly nOcc: string;
  readonly dEmi: string;
  readonly emitente: {
    readonly CNPJ: string;
    readonly cInt?: string;
    readonly IE: string;
    readonly UF: UfCte;
    readonly fone?: string;
  };
}

/** Modal rodoviário (`rodo`). */
export interface Rodoviario {
  /** RNTRC do emitente, 8 dígitos, ou `ISENTO`. */
  readonly RNTRC: string;
  readonly ordensDeColeta?: readonly OrdemDeColeta[];
}

/** Modal aéreo (`aereo`). Exige também a origem e o destino em `complemento.fluxo`, pela sigla IATA ou OACI. */
export interface Aereo {
  /** Número da minuta, 9 dígitos. */
  readonly nMinu?: string;
  /** Número operacional do conhecimento aéreo, 11 dígitos. */
  readonly nOCA?: string;
  /** Data prevista da entrega. */
  readonly dPrevAereo: string;
  /** Dimensões em cm (`1234X1234X1234`). Sem elas, informe a cubagem em `carga.quantidades`. */
  readonly xDime?: string;
  /** Informações de manuseio, pela tabela do leiaute (`01` a `15`, `99`). */
  readonly cInfManu?: readonly string[];
  readonly tarifa: {
    /** M mínima; G geral; E específica. */
    readonly CL: 'M' | 'G' | 'E';
    readonly cTar?: string;
    readonly vTar: DecimalInput;
  };
  /** Artigos perigosos (`peri`). */
  readonly perigosos?: readonly {
    /** Número ONU, 4 dígitos, ou `ND`. */
    readonly nONU: string;
    /** Quantidade de volumes. */
    readonly qTotEmb: string;
    readonly qTotProd: DecimalInput;
    /** 1 kg; 2 kg bruto; 3 litros; 4 índice de transporte; 5 unidades. */
    readonly uniAP: '1' | '2' | '3' | '4' | '5';
  }[];
}

/** Contêiner do modal aquaviário (`detCont`), com um tipo só de documento. */
export interface Conteiner {
  readonly nCont: string;
  /** Até 3. */
  readonly lacres?: readonly string[];
  readonly nfe?: readonly { readonly chave: string; readonly unidRat?: DecimalInput }[];
  readonly nf?: readonly { readonly serie: string; readonly nDoc: string; readonly unidRat?: DecimalInput }[];
}

/** Modal aquaviário (`aquav`). */
export interface Aquaviario {
  /** Valor da prestação que é base do AFRMM. */
  readonly vPrest: DecimalInput;
  /** Adicional de Frete para Renovação da Marinha Mercante. */
  readonly vAFRMM: DecimalInput;
  readonly xNavio: string;
  /** Até 3. */
  readonly balsas?: readonly string[];
  readonly nViag?: string;
  /** Norte, leste, sul ou oeste. */
  readonly direc: 'N' | 'L' | 'S' | 'O';
  readonly irin: string;
  /** Só no redespacho intermediário e no serviço vinculado a multimodal, que os exigem. */
  readonly conteineres?: readonly Conteiner[];
  /** 0 interior; 1 cabotagem. */
  readonly tpNav?: '0' | '1';
}

/** Ferrovia envolvida no tráfego mútuo (`ferroEnv`). */
export interface Ferrovia {
  /** Zeros quando a ferrovia não tem CNPJ. */
  readonly CNPJ: string;
  readonly cInt?: string;
  readonly IE?: string;
  readonly xNome: string;
  readonly endereco: Omit<EnderecoParticipante, 'nro' | 'xBairro' | 'cPais' | 'xPais'> & {
    readonly nro?: string;
    readonly xBairro?: string;
    readonly CEP: string;
  };
}

/** Modal ferroviário (`ferrov`). */
export interface Ferroviario {
  /** 0 próprio; 1 mútuo (exige `trafegoMutuo`); 2 rodoferroviário; 3 rodoviário. */
  readonly tpTraf: '0' | '1' | '2' | '3';
  readonly trafegoMutuo?: {
    /** Quem fatura: 1 ferrovia de origem; 2 ferrovia de destino. */
    readonly respFat: '1' | '2';
    /** Quem emite este CT-e: 1 ferrovia de origem; 2 ferrovia de destino. */
    readonly ferrEmi: '1' | '2';
    readonly vFrete: DecimalInput;
    /** CT-e da ferrovia de origem, obrigatório quando a de destino fatura. */
    readonly chCTeFerroOrigem?: string;
    readonly ferrovias?: readonly Ferrovia[];
  };
  /** Número do contrato com o cliente. */
  readonly fluxo: string;
}

/** Modal dutoviário (`duto`). */
export interface Dutoviario {
  readonly vTar?: DecimalInput;
  readonly dIni: string;
  readonly dFim: string;
  /** Data de referência do pagamento. */
  readonly dRefPgto?: string;
  /** 1 gasoduto (exige `tpContratacao`); 2 mineroduto; 3 oleoduto. */
  readonly classDuto?: '1' | '2' | '3';
  /** 0 ponto a ponto; 1 capacidade de entrada; 2 capacidade de saída. */
  readonly tpContratacao?: '0' | '1' | '2';
  readonly codPontoEntrada?: string;
  readonly codPontoSaida?: string;
  /** Número do contrato de capacidade. */
  readonly nContrato?: string;
}

/** Transporte multimodal (`multimodal`), do Operador de Transporte Multimodal. */
export interface Multimodal {
  /** Número do certificado do operador. */
  readonly COTM: string;
  /** 0 não negociável; 1 negociável. */
  readonly indNegociavel: '0' | '1';
  readonly seguro?: {
    readonly xSeg: string;
    readonly CNPJ?: string;
    readonly nApol: string;
    readonly nAver: string;
  };
}

/** O grupo de cada modal na entrada. */
export interface GruposDeModal {
  readonly rodoviario: Rodoviario;
  readonly aereo: Aereo;
  readonly aquaviario: Aquaviario;
  readonly ferroviario: Ferroviario;
  readonly dutoviario: Dutoviario;
  readonly multimodal: Multimodal;
}

/** O nome do modal: a chave do grupo dele na entrada. */
export type Modal = keyof GruposDeModal;

/** Um modal só: o grupo dele define o `modal` do CT-e. */
export type ModalCte = {
  readonly [M in Modal]: Readonly<Pick<GruposDeModal, M>> & { readonly [O in Exclude<Modal, M>]?: never };
}[Modal];

/** Veículo novo transportado (`veicNovos`). */
export interface VeiculoNovo {
  readonly chassi: string;
  readonly cCor: string;
  readonly xCor: string;
  readonly cMod: string;
  readonly vUnit: DecimalInput;
  readonly vFrete: DecimalInput;
}

/** Cobrança (`cobr`). */
export interface Cobranca {
  readonly fatura?: {
    readonly nFat?: string;
    readonly vOrig?: DecimalInput;
    readonly vDesc?: DecimalInput;
    readonly vLiq?: DecimalInput;
  };
  readonly duplicatas?: readonly { readonly nDup?: string; readonly dVenc?: string; readonly vDup?: DecimalInput }[];
}

/** Responsável técnico (`infRespTec`). */
export interface ResponsavelTecnico {
  readonly CNPJ: string;
  readonly xContato: string;
  readonly email: string;
  readonly fone: string;
}

/**
 * Tipo do serviço: 0 normal; 1 subcontratação; 2 redespacho; 3 redespacho intermediário; 4 vinculado a multimodal (exige
 * `multimodais`).
 */
export type TipoDeServico = '0' | '1' | '2' | '3' | '4';

/**
 * Emissão em contingência, sempre com número novo: o CT-e que já saiu como normal não vira contingência (MOC Visão Geral,
 * item 11.3). A off-line (`tpEmis` 2) leva a entrada em contingência e o motivo. A SVC (`tpEmis` 7 na SVC-RS, 8 na SVC-SP)
 * é a da UF do emitente (`cteTpEmisDaSvc`) e só autoriza enquanto a SEFAZ de origem a mantém ativa.
 */
export type Contingencia =
  | { readonly tpEmis: '2'; readonly dhCont: Instante; readonly xJust: string }
  | { readonly tpEmis: '7' | '8' };

/**
 * Pagamento antes da prestação (NT 2026.002): `tpPagAnt` 1 no CT-e do pagamento, e 3 no da prestação já paga, com as chaves
 * dos CT-e do pagamento, de 1 a 99, da mesma empresa.
 */
export type PagamentoAntecipado =
  | { readonly tpPagAnt: '1' }
  | { readonly tpPagAnt: '3'; readonly chaves: readonly string[] };

/**
 * CT-e que cobra só a multa e os juros de outro, já autorizado (NT 2026.004). Repete os dados do referenciado, com o ICMS na
 * CST 41 e o IBS e a CBS só do acréscimo. O referenciado também é normal: o complementar e o de substituição não têm como ser
 * cobrados assim (rejeição 1082).
 */
export interface MultaJuros {
  /** Chave do CT-e referenciado, do mesmo emitente e do mesmo modelo. */
  readonly chave: string;
}

/** O que todo CT-e modelo 57 leva, qualquer que seja a finalidade. */
export interface DadosComunsCte {
  readonly serie: number | string;
  readonly nCT: number | string;
  /** Código numérico da chave, 8 dígitos; sorteado quando ausente. */
  readonly cCT?: string;
  readonly CFOP: string;
  readonly natOp: string;
  /** Padrão `0`, normal. */
  readonly tpServ?: TipoDeServico;
  /** Formato do DACTE: 1 retrato (padrão); 2 paisagem. */
  readonly tpImp?: '1' | '2';
  /** De onde o CT-e é transmitido; padrão, o município do emitente. */
  readonly envio?: Municipio;
  readonly inicio: Municipio;
  readonly fim: Municipio;
  /** O recebedor retira a carga na filial, porto ou estação de destino. Padrão `false`. */
  readonly retira?: boolean;
  readonly xDetRetira?: string;
  readonly tomador: Tomador;
  readonly complemento?: Complemento;
  readonly emitente: Emitente;
  readonly remetente?: Remetente;
  readonly expedidor?: Participante;
  readonly recebedor?: Participante;
  readonly destinatario?: Destinatario;
  readonly prestacao: Prestacao;
  readonly impostos: Impostos;
  /** Quem pode baixar o XML, até 10, fora os participantes. */
  readonly autXML?: readonly DocumentoPessoa[];
  readonly respTec?: ResponsavelTecnico;
  readonly contingencia?: Contingencia;
  readonly pagamentoAntecipado?: PagamentoAntecipado;
  readonly multaJuros?: MultaJuros;
}

/** CT-e que este substitui (`infCteSub`). Leiaute igual ao do normal, com a prestação inteira corrigida. */
export interface Substituicao {
  /** Chave do CT-e substituído, do mesmo emitente. */
  readonly chave: string;
  /** O tomador muda em relação ao CT-e substituído (`indAlteraToma`). Padrão `false`. */
  readonly alteraTomador?: boolean;
}

/** O CT-e normal, menos o grupo do modal. */
export interface DadosDaPrestacaoCte extends DadosComunsCte {
  readonly carga: Carga;
  readonly documentos?: Documentos;
  readonly transportesAnteriores?: readonly TransporteAnterior[];
  /** Chaves dos CT-e do operador multimodal a que o serviço se vincula (`tpServ` 4). */
  readonly multimodais?: readonly string[];
  readonly veiculosNovos?: readonly VeiculoNovo[];
  readonly cobranca?: Cobranca;
  readonly substituicao?: Substituicao;
  readonly complementados?: never;
  readonly modal?: never;
}

/** CT-e normal ou, com `substituicao`, de substituição, de um dos seis modais. */
export type DadosCteNormal = DadosDaPrestacaoCte & ModalCte;

type SemModal = { readonly [M in Modal]?: never };

/**
 * CT-e complementar, que só acrescenta valor ou imposto a CT-e já autorizados. Participantes, tipo de serviço e UFs de
 * início e fim são os dos complementados. A carga, os documentos e o modal ficam neles.
 */
export interface DadosCteComplementar extends DadosComunsCte, SemModal {
  /** O modal dos complementados. Padrão `rodoviario`. */
  readonly modal?: Modal;
  /** Chaves dos CT-e complementados, de 1 a 10, do mesmo emitente. */
  readonly complementados: readonly string[];
  readonly carga?: never;
  readonly documentos?: never;
  readonly transportesAnteriores?: never;
  readonly multimodais?: never;
  readonly veiculosNovos?: never;
  readonly cobranca?: never;
  readonly substituicao?: never;
}

/** CT-e modelo 57. A finalidade (`tpCTe`) vem de `complementados` e de `substituicao`. */
export type DadosCte = DadosCteNormal | DadosCteComplementar;

/** Tomador do CT-e Simplificado, com os dados dele. `papel` é o que ele tem na prestação; `terceiro` é nenhum dos quatro. */
export type TomadorDoSimplificado = Destinatario & {
  readonly papel: 'remetente' | 'expedidor' | 'recebedor' | 'destinatario' | 'terceiro';
  readonly indIEToma: IndicadorIeTomador;
};

/** CT-e anterior de uma prestação, na subcontratação e no redespacho. */
export interface CteAnterior {
  readonly chave: string;
  /** Na prestação parcial (`tpPrest` 2), as chaves das NF-e transportadas. Sem elas, a prestação é total. */
  readonly nfeParciais?: readonly string[];
}

/** Documentos de uma prestação do Simplificado: as NF-e no serviço normal, os CT-e anteriores nos outros. */
export type DocumentosDaPrestacao =
  | { readonly nfe: readonly NfeTransportada[]; readonly cteAnteriores?: never }
  | { readonly cteAnteriores: readonly CteAnterior[]; readonly nfe?: never };

/** Uma prestação do CT-e Simplificado (`det`). As UFs são as do CT-e. */
export type PrestacaoDoSimplificado = {
  readonly inicio: Omit<Municipio, 'UF'>;
  readonly fim: Omit<Municipio, 'UF'>;
  /** Valor da prestação; padrão, a soma dos componentes. */
  readonly vPrest?: DecimalInput;
  /** Valor da prestação sem nenhum tributo (NT 2026.004). */
  readonly vPrestLiq?: DecimalInput;
  /** Valor a receber; padrão, o da prestação e, a partir de 2027, o IBS e a CBS dela. */
  readonly vRec?: DecimalInput;
  readonly componentes?: Prestacao['componentes'];
  /** IBS e CBS desta prestação, com o local no fim dela (NT 2026.004, item 8). */
  readonly ibsCbs?: IbsCbs;
} & DocumentosDaPrestacao;

type ModalDoSimplificado = Extract<
  ModalCte,
  { readonly rodoviario: unknown } | { readonly aereo: unknown } | { readonly aquaviario: unknown }
>;

/**
 * CT-e Simplificado (NT 2024.002): várias prestações para um tomador só, com uma UF de início e uma de fim. Os totais saem
 * das prestações. Com `substituicao`, substitui outro Simplificado (`tpCTe` 6).
 */
export type DadosCteSimplificado = Omit<
  DadosComunsCte,
  | 'inicio'
  | 'fim'
  | 'tpServ'
  | 'tomador'
  | 'complemento'
  | 'remetente'
  | 'expedidor'
  | 'recebedor'
  | 'destinatario'
  | 'prestacao'
  | 'impostos'
> & {
  /** 0 normal (padrão); 1 subcontratação; 2 redespacho. */
  readonly tpServ?: '0' | '1' | '2';
  readonly ufInicio: UfCte;
  readonly ufFim: UfCte;
  readonly tomador: TomadorDoSimplificado;
  readonly complemento?: Omit<Complemento, 'xEmi' | 'entrega' | 'origCalc' | 'destCalc'>;
  readonly carga: Omit<Carga, 'vCarga' | 'quantidades'> & {
    readonly vCarga: DecimalInput;
    /** Quantidades, com o tipo da medida pela tabela do leiaute (`01` cubagem aferida, `03` peso bruto aferido). */
    readonly quantidades: readonly (Omit<QuantidadeDeCarga, 'tpMed'> & { readonly tpMed: TipoDeMedida })[];
  };
  /** De 1 a 990, o limite do `nItem`. */
  readonly prestacoes: readonly PrestacaoDoSimplificado[];
  readonly cobranca?: Cobranca;
  readonly substituicao?: Substituicao;
  /** O IBS e a CBS vão em cada prestação. */
  readonly impostos: Omit<Impostos, 'ibsCbs'>;
} & ModalDoSimplificado;

/** Tipo da medida da carga no CT-e Simplificado (`infQ/tpMed`). */
export type TipoDeMedida = TCTeSimp_infCte_infCarga_infQ['tpMed'];

/** Tipo do serviço do CT-e OS: 6 transporte de pessoas; 7 transporte de valores; 8 excesso de bagagem. */
export type TipoDeServicoOs = '6' | '7' | '8';

/** Emitente do CT-e OS, sempre pessoa jurídica. */
export type EmitenteOs = Extract<Emitente, { readonly CNPJ: string }>;

/** Tomador do CT-e OS, com os dados dele. */
export type TomadorOs = Participante & { readonly xFant?: string; readonly indIEToma: IndicadorIeTomador };

/** Tributos federais retidos ou devidos (`infTribFed`). */
export interface TributosFederais {
  readonly vPIS?: DecimalInput;
  readonly vCOFINS?: DecimalInput;
  readonly vIR?: DecimalInput;
  /** Obrigatório no transporte de pessoas com tomador pessoa jurídica. */
  readonly vINSS?: DecimalInput;
  readonly vCSLL?: DecimalInput;
}

/** Documento referenciado (`infDocRef`): em papel, ou o BP-e com o excesso de bagagem. */
export type DocumentoReferenciado =
  | {
      readonly nDoc: string;
      readonly serie?: string;
      readonly subserie?: string;
      readonly dEmi: string;
      /** Valor transportado. */
      readonly vDoc?: DecimalInput;
      readonly chave?: never;
    }
  | { /** Chave do BP-e, do mesmo emitente. */ readonly chave: string; readonly nDoc?: never };

/** GTV-e relacionada (`infGTVe`), com a parte dela no valor da prestação. */
export interface GtveRelacionada {
  readonly chave: string;
  readonly componentes: readonly {
    /** 1 custódia; 2 embarque; 3 tempo de espera; 4 malote; 5 ad valorem; 6 outros (exige `xComp`). */
    readonly tpComp: '1' | '2' | '3' | '4' | '5' | '6';
    readonly vComp: DecimalInput;
    readonly xComp?: string;
  }[];
}

/** Autorização de quem transporta pessoas: a da ANTT (`TAF`, 12 dígitos) ou a da agência estadual (25 dígitos). */
export type AutorizacaoDeFretamento =
  | { readonly TAF: string; readonly NroRegEstadual?: never }
  | { readonly NroRegEstadual: string; readonly TAF?: never };

/** Modal rodoviário do CT-e OS (`rodoOS`). */
export type RodoviarioOs = AutorizacaoDeFretamento & {
  readonly veiculo?: {
    readonly placa: string;
    readonly RENAVAM?: string;
    /** UF de licenciamento. */
    readonly UF?: UfCte;
    /** Só quando o veículo não é do emitente. */
    readonly proprietario?: DocumentoPessoa &
      AutorizacaoDeFretamento & {
        readonly xNome: string;
        /** 0 TAC agregado; 1 TAC independente; 2 outros. */
        readonly tpProp: '0' | '1' | '2';
      } & ({ readonly IE: string; readonly UF: UfCte } | { readonly IE?: never; readonly UF?: never });
  };
  /** Exigido no transporte de pessoas: 1 eventual, com a data e a hora da viagem; 2 contínuo. */
  readonly fretamento?:
    | { readonly tpFretamento: '1'; readonly dhViagem: Instante }
    | { readonly tpFretamento: '2'; readonly dhViagem?: Instante };
};

/** Modais do CT-e OS. */
export type ModalOs = 'rodoviario' | 'aereo' | 'aquaviario' | 'ferroviario';

/** O que todo CT-e OS leva, qualquer que seja a finalidade. */
export interface DadosComunsCteOs
  extends Pick<
    DadosComunsCte,
    | 'serie'
    | 'nCT'
    | 'cCT'
    | 'CFOP'
    | 'natOp'
    | 'tpImp'
    | 'envio'
    | 'prestacao'
    | 'autXML'
    | 'respTec'
    | 'contingencia'
    | 'pagamentoAntecipado'
    | 'multaJuros'
  > {
  readonly tpServ: TipoDeServicoOs;
  /** Padrão `rodoviario`. */
  readonly modal?: ModalOs;
  /** Exigido no transporte de pessoas. */
  readonly inicio?: Municipio;
  /** Exigido no transporte de pessoas e no de valores. */
  readonly fim?: Municipio;
  /** UFs que o veículo atravessa entre a de início e a de fim, na ordem. */
  readonly percurso?: readonly UfCte[];
  readonly emitente: EmitenteOs;
  /** Só o excesso de bagagem dispensa. */
  readonly tomador?: TomadorOs;
  readonly complemento?: Pick<Complemento, 'xCaracAd' | 'xCaracSer' | 'xEmi' | 'xObs' | 'obsCont' | 'obsFisco'>;
  /** O ICMS do CT-e OS não tem a CST 60. */
  readonly impostos: Omit<Impostos, 'icms'> & {
    readonly icms: Exclude<Icms, { readonly CST: '60' }>;
    readonly federais?: TributosFederais;
  };
}

/** CT-e OS normal ou, com `substituicao`, de substituição. */
export interface DadosCteOsNormal extends DadosComunsCteOs {
  readonly servico: {
    readonly xDescServ: string;
    /** Passageiros, no transporte de pessoas. Volumes ou malotes, nos outros. */
    readonly qCarga?: DecimalInput;
  };
  /** Exigido no excesso de bagagem. */
  readonly documentos?: readonly DocumentoReferenciado[];
  readonly seguros?: readonly {
    /** 4 emitente; 5 tomador. */
    readonly respSeg: '4' | '5';
    readonly xSeg?: string;
    readonly nApol?: string;
  }[];
  /** Exigido no modal rodoviário para pessoas e bagagem. O transporte de valores e os outros modais não levam. */
  readonly rodoviario?: RodoviarioOs;
  readonly substituicao?: Pick<Substituicao, 'chave'>;
  /** Chave do CT-e OS cancelado que este repõe. Não vale no transporte de pessoas. */
  readonly cteCancelado?: string;
  readonly cobranca?: Cobranca;
  /** Exigidas no transporte de valores, e só nele. A soma dos componentes é o valor da prestação. */
  readonly gtve?: readonly GtveRelacionada[];
  readonly complementados?: never;
}

/** CT-e OS complementar, que só acrescenta valor ou imposto a CT-e OS já autorizados. */
export interface DadosCteOsComplementar extends DadosComunsCteOs {
  /** Chaves dos CT-e OS complementados, de 1 a 10, do mesmo emitente. */
  readonly complementados: readonly string[];
  readonly servico?: never;
  readonly documentos?: never;
  readonly seguros?: never;
  readonly rodoviario?: never;
  readonly substituicao?: never;
  readonly cteCancelado?: never;
  readonly cobranca?: never;
  readonly gtve?: never;
}

/** CT-e OS, modelo 67: transporte de pessoas, de valores ou excesso de bagagem. */
export type DadosCteOs = DadosCteOsNormal | DadosCteOsComplementar;
