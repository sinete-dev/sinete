/**
 * O que a montagem do CT-e e a do CT-e Simplificado têm igual: a abertura (emitente, numeração, contingência), os grupos
 * de mesmo leiaute e o fecho (chave de acesso, serialização canônica e conferência contra o schema).
 */

import type { Ambiente, ContextoDeTempo, Uf } from '@sinete/core';
import { ErroDeValidacao, ehUf, formatarVerProc, tpAmbDoAmbiente, ufPorSigla } from '@sinete/core';
import { lerXml, primeiroFilho } from '@sinete/core/xml';
import type { ComplexType } from '@sinete/schemas';
import { ErroSerializacao, serializar, validar } from '@sinete/schemas';
import { lerChaveAcesso, lerCnpj, montarChaveAcesso } from '@sinete/validators';
import regras from '../data/regras.json' with { type: 'json' };
import { D1104, D1302, D1302_OPC } from '../decimal.ts';
import { cteContingenciaDaUf, cteTpEmisDaSvc } from '../endpoints.ts';
import type {
  Carga,
  Cobranca,
  Complemento,
  Contingencia,
  DadosComunsCte,
  DocumentoPessoa,
  ResponsavelTecnico,
} from '../model.ts';
import type { Instante } from '../time.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';
import type { Ctx, Doc, Obj } from './contexto.ts';
import { clean, digits, lista, numeroDoDocumento } from './contexto.ts';
import type { IbsCbsOpcoes } from './ibscbs.ts';
import { montarEmitente } from './participantes.ts';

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

/** O CFOP está na relação dos que o CT-e aceita. */
export function conferirCfopDeTransporte(ctx: Ctx, CFOP: string | null | undefined): boolean {
  if (CFOP === undefined || CFOP === null) {
    ctx.issues.add('CFOP', 'campo_obrigatorio', 'campo obrigatório');
    return false;
  }
  if (regras.cfop.valores.includes(CFOP)) return true;
  ctx.issues.regra('CFOP', 'cfop_invalido', `${CFOP} não é CFOP de transporte aceito no CT-e`, ['G049', '676']);
  return false;
}

