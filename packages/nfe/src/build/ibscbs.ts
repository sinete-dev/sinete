/**
 * IBS/CBS (grupo UB, NT 2025.002): chama a calculadora injetada para os itens classificados e totaliza o grupo
 * `IBSCBSTot` (W34 a W59g) somando exatamente os valores dos itens.
 */

import type { RegimeDaVirada } from '@sinete/core';
import { regimeNaData } from '@sinete/core';
import { lerXml, primeiroFilho } from '@sinete/core/xml';
import { formasDaMonofasia } from '@sinete/ibs-cbs';
import { aliquotasOficiais } from '@sinete/ibs-cbs/aliquotas';
import type { ComplexType } from '@sinete/schemas';
import { serializar, validar } from '@sinete/schemas';
import type { TIBSCBSMonoTot, TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import { Decimal } from '../decimal.ts';
import type { Issues } from '../issues.ts';

const NFE_NS = 'http://www.portalfiscal.inf.br/nfe';

/**
 * Valida contra o schema um grupo repassado (IBSCBS pronto ou da calculadora, IS) antes de qualquer soma: grupo
 * incompleto vira ocorrência `schema` com o caminho do item, nunca exceção no meio dos totais.
 */
export function grupoInvalido(ct: ComplexType, nome: string, value: unknown, path: string, issues: Issues): boolean {
  if (value === undefined) return false;
  try {
    const doc = lerXml(`<w xmlns="${NFE_NS}">${serializar(ct, nome, value as never, NFE_NS)}</w>`);
    const el = primeiroFilho(doc.raiz, nome, NFE_NS);
    const erros =
      el === undefined ? [{ caminho: '', code: 'modelo_de_conteudo', mensagem: 'grupo vazio' }] : validar(ct, el);
    for (const e of erros)
      issues.add(
        `${path}${e.caminho.replace(/^\/[^/]+/, '').replace(/\//g, '.')}`,
        'schema',
        `${e.code}: ${e.mensagem}`,
      );
    return erros.length > 0;
  } catch (e) {
    issues.add(path, 'schema', `grupo malformado: ${(e as Error).message}`);
    return true;
  }
}

/** Campos numéricos dos grupos do leiaute: valores, percentuais, quantidades e ad rem (`vBC`, `pIBSUF`, `qBCMono`...). */
const NUMERICO = /^(v|p|q|adRem)[A-Z]/;

/** Aponta cada campo numérico que não é um decimal válido, em qualquer profundidade de um grupo repassado. */
export function decimaisInvalidos(value: unknown, path: string, issues: Issues): void {
  if (typeof value !== 'object' || value === null) return;
  for (const [k, v] of Object.entries(value)) {
    const p = `${path}.${k}`;
    if (typeof v === 'string' && NUMERICO.test(k) && Decimal.tryOf(v) === undefined) {
      issues.add(p, 'decimal_invalido', 'número decimal inválido');
    } else if (typeof v === 'object') decimaisInvalidos(v, p, issues);
  }
}

/** Soma todos os campos `name` em qualquer profundidade do objeto (valores lexicais do leiaute). */
export function somaCampo(value: unknown, name: string): Decimal {
  if (typeof value !== 'object' || value === null) return Decimal.ZERO;
  let acc = Decimal.ZERO;
  for (const [k, v] of Object.entries(value)) {
    if (k === name && typeof v === 'string') acc = acc.plus(Decimal.of(v));
    else if (typeof v === 'object') acc = acc.plus(somaCampo(v, name));
  }
  return acc;
}

/** Valores do grupo do item que entram no vItem (VB01-10): vIBS, vCBS e os totais monofásicos. */
export function ibsCbsDoItem(g: TTribNFe): {
  vIBS: Decimal;
  vCBS: Decimal;
  vTotIBSMonoItem: Decimal;
  vTotCBSMonoItem: Decimal;
} {
  const s = (x: string | undefined): Decimal => (x === undefined ? Decimal.ZERO : Decimal.of(x));
  return {
    vIBS: s(g.gIBSCBS?.vIBS),
    vCBS: s(g.gIBSCBS?.gCBS.vCBS),
    vTotIBSMonoItem: s(g.gIBSCBSMono?.vTotIBSMonoItem),
    vTotCBSMonoItem: s(g.gIBSCBSMono?.vTotCBSMonoItem),
  };
}

/**
 * IBS e CBS do item que o comprador paga além do `vProd`, no `vItem` e no `vNFTot` (VB01-10). No faturamento direto de
 * veículo (`tpOp` 2) os monofásicos não somam. `undefined` com número malformado.
 */
export function ibsCbsNoTotal(g: TTribNFe, faturamentoDireto: boolean): Decimal | undefined {
  try {
    const t = ibsCbsDoItem(g);
    const total = t.vIBS.plus(t.vCBS);
    return faturamentoDireto ? total : total.plus(t.vTotIBSMonoItem).plus(t.vTotCBSMonoItem);
  } catch {
    return undefined;
  }
}

/** O item leva menos IBS ou CBS ao total por causa de diferimento (`vDif`). */
export function temDiferimento(g: TTribNFe): boolean {
  return !somaCampo(g.gIBSCBS, 'vDif').isZero();
}

/** O `vIBS` do item sai menor que o do Estado mais o do Município: o crédito presumido foi deduzido (UB54a-10). */
export function temCreditoDeduzido(g: TTribNFe): boolean {
  const i = g.gIBSCBS;
  if (i === undefined || g.gCredPresOper === undefined) return false;
  return Decimal.of(i.gIBSUF.vIBSUF).plus(Decimal.of(i.gIBSMun.vIBSMun)).gt(Decimal.of(i.vIBS));
}

/** `IBSCBSTot` a partir dos grupos dos itens (NT 2025.002, W35-10 a W59g-10). */
export function totalIbsCbs(grupos: readonly TTribNFe[]): TIBSCBSMonoTot {
  const f = (d: Decimal): string => d.toFixed(2);
  const sum = (pick: (g: TTribNFe) => unknown, name: string): Decimal =>
    grupos.reduce((acc, g) => acc.plus(somaCampo(pick(g), name)), Decimal.ZERO);
  // gIBS e gCBS entram quando há tributação regular ou crédito presumido em algum item: o crédito pode vir sem o
  // gIBSCBS e não pode sumir do total.
  const regulares = grupos.filter((g) => g.gIBSCBS !== undefined || g.gCredPresOper !== undefined);
  const total: Record<string, unknown> = {
    vBCIBSCBS: f(sum((g) => g.gIBSCBS && { vBC: g.gIBSCBS.vBC }, 'vBC')),
  };
  if (regulares.length > 0) {
    const credIbs = (g: TTribNFe): unknown => g.gCredPresOper?.gIBSCredPres;
    const credCbs = (g: TTribNFe): unknown => g.gCredPresOper?.gCBSCredPres;
    total.gIBS = {
      gIBSUF: {
        vDif: f(sum((g) => g.gIBSCBS?.gIBSUF.gDif, 'vDif')),
        vDevTrib: f(sum((g) => g.gIBSCBS?.gIBSUF.gDevTrib, 'vDevTrib')),
        vIBSUF: f(sum((g) => g.gIBSCBS && { v: g.gIBSCBS.gIBSUF.vIBSUF }, 'v')),
      },
      gIBSMun: {
        vDif: f(sum((g) => g.gIBSCBS?.gIBSMun.gDif, 'vDif')),
        vDevTrib: f(sum((g) => g.gIBSCBS?.gIBSMun.gDevTrib, 'vDevTrib')),
        vIBSMun: f(sum((g) => g.gIBSCBS && { v: g.gIBSCBS.gIBSMun.vIBSMun }, 'v')),
      },
      vIBS: f(sum((g) => g.gIBSCBS && { v: g.gIBSCBS.vIBS }, 'v')),
      vCredPres: f(sum(credIbs, 'vCredPres')),
      vCredPresCondSus: f(sum(credIbs, 'vCredPresCondSus')),
    };
    total.gCBS = {
      vDif: f(sum((g) => g.gIBSCBS?.gCBS.gDif, 'vDif')),
      vDevTrib: f(sum((g) => g.gIBSCBS?.gCBS.gDevTrib, 'vDevTrib')),
      vCBS: f(sum((g) => g.gIBSCBS && { v: g.gIBSCBS.gCBS.vCBS }, 'v')),
      vCredPres: f(sum(credCbs, 'vCredPres')),
      vCredPresCondSus: f(sum(credCbs, 'vCredPresCondSus')),
    };
  }
  if (grupos.some((g) => g.gIBSCBSMono !== undefined)) {
    const mono = (n: string): string => f(sum((g) => g.gIBSCBSMono, n));
    total.gMono = {
      vIBSMono: mono('vIBSMono'),
      vCBSMono: mono('vCBSMono'),
      vIBSMonoReten: mono('vIBSMonoReten'),
      vCBSMonoReten: mono('vCBSMonoReten'),
      vIBSMonoRet: mono('vIBSMonoRet'),
      vCBSMonoRet: mono('vCBSMonoRet'),
    };
  }
  if (grupos.some((g) => g.gEstornoCred !== undefined)) {
    total.gEstornoCred = {
      vIBSEstCred: f(sum((g) => g.gEstornoCred, 'vIBSEstCred')),
      vCBSEstCred: f(sum((g) => g.gEstornoCred, 'vCBSEstCred')),
    };
  }
  if (grupos.some((g) => g.gTribSN !== undefined)) {
    // NT 2026.005: o grupo dos optantes do Simples soma à parte, sem entrar no vIBS nem no vCBS.
    total.gTribSN = {
      vIBSSN: f(sum((g) => g.gTribSN, 'vIBSSN')),
      vCBSSN: f(sum((g) => g.gTribSN, 'vCBSSN')),
    };
  }
  return total as TIBSCBSMonoTot;
}

/**
 * Alíquotas do grupo que são do outro regime de 01/01 a 28/02/2027. Só acusa o que o regime escolhido não explica:
 * no de 2026, CBS acima da de 2026 ou IBS de 2027; no de 2027, CBS ou IBS de 2026. Alíquota zero passa. Na
 * compra governamental (`soCbs`) só a CBS é comparada, porque a redistribuição de 2027 também dá 0,1% de IBS à UF.
 * Na monofasia, a forma da CBS já diz o regime: ad valorem no de 2026, ad rem no de 2027.
 */
export function aliquotasDeOutroRegime(g: TTribNFe, dia: string, regime: RegimeDaVirada, soCbs: boolean): string[] {
  const escolhido = regimeNaData(dia, regime);
  const r = g.gIBSCBS;
  if (escolhido === undefined) return [];
  const outraForma =
    formasDaMonofasia(dia, regime).CBS === 'ad_rem' ? ('gCBSMonoAdValorem' as const) : ('gCBSMonoAdRem' as const);
  const fora: string[] = g.gIBSCBSMono?.[outraForma] === undefined ? [] : [outraForma];
  if (r === undefined) return fora;
  const oficiais = aliquotasOficiais();
  const de2026 = oficiais.referencia(dia, '2026');
  const de2027 = oficiais.referencia(dia, '2027');
  const conferir = (nome: string, p: string | undefined, tributo: 'CBS' | 'IBSUF' | 'IBSMun'): void => {
    if (p === undefined) return;
    const v = Decimal.of(p);
    const a2026 = Decimal.of(de2026[tributo].valor ?? '0');
    const a2027 = Decimal.of(de2027[tributo].valor ?? '0');
    const outro =
      escolhido[tributo === 'CBS' ? 'CBS' : 'IBS'] === 2027
        ? v.eq(a2026)
        : tributo === 'CBS'
          ? v.gt(a2026)
          : v.eq(a2027);
    if (!v.isZero() && outro) fora.push(`${nome} ${p}`);
  };
  conferir('pCBS', r.gCBS?.pCBS, 'CBS');
  if (soCbs) return fora;
  conferir('pIBSUF', r.gIBSUF?.pIBSUF, 'IBSUF');
  conferir('pIBSMun', r.gIBSMun?.pIBSMun, 'IBSMun');
  return fora;
}
