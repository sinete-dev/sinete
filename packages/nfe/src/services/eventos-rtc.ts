/**
 * Eventos da reforma tributária na NF-e (NT 2026.011 v1.00) além do crédito presumido: previsão de entrega (112150,
 * seção 2.8), aceite da nota de crédito (211128, seção 2.15), imobilização de item (211130, seção 2.16) e cancelamento
 * de evento (110001, seção 2.32). Aqui só se monta o `detEvento`. Quem assina e envia é o
 * cliente, e quem registra é a SVRS, seja qual for a UF.
 */

import { ErroDeValidacao, formatarVerProc } from '@sinete/core';
import { ehDataIso } from '@sinete/ibs-cbs-dados';
import type { TEvento_infEvento_detEvento as DetAceite } from '@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d';
import type { TEvento_infEvento_detEvento as DetCancelamento } from '@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d';
import type { TEvento_infEvento_detEvento as DetImobilizacao } from '@sinete/schemas/nfe/evento-imobilizacao/PL_010d';
import type { TEvento_infEvento_detEvento as DetPrevisao } from '@sinete/schemas/nfe/evento-previsao-entrega/PL_010d';
import type { ChaveAcesso } from '@sinete/validators';
import type { DecimalInput } from '../decimal.ts';
import { Decimal } from '../decimal.ts';
import type { FormatoDecimal } from '../format.ts';
import { D1104, D1302, formatarDecimal, problemaDeFormato } from '../format.ts';
import { Issues } from '../issues.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';

const MAXIMO_DE_ITENS = 990;

/** Item da NF-e de compra que passou ao ativo imobilizado. */
export interface ItemImobilizado {
  /** Número do item na NF-e referenciada (`det/@nItem`). */
  readonly nItem: number;
  /** IBS relativo à parte imobilizada. */
  readonly vIBS: DecimalInput;
  /** CBS relativa à parte imobilizada. */
  readonly vCBS: DecimalInput;
  /** Quantidade imobilizada, com até 4 casas. */
  readonly qImobilizado: DecimalInput;
  /** Unidade de `qImobilizado`, de 1 a 6 caracteres. */
  readonly uImobilizado: string;
}

/**
 * Eventos que o 110001 cancela na SVRS e cujo autor é uma empresa (P23-10). Ficam de fora o 211122, que é do Ambiente
 * Nacional, o 110300, da NT 2026.006, e os do Fisco.
 */
export type EventoCancelavel =
  | '112120'
  | '112124'
  | '112130'
  | '112140'
  | '112160'
  | '211124'
  | '211130'
  | '211158'
  | '211170'
  | '211190';

const CANCELAVEIS: ReadonlySet<string> = new Set<EventoCancelavel>([
  '112120',
  '112124',
  '112130',
  '112140',
  '112160',
  '211124',
  '211130',
  '211158',
  '211170',
  '211190',
]);

const verAplicPadrao = (): string => formatarVerProc('sinete', VERSAO_PACOTE);

function recusar(issues: Issues, mensagem: string): void {
  if (!issues.empty) throw new ErroDeValidacao(mensagem, issues.classificadas);
}

/** P12-10 dos eventos da NT 2026.011: só existem para o modelo 55. */
function exigirModelo55(c: ChaveAcesso, tpEvento: string, issues: Issues): void {
  if (c.mod !== '55')
    issues.add('chave', 'modelo_nao_suportado', `o evento ${tpEvento} só existe para a NF-e, modelo 55 (rejeição 491)`);
}

