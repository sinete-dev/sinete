/**
 * Tributação monofásica de combustíveis (`gIBSCBSMono`, CST 620; NT 2025.002, UB84 a UB105b).
 *
 * Os grupos exigidos e vedados vêm dos indicadores do cClassTrib. As contas são as das regras da NT: quantidade x ad rem,
 * base x percentual e, na diferença de mistura, a quantidade de biocombustível pela UB89a-10.
 */
import type { RegimeDaVirada } from '@sinete/core';
import { dataDoRegime } from '@sinete/core';
import type { RegistroClassTrib } from '@sinete/ibs-cbs-dados';
import cbsData from './data/cbs-combustiveis.json' with { type: 'json' };
import data from './data/monofasia.json' with { type: 'json' };
import { Decimal, sum } from './decimal.ts';
import { checkGroup, decimalInput, fail, percentInput } from './entrada.ts';
import { ESCALA_INTERNA } from './expression.ts';
import { dePercentual, dinheiro, percentual } from './format.ts';
import type { DataIso, EntradaDoRastro, GIBSCBSMono, GMono, Monofasia } from './types.ts';

/** Ad rem: valor por unidade de medida. Ad valorem: percentual sobre a base. */
export type FormaDaMonofasia = 'ad_rem' | 'ad_valorem';

export interface FormasDaMonofasia {
  readonly IBS: FormaDaMonofasia;
  readonly CBS: FormaDaMonofasia;
}

/** Forma do tributo na linha do dia, sem olhar o regime: o dia já é o da alíquota (`dataDoRegime`). */
export function formaNoDia(dia: DataIso, tributo: 'IBS' | 'CBS'): FormaDaMonofasia {
  const linhas = data.formasPorEmissao;
  const linha = linhas.findLast((l) => l.desde <= dia) ?? (linhas[0] as (typeof linhas)[number]);
  return linha[tributo] as FormaDaMonofasia;
}

/**
 * Forma de cada tributo monofásico numa nota emitida no dia (NT 2025.002, UB85a-10): em 2026 os dois são ad valorem; em
 * 2027 e 2028 a CBS é ad rem; de 2029 em diante, os dois. De 01/01 a 28/02/2027 vale o `regimeDaVirada`: ad rem no
 * padrão (`'2027-sem-soma'`) e no `'2027'`, ad valorem nos que mantêm a CBS de 2026.
 */
export function formasDaMonofasia(emissao: DataIso, regimeDaVirada?: RegimeDaVirada): FormasDaMonofasia {
  const forma = (tributo: 'IBS' | 'CBS'): FormaDaMonofasia =>
    formaNoDia(dataDoRegime(emissao, tributo, regimeDaVirada), tributo);
  return { IBS: forma('IBS'), CBS: forma('CBS') };
}

/** Combustíveis do anexo da Portaria MF nº 3.074/2026, na ordem dos incisos I a VIII. */
export type CombustivelMonofasico =
  | 'gasolina'
  | 'etanol_anidro'
  | 'diesel'
  | 'biodiesel'
  | 'glp'
  | 'etanol_hidratado'
  | 'querosene_de_aviacao'
  | 'oleo_combustivel';

export interface AliquotaDaCbsMonofasica {
  /** Valor por unidade de medida, pronto para o `adRemCBS` da nota. */
  readonly adRemCBS: string;
  /** Unidade da base. O litro é o do volume convertido a 20 °C (art. 1º, parágrafo único). */
  readonly unidade: 'litro' | 'kg';
  /** Texto do anexo, com as exceções que ele traz. */
  readonly descricao: string;
  /** Portaria de onde vem a alíquota. */
  readonly fonte: string;
  /** O que muda a aplicação da tabela no período. */
  readonly observacao?: string;
}

/**
 * Alíquota da CBS por unidade de medida no dia do fato gerador, pela Portaria MF nº 3.074/2026 e, a partir de
 * 01/03/2027, pelo anexo da Portaria MF nº 3.543/2026. `undefined` antes de 08/01/2027, o 91º dia da publicação. A tabela
 * de janeiro e fevereiro traz em `observacao` o adiamento da cobrança pelo STF. As portarias não tratam do IBS.
 */
