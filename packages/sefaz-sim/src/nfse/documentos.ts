/**
 * Documentos que a Sefin simulada gera: a chave de acesso, a NFS-e (com a DPS recebida embutida byte a byte e a
 * assinatura da Sefin) e o evento (com o pedido recebido embutido). Os valores do ISSQN e do IBS/CBS são contas
 * simples do simulador, em centavos inteiros e arredondamento meio para cima, e não pretendem reproduzir o cálculo
 * da Sefin; o que se testa com eles é o caminho do documento, não a apuração.
 */

import type { Assinador } from '@sinete/core';
import { assinarXml, codificarBase64, decodificarBase64 } from '@sinete/core/xml';
import type { ComplexType } from '@sinete/schemas';
import { serializar } from '@sinete/schemas';
import type {
  TCDPS,
  TCEmitente,
  TCInfDPS,
  TCInfNFSe,
  TCPedRegEvt,
  TCRTCIBSCBS,
  TCValoresNFSe,
} from '@sinete/schemas/nfse/1.01-20260727';
import {
  TCDPS as TCDPSDesc,
  TCInfEvento,
  TCInfNFSe as TCInfNFSeDesc,
  TCPedRegEvt as TCPedRegEvtDesc,
} from '@sinete/schemas/nfse/1.01-20260727';
import * as v102 from '@sinete/schemas/nfse/1.02-20261208';
import type { AliquotasIbsCbsSim, ContribuinteNfseSim } from './dados.ts';
import { ufDoMunicipio } from './dados.ts';

interface Descricoes {
  readonly dps: ComplexType<TCDPS>;
  readonly infNfse: ComplexType<TCInfNFSe>;
  readonly infEvento: typeof TCInfEvento;
  readonly pedido: ComplexType<TCPedRegEvt>;
}

const V101: Descricoes = { dps: TCDPSDesc, infNfse: TCInfNFSeDesc, infEvento: TCInfEvento, pedido: TCPedRegEvtDesc };

/** Descrições do 1.02. O simulador só preenche campos comuns às duas versões, então os tipos do 1.01 servem. */
const V102: Descricoes = {
  dps: v102.TCDPS,
  infNfse: v102.TCInfNFSe,
  infEvento: v102.TCInfEvento,
  pedido: v102.TCPedRegEvt,
} as unknown as Descricoes;

/** Tributação municipal da DPS. No 1.02 o grupo `trib` é opcional, embora o tipo usado aqui seja o do 1.01. */
export function tribMunDe(inf: TCInfDPS): TCInfDPS['valores']['trib']['tribMun'] | undefined {
  return (inf.valores.trib as TCInfDPS['valores']['trib'] | undefined)?.tribMun;
}

const descricoes = (versao: string): Descricoes => (versao === '1.02' ? V102 : V101);

export const NFSE_NS = 'http://www.sped.fazenda.gov.br/nfse';

/**
 * DV da chave: módulo 11 com pesos de 2 a 9 da direita para a esquerda, como na chave da NF-e. O Anexo I não publica
 * o algoritmo; o simulador usa este e o `@sinete/nfse` não confere o DV.
 */