export function detImobilizacao(
  p: { readonly itens: readonly ItemImobilizado[]; readonly verAplic?: string },
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetImobilizacao {
  const issues = new Issues();
  exigirModelo55(c, '211130', issues);
  if (p.itens.length === 0 || p.itens.length > MAXIMO_DE_ITENS)
    issues.add('itens', 'itens_limite', 'o evento leva de 1 a 990 itens (P23)');
  const vistos = new Set<number>();
  const gImobilizacao = p.itens.map((i, n) => {
    const caminho = `itens[${n}]`;
    const decimal = (campo: 'vIBS' | 'vCBS' | 'qImobilizado', formato: FormatoDecimal): string => {
      const d = Decimal.tryOf(i[campo]);
      const problema = d === undefined ? 'número decimal inválido' : problemaDeFormato(d, formato);
      if (d === undefined || problema !== undefined) {
        issues.add(`${caminho}.${campo}`, 'decimal_invalido', `${problema} (${formato.nome})`);
        return '';
      }
      if (campo === 'qImobilizado' && d.isZero())
        issues.add(`${caminho}.${campo}`, 'campo_invalido', 'a quantidade imobilizada é maior que zero');
      return formatarDecimal(d, formato);
    };
    if (!Number.isInteger(i.nItem) || i.nItem < 1 || i.nItem > MAXIMO_DE_ITENS)
      issues.add(`${caminho}.nItem`, 'campo_invalido', 'número do item da NF-e, de 1 a 990 (P24)');
    else if (vistos.has(i.nItem)) issues.add(`${caminho}.nItem`, 'campo_invalido', `item ${i.nItem} repetido (P24-05)`);
    vistos.add(i.nItem);
    if (i.uImobilizado.trim() === '' || i.uImobilizado.length > 6)
      issues.add(`${caminho}.uImobilizado`, 'campo_invalido', 'unidade de 1 a 6 caracteres (P29)');
    return {
      nItem: String(i.nItem),
      vIBS: decimal('vIBS', D1302),
      vCBS: decimal('vCBS', D1302),
      gControleEstoque: { qImobilizado: decimal('qImobilizado', D1104), uImobilizado: i.uImobilizado },
    };
  });
  recusar(issues, 'imobilização de item inválida');
  return {
    versao: '1.00',
    descEvento: 'Imobilização de Item',
    cOrgaoAutor: cOrgaoAutor as DetImobilizacao['cOrgaoAutor'],
    tpAutor: '2',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gImobilizacao,
  };
}

export function detCancelamentoDeEvento(
  p: { readonly tpEvento: EventoCancelavel; readonly nProt: string; readonly verAplic?: string },
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetCancelamento {
  const issues = new Issues();
  exigirModelo55(c, '110001', issues);
  if (!CANCELAVEIS.has(p.tpEvento))
    issues.add('tpEvento', 'campo_invalido', `o evento ${p.tpEvento} não se cancela pelo 110001 na SVRS (P23-10)`);
  if (!/^(\d{15}|\d{17})$/.test(p.nProt))
    issues.add('nProt', 'campo_invalido', 'protocolo do evento a cancelar, com 15 ou 17 algarismos (P24)');
  recusar(issues, 'cancelamento de evento inválido');
  return {
    versao: '1.00',
    // O texto é o do XSD. A tabela da NT traz "Evento de Cancelamento", que o schema recusa.
    descEvento: 'Cancelamento de Evento',
    cOrgaoAutor: cOrgaoAutor as DetCancelamento['cOrgaoAutor'],
    verAplic: p.verAplic ?? verAplicPadrao(),
    tpEventoAut: p.tpEvento,
    nProtEvento: p.nProt,
  };
}

/** O mês `meses` depois de `AAAA-MM`. */
function mesDepois(anoMes: string, meses: number): string {
  const n = Number(anoMes.slice(0, 4)) * 12 + Number(anoMes.slice(5, 7)) - 1 + meses;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
}

export function detPrevisaoEntrega(
  p: { readonly dPrevEntrega: string; readonly verAplic?: string },
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetPrevisao {
  const issues = new Issues();
  exigirModelo55(c, '112150', issues);
  if (!ehDataIso(p.dPrevEntrega))
    issues.add('dPrevEntrega', 'campo_invalido', 'data da previsão de entrega, no formato AAAA-MM-DD (P23)');
  else {
    // As regras contam do dia da emissão. A chave só dá o mês, então aqui só se recusa o que passa dele com certeza.
    const emissao = `20${c.aamm.slice(0, 2)}-${c.aamm.slice(2)}`;
    const mes = p.dPrevEntrega.slice(0, 7);
    if (mes < emissao)
      issues.add('dPrevEntrega', 'campo_invalido', 'a previsão antecede a emissão da nota (2P23-20, rejeição 1155)');
    if (mes > mesDepois(emissao, 3))
      issues.add('dPrevEntrega', 'campo_invalido', 'a previsão passa de 3 meses da emissão (2P23-10, rejeição 1154)');
  }
  recusar(issues, 'previsão de entrega inválida');
  return {
    versao: '1.00',
    descEvento: 'Atualização da Data de Previsão de Entrega',
    cOrgaoAutor: cOrgaoAutor as DetPrevisao['cOrgaoAutor'],
    tpAutor: '1',
    verAplic: p.verAplic ?? verAplicPadrao(),
    dPrevEntrega: p.dPrevEntrega,
  };
}

export function detAceiteNotaCredito(
  p: { readonly aceita: boolean; readonly verAplic?: string },
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetAceite {
  const issues = new Issues();
  exigirModelo55(c, '211128', issues);
  // Sem o tipo, um valor ausente viraria recusa do débito.
  if (typeof p.aceita !== 'boolean')
    issues.add('aceita', 'campo_obrigatorio', 'informe true (aceite) ou false (não aceite)');
  recusar(issues, 'aceite de nota de crédito inválido');
  return {
    versao: '1.00',
    descEvento: 'Aceite de débito na apuração por emissão de nota de crédito',
    cOrgaoAutor: cOrgaoAutor as DetAceite['cOrgaoAutor'],
    tpAutor: '2',
    verAplic: p.verAplic ?? verAplicPadrao(),
    indAceitacao: p.aceita ? '1' : '0',
  };
}
