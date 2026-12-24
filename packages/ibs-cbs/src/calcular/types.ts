/**
 * Tipos do `@sinete/ibs-cbs/calcular`.
 *
 * A entrada é uma operação já classificada (CST, cClassTrib e grupos informados por item): o motor não decide
 * classificação, só calcula. A saída (`Roc`) segue os nomes de grupos e campos da NT 2025.002 e do objeto que a
 * Calculadora da RFB devolve (`gIBSCBS`, `gIBSUF`, `gRed`, `gDif`, `gTribRegular`, `gTribCompraGov`, `IBSCBSTot`...),
 * com valores já formatados como no XML: texto decimal com 2 casas nos valores e de 2 a 4 casas nos percentuais.
 */
import type { SituacaoDaAliquota, TributoDaAliquota } from '../aliquotas/index.ts';

/** Decimal em texto (`'1000.00'`, `'0.9'`). */
export type Dec = string;

/** Data civil `AAAA-MM-DD`. */
export type DataIso = string;

/**
 * Tipo de ente governamental comprador (`tpEnteGov`): 1 União, 2 Estado, 3 Distrito Federal, 4 Município. A Calculadora
 * aceita ainda 5 (consórcio público) e 6 (Comitê Gestor do IBS), tratados como Município.
 */
export type TpEnteGov = 1 | 2 | 3 | 4 | 5 | 6;

export interface CompraGovernamental {
  readonly tpEnteGov: TpEnteGov;
  /** `tpOperGov`: 1 fornecimento, 2 recebimento do pagamento. Só é repassado para a saída. */
  readonly tpOperGov?: 1 | 2;
}

/** Local da operação (define as alíquotas próprias de UF e município, quando houver). */
export interface LocalDaOperacao {
  readonly uf: string;
  /** Código IBGE do município, 7 dígitos. */
  readonly cMun: string;
}

/** Alíquotas nominais informadas pelo usuário para o item, em percentual, com motivo obrigatório. */
export interface AliquotasInformadas {
  readonly CBS?: Dec;
  readonly IBSUF?: Dec;
  readonly IBSMun?: Dec;
  readonly motivo: string;
}

/** Grupo de tributação regular (`gTribRegular`), exigido pelos cClassTrib de suspensão e afins. */
export interface TributacaoRegular {
  readonly cst: string;
  readonly cClassTrib: string;
}

export interface CreditoPresumidoTributo {
  /** Percentual do crédito presumido. */
  readonly pCredPres: Dec;
  /** Crédito em condição suspensiva: o valor vai em `vCredPresCondSus` em vez de `vCredPres`. */
  readonly condicional?: boolean;
}

/** Crédito presumido da operação (`gCredPresOper`). */
export interface CreditoPresumido {
  readonly cCredPres: number;
  readonly vBCCredPres: Dec;
  readonly ibs?: CreditoPresumidoTributo;
  readonly cbs?: CreditoPresumidoTributo;
  /**
   * Fornecimento de bem móvel usado (`indBemMovelUsado=1` na NF-e): o crédito presumido vale mesmo com cClassTrib que o
   * veda (NT 2025.002 v1.51, UB120-20, exceção).
   */
  readonly bemMovelUsado?: boolean;
  /**
   * Emitente com inscrição na Suframa (`ISUFEmit`): os créditos 7, 10, 11 e 13 valem mesmo com cClassTrib que veda o
   * crédito presumido (NT 2025.002 v1.61, UB120-20, exceção 2).
   */
  readonly emitenteNaSuframa?: boolean;
  /**
   * Declara que a operação já foi paga ao fornecedor (`xDecPag`, UB122a), nos créditos que pedem a declaração
   * (`exigeDeclaracaoDePagamento`). É uma declaração de quem emite: o motor nunca a presume.
   */
  readonly declaracaoDePagamento?: boolean;
}

/**
 * Redução da base na venda e na revenda de bens de capital usados (`gRedBC`, UB16a; LC 214/2025, arts. 406 e 407), já
 * apurada. Ao menos um dos dois valores.
 */
export interface ReducaoDaBase {
  readonly vRedBCIBS?: Dec;
  readonly vRedBCCBS?: Dec;
}

/** CBS zero na ZFM e nas ALC (`gALCZFMCBS`, UB66a; LC 214/2025, arts. 451 e 466). */
export interface AreaIncentivada {
  /** 1: sem processo industrial na Suframa. 2: operação industrial com processo aprovado para o item. */
  readonly tpALCZFMCBS: 1 | 2;
  /** Número do processo na Suframa, de 8 a 12 caracteres. Obrigatório no tipo 2 (UB66c-10). */
  readonly nProcSuframa?: string;
}

