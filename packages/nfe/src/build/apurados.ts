/**
 * Grupos do IBS e da CBS que a nota leva já apurados (`gTransfCred`, `gAjusteCompet` e `gCredPresIBSZFM`): da entrada para
 * o pedido da calculadora.
 */

import type { Decimal } from '../decimal.ts';
import { D1302 } from '../format.ts';
import type { ApuracaoIbsCbs, ClassificacaoIbsCbs } from '../model.ts';
import type { PedidoIbsCbsItem } from '../ports.ts';
import type { Ctx } from './values.ts';

type Apurados = Pick<PedidoIbsCbsItem, 'gTransfCred' | 'gAjusteCompet' | 'gCredPresIBSZFM'>;

function periodo(ctx: Ctx, valor: string, p: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(valor))
    ctx.issues.add(`${p}.competApur`, 'campo_invalido', 'período de apuração, no formato AAAA-MM');
  return valor;
}

export function apuradosDoPedido(ctx: Ctx, c: ClassificacaoIbsCbs, path: string): Apurados {
  const apuracao = (g: ApuracaoIbsCbs, p: string): ApuracaoIbsCbs<Decimal> => ({
    competApur: periodo(ctx, g.competApur, p),
    vIBS: ctx.req(g.vIBS, `${p}.vIBS`, D1302),
    vCBS: ctx.req(g.vCBS, `${p}.vCBS`, D1302),
  });
  const zfm = c.gCredPresIBSZFM;
  const pZfm = `${path}.gCredPresIBSZFM`;
  if (zfm !== undefined && !/^[0-4]$/.test(zfm.tpCredPresIBSZFM))
    ctx.issues.add(`${pZfm}.tpCredPresIBSZFM`, 'campo_invalido', 'classificação do crédito, de 0 a 4 (UB133)');
  return {
    ...(c.gTransfCred === undefined ? {} : { gTransfCred: apuracao(c.gTransfCred, `${path}.gTransfCred`) }),
    ...(c.gAjusteCompet === undefined ? {} : { gAjusteCompet: apuracao(c.gAjusteCompet, `${path}.gAjusteCompet`) }),
    ...(zfm === undefined
      ? {}
      : {
          gCredPresIBSZFM: {
            competApur: periodo(ctx, zfm.competApur, pZfm),
            tpCredPresIBSZFM: zfm.tpCredPresIBSZFM,
            vCredPresIBSZFM: ctx.req(zfm.vCredPresIBSZFM, `${pZfm}.vCredPresIBSZFM`, D1302),
          },
        }),
  };
}
