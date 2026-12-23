/**
 * Eventos do CT-e (MOC CT-e 4.00 Visão Geral, itens 5.1 e 6): o que o cliente envia, conferido antes de assinar. Entra
 * na conferência só a regra que depende apenas do pedido (ADR 0012). Prazo, situação e protocolo são da SEFAZ.
 */

import type { Ocorrencia } from '@sinete/core';
import { ErroDeValidacao } from '@sinete/core';
import type { CampoDeTexto, ComplexType } from '@sinete/schemas';
import { conferirTextos } from '@sinete/schemas';
import type { ChaveAcesso } from '@sinete/validators';
import { lerChaveAcesso } from '@sinete/validators';
import type { ModeloCte } from '../build/comum.ts';
import vedados from '../data/carta-correcao.json' with { type: 'json' };
import tabela from '../data/eventos.json' with { type: 'json' };
import regras from '../data/regras.json' with { type: 'json' };
import type { CteAutorizador } from '../endpoints.ts';
import { Issues } from '../issues.ts';
import type { evCCeCTe as EvCCeCTe } from '../schemas/eventos/4.00.ts';
import { evCancCTe, evCCeCTe } from '../schemas/eventos/4.00.ts';

/**
 * Tipos de evento que o cliente envia, os mesmos de `data/eventos.json`. Escritos um a um, para o `.d.ts` do build não
 * depender do JSON.
 */
export type CteTipoDeEvento =
  /** Cancelamento. */
  | '110111'
  /** Carta de correção. */
  | '110110'
  /** Registro do multimodal. */
  | '110160'
  /** Comprovante de entrega. */
  | '110180'
  /** Cancelamento do comprovante. */
  | '110181'
  /** Insucesso na entrega. */
  | '110190'
  /** Cancelamento do insucesso. */
  | '110191'
  /** Prestação em desacordo. */
  | '610110'
  /** Cancelamento do desacordo. */
  | '610111'
  /** Apropriação de crédito presumido. */
  | '211110'
  /** Estorno da apropriação. */
  | '211111';

export interface CancelarCte {
  readonly chave: string;
  /** Protocolo de autorização do CT-e (15 dígitos). */
  readonly nProt: string;
  /** Justificativa, de 15 a 255 caracteres. */
  readonly xJust: string;
}

/** Uma correção: o grupo e o campo pelo nome do leiaute (`compl` e `xObs`), e o valor novo. */
export interface CorrecaoCte {
  readonly grupoAlterado: string;
  readonly campoAlterado: string;
  readonly valorAlterado: string;
  /** Posição do item, a partir de 1, quando o campo é de uma lista (até 99). */
  readonly nroItemAlterado?: number;
}

export interface CartaCorrecaoCte {
  readonly chave: string;
  readonly correcoes: readonly CorrecaoCte[];
  /** Sequencial da carta para o CT-e, de 1 a 20. */
  readonly nSeqEvento: number;
}

/** Evento conferido, pronto para a assinatura. */
export interface EventoPronto {
  readonly tpEvento: CteTipoDeEvento;
  readonly nSeqEvento: number;
  readonly detalhe: Readonly<Record<string, unknown>>;
  /** Autor que não é o emitente da chave: o tomador. */
  readonly autor?: { readonly CNPJ: string } | { readonly CPF: string };
}

// A literal sem acentos, uma das duas do schema: sobrevive a quem regrave o XML em outra codificação.
const CONDICAO_DE_USO: EvCCeCTe['xCondUso'] =
  'A Carta de Correcao e disciplinada pelo Art. 58-B do CONVENIO/SINIEF 06/89: Fica permitida a utilizacao de carta de correcao, para regularizacao de erro ocorrido na emissao de documentos fiscais relativos a prestacao de servico de transporte, desde que o erro nao esteja relacionado com: I - as variaveis que determinam o valor do imposto tais como: base de calculo, aliquota, diferenca de preco, quantidade, valor da prestacao;II - a correcao de dados cadastrais que implique mudanca do emitente, tomador, remetente ou do destinatario;III - a data de emissao ou de saida.';

const camposDe = (grupos: Readonly<Record<string, readonly string[]>>): ReadonlySet<string> =>
  new Set(Object.entries(grupos).flatMap(([g, campos]) => campos.map((c) => `${g}.${c}`.toLowerCase())));
const VEDADOS: Readonly<Record<ModeloCte, ReadonlySet<string>>> = {
  '57': camposDe(vedados.modelo57),
  '67': camposDe(vedados.modelo67),
};

/** O campo não pode ser corrigido por carta de correção (rejeição 681). O `modelo` 67 é o CT-e OS. */
export function campoVedadoNaCartaCorrecao(grupo: string, campo: string, modelo: ModeloCte = '57'): boolean {
  return VEDADOS[modelo].has(`${grupo.trim()}.${campo.trim()}`.toLowerCase());
}

/** Lança `ErroDeValidacao` com todas as ocorrências, se houver. */
export function exigir(oQue: string, ocorrencias: readonly Ocorrencia[]): void {
  if (ocorrencias.length > 0) throw new ErroDeValidacao(`${oQue}: ${ocorrencias.length} ocorrência(s)`, ocorrencias);
}