export function aliquotaDaCbsMonofasica(
  combustivel: CombustivelMonofasico,
  dia: DataIso,
): AliquotaDaCbsMonofasica | undefined {
  const tabela = cbsData.tabelas.find((t) => t.inicio <= dia && (t.fim === null || dia <= t.fim));
  const linha = tabela?.aliquotas.find((a) => a.combustivel === combustivel);
  if (tabela === undefined || linha === undefined) return undefined;
  return {
    adRemCBS: linha.adRemCBS,
    unidade: linha.unidade as 'litro' | 'kg',
    descricao: linha.descricao,
    fonte: tabela.fonte.titulo,
    ...(tabela.observacao !== undefined && { observacao: tabela.observacao }),
  };
}

const GRUPOS = ['gMonoPadrao', 'gMonoReten', 'gMonoRet', 'gpBioDiferenca'] as const;
type Tributo = 'IBS' | 'CBS';
type Campos = Readonly<Record<string, string | undefined>>;
type Grupos = { readonly [K in (typeof GRUPOS)[number]]?: Campos };

const QUANTIDADE = /^\d{1,11}(\.\d{1,4})?$/;
const AD_REM = /^\d{1,3}(\.\d{1,4})?$/;

interface ItemMonofasico {
  readonly n: number;
  readonly classTrib: RegistroClassTrib;
  readonly quantidade: string | undefined;
  readonly rastro: EntradaDoRastro[];
}

/** Um valor por unidade ou percentual foi informado: a alíquota não é de tabela oficial do pacote. */
export function temAliquotaMonofasica(m: Monofasia | undefined): boolean {
  const formas = [m?.gIBSMonoAdRem, m?.gIBSMonoAdValorem, m?.gCBSMonoAdRem, m?.gCBSMonoAdValorem];
  return formas.some((f) => f?.gMonoPadrao !== undefined || f?.gMonoReten !== undefined || f?.gpBioDiferenca);
}

export function calcularMonofasia(m: Monofasia, it: ItemMonofasico): GIBSCBSMono {
  const ibs = calcularTributo('IBS', m, it);
  const cbs = calcularTributo('CBS', m, it);
  return {
    ...ibs.grupo,
    ...cbs.grupo,
    vTotIBSMonoItem: dinheiro(ibs.total),
    vTotCBSMonoItem: dinheiro(cbs.total),
  };
}

