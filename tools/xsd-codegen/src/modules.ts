/**
 * Quais módulos o `@sinete/schemas` publica, de quais pacotes oficiais e com quais raízes. É dado revisado junto com
 * o XSD: NT nova é baixar o zip para `xsd/<doc>/<pacote>/` com `SOURCE.md`, acrescentar ou ajustar a entrada aqui,
 * regenerar e revisar o diff da IR.
 */
import type { BuildOptions, RootSpec } from './xsd.ts';

export interface ModuleSpec {
  /** Subpath do export (`nfe/PL_010f`); o módulo vai para `packages/schemas/src/<subpath>.ts`. */
  readonly subpath: string;
  readonly documento: 'nfe' | 'mdfe' | 'nfse' | 'cte';
  /** Identificador do pacote de liberação que dá nome ao módulo. */
  readonly pl: string;
  /** Pastas de `xsd/` de onde vêm os arquivos (cada uma tem SOURCE.md). */
  readonly pacotes: readonly string[];
  /** Arquivos de entrada relativos a `xsd/`, na ordem de carga (primeiro carregado vence em nome repetido). */
  readonly entries: readonly string[];
  readonly roots: readonly RootSpec[];
  readonly anyBindings?: BuildOptions['anyBindings'];
  /** Relativo a `xsd/`, como `entries`. */
  readonly overrides?: Readonly<Record<string, { readonly entry: string; readonly element: string }>>;
  /** Elemento que só o leiaute específico traz, acrescentado ao tipo genérico (veja `BuildOptions.acrescimos`). */
  readonly acrescimos?: Readonly<
    Record<string, { readonly entry: string; readonly tipo: string; readonly element: string }>
  >;
  /** Import que o pacote não redistribui: nome do arquivo para o caminho relativo a `xsd/`. */
  readonly missingImports?: Readonly<Record<string, string>>;
  /** Elementos sem tipo no XSD aceitos como texto (`BuildOptions.untypedAsText`). */
  readonly untypedAsText?: readonly string[];
  /** `BuildOptions.curingasBrutos`. */
  readonly curingasBrutos?: readonly string[];
  /**
   * Import que o pacote traz mas o parser não lê (DTD interno), trocado por um arquivo de conteúdo equivalente de outro
   * pacote: nome do arquivo para o caminho relativo a `xsd/`, e o motivo. O SOURCE.md continua listando o original.
   */
  /** Elementos referenciados (`{ns}nome`) gerados como wildcard `$any` (ver `BuildOptions.opaqueElements`). */
  readonly opaqueElements?: readonly string[];
  readonly replaceImports?: Readonly<Record<string, { readonly por: string; readonly motivo: string }>>;
  /**
   * Correções de pattern de um XSD oficial que nenhum validador conforme aceita, aplicadas na IR (o arquivo em `xsd/`
   * continua byte a byte o oficial). Cada uma tem o motivo e a fonte da correção, e sai no `schema.ajustes` do módulo.
   */
  readonly patches?: readonly PatternPatch[];
  readonly description: string;
  /**
   * Onde o módulo é gravado quando não é no `@sinete/schemas`: arquivo relativo à raiz do repositório e o import do
   * runtime. O `exports` do pacote de destino é escrito à mão. É o caso do CT-e, que fica no `@sinete/cte` enquanto o
   * pacote é privado (ADR 0017).
   */
  readonly destino?: { readonly arquivo: string; readonly runtimeImport: string };
}

export interface PatternPatch {
  /** Tipo simples global onde está o pattern. */
  readonly tipo: string;
  /** Pattern como está no XSD oficial. */
  readonly de: string;
  /** Pattern usado na geração. */
  readonly para: string;
  readonly motivo: string;
}

const PL_010D_EVENTO = 'nfe/PL_010d_v1.03/Evento';
const EVENTO_ENTRIES = [
  `${PL_010D_EVENTO}/envEvento_v1.00.xsd`,
  `${PL_010D_EVENTO}/retEnvEvento_v1.00.xsd`,
  `${PL_010D_EVENTO}/procEventoNFe_v1.00.xsd`,
];
const EVENTO_ROOTS: readonly RootSpec[] = [
  { element: 'envEvento' },
  { element: 'retEnvEvento' },
  { element: 'procEventoNFe' },
];

