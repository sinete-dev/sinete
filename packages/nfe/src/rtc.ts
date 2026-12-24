/**
 * A calculadora padrão de IBS/CBS do `montarNfe`: a porta `CalculadoraIbsCbs` implementada sobre o motor do sinete.
 *
 * Para cada item classificado, monta a operação do `@sinete/ibs-cbs/calcular` (CST, cClassTrib, base, local da operação,
 * compra governamental), calcula com o dataset do `@sinete/ibs-cbs-dados` e as alíquotas do `@sinete/ibs-cbs/aliquotas`, confere o
 * resultado pelas regras da NT 2025.002 do `@sinete/ibs-cbs/validar` e devolve o grupo `IBSCBS` de cada item na forma
 * lexical do leiaute. Erro de classificação, regime não suportado, alíquota desconhecida e violação de regra voltam
 * como ocorrências (`Ocorrencia`) no caminho do item: a nota não é montada, e nunca sai valor zerado no lugar.
 *
 * O dataset embarcado (~2 MB de JSON) só é importado na primeira nota com item classificado, por `import()` dinâmico:
 * quem usa o pacote para ler XML, eventos ou Distribuição DF-e não o carrega, e um bundler com code splitting o põe num
 * chunk à parte.
 */

import type { Ocorrencia } from '@sinete/core';
import { contextoDeTempo, ehUf, relogioFixo, ufPorCUf } from '@sinete/core';
import type { ProvedorDeAliquotas } from '@sinete/ibs-cbs/aliquotas';
import { aliquotasOficiais, ErroAliquotaDesconhecida } from '@sinete/ibs-cbs/aliquotas';
import type {
  CreditoPresumido,
  CreditoPresumidoTributo,
  CreditoPresumidoZfm,
  IBSCBS,
  ItemClassificado,
  LocalDaOperacao,
  Monofasia,
  OperacaoClassificada,
  Roc,
  SimplesNacional,
  TpEnteGov,
} from '@sinete/ibs-cbs/calcular';
import { calcular, ErroClassificacao, ErroRegimeNaoSuportado } from '@sinete/ibs-cbs/calcular';
import type { Regra } from '@sinete/ibs-cbs/validar';
import { documentoDoRoc, validar } from '@sinete/ibs-cbs/validar';
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import { Decimal } from './decimal.ts';
import type { ApuracaoIbsCbs, TributacaoDoSimples } from './model.ts';
import type {
  AliquotaIbsCbsInformada,
  CalculadoraIbsCbs,
  PedidoIbsCbsItem,
  PedidoIbsCbsNota,
  RecusaPelaNt,
  RespostaIbsCbs,
} from './ports.ts';

/** Grupo `IBSCBS` do item, como o `@sinete/nfe` o recebe. */
export type GrupoIbsCbs = RespostaIbsCbs['itens'][number]['IBSCBS'];

export interface CalculadoraIbsCbsOpcoes {
  /**
   * Dataset do IBS/CBS. Padrão: o embarcado no `@sinete/ibs-cbs-dados`, importado sob demanda na primeira nota
   * (`carregarDatasetEmbarcado`). Informe um bundle verificado em runtime (`conferirDataset`) para usar dados de outra
   * origem, ou o `datasetEmbarcado()` já carregado para o cálculo ser síncrono.
   */
  readonly dataset?: DatasetIbsCbs;
  /** Alíquotas. Padrão: `aliquotasOficiais()` do `@sinete/ibs-cbs/aliquotas`; troque por um provedor com alíquotas informadas. */
  readonly aliquotas?: ProvedorDeAliquotas;
  /**
   * Base do IBS/CBS do item que não trouxe `vBC`, em texto com até 2 casas. A SEFAZ não confere a composição da base
   * (a NT 2026.008 removeu a UB16-10), e o sinete não presume uma: sem esta função, item sem `vBC` vira ocorrência
   * `ibscbs_base_ausente` em vez de uma base presumida.
   */
  readonly base?: (item: PedidoIbsCbsItem, nota: PedidoIbsCbsNota) => string;
  /**
   * Receita bruta do item com `gTribSN` que não a trouxe, nem os valores já calculados, em texto com até 2 casas. É a base do IBS e da CBS pagos pelo Simples
   * Nacional, e não é o `vBC`. A NT 2026.005 não diz como apurá-la: confirme com a contabilidade.
   */
  readonly receitaBruta?: (item: PedidoIbsCbsItem, nota: PedidoIbsCbsNota) => string;
  /**
   * Regras da NT 2025.002 conferidas sobre os grupos produzidos (`@sinete/ibs-cbs/validar`). Padrão: as implantadas na data
   * de emissão e no ambiente. `false` desliga; `{ rules }` troca a lista.
   */
  readonly regras?: false | { readonly regras?: readonly Regra[]; readonly ignorarAtivacao?: boolean };
  /**
   * Fuso em que a calculadora lê o dia do fato gerador e o da emissão, em minutos, para o pedido que não o traz. O do
   * `montarNfe` sempre traz o do `dhEmi`, que prevalece: o total da nota segue o mesmo dia. Sem os dois, Brasília (-180).
   */
  readonly deslocamentoMin?: number;
}

