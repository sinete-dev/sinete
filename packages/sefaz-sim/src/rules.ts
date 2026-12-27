/**
 * Regras de negócio plugáveis. Cada serviço aplica, depois dos grupos gerais e da assinatura, a lista de regras do seu
 * tipo na ordem da lista; a primeira que devolver uma rejeição encerra a validação daquele documento. As regras padrão
 * (`REGRAS_PADRAO`) são um subconjunto útil do MOC 7.0, cada uma com a origem em `fonte`. Para trocar, acrescentar ou
 * remover, monte outro `RegrasSim` a partir de `REGRAS_PADRAO`.
 */

import { ehUf, ufPorCUf } from '@sinete/core';
import { nfeAutorizadorDaUf } from '@sinete/transport';
import { indicadoresCfop, lerChaveAcesso, lerCnpj, lerCpf, lerIe } from '@sinete/validators';
import type { ConfiguracaoSim, Svc } from './context.ts';
import { parametrosDoQrCode } from './nfce.ts';
import type { AutorizadorSim } from './services.ts';
import type {
  Contribuinte,
  Documento,
  NfePendente,
  RegistroEvento,
  RegistroInutilizacao,
  RegistroNfe,
} from './state.ts';
import { docBase, docKey } from './state.ts';
import { parseDateTime, yearOf } from './time.ts';

/** Rejeição devolvida por uma regra: o `cStat` e os valores dos marcadores da mensagem oficial. */
export interface RejeicaoSim {
  readonly cStat: string;
  readonly parametros?: Readonly<Record<string, string>>;
}

export interface RegraSim<C> {
  /** Identificador da regra no documento de origem (`2B08-20`, `P15-10`). */
  readonly id: string;
  /** Documento e item de origem (`MOC 7.0 Anexo I, item 4.2.1`). */
  readonly fonte: string;
  conferir(contexto: C): RejeicaoSim | undefined;
}

/** Consultas somente leitura ao estado, para as regras. */
export interface VisaoSim {
  readonly configuracao: ConfiguracaoSim;
  readonly contingencia: Svc | undefined;
  nfe(chave: string): RegistroNfe | undefined;
  nfePorNumero(emitente: string, mod: string, serie: string, nNF: string): RegistroNfe | undefined;
  pendentePorNumero(emitente: string, mod: string, serie: string, nNF: string): NfePendente | undefined;
  inutilizacaoCom(CNPJ: string, ano: string, mod: string, serie: number, nNF: number): RegistroInutilizacao | undefined;
  inutilizacoes(): readonly RegistroInutilizacao[];
  eventos(chave: string): readonly RegistroEvento[];
  /** EPEC registrados do emitente (posições 7 a 20 da chave). */
  epecs(emitente: string): readonly RegistroEvento[];
  contribuinte(uf: string, ie: string): Contribuinte | undefined;
}

/** Campos da NF-e usados pelas regras de autorização. */
export interface FatosNfe {
  readonly id: string;
  readonly cUF: string;
  readonly cNF: string;
  readonly mod: string;
  readonly serie: string;
  readonly nNF: string;
  readonly dhEmi: string;
  readonly tpEmis: string;
  readonly cDV: string;
  readonly tpAmb: string;
  readonly emitente: Documento & { readonly xNome: string; readonly IE?: string; readonly UF: string };
  /** Campos da identificação que as regras do modelo (NF-e ou NFC-e) conferem; ausentes em fatos montados à mão. */
  readonly ide?: {
    readonly tpNF: string;
    readonly idDest: string;
    readonly tpImp: string;
    readonly finNFe: string;
    readonly indFinal: string;
    readonly indPres: string;
    readonly tpNFCredito?: string;
    readonly tpNFDebito?: string;
  };
  readonly vNF?: string;
  /** Campos que a NF-e repete do EPEC, pelos nomes do `detEvento` (2AB08-30); ausentes em fatos montados à mão. */
  readonly resumo?: Readonly<Record<string, string>>;
  readonly destinatario?: Documento & { readonly idEstrangeiro?: string; readonly indIEDest?: string };
  /** Itens: o que as regras do grupo I e do ICMS (N12) conferem; ausentes em fatos montados à mão. */
  readonly itens?: readonly {
    readonly CFOP: string;
    readonly NCM: string;
    /** CST do ICMS; ausente com CSOSN ou sem ICMS. */
    readonly CST?: string;
    readonly veicProd: boolean;
    readonly cProdANP?: string;
    /** Retenção do ICMS monofásico (CST 15), quando a quantidade vem informada. */
    readonly retencaoMono?: { readonly qBC: string; readonly adRem: string; readonly valor: string };
  }[];
  /**
   * Grupo ZX (`infNFeSupl`): o QR Code e, na versão 3 off-line, se a assinatura confere com o certificado da nota
   * (conferida antes das regras, porque a verificação é assíncrona).
   */
  readonly supl?: { readonly qrCode?: string; readonly assinaturaConfere?: boolean };
}

export interface ContextoAutorizacao {
  readonly nfe: FatosNfe;
  readonly chave: string;
  readonly autorizador: AutorizadorSim;
  readonly visao: VisaoSim;
  readonly agora: number;
}

export interface FatosEvento {
  readonly id: string;
  readonly cOrgao: string;
  readonly tpAmb: string;
  readonly autor: Documento;
  readonly chNFe: string;
  readonly dhEvento: string;
  readonly tpEvento: string;
  readonly nSeqEvento: string;
  readonly verEvento: string;
  /** Campos do `detEvento`, pelo nome local (`nProt`, `xJust`, `cOrgaoAutor`...); no EPEC, também `dest/UF`, `dest/vNF`... */
  readonly det: Readonly<Record<string, string>>;
  /** Itens do pedido de crédito de combustível (211140). */
  readonly consumo?: readonly { readonly nItem: string; readonly vIBS: string }[];
  /** Itens da solicitação de crédito presumido (211110). */
  readonly creditos?: readonly CreditoDoEvento[];
}

/** `gCredPresOper` de um item no evento 211110. */
export interface CreditoDoEvento {
  readonly nItem: string;
  readonly vBCCredPres: string;
  readonly ibs?: { readonly pCredPres: string; readonly vCredPres: string };
  readonly cbs?: { readonly pCredPres: string; readonly vCredPres: string };
}

export interface ContextoEvento {
  readonly evento: FatosEvento;
  readonly autorizador: AutorizadorSim;
  readonly visao: VisaoSim;
  readonly agora: number;
}

export interface FatosInutilizacao {
  readonly id: string;
  readonly tpAmb: string;
  readonly cUF: string;
  readonly ano: string;
  readonly CNPJ: string;
  readonly mod: string;
  readonly serie: string;
  readonly nNFIni: string;
  readonly nNFFin: string;
}

export interface ContextoInutilizacao {
  readonly inut: FatosInutilizacao;
  readonly visao: VisaoSim;
  readonly agora: number;
}

export interface RegrasSim {
  readonly autorizacao: readonly RegraSim<ContextoAutorizacao>[];
  readonly evento: readonly RegraSim<ContextoEvento>[];
  readonly inutilizacao: readonly RegraSim<ContextoInutilizacao>[];
}

const ANEXO_I = 'MOC 7.0 Anexo I';
const VISAO_GERAL = 'MOC 7.0 Visão Geral';
const reject = (cStat: string, params?: Readonly<Record<string, string>>): RejeicaoSim =>
  params === undefined ? { cStat } : { cStat, parametros: params };

