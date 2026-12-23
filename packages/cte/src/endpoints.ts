/**
 * Endpoints do CT-e 4.00 como dados (`data/endpoints.json`, das páginas oficiais). Ficam neste pacote até a publicação
 * do CT-e, quando passam para o `@sinete/transport` (ADR 0017, decisão 2).
 */

import type { Ambiente, Uf } from '@sinete/core';
import { ErroDeConfiguracao, ErroServicoNaoOferecido, ehUf } from '@sinete/core';
import type { EndpointResolvido } from '@sinete/transport';
import { perfilTlsDoHost } from '@sinete/transport';
import dados from './data/endpoints.json' with { type: 'json' };
import { DOCUMENTO_CTE } from './documento.ts';

/** Autorizador do CT-e: UF com ambiente próprio ou virtual. RS autoriza na SVRS e SP na SVSP. */
export type CteAutorizador = 'MG' | 'MS' | 'MT' | 'PR' | 'SVRS' | 'SVSP';

/** SEFAZ virtual de contingência do CT-e. */
export type CteSvc = 'SVC-RS' | 'SVC-SP';

/** Serviços do CT-e 4.00 como o portal os nomeia. */
export type CteServico =
  | 'CTeRecepcaoSincV4'
  | 'CTeConsultaV4'
  | 'CTeStatusServicoV4'
  | 'CTeRecepcaoEventoV4'
  | 'CTeRecepcaoOSV4'
  | 'CTeRecepcaoGTVeV4'
  | 'CTeRecepcaoSimpV4';

export interface BuscaEndpointCte {
  readonly ambiente: Ambiente;
  readonly servico: CteServico;
  /** UF do emitente. */
  readonly uf: Uf;
  /** `svc`: a contingência da UF (SVC-RS ou SVC-SP). */
  readonly contingencia?: 'svc';
  /** Autorizador que atende qualquer UF no serviço, em vez do dela (os eventos de crédito presumido, na SVRS). */
  readonly autorizador?: CteAutorizador;
}

interface DadosDaSvc {
  readonly tpEmis: string;
  readonly ambienteDe: string;
  readonly atende: readonly string[];
}

const SERVICOS: Readonly<Record<Ambiente, Readonly<Record<string, Readonly<Record<string, string>>>>>> = dados.servicos;
const QR_CODE: Readonly<Record<Ambiente, Readonly<Record<string, string>>>> = dados.qrCode;
const SVC: readonly (readonly [string, DadosDaSvc])[] = Object.entries(dados.contingencia);

/** Autorizador normal do CT-e da UF. O mapa é o mesmo nos dois ambientes. */
export function cteAutorizadorDaUf(uf: Uf): CteAutorizador {
  if (!ehUf(uf)) throw new ErroDeConfiguracao(`UF inválida: ${String(uf)}`);
  const achado = Object.entries(dados.mapaDeUfs).find(([, ufs]) => (ufs as readonly string[]).includes(uf));
  if (achado === undefined) throw new ErroDeConfiguracao(`UF ${uf} sem autorizador de CT-e nos dados`);
  return achado[0] as CteAutorizador;
}

/** SVC que atende a UF quando a SEFAZ dela ativa a contingência. */
export function cteContingenciaDaUf(uf: Uf): CteSvc {
  const autorizador = cteAutorizadorDaUf(uf);
  const achado = SVC.find(([, s]) => s.atende.includes(autorizador));
  if (achado === undefined) throw new ErroDeConfiguracao(`UF ${uf} sem SVC de CT-e nos dados`);
  return achado[0] as CteSvc;
}

/** `tpEmis` do CT-e emitido para a SVC da UF: 7 na SVC-RS, 8 na SVC-SP. */
export function cteTpEmisDaSvc(uf: Uf): '7' | '8' {
  return dados.contingencia[cteContingenciaDaUf(uf)].tpEmis as '7' | '8';
}

/** O `tpEmis` é o de uma SVC (7 na SVC-RS, 8 na SVC-SP): o CT-e foi autorizado nela. */
export function emitidoNaSvc(tpEmis: string): boolean {
  return SVC.some(([, s]) => s.tpEmis === tpEmis);
}

function resolver(ambiente: Ambiente, autorizador: string, de: string, servico: string): EndpointResolvido {
  const url = SERVICOS[ambiente][de]?.[servico];
  if (url === undefined) {
    throw new ErroServicoNaoOferecido(`${autorizador} não oferece ${servico} em ${ambiente}`, {
      detalhes: { autorizador, servico, ambiente, fonte: dados.fonte },
    });
  }
  const host = new URL(url).hostname;
  const tls = perfilTlsDoHost(host);
  return {
    documento: DOCUMENTO_CTE,
    ambiente,
    autorizador,
    servico,
    versao: '4.00',
    url,
    host,
    fonte: dados.fonte,
    tls,
  };
}

/** Resolve o endpoint de um serviço do CT-e 4.00. */
export function cteEndpoint(busca: BuscaEndpointCte): EndpointResolvido {
  if (busca.autorizador !== undefined || busca.contingencia !== 'svc') {
    const autorizador = busca.autorizador ?? cteAutorizadorDaUf(busca.uf);
    return resolver(busca.ambiente, autorizador, autorizador, busca.servico);
  }
  const svc = cteContingenciaDaUf(busca.uf);
  return resolver(busca.ambiente, svc, dados.contingencia[svc].ambienteDe, busca.servico);
}

/**
 * Hosts dos web services do CT-e no ambiente. Some-os aos do `hostsDoAmbiente` na `politicaDeHostsPermitidos` do
 * transporte, que ainda não os conhece.
 */
export function cteHostsDoAmbiente(ambiente: Ambiente): string[] {
  const urls = Object.values(SERVICOS[ambiente]).flatMap((s) => Object.values(s));
  return [...new Set(urls.map((u) => new URL(u).hostname))].sort();
}

/** Endereço do QR Code do CT-e: o da UF do emitente, inclusive quando a SVC autoriza. */
export function cteUrlQrCode(uf: Uf, ambiente: Ambiente): string {
  return QR_CODE[ambiente][cteAutorizadorDaUf(uf)] as string;
}