function evento(nome: string, pacote: string, arquivo: string, descricao: string): ModuleSpec {
  const entry = `${pacote}/${arquivo}`;
  return {
    subpath: `nfe/evento-${nome}/PL_010d`,
    documento: 'nfe',
    pl: 'PL_010d_v1.03',
    pacotes: ['nfe/PL_010d_v1.03', pacote],
    entries: [...EVENTO_ENTRIES, entry],
    roots: EVENTO_ROOTS,
    overrides: { 'TEvento.infEvento.detEvento': { entry, element: 'detEvento' } },
    description: `${descricao} Envelope genérico do evento do PL_010d_v1.03 (CNPJ alfanumérico) com o detEvento ligado ao ${arquivo}, como a SEFAZ valida: primeiro o envelope, depois o detEvento pelo schema do tipo de evento. Tipos básicos repetidos entre os dois pacotes vêm do PL_010d (o mais novo).`,
  };
}

const EVENTO_EPEC = evento(
  'epec',
  'nfe/Evento_EPEC_PL_v1.01',
  'e110140_v1.00.xsd',
  'Evento Prévio de Emissão em Contingência, EPEC (tpEvento 110140, NT 2014.001).',
);
const LEIAUTE_EPEC = 'nfe/Evento_EPEC_PL_v1.01/leiauteEPEC_v1.00.xsd';
/** O retorno do EPEC traz as chaves pendentes de conciliação (`chNFePend`), que o `TRetEvento` genérico não tem. */
const EPEC: ModuleSpec = {
  ...EVENTO_EPEC,
  entries: [...EVENTO_EPEC.entries, LEIAUTE_EPEC],
  acrescimos: { 'TRetEvento.infEvento': { entry: LEIAUTE_EPEC, tipo: 'TRetEvento', element: 'chNFePend' } },
  description: `${EVENTO_EPEC.description} O retorno acrescenta o chNFePend do leiauteEPEC_v1.00.xsd.`,
};

const MDFE_300B = 'mdfe/PL_MDFe_300b_NT012025_1.05';
/** Schemas específicos dos eventos do MDF-e no PL (MOC 3.00b Visão Geral, item 3.7.1). */
const MDFE_EVENTOS: readonly { readonly arquivo: string; readonly elemento: string }[] = [
  { arquivo: 'evCancMDFe_v3.00.xsd', elemento: 'evCancMDFe' },
  { arquivo: 'evEncMDFe_v3.00.xsd', elemento: 'evEncMDFe' },
  { arquivo: 'evIncCondutorMDFe_v3.00.xsd', elemento: 'evIncCondutorMDFe' },
  { arquivo: 'evInclusaoDFeMDFe_v3.00.xsd', elemento: 'evIncDFeMDFe' },
  { arquivo: 'evPagtoOperMDFe_v3.00.xsd', elemento: 'evPagtoOperMDFe' },
  { arquivo: 'evConfirmaServMDFe_v3.00.xsd', elemento: 'evConfirmaServMDFe' },
  { arquivo: 'evAlteracaoPagtoServMDFe_v3.00.xsd', elemento: 'evAlteracaoPagtoServMDFe' },
];

const CTE_PL = 'PL_CTe_400_NT2026.005_RTC_SN_1.01';
const CTE_400 = `cte/${CTE_PL}`;
/** Schemas da parte específica de cada modal do modelo 57 (MOC CT-e 4.00, Visão Geral, item 3.6.2). */
const CTE_MODAIS: readonly { readonly arquivo: string; readonly elemento: string }[] = [
  { arquivo: 'cteModalRodoviario_v4.00.xsd', elemento: 'rodo' },
  { arquivo: 'cteModalAereo_v4.00.xsd', elemento: 'aereo' },
  { arquivo: 'cteModalAquaviario_v4.00.xsd', elemento: 'aquav' },
  { arquivo: 'cteModalFerroviario_v4.00.xsd', elemento: 'ferrov' },
  { arquivo: 'cteModalDutoviario_v4.00.xsd', elemento: 'duto' },
  { arquivo: 'cteMultiModal_v4.00.xsd', elemento: 'multimodal' },
];
/** Os modais do CT-e Simplificado, com os mesmos schemas do normal (`TModTranspSimp` e NT 2024.002, G018). */
const CTE_MODAIS_SIMPLIFICADO: typeof CTE_MODAIS = CTE_MODAIS.filter((m) =>
  ['rodo', 'aereo', 'aquav'].includes(m.elemento),
);
/**
 * Schemas específicos dos eventos que o emitente ou o tomador registra (MOC CT-e 4.00, item 3.7.1, NT 2023.002 e NT
 * 2026.004). Fora: EPEC (encerrado pela NT 2026.004), vinculação de pagamento e eventos do fisco (ADR 0017).
 */
