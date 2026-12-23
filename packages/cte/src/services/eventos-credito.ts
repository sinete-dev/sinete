/**
 * Apropriação do crédito presumido de IBS e CBS (211110) e o estorno dela (211111), do tomador do CT-e emitido por
 * transportador autônomo (NFF ou PAA) ou MEI. Fonte: NT 2026.004 v1.02, itens 10 e 11. O `cCredPres` é conferido na
 * tabela do `@sinete/ibs-cbs-dados`.
 */

import type { DatasetIbsCbs, RegistroCredPres } from '@sinete/ibs-cbs-dados';
import { lerChaveAcesso } from '@sinete/validators';
import { Decimal, lerDecimal } from '../decimal.ts';
import type { evApropriaCredPres as EvApropriaCredPres } from '../schemas/eventos/4.00.ts';
import { evApropriaCredPres, evEstornoApropCredPres } from '../schemas/eventos/4.00.ts';
import type { EventoPronto } from './eventos.ts';
import { textos } from './eventos.ts';
import type { AutorTomador, EventoDaChave } from './eventos-operacao.ts';
import { autor, preparar } from './eventos-operacao.ts';

/** Crédito presumido de um tributo. */
export interface CreditoPresumidoCte {
  /** Percentual, com duas a quatro casas (`5.60`). */
  readonly pCredPres: string;
  /** `vBCCredPres` × `pCredPres`, com tolerância de 0,01. */
  readonly vCredPres: string;
}

export interface ApropriacaoCreditoPresumidoCte extends EventoDaChave {
  readonly tomador: AutorTomador;
  /** Base de cálculo do crédito. */
  readonly vBCCredPres: string;
  /** Código da tabela cCredPres (`02`: transporte por autônomo ou MEI). */
  readonly cCredPres: string;
  readonly ibs?: CreditoPresumidoCte;
  readonly cbs?: CreditoPresumidoCte;
  /**
   * O tomador declara que já pagou o transportador (LC 214/2025, art. 126, § 5º, II), sujeito às sanções legais. O texto
   * da declaração vai no evento. Exigida conforme o `cCredPres`.
   */
  readonly declaraPagamento?: boolean;
}

export interface EstornoCreditoPresumidoCte extends EventoDaChave {
  readonly tomador: AutorTomador;
  /** Protocolo de autorização do CT-e. */
  readonly nProt: string;
  /** Protocolo do evento de apropriação. */
  readonly nProtApropCredPres: string;
  /** `nSeqEvento` do evento de apropriação. */
  readonly nSeqApropriacao: number;
  readonly vCredPresIBS: string;
  readonly vCredPresCBS: string;
}

// A literal sem acentos, uma das duas do schema: sobrevive a quem regrave o XML em outra codificação.
const DECLARACAO: NonNullable<EvApropriaCredPres['xDecPag']> =
  'Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico a que se refere este evento: I – ja ter efetuado o pagamento integral do valor da prestacao do servico ao transportador, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II – estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.';

const CENTESIMO: Decimal = Decimal.parse('0.01');

/** O que as regras 06 a 16 leem do evento. */
export interface DadosDoCredito {
  readonly vBCCredPres: string;
  readonly ibs?: CreditoPresumidoCte | undefined;
  readonly cbs?: CreditoPresumidoCte | undefined;
  readonly declara: boolean;
}

/** A regra que não passou: campo da entrada, mensagem, regra e rejeição. */
export type FalhaDoCredito = readonly [caminho: string, mensagem: string, regra: string, cStat: string];

function valorConfere(base: string, c: CreditoPresumidoCte): boolean {
  const [vBC, p, v] = [lerDecimal(base), lerDecimal(c.pCredPres), lerDecimal(c.vCredPres)];
  // O número inválido já é ocorrência do schema.
  if (vBC === undefined || p === undefined || v === undefined) return true;
  const diferenca = vBC.mul(p).mul(CENTESIMO).sub(v);
  return (diferenca.isNegative() ? diferenca.neg() : diferenca).cmp(CENTESIMO) <= 0;
}

const TRIBUTOS = [
  { nome: 'IBS', campo: 'ibs', grupo: 'gIBSCredPres', regras: ['09', '1064', '10', '1065', '11', '1066'] },
  { nome: 'CBS', campo: 'cbs', grupo: 'gCBSCredPres', regras: ['12', '1067', '13', '1068', '14', '1069'] },
] as const;

/** O registro do código na tabela, como o XML o escreve (`02`). */
export function registroCredPres(dataset: DatasetIbsCbs, cCredPres: string): RegistroCredPres | undefined {
  return dataset.tabelas.credPres.find((r) => r.chave === cCredPres);
}