const BASE = /^\d{1,13}(\.\d{1,2})?$/;

/** Texto decimal sem zeros à direita, para comparar valores com escalas diferentes (`'0.00'` e `'0'`). */
function normalizado(v: string): string {
  const [int = '0', frac = ''] = v.split('.');
  const f = frac.replace(/0+$/, '');
  const i = int.replace(/^0+(?=\d)/, '');
  return f === '' ? i : `${i}.${f}`;
}

const caminho = (nItem: number): string => `itens[${nItem - 1}].impostos.ibsCbs`;

/** As alíquotas da monofasia, que são sempre de quem emite: o pacote não escolhe a alíquota pelo produto. */
function aliquotasMonofasicas(nItem: number, m: PedidoIbsCbsItem['gIBSCBSMono']): AliquotaIbsCbsInformada[] {
  const folhas = (grupo: object, caminho: string): AliquotaIbsCbsInformada[] =>
    Object.entries(grupo).flatMap(([k, v]) => {
      const campo = caminho === '' ? k : `${caminho}.${k}`;
      if (!(v instanceof Decimal)) return folhas(v as object, campo);
      if (!/^(adRem|pAliq)/.test(k)) return [];
      const doIbs = k === 'pAliqMonoUF' ? 'IBSUF' : k === 'pAliqMonoMun' ? 'IBSMun' : 'IBS';
      const tributo = campo.startsWith('gCBS') ? 'CBS' : doIbs;
      return [
        {
          nItem,
          tributo,
          valor: v.toString(),
          motivo: 'monofasia: alíquota informada na classificação do item',
          campo,
        },
      ];
    });
  return folhas(m ?? {}, '');
}

/** Grupo com os decimais em texto, como o motor recebe. */
function textos(grupo: object): object {
  return Object.fromEntries(
    Object.entries(grupo).map(([k, v]) => [k, v instanceof Decimal ? v.toString() : textos(v as object)]),
  );
}

/** UF do município pelo código IBGE (os dois primeiros dígitos são o cUF). */
function ufDoMunicipio(cMun: string): string | undefined {
  return ufPorCUf(cMun.slice(0, 2))?.sigla;
}

/**
 * Local da operação para as alíquotas próprias de UF e município: o `cMunFGIBS` informado (campo B12a da NT
 * 2025.002, município de ocorrência do fato gerador do IBS/CBS), senão o destino da mercadoria (entrega ou
 * destinatário, pela LC 214/2025, art. 11, o local da entrega), senão o emitente. Destino no exterior cai no emitente.
 */
export function localDaOperacao(nota: PedidoIbsCbsNota): LocalDaOperacao {
  if (nota.cMunFGIBS !== undefined) {
    const uf = ufDoMunicipio(nota.cMunFGIBS);
    if (uf !== undefined) return { uf, cMun: nota.cMunFGIBS };
  }
  const d = nota.destino;
  if (d !== undefined && d.UF !== 'EX' && ehUf(d.UF)) return { uf: d.UF, cMun: d.cMun };
  return { uf: nota.emitente.UF, cMun: nota.emitente.cMun };
}

