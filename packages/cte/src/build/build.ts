/**
 * Montagem do CT-e modelo 57 rodoviário, normal, complementar ou de substituição: a entrada do domínio (`DadosCte`) vira o objeto tipado do schema 4.00,
 * com a chave de acesso, os derivados e as regras do Anexo I do MOC conferidas antes de qualquer serialização. A saída
 * é a string canônica de `<CTe>` sem `infCTeSupl` e sem assinatura, já validada contra o schema: nada mais a reserializa
 * (ADR 0003).
 */

import type { Ambiente, ContextoDeTempo, Ocorrencia, Uf } from '@sinete/core';
import { ErroDeValidacao, ehUf, formatarVerProc, tpAmbDoAmbiente, ufPorSigla } from '@sinete/core';
import { lerXml, primeiroFilho } from '@sinete/core/xml';
import type { ComplexType, DescricaoModuloSchema } from '@sinete/schemas';
import { ErroSerializacao, serializar, validar } from '@sinete/schemas';
import { lerChaveAcesso, lerCnpj, montarChaveAcesso } from '@sinete/validators';
import ibsCbs from '../data/ibs-cbs.json' with { type: 'json' };
import regras from '../data/regras.json' with { type: 'json' };
import { D1104, D1302, D1302_OPC, Decimal, formatarDecimal } from '../decimal.ts';
import { cteContingenciaDaUf, cteTpEmisDaSvc } from '../endpoints.ts';
import type { Complemento, Contingencia, DadosCte, DadosCteNormal, ResponsavelTecnico, Rodoviario } from '../model.ts';
import type { TCTe_infCte } from '../schemas/4.00.ts';
import { TCTe_infCte as InfCte, schema } from '../schemas/4.00.ts';
import type { Instante } from '../time.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';
import type { Obj } from './contexto.ts';
import { Ctx, clean, digits, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao } from './documentos.ts';
import { montarDocumentos, montarTransportesAnteriores } from './documentos.ts';
import {
  conferirFinalidadeNaContingencia,
  montarComplementados,
  montarSubstituicao,
  tpCTeDaEntrada,
} from './finalidade.ts';
import type { IbsCbsOpcoes } from './ibscbs.ts';
import { montarIbsCbs } from './ibscbs.ts';
import { montarIcms, montarIcmsUfFim } from './icms.ts';
import type { Participantes } from './participantes.ts';
import { montarEmitente, montarParticipantes } from './participantes.ts';
import { conferirTextosDaEntrada } from './textos.ts';

export const CTE_NS = 'http://www.portalfiscal.inf.br/cte';
const VERSAO = '4.00';

export interface MontarCteOpcoes {
  readonly ambiente: Ambiente;
  /** Relógio de emissão (`dhEmi` e idade das chaves). */
  readonly tempo: ContextoDeTempo;
  /** Fuso do emitente em minutos; padrão pela UF (`data/fusos.json`). */
  readonly deslocamentoMin?: number;
  /** Versão do aplicativo emissor (`verProc`); padrão `sinete <versão do @sinete/cte>`. */
  readonly verProc?: string;
  /** Responsável técnico padrão, usado quando o CT-e não traz `respTec`. */
  readonly respTec?: ResponsavelTecnico;
  /** Dataset e alíquotas do IBS e da CBS; padrão, os oficiais embarcados. */
  readonly ibsCbs?: IbsCbsOpcoes;
  /** Fonte de aleatoriedade para o cCT; padrão `crypto.getRandomValues`. */
  readonly aleatorio?: (bytes: Uint8Array) => Uint8Array;
}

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

function randomBytes(b: Uint8Array): Uint8Array {
  return globalThis.crypto.getRandomValues(b as Uint8Array<ArrayBuffer>);
}

/** O cCT informado, ou um sorteado que não repete o número do CT-e. */
function gerarCct(informado: string | undefined, nCT: number, random: (b: Uint8Array) => Uint8Array): string {
  if (informado !== undefined) return informado;
  for (;;) {
    const b = random(new Uint8Array(4));
    const v = ((b[0] ?? 0) * 2 ** 24 + (b[1] ?? 0) * 2 ** 16 + (b[2] ?? 0) * 2 ** 8 + (b[3] ?? 0)) % 100_000_000;
    if (v !== nCT) return String(v).padStart(8, '0');
  }
}

const inteiro = (v: number | string): number => (/^\d+$/.test(String(v)) ? Number(v) : Number.NaN);

