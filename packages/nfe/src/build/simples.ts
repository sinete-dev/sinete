/**
 * Grupos de IBS e CBS contra o regime do emitente (NT 2026.005 v1.01, itens 2.1 a 2.4). As NTs da NF-e não têm rejeição
 * para o grupo errado, só para a soma do total: sem esta conferência, a nota sairia com o tributo errado cobrado do
 * comprador. A tabela por regime é a do `@sinete/ibs-cbs`.
 */
import type { GruposDoRegime } from '@sinete/ibs-cbs/validar';
import {
  gruposDoRegime,
  itemTributado,
  SIMPLES_OBRIGATORIO_DESDE,
  uniaoSomaIbsNaCbsDoSimples,
} from '@sinete/ibs-cbs/validar';
import type { TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import { Decimal } from '../decimal.ts';
import { D0302A04, D1302 } from '../format.ts';
import type { CodigoOcorrenciaNfe, Issues } from '../issues.ts';
import type { ClassificacaoIbsCbs, DadosNfe, DfeReferenciado, TributacaoDoSimples } from '../model.ts';
import type { PedidoIbsCbsItem } from '../ports.ts';
import type { AvisoNfe } from './build.ts';
import { emitenteDaChave, lerSigilosa, raiz, serieAvulsa } from './chaves.ts';
import { devolveOperacao } from './origem.ts';
import type { Ctx } from './values.ts';

const FONTE = 'NT 2026.005, item 2.3';

interface Problema {
  readonly caminho: string;
  readonly code: CodigoOcorrenciaNfe;
  readonly mensagem: string;
  /** Ausente quando o problema é do emitente. */
  readonly nItem?: number;
}

const cbsNaoZero = (g: NonNullable<TTribNFe['gIBSCBS']>): boolean =>
  [g.gCBS.pCBS, g.gCBS.vCBS].some((v) => !Decimal.of(v).isZero());

/** A tributação regular também zera a CBS: na suspensão (`gTribRegular`), na área incentivada e na transição do art. 408. */
const zeroExplicado = (g: NonNullable<TTribNFe['gIBSCBS']>): boolean =>
  g.gTribRegular !== undefined || g.gCBS.gALCZFMCBS !== undefined || g.gCBS.indTransicao408 !== undefined;

/** A classificação da venda desfeita tem os subgrupos do regime do emitente, que decide o `gIBSCBS` da devolução. */
const cabeNoRegime = (c: ClassificacaoIbsCbs, regime: GruposDoRegime): boolean =>
  regime.gTribSN.length > 0 &&
  regime.gTribSN.includes('gIBSSN') === (c.gTribSN?.gIBSSN !== undefined) &&
  (regime.gIBSCBS || c.vBC === undefined);

/** O `gTribSN` da classificação para o pedido da calculadora, com o que o regime do emitente faz com o `gIBSCBS`. */
export function simplesDoPedido(
  ctx: Ctx,
  entrada: DadosNfe,
  {
    c,
    path,
    diaDoFato,
    n,
  }: { readonly c: ClassificacaoIbsCbs; readonly path: string; readonly diaDoFato: string; readonly n: number },
): Pick<PedidoIbsCbsItem, 'gTribSN' | 'tributacaoRegular'> {
  if (c.gTribSN === undefined) return {};
  const p = `${path}.gTribSN`;
  const recusa = (caminho: string, mensagem: string): void => ctx.issues.add(caminho, 'combinacao_invalida', mensagem);
  // O gCBSSN é obrigatório no leiaute, mas quem usa JavaScript pode não o informar.
  const { receitaBruta, gIBSSN, gCBSSN }: Partial<TributacaoDoSimples> = c.gTribSN;
  let vIBSSN = ctx.opt(gIBSSN?.vIBSSN, `${p}.gIBSSN.vIBSSN`, D1302);
  let vCBSSN = ctx.opt(gCBSSN?.vCBSSN, `${p}.gCBSSN.vCBSSN`, D1302);
  const receita = receitaBruta === undefined ? undefined : ctx.req(receitaBruta, `${p}.receitaBruta`, D1302);
  let pIBSSN = gIBSSN && ctx.req(gIBSSN.pIBSSN, `${p}.gIBSSN.pIBSSN`, D0302A04);
  let pCBSSN = ctx.req(gCBSSN?.pCBSSN, `${p}.gCBSSN.pCBSSN`, D0302A04);

  let tributacaoRegular: PedidoIbsCbsItem['tributacaoRegular'];
  const regime = gruposDoRegime(entrada.emitente.CRT, entrada.emitente.tpRegimeIBSCBS);
  const doRegime = (r: GruposDoRegime): PedidoIbsCbsItem['tributacaoRegular'] =>
    !r.gIBSCBS ? 'sem_grupo' : r.cbsZerada ? 'cbs_zerada' : undefined;
  const vendaUniao = entrada.gCompraGov?.tpEnteGov === '1' && uniaoSomaIbsNaCbsDoSimples(diaDoFato);
  /** Quem já somou informa o `pIBSSN` zero, e nada muda. */
  const passarParaCbs = (): void => {
    if (pIBSSN === undefined || pIBSSN.isZero()) return;
    if ((vIBSSN === undefined) !== (vCBSSN === undefined)) {
      recusa(
        p,
        'na compra da União, o IBS passa para a CBS, e com um valor só não dá para somar: informe o vIBSSN e o vCBSSN, ou nenhum dos dois e a receitaBruta (NT 2026.005, UB115c e UB115f)',
      );
      return;
    }
    pCBSSN = pCBSSN.plus(pIBSSN);
    pIBSSN = Decimal.ZERO;
    if (vIBSSN !== undefined && vCBSSN !== undefined) {
      vCBSSN = vCBSSN.plus(vIBSSN);
      vIBSSN = Decimal.ZERO;
    }
  };
  const recusaUniao = (): void =>
    recusa(
      p,
      'na compra da União, a NT 2026.005 pede no pCBSSN a soma das alíquotas efetivas de IBS e CBS, e neste regime o IBS não é pago pelo Simples Nacional: não há regra publicada para o caso. Com a orientação da contabilidade, informe o grupo em ibsCbs.grupo',
    );
  if (devolveOperacao(entrada)) {
    // Repete a nota de origem (item 2.4). Na venda própria com os subgrupos do regime do emitente, a origem é a dele. No
    // resto, o regime de quem emitiu a origem não está nesta nota: quem o mostra são os grupos.
    const propria = desfazVendaPropria(entrada, n);
    // Quem emite repete a classificação da venda: a soma da União, que a venda fez, vale aqui também.
    if (propria && vendaUniao) passarParaCbs();
    if (propria && vendaUniao && gIBSSN === undefined) recusaUniao();
    else if (propria && regime !== undefined && cabeNoRegime(c, regime)) tributacaoRegular = doRegime(regime);
    else if (c.vBC === undefined) {
      tributacaoRegular = 'sem_grupo';
      if (gIBSSN === undefined && itemTributado(c.CST, entrada.tpNFDebito))
        recusa(
          p,
          'só com o gCBSSN, a nota de origem tem também o gIBSCBS: informe em ibsCbs.grupo os grupos dela (NT 2026.005, item 2.4)',
        );
    } else if (gIBSSN === undefined)
      recusa(
        p,
        'com vBC e só o gCBSSN, a nota de origem pode ter a CBS do gIBSCBS zerada (CRT 2) ou cheia (CRT 3): informe em ibsCbs.grupo o grupo dela (NT 2026.005, item 2.4)',
      );
  } else if (regime !== undefined && regime.gTribSN.length > 0 && !importa(entrada, n)) {
    // A importação fica fora do Simples Nacional: a tributação regular dela sai cheia, e a conferência aponta o gTribSN.
    tributacaoRegular = doRegime(regime);
    if (tributacaoRegular === 'sem_grupo' && c.vBC !== undefined)
      recusa(
        `${path}.vBC`,
        `o Simples Nacional sem o regime regular (CRT 1) não leva o gIBSCBS, e o vBC é a base dele; a base do gTribSN é a receitaBruta (${FONTE})`,
      );
    if (vendaUniao && !regime.gTribSN.includes('gIBSSN')) recusaUniao();
    else if (vendaUniao) passarParaCbs();
  }
  return {
    gTribSN: {
      ...(receita === undefined ? {} : { receitaBruta: receita }),
      ...(pIBSSN === undefined ? {} : { gIBSSN: { pIBSSN, ...(vIBSSN === undefined ? {} : { vIBSSN }) } }),
      gCBSSN: { pCBSSN, ...(vCBSSN === undefined ? {} : { vCBSSN }) },
    },
    ...(tributacaoRegular === undefined ? {} : { tributacaoRegular }),
  };
}

/** Pela CST, e não só pelo grupo: o grupo pronto pode vir sem o `gIBSCBSMono`. */
const monofasica = (g: TTribNFe): boolean => g.CST === '620' || g.gIBSCBSMono !== undefined;

/** O que o grupo do item tem a mais ou a menos para o regime. */
function problemasDoItem(
  g: TTribNFe,
  regime: GruposDoRegime,
  { ib, pronto, tributado }: { readonly ib: string; readonly pronto: boolean; readonly tributado: boolean },
): Omit<Problema, 'nItem'>[] {
  // No item classificado, quem monta o gIBSCBS é a calculadora: a causa é a classificação, e não um campo do grupo.
  const em = (campo: string): string =>
    pronto ? `${ib}.grupo.${campo}` : `${ib}.classificacao${campo.startsWith('gTribSN') ? `.${campo}` : ''}`;
  const falta = (campo: string, mensagem: string): Omit<Problema, 'nItem'> => ({
    caminho: em(campo),
    code: 'campo_obrigatorio',
    mensagem: `${mensagem} (${FONTE})`,
  });
  const sobra = (campo: string, mensagem: string): Omit<Problema, 'nItem'> => ({
    caminho: em(campo),
    code: 'combinacao_invalida',
    mensagem: `${mensagem} (${FONTE})`,
  });
  if (!regime.IBSCBS)
    return [
      { caminho: ib, code: 'combinacao_invalida', mensagem: `o MEI (CRT 4) não informa o grupo IBSCBS (${FONTE})` },
    ];
  if (monofasica(g)) return g.gTribSN === undefined ? [] : [sobra('gTribSN', 'a CST 620 não leva o gTribSN')];
  if (regime.gTribSN.length === 0)
    return g.gTribSN === undefined ? [] : [sobra('gTribSN', 'o regime do emitente não leva o gTribSN')];

  const problemas: Omit<Problema, 'nItem'>[] = [];
  if (g.gTribSN === undefined) {
    // No item sem tributação, a falta é só aviso (`semGrupo`).
    if (g.gIBSCBS === undefined && !tributado) return [];
    const efeito =
      g.gIBSCBS === undefined
        ? 'sem a tributação'
        : `com a tributação regular${regime.gIBSCBS && !regime.cbsZerada ? ' só' : ', cobrada do comprador'}`;
    problemas.push(
      falta(
        'gTribSN',
        `o regime do emitente exige o gTribSN com ${regime.gTribSN.join(' e ')}, a parcela paga pelo Simples Nacional; sem ele, o item sai ${efeito}. Informe as alíquotas efetivas em classificacao.gTribSN, ou o grupo já calculado em ibsCbs.grupo`,
      ),
    );
    if (!pronto) return problemas;
  } else {
    for (const nome of ['gIBSSN', 'gCBSSN'] as const) {
      const exige = regime.gTribSN.includes(nome);
      const veio = g.gTribSN[nome] !== undefined;
      if (exige && !veio) problemas.push(falta(`gTribSN.${nome}`, `o regime do emitente exige o ${nome}`));
      if (!exige && veio) problemas.push(sobra(`gTribSN.${nome}`, `o regime do emitente não leva o ${nome}`));
    }
  }
  if (g.gIBSCBS === undefined) {
    if (regime.gIBSCBS && tributado)
      problemas.push(
        falta(
          'gIBSCBS',
          `o regime do emitente leva o gIBSCBS junto com o gTribSN${regime.cbsZerada ? ', com a CBS de alíquota zero' : ''}: sem ele, o total da nota sai menor`,
        ),
      );
  } else {
    if (!regime.gIBSCBS)
      problemas.push(sobra('gIBSCBS', 'o Simples Nacional sem o regime regular (CRT 1) não leva o gIBSCBS'));
    else if (regime.cbsZerada && cbsNaoZero(g.gIBSCBS))
      problemas.push(sobra('gIBSCBS.gCBS', 'no CRT 2 sem o regime regular, a CBS do gIBSCBS tem alíquota zero'));
  }
  return problemas;
}

/** A CST sem tributação não leva grupo de valor nenhum: a tabela 2.3 pede o gTribSN mesmo nela. */
const semGrupo = (g: TTribNFe, regime: GruposDoRegime): boolean =>
  regime.gTribSN.length > 0 &&
  !monofasica(g) &&
  [g.gTribSN, g.gIBSCBS, g.gTransfCred, g.gAjusteCompet, g.gCredPresIBSZFM].every((x) => x === undefined);

/**
 * O item referencia, nele ou no cabeçalho, uma nota do próprio emitente, e a mercadoria volta: a devolução desfaz a venda
 * dele. Na saída, a nota própria referenciada é uma entrada, como a importação.
 */
function desfazVendaPropria(entrada: DadosNfe, n: number): boolean {
  if (entrada.tpNF !== '0') return false;
  const proprio = raiz(entrada.emitente.CNPJ ?? entrada.emitente.CPF ?? '');
  const doItem = [entrada.itens[n]?.DFeReferenciado ?? []].flat() as DfeReferenciado[];
  const emitentes = [
    ...doItem.map((r) => emitenteDaChave(r.chaveAcesso)),
    ...(entrada.referenciadas ?? []).map((r) => {
      if ('refNFe' in r) return emitenteDaChave(r.refNFe);
      const sigilosa = 'refNFeSig' in r ? lerSigilosa(r.refNFeSig) : undefined;
      return sigilosa && !serieAvulsa(sigilosa.serie) ? raiz(sigilosa.chave.slice(6, 20)) : undefined;
    }),
  ];
  return emitentes.includes(proprio);
}

/**
 * Nota de entrada, fora da tabela 2.3, que é a do fornecimento. A devolução repete a origem (item 2.4), e as notas de
 * crédito e de débito ajustam uma operação de fornecimento.
 */
const deEntrada = (e: DadosNfe): boolean =>
  e.tpNF === '0' && !devolveOperacao(e) && e.finNFe !== '5' && e.finNFe !== '6';

const importa = (entrada: DadosNfe, n: number): boolean =>
  deEntrada(entrada) && entrada.itens[n]?.produto.CFOP.startsWith('3') === true;

/**
 * Importação do optante: o IBS e a CBS dela ficam fora do Simples Nacional (LC 123/2006, art. 13, § 1º, XII-A, "a"), e o
 * item leva a tributação regular, sem o `gTribSN`.
 */
function problemasDaImportacao(
  g: TTribNFe,
  regime: GruposDoRegime,
  { ib, tributado }: { readonly ib: string; readonly tributado: boolean },
): Omit<Problema, 'nItem'>[] {
  const problema = (campo: string, mensagem: string): Omit<Problema, 'nItem'> => ({
    caminho: `${ib}.grupo.${campo}`,
    code: 'combinacao_invalida',
    mensagem: `${mensagem}: o IBS e a CBS da importação ficam fora do Simples Nacional (LC 123/2006, art. 13, § 1º, XII-A, "a")`,
  });
  return [
    ...(g.gTribSN === undefined ? [] : [problema('gTribSN', 'a importação não leva o gTribSN')]),
    ...(tributado && g.gIBSCBS === undefined ? [problema('gIBSCBS', 'falta o gIBSCBS na importação')] : []),
    ...(regime.cbsZerada && g.gIBSCBS !== undefined && !cbsNaoZero(g.gIBSCBS) && !zeroExplicado(g.gIBSCBS)
      ? [problema('gIBSCBS.gCBS', 'a CBS da importação está zerada')]
      : []),
  ];
}

/** Um aviso por mensagem, com todos os itens dela. */
function avisosPorMensagem(problemas: readonly Problema[], code: AvisoNfe['code'], final: string): AvisoNfe[] {
  const itens = new Map<string, number[]>();
  for (const { mensagem, nItem } of problemas)
    itens.set(mensagem, [...(itens.get(mensagem) ?? []), ...(nItem === undefined ? [] : [nItem])]);
  return [...itens].map(([mensagem, nItens]) => ({ code, mensagem: `${mensagem}. ${final}`, itens: nItens }));
}

export interface ContextoDoRegime {
  /** O grupo `IBSCBS` de cada item, na ordem da nota. */
  readonly grupos: readonly (TTribNFe | undefined)[];
  /** Dia do fato gerador, `AAAA-MM-DD`, o mesmo que decide se IBS e CBS somam no total. */
  readonly diaDoFato: string;
}

/**
 * Confere a combinação de `CRT` e `tpRegimeIBSCBS` e os grupos de cada item. A partir de 01/03/2027, o que não cabe no
 * regime vira ocorrência; antes, aviso. Na devolução e no retorno por recusa, os grupos repetem os da nota referenciada
 * (item 2.4) e não são recusados pelo regime de quem emite. Se ela é do próprio emitente, a diferença vira aviso. Se é de
 * outro, o regime não está na nota, e o item calculado sai com aviso. A tabela é do fornecimento: na
 * entrada do optante a diferença é só aviso, e a importação é conferida pela tributação regular.
 */
export function conferirRegime(entrada: DadosNfe, { grupos, diaDoFato }: ContextoDoRegime, issues: Issues): AvisoNfe[] {
  const { CRT, tpRegimeIBSCBS } = entrada.emitente;
  const regime = gruposDoRegime(CRT, tpRegimeIBSCBS);
  const obrigatorio = diaDoFato >= SIMPLES_OBRIGATORIO_DESDE;
  const problemas: Problema[] = [];
  const daOrigem: Problema[] = [];
  const daEntrada: Problema[] = [];
  const deOutroEmitente: number[] = [];
  const semBase: number[] = [];
  const peloRegime: number[] = [];
  const itensSemGrupo: number[] = [];
  if (regime === undefined) {
    const aceito =
      CRT === '4'
        ? 'o MEI não informa tpRegimeIBSCBS'
        : `com CRT ${CRT}, tpRegimeIBSCBS é ${CRT === '3' ? '2, 3 ou 4' : '1'}, ou não vai`;
    problemas.push({
      caminho: 'emitente.tpRegimeIBSCBS',
      code: 'combinacao_invalida',
      mensagem: `${aceito} (NT 2026.005, item 2.1)`,
    });
  } else {
    const devolve = devolveOperacao(entrada);
    // Só para quem a tabela manda informar o gTribSN: o MEI e o regime regular não dependem dela.
    const naEntrada = deEntrada(entrada) && regime.gTribSN.length > 0;
    grupos.forEach((g, n) => {
      if (g === undefined) return;
      const pronto = entrada.itens[n]?.impostos.ibsCbs?.grupo !== undefined;
      if (devolve && !desfazVendaPropria(entrada, n)) {
        // No grupo pronto, ou com o gTribSN na classificação, quem integra já escolheu os grupos da origem.
        if (!pronto && g.gIBSCBS !== undefined && g.gTribSN === undefined) deOutroEmitente.push(n + 1);
        // Sem o vBC, o gIBSCBS fica de fora, e a origem pode ter os dois grupos (CRT 3 com opção pendente).
        if (!pronto && g.gIBSCBS === undefined && g.gTribSN !== undefined && itemTributado(g.CST, entrada.tpNFDebito))
          semBase.push(n + 1);
        return;
      }
      const tributado = itemTributado(g.CST, entrada.tpNFDebito);
      const item = { ib: `itens[${n}].impostos.ibsCbs`, pronto, tributado };
      const cl = entrada.itens[n]?.impostos.ibsCbs?.classificacao;
      // O que a classificação não diz saiu do regime de hoje, e a venda pode ter saído em outro.
      const incompleta = cl?.gTribSN !== undefined && (cl.vBC === undefined || cl.gTribSN.gIBSSN === undefined);
      if (devolve && !pronto && tributado && incompleta) (cabeNoRegime(cl, regime) ? peloRegime : semBase).push(n + 1);
      const aConferir = naEntrada && !monofasica(g);
      const importado = aConferir && importa(entrada, n);
      const doItem = importado ? problemasDaImportacao(g, regime, item) : problemasDoItem(g, regime, item);
      for (const p of doItem) (devolve ? daOrigem : aConferir ? daEntrada : problemas).push({ ...p, nItem: n + 1 });
      if (!devolve && !importado && !tributado && semGrupo(g, regime)) itensSemGrupo.push(n + 1);
    });
  }
  // Em qualquer data: só existem com o gTribSN na classificação, e a escolha errada muda o tributo do total.
  const daBase = [
    [
      semBase,
      'item só com o gTribSN, porque a classificação não traz o vBC: confira o XML da origem (NT 2026.005, item 2.4). Se ela tem também o gIBSCBS, informe o vBC no próprio item, porque a opção base da calculadora não é consultada aqui',
    ],
    [
      peloRegime,
      'o gIBSCBS do item segue o regime que o emitente informou nesta nota, e tem de ser o da venda desfeita (NT 2026.005, item 2.4): se a venda saiu em outro regime, informe em ibsCbs.grupo os grupos do XML dela',
    ],
  ] as const;
  const daDevolucao = daBase.flatMap(([itens, mensagem]): AvisoNfe[] =>
    itens.length === 0 ? [] : [{ code: 'devolucao_a_conferir', mensagem, itens }],
  );
  if (obrigatorio) {
    for (const p of problemas) issues.add(p.caminho, p.code, p.mensagem);
    const semAtividade = regime?.cAtivSN
      ? entrada.itens.flatMap((it, n) => (it.produto.cAtivSN === undefined && !importa(entrada, n) ? [n + 1] : []))
      : [];
    return [
      ...daDevolucao,
      ...avisosPorMensagem(
        daOrigem,
        'simples_origem_divergente',
        'A nota desfaz uma venda do próprio emitente e tem de repetir os grupos dela (item 2.4): confira se a venda saiu no regime informado aqui',
      ),
      ...avisosPorMensagem(
        daEntrada,
        'simples_entrada_a_conferir',
        'A NT só traz a tabela do fornecimento e não diz como o optante preenche a nota de entrada: confirme com a contabilidade',
      ),
      ...(deOutroEmitente.length === 0
        ? []
        : [
            {
              code: 'devolucao_a_conferir' as const,
              mensagem:
                'IBS e CBS calculados pela tributação regular: o item tem de repetir os grupos da nota de origem (NT 2026.005, item 2.4), e esta nota não os mostra. Se o XML da origem traz gTribSN, como na compra de fornecedor do Simples Nacional, informe-o em classificacao.gTribSN, ou o grupo pronto em ibsCbs.grupo',
              itens: deOutroEmitente,
            },
          ]),
      ...(itensSemGrupo.length === 0
        ? []
        : [
            {
              code: 'simples_sem_grupo' as const,
              mensagem: `item sem tributação e sem o gTribSN: a tabela da ${FONTE}, pede o grupo sem abrir exceção, e nenhuma regra da SEFAZ o confere; confirme com a contabilidade`,
              itens: itensSemGrupo,
            },
          ]),
      ...(semAtividade.length === 0
        ? []
        : [
            {
              code: 'simples_sem_atividade' as const,
              mensagem:
                'item sem a atividade do Simples Nacional: informe produto.cAtivSN (NT 2026.005, item 2.2); 90 é a das operações não tributáveis',
              itens: semAtividade,
            },
          ]),
    ];
  }
  return [
    ...daDevolucao,
    ...avisosPorMensagem(
      problemas,
      'regime_ibs_cbs_divergente',
      'Com fato gerador a partir de 01/03/2027, a montagem recusa a nota',
    ),
  ];
}
