/**
 * Documentos referenciados no cabeçalho (`referenciadas`) e no item (`DFeReferenciado`) contra a finalidade da nota
 * (NT 2025.002 v1.61, grupos B25 e VC): o que a SEFAZ recusa só com o documento e a chave (ADR 0012).
 */

import type { ChaveAcesso } from '@sinete/validators';
import { lerChaveAcesso } from '@sinete/validators';
import type { Issues } from '../issues.ts';
import type { DadosNfe, DfeReferenciado } from '../model.ts';

/** Nota de crédito que referencia a nota de origem no cabeçalho, uma só (B25-40): multa e juros, retorno e redução. */
const CREDITO_COM_UMA_ORIGEM: ReadonlySet<string> = new Set(['01', '03', '04']);
/** Nota de crédito com o mesmo emitente e a mesma UF da nota de origem (B25-50 e B25-60). */
const CREDITO_DO_MESMO_EMITENTE: ReadonlySet<string> = new Set(['03', '04']);
/** Nota de débito cujos itens referenciam mais de um documento (VC02-30, exceção 1). */
const DEBITO_COM_VARIOS: ReadonlySet<string> = new Set(['03', '07']);
/** Nota de débito que referencia NFC-e e CF-e no item (VC02-40, exceção). */
const DEBITO_DE_CONSUMIDOR: ReadonlySet<string> = new Set(['03', '04']);
/** Séries da nota avulsa: a chave traz o CNPJ da SEFAZ, e não o do emitente. */
const SERIE_AVULSA_INICIO = 890;
const SERIE_AVULSA_FIM = 919;

const soAlfanumerico = (s: string): string => s.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/** A chave lida, ou `undefined` na inválida, que a montagem já recusa no caminho dela. */
function ler(chave: string): ChaveAcesso | undefined {
  const r = lerChaveAcesso(chave);
  return r.ok ? r.valor : undefined;
}

export interface ContextoDasReferencias {
  readonly finNFe: string;
  /** NFC-e ou NF-e com DANFE Simplificado Tipo 2, que não referenciam documento nenhum. */
  readonly semReferencia: boolean;
  readonly cUF: string;
}

/**
 * No cabeçalho: mais de um documento onde só cabe um, 255 (B25-40); documento na nota de crédito 02, 1027 (B25-65);
 * modelo diferente de 55 na nota de crédito, 1003 (B25-100); emitente ou UF diferente na complementar, no retorno e na
 * redução, 269 e 678 (B25-50 e B25-60).
 *
 * No item: referência também no cabeçalho, 1010 (VC01-20); na NFC-e e na Tipo 2, 708 (VC01-10); na nota de crédito que não
 * é o retorno parcial, 1042 (VC01-40); mais de um documento no mesmo item, 1130 (VC02-30); NFC-e na saída que não é
 * complementar nem devolução, 679 (VC02-40). A chave do CF-e, que a regra também veda, o pacote ainda não lê.
 *
 * As da devolução e as do item só valem na nota com IBS e CBS. A referência que falta (254, 321 e 1038) não é conferida aqui.
 */
export function referencias(input: DadosNfe, contexto: ContextoDasReferencias, issues: Issues): void {
  const { finNFe } = contexto;
  const { tpNF = '1', tpNFCredito = '', tpNFDebito = '' } = input;
  const refs = input.referenciadas ?? [];
  const credito = finNFe === '5';
  // A NT só aplica as regras dela à nota com IBS e CBS (histórico da v1.61). As da complementar já vinham do MOC.
  const comIbsCbs = input.itens.some((it) => it.impostos.ibsCbs !== undefined);
  if (!contexto.semReferencia) {
    if (
      refs.length > 1 &&
      (finNFe === '2' || (finNFe === '4' && comIbsCbs) || (credito && CREDITO_COM_UMA_ORIGEM.has(tpNFCredito)))
    )
      issues.add(
        'referenciadas',
        'combinacao_invalida',
        `a nota referencia um documento só no cabeçalho, e vieram ${refs.length} (B25-40, rejeição 255)`,
      );
    if (refs.length > 0 && credito && tpNFCredito === '02')
      issues.add(
        'referenciadas',
        'grupo_vedado',
        'a nota de crédito 02 não referencia documento (B25-65, rejeição 1027)',
      );
    const mesmoEmitente = finNFe === '2' || (credito && CREDITO_DO_MESMO_EMITENTE.has(tpNFCredito));
    const emitente = soAlfanumerico(input.emitente.CNPJ ?? input.emitente.CPF ?? '');
    refs.forEach((r, n) => {
      const [campo, valor] = 'refNFe' in r ? ['refNFe', r.refNFe] : 'refNFeSig' in r ? ['refNFeSig', r.refNFeSig] : [];
      const chave = valor === undefined ? undefined : ler(valor);
      if (chave === undefined) return;
      const caminho = `referenciadas[${n}].${campo}`;
      if (credito && chave.mod !== '55' && !(tpNFCredito === '03' && chave.mod === '65'))
        issues.add(
          caminho,
          'combinacao_invalida',
          `a nota de crédito referencia NF-e modelo 55, e a chave é do modelo ${chave.mod} (B25-100, rejeição 1003)`,
        );
      if (!mesmoEmitente) return;
      const serie = Number(chave.serie);
      const avulsa = serie >= SERIE_AVULSA_INICIO && serie <= SERIE_AVULSA_FIM;
      if (!avulsa && chave.chave.slice(6, 20) !== emitente.padStart(14, '0'))
        issues.add(caminho, 'combinacao_invalida', 'a nota referenciada é de outro emitente (B25-50, rejeição 269)');
      if (chave.cUF !== contexto.cUF)
        issues.add(caminho, 'combinacao_invalida', 'a nota referenciada é de outra UF (B25-60, rejeição 678)');
    });
  }

  if (!comIbsCbs) return;
  input.itens.forEach((it, n) => {
    const doItem = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
    if (doItem.length === 0) return;
    const p = `itens[${n}].DFeReferenciado`;
    const vedado = (mensagem: string): void => issues.add(p, 'grupo_vedado', mensagem);
    if (contexto.semReferencia) {
      vedado('a NFC-e e a NF-e com DANFE Simplificado Tipo 2 não referenciam documento (VC01-10, rejeição 708)');
      return;
    }
    if (refs.length > 0)
      vedado('a nota referencia documento no cabeçalho ou no item, e não nos dois (VC01-20, rejeição 1010)');
    if (credito && tpNFCredito !== '06')
      vedado(
        'só a nota de crédito 06 referencia documento no item; nas outras, vai no cabeçalho (VC01-40, rejeição 1042)',
      );
    const chaves = new Map(
      doItem.flatMap((r) => {
        const chave = ler(r.chaveAcesso);
        return chave === undefined ? [] : [[chave.chave, chave.mod]];
      }),
    );
    if (chaves.size > 1 && finNFe !== '4' && !(finNFe === '6' && DEBITO_COM_VARIOS.has(tpNFDebito)))
      issues.add(p, 'combinacao_invalida', 'o item referencia mais de um documento (VC02-30, rejeição 1130)');
    if (tpNF !== '1' || finNFe === '2' || finNFe === '4' || (finNFe === '6' && DEBITO_DE_CONSUMIDOR.has(tpNFDebito)))
      return;
    if ([...chaves.values()].includes('65'))
      issues.add(p, 'combinacao_invalida', 'a saída não referencia NFC-e no item (VC02-40, rejeição 679)');
  });
}
