/**
 * Validação de um documento pelas regras da NT 2025.002, com os dois relógios do `@sinete/core`: o de emissão decide
 * quais regras estão implantadas no ambiente e as regras que a NT amarra ao ano de emissão (alíquotas, crédito
 * presumido em condição suspensiva, competência da ZFM); o de fato gerador decide as tabelas (CST, cClassTrib,
 * cCredPres, reduções) do `@sinete/ibs-cbs-dados`.
 */
import type { ContextoDeTempo, RegimeDaVirada } from '@sinete/core';
import { ErroDeConfiguracao, exigirRegimeDaVirada, regimeNaData } from '@sinete/core';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import { DESLOCAMENTO_BRASILIA_MIN, dataCivil } from '@sinete/ibs-cbs-dados';
import type { ProvedorDeAliquotas } from '../aliquotas/index.ts';
import type { Roc } from '../calcular/index.ts';
import { exigirFormatoDosDados } from '../formato.ts';
import type { ContextoDaRegra, Regra } from './rules.ts';
import { REGRAS } from './rules.ts';
import type { Ambiente, DescricaoDaRegra, DocumentoDasRegras, RelatorioDeValidacao, Violacao } from './types.ts';

export interface ValidarOpcoes {
  readonly dataset: DatasetIbsCbs;
  readonly tempo: ContextoDeTempo;
  readonly ambiente: Ambiente;
  /** Deslocamento do fuso do emitente em minutos (padrão: Brasília). */
  readonly deslocamentoMin?: number;
  /** Alíquotas vigentes, para a UB56-20 (a partir de 2027). */
  readonly aliquotas?: ProvedorDeAliquotas;
  /**
   * Avalia todas as regras pelo texto mais novo da NT, inclusive as ainda não implantadas na data de emissão (para se
   * antecipar). As que a NT removeu ficam de fora.
   */
  readonly ignorarAtivacao?: boolean;
  /** Regras avaliadas; padrão: `REGRAS`. */
  readonly regras?: readonly Regra[];
  /**
   * Regime de 01/01 a 28/02/2027, o mesmo do cálculo. As alíquotas da nota são conferidas por ele, e o que a NT de hoje
   * recusaria sai à parte, em `recusasPelaNt`.
   */
  readonly regimeDaVirada?: RegimeDaVirada;
}

/** A regra está implantada para o documento na data de emissão e no ambiente, e a NT ainda não a removeu. */
export function ativa(
  regra: DescricaoDaRegra,
  documento: DocumentoDasRegras,
  ambiente: Ambiente,
  emissao: string,
): boolean {
  if (!regra.modelos.includes(documento.modelo)) return false;
  const regimeRegular = documento.tpRegimeIBSCBS === '1';
  const window = regra.ativacao.find(
    (a) =>
      (a.crt === undefined || a.crt.includes(documento.crt)) &&
      (a.regimeRegular === undefined || a.regimeRegular === regimeRegular),
  );
  if (window === undefined || window[ambiente] > emissao) return false;
  return window.fim === undefined || emissao <= window.fim[ambiente];
}

export function validar(documento: DocumentoDasRegras, opcoes: ValidarOpcoes): RelatorioDeValidacao {
  if (!documento || !Array.isArray(documento.itens)) throw new ErroDeConfiguracao('documento sem itens');
  exigirFormatoDosDados(opcoes.dataset);
  if (opcoes.ambiente !== 'producao' && opcoes.ambiente !== 'homologacao') {
    throw new ErroDeConfiguracao(`ambiente inválido: ${String(opcoes.ambiente)}`);
  }
  const offset = opcoes.deslocamentoMin ?? DESLOCAMENTO_BRASILIA_MIN;
  const emission = dataCivil(opcoes.tempo.emissao.agora(), offset);
  const factDate = dataCivil(opcoes.tempo.fatoGerador.agora(), offset);
  const regime = exigirRegimeDaVirada(opcoes.regimeDaVirada);
  const ativas: Regra[] = [];
  const inactive: string[] = [];
  for (const rule of opcoes.regras ?? REGRAS) {
    const active = opcoes.ignorarAtivacao
      ? rule.modelos.includes(documento.modelo) && !rule.ativacao.every((a) => a.fim !== undefined)
      : ativa(rule, documento, opcoes.ambiente, emission);
    if (active) ativas.push(rule);
    else inactive.push(rule.id);
  }
  const avaliar = (regimeDaVirada: RegimeDaVirada): Violacao[] => {
    const ctx: ContextoDaRegra = {
      documento: documento,
      conteudo: opcoes.dataset.em(factDate, regimeDaVirada),
      emissao: emission,
      dataDoFato: factDate,
      ambiente: opcoes.ambiente,
      ignorarAtivacao: opcoes.ignorarAtivacao === true,
      regimeDaVirada,
      ...(opcoes.aliquotas ? { aliquotas: opcoes.aliquotas } : {}),
    };
    const violations: Violacao[] = [];
    for (const rule of ativas) {
      rule.conferir(ctx, (item, message) =>
        violations.push({
          regra: rule.id,
          cStat: rule.cStat,
          ...(item === undefined ? {} : { item }),
          message,
          fonte: rule.fonte,
        }),
      );
    }
    return violations;
  };
  const violations = avaliar(regime);
  // A NT confere pela emissão, com as alíquotas de 2027. Até 28/02/2027 ela aceita também as de 2026 (v1.62: exceção 4 da
  // UB18-10 e da UB37-10 e exceção 7 da UB56-20). A alíquota que não é de nenhum dos dois anos já está em `violacoes`.
  const aceitaAsDe2026 = regimeNaData(emission, regime) !== undefined;
  const noPeriodo = [emission, factDate].some((d) => regimeNaData(d, regime) !== undefined);
  const recusasPelaNt =
    noPeriodo && regime !== '2027'
      ? avaliar('2027').filter(
          (v) =>
            !violations.some((x) => x.regra === v.regra && x.item === v.item) &&
            !(aceitaAsDe2026 && COM_AS_DUAS_ALIQUOTAS.has(v.regra)),
        )
      : [];
  return {
    violacoes: violations,
    recusasPelaNt,
    avaliadas: ativas.map((r) => r.id),
    inativas: inactive,
    dataDaEmissao: emission,
    dataDoFato: factDate,
  };
}

/** Regras de alíquota que aceitam a de 2026 e a de 2027 na emissão até 28/02/2027 (NT 2025.002 v1.62). */
const COM_AS_DUAS_ALIQUOTAS: ReadonlySet<string> = new Set(['UB18-10', 'UB37-10', 'UB56-20']);

/** Documento para `validar` a partir do `Roc` do motor, com os campos de identificação que o `Roc` não tem. */
export function documentoDoRoc(
  roc: Roc,
  identificacao: Omit<DocumentoDasRegras, 'itens' | 'IBSCBSTot' | 'gCompraGov'> & {
    readonly itens?: readonly Omit<DocumentoDasRegras['itens'][number], 'IBSCBS'>[];
  },
): DocumentoDasRegras {
  const { itens: extra, ...rest } = identificacao;
  return {
    ...rest,
    ...(roc.oper ? { gCompraGov: roc.oper.gCompraGov } : {}),
    itens: roc.itens.map((it) => ({ ...extra?.find((x) => x.nItem === it.nItem), nItem: it.nItem, IBSCBS: it.IBSCBS })),
    IBSCBSTot: roc.total.IBSCBSTot,
  };
}
