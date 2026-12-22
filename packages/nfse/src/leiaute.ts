/**
 * Módulos de schema da NFS-e Nacional escolhidos pela tabela de vigências do `@sinete/schemas`: o relógio de emissão e
 * o ambiente decidem o pacote de esquemas, nunca uma tentativa. Os dois módulos do 1.01 (20260209 e 20260727, com CNPJ
 * alfanumérico) têm a mesma forma de tipos; a diferença é de pattern (CNPJ, chave, série).
 *
 * O 1.02 (NT SE/CGNFS-e 009) convive com o 1.01 em produção, em endereços próprios, sem data para o 1.01 sair. Por isso
 * a versão é escolha de quem emite (`versaoLeiaute`), não da data.
 */

import type { Ambiente, Relogio } from '@sinete/core';
import { ErroDeConfiguracao } from '@sinete/core';
import type { DescricaoModuloSchema, ElementoRaiz, EntradaDeVigencia } from '@sinete/schemas';
import { selecionarPl } from '@sinete/schemas';
import * as v20260209 from '@sinete/schemas/nfse/1.01-20260209';
import type { TCDPS, TCEvento, TCNFSe, TCPedRegEvt } from '@sinete/schemas/nfse/1.01-20260727';
import * as v20260727 from '@sinete/schemas/nfse/1.01-20260727';
import type {
  TCDPS as TCDPS102,
  TCEvento as TCEvento102,
  TCNFSe as TCNFSe102,
  TCPedRegEvt as TCPedRegEvt102,
} from '@sinete/schemas/nfse/1.02-20261208';
import * as v20261208 from '@sinete/schemas/nfse/1.02-20261208';
import type { NfseVersaoLeiaute } from '@sinete/transport';

/** Versão padrão do leiaute (atributo `versao` da DPS, do pedido de evento e da NFS-e). */
export const VERSAO_LEIAUTE = '1.01';

/** Versão do leiaute: `1.01` (padrão) ou `1.02` (NT SE/CGNFS-e 009). */
export type VersaoLeiauteNfse = NfseVersaoLeiaute;

/** Confere a versão pedida; sem ela, a padrão. */
export function versaoLeiauteDe(versao: VersaoLeiauteNfse | undefined): VersaoLeiauteNfse {
  const v = versao ?? VERSAO_LEIAUTE;
  if (v !== '1.01' && v !== '1.02') throw new ErroDeConfiguracao(`versaoLeiaute desconhecida: ${String(v)}`);
  return v;
}

/** Namespace dos documentos da NFS-e Nacional. */
export const NFSE_NS = 'http://www.sped.fazenda.gov.br/nfse';

export interface LeiauteNfse {
  readonly schema: DescricaoModuloSchema;
  readonly DPSElement: ElementoRaiz<TCDPS>;
  readonly NFSeElement: ElementoRaiz<TCNFSe>;
  readonly pedRegEventoElement: ElementoRaiz<TCPedRegEvt>;
  readonly eventoElement: ElementoRaiz<TCEvento>;
}

/** O mesmo que `LeiauteNfse`, com os tipos do 1.02. */
export interface LeiauteNfse102 {
  readonly schema: DescricaoModuloSchema;
  readonly DPSElement: ElementoRaiz<TCDPS102>;
  readonly NFSeElement: ElementoRaiz<TCNFSe102>;
  readonly pedRegEventoElement: ElementoRaiz<TCPedRegEvt102>;
  readonly eventoElement: ElementoRaiz<TCEvento102>;
}

const MODULOS: Readonly<Record<string, LeiauteNfse>> = {
  'nfse/1.01-20260209': v20260209,
  'nfse/1.01-20260727': v20260727,
};

const MODULOS_102: Readonly<Record<string, LeiauteNfse102>> = {
  'nfse/1.02-20261208': v20261208,
};

/** O pacote de esquemas do 1.01 vigente no ambiente e no dia do relógio (fuso de Brasília). */
export function leiauteVigente(
  ambiente: Ambiente,
  relogio: Relogio,
): { readonly vigencia: EntradaDeVigencia; readonly leiaute: LeiauteNfse } {
  const vigencia = selecionarPl('nfse', ambiente, relogio);
  const leiaute = MODULOS[vigencia.modulo];
  if (leiaute === undefined) throw new ErroDeConfiguracao(`módulo de schema da NFS-e sem código: ${vigencia.modulo}`);
  return { vigencia, leiaute };
}

/** O pacote de esquemas do 1.02 vigente no ambiente e no dia do relógio. Antes de 08/12/2026, `ErroVigencia`. */
export function leiauteVigente102(
  ambiente: Ambiente,
  relogio: Relogio,
): { readonly vigencia: EntradaDeVigencia; readonly leiaute: LeiauteNfse102 } {
  const vigencia = selecionarPl('nfse/1.02', ambiente, relogio);
  const leiaute = MODULOS_102[vigencia.modulo];
  if (leiaute === undefined) throw new ErroDeConfiguracao(`módulo de schema da NFS-e sem código: ${vigencia.modulo}`);
  return { vigencia, leiaute };
}