/** Crédito presumido do IBS na ZFM (`gCredPresIBSZFM`), com o valor apurado sobre o saldo devedor. */
export interface CreditoPresumidoZfm {
  /** Ano e mês de apuração, `AAAA-MM`. */
  readonly competApur: string;
  readonly tpCredPresIBSZFM: 0 | 1 | 2 | 3 | 4;
  readonly vCredPresIBSZFM: Dec;
}

/**
 * O que o item monofásico informa, com os nomes do leiaute (NT 2025.002, UB84). O motor calcula os valores, a quantidade
 * de biocombustível da diferença de mistura e os totais do item. As alíquotas vêm de quem integra: a tabela por produto
 * que a NT cita ainda não foi publicada. `aliquotaDaCbsMonofasica` traz as da CBS, das portarias do Ministério da
 * Fazenda. O motor não aplica a elas o redutor da compra governamental.
 *
 * Cada tributo vai numa das duas formas, ad rem (valor por unidade de medida) ou ad valorem (percentual), pelo ano da
 * emissão: `formasDaMonofasia` diz qual. Os grupos dentro dela seguem o cClassTrib.
 */
export interface Monofasia {
  readonly gIBSMonoAdRem?: {
    /** `qBCMono` ausente: a `quantidade` do item. */
    readonly gMonoPadrao?: { readonly qBCMono?: Dec; readonly adRemIBS: Dec };
    readonly gMonoReten?: { readonly qBCMonoReten: Dec; readonly adRemIBSReten: Dec };
    readonly gMonoRet?: { readonly vIBSMonoRet: Dec };
    /** Alíquota do biocombustível, aplicada à diferença de `mistura`. */
    readonly gpBioDiferenca?: { readonly adRemIBSBioComb: Dec };
  };
  readonly gIBSMonoAdValorem?: {
    readonly gMonoPadrao?: { readonly vBCMono: Dec; readonly pAliqMonoUF: Dec; readonly pAliqMonoMun: Dec };
    readonly gMonoReten?: { readonly vBCMonoReten: Dec; readonly pAliqMonoReten: Dec };
    readonly gMonoRet?: { readonly vIBSMonoRet: Dec };
    /** Valor de referência por unidade e alíquota do biocombustível, aplicados à diferença de `mistura`. */
    readonly gpBioDiferenca?: { readonly vRefBioComb: Dec; readonly pAliqIBSBioComb: Dec };
  };
  readonly gCBSMonoAdRem?: {
    /** `qBCMono` ausente: a `quantidade` do item. */
    readonly gMonoPadrao?: { readonly qBCMono?: Dec; readonly adRemCBS: Dec };
    readonly gMonoReten?: { readonly qBCMonoReten: Dec; readonly adRemCBSReten: Dec };
    readonly gMonoRet?: { readonly vCBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly adRemCBSBioComb: Dec };
  };
  readonly gCBSMonoAdValorem?: {
    readonly gMonoPadrao?: { readonly vBCMono: Dec; readonly pAliqMonoCBS: Dec };
    readonly gMonoReten?: { readonly vBCMonoReten: Dec; readonly pAliqMonoReten: Dec };
    readonly gMonoRet?: { readonly vCBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly vRefBioComb: Dec; readonly pAliqCBSBioComb: Dec };
  };
  /** Percentual de biocombustível do produto e o obrigatório, para a diferença de mistura (620004 e 620005). */
  readonly mistura?: { readonly pBio: Dec; readonly pBioObrig: Dec };
}

