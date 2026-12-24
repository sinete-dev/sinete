/**
 * `@sinete/rejeicoes/nfse`: catálogo dos códigos de erro da NFS-e Nacional (`E0312`, `E1229`...).
 *
 * O catálogo vive em `data/nfse-erros.json`, gerado por `tools/rejeicoes-data/nfse.ts` a partir das planilhas oficiais
 * do Anexo I (DPS e NFS-e) e do Anexo II (pedido de registro de evento e evento) do leiaute do Sistema Nacional NFS-e,
 * com sha256 conferido, mais a curadoria manual de causa provável e correção. Na NFS-e o código de erro faz o papel do
 * `cStat`: a Sefin responde com uma lista de erros (`Codigo`, `Descricao`), e o desfecho `recusado` do core traz o
 * código no `cStat`.
 *
 * No leiaute 1.02, vários códigos mudaram de sentido (o E0855 era de evento e passou a ser a falta do grupo do IBS e da
 * CBS). `NFSE_ERROS` e as funções soltas são do 1.01. Para o 1.02, use `catalogoErrosNfse('1.02')`.
 */

import type { DicaRejeicao, Recusado } from '@sinete/core';
import table from './data/nfse-erros.json' with { type: 'json' };
import table102 from './data/nfse-erros-102.json' with { type: 'json' };
import type { FonteRejeicao } from './index.ts';

/** Categoria do erro, para agrupar tratamento e mensagens de interface. */
export type NfseErroCategoria =
  | 'recepcao'
  | 'schema'
  | 'assinatura'
  | 'certificado'
  | 'cadastro'
  | 'parametrizacao-municipal'
  | 'regra-negocio'
  | 'duplicidade'
  | 'evento'
  | 'reforma';

export const NFSE_ERRO_CATEGORIAS: readonly NfseErroCategoria[] = [
  'recepcao',
  'schema',
  'assinatura',
  'certificado',
  'cadastro',
  'parametrizacao-municipal',
  'regra-negocio',
  'duplicidade',
  'evento',
  'reforma',
];

/** Regra de negócio da planilha em que o código aparece. */
export interface NfseErroRegra {
  /** Documento de origem em `TABELA_ERROS_NFSE.fontes`. */
  readonly documento: 'anexo-i' | 'anexo-ii';
  /** Aba da planilha (`RN DPS_NFS-e`, `RN_RECEPCAO_DPS`, `RN EVENTO_PED.REG.EVENTO`). */
  readonly aba: string;
  /** Valor da coluna `#` da linha da regra. */
  readonly linha: string;
  /** Caminho do campo no XML (`NFSe/infNFSe/DPS/infDPS/serv/cServ/cTribNac`); ausente nas regras de recepção. */
  readonly caminho?: string;
  /** Nível da regra: 1 leiaute, 2 regra geral, 3 parametrização municipal. */
  readonly nivel?: '1' | '2' | '3';
  /** Texto da regra de negócio, com espaços normalizados. */
  readonly regra: string;
}

export interface NfseErro {
  /** Código de erro, `E` e 4 dígitos. */
  readonly codigo: string;
  /** Mensagem oficial ("MSG. ERRO"), com espaços normalizados. */
  readonly mensagem: string;
  /** Todas as mensagens oficiais quando o mesmo código aparece com textos diferentes (E1570). */
  readonly mensagens?: readonly string[];
  /** Menor nível entre as regras do código. */
  readonly nivel?: '1' | '2' | '3';
  readonly regras: readonly NfseErroRegra[];
  readonly categoria: NfseErroCategoria;
  /** O sentido do código na resposta a um evento, quando o texto é outro que o da DPS (como no E0854 e no E0860 do 1.02). */
  readonly noEvento?: { readonly mensagem: string; readonly categoria: NfseErroCategoria };
  /** Documento e aba da primeira regra (`Anexo I v1.01 (20260209), aba RN DPS_NFS-e`). */
  readonly fonte: string;
  /** Diagnóstico curado; presente só nos códigos revisados. */
  readonly causaProvavel?: string;
  readonly comoCorrigir?: string;
  /** Regra citada pela curadoria. */
  readonly referencia?: string;
}

export interface DescricaoTabelaErrosNfse {
  readonly versaoDoFormato: number;
  readonly versao: string;
  readonly fontes: readonly FonteRejeicao[];
}

/** Versões do leiaute da NFS-e Nacional com catálogo próprio. */
export type VersaoCatalogoNfse = '1.01' | '1.02';

/** Documento enviado: o mesmo código pode ter um sentido na DPS e outro no evento. */
export type DocumentoEnviadoNfse = 'dps' | 'evento';