/** O crédito presumido como o motor o recebe, com as duas exceções da UB120-20 que dependem do item e do emitente. */
function creditoDoMotor(it: PedidoIbsCbsItem, nota: PedidoIbsCbsNota): CreditoPresumido {
  const c = it.gCredPresOper as NonNullable<PedidoIbsCbsItem['gCredPresOper']>;
  const tributo = (g: NonNullable<typeof c.gIBSCredPres>): CreditoPresumidoTributo => ({
    pCredPres: g.pCredPres.toString(),
    ...(g.condicional === true ? { condicional: true } : {}),
  });
  return {
    cCredPres: Number(c.cCredPres),
    vBCCredPres: c.vBCCredPres.toFixed(2),
    ...(c.gIBSCredPres === undefined ? {} : { ibs: tributo(c.gIBSCredPres) }),
    ...(c.gCBSCredPres === undefined ? {} : { cbs: tributo(c.gCBSCredPres) }),
    ...(it.indBemMovelUsado === '1' ? { bemMovelUsado: true } : {}),
    ...(nota.emitente.ISUFEmit === undefined ? {} : { emitenteNaSuframa: true }),
    ...(c.declaracaoDePagamento === true ? { declaracaoDePagamento: true } : {}),
  };
}

const apuracao = (g: ApuracaoIbsCbs<Decimal>): { competApur: string; vIBS: string; vCBS: string } => ({
  competApur: g.competApur,
  vIBS: g.vIBS.toFixed(2),
  vCBS: g.vCBS.toFixed(2),
});

/** Os valores do `gTribSN`: receita bruta x alíquota, com 2 casas por item. O que falta ou não fecha vira ocorrência. */
function simplesDoMotor(
  it: PedidoIbsCbsItem,
  g: TributacaoDoSimples<Decimal>,
  nota: PedidoIbsCbsNota,
  options: CalculadoraIbsCbsOpcoes,
  issues: Ocorrencia[],
): SimplesNacional {
  const path = `${caminho(it.nItem)}.classificacao.gTribSN`;
  // Os dois valores informados dispensam a receita bruta: a devolução repete os do XML de quem vendeu.
  const completo = g.gCBSSN.vCBSSN !== undefined && (g.gIBSSN === undefined || g.gIBSSN.vIBSSN !== undefined);
  const daOpcao = g.receitaBruta === undefined && !completo ? options.receitaBruta?.(it, nota) : undefined;
  const valida = daOpcao === undefined || BASE.test(daOpcao);
  if (!valida)
    issues.push({
      caminho: `${path}.receitaBruta`,
      code: 'decimal_invalido',
      mensagem: daOpcao,
      origem: 'montagem',
    });
  const receita = g.receitaBruta ?? (daOpcao === undefined || !valida ? undefined : Decimal.of(daOpcao));
  const { gIBSSN, gCBSSN } = g;
  const somaDaUniao = nota.compraGov?.tpEnteGov === '1' && gIBSSN?.pIBSSN.isZero() === true;
  let falta = false;
  const valor = (campo: string, aliquota: Decimal, informado: Decimal | undefined): string => {
    if (receita === undefined) {
      if (informado === undefined) falta = true;
      return (informado ?? Decimal.ZERO).toFixed(2);
    }
    const calculado = receita.percent(aliquota).round(2, 'HALF_EVEN');
    // Na compra da União, o informado soma dois valores já arredondados: um centavo é do arredondamento.
    if (informado !== undefined && somaDaUniao && !informado.minus(calculado).abs().gt('0.01'))
      return calculado.toFixed(2);
    // Na nota complementar e na de ajuste, o valor completa outra nota e não segue a conta do item.
    if (informado !== undefined && !informado.eq(calculado) && nota.finNFe !== '2' && nota.finNFe !== '3')
      issues.push({
        caminho: `${path}.${campo}`,
        code: 'valor_divergente',
        mensagem: `valor informado difere da receita bruta x alíquota efetiva (${calculado.toFixed(2)})`,
        origem: 'entrada',
      });
    return (informado ?? calculado).toFixed(2);
  };
  const simples: SimplesNacional = {
    ...(gIBSSN === undefined
      ? {}
      : { gIBSSN: { pIBSSN: gIBSSN.pIBSSN.toString(), vIBSSN: valor('gIBSSN.vIBSSN', gIBSSN.pIBSSN, gIBSSN.vIBSSN) } }),
    gCBSSN: { pCBSSN: gCBSSN.pCBSSN.toString(), vCBSSN: valor('gCBSSN.vCBSSN', gCBSSN.pCBSSN, gCBSSN.vCBSSN) },
    ...(it.tributacaoRegular === undefined ? {} : { tributacaoRegular: it.tributacaoRegular }),
  };
  if (falta && valida)
    issues.push({
      caminho: `${path}.receitaBruta`,
      code: 'campo_obrigatorio',
      mensagem:
        'informe a receita bruta do item, ou CalculadoraIbsCbsOpcoes.receitaBruta, ou os valores do gTribSN já calculados: a NT 2026.005 não diz qual é a base, e o sinete não presume uma',
      origem: 'entrada',
    });
  return simples;
}