/** RV N12-70: o CST do item é recusado com o destinatário não contribuinte, fora das exceções. */
function cstVedadoComNaoContribuinte(
  it: NonNullable<FatosNfe['itens']>[number],
  ide: NonNullable<FatosNfe['ide']>,
  uf: string,
): boolean {
  const cst = it.CST;
  if (cst === undefined || ['00', '20', '40', '41', '60', '61'].includes(cst)) return false;
  const cfop = it.CFOP;
  if ((cst === '50' || cst === '51') && ide.finNFe === '4') return false;
  if (cst === '50') {
    const ind = indicadoresCfop(cfop);
    if (ind === undefined || ind.indRetor || ind.indRemes || cfop === '5949' || cfop === '6949') return false;
  }
  if (cst === '51' && (['5123', '5922', '6123', '6922'].includes(cfop) || ide.idDest === '1')) return false;
  if ((cst === '10' || cst === '02') && ide.idDest === '1') return false;
  if (cst === '30' && ide.idDest === '2') {
    if (it.cProdANP !== undefined && !ANP_NAO_PETROLEO.has(it.cProdANP)) return false;
    if (it.NCM === '27160000') return false;
  }
  return !(cst === '90' && uf === 'CE' && (cfop === '5403' || cfop === '5405'));
}

/** Códigos ANP em que a N41-20 multiplica a retenção do CST 15 por 0,3333 (diesel A e diesel B). */
const ANP_RETENCAO_COM_FATOR = new Set([
  '420102004',
  '420102005',
  '420105001',
  '820101003',
  '820101011',
  '820101012',
  '820101013',
  '820101026',
  '820101027',
  '820101032',
  '820101033',
  '820101034',
]);

/** RV N41-10 e N41-20: a retenção difere da conta, arredondada em 2 casas, em mais de 0,01. */
function retencaoDivergente(it: NonNullable<FatosNfe['itens']>[number]): boolean {
  if (it.retencaoMono === undefined) return false;
  const { qBC, adRem, valor } = it.retencaoMono;
  const fator = it.cProdANP !== undefined && ANP_RETENCAO_COM_FATOR.has(it.cProdANP) ? 0.3333 : 1;
  // As folgas são do ponto flutuante.
  const calculado = Math.round(Number(qBC) * Number(adRem) * fator * 100 + 1e-6) / 100;
  return Math.abs(Number(valor) - calculado) > 0.01 + 1e-6;
}

/** Códigos ANP fora da exceção 5 da N12-70 (não derivados de petróleo). */
const ANP_NAO_PETROLEO = new Set([
  '820101001',
  '820101010',
  '810102001',
  '810102004',
  '810102002',
  '810102003',
  '810101002',
  '810101001',
  '810101003',
  '220101003',
  '220101004',
  '220101002',
  '220101001',
  '220101005',
  '220101006',
  '560101001',
]);

const EMITENTE_EVENTOS = new Set(['110110', '110111', '110112']);
const EPEC = '110140';
/** Solicitação de apropriação de crédito presumido do IBS e da CBS (NT 2026.011 v1.00, seção 2.10). */
const CREDITO_PRESUMIDO = '211110';
const PREVISAO_ENTREGA = '112150';
const ACEITE_NOTA_CREDITO = '211128';
const IMOBILIZACAO = '211130';
const CREDITO_COMBUSTIVEL = '211140';
const CREDITO_ATIVIDADE = '211150';
const CANCELAMENTO_DE_EVENTO = '110001';
/** Eventos da reforma tributária que o simulador registra, todos da SVRS. */
export const EVENTOS_RTC: ReadonlySet<string> = new Set([
  CREDITO_PRESUMIDO,
  PREVISAO_ENTREGA,
  ACEITE_NOTA_CREDITO,
  IMOBILIZACAO,
  CANCELAMENTO_DE_EVENTO,
  '112120',
  '112140',
  CREDITO_COMBUSTIVEL,
  CREDITO_ATIVIDADE,
  '112130',
  '211124',
  // Sucessão: a NT não confere quem é a sucessora.
  '212110',
  '212120',
]);
/** Eventos por item de quem emitiu a nota (2P21-05). */
const DO_EMITENTE: ReadonlySet<string> = new Set(['112120', '112130', '112140']);
/** Eventos por item cujo autor é o destinatário da nota (2P21-10). */
const DO_DESTINATARIO: ReadonlySet<string> = new Set([
  ACEITE_NOTA_CREDITO,
  IMOBILIZACAO,
  CREDITO_COMBUSTIVEL,
  CREDITO_ATIVIDADE,
  '211124',
]);
const NT_EVENTOS_RTC = 'NT 2026.011 v1.00';
const NT_EPEC = 'NT 2014.001 v1.41';
/** Prazo da NF-e do EPEC, em milissegundos (NT 2014.001 v1.41, item 4). */
const PRAZO_EPEC_MS = 168 * 3_600_000;
/** Limite de valor do EPEC (nota *3 do item 3.9), "definido inicialmente" em 500 milhões. */
const LIMITE_EPEC = 500_000_000;
const CANCELAMENTOS = new Set(['110111', '110112']);
const MANIFESTACOES = new Set(['210200', '210210', '210220', '210240']);
/** Manifestações conclusivas (MOC 7.0 Visão Geral, 5.11.3, H06). */
const CONCLUSIVAS = new Set(['210200', '210220', '210240']);

// ---------- autorização (MOC 7.0 Anexo I, item 4.2.1) ----------

/**
 * Contribuinte do emitente no cadastro simulado: `null` quando a regra não se aplica (sem IE, ou cadastro sem nenhum
 * contribuinte da UF do emitente), `undefined` quando a IE não está cadastrada.
 */
function cadastroDoEmitente(nfe: FatosNfe, view: VisaoSim): Contribuinte | undefined | null {
  const ie = nfe.emitente.IE;
  if (ie === undefined || !view.configuracao.cadastro.some((c) => c.UF === nfe.emitente.UF)) return null;
  return view.contribuinte(nfe.emitente.UF, ie);
}

/** EPEC sem a NF-e de mesma chave autorizada ou denegada (NT 2014.001 v1.41, item 5.1). */
export function pendente(epec: RegistroEvento, view: Pick<VisaoSim, 'nfe'>): boolean {
  return view.nfe(epec.chave) === undefined;
}

function aamm(dhEmi: string): string {
  return `${dhEmi.slice(2, 4)}${dhEmi.slice(5, 7)}`;
}

/** Campos que a NF-e tem de repetir do EPEC (nota *1 do item 5.1 da NT 2014.001). */
const CAMPOS_DO_EPEC = [
  'IE',
  'dhEmi',
  'tpNF',
  'dest/UF',
  'dest/CNPJ',
  'dest/CPF',
  'dest/idEstrangeiro',
  'dest/IE',
  'dest/vNF',
  'dest/vICMS',
  'dest/vST',
] as const;

/** NFC-e, ou NF-e com DANFE Simplificado Tipo 2 (tpImp 6), que a NT 2026.002 v1.11 põe sob as regras B11 e B25. */
function simplificada(nfe: FatosNfe): boolean {
  return nfe.mod === '65' || (nfe.mod === '55' && nfe.ide?.tpImp === '6');
}

