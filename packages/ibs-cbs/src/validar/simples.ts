/** Grupos de IBS e CBS que o emitente informa conforme o regime dele (NT 2026.005 v1.01, item 2.3). */
import dados from './data/simples.json' with { type: 'json' };

/** O que o item da NF-e ou da NFC-e leva no regime do emitente. Fontes em `data/simples.json`. */
export interface GruposDoRegime {
  /** O item pode levar o grupo `IBSCBS`. Só o MEI não o informa. */
  readonly IBSCBS: boolean;
  /** O item leva a atividade do Simples Nacional (`cAtivSN`). */
  readonly cAtivSN: boolean;
  /** Leva a tributação regular (`gIBSCBS`), quando a CST a exige. */
  readonly gIBSCBS: boolean;
  /** O `gIBSCBS` leva a CBS com alíquota zero: ela é paga pelo Simples Nacional. */
  readonly cbsZerada: boolean;
  /** Subgrupos obrigatórios do `gTribSN`. Vazio: o regime não informa o `gTribSN`. */
  readonly gTribSN: readonly ('gIBSSN' | 'gCBSSN')[];
}

const REGIMES = dados.regimes as Readonly<Record<string, GruposDoRegime>>;

/** Primeiro dia da emissão obrigatória com IBS e CBS para o optante do Simples Nacional fora do regime regular. */
export const SIMPLES_OBRIGATORIO_DESDE: string = dados.obrigatorioDesde;

/**
 * No dia do fato gerador (`AAAA-MM-DD`), a compra da União (`tpEnteGov` 1) leva o IBS do Simples Nacional somado à CBS:
 * `pIBSSN` zero e `pCBSSN` com as duas alíquotas efetivas (UB115c e UB115f).
 */
export function uniaoSomaIbsNaCbsDoSimples(dia: string): boolean {
  return dia >= dados.compraDaUniao.de && dia <= dados.compraDaUniao.ate;
}

/**
 * O item tem tributação a informar: a CST exige o `gIBSCBS`, e a nota não é de perda em estoque (`tpNFDebito` 07). No
 * regime sem o `gIBSCBS`, é o item que não pode ficar sem o `gTribSN`.
 */
export function itemTributado(CST: string, tpNFDebito?: string): boolean {
  const { CST: tributadas, dispensaTpNFDebito } = dados.tributadas;
  return tributadas.includes(CST) && !(tpNFDebito !== undefined && dispensaTpNFDebito.includes(tpNFDebito));
}

/**
 * Os grupos do regime, pelo `CRT` e pelo `tpRegimeIBSCBS` do emitente. `undefined` quando a NT não prevê a combinação.
 * Não vale para a CST 620 nem para a devolução e o retorno por recusa, que repetem o item da nota referenciada.
 */
export function gruposDoRegime(CRT: string, tpRegimeIBSCBS?: string): GruposDoRegime | undefined {
  const chave = tpRegimeIBSCBS === undefined ? CRT : `${CRT}/${tpRegimeIBSCBS}`;
  return Object.hasOwn(REGIMES, chave) ? REGIMES[chave] : undefined;
}