/** Converte o grupo do motor para o do leiaute: os códigos numéricos do motor viram texto. */
function grupoDoLeiaute(g: IBSCBS, indDoacao: '1' | undefined): GrupoIbsCbs {
  const { gCredPresOper, gCredPresIBSZFM, ...resto } = g;
  const zfm = resto.gIBSCBS?.gCBS.gALCZFMCBS;
  return {
    ...resto,
    ...(resto.gIBSCBS === undefined || zfm === undefined
      ? {}
      : {
          gIBSCBS: {
            ...resto.gIBSCBS,
            gCBS: { ...resto.gIBSCBS.gCBS, gALCZFMCBS: { ...zfm, tpALCZFMCBS: String(zfm.tpALCZFMCBS) } },
          },
        }),
    ...(indDoacao === undefined ? {} : { indDoacao }),
    ...(gCredPresOper === undefined
      ? {}
      : { gCredPresOper: { ...gCredPresOper, cCredPres: String(gCredPresOper.cCredPres).padStart(2, '0') } }),
    ...(gCredPresIBSZFM === undefined
      ? {}
      : {
          gCredPresIBSZFM: {
            ...gCredPresIBSZFM,
            tpCredPresIBSZFM: String(gCredPresIBSZFM.tpCredPresIBSZFM),
          },
        }),
  } as GrupoIbsCbs;
}

/**
 * Erro do motor ou das alíquotas como uma ocorrência no caminho do item (o primeiro, quando o erro não diz o item).
 * `semAliquota` acha o item que pediu a alíquota desconhecida: o erro do provedor diz o tributo e a data, não o item.
 */
function ocorrenciaDoMotor(
  e: unknown,
  itens: readonly PedidoIbsCbsItem[],
  semAliquota: () => number | undefined,
): Ocorrencia | undefined {
  if (e instanceof ErroClassificacao || e instanceof ErroRegimeNaoSuportado) {
    const path = e.item !== undefined ? caminho(e.item) : caminho(itens[0]?.nItem ?? 1);
    return { caminho: path, code: e.code, mensagem: e.message, origem: 'entrada' };
  }
  // Alíquota que o sinete não conhece para a data: falta de dado do pacote, não da nota.
  if (e instanceof ErroAliquotaDesconhecida) {
    const n = semAliquota() ?? itens[0]?.nItem ?? 1;
    return { caminho: caminho(n), code: e.code, mensagem: e.message, origem: 'montagem' };
  }
  return undefined;
}

/**
 * O primeiro item (pela ordem de `nItem`, a do motor) cujo cálculo sozinho pede uma alíquota desconhecida. Só roda na
 * recusa, para pôr a ocorrência no item em vez de na nota.
 */
function primeiroItemSemAliquota(
  op: OperacaoClassificada,
  calc: (op: OperacaoClassificada) => unknown,
): number | undefined {
  for (const it of [...op.itens].sort((a, b) => a.n - b.n)) {
    try {
      calc({ ...op, itens: [it] });
    } catch (e) {
      if (e instanceof ErroAliquotaDesconhecida) return it.n;
    }
  }
  return undefined;
}

let embarcado: Promise<DatasetIbsCbs> | undefined;

/**
 * O dataset embarcado no `@sinete/ibs-cbs-dados`, importado sob demanda (`import()` dinâmico) e carregado uma vez por
 * processo. É o que a calculadora padrão usa quando `dataset` não é informado; chamar antes só adianta a carga. Se o
 * import falhar, a próxima chamada tenta de novo.
 */
export function carregarDatasetEmbarcado(): Promise<DatasetIbsCbs> {
  embarcado ??= import('@sinete/ibs-cbs-dados/embarcado').then(
    (m) => m.datasetEmbarcado(),
    (e: unknown) => {
      embarcado = undefined;
      throw e;
    },
  );
  return embarcado;
}

