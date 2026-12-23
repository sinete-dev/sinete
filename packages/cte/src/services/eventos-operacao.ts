/**
 * Eventos da operação de transporte: registro do multimodal, comprovante de entrega e insucesso na entrega (do emitente), prestação do serviço
 * em desacordo (do tomador) e o cancelamento de cada um. Fontes: MOC CT-e 4.00 Visão Geral, itens 6.3, 6.5, 6.6, 6.8 e 6.9; NT
 * 2023.002 v1.01.
 */

import { ErroDeValidacao } from '@sinete/core';
import { codificarBase64 } from '@sinete/core/xml';
import type { ComplexType } from '@sinete/schemas';
import { lerChaveAcesso, lerCnpj, lerCpf } from '@sinete/validators';
import tabela from '../data/eventos.json' with { type: 'json' };
import { Issues } from '../issues.ts';
import {
  evCancCECTe,
  evCancIECTe,
  evCancPrestDesacordo,
  evCECTe,
  evIECTe,
  evPrestDesacordo,
  evRegMultimodal,
} from '../schemas/eventos/4.00.ts';
import type { CteTipoDeEvento, EventoPronto } from './eventos.ts';
import { exigir, sequencial, textos } from './eventos.ts';

export interface EventoDaChave {
  readonly chave: string;
  /** Sequencial do evento para o CT-e, a partir de 1. */
  readonly nSeqEvento: number;
}

interface LocalDaEntrega {
  /** Coordenadas em graus decimais, com exatamente seis casas (`-15.601411`). */
  readonly latitude?: string;
  readonly longitude?: string;
  /** Chaves das NF-e: obrigatórias no CT-e de serviço normal que relaciona NF-e, e vedadas nos outros. */
  readonly chNFe?: readonly string[];
}

/** Comprovante de entrega. As datas levam o fuso (`2026-12-23T10:00:00-04:00`). */
export interface ComprovanteEntregaCte extends EventoDaChave, LocalDaEntrega {
  /** Protocolo de autorização do CT-e. */
  readonly nProt: string;
  readonly dhEntrega: string;
  /** Documento de identificação de quem recebeu. */
  readonly nDoc: string;
  /** Nome de quem recebeu. */
  readonly xNome: string;
  /** Veja `hashDaEntrega`. */
  readonly hashEntrega: string;
  readonly dhHashEntrega: string;
}

export interface CancelarComprovanteEntregaCte extends EventoDaChave {
  readonly nProt: string;
  /** Protocolo do comprovante de entrega a cancelar. */
  readonly nProtCE: string;
}

/** Insucesso na entrega. As datas levam o fuso. */
export interface InsucessoEntregaCte extends EventoDaChave, LocalDaEntrega {
  /** Protocolo de autorização do CT-e. */
  readonly nProt: string;
  readonly dhTentativaEntrega: string;
  /** Número da tentativa, de 1 a 999. */
  readonly nTentativa?: number;
  /** 1 recebedor não encontrado, 2 recusa, 3 endereço inexistente, 4 outros (com `xJustMotivo`). */
  readonly tpMotivo: '1' | '2' | '3' | '4';
  readonly xJustMotivo?: string;
  /** Veja `hashDaEntrega`. */
  readonly hashTentativaEntrega?: string;
  readonly dhHashTentativaEntrega?: string;
}

export interface CancelarInsucessoEntregaCte extends EventoDaChave {
  readonly nProt: string;
  /** Protocolo do insucesso na entrega a cancelar. */
  readonly nProtIE: string;
}

/** Registro do multimodal, do operador de transporte multimodal sobre o CT-e dele. */
export interface RegistroMultimodalCte extends EventoDaChave {
  /** Tipo do documento utilizado e ressalvas (Lei 9.611/98), de 15 a 1000 caracteres. */
  readonly xRegistro: string;
  /** Número do documento lançado no CT-e multimodal, até 44 dígitos. */
  readonly nDoc?: string;
}

