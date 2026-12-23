/** Crédito presumido do IBS e da CBS (`gCredPresOper`, UB120): da entrada da nota para o pedido da calculadora. */
import type { TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import type { Decimal } from '../decimal.ts';
import { D0302A04, D1302 } from '../format.ts';
import type { ClassificacaoIbsCbs, CreditoPresumidoIbsCbs, PercentualDoCreditoPresumido } from '../model.ts';
import type { AvisoNfe } from './build.ts';
import type { Ctx } from './values.ts';

/** O crédito da entrada com os números conferidos, cada um com o seu caminho. */
export function creditoDoPedido(
  ctx: Ctx,
  c: ClassificacaoIbsCbs & { readonly gCredPresOper: CreditoPresumidoIbsCbs },
  path: string,
  tpNF: string,
): CreditoPresumidoIbsCbs<Decimal> {
  const g = c.gCredPresOper;
  const p = `${path}.gCredPresOper`;
  if (!/^\d{1,2}$/.test(g.cCredPres))
    ctx.issues.add(
      `${p}.cCredPres`,
      'campo_invalido',
      'código do crédito presumido com 2 dígitos, da tabela cCredPres',
    );
  else if (c.cCredPres !== undefined && Number(c.cCredPres) !== Number(g.cCredPres))
    ctx.issues.add(`${path}.cCredPres`, 'campo_invalido', 'cCredPres diferente do informado em gCredPresOper');
  const tributo = (k: 'gIBSCredPres' | 'gCBSCredPres'): PercentualDoCreditoPresumido<Decimal> | undefined => {
    const t = g[k];
    if (t === undefined) return undefined;
    // Observação dos campos UB126 e UB130. O código e o ano são das regras UB126-10 e UB130-10.
    if (t.condicional === true && tpNF !== '0')
      ctx.issues.add(
        `${p}.${k}.condicional`,
        'campo_invalido',
        'crédito presumido em condição suspensiva só existe na nota de entrada (tpNF 0)',
      );
    return {
      pCredPres: ctx.req(t.pCredPres, `${p}.${k}.pCredPres`, D0302A04),
      ...(t.condicional === true ? { condicional: true } : {}),
    };
  };
  const ibs = tributo('gIBSCredPres');
  const cbs = tributo('gCBSCredPres');
  return {
    cCredPres: g.cCredPres,
    vBCCredPres: ctx.req(g.vBCCredPres, `${p}.vBCCredPres`, D1302),
    ...(ibs === undefined ? {} : { gIBSCredPres: ibs }),
    ...(cbs === undefined ? {} : { gCBSCredPres: cbs }),
    ...(g.declaracaoDePagamento === true ? { declaracaoDePagamento: true } : {}),
  };
}

/** Compra de bem móvel usado de pessoa física não contribuinte (LC 214/2025, art. 171). */
const BEM_MOVEL_USADO = '04';

/** Avisos dos itens com crédito presumido nos casos que nenhuma regra publicada resolve. */
export function avisosDoCredito(
  itens: readonly { readonly nItem: number; readonly IBSCBS: TTribNFe | undefined }[],
  tpNF: string,
  finNFe: string,
): AvisoNfe[] {
  const com = itens.filter((i) => i.IBSCBS?.gCredPresOper !== undefined);
  const aviso = (mensagem: string, quais: typeof com): AvisoNfe[] =>
    quais.length === 0 ? [] : [{ code: 'credito_presumido_a_conferir', mensagem, itens: quais.map((i) => i.nItem) }];
  if (finNFe === '4')
    return aviso(
      'devolução com crédito presumido: nenhuma regra publicada diz se a nota de devolução repete o crédito da nota de origem, e o estorno do crédito tem evento próprio (211114, NT 2026.011); confira antes de emitir',
      com,
    );
  if (tpNF !== '0') return [];
  return aviso(
    'compra de bem móvel usado com o crédito presumido fora da condição suspensiva: a LC 214/2025 (art. 171, § 2º) só deixa usá-lo na revenda; confira se o tributo devia levar condicional',
    com.filter(({ IBSCBS }) => {
      const c = IBSCBS?.gCredPresOper;
      const valor = (v: string | undefined): boolean => v !== undefined && Number(v) !== 0;
      return c?.cCredPres === BEM_MOVEL_USADO && (valor(c.gIBSCredPres?.vCredPres) || valor(c.gCBSCredPres?.vCredPres));
    }),
  );
}