/** Item classificado: tudo o que o cálculo precisa, sem fato de negócio (CFOP, cliente, descrição). */
export interface ItemClassificado {
  /** Número do item (`nItem`). */
  readonly n: number;
  readonly cst: string;
  readonly cClassTrib: string;
  /** Base de cálculo do IBS e da CBS (`vBC`) já apurada: a SEFAZ não confere a composição (UB16-10 removida pela NT 2026.008). */
  readonly base: Dec;
  readonly quantidade?: Dec;
  readonly unidade?: string;
  readonly regular?: TributacaoRegular;
  readonly aliquotasInformadas?: AliquotasInformadas;
  /** Percentual de diferimento por tributo, sobrepondo o do tratamento tributário do cClassTrib. */
  readonly diferimento?: Partial<Record<TributoDaAliquota, Dec>>;
  readonly reducaoDaBase?: ReducaoDaBase;
  /** A CBS sai zero, e o grupo informa a que valeria fora da área incentivada. */
  readonly areaIncentivada?: AreaIncentivada;
  /**
   * Fornecimento ainda tributado pelo PIS e pela Cofins (`indTransicao408`, UB56a; LC 214/2025, art. 408). A CBS sai
   * zero, a menos que `aliquotasInformadas.CBS` diga outra.
   */
  readonly transicaoArt408?: boolean;
  /** Devolução de tributos (`gDevTrib`), só da CBS: percentual devolvido. */
  readonly devolucaoDeTributo?: { readonly pDevTrib: Dec };
  /** `gTransfCred`: valores transferidos (CST 800). */
  readonly transferenciaDeCredito?: {
    /** Período de apuração, `AAAA-MM` (UB106a). O PL_010i exige, e os PL anteriores não têm o campo. */
    readonly competApur?: string;
    readonly vIBS: Dec;
    readonly vCBS: Dec;
  };
  /** `gAjusteCompet`: ajuste de competência (CST 811). */
  readonly ajusteDeCompetencia?: { readonly competApur: string; readonly vIBS: Dec; readonly vCBS: Dec };
  /** `gEstornoCred`: estorno de crédito. */
  readonly estornoDeCredito?: {
    readonly vIBSEstCred: Dec;
    readonly vCBSEstCred: Dec;
    /** Dia da perda, `AAAA-MM-DD` (UB118a), na nota de débito de perda em estoque (`tpNFDebito` 07). */
    readonly dPerda?: DataIso;
  };
  readonly creditoPresumido?: CreditoPresumido;
  readonly creditoZfm?: CreditoPresumidoZfm;
  /**
   * Tributação monofásica de combustíveis (`gIBSCBSMono`, UB84), obrigatória na CST 620. Nela o item não usa `base` nem
   * o provedor de alíquotas.
   */
  readonly monofasia?: Monofasia;
  /** Parcela de IBS e CBS paga pelo Simples Nacional (`gTribSN`, UB115a), já apurada. Fica fora do `vIBS` e do `vCBS`. */
  readonly simplesNacional?: SimplesNacional;
  /** Imposto Seletivo: não suportado; informar lança `ErroRegimeNaoSuportado`. */
  readonly impostoSeletivo?: unknown;
}

/** `gTribSN` do item: alíquotas efetivas do Simples Nacional e os valores (NT 2026.005). */
export interface GTribSN {
  readonly gIBSSN?: { readonly pIBSSN: Dec; readonly vIBSSN: Dec };
  readonly gCBSSN: { readonly pCBSSN: Dec; readonly vCBSSN: Dec };
}

/**
 * O que acontece com o `gIBSCBS` do item pago pelo Simples Nacional: `sem_grupo` (`CRT` 1 fora do regime regular), que
 * dispensa a `base`, ou `cbs_zerada` (`CRT` 2 fora do regime regular). Ausente, ele sai cheio, como no `CRT` 3 com a opção pendente.
 */
export type TributacaoRegularNoSimples = 'sem_grupo' | 'cbs_zerada';

export interface SimplesNacional extends GTribSN {
  readonly tributacaoRegular?: TributacaoRegularNoSimples;
}

export interface OperacaoClassificada {
  /** Modelo do DF-e (`55` NF-e, `65` NFC-e, `57` CT-e...), usado para conferir a habilitação do cClassTrib. */
  readonly modelo: number;
  readonly local: LocalDaOperacao;
  readonly compraGovernamental?: CompraGovernamental;
  /** Tipo de nota de débito. Na perda em estoque (`07`), o estorno de crédito também é aceito com o 410029, até a UB116-10 vedar (22/03/2027). */
  readonly tpNFDebito?: string;
  readonly itens: readonly ItemClassificado[];
}

// ---------- saída ----------

export interface GRed {
  readonly pRedAliq: Dec;
  readonly pAliqEfet: Dec;
}

export interface GDif {
  readonly pDif: Dec;
  readonly vDif: Dec;
}

export interface GDevTrib {
  readonly pDevTrib: Dec;
  readonly vDevTrib: Dec;
}

export interface GIBSUF {
  readonly pIBSUF: Dec;
  readonly gDif?: GDif;
  readonly gRed?: GRed;
  readonly vIBSUF: Dec;
}

export interface GIBSMun {
  readonly pIBSMun: Dec;
  readonly gDif?: GDif;
  readonly gRed?: GRed;
  readonly vIBSMun: Dec;
}

/** CBS que valeria fora da área incentivada (UB66a). */
export interface GALCZFMCBS {
  readonly tpALCZFMCBS: 1 | 2;
  readonly nProcSuframa?: string;
  readonly pAliqEfetRegCBS: Dec;
  readonly vTribRegCBS: Dec;
}

