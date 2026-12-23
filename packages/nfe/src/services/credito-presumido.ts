/**
 * Solicitação de apropriação de crédito presumido do IBS e da CBS (tpEvento 211110, NT 2026.011 v1.00, seção 2.10): o
 * `detEvento` a partir do pedido, com os valores calculados. Quem assina e envia é o `solicitarCreditoPresumido` do
 * cliente, e quem registra é a SVRS, seja qual for a UF.
 *
 * A NT traz também a declaração de pagamento ao fornecedor (`xDecPag`, P33), que ainda não está no XSD publicado
 * (produção em 05/04/2027). O sinete não a escreve: o schema recusaria o evento (rejeição 493).
 */

import { ErroDeValidacao, formatarVerProc } from '@sinete/core';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import type { TEvento_infEvento_detEvento as DetCreditoPresumido } from '@sinete/schemas/nfe/evento-credito-presumido/PL_010d';
import type { ChaveAcesso } from '@sinete/validators';
import arredondamento from '../data/arredondamento.json' with { type: 'json' };
import type { DecimalInput, RoundingMode } from '../decimal.ts';
import { Decimal } from '../decimal.ts';
import type { FormatoDecimal } from '../format.ts';
import { D0302A04, D1302, formatarDecimal, problemaDeFormato } from '../format.ts';
import { Issues } from '../issues.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';

/** P23: até 990 itens num evento. */
const MAXIMO_DE_ITENS = 990;
const MODO = arredondamento.familias.ibsCbs.modo as RoundingMode;

/** Percentual do crédito de um tributo. O valor é calculado: `vBCCredPres` vezes o percentual. */
export interface PercentualDoCreditoSolicitado {
  readonly pCredPres: DecimalInput;
}

/** Crédito presumido pedido para um item da NF-e. */
export interface ItemDoCreditoPresumido {
  /** Número do item na NF-e referenciada (`det/@nItem`). */
  readonly nItem: number;
  /** Código da tabela `cCredPres`. */
  readonly cCredPres: string;
  readonly vBCCredPres: DecimalInput;
  /** Obrigatório ou vedado conforme o código. */
  readonly gIBSCredPres?: PercentualDoCreditoSolicitado;
  /** Obrigatório ou vedado conforme o código. */
  readonly gCBSCredPres?: PercentualDoCreditoSolicitado;
}

function item(i: ItemDoCreditoPresumido, p: string, issues: Issues): DetCreditoPresumido['gCredPresOper'][number] {
  const decimal = (valor: DecimalInput, caminho: string, formato: FormatoDecimal): Decimal => {
    const d = Decimal.tryOf(valor);
    const problema = d === undefined ? 'número decimal inválido' : problemaDeFormato(d, formato);
    if (problema !== undefined) issues.add(caminho, 'decimal_invalido', `${problema} (${formato.nome})`);
    return d ?? Decimal.ZERO;
  };
  if (!Number.isInteger(i.nItem) || i.nItem < 1 || i.nItem > MAXIMO_DE_ITENS)
    issues.add(`${p}.nItem`, 'campo_invalido', 'número do item da NF-e, de 1 a 990 (P24)');
  if (!/^\d{1,2}$/.test(i.cCredPres))
    issues.add(`${p}.cCredPres`, 'campo_invalido', 'código do crédito presumido com 2 dígitos, da tabela cCredPres');
  const base = decimal(i.vBCCredPres, `${p}.vBCCredPres`, D1302);
  const tributo = (k: 'gIBSCredPres' | 'gCBSCredPres'): { pCredPres: string; vCredPres: string } | undefined => {
    const t = i[k];
    if (t === undefined) return undefined;
    const pct = decimal(t.pCredPres, `${p}.${k}.pCredPres`, D0302A04);
    // P29-10 e P32-10 (rejeições 1358 e 1359): o valor é a base vezes o percentual.
    const valor = base.times(pct).dividedBy(100, 2, MODO);
    return { pCredPres: formatarDecimal(pct, D0302A04), vCredPres: formatarDecimal(valor, D1302) };
  };
  const ibs = tributo('gIBSCredPres');
  const cbs = tributo('gCBSCredPres');
  if (ibs === undefined && cbs === undefined)
    issues.add(
      p,
      'campo_obrigatorio',
      'informe o percentual do IBS (gIBSCredPres), o da CBS (gCBSCredPres) ou os dois',
    );
  return {
    nItem: String(i.nItem),
    vBCCredPres: formatarDecimal(base, D1302),
    cCredPres: i.cCredPres.padStart(2, '0'),
    ...(ibs === undefined ? {} : { gIBSCredPres: ibs }),
    ...(cbs === undefined ? {} : { gCBSCredPres: cbs }),
  };
}

