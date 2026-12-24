/**
 * Eventos da reforma tributária na NF-e (NT 2026.011 v1.00) além do crédito presumido: previsão de entrega (112150,
 * seção 2.8), aceite da nota de crédito (211128, seção 2.15), imobilização de item (211130, seção 2.16), quitação
 * integral (112110, seção 2.3) e cancelamento de evento (110001, seção 2.32). Também os que levam valores por item: importação não convertida em isenção (112120,
 * 2.4), fornecimento não realizado (112140, 2.7) e pedidos de crédito de combustível (211140, 2.18) e do que depende da
 * atividade de quem compra (211150, 2.20). Aqui só se monta o `detEvento`. Quem assina e envia é o
 * cliente, e quem registra é a SVRS, seja qual for a UF.
 */

import { ErroDeValidacao, formatarVerProc } from '@sinete/core';
import { ehDataIso } from '@sinete/ibs-cbs-dados';
import type { TEvento_infEvento_detEvento as DetAceite } from '@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d';
import type { TEvento_infEvento_detEvento as DetCancelamento } from '@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d';
import type { TEvento_infEvento_detEvento as DetAtividade } from '@sinete/schemas/nfe/evento-credito-atividade/PL_010d';
import type { TEvento_infEvento_detEvento as DetCombustivel } from '@sinete/schemas/nfe/evento-credito-combustivel/PL_010d';
import type { TEvento_infEvento_detEvento as DetNaoFornecido } from '@sinete/schemas/nfe/evento-fornecimento-nao-realizado/PL_010d';
import type { TEvento_infEvento_detEvento as DetImobilizacao } from '@sinete/schemas/nfe/evento-imobilizacao/PL_010d';
import type { TEvento_infEvento_detEvento as DetNaoIsenta } from '@sinete/schemas/nfe/evento-importacao-nao-isenta/PL_010d';
import type { TEvento_infEvento_detEvento as DetPerdaAdquirente } from '@sinete/schemas/nfe/evento-perda-transporte-adquirente/PL_010d';
import type { TEvento_infEvento_detEvento as DetPerdaFornecedor } from '@sinete/schemas/nfe/evento-perda-transporte-fornecedor/PL_010d';
import type { TEvento_infEvento_detEvento as DetPrevisao } from '@sinete/schemas/nfe/evento-previsao-entrega/PL_010d';
import type { TEvento_infEvento_detEvento as DetQuitacao } from '@sinete/schemas/nfe/evento-quitacao/PL_010d';
import type { TEvento_infEvento_detEvento as DetSucessaoCbs } from '@sinete/schemas/nfe/evento-sucessao-cbs/PL_010d';
import type { TEvento_infEvento_detEvento as DetSucessaoIbs } from '@sinete/schemas/nfe/evento-sucessao-ibs/PL_010d';
import type { ChaveAcesso } from '@sinete/validators';
import eventosRtc from '../data/eventos-rtc.json' with { type: 'json' };
import type { DecimalInput } from '../decimal.ts';
import { Decimal } from '../decimal.ts';
import type { FormatoDecimal } from '../format.ts';
import { D1104, D1302, formatarDecimal, problemaDeFormato } from '../format.ts';
import { Issues } from '../issues.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';

const MAXIMO_DE_ITENS = 990;

/** `anoEmProducao` é o ano do evento quando ele vai para produção. Em homologação a P01-01 não se aplica. */
export function detQuitacao(
  p: { readonly tpAutor: '1' | '2'; readonly verAplic?: string },
  c: ChaveAcesso,
  cOrgaoAutor: string,
  anoEmProducao: number | undefined,
): DetQuitacao {
  const issues = new Issues();
  exigirModelo55(c, '112110', issues);
  const { ano } = eventosRtc.primeiroAnoEmProducao['112110'];
  if (anoEmProducao !== undefined && anoEmProducao < ano)
    issues.add(
      'ambiente',
      'combinacao_invalida',
      `em produção, o evento 112110 só existe a partir de ${ano} (P01-01, rejeição 1354)`,
    );
  if (p.tpAutor !== '1' && p.tpAutor !== '2')
    issues.add('tpAutor', 'campo_invalido', 'informe 1 (emitente, nota de saída) ou 2 (destinatário, nota de entrada)');
  recusar(issues, 'informação de quitação inválida');
  return {
    versao: '1.00',
    descEvento: 'Informação de efetivo pagamento integral para liberar crédito presumido do adquirente',
    cOrgaoAutor: cOrgaoAutor as DetQuitacao['cOrgaoAutor'],
    tpAutor: p.tpAutor,
    verAplic: p.verAplic ?? verAplicPadrao(),
    indQuitacao: '1',
  };
}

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