function conferirSerie(ctx: Ctx, serie: number, emitenteCpf: boolean): void {
  if (!(serie >= 0 && serie <= 999)) {
    ctx.issues.add('serie', 'serie_invalida', 'série de 0 a 999');
    return;
  }
  const na = ([de = 0, ate = 0]: readonly number[]): boolean => serie >= de && serie <= ate;
  if (na(regras.series.reservadas)) {
    ctx.issues.regra('serie', 'serie_invalida', 'séries 890 a 899 são reservadas', ['G006', '670']);
  }
  if (emitenteCpf && !na(regras.series.cpf)) {
    ctx.issues.add('serie', 'serie_invalida', 'emitente pessoa física usa as séries 920 a 969');
  }
}

function conferirCfop(ctx: Ctx, entrada: DadosCte): void {
  const { CFOP } = entrada;
  if (!regras.cfop.valores.includes(CFOP)) {
    ctx.issues.regra('CFOP', 'cfop_invalido', `${CFOP} não é CFOP de transporte aceito no CT-e`, ['G049', '676']);
    return;
  }
  const [ini, fim, emit] = [entrada.inicio.UF, entrada.fim.UF, entrada.emitente.endereco.UF];
  const digito = fim === 'EX' ? '7' : ini === fim ? '5' : '6';
  if (!CFOP.startsWith(digito)) {
    ctx.issues.regra('CFOP', 'cfop_invalido', `de ${ini} para ${fim} o CFOP começa por ${digito}`, ['G050', '519']);
    return;
  }
  if (ini === 'EX' || fim === 'EX') return;
  const foraDaUf = regras.cfop.foraDaUfDoEmitente.includes(CFOP);
  if (emit !== ini && !foraDaUf) {
    ctx.issues.regra('CFOP', 'cfop_invalido', `prestação iniciada fora de ${emit} usa ${digito}932`, ['G051', '524']);
  }
  if (emit === ini && foraDaUf) {
    ctx.issues.regra('CFOP', 'cfop_invalido', `${CFOP} é da prestação iniciada fora da UF do emitente`, [
      'G052',
      '908',
    ]);
  }
}

function montarComplemento(ctx: Ctx, c: Complemento): Obj {
  const { fluxo, entrega } = c;
  let Entrega: Obj | undefined;
  if (entrega !== undefined) {
    const d = entrega.data ?? { tpPer: '0' };
    const h = entrega.hora ?? { tpHor: '0' };
    const data = (v: string, campo: string): string => ctx.data(v, `complemento.entrega.data.${campo}`);
    Entrega = {
      ...(d.tpPer === '0'
        ? { semData: { tpPer: '0' } }
        : d.tpPer === '4'
          ? { noPeriodo: { tpPer: '4', dIni: data(d.dIni, 'dIni'), dFim: data(d.dFim, 'dFim') } }
          : { comData: { tpPer: d.tpPer, dProg: data(d.dProg, 'dProg') } }),
      ...(h.tpHor === '0'
        ? { semHora: { tpHor: '0' } }
        : h.tpHor === '4'
          ? { noInter: { tpHor: '4', hIni: h.hIni, hFim: h.hFim } }
          : { comHora: { tpHor: h.tpHor, hProg: h.hProg } }),
    };
  }
  return clean({
    xCaracAd: c.xCaracAd,
    xCaracSer: c.xCaracSer,
    xEmi: c.xEmi,
    fluxo:
      fluxo === undefined
        ? undefined
        : clean({
            xOrig: fluxo.xOrig,
            pass: lista(fluxo.passagens)?.map((xPass) => ({ xPass })),
            xDest: fluxo.xDest,
            xRota: fluxo.xRota,
          }),
    Entrega,
    origCalc: c.origCalc,
    destCalc: c.destCalc,
    xObs: c.xObs,
    ObsCont: lista(c.obsCont)?.map((o) => ({ xCampo: o.xCampo, xTexto: o.xTexto })),
    ObsFisco: lista(c.obsFisco)?.map((o) => ({ xCampo: o.xCampo, xTexto: o.xTexto })),
  });
}

interface Valores {
  readonly vTPrest: Decimal;
  readonly componentes: readonly { readonly xNome: string; readonly vComp: Decimal }[];
}