function calcularTributo(t: Tributo, m: Monofasia, it: ItemMonofasico): { grupo: object; total: Decimal } {
  const { n } = it;
  const owner = `cClassTrib ${it.classTrib.codigo}`;
  const adRem = t === 'IBS' ? m.gIBSMonoAdRem : m.gCBSMonoAdRem;
  const adValorem = t === 'IBS' ? m.gIBSMonoAdValorem : m.gCBSMonoAdValorem;
  if (adRem !== undefined && adValorem !== undefined) {
    fail('grupos_exclusivos', `g${t}MonoAdRem e g${t}MonoAdValorem são exclusivos (UB85)`, n);
  }
  const nome = `g${t}Mono${adRem === undefined ? 'AdValorem' : 'AdRem'}`;
  const entrada = (adRem ?? adValorem) as Grupos | undefined;
  const indicadores = it.classTrib.grupos;
  if (GRUPOS.every((g) => indicadores[g] !== 'obrigatorio' && entrada?.[g] === undefined)) {
    if (entrada !== undefined) fail('grupo_vedado', `${owner} não tem grupo monofásico: retire ${nome}`, n);
    return { grupo: {}, total: Decimal.ZERO };
  }
  if (entrada === undefined) {
    fail('grupo_obrigatorio', `${owner} exige g${t}MonoAdRem ou g${t}MonoAdValorem, conforme o ano da emissão`, n);
  }
  for (const g of GRUPOS) checkGroup(indicadores[g], entrada[g] !== undefined, `${nome}/${g}`, owner, n);

  const rotulo = (g: string, campo: string): string => `${nome}.${g}.${campo}`;
  /** Valor da conta, com 2 casas, e a linha do rastro. */
  const conta = (campo: string, formula: string, entradas: Record<string, Decimal>, v: Decimal): Decimal => {
    const interno = v.setScale(ESCALA_INTERNA, 'HALF_EVEN');
    it.rastro.push({
      item: n,
      campo,
      formula,
      entradas: Object.fromEntries(Object.entries(entradas).map(([k, x]) => [k, x.toString()])),
      resultado: interno.toString(),
    });
    return Decimal.parse(dinheiro(interno));
  };
  const porUnidade = (
    g: string,
    f: Campos,
    q: Decimal,
    qCampo: string,
    aCampo: string,
    vCampo: string,
  ): { a: string; v: Decimal } => {
    const a = noFormato(f[aCampo], AD_REM, rotulo(g, aCampo), 'ad rem com até 3 inteiros e 4 casas', n);
    const v = conta(vCampo, `${qCampo}*${aCampo}`, { [qCampo]: q, [aCampo]: a }, q.mul(a));
    return { a: percentual(a), v };
  };
  const porBase = (
    g: string,
    f: Campos,
    bCampo: string,
    aCampo: string,
    vCampo: string,
  ): { base: string; a: string; v: Decimal } => {
    const base = Decimal.parse(dinheiro(decimalInput(f[bCampo], rotulo(g, bCampo), n)));
    const a = percentInput(f[aCampo], rotulo(g, aCampo), n);
    const v = conta(vCampo, `${bCampo}*${aCampo}/100`, { [bCampo]: base, [aCampo]: a }, base.mul(dePercentual(a)));
    return { base: dinheiro(base), a: percentual(a), v };
  };
  const quantidade = (v: string | undefined, oQue: string): Decimal =>
    noFormato(v, QUANTIDADE, oQue, 'quantidade com até 11 inteiros e 4 casas', n);

  const saida: Record<string, Record<string, string>> = {};
  let total = Decimal.ZERO;
  const { gMonoPadrao: padrao, gMonoReten: reten, gMonoRet: ret, gpBioDiferenca: bio } = entrada;
  if (padrao !== undefined) {
    const g = 'gMonoPadrao';
    const vMono = `v${t}Mono`;
    if (adRem !== undefined) {
      const q = quantidade(padrao.qBCMono ?? it.quantidade, rotulo(g, 'qBCMono'));
      const r = porUnidade(g, padrao, q, 'qBCMono', `adRem${t}`, vMono);
      saida[g] = { qBCMono: q.toFixed(4), [`adRem${t}`]: r.a, [vMono]: dinheiro(r.v) };
      total = total.add(r.v);
    } else if (t === 'CBS') {
      const r = porBase(g, padrao, 'vBCMono', 'pAliqMonoCBS', vMono);
      saida[g] = { vBCMono: r.base, pAliqMonoCBS: r.a, [vMono]: dinheiro(r.v) };
      total = total.add(r.v);
    } else {
      const uf = porBase(g, padrao, 'vBCMono', 'pAliqMonoUF', 'vIBSMonoUF');
      const mun = porBase(g, padrao, 'vBCMono', 'pAliqMonoMun', 'vIBSMonoMun');
      const v = uf.v.add(mun.v);
      saida[g] = {
        vBCMono: uf.base,
        pAliqMonoUF: uf.a,
        vIBSMonoUF: dinheiro(uf.v),
        pAliqMonoMun: mun.a,
        vIBSMonoMun: dinheiro(mun.v),
        [vMono]: dinheiro(v),
      };
      total = total.add(v);
    }
  }
  if (reten !== undefined) {
    const g = 'gMonoReten';
    const vReten = `v${t}MonoReten`;
    if (adRem !== undefined) {
      const q = quantidade(reten.qBCMonoReten, rotulo(g, 'qBCMonoReten'));
      const r = porUnidade(g, reten, q, 'qBCMonoReten', `adRem${t}Reten`, vReten);
      saida[g] = { qBCMonoReten: q.toFixed(4), [`adRem${t}Reten`]: r.a, [vReten]: dinheiro(r.v) };
      total = total.add(r.v);
    } else {
      const r = porBase(g, reten, 'vBCMonoReten', 'pAliqMonoReten', vReten);
      saida[g] = { vBCMonoReten: r.base, pAliqMonoReten: r.a, [vReten]: dinheiro(r.v) };
      total = total.add(r.v);
    }
  }
  if (ret !== undefined) {
    const campo = `v${t}MonoRet`;
    saida.gMonoRet = { [campo]: dinheiro(decimalInput(ret[campo], rotulo('gMonoRet', campo), n)) };
  }
  if (bio !== undefined) {
    const g = 'gpBioDiferenca';
    const q = diferencaDeMistura(m, it);
    const vDif = `v${t}Diferenca`;
    let v: Decimal;
    if (adRem !== undefined) {
      v = porUnidade(g, bio, q, 'qBCBioComb', `adRem${t}BioComb`, vDif).v;
    } else {
      const ref = decimalInput(bio.vRefBioComb, rotulo(g, 'vRefBioComb'), n);
      const aCampo = `pAliq${t}BioComb`;
      const a = percentInput(bio[aCampo], rotulo(g, aCampo), n);
      v = conta(
        vDif,
        `qBCBioComb*vRefBioComb*${aCampo}/100`,
        { qBCBioComb: q, vRefBioComb: ref, [aCampo]: a },
        q.mul(ref).mul(dePercentual(a)),
      );
    }
    saida[g] = { qBCBioComb: q.toFixed(4), [vDif]: dinheiro(v) };
  }
  return { grupo: { [nome]: saida }, total };
}