/** Item da NF-e de importação em que a suspensão não virou isenção (evento 112120). */
export interface ItemNaoIsento {
  readonly nItem: number;
  /** IBS da quantidade que não atendeu às condições. */
  readonly vIBS: DecimalInput;
  /** CBS da quantidade que não atendeu às condições. */
  readonly vCBS: DecimalInput;
  /** Quantidade que não atendeu às condições, com até 4 casas. */
  readonly qtde: DecimalInput;
  readonly unidade: string;
}

/** Item da nota de débito de pagamento antecipado que não foi fornecido (evento 112140). */
export interface ItemNaoFornecido {
  readonly nItem: number;
  /** IBS da nota de débito relativo à quantidade não fornecida. */
  readonly vIBS: DecimalInput;
  /** CBS da nota de débito relativa à quantidade não fornecida. */
  readonly vCBS: DecimalInput;
  readonly qNaoFornecida: DecimalInput;
  readonly uNaoFornecida: string;
}

/** Combustível da nota de compra consumido na atividade de quem comprou (evento 211140). */
export interface ItemDeCombustivelConsumido {
  readonly nItem: number;
  /** IBS relativo ao consumo. Zero até o fim de 2028 (P25-10, rejeição 1357). */
  readonly vIBS: DecimalInput;
  readonly vCBS: DecimalInput;
  readonly qComb: DecimalInput;
  readonly uComb: string;
}

/** Crédito de um item cuja apropriação depende da atividade de quem comprou (evento 211150). */
export interface ItemDoCreditoDaAtividade {
  readonly nItem: number;
  readonly vCredIBS: DecimalInput;
  readonly vCredCBS: DecimalInput;
}

/** Item perdido, roubado, furtado ou perecido no transporte (eventos 112130 e 211124). */
export interface ItemPerdido {
  readonly nItem: number;
  /** IBS da nota relativo à quantidade perdida. */
  readonly vIBS: DecimalInput;
  /** CBS da nota relativa à quantidade perdida. */
  readonly vCBS: DecimalInput;
  /** Quantidade perdida, com até 4 casas. */
  readonly qPerecimento: DecimalInput;
  readonly uPerecimento: string;
}