/**
 * O simulador faz o papel da SVRS: a UF dele é atendida pela SVRS nos dados de endpoints do `@sinete/transport`. É onde
 * a NF-e do contribuinte exclusivo do IBS/CBS, sem IE, é autorizada (NT 2026.007 v1.10, C17-11).
 */
export function simulaSvrs(cfg: ConfiguracaoSim): boolean {
  return ehUf(cfg.uf) && nfeAutorizadorDaUf(cfg.uf, cfg.ambiente) === 'SVRS';
}

/** Pedido recebido pelo endpoint normal da SVRS; os da SVC não herdam a exceção da C17-11. */
function ehSvrs(view: VisaoSim, autorizador: AutorizadorSim): boolean {
  return autorizador === 'uf' && simulaSvrs(view.configuracao);
}

/** 01/01/2033 00:00 UTC, em milissegundos: fim da C17-42 (NT 2026.007 v1.10). */
const INICIO_2033_UTC = 1_988_150_400_000;

/** NF-e sem IE já registrada pelo simulador (a que a SVRS autorizou de outra UF). */
function registroSemIe(r: RegistroNfe | undefined): boolean {
  return r?.mod === '55' && r.emitente.IE === undefined;
}

/** NF-e de contribuinte exclusivo do IBS/CBS: modelo 55 sem `emit/IE` (NT 2026.007 v1.10). */
function semIe(nfe: FatosNfe): boolean {
  return nfe.mod === '55' && nfe.emitente.IE === undefined;
}