const CTE_EVENTOS: readonly { readonly arquivo: string; readonly elemento: string }[] = [
  { arquivo: 'evCancCTe_v4.00.xsd', elemento: 'evCancCTe' },
  { arquivo: 'evCCeCTe_v4.00.xsd', elemento: 'evCCeCTe' },
  { arquivo: 'evCECTe_v4.00.xsd', elemento: 'evCECTe' },
  { arquivo: 'evCancCECTe_v4.00.xsd', elemento: 'evCancCECTe' },
  { arquivo: 'evIECTe_v4.00.xsd', elemento: 'evIECTe' },
  { arquivo: 'evCancIECTe_v4.00.xsd', elemento: 'evCancIECTe' },
  { arquivo: 'evPrestDesacordo_v4.00.xsd', elemento: 'evPrestDesacordo' },
  { arquivo: 'evCancPrestDesacordo_v4.00.xsd', elemento: 'evCancPrestDesacordo' },
  { arquivo: 'evRegMultimodal_v4.00.xsd', elemento: 'evRegMultimodal' },
  { arquivo: 'evGTV_v4.00.xsd', elemento: 'evGTV' },
  { arquivo: 'evApropriaCredPres_v4.00.xsd', elemento: 'evApropriaCredPres' },
  { arquivo: 'evEstornoApropCredPres_v4.00.xsd', elemento: 'evEstornoApropCredPres' },
];

function cte(nome: string): Pick<ModuleSpec, 'subpath' | 'documento' | 'pl' | 'pacotes' | 'destino'> {
  return {
    subpath: `cte/${nome}`,
    documento: 'cte',
    pl: CTE_PL,
    pacotes: [CTE_400],
    destino: { arquivo: `packages/cte/src/schemas/${nome}.ts`, runtimeImport: '@sinete/schemas' },
  };
}

const NFE_ROOTS: readonly RootSpec[] = [
  { element: 'NFe' },
  { element: 'nfeProc', type: 'TNfeProc' },
  { element: 'enviNFe', type: 'TEnviNFe' },
  { element: 'retEnviNFe', type: 'TRetEnviNFe' },
  { element: 'consReciNFe', type: 'TConsReciNFe' },
  { element: 'retConsReciNFe', type: 'TRetConsReciNFe' },
];

const NFSE_ROOTS: readonly RootSpec[] = [
  { element: 'DPS' },
  { element: 'NFSe' },
  { element: 'pedRegEvento' },
  { element: 'evento' },
];

function nfse(
  pacote: string,
  versao: string,
): Pick<ModuleSpec, 'documento' | 'pacotes' | 'entries' | 'roots' | 'opaqueElements'> {
  const dir = `nfse/${pacote}`;
  return {
    documento: 'nfse',
    // O xmldsig da NFS-e é o schema completo do W3C (conteúdo misto, xs:any lax): a Signature fica como XML bruto em
    // $any e quem confere a assinatura é o verificador do @sinete/core/xml.
    opaqueElements: ['{http://www.w3.org/2000/09/xmldsig#}Signature'],
    pacotes: [dir],
    entries: [
      `${dir}/DPS_v${versao}.xsd`,
      `${dir}/NFSe_v${versao}.xsd`,
      `${dir}/pedRegEvento_v${versao}.xsd`,
      `${dir}/evento_v${versao}.xsd`,
    ],
    roots: NFSE_ROOTS,
  };
}

