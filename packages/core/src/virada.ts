/**
 * Regime da CBS e do IBS nos documentos de 01/01 a 28/02/2027.
 *
 * A LC 214/2025 inicia a cobrança em 01/01/2027, e as tabelas dos pacotes seguem essa data. O STF manteve o regime de
 * 31/12/2026 até 28/02/2027, e a NT 2025.002 v1.61, anterior à decisão, ainda pede as alíquotas de 2027 em janeiro. Quem
 * integra escolhe um dos três regimes, e o mesmo valor vale para cálculo, totais, pagamento, compra governamental e
 * validação. A definição de cada um mora só em `data/virada.json`.
 */
import virada from './data/virada.json' with { type: 'json' };
import { ErroDeConfiguracao } from './errors.ts';

/**
 * - `'2026'`: CBS 0,9%, IBS 0,1% da UF e 0% do Município, fora do total. É a decisão do STF.
 * - `'2027'`: CBS 10,4%, IBS 0,05% e 0,05%, somando no total. É a LC 214/2025 e a NT 2025.002 v1.61.
 * - `'misto'`: CBS 0,9% com IBS 0,05% e 0,05%, fora do total.
 */
export type RegimeDaVirada = '2026' | '2027' | 'misto';

export interface DefinicaoDoRegimeDaVirada {
  /** Ano de que vem a CBS. */
  readonly CBS: number;
  /** Ano de que vem o IBS, da UF e do Município. */
  readonly IBS: number;
  /** CBS e IBS somam no `vItem` e no `vNFTot`. */
  readonly somaNoTotal: boolean;
}

export const REGIMES_DA_VIRADA: Readonly<Record<RegimeDaVirada, DefinicaoDoRegimeDaVirada>> = virada.regimes;

/** Regime usado quando nenhum é informado. */
export const REGIME_DA_VIRADA_PADRAO: RegimeDaVirada = virada.padrao as RegimeDaVirada;

/** Primeiro e último dia (`AAAA-MM-DD`) em que o regime escolhido vale. */
export const PERIODO_DA_VIRADA: { readonly inicio: string; readonly fim: string } = virada.periodo;

/** O regime informado, ou o padrão. Outro valor lança `ErroDeConfiguracao`. */
export function exigirRegimeDaVirada(regime: RegimeDaVirada | undefined): RegimeDaVirada {
  if (regime === undefined) return REGIME_DA_VIRADA_PADRAO;
  if (!Object.hasOwn(REGIMES_DA_VIRADA, regime)) {
    throw new ErroDeConfiguracao(
      `regimeDaVirada inválido: ${JSON.stringify(regime)}; use ${Object.keys(REGIMES_DA_VIRADA).join(', ')}`,
    );
  }
  return regime;
}

/** Definição do regime na data civil (`AAAA-MM-DD`), ou `undefined` fora do período, quando o regime não muda nada. */
export function regimeNaData(data: string, regime?: RegimeDaVirada): DefinicaoDoRegimeDaVirada | undefined {
  const escolhido = exigirRegimeDaVirada(regime);
  return data >= PERIODO_DA_VIRADA.inicio && data <= PERIODO_DA_VIRADA.fim ? REGIMES_DA_VIRADA[escolhido] : undefined;
}

/**
 * Data com que se consulta uma tabela do tributo: a própria data, ou 31/12/2026 quando ela cai no período e o regime
 * mantém o tributo em 2026.
 */
export function dataDoRegime(data: string, tributo: 'CBS' | 'IBS', regime?: RegimeDaVirada): string {
  return regimeNaData(data, regime)?.[tributo] === 2026 ? '2026-12-31' : data;
}
