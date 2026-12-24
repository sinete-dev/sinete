/** ICMS da prestação: do modelo de entrada para o grupo do leiaute, com o imposto calculado ou conferido (G047). */

import type { FormatoDecimal } from '../decimal.ts';
import { D0302, D0302_OPC, D1302, Decimal, formatarDecimal } from '../decimal.ts';
import type { BeneficioFiscal, Icms, IcmsUfFim } from '../model.ts';
import type { TCTe_infCte_imp_ICMSUFFim, TImp } from '../schemas/4.00.ts';
import type { Ctx } from './contexto.ts';
import { clean } from './contexto.ts';

const TOLERANCIA: Decimal = Decimal.parse('0.01');

/** Base, alíquota e imposto: calcula o que falta e confere o informado, com a tolerância de um centavo da G047. */
function imposto(
  ctx: Ctx,
  entrada: { readonly base: unknown; readonly aliquota: unknown; readonly valor: unknown },
  nomes: { readonly base: string; readonly aliquota: string; readonly valor: string },
  caminho: string,
): { readonly base: string; readonly aliquota: string; readonly valor: string } {
  const base = ctx.req(entrada.base as never, `${caminho}.${nomes.base}`, D1302);
  const aliquota = ctx.req(entrada.aliquota as never, `${caminho}.${nomes.aliquota}`, D0302);
  const calculado = base.mul(aliquota).div(Decimal.HUNDRED).setScale(2, 'HALF_UP');
  const informado = ctx.num(entrada.valor as never, `${caminho}.${nomes.valor}`, D1302);
  if (informado !== undefined) {
    const d = informado.sub(calculado);
    if ((d.isNegative() ? d.neg() : d).cmp(TOLERANCIA) > 0) {
      ctx.issues.regra(
        `${caminho}.${nomes.valor}`,
        'valor_divergente',
        `o imposto não é a base vezes a alíquota (${formatarDecimal(calculado, D1302)})`,
        ['G047', '675'],
      );
    }
  }
  return {
    base: formatarDecimal(base, D1302),
    aliquota: formatarDecimal(aliquota, D0302),
    valor: formatarDecimal(informado ?? calculado, D1302),
  };
}

function beneficio(ctx: Ctx, i: BeneficioFiscal, caminho: string): { vICMSDeson?: string; cBenef?: string } {
  if ((i.vICMSDeson === undefined) !== (i.cBenef === undefined)) {
    ctx.issues.add(caminho, 'combinacao_invalida', 'vICMSDeson e cBenef vão juntos');
  }
  if (i.vICMSDeson === undefined) return {};
  return { vICMSDeson: ctx.reqTexto(i.vICMSDeson, `${caminho}.vICMSDeson`, D1302), cBenef: i.cBenef };
}

const NOMES = { base: 'vBC', aliquota: 'pICMS', valor: 'vICMS' } as const;

export function montarIcms(ctx: Ctx, i: Icms, caminho: string): TImp {
  if (i.vICMSPrevisto !== undefined) {
    if (i.CST !== undefined)
      ctx.issues.add(caminho, 'combinacao_invalida', 'informe a CST ou vICMSPrevisto, não os dois');
    const vICMSPrevisto = ctx.reqTexto(i.vICMSPrevisto, `${caminho}.vICMSPrevisto`, D1302);
    return { gICMSPrevistoPagtoAntecip: { vICMSPrevisto } };
  }
  const opcional = (v: unknown, campo: string, f: FormatoDecimal): string | undefined =>
    ctx.texto(v as never, `${caminho}.${campo}`, f);
  switch (i.CST) {
    case '00': {
      const v = imposto(ctx, { base: i.vBC, aliquota: i.pICMS, valor: i.vICMS }, NOMES, caminho);
      return { ICMS00: { CST: '00', vBC: v.base, pICMS: v.aliquota, vICMS: v.valor } };
    }
    case '20': {
      const v = imposto(ctx, { base: i.vBC, aliquota: i.pICMS, valor: i.vICMS }, NOMES, caminho);
      return {
        ICMS20: clean({
          CST: '20',
          pRedBC: ctx.reqTexto(i.pRedBC, `${caminho}.pRedBC`, D0302_OPC),
          vBC: v.base,
          pICMS: v.aliquota,
          vICMS: v.valor,
          ...beneficio(ctx, i, caminho),
        }),
      } as TImp;
    }
    case '40':
    case '41':
    case '51':
      return { ICMS45: { CST: i.CST, ...beneficio(ctx, i, caminho) } } as TImp;
    case '60': {
      const v = imposto(
        ctx,
        { base: i.vBCSTRet, aliquota: i.pICMSSTRet, valor: i.vICMSSTRet },
        { base: 'vBCSTRet', aliquota: 'pICMSSTRet', valor: 'vICMSSTRet' },
        caminho,
      );
      return {
        ICMS60: clean({
          CST: '60',
          vBCSTRet: v.base,
          vICMSSTRet: v.valor,
          pICMSSTRet: v.aliquota,
          vCred: opcional(i.vCred, 'vCred', D1302),
          ...beneficio(ctx, i, caminho),
        }),
      } as TImp;
    }
    case '90': {
      if (i.indSN === true) {
        if ((i as { outraUF?: unknown }).outraUF === true) {
          ctx.issues.add(caminho, 'combinacao_invalida', 'informe outraUF ou indSN, não os dois');
        }
        return { ICMSSN: { CST: '90', indSN: '1' } };
      }
      const v = imposto(ctx, { base: i.vBC, aliquota: i.pICMS, valor: i.vICMS }, NOMES, caminho);
      const pRedBC = opcional(i.pRedBC, 'pRedBC', D0302_OPC);
      if (i.outraUF === true) {
        return {
          ICMSOutraUF: clean({
            CST: '90',
            pRedBCOutraUF: pRedBC,
            vBCOutraUF: v.base,
            pICMSOutraUF: v.aliquota,
            vICMSOutraUF: v.valor,
            ...beneficio(ctx, i, caminho),
          }),
        } as TImp;
      }
      return {
        ICMS90: clean({
          CST: '90',
          pRedBC,
          vBC: v.base,
          pICMS: v.aliquota,
          vICMS: v.valor,
          vCred: opcional(i.vCred, 'vCred', D1302),
          ...beneficio(ctx, i, caminho),
        }),
      } as TImp;
    }
    default:
      ctx.issues.add(`${caminho}.CST`, 'campo_invalido', 'CST do ICMS do CT-e: 00, 20, 40, 41, 51, 60 ou 90');
      return { ICMSSN: { CST: '90', indSN: '1' } };
  }
}

export function montarIcmsUfFim(ctx: Ctx, d: IcmsUfFim, caminho: string): TCTe_infCte_imp_ICMSUFFim {
  const valor = (campo: keyof IcmsUfFim, f: FormatoDecimal): string => ctx.reqTexto(d[campo], `${caminho}.${campo}`, f);
  return {
    vBCUFFim: valor('vBCUFFim', D1302),
    pFCPUFFim: valor('pFCPUFFim', D0302),
    pICMSUFFim: valor('pICMSUFFim', D0302),
    pICMSInter: valor('pICMSInter', D0302),
    vFCPUFFim: valor('vFCPUFFim', D1302),
    vICMSUFFim: valor('vICMSUFFim', D1302),
    vICMSUFIni: valor('vICMSUFIni', D1302),
  };
}
