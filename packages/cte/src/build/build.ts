/**
 * Montagem do CT-e modelo 57, normal, complementar ou de substituição: a entrada do domínio (`DadosCte`) vira o objeto tipado do schema 4.00,
 * com a chave de acesso, os derivados e as regras do Anexo I do MOC conferidas antes de qualquer serialização. A saída
 * é a string canônica de `<CTe>` sem `infCTeSupl` e sem assinatura, já validada contra o schema: nada mais a reserializa
 * (ADR 0003).
 */

import type { Ocorrencia } from '@sinete/core';
import type { ComplexType, DescricaoModuloSchema } from '@sinete/schemas';
import ibsCbs from '../data/ibs-cbs.json' with { type: 'json' };
import { D1302, Decimal, formatarDecimal } from '../decimal.ts';
import type { DadosCte, DadosCteNormal, Modal, Prestacao } from '../model.ts';
import type { TCTe_infCte } from '../schemas/4.00.ts';
import { TCTe_infCte as InfCte, schema } from '../schemas/4.00.ts';
import type { MontarCteOpcoes } from './comum.ts';
import {
  abrirMontagem,
  conferirCfop,
  fecharMontagem,
  montarAutorizados,
  montarCarga,
  montarCobranca,
  montarComplemento,
  montarRespTec,
} from './comum.ts';
import type { Obj } from './contexto.ts';
import { Ctx, clean, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao } from './documentos.ts';
import { montarDocumentos, montarTransportesAnteriores } from './documentos.ts';
import {
  conferirFinalidadeNaContingencia,
  montarComplementados,
  montarSubstituicao,
  SO_DO_NORMAL,
  tpCTeDaEntrada,
} from './finalidade.ts';
import { montarIbsCbs, tributosCobrados } from './ibscbs.ts';
import { montarIcms, montarIcmsUfFim } from './icms.ts';
import { MODAIS, modalDaEntrada, montarModal, montarMultimodais } from './modal.ts';
import { conferirOQueSeLe, LIDOS_NO_COMPLEMENTAR, LIDOS_NO_NORMAL, semNulos } from './obrigatorios.ts';
import { montarPagamento } from './pagamento.ts';
import type { Participantes } from './participantes.ts';
import { montarParticipantes } from './participantes.ts';
import { conferirTextosDaEntrada } from './textos.ts';

export type { MontarCteOpcoes } from './comum.ts';
export { CTE_NS } from './comum.ts';

export interface CteMontado {
  /** Chave de acesso (44 posições). */
  readonly chave: string;
  /** `Id` do `infCte` (`CTe` + chave): é o que a assinatura referencia. */
  readonly id: string;
  readonly cCT: string;
  readonly cDV: string;
  readonly tpEmis: '1' | '2' | '7' | '8';
  readonly tpAmb: '1' | '2';
  readonly dhEmi: string;
  readonly schema: DescricaoModuloSchema;
  readonly infCte: TCTe_infCte;
  /** `<CTe xmlns="...">` com o `infCte` canônico, sem `infCTeSupl` e sem assinatura, validado contra o schema. */
  readonly xml: string;
}

export type ResultadoMontagemCte =
  | { readonly ok: true; readonly valor: CteMontado }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

export interface Valores {
  readonly vTPrest: Decimal;
  readonly componentes: readonly { readonly xNome: string; readonly vComp: Decimal }[];
}

/** O total da prestação: o informado ou a soma dos componentes. */
export function lerValores(ctx: Ctx, entrada: { readonly prestacao: Prestacao }): Valores {
  const p = entrada.prestacao;
  const componentes = (p.componentes ?? []).map((c, n) => ({
    xNome: c.xNome,
    vComp: ctx.req(c.vComp, `prestacao.componentes[${n}].vComp`, D1302),
  }));
  if (p.vTPrest === undefined && componentes.length === 0) {
    ctx.issues.add('prestacao.vTPrest', 'campo_obrigatorio', 'informe o valor da prestação ou os componentes');
  }
  const vTPrest =
    ctx.num(p.vTPrest, 'prestacao.vTPrest', D1302) ?? componentes.reduce((soma, c) => soma.add(c.vComp), Decimal.ZERO);
  return { vTPrest, componentes };
}

/**
 * `vTotDFe` é o total da prestação e, a partir de 2027, o IBS e a CBS (NT 2026.004, item 4). O `vRec` que falta segue o
 * total, menos enquanto os dois tributos são só destaque (`tributosCobrados`): aí é o preço do serviço.
 */
