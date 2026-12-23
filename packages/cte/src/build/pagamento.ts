/**
 * Pagamento antecipado (`tpPagAnt` e `gPagAntecipado`, NT 2026.002, item 7), com o ICMS previsto dele, e o CT-e de multa e
 * juros (`gMultaJuros`, NT 2026.004, item 2). O que depende do CT-e referenciado só a SEFAZ confere.
 */

import regras from '../data/regras.json' with { type: 'json' };
import type { DadosComunsCte, Icms } from '../model.ts';
import type { Abertura } from './comum.ts';
import type { Ctx, Obj } from './contexto.ts';
import { clean, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao, TipoDeChave } from './documentos.ts';
import { conferirChave } from './documentos.ts';
import { mesmoEmitente } from './finalidade.ts';

const ANTECIPADO: TipoDeChave = {
  mod: ['57', '67'],
  nome: 'CT-e de pagamento antecipado',
  invalida: ['NT 2026.002', '1030'],
  repetida: ['NT 2026.002', '1046'],
};
const REFERENCIADO: Omit<TipoDeChave, 'mod'> = {
  nome: 'CT-e referenciado',
  invalida: ['NT 2026.004', '1073'],
  // Só há uma chave: a regra existe para o tipo e nunca é usada.
  repetida: ['NT 2026.004', '1073'],
};

type Entrada = Pick<DadosComunsCte, 'pagamentoAntecipado' | 'multaJuros'> & {
  readonly impostos: { readonly icms: Icms };
  readonly complementados?: unknown;
  readonly substituicao?: unknown;
};

/** O ICMS previsto só vai no CT-e do pagamento, e passa a ser exigido nele na data da NT em cada ambiente. */
function conferirPrevisto(ctx: Ctx, { pagamentoAntecipado: p, impostos }: Entrada, a: Abertura): void {
  const previsto = impostos.icms.vICMSPrevisto !== undefined;
  const caminho = 'impostos.icms.vICMSPrevisto';
  if (previsto && p?.tpPagAnt !== '1') {
    const [mensagem, cStat] = [
      'o ICMS previsto só vai no CT-e do pagamento antecipado',
      p === undefined ? '1051' : '1052',
    ];
    ctx.issues.regra(caminho, 'combinacao_invalida', mensagem, ['NT 2026.004', cStat]);
  }
  const desde = regras.icmsPrevisto.exigidoDesde[a.homologacao ? 'homologacao' : 'producao'];
  if (!previsto && p?.tpPagAnt === '1' && a.dhEmi.slice(0, 10) >= desde) {
    ctx.issues.regra(caminho, 'campo_obrigatorio', 'o CT-e do pagamento antecipado leva o ICMS previsto', [
      'NT 2026.004',
      '1053',
    ]);
  }
}

function montarAntecipado(ctx: Ctx, e: Entrada, a: Abertura, emissao: Emissao): Obj {
  const p = e.pagamentoAntecipado;
  if (p === undefined) return {};
  const chaves = lista((p as { readonly chaves?: readonly string[] }).chaves) ?? [];
  const regra = (mensagem: string, code: 'campo_obrigatorio' | 'combinacao_invalida', cStat: string): void =>
    ctx.issues.regra('pagamentoAntecipado.chaves', code, mensagem, ['NT 2026.002', cStat]);
  if (p.tpPagAnt !== '1' && p.tpPagAnt !== '3') {
    const mensagem = '1, o CT-e do pagamento antecipado, ou 3, o da prestação já paga';
    ctx.issues.add('pagamentoAntecipado.tpPagAnt', 'campo_invalido', mensagem);
    return {};
  }
  if (p.tpPagAnt === '1') {
    if (chaves.length > 0) regra('só a prestação já paga relaciona CT-e', 'combinacao_invalida', '1026');
    return { tpPagAnt: '1' };
  }
  const { maximo } = regras.pagamentoAntecipado;
  if (chaves.length === 0) regra('informe os CT-e do pagamento antecipado', 'campo_obrigatorio', '1027');
  if (chaves.length > maximo) {
    ctx.issues.add('pagamentoAntecipado.chaves', 'campo_invalido', `no máximo ${maximo} CT-e de pagamento antecipado`);
  }
  const { doc } = a.emitente;
  const emitente = numeroDoDocumento(doc)?.padStart(14, '0');
  // Do CNPJ, só a base.
  const digitos = doc !== undefined && 'CNPJ' in doc ? 8 : 14;
  const vistas = new Map<string, string>();
  const chDFePagAnt = chaves.map((c, n) => {
    const caminho = `pagamentoAntecipado.chaves[${n}]`;
    const lida = conferirChave(ctx, c, caminho, ANTECIPADO, vistas, emissao);
    if (!mesmoEmitente(lida.emitente?.slice(0, digitos), emitente?.slice(0, digitos), digitos)) {
      ctx.issues.regra(caminho, 'chave_invalida', 'o CT-e do pagamento antecipado é de outra empresa', [
        'NT 2026.002',
        '1020',
      ]);
    }
    return lida.chave;
  });
  return { tpPagAnt: '3', gPagAntecipado: { chDFePagAnt } };
}

function montarMultaJuros(ctx: Ctx, e: Entrada, a: Abertura, emissao: Emissao): Obj {
  if (e.multaJuros === undefined) return {};
  const caminho = 'multaJuros.chave';
  const tipo = { ...REFERENCIADO, mod: a.modelo };
  const lida = conferirChave(ctx, e.multaJuros.chave, caminho, tipo, new Map(), emissao);
  if (!mesmoEmitente(lida.emitente, numeroDoDocumento(a.emitente.doc))) {
    ctx.issues.regra(caminho, 'chave_invalida', 'o CT-e referenciado é de outro emitente', ['NT 2026.004', '1078']);
  }
  if (e.impostos.icms.CST !== '41') {
    const mensagem = 'o CT-e de multa e juros não é tributado pelo ICMS: informe a CST 41';
    ctx.issues.regra('impostos.icms.CST', 'combinacao_invalida', mensagem, ['NT 2026.004', '1072']);
  }
  if (e.complementados !== undefined || e.substituicao !== undefined) {
    ctx.issues.regra('multaJuros', 'combinacao_invalida', 'o CT-e de multa e juros é sempre normal', [
      'NT 2026.004',
      '1082',
    ]);
  }
  return { gMultaJuros: { chCTeRef: lida.chave } };
}

/** O que o pagamento antecipado e a multa e os juros põem no `ide`. */
export function montarPagamento(ctx: Ctx, e: Entrada, a: Abertura): Obj {
  const emissao: Emissao = { interestadual: false, mes: a.mes, repeteOutro: e.multaJuros !== undefined };
  conferirPrevisto(ctx, e, a);
  return clean({ ...montarAntecipado(ctx, e, a, emissao), ...montarMultaJuros(ctx, e, a, emissao) });
}