/** Confere o item com a tabela `cCredPres` no mês de emissão da nota. */
function conferirTabela(
  i: ItemDoCreditoPresumido,
  p: string,
  c: ChaveAcesso,
  dados: DatasetIbsCbs,
  issues: Issues,
): void {
  if (!/^\d{1,2}$/.test(i.cCredPres)) return;
  const linha = dados.em(`20${c.aamm.slice(0, 2)}-${c.aamm.slice(2)}-01`).credPres(Number(i.cCredPres));
  if (linha === undefined) {
    issues.add(`${p}.cCredPres`, 'campo_invalido', `cCredPres ${i.cCredPres} inexistente (P25a-10, rejeição 1055)`);
    return;
  }
  if (!linha.registro.viaEvento) {
    issues.add(
      `${p}.cCredPres`,
      'combinacao_invalida',
      `a tabela cCredPres só admite o código ${i.cCredPres} na própria nota, e não por evento`,
    );
    return;
  }
  if (!linha.registro.modelos.includes(55)) {
    issues.add(
      `${p}.cCredPres`,
      'combinacao_invalida',
      `a tabela cCredPres não admite o código ${i.cCredPres} na NF-e, modelo 55`,
    );
    return;
  }
  if (!linha.ibs && !linha.cbs) {
    issues.add(
      `${p}.cCredPres`,
      'combinacao_invalida',
      `o cCredPres ${i.cCredPres} não estava em vigor no mês de emissão da nota, nem para o IBS nem para a CBS`,
    );
    return;
  }
  for (const [k, vigente, vedado, falta] of [
    ['gIBSCredPres', linha.ibs, 'P26-10, rejeição 1053', 'P26-20, rejeição 1054'],
    ['gCBSCredPres', linha.cbs, 'P30-10, rejeição 1050', 'P30-20, rejeição 1058'],
  ] as const) {
    const indicador = linha.registro.grupos[k];
    if (indicador === 'vedado' && i[k] !== undefined)
      issues.add(`${p}.${k}`, 'grupo_vedado', `o cCredPres ${i.cCredPres} não admite ${k} (${vedado})`);
    // A regra olha só o indicador. Fora da vigência do tributo a tabela e a regra se contradizem, e quem decide é a SEFAZ.
    if (indicador === 'obrigatorio' && vigente && i[k] === undefined)
      issues.add(`${p}.${k}`, 'campo_obrigatorio', `o cCredPres ${i.cCredPres} exige ${k} (${falta})`);
  }
}

/** Monta o `detEvento`; o que está errado no pedido sai junto, num `ErroDeValidacao`. */
export function detCreditoPresumido(
  p: {
    readonly itens: readonly ItemDoCreditoPresumido[];
    readonly tpAutor: '1' | '2';
    readonly verAplic?: string;
    readonly dataset?: DatasetIbsCbs;
  },
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetCreditoPresumido {
  const issues = new Issues();
  if (c.mod !== '55')
    issues.add(
      'chave',
      'modelo_nao_suportado',
      'o evento 211110 só existe para a NF-e, modelo 55 (P12-10, rejeição 491)',
    );
  if (p.tpAutor !== '1' && p.tpAutor !== '2')
    issues.add('tpAutor', 'campo_invalido', 'autor do evento: 1 emitente ou 2 destinatário (P21)');
  if (p.itens.length === 0 || p.itens.length > MAXIMO_DE_ITENS)
    issues.add('itens', 'itens_limite', 'o evento leva de 1 a 990 itens (P23)');
  const vistos = new Set<number>();
  const gCredPresOper = p.itens.map((i, n) => {
    const caminho = `itens[${n}]`;
    if (vistos.has(i.nItem)) issues.add(`${caminho}.nItem`, 'campo_invalido', `item ${i.nItem} repetido (P24-05)`);
    vistos.add(i.nItem);
    if (p.dataset !== undefined) conferirTabela(i, caminho, c, p.dataset, issues);
    return item(i, caminho, issues);
  });
  if (issues.list.length > 0)
    throw new ErroDeValidacao('solicitação de crédito presumido inválida', issues.classificadas);
  return {
    versao: '1.00',
    descEvento: 'Solicitação de Apropriação de crédito presumido',
    cOrgaoAutor: cOrgaoAutor as DetCreditoPresumido['cOrgaoAutor'],
    tpAutor: p.tpAutor,
    verAplic: p.verAplic ?? formatarVerProc('sinete', VERSAO_PACOTE),
    gCredPresOper,
  };
}