/** O total da prestação: o informado ou a soma dos componentes. */
function lerValores(ctx: Ctx, entrada: DadosCte): Valores {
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
  // O limite não vale para o complementar.
  if (entrada.complementados === undefined && vTPrest.cmp(Decimal.parse(regras.limites.vTPrest)) > 0) {
    ctx.issues.regra('prestacao.vTPrest', 'campo_invalido', `valor acima de ${regras.limites.vTPrest}`, [
      'G046',
      '650',
    ]);
  }
  return { vTPrest, componentes };
}

type ContingenciaOffline = Extract<Contingencia, { readonly tpEmis: '2' }>;

/** Devolve a contingência off-line, a única que leva `dhCont` e `xJust`. */
function conferirContingencia(
  { issues }: Ctx,
  c: Contingencia | undefined,
  uf: Uf,
  emissao: Instante,
): ContingenciaOffline | undefined {
  if (c === undefined) return undefined;
  const add = (campo: string, mensagem: string): void =>
    issues.add(`contingencia.${campo}`, 'contingencia_invalida', mensagem);
  if (c.tpEmis === '2') {
    if (c.dhCont === undefined) {
      issues.regra('contingencia.dhCont', 'campo_obrigatorio', 'informe a entrada em contingência', ['G009', '587']);
    } else if (Number.isNaN(c.dhCont.getTime())) {
      add('dhCont', 'data inválida');
    } else if (c.dhCont.getTime() > emissao.getTime()) {
      add('dhCont', 'entrada em contingência posterior à emissão');
    }
    if (c.xJust === undefined) {
      issues.regra('contingencia.xJust', 'campo_obrigatorio', 'informe o motivo da contingência', ['G009', '587']);
    }
    return c;
  }
  if (c.tpEmis !== '7' && c.tpEmis !== '8') {
    add('tpEmis', 'contingência de tpEmis 2 (off-line), 7 (SVC-RS) ou 8 (SVC-SP)');
  } else if (c.tpEmis !== cteTpEmisDaSvc(uf)) {
    add('tpEmis', `a SVC que atende ${uf} é a ${cteContingenciaDaUf(uf)}, tpEmis ${cteTpEmisDaSvc(uf)}`);
  }
  for (const campo of ['dhCont', 'xJust'] as const) {
    if ((c as { readonly dhCont?: unknown; readonly xJust?: unknown })[campo] !== undefined) {
      issues.regra(`contingencia.${campo}`, 'combinacao_invalida', 'só a contingência off-line leva este campo', [
        'G008',
        '586',
      ]);
    }
  }
  return undefined;
}