/** O tomador do serviço, autor do evento. */
export type AutorTomador =
  | { readonly CNPJ: string; readonly CPF?: never }
  | { readonly CPF: string; readonly CNPJ?: never };

export interface PrestacaoDesacordoCte extends EventoDaChave {
  readonly tomador: AutorTomador;
  /** Observação do tomador, de 15 a 255 caracteres. */
  readonly xObs: string;
}

export interface CancelarPrestacaoDesacordoCte extends EventoDaChave {
  readonly tomador: AutorTomador;
  /** Protocolo da prestação em desacordo a cancelar. */
  readonly nProtEvPrestDes: string;
}

/**
 * Hash da imagem da entrega, ou da tentativa: SHA-1, em Base64, da chave do CT-e seguida da imagem em Base64. A SEFAZ não
 * confere o valor: ele serve de índice para quem guarda a imagem.
 */
export async function hashDaEntrega(chave: string, imagem: Uint8Array): Promise<string> {
  const c = lerChaveAcesso(chave, { caminho: 'chave' });
  if (!c.ok) throw new ErroDeValidacao('chave do CT-e inválida', [c.erro]);
  const texto = new TextEncoder().encode(c.valor.chave + codificarBase64(imagem));
  return codificarBase64(new Uint8Array(await crypto.subtle.digest('SHA-1', texto)));
}

/** Os campos presentes do pedido, na ordem do leiaute. */
function presentes<T extends object>(p: T, campos: readonly (keyof T & string)[]): Record<string, unknown> {
  return Object.fromEntries(campos.filter((c) => p[c] !== undefined).map((c) => [c, p[c]]));
}

/** Campos com conferência própria, porque a mensagem do schema não serve para eles. */
const PROPRIOS: ReadonlySet<string> = new Set(['hashEntrega', 'hashTentativaEntrega', 'nTentativa']);

/** SHA-1 em Base64: 20 octetos, 28 caracteres. */
function hash(issues: Issues, caminho: string, valor: string | undefined): void {
  if (valor === undefined || /^[A-Za-z0-9+/]{27}=$/.test(valor)) return;
  issues.add(caminho, 'campo_invalido', 'deve ser um SHA-1 em Base64, com 28 caracteres (veja hashDaEntrega)');
}

export function preparar<T extends EventoDaChave>(
  tpEvento: CteTipoDeEvento,
  p: T,
  tipo: ComplexType,
  campos: readonly (keyof T & string)[],
  conferir: (issues: Issues) => void = () => undefined,
): EventoPronto {
  const { descEvento } = tabela.eventos[tpEvento];
  const issues = new Issues();
  sequencial(issues, tpEvento, p.nSeqEvento);
  textos(
    issues,
    p,
    tipo,
    campos.filter((c) => !PROPRIOS.has(c)).map((c) => [c, c] as const),
  );
  conferir(issues);
  exigir(descEvento, issues.list);
  return { tpEvento, nSeqEvento: p.nSeqEvento, detalhe: { descEvento, ...presentes(p, campos) } };
}

/** O11: cada chave é de uma NF-e. */
function chavesDeNfe(issues: Issues, chaves: readonly string[] | undefined, cStat: string): void {
  if ((chaves?.length ?? 0) > 2000) issues.add('chNFe', 'campo_invalido', 'no máximo 2000 NF-e por evento');
  for (const [i, chave] of (chaves ?? []).entries()) {
    const caminho = `chNFe[${i}]`;
    const c = lerChaveAcesso(chave, { caminho });
    if (!c.ok) issues.validador(c.erro, ['O11', cStat]);
    else if (c.valor.mod !== '55') {
      issues.regra(caminho, 'chave_invalida', `a chave é do modelo ${c.valor.mod}, esperado 55`, ['O11', cStat]);
    }
  }
}

function comNfe(e: EventoPronto, chaves: readonly string[] | undefined): EventoPronto {
  if (chaves === undefined || chaves.length === 0) return e;
  // A mesma leitura que conferiu a chave tira a pontuação dela.
  const infEntrega = chaves.map((c) => {
    const lida = lerChaveAcesso(c);
    return { chNFe: lida.ok ? lida.valor.chave : c };
  });
  return { ...e, detalhe: { ...e.detalhe, infEntrega } };
}