export interface GRedBC {
  readonly vRedBCIBS?: Dec;
  readonly vRedBCCBS?: Dec;
}

export interface GCBS {
  readonly pCBS: Dec;
  readonly indTransicao408?: '1';
  readonly gDif?: GDif;
  readonly gDevTrib?: GDevTrib;
  readonly gRed?: GRed;
  readonly gALCZFMCBS?: GALCZFMCBS;
  readonly vCBS: Dec;
}

export interface GTribRegular {
  readonly CSTReg: string;
  readonly cClassTribReg: string;
  readonly pAliqEfetRegIBSUF: Dec;
  readonly vTribRegIBSUF: Dec;
  readonly pAliqEfetRegIBSMun: Dec;
  readonly vTribRegIBSMun: Dec;
  readonly pAliqEfetRegCBS: Dec;
  readonly vTribRegCBS: Dec;
}

export interface GTribCompraGov {
  readonly pAliqIBSUF: Dec;
  readonly vTribIBSUF: Dec;
  readonly pAliqIBSMun: Dec;
  readonly vTribIBSMun: Dec;
  readonly pAliqCBS: Dec;
  readonly vTribCBS: Dec;
}

export interface GIBSCBS {
  readonly vBC: Dec;
  readonly gRedBC?: GRedBC;
  readonly gIBSUF: GIBSUF;
  readonly gIBSMun: GIBSMun;
  readonly vIBS: Dec;
  readonly gCBS: GCBS;
  readonly gTribRegular?: GTribRegular;
  readonly gTribCompraGov?: GTribCompraGov;
}

export interface GCredPresTributo {
  readonly pCredPres: Dec;
  readonly vCredPres?: Dec;
  readonly vCredPresCondSus?: Dec;
}

export interface GCredPresOper {
  readonly vBCCredPres: Dec;
  readonly cCredPres: number;
  readonly xDecPag?: string;
  readonly gIBSCredPres?: GCredPresTributo;
  readonly gCBSCredPres?: GCredPresTributo;
}

export interface GCredPresIBSZFM {
  readonly competApur: string;
  readonly tpCredPresIBSZFM: number;
  readonly vCredPresIBSZFM: Dec;
}

/** Grupo `gIBSCBSMono` do item (UB84). */
export interface GIBSCBSMono {
  readonly gIBSMonoAdRem?: {
    readonly gMonoPadrao?: { readonly qBCMono: Dec; readonly adRemIBS: Dec; readonly vIBSMono: Dec };
    readonly gMonoReten?: { readonly qBCMonoReten: Dec; readonly adRemIBSReten: Dec; readonly vIBSMonoReten: Dec };
    readonly gMonoRet?: { readonly vIBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly qBCBioComb: Dec; readonly vIBSDiferenca: Dec };
  };
  readonly gIBSMonoAdValorem?: {
    readonly gMonoPadrao?: {
      readonly vBCMono: Dec;
      readonly pAliqMonoUF: Dec;
      readonly vIBSMonoUF: Dec;
      readonly pAliqMonoMun: Dec;
      readonly vIBSMonoMun: Dec;
      readonly vIBSMono: Dec;
    };
    readonly gMonoReten?: { readonly vBCMonoReten: Dec; readonly pAliqMonoReten: Dec; readonly vIBSMonoReten: Dec };
    readonly gMonoRet?: { readonly vIBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly qBCBioComb: Dec; readonly vIBSDiferenca: Dec };
  };
  readonly gCBSMonoAdRem?: {
    readonly gMonoPadrao?: { readonly qBCMono: Dec; readonly adRemCBS: Dec; readonly vCBSMono: Dec };
    readonly gMonoReten?: { readonly qBCMonoReten: Dec; readonly adRemCBSReten: Dec; readonly vCBSMonoReten: Dec };
    readonly gMonoRet?: { readonly vCBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly qBCBioComb: Dec; readonly vCBSDiferenca: Dec };
  };
  readonly gCBSMonoAdValorem?: {
    readonly gMonoPadrao?: { readonly vBCMono: Dec; readonly pAliqMonoCBS: Dec; readonly vCBSMono: Dec };
    readonly gMonoReten?: { readonly vBCMonoReten: Dec; readonly pAliqMonoReten: Dec; readonly vCBSMonoReten: Dec };
    readonly gMonoRet?: { readonly vCBSMonoRet: Dec };
    readonly gpBioDiferenca?: { readonly qBCBioComb: Dec; readonly vCBSDiferenca: Dec };
  };
  /** Padrão mais retenção (UB105a). O retido antes e a diferença de mistura não entram. */
  readonly vTotIBSMonoItem: Dec;
  readonly vTotCBSMonoItem: Dec;
}