/**
 * Cria a calculadora de IBS/CBS sobre o motor do sinete. O `montarNfe` usa uma com as opções padrão quando
 * `opcoes.ibsCbs` não é informado; crie a sua para trocar dataset, alíquotas, base ou regras. Com `dataset` informado
 * o cálculo é síncrono; sem ele, a primeira chamada espera o import do dataset embarcado.
 */
export function calculadoraIbsCbs(opcoes: CalculadoraIbsCbsOpcoes = {}): CalculadoraIbsCbs {
  const rates = opcoes.aliquotas ?? aliquotasOficiais();
  const dataset = opcoes.dataset;
  return {
    calcular(request: {
      readonly nota: PedidoIbsCbsNota;
      readonly itens: readonly PedidoIbsCbsItem[];
    }): RespostaIbsCbs | Promise<RespostaIbsCbs> {
      if (dataset !== undefined) return calcularCom(dataset, rates, opcoes, request);
      return carregarDatasetEmbarcado().then((ds) => calcularCom(ds, rates, opcoes, request));
    },
  };
}

function calcularCom(
  dataset: DatasetIbsCbs,
  rates: ProvedorDeAliquotas,
  options: CalculadoraIbsCbsOpcoes,
  {
    nota,
    itens,
  }: {
    readonly nota: PedidoIbsCbsNota;
    readonly itens: readonly PedidoIbsCbsItem[];
  },
): RespostaIbsCbs {
  const issues: Ocorrencia[] = [];
  const classificados: ItemClassificado[] = [];
  for (const it of itens) {
    if (it.cCredPres !== undefined && it.gCredPresOper === undefined) {
      // O código sozinho não diz a base nem os percentuais.
      issues.push({
        caminho: caminho(it.nItem),
        code: 'ibscbs_nao_suportado',
        mensagem:
          'só o código do crédito presumido (cCredPres) não basta: informe a base e os percentuais em classificacao.gCredPresOper',
        origem: 'entrada',
      });
      continue;
    }
    const simplesNacional = it.gTribSN && simplesDoMotor(it, it.gTribSN, nota, options, issues);
    // Sem gIBSCBS não há base: a da monofasia vai no próprio grupo, e os outros três já vêm apurados.
    const semBase =
      it.tributacaoRegular === 'sem_grupo' ||
      (it.gIBSCBSMono ?? it.gTransfCred ?? it.gAjusteCompet ?? it.gCredPresIBSZFM) !== undefined;
    const base = semBase ? '0.00' : it.vBC !== undefined ? it.vBC.toFixed(2) : options.base?.(it, nota);
    if (base === undefined) {
      issues.push({
        caminho: `${caminho(it.nItem)}.classificacao.vBC`,
        code: 'ibscbs_base_ausente',
        mensagem:
          'informe vBC do IBS/CBS ou CalculadoraIbsCbsOpcoes.base: o sinete não presume a base. As CST sem base levam o próprio grupo: 620 gIBSCBSMono, 800 gTransfCred, 810 gCredPresIBSZFM e 811 gAjusteCompet',
        origem: 'entrada',
      });
      continue;
    }
    if (!BASE.test(base)) {
      // Da entrada quando é o vBC do item; da montagem quando veio da função `base` das opções.
      issues.push({
        caminho: `${caminho(it.nItem)}.classificacao.vBC`,
        code: 'decimal_invalido',
        mensagem: base,
        origem: it.vBC !== undefined ? 'entrada' : 'montagem',
      });
      continue;
    }
    classificados.push({
      n: it.nItem,
      cst: it.CST,
      cClassTrib: it.cClassTrib,
      base,
      quantidade: it.qTrib.toString(),
      unidade: it.uTrib,
      ...(it.gTribRegular === undefined
        ? {}
        : { regular: { cst: it.gTribRegular.CSTReg, cClassTrib: it.gTribRegular.cClassTribReg } }),
      ...(it.gRedBC === undefined
        ? {}
        : {
            reducaoDaBase: {
              ...(it.gRedBC.vRedBCIBS === undefined ? {} : { vRedBCIBS: it.gRedBC.vRedBCIBS.toFixed(2) }),
              ...(it.gRedBC.vRedBCCBS === undefined ? {} : { vRedBCCBS: it.gRedBC.vRedBCCBS.toFixed(2) }),
            },
          }),
      ...(it.gDif === undefined
        ? {}
        : {
            diferimento: {
              IBSUF: it.gDif.pDifUF.toString(),
              IBSMun: it.gDif.pDifMun.toString(),
              CBS: it.gDif.pDifCBS.toString(),
            },
          }),
      ...(it.gCredPresOper === undefined ? {} : { creditoPresumido: creditoDoMotor(it, nota) }),
      ...(it.indTransicao408 === undefined ? {} : { transicaoArt408: true }),
      ...(it.gALCZFMCBS === undefined
        ? {}
        : {
            areaIncentivada: {
              tpALCZFMCBS: Number(it.gALCZFMCBS.tpALCZFMCBS) as 1 | 2,
              ...(it.gALCZFMCBS.nProcSuframa === undefined ? {} : { nProcSuframa: it.gALCZFMCBS.nProcSuframa }),
            },
          }),
      ...(simplesNacional === undefined ? {} : { simplesNacional }),
      ...(it.gIBSCBSMono === undefined ? {} : { monofasia: textos(it.gIBSCBSMono) as Monofasia }),
      ...(it.gTransfCred === undefined ? {} : { transferenciaDeCredito: apuracao(it.gTransfCred) }),
      ...(it.gAjusteCompet === undefined ? {} : { ajusteDeCompetencia: apuracao(it.gAjusteCompet) }),
      ...(it.gCredPresIBSZFM === undefined
        ? {}
        : {
            creditoZfm: {
              competApur: it.gCredPresIBSZFM.competApur,
              tpCredPresIBSZFM: Number(it.gCredPresIBSZFM.tpCredPresIBSZFM) as CreditoPresumidoZfm['tpCredPresIBSZFM'],
              vCredPresIBSZFM: it.gCredPresIBSZFM.vCredPresIBSZFM.toFixed(2),
            },
          }),
      ...(it.gEstornoCred === undefined
        ? {}
        : {
            estornoDeCredito: {
              vIBSEstCred: it.gEstornoCred.vIBSEstCred.toFixed(2),
              vCBSEstCred: it.gEstornoCred.vCBSEstCred.toFixed(2),
              ...(it.gEstornoCred.dPerda === undefined ? {} : { dPerda: it.gEstornoCred.dPerda }),
            },
          }),
    });
  }
  if (issues.length > 0) return { itens: [], ocorrencias: issues };

  const op: OperacaoClassificada = {
    modelo: Number(nota.mod),
    local: localDaOperacao(nota),
    ...(nota.compraGov === undefined
      ? {}
      : {
          compraGovernamental: {
            tpEnteGov: Number(nota.compraGov.tpEnteGov) as TpEnteGov,
            ...(nota.compraGov.tpOperGov === '1' || nota.compraGov.tpOperGov === '2'
              ? { tpOperGov: Number(nota.compraGov.tpOperGov) as 1 | 2 }
              : {}),
          },
        }),
    ...(nota.tpNFDebito === undefined ? {} : { tpNFDebito: nota.tpNFDebito }),
    itens: classificados,
  };
  const time = contextoDeTempo({ emissao: relogioFixo(nota.emissao), fatoGerador: relogioFixo(nota.fatoGerador) });
  // O regime é da nota, não da calculadora: o total, o pagamento e as regras seguem o mesmo valor.
  const virada = nota.regimeDaVirada === undefined ? {} : { regimeDaVirada: nota.regimeDaVirada };
  const deslocamentoMin = nota.deslocamentoMin ?? options.deslocamentoMin;
  const fuso = deslocamentoMin === undefined ? {} : { deslocamentoMin };
  const calc = (o: OperacaoClassificada): Roc =>
    calcular(o, {
      dataset,
      aliquotas: rates,
      tempo: time,
      ...virada,
      ...fuso,
    });
  let roc: Roc;
  try {
    roc = calc(op);
  } catch (e) {
    const issue = ocorrenciaDoMotor(e, itens, () => primeiroItemSemAliquota(op, calc));
    if (issue === undefined) throw e;
    return { itens: [], ocorrencias: [issue] };
  }

  // O redutor da compra governamental vai no ide.gCompraGov como a nota informou, mas o motor calcula com o do
  // dataset: se diferirem, os valores do item não fechariam com o cabeçalho emitido.
  const redutor = roc.oper?.gCompraGov.pRedutor;
  if (
    nota.compraGov !== undefined &&
    redutor !== undefined &&
    normalizado(nota.compraGov.pRedutor.toString()) !== normalizado(redutor)
  ) {
    issues.push({
      caminho: 'gCompraGov.pRedutor',
      code: 'ibscbs_redutor_divergente',
      mensagem: `pRedutor informado (${nota.compraGov.pRedutor.toString()}) difere do vigente no fato gerador (${redutor})`,
      origem: 'entrada',
    });
  }

  let recusasPelaNt: readonly RecusaPelaNt[] | undefined;
  if (options.regras !== false) {
    const doc = documentoDoRoc(roc, {
      modelo: op.modelo as 55 | 65,
      crt: Number(nota.emitente.CRT) as 1 | 2 | 3 | 4,
      finNFe: Number(nota.finNFe) as 1 | 2 | 3 | 4 | 5 | 6,
      ...(nota.emitente.tpRegimeIBSCBS === undefined ? {} : { tpRegimeIBSCBS: nota.emitente.tpRegimeIBSCBS }),
      ...(nota.emitente.ISUFEmit === undefined ? {} : { ISUFEmit: nota.emitente.ISUFEmit }),
      ...(nota.tpNFDebito === undefined ? {} : { tpNFDebito: nota.tpNFDebito }),
      ...(nota.tpNFCredito === undefined ? {} : { tpNFCredito: nota.tpNFCredito }),
      ...(nota.emissaoReferenciada === undefined ? {} : { emissaoReferenciada: nota.emissaoReferenciada }),
      munEmitente: nota.emitente.cMun,
      ...(nota.munDestinatario === undefined ? {} : { munDestinatario: nota.munDestinatario }),
      itens: itens.map((it) => ({
        nItem: it.nItem,
        ncm: it.NCM,
        vProd: it.vProd.toFixed(2),
        qTrib: it.qTrib.toFixed(4),
        ...(it.comb === undefined ? {} : { combustivel: it.comb }),
        bemMovelUsado: it.indBemMovelUsado === '1',
        bemDeCapital: it.indBemMovelUsado === '2' || it.indBemMovelUsado === '3',
      })),
    });
    const report = validar(doc, {
      dataset,
      tempo: time,
      ambiente: nota.ambiente,
      ...virada,
      aliquotas: rates,
      ...fuso,
      ...(options.regras?.regras === undefined ? {} : { regras: options.regras.regras }),
      ...(options.regras?.ignorarAtivacao === undefined ? {} : { ignorarAtivacao: options.regras.ignorarAtivacao }),
    });
    recusasPelaNt = report.recusasPelaNt.map((v) => ({
      regra: v.regra,
      cStat: v.cStat,
      ...(v.item === undefined ? {} : { nItem: v.item }),
      mensagem: v.message,
    }));
    for (const v of report.violacoes) {
      // Regra da identificação (B25.1-30) aponta o campo que veio na entrada; as outras sem item são dos totais.
      const doTipoDeDebito = v.item === undefined && v.regra.startsWith('B25.1-');
      issues.push({
        caminho: doTipoDeDebito ? 'tpNFDebito' : v.item === undefined ? 'total.IBSCBSTot' : caminho(v.item),
        code: 'ibscbs_regra_nt',
        mensagem: `${v.regra} (rejeição ${v.cStat}): ${v.message} [${v.fonte}]`,
        origem: doTipoDeDebito ? 'entrada' : 'montagem',
      });
    }
  }

  const porItem = new Map(itens.map((it) => [it.nItem, it]));
  const informadas: AliquotaIbsCbsInformada[] = roc.itens.flatMap((r) => [
    ...r.aliquotas
      .filter((a) => a.situacao === 'informada')
      .map((a) => ({ nItem: r.nItem, tributo: a.tributo, valor: a.valor, motivo: a.motivo ?? '' })),
    ...aliquotasMonofasicas(r.nItem, porItem.get(r.nItem)?.gIBSCBSMono),
  ]);
  return {
    itens: roc.itens.map((r) => ({
      nItem: r.nItem,
      IBSCBS: grupoDoLeiaute(r.IBSCBS, porItem.get(r.nItem)?.indDoacao),
    })),
    ...(informadas.length === 0 ? {} : { aliquotasInformadas: informadas }),
    ...(recusasPelaNt === undefined ? {} : { recusasPelaNt }),
    ...(issues.length === 0 ? {} : { ocorrencias: issues }),
  };
}
