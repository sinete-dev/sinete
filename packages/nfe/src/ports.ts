/**
 * Portas do `@sinete/nfe` para o que pode vir de fora. A montagem só conhece o contrato estreito declarado aqui; a
 * implementação padrão do IBS/CBS é o `calculadoraIbsCbs` (`rtc.ts`, sobre o `@sinete/ibs-cbs`), e quem calcula em outro
 * lugar (ou testa com alíquotas fixas) injeta a sua em `MontarNfeOpcoes.ibsCbs`.
 */

import type { Ambiente, Ocorrencia, RegimeDaVirada, Uf } from '@sinete/core';
import type { TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import type { Decimal } from './decimal.ts';
import type {
  ApuracaoIbsCbs,
  CreditoPresumidoIbsCbs,
  CreditoPresumidoZfmIbs,
  MonofasiaIbsCbs,
  TributacaoDoSimples,
} from './model.ts';
import type { Instante } from './time.ts';

/** Um item classificado, com os valores que a calculadora pode precisar para a base do IBS/CBS. */
export interface PedidoIbsCbsItem {
  /** Número do item na nota (1 a 990). */
  readonly nItem: number;
  /** CST do IBS/CBS (3 dígitos). */
  readonly CST: string;
  /** Classificação tributária (6 dígitos). */
  readonly cClassTrib: string;
  readonly indDoacao?: '1';
  readonly cCredPres?: string;
  /** Crédito presumido da operação (UB120). Uma calculadora própria precisa devolvê-lo no grupo. */
  readonly gCredPresOper?: CreditoPresumidoIbsCbs<Decimal>;
  /**
   * Tributação regular (`gTribRegular`, UB68): o CST e o cClassTrib que valeriam sem a suspensão, o diferimento ou a
   * exportação do `cClassTrib` principal, quando ele exige ou permite o grupo (550001, por exemplo).
   */
  readonly gTribRegular?: { readonly CSTReg: string; readonly cClassTribReg: string };
  /** Redução da base de bem de capital usado (UB16a). Uma calculadora própria precisa aplicá-la. */
  readonly gRedBC?: { readonly vRedBCIBS?: Decimal; readonly vRedBCCBS?: Decimal };
  /** Percentuais de diferimento (UB21, UB40 e UB59). Uma calculadora própria precisa aplicá-los. */
  readonly gDif?: { readonly pDifUF: Decimal; readonly pDifMun: Decimal; readonly pDifCBS: Decimal };
  /** Transição do art. 408 (UB56a): a CBS sai zero. Uma calculadora própria precisa aplicá-la. */
  readonly indTransicao408?: '1';
  /** CBS zero em área incentivada (UB66a). Uma calculadora própria precisa aplicá-la. */
  readonly gALCZFMCBS?: { readonly tpALCZFMCBS: '1' | '2'; readonly nProcSuframa?: string };
  /** Estorno de crédito (UB116). Uma calculadora própria precisa devolvê-lo no grupo. */
  readonly gEstornoCred?: { readonly vIBSEstCred: Decimal; readonly vCBSEstCred: Decimal; readonly dPerda?: string };
  /** Transferência de crédito (UB106). Uma calculadora própria precisa devolvê-la no grupo. */
  readonly gTransfCred?: ApuracaoIbsCbs<Decimal>;
  /** Ajuste de competência (UB112). Uma calculadora própria precisa devolvê-lo no grupo. */
  readonly gAjusteCompet?: ApuracaoIbsCbs<Decimal>;
  /** Crédito presumido da Zona Franca (UB131). Uma calculadora própria precisa devolvê-lo no grupo. */
  readonly gCredPresIBSZFM?: CreditoPresumidoZfmIbs<Decimal>;
  /** Monofasia de combustíveis (UB84). Uma calculadora própria precisa devolver o `gIBSCBSMono`. */
  readonly gIBSCBSMono?: MonofasiaIbsCbs<Decimal>;
  /**
   * Parcela paga pelo Simples Nacional (UB115a), com as alíquotas que vão no XML. Uma calculadora própria precisa devolver o
   * `gTribSN` com os valores.
   */
  readonly gTribSN?: TributacaoDoSimples<Decimal>;
  /**
   * Com `gTribSN`, o que o regime do emitente faz com o `gIBSCBS`: não informa (`sem_grupo`) ou zera a CBS dele
   * (`cbs_zerada`). Uma calculadora própria precisa seguir. Ausente, o `gIBSCBS` sai cheio.
   */
  readonly tributacaoRegular?: 'sem_grupo' | 'cbs_zerada';
  /** Do grupo `comb` do produto: código da ANP e percentual de biocombustível, para as regras de mistura da NT. */
  readonly comb?: { readonly cProdANP: string; readonly pBio?: string };
  /** `indBemMovelUsado` do produto; ausente, o item não é bem usado. */
  readonly indBemMovelUsado?: '1' | '2' | '3';
  /** Base informada por quem emite; ausente, a calculadora determina. */
  readonly vBC?: Decimal;
  readonly NCM: string;
  readonly CFOP: string;
  readonly uTrib: string;
  readonly qTrib: Decimal;
  readonly vProd: Decimal;
  readonly vDesc: Decimal;
  readonly vFrete: Decimal;
  readonly vSeg: Decimal;
  readonly vOutro: Decimal;
  /** Tributos do item já calculados pelo builder (a base do IBS/CBS pode excluí-los, conforme a LC 214/2025). */
  readonly vICMS: Decimal;
  readonly vICMSST: Decimal;
  readonly vFCP: Decimal;
  readonly vFCPST: Decimal;
  readonly vIPI: Decimal;
  readonly vPIS: Decimal;
  readonly vCOFINS: Decimal;
  readonly vII: Decimal;
  readonly vISSQN: Decimal;
  /**
   * ICMS e FCP de partilha do item para a UF de destino (grupo `ICMSUFDest`, DIFAL da EC 87/2015); zero sem o grupo.
   * A base do IBS/CBS pode deduzi-los junto com o ICMS próprio.
   */
  readonly vICMSUFDest: Decimal;
  readonly vFCPUFDest: Decimal;
}

/** Dados da nota que decidem a regra aplicável (local da operação, vigência, compra governamental). */
export interface PedidoIbsCbsNota {
  /** Instante do fato gerador (relógio `fatoGerador` do `ContextoDeTempo`): decide a vigência das alíquotas. */
  readonly fatoGerador: Instante;
  /** Instante da emissão (o do `dhEmi`): decide quais regras de validação da NT já estão implantadas no ambiente. */
  readonly emissao: Instante;
  /**
   * Regime de 01/01 a 28/02/2027 (`MontarNfeOpcoes.regimeDaVirada`). O total da nota segue este valor: uma calculadora
   * própria precisa usar as alíquotas dele.
   */
  readonly regimeDaVirada?: RegimeDaVirada;
  /** Fuso do `dhEmi`, em minutos: o dia civil do fato gerador e o da emissão são lidos nele. O `montarNfe` sempre informa. */
  readonly deslocamentoMin?: number;
  readonly ambiente: Ambiente;
  readonly mod: '55' | '65';
  readonly tpNF: '0' | '1';
  readonly finNFe: string;
  readonly tpNFDebito?: string;
  readonly tpNFCredito?: string;
  /**
   * Emissão da NF-e ou NFC-e referenciada mais antiga, no cabeçalho ou nos itens. A chave só traz o ano e o mês, então o dia
   * é sempre 1. Decide se a devolução e o complemento seguem as regras de antes de 2027.
   */
  readonly emissaoReferenciada?: string;
  readonly indFinal: '0' | '1';
  readonly indPres: string;
  readonly emitente: {
    readonly UF: Uf;
    readonly cMun: string;
    readonly CRT: string;
    /** Regime de apuração do IBS e da CBS (C21a), usado pelas regras do Simples Nacional. */
    readonly tpRegimeIBSCBS?: '1' | '2' | '3' | '4';
    readonly ISUFEmit?: string;
  };
  /** Local de destino da operação (entrega, destinatário ou `cMunFGIBS`, nessa ordem de precedência do leiaute). */
  readonly destino?: { readonly UF: Uf | 'EX'; readonly cMun: string };
  /** Município do endereço do destinatário (`9999999` no exterior), mesmo com entrega em outro lugar. */
  readonly munDestinatario?: string;
  readonly cMunFGIBS?: string;
  readonly compraGov?: { readonly tpEnteGov: string; readonly pRedutor: Decimal; readonly tpOperGov: string };
}

/**
 * Alíquota do IBS/CBS que entrou no cálculo de um item vinda de quem integra, e não da tabela oficial do pacote: por
 * `comAliquotasInformadas` ou, na monofasia, pela classificação do item.
 */
export interface AliquotaIbsCbsInformada {
  /** Número do item na nota (1 a 990). */
  readonly nItem: number;
  /** `IBS`: alíquota monofásica única, sem a divisão entre UF e município. */
  readonly tributo: 'CBS' | 'IBS' | 'IBSUF' | 'IBSMun';
  /** Percentual nominal informado (`'8.7'` = 8,7%). Se o `campo` for `adRem*`, é o valor em reais por unidade. */
  readonly valor: string;
  /** O motivo declarado em `comAliquotasInformadas`; na monofasia, um texto fixo. */
  readonly motivo: string;
  /** Só na monofasia: o campo dentro do `gIBSCBSMono`, como `gCBSMonoAdRem.gMonoPadrao.adRemCBS`. */
  readonly campo?: string;
}

/** Rejeição que o texto publicado da NT prevê para uma nota montada em outro regime da virada. */
export interface RecusaPelaNt {
  /** Regra da NT 2025.002 (`UB18-10`). */
  readonly regra: string;
  readonly cStat: string;
  /** Número do item na nota; ausente quando a regra é da nota inteira. */
  readonly nItem?: number;
  readonly mensagem: string;
}

/** Resultado da calculadora: o grupo `IBSCBS` de cada item pedido, já na forma lexical do leiaute. */
export interface RespostaIbsCbs {
  readonly itens: readonly { readonly nItem: number; readonly IBSCBS: TTribNFe }[];
  /**
   * As alíquotas que não vieram da tabela oficial: a montagem as repassa em `NfeMontada.aliquotasInformadas`. Ausente
   * ou vazio quando todas foram oficiais; a calculadora de fora do sinete que não sabe dizer pode omitir.
   */
  readonly aliquotasInformadas?: readonly AliquotaIbsCbsInformada[];
  /**
   * O que a SEFAZ recusaria pelo texto publicado da NT. A montagem repassa em `NfeMontada.virada`. Ausente quando a
   * calculadora não confere as regras.
   */
  readonly recusasPelaNt?: readonly RecusaPelaNt[];
  /**
   * Problemas de classificação ou de dado (`caminho` relativo ao item, como `itens[2].impostos.ibsCbs`). A ocorrência sem
   * `origem` entra como `montagem` (ADR 0011); marque `entrada` a que aponta um valor da nota.
   */
  readonly ocorrencias?: readonly Ocorrencia[];
}

/**
 * Calcula o IBS e a CBS dos itens classificados. O padrão é o `calculadoraIbsCbs`, sobre o `@sinete/ibs-cbs/calcular`; nos
 * testes, um dublê com alíquotas fixas. A calculadora não vê o XML nem o resto da nota além do que está no pedido.
 */
export interface CalculadoraIbsCbs {
  calcular(pedido: {
    readonly nota: PedidoIbsCbsNota;
    readonly itens: readonly PedidoIbsCbsItem[];
  }): RespostaIbsCbs | Promise<RespostaIbsCbs>;
}