export function montarPrestacao(
  ctx: Ctx,
  { prestacao: p }: { readonly prestacao: Prestacao },
  { vTPrest, componentes }: Valores,
  vTotDFe: Decimal,
  { dhEmi, totalConhecido }: { readonly dhEmi: string; readonly totalConhecido: boolean },
): Obj {
  const vRec = ctx.num(p.vRec, 'prestacao.vRec', D1302) ?? (tributosCobrados(dhEmi) ? vTotDFe : vTPrest);
  if (totalConhecido && vRec.cmp(vTotDFe) > 0) {
    ctx.issues.regra('prestacao.vRec', 'valor_divergente', 'o valor a receber passa do total do documento', [
      'G048',
      '531',
    ]);
  }
  return clean({
    vTPrest: formatarDecimal(vTPrest, D1302),
    vTPrestLiq: ctx.texto(p.vTPrestLiq, 'prestacao.vTPrestLiq', D1302),
    vRec: formatarDecimal(vRec, D1302),
    Comp: lista(componentes)?.map((c) => ({ xNome: c.xNome, vComp: formatarDecimal(c.vComp, D1302) })),
  });
}

function montarNormal(
  ctx: Ctx,
  entrada: DadosCteNormal,
  modal: Modal,
  participantes: Participantes,
  emitente: string | undefined,
  emissao: Emissao,
): Obj {
  const { carga, cobranca } = entrada;
  if (carga.vCarga === undefined && entrada.dutoviario === undefined) {
    ctx.issues.regra('carga.vCarga', 'campo_obrigatorio', 'informe o valor da carga', ['G027', '581']);
  }
  return clean({
    infCarga: montarCarga(ctx, carga),
    infDoc: montarDocumentos(ctx, entrada, emissao),
    docAnt: montarTransportesAnteriores(ctx, entrada, participantes.tomador, emissao),
    infModal: montarModal(ctx, modal, entrada, participantes, emitente, emissao),
    veicNovos: lista(entrada.veiculosNovos)?.map((v, n) => ({
      chassi: v.chassi,
      cCor: v.cCor,
      xCor: v.xCor,
      cMod: v.cMod,
      vUnit: ctx.reqTexto(v.vUnit, `veiculosNovos[${n}].vUnit`, D1302),
      vFrete: ctx.reqTexto(v.vFrete, `veiculosNovos[${n}].vFrete`, D1302),
    })),
    cobr: montarCobranca(ctx, cobranca),
    infServVinc: montarMultimodais(ctx, entrada, participantes.tomador, emissao),
    infCteSub: montarSubstituicao(ctx, entrada, emitente, emissao),
  });
}

/**
 * Monta o CT-e. Devolve as ocorrências, todas de uma vez, em vez do documento quando alguma regra falha. Entrada
 * inválida nunca é exceção.
 */