/** O catálogo de uma versão do leiaute, com as mesmas consultas das funções soltas (que são do 1.01). */
export interface CatalogoErrosNfse {
  readonly versaoLeiaute: VersaoCatalogoNfse;
  /** Versão (data de coleta) e planilhas de origem com sha256. */
  readonly tabela: DescricaoTabelaErrosNfse;
  /** Todas as entradas, em ordem de código. */
  readonly erros: readonly NfseErro[];
  /**
   * Entrada para o código (`'E0312'`), ou `undefined` se não está catalogado nesta versão. Com `'evento'`, o sentido é
   * o do Anexo II, quando ele é diferente do da DPS.
   */
  readonly erroPorCodigo: (codigo: string, documento?: DocumentoEnviadoNfse) => NfseErro | undefined;
  /** `DicaRejeicao` do core para o código, quando há curadoria de causa e correção. */
  readonly dica: (codigo: string, documento?: DocumentoEnviadoNfse) => DicaRejeicao | undefined;
  /** Preenche a `dica` de um desfecho `recusado`, como `completarRecusadoNfse`. */
  readonly completarRecusado: (desfecho: Recusado) => Recusado;
}

/** A entrada só com o sentido do Anexo II. A curadoria, escrita para a DPS, não vale nele. */
function doEvento(e: NfseErro): NfseErro {
  if (e.noEvento === undefined) return e;
  const regras = e.regras.filter((r) => r.documento === 'anexo-ii');
  const nivel = regras.flatMap((r) => r.nivel ?? []).sort()[0];
  return {
    codigo: e.codigo,
    mensagem: e.noEvento.mensagem,
    ...(nivel === undefined ? {} : { nivel }),
    regras,
    categoria: e.noEvento.categoria,
    fonte: `Anexo II, aba ${regras[0]?.aba}`,
  };
}

function criarCatalogo(versaoLeiaute: VersaoCatalogoNfse, dados: typeof table | typeof table102): CatalogoErrosNfse {
  const erros = dados.erros as readonly NfseErro[];
  const porCodigo: ReadonlyMap<string, NfseErro> = new Map(erros.map((e) => [e.codigo, e]));
  const erroPorCodigo = (codigo: string, documento: DocumentoEnviadoNfse = 'dps'): NfseErro | undefined => {
    const e = porCodigo.get(codigo.trim().toUpperCase());
    return documento === 'evento' && e !== undefined ? doEvento(e) : e;
  };
  const dica = (codigo: string, documento?: DocumentoEnviadoNfse): DicaRejeicao | undefined => {
    const e = erroPorCodigo(codigo, documento);
    if (!e?.causaProvavel || !e.comoCorrigir) return undefined;
    return { causaProvavel: e.causaProvavel, comoCorrigir: e.comoCorrigir, fonte: e.referencia ?? e.fonte };
  };
  return {
    versaoLeiaute,
    tabela: { versaoDoFormato: dados.versaoDoFormato, versao: dados.versao, fontes: dados.fontes },
    erros,
    erroPorCodigo,
    dica,
    completarRecusado: (desfecho: Recusado): Recusado => {
      if (desfecho.dica !== undefined) return desfecho;
      const d = dica(desfecho.cStat);
      return d === undefined ? desfecho : { ...desfecho, dica: d };
    },
  };
}

const CATALOGOS: Readonly<Record<VersaoCatalogoNfse, CatalogoErrosNfse>> = {
  '1.01': criarCatalogo('1.01', table),
  '1.02': criarCatalogo('1.02', table102),
};

/** Catálogo da versão do leiaute em que a DPS ou o evento saiu. */
export function catalogoErrosNfse(versaoLeiaute: VersaoCatalogoNfse): CatalogoErrosNfse {
  return CATALOGOS[versaoLeiaute];
}

/** Metadados do catálogo do 1.01: versão (data de coleta) e planilhas de origem com sha256. */
export const TABELA_ERROS_NFSE: DescricaoTabelaErrosNfse = CATALOGOS['1.01'].tabela;

/** Todas as entradas do 1.01, em ordem de código. */
export const NFSE_ERROS: readonly NfseErro[] = CATALOGOS['1.01'].erros;

/** Entrada do catálogo do 1.01 para o código (`'E0312'`), ou `undefined` se não está catalogado. */
export function nfseErroPorCodigo(codigo: string): NfseErro | undefined {
  return CATALOGOS['1.01'].erroPorCodigo(codigo);
}

/** `DicaRejeicao` do core para o código do 1.01, quando há curadoria de causa e correção. */
export function dicaRejeicaoNfse(codigo: string): DicaRejeicao | undefined {
  return CATALOGOS['1.01'].dica(codigo);
}

/**
 * Preenche a `dica` de um desfecho `recusado` da NFS-e a partir do catálogo do 1.01. Não sobrescreve uma `dica` já
 * presente e devolve o mesmo objeto quando não há o que acrescentar.
 */
export function completarRecusadoNfse(desfecho: Recusado): Recusado {
  return CATALOGOS['1.01'].completarRecusado(desfecho);
}
