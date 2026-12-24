/** Contexto da montagem: ocorrências e a leitura de números, documentos, datas e municípios com a regra de cada um. */

import { ehUf, ufPorSigla } from '@sinete/core';
import { lerCnpj, lerCpf, lerIe } from '@sinete/validators';
import type { DecimalInput, FormatoDecimal } from '../decimal.ts';
import { Decimal, formatarDecimal, lerDecimal, problemaDeFormato } from '../decimal.ts';
import type { RegraMoc, TrocaDeRegras } from '../issues.ts';
import { Issues } from '../issues.ts';
import type { DocumentoParticipante, Municipio } from '../model.ts';

export type Obj = Record<string, unknown>;
export type Doc = { readonly CNPJ: string } | { readonly CPF: string };

/** CNPJ com zeros: a forma do leiaute para a empresa não estabelecida no Brasil. */
export const CNPJ_EXTERIOR = '00000000000000';
/** Código do município no exterior: os dois primeiros dígitos fazem as vezes do código da UF `EX`. */
const CMUN_EXTERIOR = '9999999';

export function clean<T extends object>(o: T): T {
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out as T;
}

export const digits = (s: string): string => s.replace(/\D/g, '');

/**
 * Dígito errado na inscrição na Suframa: módulo 11 com pesos de 2 a 9, da direita para a esquerda (fonte em
 * `data/regras.json`). Com 8 posições falta o zero à esquerda do setor, que não muda a soma. O tamanho é do schema.
 */
export function digitoSuframaErrado(inscricao: string): boolean {
  if (inscricao.length < 8 || inscricao.length > 9) return false;
  if (!/^\d+$/.test(inscricao)) return true;
  const soma = [...inscricao.slice(0, -1)].reduceRight((total, n, i) => total + Number(n) * (inscricao.length - i), 0);
  const resto = soma % 11;
  return Number(inscricao.at(-1)) !== (resto < 2 ? 0 : 11 - resto);
}

/** A lista, ou `undefined` quando vazia: grupo repetido do leiaute não sai vazio. */
export const lista = <T>(l: readonly T[] | undefined): readonly T[] | undefined =>
  l === undefined || l.length === 0 ? undefined : l;

export const numeroDoDocumento = (d: Doc | undefined): string | undefined =>
  d === undefined ? undefined : 'CNPJ' in d ? d.CNPJ : d.CPF;

/** Base do documento: as 8 primeiras posições do CNPJ, ou o CPF inteiro. */
export const baseDoDocumento = (d: Doc | undefined): string | undefined =>
  d === undefined ? undefined : 'CNPJ' in d ? d.CNPJ.slice(0, 8) : d.CPF;

export class Ctx {
  readonly issues: Issues;

  constructor(troca?: TrocaDeRegras) {
    this.issues = new Issues(troca);
  }

  /** Número conferido contra o formato do campo. */
  num(valor: DecimalInput | undefined, caminho: string, formato: FormatoDecimal): Decimal | undefined {
    if (valor === undefined) return undefined;
    const d = lerDecimal(valor);
    if (d === undefined) {
      this.issues.add(caminho, 'decimal_invalido', 'número decimal inválido (use ponto como separador, sem milhar)');
      return undefined;
    }
    const problema = problemaDeFormato(d, formato);
    if (problema !== undefined) {
      this.issues.add(caminho, 'decimal_invalido', `${problema} (${formato.nome})`);
      return undefined;
    }
    return d;
  }

  req(valor: DecimalInput | undefined, caminho: string, formato: FormatoDecimal): Decimal {
    if (valor === undefined) this.issues.add(caminho, 'campo_obrigatorio', 'campo obrigatório');
    return this.num(valor, caminho, formato) ?? Decimal.ZERO;
  }

  /** `num` já no texto do campo. */
  texto(valor: DecimalInput | undefined, caminho: string, formato: FormatoDecimal): string | undefined {
    const d = this.num(valor, caminho, formato);
    return d === undefined ? undefined : formatarDecimal(d, formato);
  }

  reqTexto(valor: DecimalInput | undefined, caminho: string, formato: FormatoDecimal): string {
    return formatarDecimal(this.req(valor, caminho, formato), formato);
  }

  /** Documento normalizado; o inválido vira a ocorrência do validador, com a regra do MOC quando houver. */
  doc(
    d: DocumentoParticipante,
    caminho: string,
    regras: { readonly cnpj?: RegraMoc; readonly cpf?: RegraMoc } = {},
  ): Doc | undefined {
    if (d.exterior === true) return { CNPJ: CNPJ_EXTERIOR };
    if (d.CNPJ !== undefined) {
      const r = lerCnpj(d.CNPJ, { caminho: `${caminho}.CNPJ` });
      if (r.ok) return { CNPJ: r.valor };
      this.issues.validador(r.erro, regras.cnpj);
      return undefined;
    }
    if (d.CPF !== undefined) {
      const r = lerCpf(d.CPF, { caminho: `${caminho}.CPF` });
      if (r.ok) return { CPF: r.valor };
      this.issues.validador(r.erro, regras.cpf);
      return undefined;
    }
    this.issues.add(caminho, 'campo_obrigatorio', 'informe o CNPJ ou o CPF');
    return undefined;
  }

  /** Inscrição estadual conferida pela UF e normalizada (`ISENTO` quando aceito). */
  ie(valor: string, uf: string, caminho: string, regra: RegraMoc | undefined, aceitarIsento: boolean): string {
    if (!ehUf(uf)) {
      this.issues.add(caminho, 'ie_invalida', 'participante do exterior não tem inscrição estadual');
      return valor;
    }
    const r = lerIe(valor, uf, { caminho, aceitarIsento });
    if (r.ok) return r.valor.valor;
    this.issues.validador(r.erro, regra);
    return valor;
  }

  /** UF do CT-e, que pode ser o exterior. Devolve se ela é válida. */
  uf(uf: string, caminho: string): boolean {
    if (uf === 'EX' || ehUf(uf)) return true;
    this.issues.add(caminho, 'campo_invalido', 'UF inválida');
    return false;
  }

  /** O código do município tem de ser da UF informada; no exterior, `9999999`. */
  municipio(m: Pick<Municipio, 'cMun' | 'UF'>, caminho: string, regra?: RegraMoc): void {
    if (!this.uf(m.UF, `${caminho}.UF`)) return;
    if (!/^\d{7}$/.test(m.cMun)) {
      this.issues.add(`${caminho}.cMun`, 'campo_invalido', 'código IBGE do município tem 7 algarismos');
      return;
    }
    const doExterior = m.UF === 'EX';
    const confere = doExterior ? m.cMun === CMUN_EXTERIOR : m.cMun.startsWith(ufPorSigla(m.UF as never)?.cUF ?? '-');
    if (confere) return;
    const mensagem = doExterior
      ? `no exterior o código do município é ${CMUN_EXTERIOR}`
      : `o município ${m.cMun} não é da UF ${m.UF}`;
    if (regra === undefined) this.issues.add(`${caminho}.cMun`, 'municipio_uf_divergente', mensagem);
    else this.issues.regra(`${caminho}.cMun`, 'municipio_uf_divergente', mensagem, regra);
  }

  /** Data `AAAA-MM-DD` que existe no calendário. */
  data(valor: string, caminho: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
    const [ano, mes, dia] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
    const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
    const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1] ?? 0;
    if (m === null || dia < 1 || dia > dias) this.issues.add(caminho, 'campo_invalido', 'data AAAA-MM-DD');
    return valor;
  }
}
