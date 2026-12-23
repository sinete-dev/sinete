/** Finalidade do CT-e (`tpCTe`): os grupos do complementar e da substituição, com as regras que só dependem do documento. */

import regras from '../data/regras.json' with { type: 'json' };
import type { DadosCte, DadosCteComplementar, Emitente, Modal } from '../model.ts';
import type { ModeloCte } from './comum.ts';
import type { Ctx, Obj } from './contexto.ts';
import { lista } from './contexto.ts';
import type { Emissao, TipoDeChave } from './documentos.ts';
import { conferirChave } from './documentos.ts';

/** 0 normal; 1 complementar; 3 substituição. */
export type TpCTe = '0' | '1' | '3';
/** 5 Simplificado; 6 substituição do Simplificado. */
export type TpCTeSimplificado = '5' | '6';

const COMPLEMENTADO: Omit<TipoDeChave, 'mod'> = {
  nome: 'CT-e complementado',
  invalida: ['G161', '849'],
  repetida: ['G177', '907'],
};
const SUBSTITUIDO: Omit<TipoDeChave, 'mod'> = {
  nome: 'CT-e substituído',
  invalida: ['G078', '847'],
  // Só há uma chave: a regra existe para o tipo e nunca é usada.
  repetida: ['G078', '847'],
};

/** Campos que o complementar não leva: ficam nos CT-e complementados. */
export const SO_DO_NORMAL = [
  'carga',
  'documentos',
  'transportesAnteriores',
  'rodoviario',
  'aereo',
  'aquaviario',
  'ferroviario',
  'dutoviario',
  'multimodal',
  'multimodais',
  'veiculosNovos',
  'cobranca',
  'substituicao',
] as const;

export function tpCTeDaEntrada(entrada: { readonly complementados?: unknown; readonly substituicao?: unknown }): TpCTe {
  if (entrada.complementados !== undefined) return '1';
  return entrada.substituicao === undefined ? '0' : '3';
}

/** O que a contingência não deixa fazer: a SVC só autoriza o normal, e a substituição só sai na emissão normal. */
export function conferirFinalidadeNaContingencia(ctx: Ctx, tpCTe: TpCTe | TpCTeSimplificado, tpEmis: string): void {
  if (tpCTe !== '0' && tpCTe !== '5' && (tpEmis === '7' || tpEmis === '8')) {
    const motivo = 'a SVC não autoriza o CT-e complementar nem o de substituição';
    ctx.issues.regra('contingencia', 'combinacao_invalida', motivo, ['G012', '517']);
  } else if ((tpCTe === '3' || tpCTe === '6') && tpEmis !== '1') {
    ctx.issues.regra('contingencia', 'combinacao_invalida', 'a substituição só sai na emissão normal', ['G076', '503']);
  }
}

/** O emitente do CT-e relacionado é o deste. `emitente` tem as 14 posições da chave. */
export function mesmoEmitente(lido: string | undefined, emitente: string | undefined, digitos = 14): boolean {
  return lido === undefined || emitente === undefined || lido === emitente.padStart(digitos, '0');
}

/** `infCteComp`: um grupo por CT-e complementado. */
export function montarComplementados(
  ctx: Ctx,
  entrada: Pick<DadosCteComplementar, 'complementados' | 'emitente'>,
  {
    modelo,
    modal,
    soDoNormal,
  }: { readonly modelo: ModeloCte; readonly modal: Modal; readonly soDoNormal: readonly string[] },
  emitente: string | undefined,
  emissao: Emissao,
): Obj[] {
  const { meses: padrao, mesesPorModal } = regras.complementados;
  const porModal: Readonly<Partial<Record<Modal, number>>> = mesesPorModal;
  const antiga = { regra: ['G161a', '933'], meses: porModal[modal] ?? padrao } as const;
  for (const campo of soDoNormal) {
    if ((entrada as Obj)[campo] !== undefined) {
      ctx.issues.add(campo, 'combinacao_invalida', 'o CT-e complementar não leva este grupo');
    }
  }
  const chaves = lista(entrada.complementados) ?? [];
  const { maximo } = regras.complementados;
  if (chaves.length === 0) {
    ctx.issues.regra('complementados', 'campo_obrigatorio', 'informe o CT-e complementado', ['G017', '459']);
  } else if (chaves.length > maximo) {
    ctx.issues.add('complementados', 'campo_invalido', `no máximo ${maximo} CT-e complementados`);
  }
  const vistas = new Map<string, string>();
  const lidas = chaves.map((c, n) => {
    const caminho = `complementados[${n}]`;
    const lida = conferirChave(ctx, c, caminho, { ...COMPLEMENTADO, mod: modelo, antiga }, vistas, emissao);
    if (!mesmoEmitente(lida.emitente, emitente)) {
      ctx.issues.regra(caminho, 'chave_invalida', 'o CT-e complementado é de outro emitente', ['G160', '269']);
    }
    return lida;
  });
  const meses = new Set(lidas.filter((l) => l.emitente !== undefined).map((l) => l.chave.slice(2, 6)));
  if (meses.size > 1 && apuraPeloSimples(entrada.emitente)) {
    ctx.issues.regra(
      'complementados',
      'combinacao_invalida',
      'no Simples Nacional, os CT-e complementados são todos do mesmo mês',
      ['NT 2026.005, item 10', '909'],
    );
  }
  return lidas.map((l) => ({ chCTe: l.chave }));
}

/** Simples Nacional, com ou sem excesso de sublimite, MEI, e o regime normal com a opção pendente do `tpRegimeIBSCBS` 2, o único que a NT cita. */
function apuraPeloSimples(e: Emitente): boolean {
  return e.CRT === '1' || e.CRT === '2' || e.CRT === '4' || (e.CRT === '3' && e.tpRegimeIBSCBS === '2');
}

/** `infCteSub`, do CT-e de substituição. */
export function montarSubstituicao(
  ctx: Ctx,
  { substituicao: s }: Pick<DadosCte, 'substituicao'>,
  emitente: string | undefined,
  emissao: Emissao,
  modelo: ModeloCte = '57',
): Obj | undefined {
  if (s === undefined) return undefined;
  const caminho = 'substituicao.chave';
  const lida = conferirChave(ctx, s.chave, caminho, { ...SUBSTITUIDO, mod: modelo }, new Map(), emissao);
  if (!mesmoEmitente(lida.emitente, emitente)) {
    ctx.issues.regra(caminho, 'chave_invalida', 'o CT-e substituído é de outro emitente', ['G086', '510']);
  }
  return s.alteraTomador === true ? { chCte: lida.chave, indAlteraToma: '1' } : { chCte: lida.chave };
}