/** Regras 06 a 16 da NT 2026.004, item 10, na ordem dela. O simulador usa a primeira falha. */
export function conferirCredito(c: RegistroCredPres | undefined, d: DadosDoCredito): readonly FalhaDoCredito[] {
  if (c === undefined) return [['cCredPres', 'código de crédito presumido inexistente', '06', '1061']];
  const { viaEvento, modelos, grupos, exigeDeclaracaoDePagamento } = c;
  const falhas: FalhaDoCredito[] = [];
  if (!viaEvento) falhas.push(['cCredPres', 'o código não aceita apropriação por evento', '07', '1062']);
  if (!modelos.includes(57)) falhas.push(['cCredPres', 'o código não vale para CT-e', '08', '1063']);
  for (const { nome, campo, grupo, regras } of TRIBUTOS) {
    const [rVedado, cVedado, rExigido, cExigido, rValor, cValor] = regras;
    const g = d[campo];
    if (g !== undefined && grupos[grupo] === 'vedado') {
      falhas.push([campo, `o código não dá crédito presumido de ${nome}`, rVedado, cVedado]);
    }
    if (g === undefined && grupos[grupo] === 'obrigatorio') {
      falhas.push([campo, `o código exige o crédito presumido de ${nome}`, rExigido, cExigido]);
    }
    if (g !== undefined && !valorConfere(d.vBCCredPres, g)) {
      falhas.push([`${campo}.vCredPres`, 'difere de vBCCredPres vezes pCredPres', rValor, cValor]);
    }
  }
  if (exigeDeclaracaoDePagamento && !d.declara) {
    falhas.push(['declaraPagamento', 'o código exige a declaração de pagamento ao transportador', '15', '1070']);
  }
  if (!exigeDeclaracaoDePagamento && d.declara) {
    falhas.push(['declaraPagamento', 'o código não aceita a declaração de pagamento', '16', '1071']);
  }
  return falhas;
}

export function prepararApropriacao(p: ApropriacaoCreditoPresumidoCte, dataset: DatasetIbsCbs): EventoPronto {
  let quem: EventoPronto['autor'];
  const e = preparar('211110', p, evApropriaCredPres, ['vBCCredPres', 'cCredPres'], (issues) => {
    quem = autor(issues, p.tomador);
    for (const { campo, grupo } of TRIBUTOS) {
      const g = p[campo];
      if (g === undefined) continue;
      textos(issues, p, evApropriaCredPres, [
        [`${campo}.pCredPres`, `${grupo}.pCredPres`],
        [`${campo}.vCredPres`, `${grupo}.vCredPres`],
      ]);
    }
    const c = registroCredPres(dataset, p.cCredPres);
    for (const [caminho, mensagem, regra, cStat] of conferirCredito(c, {
      ...p,
      declara: p.declaraPagamento === true,
    })) {
      issues.regra(caminho, 'combinacao_invalida', mensagem, [regra, cStat]);
    }
  });
  return {
    ...e,
    ...(quem === undefined ? {} : { autor: quem }),
    detalhe: {
      ...e.detalhe,
      ...(p.ibs === undefined ? {} : { gIBSCredPres: { ...p.ibs } }),
      ...(p.cbs === undefined ? {} : { gCBSCredPres: { ...p.cbs } }),
      ...(p.declaraPagamento === true ? { xDecPag: DECLARACAO } : {}),
    },
  };
}

export function prepararEstorno(p: EstornoCreditoPresumidoCte): EventoPronto {
  let quem: EventoPronto['autor'];
  const campos = ['nProt', 'nProtApropCredPres', 'vCredPresIBS', 'vCredPresCBS'] as const;
  const e = preparar('211111', p, evEstornoApropCredPres, campos, (issues) => {
    quem = autor(issues, p.tomador);
    const n = p.nSeqApropriacao;
    if (!(Number.isInteger(n) && n >= 1 && n <= 999)) {
      issues.add('nSeqApropriacao', 'campo_invalido', 'deve ser um inteiro de 1 a 999');
    }
  });
  const { nProt, nProtApropCredPres, vCredPresIBS, vCredPresCBS, descEvento } = e.detalhe;
  const lida = lerChaveAcesso(p.chave);
  const idEvento = `${lida.ok ? lida.valor.chave : p.chave}211110${String(p.nSeqApropriacao).padStart(3, '0')}`;
  return {
    ...e,
    ...(quem === undefined ? {} : { autor: quem }),
    detalhe: { descEvento, nProt, nProtApropCredPres, idEvento, vCredPresIBS, vCredPresCBS },
  };
}
