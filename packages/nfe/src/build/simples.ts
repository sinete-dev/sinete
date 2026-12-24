/**
 * Grupos de IBS e CBS contra o regime do emitente (NT 2026.005 v1.01, itens 2.1 a 2.4). As NTs da NF-e não têm rejeição
 * para o grupo errado, só para a soma do total: sem esta conferência, a nota sairia com o tributo errado cobrado do
 * comprador. A tabela por regime é a do `@sinete/ibs-cbs`.
 */
import type { GruposDoRegime } from '@sinete/ibs-cbs/validar';
import { gruposDoRegime, SIMPLES_OBRIGATORIO_DESDE, uniaoSomaIbsNaCbsDoSimples } from '@sinete/ibs-cbs/validar';
import type { TTribNFe } from '@sinete/schemas/nfe/PL_010i';
import { Decimal } from '../decimal.ts';
import { D0302A04, D1302 } from '../format.ts';
import type { CodigoOcorrenciaNfe, Issues } from '../issues.ts';
import type { ClassificacaoIbsCbs, DadosNfe, TributacaoDoSimples } from '../model.ts';
import type { PedidoIbsCbsItem } from '../ports.ts';
import type { AvisoNfe } from './build.ts';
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

/** O `gTribSN` da classificação para o pedido da calculadora, com o que o regime do emitente faz com o `gIBSCBS`. */
export function simplesDoPedido(
  ctx: Ctx,
  entrada: DadosNfe,
  { c, path, diaDoFato }: { readonly c: ClassificacaoIbsCbs; readonly path: string; readonly diaDoFato: string },
): Pick<PedidoIbsCbsItem, 'gTribSN' | 'tributacaoRegular'> {
  if (c.gTribSN === undefined) return {};
  const p = `${path}.gTribSN`;
  const recusa = (caminho: string, mensagem: string): void => ctx.issues.add(caminho, 'combinacao_invalida', mensagem);
  // O gCBSSN é obrigatório no leiaute, mas quem usa JavaScript pode não o informar.
  const { receitaBruta, gIBSSN, gCBSSN }: Partial<TributacaoDoSimples> = c.gTribSN;
  const vIBSSN = ctx.opt(gIBSSN?.vIBSSN, `${p}.gIBSSN.vIBSSN`, D1302);
  const vCBSSN = ctx.opt(gCBSSN?.vCBSSN, `${p}.gCBSSN.vCBSSN`, D1302);
  const receita = receitaBruta === undefined ? undefined : ctx.req(receitaBruta, `${p}.receitaBruta`, D1302);
  let pIBSSN = gIBSSN && ctx.req(gIBSSN.pIBSSN, `${p}.gIBSSN.pIBSSN`, D0302A04);
  let pCBSSN = ctx.req(gCBSSN?.pCBSSN, `${p}.gCBSSN.pCBSSN`, D0302A04);

  let tributacaoRegular: PedidoIbsCbsItem['tributacaoRegular'];
  if (devolveOperacao(entrada)) {
    // Repete a nota de origem (item 2.4), e o regime de quem a emitiu não está nesta nota: quem o mostra são os grupos.
    if (c.vBC === undefined) tributacaoRegular = 'sem_grupo';
    else if (gIBSSN === undefined)
      recusa(
        p,
        'com vBC e só o gCBSSN, a nota de origem pode ter a CBS do gIBSCBS zerada (CRT 2) ou cheia (CRT 3): informe em ibsCbs.grupo o grupo dela (NT 2026.005, item 2.4)',
      );
  } else {
    const regime = gruposDoRegime(entrada.emitente.CRT, entrada.emitente.tpRegimeIBSCBS);
    if (regime !== undefined && regime.gTribSN.length > 0) {
      if (!regime.gIBSCBS) tributacaoRegular = 'sem_grupo';
      else if (regime.cbsZerada) tributacaoRegular = 'cbs_zerada';
      if (tributacaoRegular === 'sem_grupo' && c.vBC !== undefined)
        recusa(
          `${path}.vBC`,
          `o Simples Nacional sem o regime regular (CRT 1) não leva o gIBSCBS, e o vBC é a base dele; a base do gTribSN é a receitaBruta (${FONTE})`,
        );
      if (entrada.gCompraGov?.tpEnteGov === '1' && uniaoSomaIbsNaCbsDoSimples(diaDoFato)) {
        if (!regime.gTribSN.includes('gIBSSN'))
          recusa(
            p,
            'na compra da União, a NT 2026.005 pede no pCBSSN a soma das alíquotas efetivas de IBS e CBS, e neste regime o IBS não é pago pelo Simples Nacional: não há regra publicada para o caso. Com a orientação da contabilidade, informe o grupo em ibsCbs.grupo',
          );
        else if (pIBSSN !== undefined) {
          pCBSSN = pCBSSN.plus(pIBSSN);
          pIBSSN = Decimal.ZERO;
        }
      }
    }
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

/** O que o grupo do item tem a mais ou a menos para o regime. */
function problemasDoItem(g: TTribNFe, regime: GruposDoRegime, ib: string, pronto: boolean): Omit<Problema, 'nItem'>[] {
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
  if (g.gIBSCBSMono !== undefined)
    return g.gTribSN === undefined ? [] : [sobra('gTribSN', 'a CST 620 não leva o gTribSN')];
  if (regime.gTribSN.length === 0)
    return g.gTribSN === undefined ? [] : [sobra('gTribSN', 'o regime do emitente não leva o gTribSN')];

  const problemas: Omit<Problema, 'nItem'>[] = [];
  if (g.gTribSN === undefined) {
    // Sem o gIBSCBS, a CST não tem tributação, e a falta é só aviso (`semGrupo`).
    if (g.gIBSCBS === undefined) return [];
    problemas.push(
      falta(
        'gTribSN',
        `o regime do emitente exige o gTribSN com ${regime.gTribSN.join(' e ')}, a parcela paga pelo Simples Nacional; sem ele, o item sai com a tributação regular${regime.gIBSCBS && !regime.cbsZerada ? ' só' : ', cobrada do comprador'}. Informe as alíquotas efetivas em classificacao.gTribSN, ou o grupo já calculado em ibsCbs.grupo`,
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
  if (g.gIBSCBS !== undefined) {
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
  [g.gTribSN, g.gIBSCBS, g.gIBSCBSMono, g.gTransfCred, g.gAjusteCompet, g.gCredPresIBSZFM].every(
    (x) => x === undefined,
  );

export interface ContextoDoRegime {
  /** O grupo `IBSCBS` de cada item, na ordem da nota. */
  readonly grupos: readonly (TTribNFe | undefined)[];
  /** Dia do fato gerador, `AAAA-MM-DD`, o mesmo que decide se IBS e CBS somam no total. */
  readonly diaDoFato: string;
}

/**
 * Confere a combinação de `CRT` e `tpRegimeIBSCBS` e os grupos de cada item. A partir de 01/03/2027, o que não cabe no
 * regime vira ocorrência; antes, aviso. Na devolução e no retorno por recusa, os grupos repetem os da nota referenciada
 * (item 2.4) e não são conferidos pelo regime de quem emite.
 */
export function conferirRegime(entrada: DadosNfe, { grupos, diaDoFato }: ContextoDoRegime, issues: Issues): AvisoNfe[] {
  const { CRT, tpRegimeIBSCBS } = entrada.emitente;
  const regime = gruposDoRegime(CRT, tpRegimeIBSCBS);
  const obrigatorio = diaDoFato >= SIMPLES_OBRIGATORIO_DESDE;
  const problemas: Problema[] = [];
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
  } else if (!devolveOperacao(entrada)) {
    grupos.forEach((g, n) => {
      if (g === undefined) return;
      const pronto = entrada.itens[n]?.impostos.ibsCbs?.grupo !== undefined;
      for (const p of problemasDoItem(g, regime, `itens[${n}].impostos.ibsCbs`, pronto))
        problemas.push({ ...p, nItem: n + 1 });
      if (semGrupo(g, regime)) itensSemGrupo.push(n + 1);
    });
  }
  if (obrigatorio) {
    for (const p of problemas) issues.add(p.caminho, p.code, p.mensagem);
    const semAtividade = regime?.cAtivSN
      ? entrada.itens.flatMap((it, n) => (it.produto.cAtivSN === undefined ? [n + 1] : []))
      : [];
    return [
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
  // Um aviso por mensagem, com todos os itens dela.
  const porMensagem = new Map<string, number[]>();
  for (const { mensagem, nItem } of problemas)
    porMensagem.set(mensagem, [...(porMensagem.get(mensagem) ?? []), ...(nItem === undefined ? [] : [nItem])]);
  return [...porMensagem].map(([mensagem, itens]) => ({
    code: 'regime_ibs_cbs_divergente',
    mensagem: `${mensagem}. Com fato gerador a partir de 01/03/2027, a montagem recusa a nota`,
    itens,
  }));
}