const autorizacao: RegraSim<ContextoAutorizacao>[] = [
  {
    id: 'A03-10',
    fonte: `${ANEXO_I}, item 4.2.1 (A. Dados da NF-e)`,
    conferir({ nfe, chave }: ContextoAutorizacao): RejeicaoSim | undefined {
      const emit = (nfe.emitente.CNPJ ?? `000${nfe.emitente.CPF ?? ''}`).padStart(14, '0');
      const esperado =
        `${nfe.cUF}${aamm(nfe.dhEmi)}${emit}${nfe.mod.padStart(2, '0')}${nfe.serie.padStart(3, '0')}` +
        `${nfe.nNF.padStart(9, '0')}${nfe.tpEmis}${nfe.cNF.padStart(8, '0')}${nfe.cDV}`;
      const dvOk = lerChaveAcesso(chave, { conferirEmitente: false }).ok;
      return esperado === chave && dvOk ? undefined : reject('502');
    },
  },
  {
    id: 'B02-10',
    fonte: `${ANEXO_I}, item 4.2.1 (B. Identificação da NF-e); NT 2026.007 v1.10 (a SVRS autoriza a NF-e sem IE de qualquer UF)`,
    conferir: ({ nfe, autorizador, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined =>
      view.configuracao.cUFsAtendidas.includes(nfe.cUF) || (semIe(nfe) && ehSvrs(view, autorizador))
        ? undefined
        : reject('226'),
  },
  {
    id: 'B11-10',
    fonte: `${ANEXO_I}, item 4.2.1, e NT 2026.002 v1.11: NFC-e e NF-e Tipo 2 só de saída (tpNF 1)`,
    conferir: ({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined =>
      simplificada(nfe) && nfe.ide !== undefined && nfe.ide.tpNF !== '1' ? reject('706') : undefined,
  },
  {
    id: 'B11a-10',
    fonte: `${ANEXO_I}, item 4.2.1, e NT 2026.002 v1.11: NFC-e e NF-e Tipo 2 só em operação interna (idDest 1)`,
    conferir: ({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined =>
      simplificada(nfe) && nfe.ide !== undefined && nfe.ide.idDest !== '1' ? reject('707') : undefined,
  },
  {
    id: 'B21-10',
    fonte: `${ANEXO_I}, item 4.2.1; NFC-e com tpImp 4 ou 5 (DANFC-e)`,
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      if (nfe.ide === undefined) return undefined;
      const nfceImp = nfe.ide.tpImp === '4' || nfe.ide.tpImp === '5';
      if (nfe.mod === '65') return nfceImp ? undefined : reject('709');
      // B21-20: NF-e com o formato do DANFC-e.
      return nfceImp ? reject('710') : undefined;
    },
  },
  {
    id: 'B22-10',
    fonte: `${ANEXO_I}, item 4.2.1, e NT 2026.002 v1.11: na NF-e, contingência off-line (tpEmis 9) só com tpImp 6`,
    conferir: ({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined =>
      nfe.mod === '55' && nfe.tpEmis === '9' && nfe.ide?.tpImp !== '6' ? reject('711') : undefined,
  },
  {
    id: 'B22-30',
    fonte: `${ANEXO_I}, item 4.2.1; tpEmis 3, 6 ou 7 só na SVC`,
    conferir: ({ nfe, autorizador }: ContextoAutorizacao): RejeicaoSim | undefined =>
      autorizador === 'uf' && ['3', '6', '7'].includes(nfe.tpEmis) ? reject('570') : undefined,
  },
  {
    id: 'B22-60',
    fonte: `${ANEXO_I}, item 4.2.1; na SVC, tpEmis 6 (SVC-AN) ou 7 (SVC-RS)`,
    conferir({ nfe, autorizador, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      if (autorizador !== 'svc') return undefined;
      return nfe.tpEmis === (view.contingencia === 'SVC-RS' ? '7' : '6') ? undefined : reject('713');
    },
  },
  {
    id: 'B22-70',
    fonte: `${ANEXO_I}, item 4.2.1; NFC-e não é autorizada pela SVC`,
    conferir: ({ nfe, autorizador }: ContextoAutorizacao): RejeicaoSim | undefined =>
      autorizador === 'svc' && nfe.mod === '65' ? reject('783') : undefined,
  },
  {
    id: 'B24-10',
    fonte: `${ANEXO_I}, item 4.2.1`,
    conferir: ({ nfe, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined =>
      nfe.tpAmb === view.configuracao.tpAmb ? undefined : reject('252'),
  },
  {
    id: 'B25-20',
    fonte: `${ANEXO_I}, item 4.2.1 (B25-20, B25a-10); NT 2025.002 v1.51, B25b-20 (NFC-e presencial: indPres 1, 4 ou 5); NT 2026.002 v1.11 (também a NF-e Tipo 2)`,
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      const ide = nfe.ide;
      if (!simplificada(nfe) || ide === undefined) return undefined;
      if (ide.finNFe !== '1') return reject('715');
      if (ide.indFinal !== '1') return reject('716');
      return ['1', '4', '5'].includes(ide.indPres) ? undefined : reject('717');
    },
  },
  {
    id: 'ZX02-10',
    fonte:
      'NT 2026.002 v1.11, ZX02-10: QR Code obrigatório na NFC-e e na NF-e com DANFE Simplificado Tipo 2 (tpImp 6), menos na NFF; a ZX01-10 (393) saiu do texto',
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      const exige = nfe.mod === '65' || nfe.ide?.tpImp === '6';
      if (!exige || nfe.tpEmis === '3') return undefined;
      return nfe.supl?.qrCode === undefined ? reject('394') : undefined;
    },
  },
  {
    id: 'ZX02-222',
    fonte:
      'NT 2025.001 v1.03, regras ZX02-222 a ZX02-338 (QR Code versões 2 e 3; o hash da versão 2 com o CSC não é conferido)',
    conferir({ nfe, chave }: ContextoAutorizacao): RejeicaoSim | undefined {
      const qr = nfe.supl?.qrCode;
      if (qr === undefined) return undefined;
      const p = parametrosDoQrCode(qr);
      if (p === undefined) return undefined;
      const [chQr, versao, tpAmb] = p;
      // ZX02-220 (NT 2026.002): na NF-e, só a versão 3.
      if (nfe.mod === '55' && versao !== '3') return reject('672');
      const divergente = (param: string): RejeicaoSim => reject('397', { Param: param });
      if (chQr === undefined || chQr === '') return reject('396', { Param: 'chNFe' });
      if (chQr !== chave) return divergente('chNFe');
      if (versao !== '2' && versao !== '3') return reject('398', { Param: versao ?? '' });
      if (versao === '2' && nfe.emitente.CPF !== undefined) return reject('444');
      if (tpAmb !== nfe.tpAmb) return divergente('tpAmb');
      const offline = nfe.tpEmis === '9';
      if (offline) {
        if (p[3] !== nfe.dhEmi.slice(8, 10)) return divergente('dhEmi');
        if (nfe.vNF !== undefined && Number(p[4]) !== Number(nfe.vNF)) return divergente('vNF');
      }
      if (versao !== '3') return undefined;
      if (!offline) return p.length > 3 ? reject('445') : undefined;
      const d = nfe.destinatario;
      const [tp, id] = [p[5] ?? '', p[6] ?? ''];
      const esperado =
        d?.CNPJ !== undefined
          ? ['1', d.CNPJ]
          : d?.CPF !== undefined
            ? ['2', d.CPF]
            : d?.idEstrangeiro !== undefined
              ? ['3', '']
              : ['', ''];
      if (tp !== esperado[0] || id !== esperado[1]) return divergente('idDest');
      if (p.length < 8 || (p[7] ?? '') === '') return reject('474');
      return nfe.supl?.assinaturaConfere === true ? undefined : reject('583');
    },
  },
  {
    id: 'I08-144',
    fonte: `${ANEXO_I}, RV I08-144, com as exceções da nota de crédito 03, 04 e 06 e da nota de débito 09 da NT 2025.002 v1.61 (Tabela CFOP, indDevol)`,
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      const ide = nfe.ide;
      if (nfe.mod !== '55' || ide === undefined || nfe.itens === undefined) return undefined;
      if (ide.finNFe === '2' || ide.finNFe === '4') return undefined;
      if (ide.finNFe === '5' && ['03', '04', '06'].includes(ide.tpNFCredito ?? '')) return undefined;
      if (ide.finNFe === '6' && ide.tpNFDebito === '09') return undefined;
      const n = nfe.itens.findIndex((it) => indicadoresCfop(it.CFOP)?.indDevol === true);
      return n < 0 ? undefined : reject('328', { nItem: String(n + 1) });
    },
  },
  {
    id: 'N12-70',
    fonte: `${ANEXO_I}, RV N12-70, no texto da NT 2023.001 v1.60 e da NT 2023.003 v1.40 (exceções 1 a 9 e a observação do CE)`,
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      const ide = nfe.ide;
      if (nfe.mod !== '55' || ide === undefined || nfe.itens === undefined) return undefined;
      if (nfe.destinatario?.indIEDest !== '9' || ide.tpNF === '0') return undefined;
      if (nfe.itens.some((it) => it.veicProd)) return undefined;
      const n = nfe.itens.findIndex((it) => cstVedadoComNaoContribuinte(it, ide, nfe.emitente.UF));
      return n < 0 ? undefined : reject('508', { nItem: String(n + 1) });
    },
  },
  {
    id: 'N41-10',
    fonte: 'NT 2023.001 v1.60, RV N41-10 e N41-20 (só na nota normal; fator 0,3333 nos códigos ANP da N41-20)',
    conferir({ nfe }: ContextoAutorizacao): RejeicaoSim | undefined {
      if (nfe.mod !== '55' || nfe.ide?.finNFe !== '1') return undefined;
      const n = nfe.itens?.findIndex(retencaoDivergente) ?? -1;
      return n < 0 ? undefined : reject('964', { nItem: String(n + 1) });
    },
  },
  {
    id: 'C17',
    fonte: `${ANEXO_I}, item 4.2.1 (C17-20 e C17-30); NT 2026.007 v1.10 (C17-10 excluída, C17-11 e C17-42, até 2032)`,
    conferir({ nfe, autorizador, visao: view, agora }: ContextoAutorizacao): RejeicaoSim | undefined {
      const ie = nfe.emitente.IE;
      // Sem IE é o contribuinte exclusivo do IBS/CBS: a C17-10 (229) foi excluída; a NFC-e dele é recusada (C17-42, 156)
      // e a NF-e só é autorizada na SVRS (C17-11, 166).
      if (ie === undefined) {
        // A C17-42 vale até o fim de 2032. Como no montador, só recusa quando todas as leituras caem antes de 2033: a
        // data local do dhEmi e o instante do recebimento em Brasília e em UTC (UTC é a mais tardia das duas).
        if (nfe.mod === '65')
          return nfe.dhEmi.slice(0, 4) < '2033' && agora < INICIO_2033_UTC ? reject('156') : undefined;
        return ehSvrs(view, autorizador) ? undefined : reject('166');
      }
      if (/^0*$/.test(ie)) return reject('209');
      if (ie === 'ISENTO') {
        // Só a NF-e avulsa (modelo 55, série 890 a 919) pode ter o emitente ISENTO.
        const serie = Number(nfe.serie);
        return nfe.mod === '55' && serie >= 890 && serie <= 919 ? undefined : reject('554');
      }
      const uf = nfe.emitente.UF;
      return ehUf(uf) && lerIe(ie, uf).ok ? undefined : reject('209');
    },
  },
  {
    // 1C17-10 a 1C17-34: só quando o cadastro simulado tem contribuintes da UF do emitente.
    id: '1C17',
    fonte: `${ANEXO_I}, item 4.2.1 (1. Banco de Dados: Emitente), regras 1C17-10, 1C17-20, 1C17-30 e 1C17-34`,
    conferir({ nfe, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      const c = cadastroDoEmitente(nfe, view);
      if (c === null) return undefined;
      if (c === undefined) return reject('230');
      if (nfe.emitente.CNPJ !== undefined && c.CNPJ !== nfe.emitente.CNPJ) return reject('231');
      if (nfe.emitente.CPF !== undefined && c.CPF !== nfe.emitente.CPF) return reject('622');
      return c.situacao === 'nao-habilitado' ? reject('203') : undefined;
    },
  },
  {
    id: '2B08',
    fonte: `${ANEXO_I}, item 4.2.1 (2. Banco de Dados: NF-e), regras 2B08-10 a 2B08-50`,
    conferir({ nfe, chave, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      const emit = docKey(nfe.emitente) ?? '';
      const existing = view.nfePorNumero(emit, nfe.mod, nfe.serie, nfe.nNF);
      if (existing !== undefined) {
        if (existing.chave !== chave) return reject('539', { chNFe: existing.chave, nRec: existing.nRec });
        if (existing.situacao === 'cancelada') return reject('218', { nRec: existing.nRec });
        if (existing.situacao === 'denegada') return reject('205', { nRec: existing.nRec });
        return reject('204', { nRec: existing.nRec });
      }
      return view.pendentePorNumero(emit, nfe.mod, nfe.serie, nfe.nNF) === undefined ? undefined : reject('635');
    },
  },
  {
    id: '2AB08',
    fonte: `${NT_EPEC}, item 5.1 (2AB08-10 a 2AB08-40)`,
    conferir({ nfe, chave, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      if (nfe.mod !== '55') return undefined;
      const epec = view.epecs(chave.slice(6, 20)).find((x) => x.chave.slice(20, 34) === chave.slice(20, 34));
      if (epec === undefined) return nfe.tpEmis === '4' ? reject('468') : undefined;
      if (nfe.tpEmis !== '4') return reject('692', { 'Chave EPEC': epec.chave });
      if (epec.chave !== chave) return reject('691', { 'Chave EPEC': epec.chave });
      const [a, b] = [nfe.resumo ?? {}, epec.det ?? {}];
      const tag = CAMPOS_DO_EPEC.find((k) => a[k] !== b[k]);
      return tag === undefined ? undefined : reject('467', { tag: tag.replace('dest/', '') });
    },
  },
  {
    id: '3B08-100',
    fonte: `${ANEXO_I}, item 4.2.1 (3. Banco de Dados: Inutilização; o ano da inutilização contra o AA da chave)`,
    conferir({ nfe, chave, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      const cnpj = nfe.emitente.CNPJ;
      if (cnpj === undefined) return undefined;
      const ano = chave.slice(2, 4);
      return view.inutilizacaoCom(cnpj, ano, nfe.mod, Number(nfe.serie), Number(nfe.nNF)) ? reject('206') : undefined;
    },
  },
  {
    // Denegação por último: a NF-e passou em todas as rejeições e fica registrada como denegada, com protocolo.
    id: '1C17-40',
    fonte: `${ANEXO_I}, item 4.2.1 (1. Banco de Dados: Emitente); NT 2023.002 v1.00, item 6 (a NFC-e não é denegada: 1C17-38, rejeição 781)`,
    conferir({ nfe, visao: view }: ContextoAutorizacao): RejeicaoSim | undefined {
      if (cadastroDoEmitente(nfe, view)?.situacao !== 'irregular') return undefined;
      return nfe.mod === '65' ? reject('781') : reject('301');
    },
  },
];

// ---------- eventos (MOC 7.0 Visão Geral, itens 5.8 a 5.11) ----------

/** J02a a J02g e P12-10 a P12-34: validação da chave de acesso, na ordem do MOC. */
export function rejeicaoDaChave(chave: string, agora: number, deslocamentoMin: number): RejeicaoSim | undefined {
  const r = lerChaveAcesso(chave);
  if (r.ok) {
    if (Number(r.valor.aamm.slice(0, 2)) > yearOf(agora, deslocamentoMin) % 100) return reject('615');
    // O parser aceita a chave de qualquer DF-e (CT-e 57, MDF-e 58...); aqui só NF-e e NFC-e (J02e, P12-30).
    return r.valor.mod === '55' || r.valor.mod === '65' ? undefined : reject('618');
  }
  const byIssue: Readonly<Record<string, string>> = {
    chave_dv_invalido: '236',
    chave_uf_invalida: '614',
    chave_ano_invalido: '615',
    chave_mes_invalido: '616',
    chave_emitente_invalido: '617',
    chave_cnpj_alfanumerico_fora_da_vigencia: '617',
    chave_modelo_invalido: '618',
    chave_modelo_nao_suportado: '618',
    chave_numero_invalido: '619',
  };
  return reject(byIssue[r.erro.code] ?? '236');
}

function nfeDo(ctx: ContextoEvento): RegistroNfe | undefined {
  return ctx.visao.nfe(ctx.evento.chNFe);
}

/**
 * Limite de três meses depois de `AAAA-MM-DD`, para comparar como texto. O dia pode não existir no mês (31 de fevereiro):
 * na comparação ele vale como o último.
 */
function tresMesesDepois(dia: string): string {
  const [ano, mes, d] = dia.split('-') as [string, string, string];
  const n = Number(ano) * 12 + Number(mes) + 2;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}-${d}`;
}

const TOLERANCIA_MS = 5 * 60_000;

const evento: RegraSim<ContextoEvento>[] = [
  {
    id: 'P07-10',
    fonte: `${VISAO_GERAL}, tabela 5-35`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      const esperado = `ID${e.tpEvento}${e.chNFe}${e.nSeqEvento.padStart(2, '0')}`;
      return e.id === esperado ? undefined : reject('572');
    },
  },
  {
    // Cancelamento, CC-e e cancelamento por substituição vão para a UF; manifestação vai para o AN (cOrgao 91).
    id: 'P08-10',
    fonte: `${VISAO_GERAL}, tabela 5-35`,
    conferir({ evento: e, autorizador, visao: view }: ContextoEvento): RejeicaoSim | undefined {
      // A SVRS registra o evento da reforma de qualquer UF, e a NT 2026.011 não diz o cOrgao dele: qualquer um passa.
      if (EVENTOS_RTC.has(e.tpEvento)) return autorizador === 'uf' ? undefined : reject('250');
      const orgao = autorizador === 'an' ? '91' : e.chNFe.slice(0, 2);
      const doOrgao =
        autorizador === 'an' ? MANIFESTACOES.has(e.tpEvento) || e.tpEvento === EPEC : EMITENTE_EVENTOS.has(e.tpEvento);
      // A SVRS também recebe os eventos da NF-e sem IE de outra UF que ela autorizou (NT 2026.007 v1.10, C17-11).
      const atende =
        autorizador === 'an' ||
        view.configuracao.cUFsAtendidas.includes(e.cOrgao) ||
        (ehSvrs(view, autorizador) && registroSemIe(view.nfe(e.chNFe)));
      return e.cOrgao === orgao && doOrgao && atende ? undefined : reject('250');
    },
  },
  {
    id: 'P09-10',
    fonte: `${VISAO_GERAL}, tabela 5-35`,
    conferir: ({ evento: e, visao: view }: ContextoEvento): RejeicaoSim | undefined =>
      e.tpAmb === view.configuracao.tpAmb ? undefined : reject('252'),
  },
  {
    id: 'P10-10',
    fonte: `${VISAO_GERAL}, tabela 5-35 (P10-10 e P11-10)`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      if (e.autor.CNPJ !== undefined) return lerCnpj(e.autor.CNPJ).ok ? undefined : reject('489');
      return lerCpf(e.autor.CPF ?? '').ok ? undefined : reject('490');
    },
  },
  {
    id: 'P12-10',
    fonte: `${VISAO_GERAL}, tabela 5-35 (P12-10 a P12-34)`,
    conferir: ({ evento: e, agora: now, visao: view }: ContextoEvento): RejeicaoSim | undefined =>
      rejeicaoDaChave(e.chNFe, now, view.configuracao.deslocamentoMin),
  },
  {
    id: 'P12-44',
    fonte: `${VISAO_GERAL}, tabela 5-38 (autor do evento do emitente)`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      if (!EMITENTE_EVENTOS.has(e.tpEvento) && e.tpEvento !== EPEC) return undefined;
      const emit = e.chNFe.slice(6, 20);
      const autor = e.autor.CNPJ ?? `000${e.autor.CPF ?? ''}`;
      return autor === emit ? undefined : reject('574');
    },
  },
  {
    id: 'P13-10',
    fonte: `${VISAO_GERAL}, tabela 5-35 (tolerância de 5 minutos)`,
    conferir({ evento: e, agora: now }: ContextoEvento): RejeicaoSim | undefined {
      const t = parseDateTime(e.dhEvento);
      return t !== undefined && t > now + TOLERANCIA_MS ? reject('578') : undefined;
    },
  },
  {
    id: '3P15-10',
    fonte: `${VISAO_GERAL}, tabela 5-35`,
    conferir({ evento: e, visao: view }: ContextoEvento): RejeicaoSim | undefined {
      // No cancelamento de evento o número é o do evento cancelado, e a chave inclui o tipo dele (NT 2026.011, 2P06-10).
      const dup = view
        .eventos(e.chNFe)
        .some(
          (x) =>
            x.tpEvento === e.tpEvento &&
            x.nSeqEvento === Number(e.nSeqEvento) &&
            (e.tpEvento !== CANCELAMENTO_DE_EVENTO || x.det?.tpEventoAut === e.det.tpEventoAut),
        );
      return dup ? reject('573') : undefined;
    },
  },
  {
    id: 'P15-10',
    fonte: `${VISAO_GERAL}, tabelas 5-38 (cancelamento), 5-40 (CC-e, GA03: 1 a 20) e 5-42 (manifestação, H02)`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      const n = Number(e.nSeqEvento);
      if (e.tpEvento === '110110') return n > 20 ? reject('594') : undefined;
      // "Evento incremental" (NT 2026.011, 2.10), sem limite próprio.
      if (EVENTOS_RTC.has(e.tpEvento)) return undefined;
      return n === 1 ? undefined : reject('594');
    },
  },
  {
    id: 'P20-10',
    fonte: `${VISAO_GERAL}, tabela 5-38 (cancelamento por substituição: P20-10 e P21-10)`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      if (e.tpEvento !== '110112' && e.tpEvento !== EPEC) return undefined;
      if (e.det.cOrgaoAutor !== e.chNFe.slice(0, 2)) return reject('455');
      return e.det.tpAutor === '1' ? undefined : reject('466');
    },
  },
  {
    id: 'P12-EPEC',
    fonte: `${NT_EPEC}, item 3.9 (P11-21, P12-32, P12-50 e P23 a P34)`,
    conferir({ evento: e, agora: now }: ContextoEvento): RejeicaoSim | undefined {
      if (e.tpEvento !== EPEC) return undefined;
      const serie = Number(e.chNFe.slice(22, 25));
      const daFaixaCpf = serie >= 920 && serie <= 969;
      if (e.autor.CPF !== undefined && !daFaixaCpf) return reject('495');
      if (serie > 889 && !daFaixaCpf) return reject('266');
      if (e.chNFe[34] !== '4') return reject('484');
      const emissao = parseDateTime(e.det.dhEmi ?? '') ?? 0;
      if (emissao > now + TOLERANCIA_MS) return reject('212');
      if (now - emissao > 86_400_000) return reject('228');
      if (emissao > (parseDateTime(e.dhEvento) ?? 0)) return reject('577');
      if (aamm(e.det.dhEmi ?? '') !== e.chNFe.slice(2, 6)) return reject('659');
      const uf = ufPorCUf(e.chNFe.slice(0, 2))?.sigla ?? '';
      const ie = e.det.IE ?? '';
      if (/^0*$/.test(ie)) return reject('229');
      if (!ehUf(uf) || !lerIe(ie, uf).ok) return reject('209');
      const destUf = e.det['dest/UF'] ?? '';
      const estrangeiro = e.det['dest/idEstrangeiro'] !== undefined;
      if (destUf === 'EX' && !estrangeiro) return reject('720');
      if (estrangeiro && destUf !== 'EX' && destUf !== uf) return reject('721');
      const ieDest = e.det['dest/IE'];
      if (ieDest !== undefined && destUf === 'EX') return reject('792');
      if (ieDest !== undefined && (!ehUf(destUf) || !lerIe(ieDest, destUf).ok)) return reject('210');
      const acima = (campo: string): boolean => Number(e.det[campo]) > LIMITE_EPEC;
      if (acima('dest/vNF')) return reject('628');
      if (acima('dest/vICMS')) return reject('417');
      return acima('dest/vST') ? reject('418') : undefined;
    },
  },
  {
    id: '2P10-EPEC',
    fonte: `${NT_EPEC}, item 3.9 (2P10-10, 3P12-10, 4P12-10 e 5P12-10) e item 4 (bloqueio depois de 168 horas)`,
    conferir({ evento: e, visao: view, agora: now }: ContextoEvento): RejeicaoSim | undefined {
      if (e.tpEvento !== EPEC) return undefined;
      const emit = e.chNFe.slice(6, 20);
      const epecs = view.epecs(emit);
      if (epecs.some((x) => pendente(x, view) && now - (parseDateTime(x.dhRegEvento) ?? now) > PRAZO_EPEC_MS))
        return reject('142');
      // Modelo, série e número: posições 21 a 34 da chave.
      const numero = e.chNFe.slice(20, 34);
      if (epecs.some((x) => x.chave.slice(20, 34) === numero)) return reject('485');
      const [mod, serie, nNF] = [e.chNFe.slice(20, 22), e.chNFe.slice(22, 25), e.chNFe.slice(25, 34)];
      if (view.nfePorNumero(e.autor.CNPJ ?? e.autor.CPF ?? '', mod, serie, nNF) !== undefined) return reject('661');
      return view.inutilizacaoCom(emit, e.chNFe.slice(2, 4), mod, Number(serie), Number(nNF)) === undefined
        ? undefined
        : reject('662');
    },
  },
  {
    id: 'GA03a',
    fonte: `${VISAO_GERAL}, tabela 5-40 (NFC-e não tem CC-e)`,
    conferir: ({ evento: e }: ContextoEvento): RejeicaoSim | undefined =>
      e.tpEvento === '110110' && e.chNFe.slice(20, 22) === '65' ? reject('784') : undefined,
  },
  {
    id: 'H01',
    fonte: `${VISAO_GERAL}, tabela 5-42 (justificativa da operação não realizada)`,
    conferir: ({ evento: e }: ContextoEvento): RejeicaoSim | undefined =>
      e.tpEvento === '210240' && (e.det.xJust ?? '') === '' ? reject('595') : undefined,
  },
  {
    // As regras da tabela cCredPres (P25a-10, P26-10, P26-20, P30-10 e P30-20) ficam de fora: o simulador não a tem.
    id: 'P12-RTC',
    fonte: `${NT_EVENTOS_RTC}, 2.10.3 (P12-10, P29-10 e P32-10), 2.16.3 (P12-10) e 2.18.3 (P25-10)`,
    conferir({ evento: e }: ContextoEvento): RejeicaoSim | undefined {
      if (!EVENTOS_RTC.has(e.tpEvento)) return undefined;
      // O 211150 vale também para a NFC-e.
      if (e.tpEvento !== CREDITO_ATIVIDADE && e.chNFe.slice(20, 22) !== '55') return reject('491');
      if (Number(e.dhEvento.slice(0, 4)) < 2029) {
        const comIbs = e.consumo?.find((i) => Number(i.vIBS) > 0);
        if (comIbs !== undefined) return reject('1357', { nItem: comIbs.nItem });
      }
      for (const c of e.creditos ?? []) {
        for (const [t, cStat] of [
          [c.ibs, '1358'],
          [c.cbs, '1359'],
        ] as const) {
          if (t === undefined) continue;
          const calculado = (Number(c.vBCCredPres) * Number(t.pCredPres)) / 100;
          // Tolerância de 0,01, com folga para o ponto flutuante.
          if (Math.abs(Number(t.vCredPres) - calculado) > 0.01 + 1e-6) return reject(cStat, { nItem: c.nItem });
        }
      }
      return undefined;
    },
  },
  {
    // 2P12-10 no UF (cancelamento, CC-e) e H14 no AN: a chave precisa existir.
    id: '2P12-10',
    fonte: `${VISAO_GERAL}, tabela 5-38`,
    conferir: (ctx: ContextoEvento): RejeicaoSim | undefined =>
      ctx.evento.tpEvento !== EPEC && nfeDo(ctx) === undefined ? reject('494', { chNFe: ctx.evento.chNFe }) : undefined,
  },
  {
    id: 'P21',
    fonte: `${ANEXO_I}, tabela 4.4.2 (575); ${VISAO_GERAL}, 5.11 (autor da manifestação é o destinatário)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      if (!MANIFESTACOES.has(ctx.evento.tpEvento)) return undefined;
      const nfe = nfeDo(ctx);
      return docBase(nfe?.destinatario) === docBase(ctx.evento.autor) ? undefined : reject('575');
    },
  },
  {
    id: '2P21-211110',
    fonte: `${NT_EVENTOS_RTC}, 2.10.3 (2P21-05, 2P21-10, 2P21-30 e 2P21-40)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const { evento: e } = ctx;
      const nfe = nfeDo(ctx);
      if (e.tpEvento !== CREDITO_PRESUMIDO || nfe === undefined) return undefined;
      const mesmo = (d: Documento | undefined): boolean => d?.CNPJ === e.autor.CNPJ && d?.CPF === e.autor.CPF;
      if (e.det.tpAutor === '1' && !mesmo(nfe.emitente)) return reject('574');
      if (e.det.tpAutor === '2' && !mesmo(nfe.destinatario)) return reject('575');
      return e.det.tpAutor === (nfe.tpNF === '1' ? '2' : '1') ? undefined : reject('1347');
    },
  },
  {
    id: '2P21-RTC',
    fonte: `${NT_EVENTOS_RTC}, 2.8.3 (2P21-05, 2P23-10 e 2P23-20), 2.15.3 (2P12-10 e 2P21-10) e, por item, 2.4.3, 2.6.3, 2.7.3, 2.14.3, 2.16.3, 2.18.3 e 2.20.3`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const { evento: e } = ctx;
      const nfe = nfeDo(ctx);
      if (nfe === undefined) return undefined;
      const mesmo = (d: Documento | undefined): boolean => d?.CNPJ === e.autor.CNPJ && d?.CPF === e.autor.CPF;
      if (e.tpEvento === PREVISAO_ENTREGA) {
        if (!mesmo(nfe.emitente)) return reject('574');
        const previsao = e.det.dPrevEntrega ?? '';
        const emissao = nfe.dhEmi.slice(0, 10);
        if (previsao > tresMesesDepois(emissao)) return reject('1154');
        return previsao < emissao ? reject('1155') : undefined;
      }
      if (e.tpEvento === ACEITE_NOTA_CREDITO && !/<tpNFCredito>0[14]<\/tpNFCredito>/.test(nfe.xml))
        return reject('1353');
      if (DO_EMITENTE.has(e.tpEvento)) return mesmo(nfe.emitente) ? undefined : reject('574');
      if (!DO_DESTINATARIO.has(e.tpEvento)) return undefined;
      return mesmo(nfe.destinatario) ? undefined : reject('575');
    },
  },
  {
    // A 2P06-10 (evento já cancelado) é a 3P15-10 deste simulador.
    id: '1P06-110001',
    fonte: `${NT_EVENTOS_RTC}, 2.32.3 (1P06-10, 1P10-10, 1P20-10 e 1P24-10)`,
    conferir({ evento: e, visao: view }: ContextoEvento): RejeicaoSim | undefined {
      if (e.tpEvento !== CANCELAMENTO_DE_EVENTO) return undefined;
      const alvo = view
        .eventos(e.chNFe)
        .find((x) => x.tpEvento === e.det.tpEventoAut && x.nSeqEvento === Number(e.nSeqEvento));
      if (alvo === undefined) return reject('459');
      if (alvo.autor.CNPJ !== e.autor.CNPJ || alvo.autor.CPF !== e.autor.CPF) return reject('1113');
      if (alvo.det !== undefined && alvo.det.cOrgaoAutor !== e.det.cOrgaoAutor) return reject('1178');
      return alvo.nProt === e.det.nProtEvento ? undefined : reject('460');
    },
  },
  {
    id: '2P12-14',
    fonte: `${VISAO_GERAL}, tabela 5-38 (2P12-14: 24 horas; 2P12-18: 168 horas no cancelamento por substituição)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const e = ctx.evento;
      const nfe = nfeDo(ctx);
      if (!CANCELAMENTOS.has(e.tpEvento) || nfe === undefined || nfe.situacao !== 'autorizada') return undefined;
      const prazo =
        e.tpEvento === '110111'
          ? ctx.visao.configuracao.prazoCancelamentoMs
          : ctx.visao.configuracao.prazoCancelamentoSubstituicaoMs;
      return ctx.agora - nfe.dhRecbtoMs > prazo ? reject('501') : undefined;
    },
  },
  {
    id: '2P12-22',
    fonte: `${VISAO_GERAL}, tabelas 5-38 (2P12-22) e 5-40 (GA01)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      if (!EMITENTE_EVENTOS.has(ctx.evento.tpEvento)) return undefined;
      return nfeDo(ctx)?.situacao === 'autorizada' ? undefined : reject('580');
    },
  },
  {
    id: 'H04',
    fonte: `${VISAO_GERAL}, tabela 5-42 (H04 e H05: ciência e desconhecimento de NF-e cancelada ou denegada)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const tp = ctx.evento.tpEvento;
      if (nfeDo(ctx)?.situacao === 'autorizada') return undefined;
      if (tp === '210210') return reject('650');
      return tp === '210220' ? reject('651') : undefined;
    },
  },
  {
    id: 'H06',
    fonte: `${VISAO_GERAL}, tabela 5-42`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      if (ctx.evento.tpEvento !== '210210') return undefined;
      return ctx.visao.eventos(ctx.evento.chNFe).some((x) => CONCLUSIVAS.has(x.tpEvento)) ? reject('655') : undefined;
    },
  },
  {
    id: '2P13-10',
    fonte: `${VISAO_GERAL}, tabela 5-38 (2P13-10 e 2P13-14, tolerância de 5 minutos)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const nfe = nfeDo(ctx);
      const t = parseDateTime(ctx.evento.dhEvento);
      if (nfe === undefined || t === undefined || !EMITENTE_EVENTOS.has(ctx.evento.tpEvento)) return undefined;
      if (t < nfe.dhEmiMs) return reject('577');
      return nfe.tpEmis === '1' && t < nfe.dhRecbtoMs - TOLERANCIA_MS ? reject('579') : undefined;
    },
  },
  {
    id: '2P23-10',
    fonte: `${VISAO_GERAL}, tabela 5-38`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      if (!CANCELAMENTOS.has(ctx.evento.tpEvento)) return undefined;
      return nfeDo(ctx)?.nProt === ctx.evento.det.nProt ? undefined : reject('222');
    },
  },
  {
    // Vale a última manifestação: desconhecimento ou operação não realizada depois da confirmação liberam o cancelamento.
    id: '4P15-14',
    fonte: `${VISAO_GERAL}, tabela 5-38`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      if (!CANCELAMENTOS.has(ctx.evento.tpEvento) || ctx.evento.chNFe.slice(20, 22) !== '55') return undefined;
      const ultima = ctx.visao
        .eventos(ctx.evento.chNFe)
        .filter((x) => CONCLUSIVAS.has(x.tpEvento))
        .at(-1);
      return ultima?.tpEvento === '210200' ? reject('221') : undefined;
    },
  },
  {
    id: '5P31',
    fonte: `${VISAO_GERAL}, tabela 5-38 (P31-10 a P31-52 e 5P31-10 a 5P31-14: NF-e substituta)`,
    conferir(ctx: ContextoEvento): RejeicaoSim | undefined {
      const e = ctx.evento;
      if (e.tpEvento !== '110112') return undefined;
      const ref = e.det.chNFeRef ?? '';
      if (!lerChaveAcesso(ref).ok) return reject('910', { campo: 'Dígito' });
      if (ref === e.chNFe) return reject('911', { campo: 'mesma Chave de Acesso' });
      if (ref.slice(6, 20) !== e.chNFe.slice(6, 20)) return reject('911', { campo: 'CNPJ/CPF' });
      const sub = ctx.visao.nfe(ref);
      if (sub === undefined) return reject('912');
      return sub.situacao === 'autorizada' ? undefined : reject('913');
    },
  },
];

// ---------- inutilização (MOC 7.0 Visão Geral, item 5.3.4, tabela 5-12) ----------

const inutilizacao: RegraSim<ContextoInutilizacao>[] = [
  {
    id: 'I01',
    fonte: `${VISAO_GERAL}, tabela 5-12`,
    conferir: ({ inut, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined =>
      inut.tpAmb === view.configuracao.tpAmb ? undefined : reject('252'),
  },
  {
    id: 'I02',
    fonte: `${VISAO_GERAL}, tabela 5-12`,
    conferir: ({ inut, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined =>
      view.configuracao.cUFsAtendidas.includes(inut.cUF) ? undefined : reject('250'),
  },
  {
    id: 'I02a',
    fonte:
      'NT 2018.001 v1.10 (emitente CPF), item 6.2: série 910 a 969 identifica emitente pessoa física, e o controle de inutilização não se aplica a ele (item 6.1)',
    conferir({ inut }: ContextoInutilizacao): RejeicaoSim | undefined {
      const serie = Number(inut.serie);
      return serie >= 910 && serie <= 969 ? reject('266') : undefined;
    },
  },
  {
    id: 'I02b',
    fonte: `${VISAO_GERAL}, tabela 5-12 (I02b e I02c)`,
    conferir({ inut, agora: now, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined {
      const ano = 2000 + Number(inut.ano);
      if (ano > yearOf(now, view.configuracao.deslocamentoMin)) return reject('453');
      return ano < 2006 ? reject('454') : undefined;
    },
  },
  {
    id: 'I03',
    fonte: `${VISAO_GERAL}, tabela 5-12 (I03 e I04: até 10.000 números)`,
    conferir({ inut }: ContextoInutilizacao): RejeicaoSim | undefined {
      const ini = Number(inut.nNFIni);
      const fin = Number(inut.nNFFin);
      if (ini > fin) return reject('224');
      return fin - ini + 1 > 10_000 ? reject('201') : undefined;
    },
  },
  {
    id: 'I04.a',
    fonte: `${VISAO_GERAL}, tabela 5-12`,
    conferir({ inut }: ContextoInutilizacao): RejeicaoSim | undefined {
      const esperado =
        `ID${inut.cUF}${inut.ano}${inut.CNPJ}${inut.mod}${inut.serie.padStart(3, '0')}` +
        `${inut.nNFIni.padStart(9, '0')}${inut.nNFFin.padStart(9, '0')}`;
      return inut.id === esperado ? undefined : reject('502');
    },
  },
  {
    id: 'I05',
    fonte: `${VISAO_GERAL}, tabela 5-12 (I05 e I06, pelo cadastro simulado)`,
    conferir({ inut, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined {
      // Cadastro da UF do pedido (cUF), que pode ser qualquer uma das atendidas pelo autorizador.
      const uf = ufPorCUf(inut.cUF)?.sigla;
      const c = view.configuracao.cadastro.find((x) => x.CNPJ === inut.CNPJ && x.UF === uf);
      if (c?.situacao === 'nao-habilitado') return reject('203');
      return c?.situacao === 'irregular' ? reject('240') : undefined;
    },
  },
  {
    id: 'I07',
    fonte: `${VISAO_GERAL}, tabela 5-12 (I07: mesma faixa do mesmo ano, com o nProt anterior; I07a: número já inutilizado)`,
    conferir({ inut, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined {
      const ini = Number(inut.nNFIni);
      const fin = Number(inut.nNFFin);
      const serie = Number(inut.serie);
      const mesmas = view
        .inutilizacoes()
        .filter((i) => i.CNPJ === inut.CNPJ && i.ano === inut.ano && i.mod === inut.mod && i.serie === serie);
      const igual = mesmas.find((i) => i.nNFIni === ini && i.nNFFin === fin);
      if (igual !== undefined) return reject('563', { nProt: igual.nProt });
      return mesmas.some((i) => i.nNFIni <= fin && i.nNFFin >= ini) ? reject('256') : undefined;
    },
  },
  {
    id: 'I08',
    fonte: `${VISAO_GERAL}, tabela 5-12 (NF-e do mesmo ano, pelo AA da chave); ${NT_EPEC}, item 5.5 (EPEC registrado para o número)`,
    conferir({ inut, visao: view }: ContextoInutilizacao): RejeicaoSim | undefined {
      for (let n = Number(inut.nNFIni); n <= Number(inut.nNFFin); n++) {
        const usada = view.nfePorNumero(inut.CNPJ, inut.mod, inut.serie, String(n));
        if (usada !== undefined && usada.chave.slice(2, 4) === inut.ano) return reject('241');
      }
      const comEpec = view.epecs(inut.CNPJ).some(({ chave: c }) => {
        const n = Number(c.slice(25, 34));
        const mesmaSerie = c.slice(20, 22) === inut.mod && Number(c.slice(22, 25)) === Number(inut.serie);
        return mesmaSerie && c.slice(2, 4) === inut.ano && n >= Number(inut.nNFIni) && n <= Number(inut.nNFFin);
      });
      return comEpec ? reject('241') : undefined;
    },
  },
];

/** Regras padrão do simulador. */
export const REGRAS_PADRAO: RegrasSim = { autorizacao, evento, inutilizacao };

/** Aplica as regras na ordem e devolve a primeira rejeição. */
export function primeiraRejeicao<C>(regras: readonly RegraSim<C>[], contexto: C): RejeicaoSim | undefined {
  for (const r of regras) {
    const found = r.conferir(contexto);
    if (found !== undefined) return found;
  }
  return undefined;
}
