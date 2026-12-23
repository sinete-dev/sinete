/** Monofasia de combustíveis (`gIBSCBSMono`): da entrada da nota para o pedido da calculadora. */
import type { DecimalInput } from '../decimal.ts';
import { Decimal } from '../decimal.ts';
import type { FormatoDecimal } from '../format.ts';
import { D0302A04, D1104V, D1110V, D1302 } from '../format.ts';
import type { MonofasiaIbsCbs } from '../model.ts';
import type { Ctx } from './values.ts';

/** Formato de cada campo da monofasia pelo prefixo do nome: quantidade, valor, ad rem ou percentual. */
function formatoMonofasico(campo: string): FormatoDecimal {
  if (campo === 'vRefBioComb') return D1110V;
  if (campo.startsWith('q')) return D1104V;
  return campo.startsWith('v') ? D1302 : D0302A04;
}

/** A monofasia da entrada com os números conferidos, cada um com o seu caminho. */
export function monofasiaDoPedido(ctx: Ctx, entrada: MonofasiaIbsCbs, path: string): MonofasiaIbsCbs<Decimal> {
  const ler = (grupo: object, p: string): object =>
    Object.fromEntries(
      Object.entries(grupo)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [
          k,
          typeof v === 'object' && v !== null && !(v instanceof Decimal)
            ? ler(v, `${p}.${k}`)
            : ctx.req(v as DecimalInput, `${p}.${k}`, formatoMonofasico(k)),
        ]),
    );
  return ler(entrada, path) as MonofasiaIbsCbs<Decimal>;
}

/** O grupo tem valor calculado por alíquota. Só com o retido em etapa anterior (620006) ou sem grupo (620007), não tem. */
export function calculaMonofasia(mono: object | undefined): boolean {
  return Object.values(mono ?? {}).some(
    (forma) =>
      typeof forma === 'object' &&
      forma !== null &&
      ['gMonoPadrao', 'gMonoReten', 'gpBioDiferenca'].some((g) => g in (forma as object)),
  );
}