export const MODULES: readonly ModuleSpec[] = [
  {
    subpath: 'nfe/PL_010i',
    documento: 'nfe',
    pl: 'PL_010i_v1.03',
    pacotes: ['nfe/PL_010i_v1.03'],
    entries: ['nfe/PL_010i_v1.03/nfe_v4.00.xsd'],
    roots: NFE_ROOTS,
    description:
      'NF-e 4.00 (NT 2025.002 v1.60, NT 2026.005 v1.01, NT 2026.006 v1.02 e NT 2026.008 v1.02): NFe, nfeProc, enviNFe, retEnviNFe, consReciNFe e retConsReciNFe.',
  },
  {
    subpath: 'nfe/PL_010f',
    documento: 'nfe',
    pl: 'PL_010f_v1.04',
    pacotes: ['nfe/PL_010f_v1.04'],
    entries: ['nfe/PL_010f_v1.04/nfe_v4.00.xsd'],
    roots: NFE_ROOTS,
    description:
      'NF-e 4.00 (NT 2025.002 v1.50 e NT 2026.007 v1.00): NFe, nfeProc, enviNFe, retEnviNFe, consReciNFe e retConsReciNFe.',
  },
  {
    subpath: 'nfe/PL_010e',
    documento: 'nfe',
    pl: 'PL_010e_v1.02',
    pacotes: ['nfe/PL_010e_v1.02'],
    entries: ['nfe/PL_010e_v1.02/NFe/nfe_v4.00.xsd'],
    roots: NFE_ROOTS,
    description:
      'NF-e 4.00 (NT 2025.002 v1.40, NT 2026.002 e NT 2026.003): NFe, nfeProc, enviNFe, retEnviNFe, consReciNFe e retConsReciNFe.',
  },
  {
    subpath: 'mdfe/3.00b',
    documento: 'mdfe',
    pl: 'PL_MDFe_300b_NT012025_1.05',
    pacotes: ['mdfe/PL_MDFe_300b_NT012025_1.05'],
    entries: [
      'mdfe/PL_MDFe_300b_NT012025_1.05/procMDFe_v3.00.xsd',
      'mdfe/PL_MDFe_300b_NT012025_1.05/mdfeModalRodoviario_v3.00.xsd',
      'mdfe/PL_MDFe_300b_NT012025_1.05/mdfeModalAereo_v3.00.xsd',
      'mdfe/PL_MDFe_300b_NT012025_1.05/mdfeModalAquaviario_v3.00.xsd',
      'mdfe/PL_MDFe_300b_NT012025_1.05/mdfeModalFerroviario_v3.00.xsd',
      'mdfe/PL_MDFe_300b_NT012025_1.05/retMDFe_v3.00.xsd',
    ],
    roots: [{ element: 'mdfeProc' }, { element: 'MDFe', type: 'TMDFe' }, { element: 'retMDFe', type: 'TRetMDFe' }],
    anyBindings: { 'TMDFe.infMDFe.infModal': ['rodo', 'aereo', 'aquav', 'ferrov'] },
    // O retMDFe_v3.00.xsd oficial declara o tpAmb do TRetMDFe sem tipo (xs:anyType); o conteúdo é o TAmb.
    untypedAsText: ['TRetMDFe.tpAmb'],
    description:
      'MDF-e 3.00b (NT 2025.001 v1.04): MDFe, mdfeProc e retMDFe (retorno da recepção síncrona), com o infModal (xs:any) ligado aos quatro modais como dado.',
  },
  {
    subpath: 'mdfe/eventos/3.00b',
    documento: 'mdfe',
    pl: 'PL_MDFe_300b_NT012025_1.05',
    pacotes: ['mdfe/PL_MDFe_300b_NT012025_1.05'],
    entries: [
      `${MDFE_300B}/procEventoMDFe_v3.00.xsd`,
      `${MDFE_300B}/eventoMDFe_v3.00.xsd`,
      `${MDFE_300B}/retEventoMDFe_v3.00.xsd`,
      ...MDFE_EVENTOS.map((e) => `${MDFE_300B}/${e.arquivo}`),
    ],
    roots: [{ element: 'eventoMDFe' }, { element: 'retEventoMDFe' }, { element: 'procEventoMDFe' }],
    anyBindings: { 'TEvento.infEvento.detEvento': MDFE_EVENTOS.map((e) => e.elemento) },
    description:
      'Eventos do MDF-e 3.00b: eventoMDFe, retEventoMDFe e procEventoMDFe, com o detEvento (xs:any) ligado como dado aos schemas específicos do PL (cancelamento, encerramento, inclusão de condutor, inclusão de DF-e, pagamento da operação, confirmação do serviço e alteração do pagamento). O autorizador valida em duas etapas (envelope e schema do tipo pelo tpEvento, regra J06); a ligação por tpEvento fica com quem monta ou confere o evento.',
  },
  {
    subpath: 'mdfe/servicos/3.00b',
    documento: 'mdfe',
    pl: 'PL_MDFe_300b_NT012025_1.05',
    pacotes: ['mdfe/PL_MDFe_300b_NT012025_1.05'],
    entries: [
      `${MDFE_300B}/consStatServMDFe_v3.00.xsd`,
      `${MDFE_300B}/retConsStatServMDFe_v3.00.xsd`,
      `${MDFE_300B}/consSitMDFe_v3.00.xsd`,
      `${MDFE_300B}/retConsSitMDFe_v3.00.xsd`,
      `${MDFE_300B}/consMDFeNaoEnc_v3.00.xsd`,
      `${MDFE_300B}/retConsMDFeNaoEnc_v3.00.xsd`,
    ],
    roots: [
      { element: 'consStatServMDFe' },
      { element: 'retConsStatServMDFe' },
      { element: 'consSitMDFe' },
      { element: 'retConsSitMDFe' },
      { element: 'consMDFeNaoEnc' },
      { element: 'retConsMDFeNaoEnc' },
    ],
    description:
      'Consultas do MDF-e 3.00b: status do serviço (consStatServMDFe), situação (consSitMDFe, cujo retorno traz protMDFe e procEventoMDFe como xs:any bruto em $any) e MDF-e não encerrados (consMDFeNaoEnc).',
  },
  evento(
    'cancelamento',
    'nfe/Evento_Canc_PL_v1.01',
    'e110111_v1.00.xsd',
    'Evento de cancelamento da NF-e (tpEvento 110111).',
  ),
  evento('cce', 'nfe/Evento_CCe_PL_v1.01', 'e110110_v1.00.xsd', 'Carta de correção eletrônica (tpEvento 110110).'),
  evento(
    'cancelamento-substituicao',
    'nfe/Evento_CancSubst_v1.01',
    'e110112_v1.00.xsd',
    'Cancelamento por substituição da NFC-e (tpEvento 110112, NT 2018.004).',
  ),
  EPEC,
  evento(
    'credito-presumido',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211110_v1.00.xsd',
    'Solicitação de apropriação de crédito presumido do IBS e da CBS (tpEvento 211110, NT 2026.011).',
  ),
  evento(
    'previsao-entrega',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e112150_v1.00.xsd',
    'Atualização da data de previsão de entrega, informada pelo emitente (tpEvento 112150, NT 2026.011).',
  ),
  evento(
    'aceite-nota-credito',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211128_v1.00.xsd',
    'Aceite ou recusa da nota de crédito pelo destinatário (tpEvento 211128, NT 2026.011).',
  ),
  evento(
    'importacao-nao-isenta',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e112120_v1.00.xsd',
    'Importação em área incentivada que não virou isenção (tpEvento 112120, NT 2026.011).',
  ),
  evento(
    'fornecimento-nao-realizado',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e112140_v1.00.xsd',
    'Fornecimento pago antes e não realizado (tpEvento 112140, NT 2026.011).',
  ),
  evento(
    'credito-combustivel',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211140_v1.00.xsd',
    'Pedido de crédito do combustível consumido (tpEvento 211140, NT 2026.011).',
  ),
  evento(
    'credito-atividade',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211150_v1.00.xsd',
    'Pedido de crédito que depende da atividade de quem compra (tpEvento 211150, NT 2026.011).',
  ),
  evento(
    'perda-transporte-fornecedor',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e112130_v1.00.xsd',
    'Perda no transporte contratado por quem vende (tpEvento 112130, NT 2026.011).',
  ),
  evento(
    'perda-transporte-adquirente',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211124_v1.00.xsd',
    'Perda no transporte contratado por quem compra (tpEvento 211124, NT 2026.011).',
  ),
  evento(
    'sucessao-ibs',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e212110_v1.00.xsd',
    'Resposta à transferência de crédito de IBS na sucessão (tpEvento 212110, NT 2026.011).',
  ),
  evento(
    'sucessao-cbs',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e212120_v1.00.xsd',
    'Resposta à transferência de crédito de CBS na sucessão (tpEvento 212120, NT 2026.011).',
  ),
  evento(
    'imobilizacao',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e211130_v1.00.xsd',
    'Imobilização de item, informada por quem comprou (tpEvento 211130, NT 2026.011).',
  ),
  evento(
    'quitacao',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e112110_v1.00.xsd',
    'Quitação integral da nota, que libera o crédito presumido de quem compra (tpEvento 112110, NT 2026.011).',
  ),
  evento(
    'cancelamento-evento',
    'nfe/Evento_RTC_PL_010i_v1.03',
    'e110001_v1.00.xsd',
    'Cancelamento de evento da reforma tributária (tpEvento 110001, NT 2026.011).',
  ),
  evento(
    'confirmacao-operacao',
    'nfe/Evento_ManifestaDest_PL_v1.01',
    'e210200_v1.00.xsd',
    'Manifestação do destinatário: confirmação da operação (tpEvento 210200).',
  ),
  evento(
    'ciencia-operacao',
    'nfe/Evento_ManifestaDest_PL_v1.01',
    'e210210_v1.00.xsd',
    'Manifestação do destinatário: ciência da operação (tpEvento 210210).',
  ),
  evento(
    'desconhecimento-operacao',
    'nfe/Evento_ManifestaDest_PL_v1.01',
    'e210220_v1.00.xsd',
    'Manifestação do destinatário: desconhecimento da operação (tpEvento 210220).',
  ),
  evento(
    'operacao-nao-realizada',
    'nfe/Evento_ManifestaDest_PL_v1.01',
    'e210240_v1.00.xsd',
    'Manifestação do destinatário: operação não realizada (tpEvento 210240).',
  ),
  {
    subpath: 'nfe/inutilizacao/PL_010d',
    documento: 'nfe',
    pl: 'PL_010d_v1.03',
    pacotes: ['nfe/PL_010d_v1.03'],
    entries: ['nfe/PL_010d_v1.03/NFe/procInutNFe_v4.00.xsd'],
    roots: [
      { element: 'inutNFe', type: 'TInutNFe' },
      { element: 'retInutNFe', type: 'TRetInutNFe' },
      { element: 'ProcInutNFe' },
    ],
    description: 'Inutilização de numeração da NF-e: inutNFe, retInutNFe e ProcInutNFe.',
  },
  {
    subpath: 'nfe/consulta-protocolo/PL_010d',
    documento: 'nfe',
    pl: 'PL_010d_v1.03',
    pacotes: ['nfe/PL_010d_v1.03'],
    entries: ['nfe/PL_010d_v1.03/NFe/consSitNFe_v4.00.xsd', 'nfe/PL_010d_v1.03/NFe/retConsSitNFe_v4.00.xsd'],
    roots: [{ element: 'consSitNFe' }, { element: 'retConsSitNFe' }],
    description:
      'Consulta protocolo (situação) da NF-e: consSitNFe e retConsSitNFe. O detEvento dos eventos devolvidos é xs:any e fica como XML bruto em $any.',
  },
  {
    subpath: 'nfe/consulta-cadastro/PL_010d',
    documento: 'nfe',
    pl: 'PL_010d_v1.03',
    pacotes: ['nfe/PL_010d_v1.03'],
    entries: [
      'nfe/PL_010d_v1.03/CadConsultaCadastro/consCad_v2.00.xsd',
      'nfe/PL_010d_v1.03/CadConsultaCadastro/retConsCad_v2.00.xsd',
    ],
    roots: [{ element: 'ConsCad' }, { element: 'retConsCad' }],
    description: 'Consulta cadastro de contribuintes (CCC): ConsCad e retConsCad.',
  },
  {
    subpath: 'nfe/status-servico/PL_009q',
    documento: 'nfe',
    pl: 'PL_009q_NT2025_001_v1.00',
    pacotes: ['nfe/PL_009q_NT2025_001_v1.00'],
    entries: [
      'nfe/PL_009q_NT2025_001_v1.00/consStatServ_v4.00.xsd',
      'nfe/PL_009q_NT2025_001_v1.00/retConsStatServ_v4.00.xsd',
    ],
    roots: [{ element: 'consStatServ' }, { element: 'retConsStatServ' }],
    description:
      'Status do serviço da NF-e: consStatServ e retConsStatServ (os pacotes 010 não redistribuem estes schemas).',
  },
  {
    subpath: 'nfe/dist-dfe/PL_NFeDistDFe_104',
    documento: 'nfe',
    pl: 'PL_NFeDistDFe_104',
    pacotes: ['nfe/PL_NFeDistDFe_104', 'nfe/PL_010d_v1.03'],
    missingImports: { 'xmldsig-core-schema_v1.01.xsd': 'nfe/PL_010d_v1.03/NFe/xmldsig-core-schema_v1.01.xsd' },
    entries: [
      'nfe/PL_NFeDistDFe_104/distDFeInt_v1.01.xsd',
      'nfe/PL_NFeDistDFe_104/retDistDFeInt_v1.01.xsd',
      'nfe/PL_NFeDistDFe_104/resNFe_v1.01.xsd',
      'nfe/PL_NFeDistDFe_104/resEvento_v1.01.xsd',
    ],
    roots: [{ element: 'distDFeInt' }, { element: 'retDistDFeInt' }, { element: 'resNFe' }, { element: 'resEvento' }],
    description:
      'Distribuição de DF-e de interesse: distDFeInt e retDistDFeInt, mais resNFe e resEvento, que chegam compactados em docZip (o docZip é base64 de gzip e fica como string). O pacote importa o xmldsig-core-schema_v1.01.xsd sem redistribuí-lo; usa-se o do PL_010d_v1.03.',
  },
  {
    subpath: 'nfse/1.01-20260209',
    pl: 'NFSe_v1.01_20260209',
    ...nfse('NFSe_v1.01_20260209', '1.01'),
    replaceImports: {
      'xmldsig-core-schema.xsd': {
        por: 'nfse/NFSe_v1.01_20260727/xmldsig-core-schema.xsd',
        motivo:
          'O xmldsig-core-schema.xsd do pacote 20260209 começa com um DOCTYPE (DTD interno do W3C), que o parser do @sinete/core/xml recusa por segurança. O do pacote 20260727 é o mesmo arquivo sem o DOCTYPE (diff conferido na inclusão).',
      },
    },
    patches: [
      {
        tipo: 'TSSerieDPS',
        de: '^0{0,4}\\d{1,5}$',
        para: '0{0,4}\\d{1,5}',
        motivo:
          'Em regex de XSD (XML Schema 1.0 Part 2, apêndice F) ^ e $ são caracteres literais e o pattern já é ancorado: como está, nenhuma série passa num validador conforme (libxml2 recusa). Tiradas só as âncoras, que é a intenção evidente. O pacote 20260727 trocou o pattern por [0-9]{1,4}|[0-8][0-9]{4}. Achado no spike S2 (ADR 0004, NFS-e operação 5).',
      },
    ],
    description:
      'NFS-e Nacional, leiaute 1.01 (esquemas XSD de 09/02/2026, Documentação Atual de produção): DPS, NFSe, pedRegEvento e evento. O TSSerieDPS oficial tem as âncoras ^ e $ literais; a geração usa o pattern corrigido (schema.ajustes).',
  },
  {
    subpath: 'nfse/1.01-20260727',
    pl: 'NFSe_v1.01_20260727',
    ...nfse('NFSe_v1.01_20260727', '1.01'),
    description:
      'NFS-e Nacional, leiaute 1.01 com CNPJ alfanumérico (esquemas XSD de 27/07/2026, produção restrita desde 27/07/2026 e produção desde 10/08/2026): DPS, NFSe, pedRegEvento e evento. Grupos IBS/CBS da NT SE/CGNFS-e 004.',
  },
  {
    subpath: 'nfse/1.02-20261208',
    pl: 'NFSe_v1.02_20261208',
    ...nfse('NFSe_v1.02_20261208', '1.02'),
    description:
      'NFS-e Nacional, leiaute 1.02 (esquemas XSD de 08/12/2026, NT SE/CGNFS-e 009 v1.02, endpoints novos da Sefin Nacional e do ADN): DPS, NFSe, pedRegEvento e evento.',
  },
  {
    ...cte('4.00'),
    entries: [
      `${CTE_400}/procCTe_v4.00.xsd`,
      ...CTE_MODAIS.map((m) => `${CTE_400}/${m.arquivo}`),
      `${CTE_400}/retCTe_v4.00.xsd`,
    ],
    roots: [{ element: 'cteProc' }, { element: 'CTe', type: 'TCTe' }, { element: 'retCTe', type: 'TRetCTe' }],
    anyBindings: { 'TCTe.infCte.infCTeNorm.infModal': CTE_MODAIS.map((m) => m.elemento) },
    description:
      'CT-e 4.00, modelo 57 (NT 2026.005 v1.01): CTe, cteProc e retCTe (retorno da recepção síncrona), com o infModal (xs:any) ligado aos modais como dado.',
  },
  {
    ...cte('simplificado/4.00'),
    entries: [
      `${CTE_400}/procCTeSimp_v4.00.xsd`,
      ...CTE_MODAIS_SIMPLIFICADO.map((m) => `${CTE_400}/${m.arquivo}`),
      `${CTE_400}/retCTeSimp_v4.00.xsd`,
    ],
    roots: [
      { element: 'cteSimpProc' },
      { element: 'CTeSimp', type: 'TCTeSimp' },
      { element: 'retCTeSimp', type: 'TRetCTeSimp' },
    ],
    anyBindings: { 'TCTeSimp.infCte.infModal': CTE_MODAIS_SIMPLIFICADO.map((m) => m.elemento) },
    description:
      'CT-e Simplificado 4.00, modelo 57 (NT 2024.002 v1.05 e NT 2026.004): CTeSimp, cteSimpProc e retCTeSimp, com o infModal (xs:any) ligado como dado aos três modais que ele aceita.',
  },
  {
    ...cte('os/4.00'),
    entries: [
      `${CTE_400}/procCTeOS_v4.00.xsd`,
      `${CTE_400}/cteModalRodoviarioOS_v4.00.xsd`,
      `${CTE_400}/retCTeOS_v4.00.xsd`,
    ],
    roots: [{ element: 'cteOSProc' }, { element: 'CTeOS', type: 'TCTeOS' }, { element: 'retCTeOS', type: 'TRetCTeOS' }],
    // Só o rodoviário tem leiaute próprio. Nos outros modais o infModal não vai (MOC CT-e 4.00, Anexo I, H018).
    anyBindings: { 'TCTeOS.infCte.infCTeNorm.infModal': ['rodoOS'] },
    description:
      'CT-e OS 4.00, modelo 67 (NT 2026.005 v1.01): CTeOS, cteOSProc e retCTeOS, com o infModal (xs:any) ligado como dado ao rodoviário de outros serviços.',
  },
  {
    ...cte('eventos/4.00'),
    entries: [
      `${CTE_400}/procEventoCTe_v4.00.xsd`,
      `${CTE_400}/eventoCTe_v4.00.xsd`,
      `${CTE_400}/retEventoCTe_v4.00.xsd`,
      ...CTE_EVENTOS.map((e) => `${CTE_400}/${e.arquivo}`),
    ],
    roots: [{ element: 'eventoCTe' }, { element: 'retEventoCTe' }, { element: 'procEventoCTe' }],
    anyBindings: { 'TEvento.infEvento.detEvento': CTE_EVENTOS.map((e) => e.elemento) },
    description:
      'Eventos do CT-e 4.00: eventoCTe, retEventoCTe e procEventoCTe, com o detEvento (xs:any) ligado como dado aos schemas específicos do PL que o emitente ou o tomador registra.',
  },
  {
    ...cte('servicos/4.00'),
    entries: [
      `${CTE_400}/consStatServCTe_v4.00.xsd`,
      `${CTE_400}/retConsStatServCTe_v4.00.xsd`,
      `${CTE_400}/consSitCTe_v4.00.xsd`,
      `${CTE_400}/retConsSitCTe_v4.00.xsd`,
    ],
    roots: [
      { element: 'consStatServCTe' },
      { element: 'retConsStatServCTe' },
      { element: 'consSitCTe' },
      { element: 'retConsSitCTe' },
    ],
    curingasBrutos: ['TRetConsSitCTe.procEventoCTe'],
    description:
      'Consultas do CT-e 4.00: status do serviço (consStatServCTe) e situação (consSitCTe, cujo retorno traz protCTe e procEventoCTe como xs:any bruto em $any).',
  },
];
