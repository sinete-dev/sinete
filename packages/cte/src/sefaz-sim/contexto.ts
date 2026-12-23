/** Estado, pedido e leitura de campos do simulador do CT-e. */

import { ufPorCUf } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { elementosFilhos, textoDe } from '@sinete/core/xml';
import type { Documento } from '@sinete/sefaz-sim';
import type { CteAutorizador, CteSvc } from '../endpoints.ts';
import { cteAutorizadorDaUf, cteContingenciaDaUf } from '../endpoints.ts';
import type { CteServicoCliente } from '../services/soap.ts';
import type { Instante } from '../time.ts';
import tabela from './motivos.json' with { type: 'json' };

/** Quem responde: cada autorizador e cada SVC tem base própria. */
export type AutorizadorCteSim = CteAutorizador | CteSvc;

export interface RegistroCte {
  readonly chave: string;
  readonly autorizador: AutorizadorCteSim;
  readonly emitente: Documento;
  readonly tomador: Documento;
  /** 0 normal; 1 complementar; 3 substituição; 5 Simplificado; 6 substituição do Simplificado. */
  readonly tpCTe: string;
  /** Chaves dos CT-e que este complementa ou substitui. */
  readonly relacionados: readonly string[];
  readonly tpServ: string;
  /** Emitido por transportador autônomo (NFF ou PAA) ou MEI: dá crédito presumido ao tomador. */
  readonly deAutonomoOuMei: boolean;
  readonly modal: string;
  /** O CT-e relaciona NF-e (`infNFe`). */
  readonly relacionaNfe: boolean;
  readonly serie: string;
  readonly nCT: string;
  readonly cCT: string;
  /** `CTe`, `CTeSimp` ou `CTeOS` como recebido. */
  readonly xml: string;
  readonly digVal: string;
  readonly nProt: string;
  readonly dhEmiMs: number;
  readonly dhRecbto: string;
  readonly dhRecbtoMs: number;
  /** `protCTe` devolvido na autorização, com o `xmlns`. */
  readonly protCTe: string;
  situacao: 'autorizado' | 'cancelado';
}

export interface RegistroEventoCte {
  readonly chave: string;
  readonly tpEvento: string;
  readonly nSeqEvento: number;
  readonly nProt: string;
  readonly dhRegEvento: string;
  /** Quem registrou. */
  readonly autorizador: AutorizadorCteSim;
  /** Protocolo do evento que este cancela. */
  readonly cancela?: string;
  /** `procEventoCTe` como a consulta devolve. */
  readonly procEventoCTe: string;
}

export interface EstadoCteSim {
  readonly tpAmb: '1' | '2';
  readonly ctes: Map<string, RegistroCte>;
  readonly eventos: RegistroEventoCte[];
  /** cUF com a SVC ligada; com `ate`, o status responde 113 com a hora prevista. */
  readonly svcAtiva: Map<string, { readonly ate?: string }>;
  readonly paralisacao: Map<AutorizadorCteSim, '108' | '109'>;
  readonly proximoProtocolo: (inicio: string) => string;
}

export interface PedidoCteSim {
  readonly estado: EstadoCteSim;
  readonly servico: CteServicoCliente;
  readonly autorizador: AutorizadorCteSim;
  /** Área de dados: o XML como fatia do corpo recebido, ou o texto compactado da recepção. */
  readonly dados: string;
  readonly agora: Instante;
  readonly transmissorRecusado?: string;
}

export interface StatusSim {
  readonly cStat: string;
  readonly xMotivo: string;
}

const MOTIVOS: Readonly<Record<string, string>> = tabela.motivos;

/** Mensagem oficial do código, com os marcadores trocados pelos valores. */
export function statusSim(cStat: string, valores: Readonly<Record<string, string>> = {}): StatusSim {
  let xMotivo = MOTIVOS[cStat];
  if (xMotivo === undefined) throw new RangeError(`cStat ${cStat} sem mensagem no simulador do CT-e`);
  for (const [nome, valor] of Object.entries(valores)) xMotivo = xMotivo.replace(`[${nome}]`, () => valor);
  return { cStat, xMotivo };
}

/** Primeira posição do protocolo: o tipo de autorizador (NT 2022.001 v1.02, item 3). */
const TIPO_DE_AUTORIZADOR: Readonly<Record<string, string>> = {
  SVRS: '3',
  SVSP: '5',
  'SVC-RS': '7',
  'SVC-SP': '8',
};

/** Protocolo novo: tipo de autorizador, cUF, ano e sequencial. */
export function novoProtocolo(p: PedidoCteSim, cUF: string, dhRecbto: string): string {
  return p.estado.proximoProtocolo(`${TIPO_DE_AUTORIZADOR[p.autorizador] ?? '1'}${cUF}${dhRecbto.slice(2, 4)}`);
}

export function ehSvc(a: AutorizadorCteSim): a is CteSvc {
  return a === 'SVC-RS' || a === 'SVC-SP';
}

/** C07 e C08: o autorizador atende a UF. A SVC desligada para ela é outra regra (C09), que só vale na recepção. */
export function naoAtende(p: PedidoCteSim, cUF: string): StatusSim | undefined {
  const uf = ufPorCUf(cUF)?.sigla;
  if (ehSvc(p.autorizador)) {
    if (uf !== undefined && cteContingenciaDaUf(uf) === p.autorizador) return undefined;
    return statusSim('513', { SVC: p.autorizador });
  }
  return uf !== undefined && cteAutorizadorDaUf(uf) === p.autorizador ? undefined : statusSim('410');
}

/** Eventos do tipo registrados para o CT-e e ainda não cancelados. */
export function eventosEmVigor(estado: EstadoCteSim, chave: string, tpEvento: string): readonly RegistroEventoCte[] {
  const daChave = estado.eventos.filter((e) => e.chave === chave);
  const cancelados = new Set(daChave.map((e) => e.cancela));
  return daChave.filter((e) => e.tpEvento === tpEvento && !cancelados.has(e.nProt));
}

/** CT-e autorizados e não cancelados que complementam (`1`) ou substituem (`3`, e `6` no Simplificado) o da chave. */
export function associados(estado: EstadoCteSim, chave: string, tpCTe: '1' | '3'): readonly RegistroCte[] {
  const tipos = tpCTe === '3' ? ['3', '6'] : [tpCTe];
  return [...estado.ctes.values()].filter(
    (c) => tipos.includes(c.tpCTe) && c.situacao === 'autorizado' && c.relacionados.includes(chave),
  );
}

/** CNPJ ou CPF do grupo. */
export function documento(el: ElementoXml | undefined): Documento {
  const cnpj = texto(el, 'CNPJ');
  return cnpj === '' ? { CPF: texto(el, 'CPF') } : { CNPJ: cnpj };
}

/** Primeiro elemento no caminho de nomes locais (`ide/cUF`). */
export function em(el: ElementoXml | undefined, caminho: string): ElementoXml | undefined {
  let atual = el;
  for (const nome of caminho.split('/')) {
    if (atual === undefined) return undefined;
    atual = elementosFilhos(atual).find((c) => c.local === nome);
  }
  return atual;
}

/** Texto no caminho; vazio se o elemento faltar (o schema já garantiu os obrigatórios). */
export function texto(el: ElementoXml | undefined, caminho: string): string {
  const achado = em(el, caminho);
  return achado === undefined ? '' : textoDe(achado);
}