export function dvChave(base49: string): string {
  let soma = 0;
  let peso = 2;
  for (let i = base49.length - 1; i >= 0; i--) {
    const c = base49.charCodeAt(i) - 48;
    soma += c * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const r = soma % 11;
  return String(r < 2 ? 0 : 11 - r);
}

export interface PartesChave {
  readonly cMun: string;
  readonly tpInsc: '1' | '2';
  /** 14 posições (CPF com `000` à esquerda). */
  readonly inscricao: string;
  readonly nNFSe: number;
  readonly anoMes: string;
  readonly cNum: number;
}

/** Chave de 50 posições com o ambiente gerador 2 (Sefin Nacional). */
export function montarChave(p: PartesChave): string {
  const base = `${p.cMun}2${p.tpInsc}${p.inscricao}${String(p.nNFSe).padStart(13, '0')}${p.anoMes}${String(p.cNum).padStart(9, '0')}`;
  return base + dvChave(base);
}

/** Centavos de um decimal lexical com até 2 casas. */
export function centavos(v: string | undefined): bigint {
  if (v === undefined) return 0n;
  const [i = '0', f = ''] = v.split('.');
  return BigInt(i) * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
}

export function reais(c: bigint): string {
  const s = c.toString().padStart(3, '0');
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
}

/** `base * pct / 100`, com `pct` em % de 2 casas, arredondado meio para cima. */
export function porcentagem(base: bigint, pct: string): bigint {
  return (base * centavos(pct) + 5000n) / 10000n;
}

export interface GeracaoNfse {
  readonly chave: string;
  readonly nNFSe: number;
  readonly nDFSe: number;
  readonly dhProc: string;
  readonly dps: TCDPS;
  /** DPS recebida, sem a declaração XML, que entra na NFS-e sem reserialização. */
  readonly dpsXml: string;
  readonly xLocEmi: string;
  readonly xLocPrestacao: string;
  readonly cLocIncid: string | undefined;
  readonly xLocIncid: string | undefined;
  readonly xTribNac: string;
  readonly aliquota: string | undefined;
  /** Documento do emitente da DPS (prestador, tomador ou intermediário, pelo `tpEmit`), o mesmo da chave. */
  readonly documento: { readonly CNPJ?: string; readonly CPF?: string };
  readonly emitente: ContribuinteNfseSim | undefined;
  readonly aliquotasIbsCbs: AliquotasIbsCbsSim;
  readonly signer: Assinador;
}

function emitenteDe(g: GeracaoNfse): TCEmitente {
  const inf = g.dps.infDPS;
  const doc = g.documento;
  const cadastro = g.emitente;
  const endereco = cadastro?.endereco ?? {
    xLgr: 'LOGRADOURO DO CADASTRO SIMULADO',
    nro: '1',
    xBairro: 'CENTRO',
    cMun: inf.cLocEmi,
    UF: ufDoMunicipio(inf.cLocEmi) as TCEmitente['enderNac']['UF'],
    CEP: '01001000',
  };
  const base = {
    xNome: cadastro?.xNome ?? `CONTRIBUINTE SIMULADO ${doc.CNPJ ?? doc.CPF ?? ''}`,
    enderNac: endereco,
  };
  return doc.CPF !== undefined ? { CPF: doc.CPF, ...base } : { CNPJ: doc.CNPJ ?? '', ...base };
}

/**
 * O grupo `valores` da NFS-e só leva o `vLiq`: MEI (E1302), imunidade, exportação e não incidência (E1303), regime
 * especial (E1307) e exigibilidade suspensa (E1311), nas linhas 48 a 54 da aba RN DPS_NFS-e do Anexo I v1.02.
 */
function soLiquido(inf: TCInfDPS): boolean {
  const trib = tribMunDe(inf);
  return (
    inf.prest.regTrib.opSimpNac === '2' ||
    inf.prest.regTrib.regEspTrib !== '0' ||
    (trib !== undefined && (trib.tribISSQN !== '1' || trib.exigSusp !== undefined))
  );
}

/** ISSQN calculado, quando o serviço é tributado e o município tem alíquota. */
function issqnDe(
  inf: TCInfDPS,
  aliquota: string | undefined,
): { readonly vBC: bigint; readonly pAliq: string; readonly vISSQN: bigint; readonly retido: boolean } | undefined {
  const trib = tribMunDe(inf);
  if (aliquota === undefined || trib?.tribISSQN !== '1' || soLiquido(inf)) return undefined;
  const vBC = centavos(inf.valores.vServPrest.vServ) - centavos(inf.valores.vDescCondIncond?.vDescIncond);
  return { vBC, pAliq: aliquota, vISSQN: porcentagem(vBC, aliquota), retido: trib.tpRetISSQN !== '1' };
}

/** `vRetCP` + `vRetIRRF` + `vRetCSLL` + o ISSQN retido, em centavos (E1506, linha 62). */
function retidoDe(inf: TCInfDPS, aliquota: string | undefined): bigint {
  const fed = (inf.valores.trib as TCInfDPS['valores']['trib'] | undefined)?.tribFed;
  const iss = issqnDe(inf, aliquota);
  return (
    centavos(fed?.vRetCP) + centavos(fed?.vRetIRRF) + centavos(fed?.vRetCSLL) + (iss?.retido === true ? iss.vISSQN : 0n)
  );
}

/** O serviço menos os dois descontos e o total retido, em centavos (E1508, linha 63). Negativo: a DPS é E0428. */
export function liquidoDe(inf: TCInfDPS, aliquota: string | undefined): bigint {
  const v = inf.valores;
  return (
    centavos(v.vServPrest.vServ) -
    centavos(v.vDescCondIncond?.vDescIncond) -
    centavos(v.vDescCondIncond?.vDescCond) -
    retidoDe(inf, aliquota)
  );
}

function valoresDe(g: GeracaoNfse): TCValoresNFSe {
  const inf = g.dps.infDPS;
  const vLiq = reais(liquidoDe(inf, g.aliquota));
  if (soLiquido(inf)) return { vLiq };
  const iss = issqnDe(inf, g.aliquota);
  const retido = retidoDe(inf, g.aliquota);
  return {
    ...(iss === undefined ? {} : { vBC: reais(iss.vBC), pAliqAplic: iss.pAliq, vISSQN: reais(iss.vISSQN) }),
    ...(retido > 0n || iss?.retido === true ? { vTotalRet: reais(retido) } : {}),
    vLiq,
  };
}

function ibsCbsDe(g: GeracaoNfse, cLoc: string, xLoc: string): TCRTCIBSCBS {
  const a = g.aliquotasIbsCbs;
  const v = g.dps.infDPS.valores;
  const vBC = centavos(v.vServPrest.vServ) - centavos(v.vDescCondIncond?.vDescIncond);
  const vIBSUF = porcentagem(vBC, a.pIBSUF);
  const vIBSMun = porcentagem(vBC, a.pIBSMun);
  const vCBS = porcentagem(vBC, a.pCBS);
  return {
    cLocalidadeIncid: cLoc,
    xLocalidadeIncid: xLoc,
    valores: {
      vBC: reais(vBC),
      uf: { pIBSUF: a.pIBSUF, pAliqEfetUF: a.pIBSUF },
      mun: { pIBSMun: a.pIBSMun, pAliqEfetMun: a.pIBSMun },
      fed: { pCBS: a.pCBS, pAliqEfetCBS: a.pCBS },
    },
    totCIBS: {
      vTotNF: reais(centavos(v.vServPrest.vServ)),
      gIBS: {
        vIBSTot: reais(vIBSUF + vIBSMun),
        gIBSUFTot: { vIBSUF: reais(vIBSUF) },
        gIBSMunTot: { vIBSMun: reais(vIBSMun) },
      },
      gCBS: { vCBS: reais(vCBS) },
    },
  };
}

/** NFS-e assinada pela Sefin simulada. */
export async function gerarNfse(g: GeracaoNfse): Promise<string> {
  // Marcador: o serializer grava uma DPS mínima no lugar e a DPS recebida entra por splice, sem reserializar.
  const versao = g.dps.versao;
  const d = descricoes(versao);
  const marcador: TCDPS = { versao, infDPS: g.dps.infDPS };
  const inf: TCInfNFSe = {
    Id: `NFS${g.chave}`,
    xLocEmi: g.xLocEmi,
    xLocPrestacao: g.xLocPrestacao,
    nNFSe: String(g.nNFSe),
    ...(g.cLocIncid === undefined ? {} : { cLocIncid: g.cLocIncid, xLocIncid: g.xLocIncid ?? g.cLocIncid }),
    xTribNac: g.xTribNac,
    verAplic: 'sefaz-sim',
    ambGer: '2',
    tpEmis: '1',
    procEmi: '1',
    cStat: '100',
    dhProc: g.dhProc,
    nDFSe: String(g.nDFSe),
    emit: emitenteDe(g),
    valores: valoresDe(g),
    ...(g.dps.infDPS.IBSCBS === undefined
      ? {}
      : { IBSCBS: ibsCbsDe(g, g.cLocIncid ?? g.dps.infDPS.cLocEmi, g.xLocIncid ?? g.xLocEmi) }),
    DPS: marcador,
  };
  const corpo = serializar(d.infNfse, 'infNFSe', inf, NFSE_NS);
  const dpsSerializada = serializar(d.dps, 'DPS', marcador, NFSE_NS);
  const i = corpo.lastIndexOf(dpsSerializada);
  const infXml = corpo.slice(0, i) + g.dpsXml + corpo.slice(i + dpsSerializada.length);
  const xml = `<NFSe xmlns="${NFSE_NS}" versao="${versao}">${infXml}</NFSe>`;
  return assinarXml(xml, { id: `NFS${g.chave}` }, g.signer);
}

export interface GeracaoEvento {
  readonly id: string;
  readonly nSeqEvento: number;
  readonly nDFSe: number;
  readonly dhProc: string;
  /** Pedido recebido, sem a declaração XML, e a leitura dele. */
  readonly pedidoXml: string;
  readonly pedido: TCPedRegEvt;
  readonly signer: Assinador;
}

/** Evento (Anexo II) com o pedido embutido e a assinatura da Sefin simulada. */
export async function gerarEvento(g: GeracaoEvento): Promise<string> {
  const versao = g.pedido.versao;
  const d = descricoes(versao);
  const marcador: TCPedRegEvt = { versao, infPedReg: g.pedido.infPedReg };
  const corpo = serializar(
    d.infEvento,
    'infEvento',
    {
      Id: g.id,
      verAplic: 'sefaz-sim',
      ambGer: '2',
      nSeqEvento: String(g.nSeqEvento),
      dhProc: g.dhProc,
      nDFSe: String(g.nDFSe),
      pedRegEvento: marcador,
    },
    NFSE_NS,
  );
  const pedidoSerializado = serializar(d.pedido, 'pedRegEvento', marcador, NFSE_NS);
  const i = corpo.lastIndexOf(pedidoSerializado);
  const inf = corpo.slice(0, i) + g.pedidoXml + corpo.slice(i + pedidoSerializado.length);
  return assinarXml(`<evento xmlns="${NFSE_NS}" versao="${versao}">${inf}</evento>`, { id: g.id }, g.signer);
}

/** Tira a declaração XML do começo do documento recebido. */
export function semDeclaracao(xml: string): string {
  return xml.replace(/^<\?xml[^?]*\?>/, '');
}

type StreamCtor = new (format: 'gzip') => TransformStream<Uint8Array, Uint8Array>;
const g = globalThis as unknown as Record<'CompressionStream' | 'DecompressionStream', StreamCtor>;

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  stream: TransformStream<Uint8Array, Uint8Array>,
): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

export async function gzipB64(texto: string): Promise<string> {
  return codificarBase64(await pipe(new TextEncoder().encode(texto), new g.CompressionStream('gzip')));
}

/** Bytes de dentro de um gzip em base64; `undefined` quando o base64 ou o gzip não valem (E1225, E1226). */
export async function gunzipB64(
  b64: string,
): Promise<
  { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly etapa: 'base64' | 'gzip' }
> {
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = decodificarBase64(b64);
  } catch {
    return { ok: false, etapa: 'base64' };
  }
  try {
    return { ok: true, bytes: await pipe(bytes, new g.DecompressionStream('gzip')) };
  } catch {
    return { ok: false, etapa: 'gzip' };
  }
}