/** Totais da monofasia (`gMono`, W57). */
export interface GMono {
  readonly vIBSMono: Dec;
  readonly vCBSMono: Dec;
  readonly vIBSMonoReten: Dec;
  readonly vCBSMonoReten: Dec;
  readonly vIBSMonoRet: Dec;
  readonly vCBSMonoRet: Dec;
}

/** Grupo `IBSCBS` do item. Os grupos de escolha exclusiva (UB14k) seguem os indicadores da CST. */
export interface IBSCBS {
  readonly CST: string;
  readonly cClassTrib: string;
  readonly gIBSCBS?: GIBSCBS;
  readonly gIBSCBSMono?: GIBSCBSMono;
  readonly gTransfCred?: { readonly competApur?: string; readonly vIBS: Dec; readonly vCBS: Dec };
  readonly gAjusteCompet?: { readonly competApur: string; readonly vIBS: Dec; readonly vCBS: Dec };
  readonly gTribSN?: GTribSN;
  readonly gEstornoCred?: { readonly vIBSEstCred: Dec; readonly vCBSEstCred: Dec; readonly dPerda?: DataIso };
  readonly gCredPresOper?: GCredPresOper;
  readonly gCredPresIBSZFM?: GCredPresIBSZFM;
}

/** De onde veio a alíquota usada para um tributo. */
export type OrigemDaAliquota =
  | 'provedor-nominal'
  | 'provedor-referencia'
  | 'dataset-fixa'
  | 'informada'
  | 'sem-aliquota';

export interface AliquotaAplicada {
  readonly tributo: TributoDaAliquota;
  /** Percentual nominal. */
  readonly valor: Dec;
  readonly situacao: SituacaoDaAliquota;
  readonly origem: OrigemDaAliquota;
  readonly legal?: string;
  readonly motivo?: string;
}

export interface RocItem {
  readonly nItem: number;
  readonly IBSCBS: IBSCBS;
  /** Alíquotas usadas, por tributo (vazio quando o item não tem `gIBSCBS`). */
  readonly aliquotas: readonly AliquotaAplicada[];
  /** Alguma alíquota usada não é oficial (informada pelo usuário). As da monofasia são sempre informadas. */
  readonly simulado: boolean;
}

export interface IBSCBSTot {
  readonly vBCIBSCBS: Dec;
  readonly gIBS: {
    readonly gIBSUF: { readonly vDif: Dec; readonly vDevTrib: Dec; readonly vIBSUF: Dec };
    readonly gIBSMun: { readonly vDif: Dec; readonly vDevTrib: Dec; readonly vIBSMun: Dec };
    readonly vIBS: Dec;
    readonly vCredPres: Dec;
    readonly vCredPresCondSus: Dec;
  };
  readonly gCBS: {
    readonly vDif: Dec;
    readonly vDevTrib: Dec;
    readonly vCBS: Dec;
    readonly vCredPres: Dec;
    readonly vCredPresCondSus: Dec;
  };
  /** Presente quando algum item tem `gIBSCBSMono`. */
  readonly gMono?: GMono;
  readonly gEstornoCred?: { readonly vIBSEstCred: Dec; readonly vCBSEstCred: Dec };
  /** Presente quando algum item tem `gTribSN`. */
  readonly gTribSN?: { readonly vIBSSN: Dec; readonly vCBSSN: Dec };
}

/** Uma conta do cálculo, com as entradas em precisão interna (8 casas), para auditoria. */
export interface EntradaDoRastro {
  readonly item: number;
  readonly tributo?: TributoDaAliquota;
  readonly campo: string;
  readonly formula: string;
  readonly entradas: Readonly<Record<string, string>>;
  readonly resultado: string;
}

export interface Roc {
  /** Data civil do fato gerador usada para dados e alíquotas. */
  readonly dataDeReferencia: DataIso;
  readonly oper?: {
    readonly gCompraGov: { readonly tpEnteGov: TpEnteGov; readonly pRedutor: Dec; readonly tpOperGov?: 1 | 2 };
  };
  readonly itens: readonly RocItem[];
  readonly total: { readonly IBSCBSTot: IBSCBSTot };
  readonly simulado: boolean;
  /** `DatasetIbsCbs.versaoDoConteudo` dos dados usados. */
  readonly versaoDoConteudo: string;
  /** Identificador do provedor de alíquotas. */
  readonly idDasAliquotas: string;
  readonly rastro: readonly EntradaDoRastro[];
}