function noFormato(v: string | undefined, formato: RegExp, oQue: string, esperado: string, n: number): Decimal {
  if (typeof v !== 'string' || !formato.test(v)) {
    fail('entrada_invalida', `${oQue}: ${esperado}, recebido ${JSON.stringify(v)}`, n);
  }
  return Decimal.parse(v);
}

/** Biocombustível a mais ou a menos que o obrigatório (UB89a-10): qTrib x (diferença / 100) / (1 - pBioObrig / 100). */
function diferencaDeMistura(m: Monofasia, { n, classTrib, quantidade }: ItemMonofasico): Decimal {
  const sentido = data.diferencaDeMistura.find((d) => d.cClassTrib === classTrib.codigo)?.sentido;
  if (sentido === undefined) {
    fail('dados_incompletos', `cClassTrib ${classTrib.codigo} sem fórmula publicada para a diferença de mistura`, n);
  }
  if (m.mistura === undefined) {
    fail('entrada_invalida', 'gpBioDiferenca pede mistura, com pBio e pBioObrig', n);
  }
  const q = noFormato(quantidade, QUANTIDADE, 'quantidade', 'quantidade com até 11 inteiros e 4 casas', n);
  const bio = percentInput(m.mistura.pBio, 'mistura.pBio', n);
  const obrig = percentInput(m.mistura.pBioObrig, 'mistura.pBioObrig', n);
  const dif = sentido === 'acima' ? bio.sub(obrig) : obrig.sub(bio);
  if (dif.isNegative() || dif.isZero()) {
    fail(
      'entrada_invalida',
      `cClassTrib ${classTrib.codigo} é para mistura ${sentido} da obrigatória: pBio ${bio}, pBioObrig ${obrig}`,
      n,
    );
  }
  const resto = Decimal.HUNDRED.sub(obrig);
  if (resto.isZero()) fail('entrada_invalida', 'mistura.pBioObrig tem de ser menor que 100', n);
  return q.mul(dif).div(resto).setScale(4, 'HALF_EVEN');
}

/** `gMono` (W58 a W59d): soma os valores dos itens. `undefined` sem item monofásico. */
export function totalMonofasico(grupos: readonly (GIBSCBSMono | undefined)[]): GMono | undefined {
  const itens = grupos.filter((g) => g !== undefined);
  if (itens.length === 0) return undefined;
  const soma = (campo: string): string => dinheiro(sum(itens.map((g) => valorMonofasico(g, campo))));
  return {
    vIBSMono: soma('vIBSMono'),
    vCBSMono: soma('vCBSMono'),
    vIBSMonoReten: soma('vIBSMonoReten'),
    vCBSMonoReten: soma('vCBSMonoReten'),
    vIBSMonoRet: soma('vIBSMonoRet'),
    vCBSMonoRet: soma('vCBSMonoRet'),
  };
}

/** Valor de um campo do grupo do item, na forma em que ele estiver; zero sem o campo. */
export function valorMonofasico(g: GIBSCBSMono, campo: string): Decimal {
  for (const forma of [g.gIBSMonoAdRem, g.gIBSMonoAdValorem, g.gCBSMonoAdRem, g.gCBSMonoAdValorem])
    for (const grupo of Object.values((forma ?? {}) as Grupos)) {
      const v = grupo?.[campo];
      if (v !== undefined) return Decimal.isDecimalText(v) ? Decimal.parse(v) : Decimal.ZERO;
    }
  return Decimal.ZERO;
}