/** Confere os campos de texto do pedido pelo tipo do elemento do evento no schema. */
export function textos(issues: Issues, entrada: unknown, tipo: ComplexType, campos: readonly CampoDeTexto[]): void {
  for (const t of conferirTextos(entrada, tipo, campos)) issues.add(t.caminho, 'campo_invalido', t.mensagem);
}

/** O01 de cada evento: inteiro de 1 ao maior que o tipo aceita. */
export function sequencial(issues: Issues, tpEvento: CteTipoDeEvento, n: number): void {
  const { maxSeq } = tabela.eventos[tpEvento];
  if (Number.isInteger(n) && n >= 1 && n <= maxSeq) return;
  issues.regra('nSeqEvento', 'campo_invalido', `deve ser um inteiro de 1 a ${maxSeq}`, ['O01', '636']);
}

export function prepararCancelamento(p: CancelarCte): EventoPronto {
  const issues = new Issues();
  textos(issues, p, evCancCTe, [
    ['nProt', 'nProt'],
    ['xJust', 'xJust'],
  ]);
  exigir('cancelamento do CT-e', issues.list);
  const { descEvento } = tabela.eventos['110111'];
  return { tpEvento: '110111', nSeqEvento: 1, detalhe: { descEvento, nProt: p.nProt, xJust: p.xJust } };
}

export function prepararCartaCorrecao(p: CartaCorrecaoCte): EventoPronto {
  const issues = new Issues();
  // A chave é conferida no envio. Aqui só importa de qual lista de campos vedados ela é.
  const modelo = lerChaveAcesso(p.chave);
  const mod = modelo.ok && modelo.valor.mod === '67' ? '67' : '57';
  sequencial(issues, '110110', p.nSeqEvento);
  if (p.correcoes.length === 0) issues.add('correcoes', 'campo_obrigatorio', 'informe pelo menos uma correção');
  textos(
    issues,
    p,
    evCCeCTe,
    (['grupoAlterado', 'campoAlterado', 'valorAlterado'] as const).map(
      (c) => [`correcoes[].${c}`, `infCorrecao.${c}`] as const,
    ),
  );
  for (const [i, c] of p.correcoes.entries()) {
    const n = c.nroItemAlterado;
    const ausentes = (['grupoAlterado', 'campoAlterado', 'valorAlterado'] as const).filter((k) => c[k] === undefined);
    for (const k of ausentes) issues.add(`correcoes[${i}].${k}`, 'campo_obrigatorio', 'campo obrigatório');
    if (ausentes.length === 0 && campoVedadoNaCartaCorrecao(c.grupoAlterado, c.campoAlterado, mod)) {
      issues.regra(
        `correcoes[${i}].campoAlterado`,
        'campo_invalido',
        `${c.grupoAlterado}/${c.campoAlterado} não pode ser alterado por carta de correção`,
        ['O02', '681'],
      );
    }
    if (n !== undefined && !(Number.isInteger(n) && n >= 1 && n <= 99)) {
      issues.regra(`correcoes[${i}].nroItemAlterado`, 'campo_invalido', 'deve ser um inteiro de 1 a 99', [
        'O03',
        '522',
      ]);
    }
  }
  exigir('carta de correção do CT-e', issues.list);
  return {
    tpEvento: '110110',
    nSeqEvento: p.nSeqEvento,
    detalhe: {
      descEvento: tabela.eventos['110110'].descEvento,
      infCorrecao: p.correcoes.map((c) => ({
        grupoAlterado: c.grupoAlterado,
        campoAlterado: c.campoAlterado,
        valorAlterado: c.valorAlterado,
        ...(c.nroItemAlterado === undefined ? {} : { nroItemAlterado: String(c.nroItemAlterado) }),
      })),
      xCondUso: CONDICAO_DE_USO,
    },
  };
}

/** O único autorizador que recebe o tipo de evento, qualquer que seja a UF do CT-e, ou `undefined`. */
export function autorizadorDoEvento(tpEvento: CteTipoDeEvento): CteAutorizador | undefined {
  const evento = tabela.eventos[tpEvento];
  return 'autorizador' in evento ? (evento.autorizador as CteAutorizador) : undefined;
}

/** A SVC aceita o tipo de evento: só o cancelamento (N09, rejeição 530). */
export function svcAceita(tpEvento: CteTipoDeEvento): boolean {
  return tabela.eventos[tpEvento].svc;
}

/** O tipo de evento vale para o modelo da chave: 57 ou 67. */
export function eventoAceitaModelo(tpEvento: CteTipoDeEvento, mod: string): boolean {
  return tabela.eventos[tpEvento].modelos.some((m) => String(m) === mod);
}

export function elementoDoEvento(tpEvento: CteTipoDeEvento): string {
  return tabela.eventos[tpEvento].elemento;
}

/**
 * O emitente da chave, autor dos eventos do emissor (N17). A chave de modelo 57 não diz se as 14 posições são um CNPJ ou
 * `000` e um CPF: a série de 920 a 969 é a de pessoa física, e fora dela vale o que o validador reconhecer.
 */
export function autorDaChave(c: ChaveAcesso): { CNPJ: string } | { CPF: string } {
  const [de, ate] = regras.series.cpf as [number, number];
  const serie = Number(c.serie);
  const pessoaFisica = (serie >= de && serie <= ate) || c.cnpj === undefined;
  return pessoaFisica && c.cpf !== undefined ? { CPF: c.cpf } : { CNPJ: c.emitente };
}