/** O CNPJ ou CPF do tomador como vai no evento. O documento inválido volta como ocorrência (N04 e N05). */
export function autor(issues: Issues, t: AutorTomador): NonNullable<EventoPronto['autor']> {
  if (t.CPF !== undefined) {
    const r = lerCpf(t.CPF, { caminho: 'tomador.CPF' });
    if (r.ok) return { CPF: r.valor };
    issues.validador(r.erro, ['N05', '905']);
    return { CPF: '' };
  }
  const r = lerCnpj(t.CNPJ, { caminho: 'tomador.CNPJ' });
  if (r.ok) return { CNPJ: r.valor };
  issues.validador(r.erro, ['N04', '627']);
  return { CNPJ: '' };
}

export function prepararRegistroMultimodal(p: RegistroMultimodalCte): EventoPronto {
  return preparar('110160', p, evRegMultimodal, ['xRegistro', 'nDoc']);
}

export function prepararComprovante(p: ComprovanteEntregaCte): EventoPronto {
  const e = preparar(
    '110180',
    p,
    evCECTe,
    ['nProt', 'dhEntrega', 'nDoc', 'xNome', 'latitude', 'longitude', 'hashEntrega', 'dhHashEntrega'],
    (issues) => {
      hash(issues, 'hashEntrega', p.hashEntrega);
      chavesDeNfe(issues, p.chNFe, '860');
    },
  );
  return comNfe(e, p.chNFe);
}

export function prepararCancelamentoDoComprovante(p: CancelarComprovanteEntregaCte): EventoPronto {
  return preparar('110181', p, evCancCECTe, ['nProt', 'nProtCE']);
}

export function prepararInsucesso(p: InsucessoEntregaCte): EventoPronto {
  const { nTentativa: n, ...resto } = p;
  const e = preparar(
    '110190',
    { ...resto, ...(n === undefined ? {} : { nTentativa: String(n).padStart(3, '0') }) },
    evIECTe,
    [
      'nProt',
      'dhTentativaEntrega',
      'nTentativa',
      'tpMotivo',
      'xJustMotivo',
      'latitude',
      'longitude',
      'hashTentativaEntrega',
      'dhHashTentativaEntrega',
    ],
    (issues) => {
      if (n !== undefined && !(Number.isInteger(n) && n >= 1 && n <= 999)) {
        issues.add('nTentativa', 'campo_invalido', 'deve ser um inteiro de 1 a 999');
      }
      hash(issues, 'hashTentativaEntrega', p.hashTentativaEntrega);
      if (p.tpMotivo === '4' && p.xJustMotivo === undefined) {
        issues.regra('xJustMotivo', 'campo_obrigatorio', 'informe a justificativa do motivo 4', ['Q18', '926']);
      }
      chavesDeNfe(issues, p.chNFe, '923');
    },
  );
  return comNfe(e, p.chNFe);
}

export function prepararCancelamentoDoInsucesso(p: CancelarInsucessoEntregaCte): EventoPronto {
  return preparar('110191', p, evCancIECTe, ['nProt', 'nProtIE']);
}

export function prepararDesacordo(p: PrestacaoDesacordoCte): EventoPronto {
  let quem: EventoPronto['autor'];
  const e = preparar('610110', { ...p, indDesacordoOper: '1' }, evPrestDesacordo, ['indDesacordoOper', 'xObs'], (i) => {
    quem = autor(i, p.tomador);
  });
  return { ...e, ...(quem === undefined ? {} : { autor: quem }) };
}

export function prepararCancelamentoDoDesacordo(p: CancelarPrestacaoDesacordoCte): EventoPronto {
  let quem: EventoPronto['autor'];
  const e = preparar('610111', p, evCancPrestDesacordo, ['nProtEvPrestDes'], (i) => {
    quem = autor(i, p.tomador);
  });
  return { ...e, ...(quem === undefined ? {} : { autor: quem }) };
}