/** CFOP e as UFs dele. A UF inválida tem a ocorrência dela, e a regra que a compara não é avaliada. */
export function conferirCfop(
  ctx: Ctx,
  CFOP: string,
  [ini, fim, emit]: readonly [ini: string, fim: string, emit: string],
): void {
  if (!conferirCfopDeTransporte(ctx, CFOP)) return;
  if (!ehUf(emit) || ![ini, fim].every((uf) => uf === 'EX' || ehUf(uf))) return;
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

const PERIODO: readonly string[] = ['0', '1', '2', '3', '4'];

export function montarComplemento(ctx: Ctx, c: Complemento): Obj {
  const { fluxo, entrega } = c;
  let Entrega: Obj | undefined;
  if (entrega !== undefined) {
    const d = entrega.data ?? { tpPer: '0' };
    const h = entrega.hora ?? { tpHor: '0' };
    const data = (v: string, campo: string): string => ctx.data(v, `complemento.entrega.data.${campo}`);
    const hora = (v: string | undefined, campo: string): string | undefined => {
      if (v === undefined)
        ctx.issues.add(`complemento.entrega.hora.${campo}`, 'campo_obrigatorio', 'campo obrigatório');
      return v;
    };
    // O schema reparte os valores entre três grupos, e nenhum deles responde sozinho pelo campo.
    if (!PERIODO.includes(d.tpPer)) ctx.issues.add('complemento.entrega.data.tpPer', 'campo_invalido', 'use de 0 a 4');
    if (!PERIODO.includes(h.tpHor)) ctx.issues.add('complemento.entrega.hora.tpHor', 'campo_invalido', 'use de 0 a 4');
    Entrega = {
      ...(d.tpPer === '0'
        ? { semData: { tpPer: '0' } }
        : d.tpPer === '4'
          ? { noPeriodo: { tpPer: '4', dIni: data(d.dIni, 'dIni'), dFim: data(d.dFim, 'dFim') } }
          : { comData: { tpPer: d.tpPer, dProg: data(d.dProg, 'dProg') } }),
      ...(h.tpHor === '0'
        ? { semHora: { tpHor: '0' } }
        : h.tpHor === '4'
          ? { noInter: { tpHor: '4', hIni: hora(h.hIni, 'hIni'), hFim: hora(h.hFim, 'hFim') } }
          : { comHora: { tpHor: h.tpHor, hProg: hora(h.hProg, 'hProg') } }),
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
      const mensagem = 'entrada em contingência posterior à emissão';
      issues.regra('contingencia.dhCont', 'contingencia_invalida', mensagem, ['G010', '588']);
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

/** `documentos`: os documentos de quem já está no CT-e. */
export function montarAutorizados(
  ctx: Ctx,
  autorizados: readonly DocumentoPessoa[] = [],
  documentos: readonly (Doc | undefined)[],
): Obj[] {
  if (autorizados.length > 10) ctx.issues.add('autXML', 'campo_invalido', 'no máximo 10 autorizados a baixar o XML');
  const atores = new Set(documentos.map(numeroDoDocumento));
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

export function montarRespTec(ctx: Ctx, r: ResponsavelTecnico): Obj {
  const cnpj = lerCnpj(r.CNPJ, { caminho: 'respTec.CNPJ' });
  if (!cnpj.ok) ctx.issues.validador(cnpj.erro, ['G210', '836']);
  return { CNPJ: cnpj.ok ? cnpj.valor : r.CNPJ, xContato: r.xContato, email: r.email, fone: digits(r.fone) };
}

/** `infCarga`, sem a conferência do valor da carga, que cada CT-e faz do seu jeito. */
export function montarCarga(ctx: Ctx, carga: Carga): Obj {
  if (carga.quantidades.length === 0) {
    ctx.issues.add('carga.quantidades', 'campo_obrigatorio', 'informe ao menos uma quantidade da carga');
  }
  return clean({
    vCarga: ctx.texto(carga.vCarga, 'carga.vCarga', D1302),
    proPred: carga.proPred,
    xOutCat: carga.xOutCat,
    infQ: carga.quantidades.map((q, n) => ({
      cUnid: q.cUnid,
      tpMed: q.tpMed,
      qCarga: ctx.reqTexto(q.qCarga, `carga.quantidades[${n}].qCarga`, D1104),
    })),
    vCargaAverb: ctx.texto(carga.vCargaAverb, 'carga.vCargaAverb', D1302_OPC),
  });
}

export function montarCobranca(ctx: Ctx, cobranca: Cobranca | undefined): Obj | undefined {
  if (cobranca === undefined) return undefined;
  const { fatura } = cobranca;
  return clean({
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
  });
}

/** Campos da entrada que os dois CT-e têm iguais. */
export type CabecalhoDaEntrada = Pick<
  DadosComunsCte,
  'serie' | 'nCT' | 'cCT' | 'CFOP' | 'natOp' | 'tpImp' | 'envio' | 'retira' | 'xDetRetira' | 'emitente' | 'contingencia'
>;

/** 57, CT-e; 67, CT-e OS. */
export type ModeloCte = '57' | '67';

/** Emitente, numeração e emissão já conferidos. */
export interface Abertura {
  readonly modelo: ModeloCte;
  readonly emitente: { readonly doc: Doc | undefined; readonly grupo: Obj };
  readonly homologacao: boolean;
  readonly cUF: string;
  readonly serie: number;
  readonly nCT: number;
  readonly dhEmi: string;
  /** O instante do `dhEmi`. */
  readonly emissao: Instante;
  readonly deslocamentoMin: number;
  readonly tpEmis: '1' | '2' | '7' | '8';
  readonly tpAmb: '1' | '2';
  readonly cCT: string;
  /** Contingência off-line, a única com data e motivo no documento. */
  readonly offline: ContingenciaOffline | undefined;
  /** O que o `ide` tem igual nos dois, menos o dígito da chave e a contingência. */
  readonly ide: Obj;
  /** `ano * 12 + mês` da emissão, para a idade das chaves. */
  readonly mes: number;
}

/** Confere e monta o começo do CT-e. Só a UF inválida do emitente impede de seguir. */
export function abrirMontagem(
  ctx: Ctx,
  entrada: CabecalhoDaEntrada,
  opcoes: MontarCteOpcoes,
  modelo: ModeloCte = '57',
): Abertura | undefined {
  const { issues } = ctx;
  const uf = entrada.emitente.endereco.UF;
  if (!ehUf(uf)) {
    issues.add('emitente.endereco.UF', 'campo_invalido', 'UF do emitente inválida');
    return undefined;
  }
  const cUF = ufPorSigla(uf)?.cUF as string;
  const deslocamentoMin = opcoes.deslocamentoMin ?? deslocamentoDaUf(uf);
  const agora = opcoes.tempo.emissao.agora();
  const dhEmi = formatarDh(agora, deslocamentoMin);
  const tpAmb = tpAmbDoAmbiente(opcoes.ambiente);
  const envio = entrada.envio ?? entrada.emitente.endereco;
  if (entrada.envio !== undefined) ctx.municipio(envio, 'envio', ['G178', '493']);

  const emitente = montarEmitente(ctx, entrada.emitente);
  const serie = inteiro(entrada.serie);
  const nCT = inteiro(entrada.nCT);
  conferirSerie(ctx, serie, emitente.doc !== undefined && 'CPF' in emitente.doc);
  if (!(nCT >= 1 && nCT <= 999_999_999)) issues.add('nCT', 'campo_invalido', 'nCT de 1 a 999999999');
  const cCT = gerarCct(entrada.cCT, nCT, opcoes.aleatorio ?? randomBytes);
  if (!/^\d{8}$/.test(cCT)) issues.add('cCT', 'campo_invalido', 'cCT tem 8 algarismos');
  const tpEmis = entrada.contingencia?.tpEmis ?? '1';
  const offline = conferirContingencia(ctx, entrada.contingencia, uf, agora);
  return {
    modelo,
    emitente,
    homologacao: opcoes.ambiente === 'homologacao',
    cUF,
    serie,
    nCT,
    dhEmi,
    emissao: agora,
    deslocamentoMin,
    tpEmis,
    tpAmb,
    cCT,
    offline,
    mes: Number(dhEmi.slice(0, 4)) * 12 + Number(dhEmi.slice(5, 7)),
    ide: clean({
      cUF,
      cCT,
      CFOP: entrada.CFOP,
      natOp: entrada.natOp,
      mod: modelo,
      serie: String(serie),
      nCT: String(nCT),
      dhEmi,
      tpImp: entrada.tpImp ?? '1',
      tpEmis,
      tpAmb,
      procEmi: '0',
      verProc: opcoes.verProc ?? formatarVerProc('sinete', VERSAO_PACOTE),
      cMunEnv: envio.cMun,
      xMunEnv: envio.xMun,
      UFEnv: envio.UF,
      // No leiaute, 0 é sim e 1 é não. O CT-e OS não tem o campo.
      retira: modelo === '67' ? undefined : entrada.retira === true ? '0' : '1',
      xDetRetira: entrada.xDetRetira,
    }),
  };
}

export interface Fecho {
  readonly raiz: 'CTe' | 'CTeSimp' | 'CTeOS';
  /** Descritor do `infCte` da raiz. */
  readonly tipo: ComplexType;
  /** O que o `ide` tem além do da abertura. */
  readonly ide: Obj;
  readonly grupos: Obj;
}

export interface Fechado<T> {
  readonly chave: string;
  readonly id: string;
  readonly cCT: string;
  readonly cDV: string;
  readonly tpEmis: '1' | '2' | '7' | '8';
  readonly tpAmb: '1' | '2';
  readonly dhEmi: string;
  readonly infCte: T;
  readonly xml: string;
}

/** Chave de acesso e serialização canônica, validada contra o schema. `undefined` com o motivo nas ocorrências. */
export function fecharMontagem<T>(ctx: Ctx, a: Abertura, f: Fecho): Fechado<T> | undefined {
  const { issues } = ctx;
  // Tudo o que é da entrada já foi conferido: a chave só se monta com os componentes certos.
  if (issues.list.length > 0) return undefined;
  const { dhEmi, tpEmis, tpAmb, cCT } = a;
  let chave: string;
  try {
    chave = montarChaveAcesso({
      cUF: a.cUF,
      aamm: dhEmi.slice(2, 4) + dhEmi.slice(5, 7),
      emitente: numeroDoDocumento(a.emitente.doc) as string,
      mod: a.modelo,
      serie: a.serie,
      nNF: a.nCT,
      tpEmis,
      cNF: cCT,
    });
  } catch (err) {
    if (!(err instanceof ErroDeValidacao)) throw err;
    for (const o of err.ocorrencias) issues.add('chave', 'chave_invalida', `${o.mensagem} (${o.code})`, 'montagem');
    return undefined;
  }
  const lida = lerChaveAcesso(chave, { caminho: 'chave' });
  if (!lida.ok) {
    issues.add('chave', 'chave_invalida', `${lida.erro.mensagem} (${lida.erro.code})`, 'montagem');
    return undefined;
  }
  const cDV = chave.slice(-1);
  const id = `CTe${chave}`;
  const contingencia =
    a.offline === undefined ? {} : { dhCont: formatarDh(a.offline.dhCont, a.deslocamentoMin), xJust: a.offline.xJust };
  const infCte = clean({
    versao: VERSAO,
    Id: id,
    ide: clean({ ...a.ide, cDV, ...contingencia, ...f.ide }),
    ...f.grupos,
  });

  // Serialização canônica e validação estrita contra o schema, antes de qualquer assinatura.
  let xml: string;
  try {
    // Só a raiz do CT-e OS leva a versão.
    const versao = f.raiz === 'CTeOS' ? ` versao="${VERSAO}"` : '';
    xml = `<${f.raiz} xmlns="${CTE_NS}"${versao}>${serializar(f.tipo, 'infCte', infCte as never, CTE_NS)}</${f.raiz}>`;
  } catch (err) {
    if (!(err instanceof ErroSerializacao)) throw err;
    issues.add(err.caminho, 'schema', err.message, 'montagem');
    return undefined;
  }
  const raiz = primeiroFilho(lerXml(xml).raiz, 'infCte', CTE_NS);
  for (const i of raiz === undefined ? [] : validar(f.tipo, raiz)) {
    issues.add(i.caminho, 'schema', `${i.code}: ${i.mensagem}`, 'montagem');
  }
  if (issues.list.length > 0) return undefined;
  return { chave, id, cCT, cDV, tpEmis, tpAmb, dhEmi, infCte: infCte as unknown as T, xml };
}