export async function montarCte(dados: DadosCte, opcoes: MontarCteOpcoes): Promise<ResultadoMontagemCte> {
  const entrada = semNulos(dados);
  const ctx = new Ctx();
  const { issues } = ctx;
  const falha = (): ResultadoMontagemCte => ({ ok: false, ocorrencias: issues.list });
  const lidos = entrada.complementados === undefined ? LIDOS_NO_NORMAL : LIDOS_NO_COMPLEMENTAR;
  if (!conferirOQueSeLe(entrada, issues, lidos)) return falha();
  if (!['0', '1', '2', '3', '4'].includes(entrada.tpServ ?? '0')) {
    issues.add('tpServ', 'campo_invalido', 'tipo de serviço de 0 a 4');
    return falha();
  }
  const modal = modalDaEntrada(ctx, entrada);
  if (modal === undefined) return falha();
  ctx.municipio(entrada.inicio, 'inicio', ['G180', '456']);
  ctx.municipio(entrada.fim, 'fim', ['G182', '414']);
  conferirCfop(ctx, entrada.CFOP, [entrada.inicio.UF, entrada.fim.UF, entrada.emitente.endereco.UF]);
  const abertura = abrirMontagem(ctx, entrada, opcoes);
  if (abertura === undefined) return falha();
  const { emitente, homologacao, dhEmi, deslocamentoMin, tpEmis } = abertura;
  const numeroDoEmitente = numeroDoDocumento(emitente.doc);
  const tpCTe = tpCTeDaEntrada(entrada);
  conferirFinalidadeNaContingencia(ctx, tpCTe, tpEmis);
  const pagamento = montarPagamento(ctx, entrada, abertura);

  const participantes = montarParticipantes(ctx, entrada, homologacao);
  const emissao: Emissao = {
    interestadual: entrada.inicio.UF !== entrada.fim.UF,
    mes: abertura.mes,
    repeteOutro: entrada.multaJuros !== undefined,
  };
  const { icms, icmsUfFim, vTotTrib, infAdFisco } = entrada.impostos;
  const respTec = entrada.respTec ?? opcoes.respTec;
  const valores = lerValores(ctx, entrada);
  const { inicio, fim } = entrada;
  const tributos = await montarIbsCbs(
    {
      ctx,
      modelo: 57,
      emitente: entrada.emitente,
      documentos: { emitente: emitente.doc, tomador: participantes.tomador?.doc },
      municipioDoTomador: participantes.tomador?.cMun,
      tempo: opcoes.tempo,
      deslocamentoMin,
      itens: [
        { ib: entrada.impostos.ibsCbs, caminho: 'impostos.ibsCbs', vPrest: valores.vTPrest, locais: [fim, inicio] },
      ],
    },
    opcoes.ibsCbs ?? {},
  );
  const [ib] = tributos.itens;
  const somaTributos = dhEmi.slice(0, 4) > ibsCbs.totalSemIbsCbsAte;
  const soma = ib !== undefined && somaTributos ? ib.tributos : Decimal.ZERO;
  // Com o IBS e a CBS errados, o total que os soma é desconhecido.
  const totalConhecido = !somaTributos || tributos.conhecidos;
  const vTotDFe = valores.vTPrest.add(soma);
  const grupos = {
    compl: entrada.complemento === undefined ? undefined : montarComplemento(ctx, entrada.complemento),
    emit: emitente.grupo,
    rem: participantes.atores.remetente?.grupo,
    exped: participantes.atores.expedidor?.grupo,
    receb: participantes.atores.recebedor?.grupo,
    dest: participantes.atores.destinatario?.grupo,
    vPrest: montarPrestacao(ctx, entrada, valores, vTotDFe, { dhEmi, totalConhecido }),
    imp: clean({
      ICMS: montarIcms(ctx, icms, 'impostos.icms'),
      vTotTrib: ctx.texto(vTotTrib, 'impostos.vTotTrib', D1302),
      infAdFisco,
      ICMSUFFim: icmsUfFim === undefined ? undefined : montarIcmsUfFim(ctx, icmsUfFim, 'impostos.icmsUfFim'),
      IBSCBS: ib?.grupo,
      vTotDFe: ib === undefined ? undefined : formatarDecimal(vTotDFe, D1302),
    }),
    ...(entrada.complementados === undefined
      ? { infCTeNorm: montarNormal(ctx, entrada, modal, participantes, numeroDoEmitente, emissao) }
      : {
          infCteComp: montarComplementados(
            ctx,
            entrada,
            { modelo: '57', modal, soDoNormal: SO_DO_NORMAL },
            numeroDoEmitente,
            emissao,
          ),
        }),
    autXML: lista(
      montarAutorizados(
        ctx,
        entrada.autXML,
        [...Object.values(participantes.atores), participantes.tomador].map((a) => a?.doc),
      ),
    ),
    infRespTec: respTec === undefined ? undefined : montarRespTec(ctx, respTec),
  };
  const papeis = ['remetente', 'expedidor', 'recebedor', 'destinatario'];
  const substituidos = homologacao ? papeis.map((p) => `${p}.xNome`) : [];
  conferirTextosDaEntrada(entrada, InfCte as ComplexType, issues, substituidos);
  const fechado = fecharMontagem<TCTe_infCte>(ctx, abertura, {
    raiz: 'CTe',
    tipo: InfCte as ComplexType,
    ide: {
      ...pagamento,
      tpCTe,
      modal: MODAIS[modal].codigo,
      tpServ: entrada.tpServ ?? '0',
      cMunIni: inicio.cMun,
      xMunIni: inicio.xMun,
      UFIni: inicio.UF,
      cMunFim: fim.cMun,
      xMunFim: fim.xMun,
      UFFim: fim.UF,
      indIEToma: entrada.tomador.indIEToma,
      ...participantes.grupoTomador,
    },
    grupos,
  });
  return fechado === undefined ? falha() : { ok: true, valor: { ...fechado, schema } };
}