/** Item perdido no transporte contratado por quem vende (evento 112130). */
export interface ItemPerdidoPeloFornecedor extends ItemPerdido {
  /** Crédito das compras deste item, a estornar, relativo à quantidade perdida. Zero quando não houve crédito. */
  readonly gEstornoCred: { readonly vIBS: DecimalInput; readonly vCBS: DecimalInput };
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

/** Valores e quantidade de um item, com o nome do campo no pedido. */
interface LeitorDoItem {
  valor(campo: string, v: DecimalInput | undefined): string;
  quantidade(campo: string, v: DecimalInput): string;
  unidade(campo: string, v: string): string;
}

/** Monta os itens de um evento (P23 e P24): de 1 a 990, sem repetir o número. */
function itensDoEvento<I extends { readonly nItem: number }, G>(
  itens: readonly I[],
  issues: Issues,
  grupo: (i: I, ler: LeitorDoItem) => G,
): (G & { nItem: string })[] {
  if (itens.length === 0 || itens.length > MAXIMO_DE_ITENS)
    issues.add('itens', 'itens_limite', 'o evento leva de 1 a 990 itens (P23)');
  const vistos = new Set<number>();
  return itens.map((i, n) => {
    const caminho = `itens[${n}]`;
    const decimal = (campo: string, v: DecimalInput | undefined, formato: FormatoDecimal): Decimal | undefined => {
      const d = v === undefined ? undefined : Decimal.tryOf(v);
      const problema = d === undefined ? 'número decimal inválido' : problemaDeFormato(d, formato);
      if (problema === undefined) return d;
      issues.add(`${caminho}.${campo}`, 'decimal_invalido', `${problema} (${formato.nome})`);
      return undefined;
    };
    if (!Number.isInteger(i.nItem) || i.nItem < 1 || i.nItem > MAXIMO_DE_ITENS)
      issues.add(`${caminho}.nItem`, 'campo_invalido', 'número do item da NF-e, de 1 a 990 (P24)');
    else if (vistos.has(i.nItem)) issues.add(`${caminho}.nItem`, 'campo_invalido', `item ${i.nItem} repetido (P24-05)`);
    vistos.add(i.nItem);
    const g = grupo(i, {
      valor(campo: string, v: DecimalInput | undefined): string {
        const d = decimal(campo, v, D1302);
        return d === undefined ? '' : formatarDecimal(d, D1302);
      },
      quantidade(campo: string, v: DecimalInput): string {
        const d = decimal(campo, v, D1104);
        if (d?.isZero()) issues.add(`${caminho}.${campo}`, 'campo_invalido', 'a quantidade é maior que zero (P28)');
        return d === undefined ? '' : formatarDecimal(d, D1104);
      },
      unidade(campo: string, v: string): string {
        if (v.trim() === '' || v.length > 6)
          issues.add(`${caminho}.${campo}`, 'campo_invalido', 'unidade de 1 a 6 caracteres (P29)');
        return v;
      },
    });
    return { nItem: String(i.nItem), ...g };
  });
}

interface PerdaDoItem {
  vIBS: string;
  vCBS: string;
  gControleEstoque: { qPerecimento: string; uPerecimento: string };
}

interface PedidoPorItem<I> {
  readonly itens: readonly I[];
  readonly verAplic?: string;
}

export function detImobilizacao(
  p: PedidoPorItem<ItemImobilizado>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetImobilizacao {
  const issues = new Issues();
  exigirModelo55(c, '211130', issues);
  const gImobilizacao = itensDoEvento(p.itens, issues, (i, ler) => ({
    vIBS: ler.valor('vIBS', i.vIBS),
    vCBS: ler.valor('vCBS', i.vCBS),
    gControleEstoque: {
      qImobilizado: ler.quantidade('qImobilizado', i.qImobilizado),
      uImobilizado: ler.unidade('uImobilizado', i.uImobilizado),
    },
  }));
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

export function detImportacaoNaoIsenta(
  p: PedidoPorItem<ItemNaoIsento>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetNaoIsenta {
  const issues = new Issues();
  exigirModelo55(c, '112120', issues);
  const gConsumo = itensDoEvento(p.itens, issues, (i, ler) => ({
    vIBS: ler.valor('vIBS', i.vIBS),
    vCBS: ler.valor('vCBS', i.vCBS),
    gControleEstoque: { qtde: ler.quantidade('qtde', i.qtde), unidade: ler.unidade('unidade', i.unidade) },
  }));
  recusar(issues, 'importação não convertida em isenção inválida');
  return {
    versao: '1.00',
    descEvento: 'Importação em ALC/ZFM não convertida em isenção',
    cOrgaoAutor: cOrgaoAutor as DetNaoIsenta['cOrgaoAutor'],
    tpAutor: '1',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gConsumo,
  };
}

export function detFornecimentoNaoRealizado(
  p: PedidoPorItem<ItemNaoFornecido>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetNaoFornecido {
  const issues = new Issues();
  exigirModelo55(c, '112140', issues);
  const gItemNaoFornecido = itensDoEvento(p.itens, issues, (i, ler) => ({
    vIBS: ler.valor('vIBS', i.vIBS),
    vCBS: ler.valor('vCBS', i.vCBS),
    gControleEstoque: {
      qNaoFornecida: ler.quantidade('qNaoFornecida', i.qNaoFornecida),
      uNaoFornecida: ler.unidade('uNaoFornecida', i.uNaoFornecida),
    },
  }));
  recusar(issues, 'fornecimento não realizado inválido');
  return {
    versao: '1.00',
    descEvento: 'Fornecimento não realizado com pagamento antecipado',
    cOrgaoAutor: cOrgaoAutor as DetNaoFornecido['cOrgaoAutor'],
    tpAutor: '1',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gItemNaoFornecido,
  };
}

export function detCreditoCombustivel(
  p: PedidoPorItem<ItemDeCombustivelConsumido>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetCombustivel {
  const issues = new Issues();
  exigirModelo55(c, '211140', issues);
  const gConsumoComb = itensDoEvento(p.itens, issues, (i, ler) => ({
    vIBS: ler.valor('vIBS', i.vIBS),
    vCBS: ler.valor('vCBS', i.vCBS),
    gControleEstoque: { qComb: ler.quantidade('qComb', i.qComb), uComb: ler.unidade('uComb', i.uComb) },
  }));
  recusar(issues, 'pedido de crédito de combustível inválido');
  return {
    versao: '1.00',
    descEvento: 'Solicitação de Apropriação de Crédito de Combustível',
    cOrgaoAutor: cOrgaoAutor as DetCombustivel['cOrgaoAutor'],
    tpAutor: '2',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gConsumoComb,
  };
}

/** Monta os itens da perda no transporte. O estorno do crédito das compras só existe no evento de quem vende. */
function grupoDaPerda(i: ItemPerdido, ler: LeitorDoItem): PerdaDoItem {
  return {
    vIBS: ler.valor('vIBS', i.vIBS),
    vCBS: ler.valor('vCBS', i.vCBS),
    gControleEstoque: {
      qPerecimento: ler.quantidade('qPerecimento', i.qPerecimento),
      uPerecimento: ler.unidade('uPerecimento', i.uPerecimento),
    },
  };
}

export function detPerdaDoFornecedor(
  p: PedidoPorItem<ItemPerdidoPeloFornecedor>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetPerdaFornecedor {
  const issues = new Issues();
  exigirModelo55(c, '112130', issues);
  const gPerecimento = itensDoEvento(p.itens, issues, (i, ler) => {
    const { gControleEstoque, ...valores } = grupoDaPerda(i, ler);
    return {
      ...valores,
      gControleEstoque: {
        ...gControleEstoque,
        vIBS: ler.valor('gEstornoCred.vIBS', i.gEstornoCred?.vIBS),
        vCBS: ler.valor('gEstornoCred.vCBS', i.gEstornoCred?.vCBS),
      },
    };
  });
  recusar(issues, 'perda no transporte inválida');
  return {
    versao: '1.00',
    descEvento: 'Perecimento, perda, roubo ou furto durante o transporte contratado pelo fornecedor',
    cOrgaoAutor: cOrgaoAutor as DetPerdaFornecedor['cOrgaoAutor'],
    tpAutor: '1',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gPerecimento,
  };
}

export function detPerdaDoAdquirente(
  p: PedidoPorItem<ItemPerdido>,
  c: ChaveAcesso,
  cOrgaoAutor: string,
): DetPerdaAdquirente {
  const issues = new Issues();
  exigirModelo55(c, '211124', issues);
  const gPerecimento = itensDoEvento(p.itens, issues, grupoDaPerda);
  recusar(issues, 'perda no transporte inválida');
  return {
    versao: '1.00',
    descEvento: 'Perecimento, perda, roubo ou furto durante o transporte contratado pelo adquirente',
    cOrgaoAutor: cOrgaoAutor as DetPerdaAdquirente['cOrgaoAutor'],
    tpAutor: '2',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gPerecimento,
  };
}

/** Os dois eventos da sucessão só mudam no tributo do texto. */
export function detRespostaDaSucessao<D extends DetSucessaoIbs | DetSucessaoCbs>(
  p: { readonly aceita: boolean; readonly verAplic?: string },
  c: ChaveAcesso,
  tpEvento: '212110' | '212120',
  cOrgaoAutor: string,
): D {
  const issues = new Issues();
  exigirModelo55(c, tpEvento, issues);
  // Sem o tipo, um valor ausente viraria recusa da transferência.
  if (typeof p.aceita !== 'boolean')
    issues.add('aceita', 'campo_obrigatorio', 'informe true (aceite) ou false (não aceite)');
  recusar(issues, 'resposta à transferência de crédito inválida');
  return {
    versao: '1.00',
    descEvento: `Manifestação sobre Pedido de Transferência de Crédito de ${tpEvento === '212110' ? 'IBS' : 'CBS'} em Operações de Sucessão`,
    cOrgaoAutor,
    tpAutor: '8',
    verAplic: p.verAplic ?? verAplicPadrao(),
    indAceitacao: p.aceita ? '1' : '0',
  } as D;
}

/** Vale também para a NFC-e: a NT não tem a P12-10 neste evento. */
export function detCreditoAtividade(p: PedidoPorItem<ItemDoCreditoDaAtividade>, cOrgaoAutor: string): DetAtividade {
  const issues = new Issues();
  const gCredito = itensDoEvento(p.itens, issues, (i, ler) => ({
    vCredIBS: ler.valor('vCredIBS', i.vCredIBS),
    vCredCBS: ler.valor('vCredCBS', i.vCredCBS),
  }));
  recusar(issues, 'pedido de crédito inválido');
  return {
    versao: '1.00',
    descEvento: 'Solicitação de Apropriação de Crédito para bens e serviços que dependem de atividade do adquirente',
    cOrgaoAutor: cOrgaoAutor as DetAtividade['cOrgaoAutor'],
    tpAutor: '2',
    verAplic: p.verAplic ?? verAplicPadrao(),
    gCredito,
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