/** `vTotDFe` é o total da prestação e, a partir de 2027, o IBS e a CBS (NT 2026.004, item 4). */
function montarPrestacao(
  ctx: Ctx,
  entrada: DadosCte,
  { vTPrest, componentes }: Valores,
  vTotDFe: Decimal,
  totalConhecido: boolean,
): Obj {
  const p = entrada.prestacao;
  const vRec = ctx.num(p.vRec, 'prestacao.vRec', D1302) ?? vTotDFe;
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

function montarRodo(ctx: Ctx, r: Rodoviario): Obj {
  return clean({
    RNTRC: r.RNTRC,
    occ: lista(r.ordensDeColeta)?.map((o, n) => {
      const caminho = `rodoviario.ordensDeColeta[${n}]`;
      const cnpj = lerCnpj(o.emitente.CNPJ, { caminho: `${caminho}.emitente.CNPJ` });
      if (!cnpj.ok) ctx.issues.validador(cnpj.erro);
      return clean({
        serie: o.serie,
        nOcc: o.nOcc,
        dEmi: ctx.data(o.dEmi, `${caminho}.dEmi`),
        emiOcc: clean({
          CNPJ: cnpj.ok ? cnpj.valor : o.emitente.CNPJ,
          cInt: o.emitente.cInt,
          IE: digits(o.emitente.IE),
          UF: o.emitente.UF,
          fone: o.emitente.fone === undefined ? undefined : digits(o.emitente.fone),
        }),
      });
    }),
  });
}

function montarNormal(
  ctx: Ctx,
  entrada: DadosCteNormal,
  participantes: Participantes,
  emitente: string | undefined,
  emissao: Emissao,
): Obj {
  const { carga, cobranca } = entrada;
  if (carga.quantidades.length === 0) {
    ctx.issues.add('carga.quantidades', 'campo_obrigatorio', 'informe ao menos uma quantidade da carga');
  }
  if (carga.vCarga === undefined) {
    ctx.issues.regra('carga.vCarga', 'campo_obrigatorio', 'informe o valor da carga', ['G027', '581']);
  }
  const fatura = cobranca?.fatura;
  return clean({
    infCarga: clean({
      vCarga: ctx.texto(carga.vCarga, 'carga.vCarga', D1302),
      proPred: carga.proPred,
      xOutCat: carga.xOutCat,
      infQ: carga.quantidades.map((q, n) => ({
        cUnid: q.cUnid,
        tpMed: q.tpMed,
        qCarga: ctx.reqTexto(q.qCarga, `carga.quantidades[${n}].qCarga`, D1104),
      })),
      vCargaAverb: ctx.texto(carga.vCargaAverb, 'carga.vCargaAverb', D1302_OPC),
    }),
    infDoc: montarDocumentos(ctx, entrada, emissao),
    docAnt: montarTransportesAnteriores(ctx, entrada, participantes.tomador, emissao),
    infModal: { versaoModal: VERSAO, rodo: montarRodo(ctx, entrada.rodoviario) },
    veicNovos: lista(entrada.veiculosNovos)?.map((v, n) => ({
      chassi: v.chassi,
      cCor: v.cCor,
      xCor: v.xCor,
      cMod: v.cMod,
      vUnit: ctx.reqTexto(v.vUnit, `veiculosNovos[${n}].vUnit`, D1302),
      vFrete: ctx.reqTexto(v.vFrete, `veiculosNovos[${n}].vFrete`, D1302),
    })),
    cobr:
      cobranca === undefined
        ? undefined
        : clean({
            fat:
              fatura === undefined
                ? undefined
                : clean({
                    nFat: fatura.nFat,
                    vOrig: ctx.texto(fatura.vOrig, 'cobranca.fatura.vOrig', D1302_OPC),
                    vDesc: ctx.texto(fatura.vDesc, 'cobranca.fatura.vDesc', D1302_OPC),
                    vLiq: ctx.texto(fatura.vLiq, 'cobranca.fatura.vLiq', D1302_OPC),
                  }),
            dup: lista(cobranca.duplicatas)?.map((d, n) =>
              clean({
                nDup: d.nDup,
                dVenc: d.dVenc === undefined ? undefined : ctx.data(d.dVenc, `cobranca.duplicatas[${n}].dVenc`),
                vDup: ctx.texto(d.vDup, `cobranca.duplicatas[${n}].vDup`, D1302_OPC),
              }),
            ),
          }),
    infCteSub: montarSubstituicao(ctx, entrada, emitente, emissao),
  });
}

function montarAutorizados(ctx: Ctx, entrada: DadosCte, participantes: Participantes): Obj[] {
  const autorizados = entrada.autXML ?? [];
  if (autorizados.length > 10) ctx.issues.add('autXML', 'campo_invalido', 'no máximo 10 autorizados a baixar o XML');
  const atores = new Set(
    [...Object.values(participantes.atores), participantes.tomador].map((a) => numeroDoDocumento(a?.doc)),
  );
  const vistos = new Set<string>();
  return autorizados.map((a, n) => {
    const caminho = `autXML[${n}]`;
    const doc = ctx.doc(a, caminho, { cnpj: ['G193', '699'], cpf: ['G194', '700'] });
    const numero = numeroDoDocumento(doc);
    if (numero !== undefined) {
      if (vistos.has(numero)) ctx.issues.regra(caminho, 'duplicado', 'autorizado repetido', ['G195', '715']);
      if (atores.has(numero)) {
        ctx.issues.regra(caminho, 'duplicado', 'quem já está no CT-e não entra em autXML', ['G196', '828']);
      }
      vistos.add(numero);
    }
    return { ...doc };
  });
}

function montarRespTec(ctx: Ctx, r: ResponsavelTecnico): Obj {
  const cnpj = lerCnpj(r.CNPJ, { caminho: 'respTec.CNPJ' });
  if (!cnpj.ok) ctx.issues.validador(cnpj.erro);
  return { CNPJ: cnpj.ok ? cnpj.valor : r.CNPJ, xContato: r.xContato, email: r.email, fone: digits(r.fone) };
}

/**
 * Monta o CT-e. Devolve as ocorrências, todas de uma vez, em vez do documento quando alguma regra falha. Entrada
 * inválida nunca é exceção.
 */
export async function montarCte(entrada: DadosCte, opcoes: MontarCteOpcoes): Promise<ResultadoMontagemCte> {
  const ctx = new Ctx();
  const { issues } = ctx;
  const falha = (): ResultadoMontagemCte => ({ ok: false, ocorrencias: issues.list });
  const uf = entrada.emitente.endereco.UF;
  if (!ehUf(uf)) {
    issues.add('emitente.endereco.UF', 'campo_invalido', 'UF do emitente inválida');
    return falha();
  }
  if (!['0', '1', '2', '3'].includes(entrada.tpServ ?? '0')) {
    issues.add('tpServ', 'campo_invalido', 'tipo de serviço de 0 a 3; o vinculado a multimodal ainda não é montado');
    return falha();
  }
  const homologacao = opcoes.ambiente === 'homologacao';
  const cUF = ufPorSigla(uf)?.cUF as string;
  const deslocamentoMin = opcoes.deslocamentoMin ?? deslocamentoDaUf(uf);
  const dhEmi = formatarDh(opcoes.tempo.emissao.agora(), deslocamentoMin);
  const tpAmb = tpAmbDoAmbiente(opcoes.ambiente);

  // Município de envio, início e fim (G178, G180, G182)
  const envio = entrada.envio ?? entrada.emitente.endereco;
  if (entrada.envio !== undefined) ctx.municipio(envio, 'envio', ['G178', '493']);
  ctx.municipio(entrada.inicio, 'inicio', ['G180', '456']);
  ctx.municipio(entrada.fim, 'fim', ['G182', '414']);
  conferirCfop(ctx, entrada);

  // Emitente, numeração e chave
  const emitente = montarEmitente(ctx, entrada.emitente);
  const numeroDoEmitente = numeroDoDocumento(emitente.doc);
  const serie = inteiro(entrada.serie);
  const nCT = inteiro(entrada.nCT);
  conferirSerie(ctx, serie, emitente.doc !== undefined && 'CPF' in emitente.doc);
  if (!(nCT >= 1 && nCT <= 999_999_999)) issues.add('nCT', 'campo_invalido', 'nCT de 1 a 999999999');
  const cCT = gerarCct(entrada.cCT, nCT, opcoes.aleatorio ?? randomBytes);
  if (!/^\d{8}$/.test(cCT)) issues.add('cCT', 'campo_invalido', 'cCT tem 8 algarismos');

  const tpEmis = entrada.contingencia?.tpEmis ?? '1';
  const offline = conferirContingencia(ctx, entrada.contingencia, uf, opcoes.tempo.emissao.agora());
  const tpCTe = tpCTeDaEntrada(entrada);
  conferirFinalidadeNaContingencia(ctx, tpCTe, tpEmis);

  const participantes = montarParticipantes(ctx, entrada, homologacao);
  const emissao: Emissao = {
    interestadual: entrada.inicio.UF !== entrada.fim.UF,
    mes: Number(dhEmi.slice(0, 4)) * 12 + Number(dhEmi.slice(5, 7)),
  };
  const { icms, icmsUfFim, vTotTrib, infAdFisco } = entrada.impostos;
  const respTec = entrada.respTec ?? opcoes.respTec;
  const valores = lerValores(ctx, entrada);
  const antes = issues.list.length;
  const ib = await montarIbsCbs(
    {
      ctx,
      entrada,
      vTPrest: valores.vTPrest,
      emitente: emitente.doc,
      tomador: participantes.tomador?.doc,
      tempo: opcoes.tempo,
      deslocamentoMin,
    },
    opcoes.ibsCbs ?? {},
  );
  const somaTributos = dhEmi.slice(0, 4) > ibsCbs.totalSemIbsCbsAte;
  const soma = ib !== undefined && somaTributos ? ib.tributos : Decimal.ZERO;
  // Com o IBS e a CBS errados, o total que os soma é desconhecido.
  const totalConhecido = !somaTributos || issues.list.length === antes;
  const vTotDFe = valores.vTPrest.add(soma);
  const grupos = {
    compl: entrada.complemento === undefined ? undefined : montarComplemento(ctx, entrada.complemento),
    emit: emitente.grupo,
    rem: participantes.atores.remetente?.grupo,
    exped: participantes.atores.expedidor?.grupo,
    receb: participantes.atores.recebedor?.grupo,
    dest: participantes.atores.destinatario?.grupo,
    vPrest: montarPrestacao(ctx, entrada, valores, vTotDFe, totalConhecido),
    imp: clean({
      ICMS: montarIcms(ctx, icms, 'impostos.icms'),
      vTotTrib: ctx.texto(vTotTrib, 'impostos.vTotTrib', D1302),
      infAdFisco,
      ICMSUFFim: icmsUfFim === undefined ? undefined : montarIcmsUfFim(ctx, icmsUfFim, 'impostos.icmsUfFim'),
      IBSCBS: ib?.grupo,
      vTotDFe: ib === undefined ? undefined : formatarDecimal(vTotDFe, D1302),
    }),
    ...(entrada.complementados === undefined
      ? { infCTeNorm: montarNormal(ctx, entrada, participantes, numeroDoEmitente, emissao) }
      : { infCteComp: montarComplementados(ctx, entrada, numeroDoEmitente, emissao) }),
    autXML: lista(montarAutorizados(ctx, entrada, participantes)),
    infRespTec: respTec === undefined ? undefined : montarRespTec(ctx, respTec),
  };
  const papeis = ['remetente', 'expedidor', 'recebedor', 'destinatario'];
  const substituidos = tpAmb === '2' ? papeis.map((p) => `${p}.xNome`) : [];
  conferirTextosDaEntrada(entrada, InfCte as ComplexType, issues, substituidos);
  // Tudo o que é da entrada já foi conferido: a chave só se monta com os componentes certos.
  if (issues.list.length > 0) return falha();

  let chave: string;
  try {
    chave = montarChaveAcesso({
      cUF,
      aamm: dhEmi.slice(2, 4) + dhEmi.slice(5, 7),
      emitente: numeroDoEmitente as string,
      mod: '57',
      serie,
      nNF: nCT,
      tpEmis,
      cNF: cCT,
    });
  } catch (err) {
    if (!(err instanceof ErroDeValidacao)) throw err;
    for (const o of err.ocorrencias) issues.add('chave', 'chave_invalida', `${o.mensagem} (${o.code})`, 'montagem');
    return falha();
  }
  const lida = lerChaveAcesso(chave, { caminho: 'chave' });
  if (!lida.ok) {
    issues.add('chave', 'chave_invalida', `${lida.erro.mensagem} (${lida.erro.code})`, 'montagem');
    return falha();
  }
  const cDV = chave.slice(-1);

  const infCte = clean({
    versao: VERSAO,
    Id: `CTe${chave}`,
    ide: clean({
      cUF,
      cCT,
      CFOP: entrada.CFOP,
      natOp: entrada.natOp,
      mod: '57',
      serie: String(serie),
      nCT: String(nCT),
      dhEmi,
      tpImp: entrada.tpImp ?? '1',
      tpEmis,
      cDV,
      tpAmb,
      tpCTe,
      procEmi: '0',
      verProc: opcoes.verProc ?? formatarVerProc('sinete', VERSAO_PACOTE),
      cMunEnv: envio.cMun,
      xMunEnv: envio.xMun,
      UFEnv: envio.UF,
      modal: '01',
      tpServ: entrada.tpServ ?? '0',
      cMunIni: entrada.inicio.cMun,
      xMunIni: entrada.inicio.xMun,
      UFIni: entrada.inicio.UF,
      cMunFim: entrada.fim.cMun,
      xMunFim: entrada.fim.xMun,
      UFFim: entrada.fim.UF,
      // No leiaute, 0 é sim e 1 é não.
      retira: entrada.retira === true ? '0' : '1',
      xDetRetira: entrada.xDetRetira,
      indIEToma: entrada.tomador.indIEToma,
      ...participantes.grupoTomador,
      dhCont: offline === undefined ? undefined : formatarDh(offline.dhCont, deslocamentoMin),
      xJust: offline?.xJust,
    }),
    ...grupos,
  }) as unknown as TCTe_infCte;

  // Serialização canônica e validação estrita contra o schema, antes de qualquer assinatura.
  let xml: string;
  try {
    xml = `<CTe xmlns="${CTE_NS}">${serializar(InfCte as ComplexType, 'infCte', infCte as never, CTE_NS)}</CTe>`;
  } catch (err) {
    if (!(err instanceof ErroSerializacao)) throw err;
    issues.add(err.caminho, 'schema', err.message, 'montagem');
    return falha();
  }
  const raiz = primeiroFilho(lerXml(xml).raiz, 'infCte', CTE_NS);
  for (const i of raiz === undefined ? [] : validar(InfCte as ComplexType, raiz)) {
    issues.add(i.caminho, 'schema', `${i.code}: ${i.mensagem}`, 'montagem');
  }
  if (issues.list.length > 0) return falha();
  return { ok: true, valor: { chave, id: `CTe${chave}`, cCT, cDV, tpEmis, tpAmb, dhEmi, schema, infCte, xml } };
}
