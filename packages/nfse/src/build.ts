/**
 * Montagem da DPS: entrada do domínio (`DadosDps`) para o XML canônico do leiaute vigente (1.01, ou 1.02 com `versaoLeiaute`), validado no XSD antes
 * de devolver, e assinatura por splice (`assinarDps`).
 *
 * O XML sai com a declaração `<?xml version="1.0" encoding="UTF-8"?>`: a Sefin Nacional recusa sem ela (E1229,
 * aprendido no spike S2, ADR 0004). A declaração fica fora do elemento assinado (`infDPS`), então a assinatura é a
 * mesma com ou sem ela; o sinete a põe antes de assinar para que a string assinada seja exatamente a enviada.
 */

import type { Ambiente, Assinador, ContextoDeTempo, Ocorrencia, Relogio } from '@sinete/core';
import { ErroDeConfiguracao, formatarDataHoraComFuso, formatarVerProc, tpAmbDoAmbiente } from '@sinete/core';
import { assinarXml, ErroXml } from '@sinete/core/xml';
import type { ComplexType, ElementoRaiz, Particle } from '@sinete/schemas';
import {
  ErroSerializacao,
  ehComplexType,
  ehElementParticle,
  ehWildcard,
  serializarRaiz,
  validarRaiz,
} from '@sinete/schemas';
import type {
  TCInfDPS,
  TCInfoValores,
  TCRTCInfoIBSCBS,
  TCServ,
  TCTribMunicipal,
  TCTribTotal,
} from '@sinete/schemas/nfse/1.01-20260727';
import type {
  TCInfDPS as TCInfDPS102,
  TCInfoValores as TCInfoValores102,
  TCRTCInfoIBSCBS as TCRTCInfoIBSCBS102,
  TCServ as TCServ102,
} from '@sinete/schemas/nfse/1.02-20261208';
import { cnpjValido, cpfValido } from '@sinete/validators';
import type { InscricaoFederal } from './codigos.ts';
import { cTribNacDps, idDps } from './codigos.ts';
import ibsCbsObrigatorio from './data/ibs-cbs-obrigatorio.json' with { type: 'json' };
import type { VersaoLeiauteNfse } from './leiaute.ts';
import { leiauteVigente, leiauteVigente102, versaoLeiauteDe } from './leiaute.ts';
import type { DadosDps, IbsCbsDps, Prestador } from './model.ts';
import { CAMPOS, CAMPOS_102, conferirTextosDaEntrada } from './textos.ts';
import { formatarValor } from './valores.ts';
import { VERSAO_PACOTE } from './versao-gerada.ts';

/** Declaração XML exigida pela Sefin Nacional (E1229). */
export const DECLARACAO_XML = '<?xml version="1.0" encoding="UTF-8"?>';

/** Fuso de Brasília, o padrão do `dhEmi` e da data de competência. */
const BRASILIA = -180;

export interface MontarDpsOpcoes {
  readonly ambiente: Ambiente;
  /** Relógios de emissão (`dhEmi`, escolha do leiaute) e de fato gerador (`dCompet` padrão). */
  readonly tempo: ContextoDeTempo;
  /**
   * Versão do leiaute da DPS. Padrão `1.01`. A `1.02` (NT SE/CGNFS-e 009) vai, em produção, para outro endereço da
   * Sefin: o cliente o escolhe pela versão da própria DPS.
   */
  readonly versaoLeiaute?: VersaoLeiauteNfse;
  /** Versão do aplicativo (`verAplic`, até 20 caracteres). Padrão `sinete <versão do @sinete/nfse>` (`formatarVerProc`). */
  readonly verAplic?: string;
  /** Fuso do `dhEmi` e da competência padrão, em minutos. Padrão -180 (Brasília). */
  readonly deslocamentoMin?: number;
}

/** DPS montada e validada, pronta para assinar. */
export interface DpsMontada {
  /** XML com a declaração UTF-8 e sem assinatura. */
  readonly xml: string;
  /** Id do `infDPS` (`DPS` + 42 posições). */
  readonly id: string;
  readonly ambiente: Ambiente;
  /** Subpath do módulo de schema usado (`nfse/1.01-20260727`). */
  readonly modulo: string;
  /**
   * Versão do leiaute (atributo `versao` da DPS). O `montarDps` sempre a informa. É opcional no tipo para quem guarda a
   * DPS e remonta o objeto antes de assinar.
   */
  readonly versaoLeiaute?: VersaoLeiauteNfse;
  readonly dhEmi: string;
  readonly dCompet: string;
  /** Pontos que não impedem a emissão e pedem uma decisão de quem emite. Ausente quando não há nenhum. */
  readonly avisos?: readonly AvisoDps[];
}

/** Aviso de uma DPS montada. */
export interface AvisoDps {
  /**
   * `ibs_cbs_ausente`: a DPS não tem o grupo `ibsCbs`, e a planilha da Sefin tem a regra E0855, que o exige na
   * competência a partir de 01/10/2026 (no leiaute 1.02, e no 1.01 só na produção restrita). A regra não abre exceção
   * para o Simples Nacional, e o Ato Conjunto RFB/CGIBS nº 27/2026 só cobra o grupo a partir de 01/03/2027 de quem não
   * optou pelo regime regular.
   */
  readonly code: 'ibs_cbs_ausente';
  readonly caminho: string;
  readonly mensagem: string;
}

export type ResultadoMontagemDps =
  | { readonly ok: true; readonly valor: DpsMontada }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

type Doc = { CNPJ?: string; CPF?: string; NIF?: string; cNaoNIF?: string };

function conferirDocumento(doc: Doc | undefined, path: string, issues: Ocorrencia[]): void {
  if (doc === undefined) return;
  if (doc.CNPJ !== undefined && !cnpjValido(doc.CNPJ)) {
    issues.push({ caminho: `${path}.CNPJ`, code: 'documento_invalido', mensagem: 'CNPJ inválido (DV)' });
  }
  if (doc.CPF !== undefined && !cpfValido(doc.CPF)) {
    issues.push({ caminho: `${path}.CPF`, code: 'documento_invalido', mensagem: 'CPF inválido (DV)' });
  }
}

function inscricaoDoEmitente(input: DadosDps, issues: Ocorrencia[]): InscricaoFederal | undefined {
  const tp = input.tpEmit ?? '1';
  const [quem, path]: [Doc | undefined, string] =
    tp === '1'
      ? [input.prestador as Doc, 'prestador']
      : tp === '2'
        ? [input.tomador as Doc | undefined, 'tomador']
        : [input.intermediario as Doc | undefined, 'intermediario'];
  if (quem?.CNPJ !== undefined) return { CNPJ: quem.CNPJ };
  if (quem?.CPF !== undefined) return { CPF: quem.CPF };
  issues.push({
    caminho: path,
    code: 'emitente_sem_inscricao',
    mensagem: `o emitente da DPS (tpEmit ${tp}) precisa de CNPJ ou CPF: é a inscrição que forma o Id`,
  });
  return undefined;
}

function texto(v: string | number | bigint, pattern: RegExp, path: string, issues: Ocorrencia[]): string {
  const s = String(v).trim();
  if (!pattern.test(s)) issues.push({ caminho: path, code: 'campo_invalido', mensagem: `valor fora do formato: ${s}` });
  return s;
}

type Diferimento = { pDifUF: string; pDifMun: string; pDifCBS: string };

function diferimentoDe(g: IbsCbsDps, issues: Ocorrencia[]): Diferimento | undefined {
  const dif = g.classificacao.diferimento;
  if (dif === undefined) return undefined;
  const pct = (v: string | number, campo: string): string =>
    formatarValor(v, `ibsCbs.classificacao.diferimento.${campo}`, issues) ?? '0';
  return {
    pDifUF: pct(dif.pDifUF, 'pDifUF'),
    pDifMun: pct(dif.pDifMun, 'pDifMun'),
    pDifCBS: pct(dif.pDifCBS, 'pDifCBS'),
  };
}

function ibsCbsDps(g: IbsCbsDps, issues: Ocorrencia[]): TCRTCInfoIBSCBS {
  const c = g.classificacao;
  const gDif = diferimentoDe(g, issues);
  return {
    finNFSe: g.finNFSe ?? '0',
    ...(g.indFinal === undefined ? {} : { indFinal: g.indFinal }),
    cIndOp: g.cIndOp ?? '',
    ...(g.tpOper === undefined ? {} : { tpOper: g.tpOper }),
    ...(g.refNFSe === undefined ? {} : { gRefNFSe: { refNFSe: [...g.refNFSe] } }),
    ...(g.tpEnteGov === undefined ? {} : { tpEnteGov: g.tpEnteGov }),
    indDest: g.indDest,
    ...(g.destinatario === undefined ? {} : { dest: g.destinatario }),
    ...(g.imovel === undefined ? {} : { imovel: g.imovel as NonNullable<TCRTCInfoIBSCBS['imovel']> }),
    valores: {
      ...(g.reembolsos === undefined ? {} : { gReeRepRes: g.reembolsos }),
      trib: {
        gIBSCBS: {
          CST: c.CST,
          cClassTrib: c.cClassTrib,
          ...(c.cCredPres === undefined ? {} : { cCredPres: c.cCredPres }),
          ...(c.tributacaoRegular === undefined ? {} : { gTribRegular: c.tributacaoRegular }),
          ...(gDif === undefined ? {} : { gDif }),
        },
      },
    },
  };
}

/**
 * Grupo `IBSCBS` do 1.02: a finalidade e o destinatário subiram para o `infDPS`, e o CST e o cClassTrib, para `trib`. O
 * `gIBSCBS` só leva os grupos opcionais, então sai apenas com algum deles.
 */
function ibsCbsDps102(g: IbsCbsDps, issues: Ocorrencia[]): TCRTCInfoIBSCBS102 {
  const c = g.classificacao;
  const gDif = diferimentoDe(g, issues);
  const gIBSCBS = {
    ...(c.cCredPres === undefined ? {} : { cCredPres: c.cCredPres }),
    ...(c.tributacaoRegular === undefined ? {} : { gTribRegular: c.tributacaoRegular }),
    ...(gDif === undefined ? {} : { gDif }),
  };
  return {
    ...(g.indFinal === undefined ? {} : { indFinal: g.indFinal }),
    ...(g.cIndOp === undefined ? {} : { cIndOp: g.cIndOp }),
    ...(g.tpOper === undefined ? {} : { tpOper: g.tpOper }),
    ...(g.refNFSe === undefined ? {} : { gRefNFSe: { refNFSe: [...g.refNFSe] } }),
    ...(g.tpEnteGov === undefined ? {} : { tpEnteGov: g.tpEnteGov }),
    ...(g.imovel === undefined ? {} : { imovel: g.imovel as NonNullable<TCRTCInfoIBSCBS102['imovel']> }),
    ...(g.bensMoveis === undefined ? {} : { bensMoveis: [...g.bensMoveis] }),
    ...(g.condominios === undefined ? {} : { condominios: g.condominios }),
    valores: {
      trib: {
        CST: c.CST,
        cClassTrib: c.cClassTrib,
        ...(Object.keys(gIBSCBS).length === 0 ? {} : { gIBSCBS }),
      },
    },
  };
}

/** Campos da entrada que só existem numa versão do leiaute, com o que usar na outra. */
const EXCLUSIVOS: Readonly<Record<VersaoLeiauteNfse, readonly (readonly [string, string])[]>> = {
  '1.01': [
    ['valores.deducaoReducao', 'no 1.02, use valores.ajusteBC'],
    ['ibsCbs.reembolsos', 'no 1.02, use valores.ajusteBC com os documentos de tpAjusteBC 101 a 105 e 199'],
    ['servico.comExt.vServMoeda', 'no 1.02, use nFatura e vFatura'],
    ['servico.comExt.nDI', 'no 1.02, use nDUIMP'],
    ['servico.comExt.nRE', 'no 1.02, use nDUE'],
  ],
  '1.02': [
    ['valores.ajusteBC', 'no 1.01, use valores.deducaoReducao ou ibsCbs.reembolsos'],
    ['indDest', 'no 1.01, use ibsCbs.indDest'],
    ['destinatario', 'no 1.01, use ibsCbs.destinatario'],
    ['ibsCbs.bensMoveis', 'o 1.01 não tem o grupo'],
    ['ibsCbs.condominios', 'o 1.01 não tem o grupo'],
    ['servico.comExt.nFatura', 'o 1.01 não tem o campo'],
    ['servico.comExt.vFatura', 'no 1.01, use vServMoeda'],
    ['servico.comExt.nDUIMP', 'no 1.01, use nDI'],
    ['servico.comExt.nDUE', 'no 1.01, use nRE'],
    ['servico.comExt.nContCambio', 'o 1.01 não tem o campo'],
    ['servico.atvEvento.cMun', 'o 1.01 não tem o campo'],
  ],
};

function conferirVersao(entrada: DadosDps, versao: VersaoLeiauteNfse, issues: Ocorrencia[]): void {
  const outra = versao === '1.01' ? '1.02' : '1.01';
  for (const [caminho, dica] of EXCLUSIVOS[outra]) {
    let v: unknown = entrada;
    for (const k of caminho.split('.')) v = (v as Record<string, unknown> | undefined)?.[k];
    if (v !== undefined)
      issues.push({ caminho, code: 'campo_proibido', mensagem: `só existe no leiaute ${outra}: ${dica}` });
  }
  if (versao === '1.01' && entrada.ibsCbs !== undefined && entrada.ibsCbs.cIndOp === undefined)
    issues.push({
      caminho: 'ibsCbs.cIndOp',
      code: 'campo_obrigatorio',
      mensagem: 'o leiaute 1.01 exige o código indicador da operação',
    });
}

/**
 * Aponta cada campo do `infDPS` montado que o leiaute não declara. O serializer ignora o que não conhece, então um grupo
 * repassado com um campo a mais perderia o dado em silêncio, com o XML ainda válido no XSD.
 */
function camposForaDoLeiaute(
  ct: ComplexType,
  valor: unknown,
  caminho: string,
  versao: string,
  issues: Ocorrencia[],
): void {
  if (typeof valor !== 'object' || valor === null) return;
  const filhos = new Map<string, ComplexType | undefined>();
  const visitar = (p: Particle): void => {
    if (ehWildcard(p)) filhos.set('$any', undefined);
    else if (ehElementParticle(p)) filhos.set(p.e, ehComplexType(p.t) ? p.t : undefined);
    else for (const i of p.i) visitar(i);
  };
  if (ct.c) visitar(ct.c);
  const atributos = new Set((ct.a ?? []).map((a) => a.a));
  for (const [k, v] of Object.entries(valor)) {
    if (v === undefined || k === '$attrs' || k === '$text' || atributos.has(k)) continue;
    const p = `${caminho}.${k}`;
    if (!filhos.has(k)) {
      issues.push({
        caminho: p,
        code: 'campo_proibido',
        mensagem: `o campo não existe no leiaute ${versao} da DPS`,
        origem: 'montagem',
      });
      continue;
    }
    const filho = filhos.get(k);
    if (filho === undefined) continue;
    if (Array.isArray(v)) for (const [i, x] of v.entries()) camposForaDoLeiaute(filho, x, `${p}[${i}]`, versao, issues);
    else camposForaDoLeiaute(filho, v, p, versao, issues);
  }
}

function servico(input: DadosDps, issues: Ocorrencia[]): TCServ & TCServ102 {
  const s = input.servico;
  let cTribNac = s.cTribNac;
  try {
    cTribNac = cTribNacDps(s.cTribNac);
  } catch (e) {
    issues.push({ caminho: 'servico.cTribNac', code: 'campo_invalido', mensagem: (e as Error).message });
  }
  return {
    locPrest: s.local,
    cServ: {
      cTribNac,
      ...(s.cTribMun === undefined ? {} : { cTribMun: s.cTribMun }),
      xDescServ: s.xDescServ,
      ...(s.cNBS === undefined ? {} : { cNBS: s.cNBS }),
      ...(s.cIntContrib === undefined ? {} : { cIntContrib: s.cIntContrib }),
    },
    ...(s.comExt === undefined ? {} : { comExt: s.comExt }),
    ...(s.obra === undefined ? {} : { obra: s.obra }),
    ...(s.atvEvento === undefined ? {} : { atvEvento: s.atvEvento }),
    ...(s.infoCompl === undefined ? {} : { infoCompl: s.infoCompl }),
    // O comércio exterior tem uma forma em cada versão: `conferirVersao` recusa os campos da outra.
  } as TCServ & TCServ102;
}

/**
 * Total aproximado dos tributos (Lei 12.741/2012) pelo regime do prestador no Simples Nacional, como o Anexo I exige:
 * `indTotTrib` só no MEI (E0712 no ME/EPP, E0713 no não optante) e `pTotTribSN` nunca no MEI (E0710) nem no não
 * optante (E0713). Sem o grupo, o MEI recebe `indTotTrib` 0 (não informado); os outros regimes precisam informar,
 * porque não há valor neutro permitido para eles. Com tomador ou intermediário emitindo, o grupo é obrigatório e não é
 * conferido: o regime do emitente não está na DPS.
 */
function totalTributos(input: DadosDps, issues: Ocorrencia[]): TCTribTotal {
  // As regras olham o regime do emitente. A DPS só traz o do prestador: com tomador ou intermediário emitindo
  // (tpEmit 2 e 3), o regime é desconhecido aqui, então nada é presumido nem recusado localmente.
  const regime = (input.tpEmit ?? '1') === '1' ? input.prestador.regTrib.opSimpNac : undefined;
  const t = input.tributacao.totTrib;
  const path = 'tributacao.totTrib';
  if (t === undefined) {
    if (regime === '2') return { indTotTrib: '0' };
    issues.push({
      caminho: path,
      code: 'campo_obrigatorio',
      mensagem:
        regime === undefined
          ? 'informe o total de tributos do emitente (tomador ou intermediário): o regime dele não vem na DPS'
          : 'informe vTotTrib ou pTotTrib (e pTotTribSN no ME/EPP): indTotTrib só vale para o MEI (E0712, E0713)',
    });
    return { indTotTrib: '0' };
  }
  const recusa = (codigo: string, campo: string): void => {
    issues.push({
      caminho: `${path}.${campo}`,
      code: 'campo_proibido',
      mensagem: `${campo} não é permitido para este regime do Simples Nacional (${codigo})`,
    });
  };
  if (t.indTotTrib !== undefined && regime === '3') recusa('E0712', 'indTotTrib');
  if (t.indTotTrib !== undefined && regime === '1') recusa('E0713', 'indTotTrib');
  if (t.pTotTribSN !== undefined && regime === '2') recusa('E0710', 'pTotTribSN');
  if (t.pTotTribSN !== undefined && regime === '1') recusa('E0713', 'pTotTribSN');
  return t;
}

function valores(input: DadosDps, issues: Ocorrencia[]): TCInfoValores & TCInfoValores102 {
  const v = input.valores;
  const money = (x: string | number | undefined, campo: string): string | undefined =>
    x === undefined ? undefined : formatarValor(x, `valores.${campo}`, issues);
  const vServ = money(v.vServ, 'vServ') ?? '0.00';
  const vReceb = money(v.vReceb, 'vReceb');
  const vDescIncond = money(v.vDescIncond, 'vDescIncond');
  const vDescCond = money(v.vDescCond, 'vDescCond');
  const iss = input.tributacao.issqn;
  const pAliq = iss.pAliq === undefined ? undefined : formatarValor(iss.pAliq, 'tributacao.issqn.pAliq', issues);
  const tribMun: TCTribMunicipal = {
    tribISSQN: iss.tribISSQN,
    ...(iss.cPaisResult === undefined ? {} : { cPaisResult: iss.cPaisResult }),
    ...(iss.tpImunidade === undefined ? {} : { tpImunidade: iss.tpImunidade }),
    ...(iss.exigSusp === undefined ? {} : { exigSusp: iss.exigSusp }),
    ...(iss.BM === undefined ? {} : { BM: iss.BM }),
    tpRetISSQN: iss.tpRetISSQN,
    ...(pAliq === undefined ? {} : { pAliq }),
  };
  return {
    vServPrest: { ...(vReceb === undefined ? {} : { vReceb }), vServ },
    ...(vDescIncond === undefined && vDescCond === undefined
      ? {}
      : {
          vDescCondIncond: {
            ...(vDescIncond === undefined ? {} : { vDescIncond }),
            ...(vDescCond === undefined ? {} : { vDescCond }),
          },
        }),
    ...(v.deducaoReducao === undefined ? {} : { vDedRed: v.deducaoReducao }),
    ...(v.ajusteBC === undefined ? {} : { vAjusteBC: v.ajusteBC }),
    trib: {
      tribMun,
      ...(input.tributacao.federal === undefined ? {} : { tribFed: input.tributacao.federal }),
      totTrib: totalTributos(input, issues),
    },
  };
}

/** O aviso da E0855, pela versão do leiaute, pelo ambiente e pela competência (`data/ibs-cbs-obrigatorio.json`). */
function avisosDaDps(
  entrada: DadosDps,
  versao: VersaoLeiauteNfse,
  ambiente: Ambiente,
  dCompet: string,
): readonly AvisoDps[] {
  const { competenciaDesde, leiautes, simples } = ibsCbsObrigatorio;
  if (entrada.ibsCbs !== undefined || dCompet < competenciaDesde) return [];
  if (!leiautes.some((l) => l.versao === versao && l.ambientes.includes(ambiente))) return [];
  // Só a DPS emitida pelo prestador diz o regime do emitente: 2 é MEI e 3 é ME ou EPP.
  const regime = (entrada.tpEmit ?? '1') === '1' ? entrada.prestador.regTrib?.opSimpNac : undefined;
  const doSimples = regime === '2' || regime === '3';
  return [
    {
      code: 'ibs_cbs_ausente',
      caminho: 'ibsCbs',
      mensagem:
        'a DPS não tem o grupo do IBS e da CBS, que a regra E0855 da Sefin exige na competência a partir de 01/10/2026' +
        (doSimples && dCompet <= simples.dispensadoAte
          ? '. A regra não abre exceção para o Simples Nacional, embora o Ato Conjunto RFB/CGIBS nº 27/2026 só cobre o grupo a partir de 01/03/2027 de quem não optou pelo regime regular'
          : ''),
    },
  ];
}

/**
 * Monta e valida a DPS. Nunca lança por dado de entrada: tudo o que impede a DPS vira `Ocorrencia` (formato,
 * documento com DV errado, competência depois da emissão, schema). Lança `ErroDeConfiguracao` só por opção inválida.
 */
export async function montarDps(entrada: DadosDps, opcoes: MontarDpsOpcoes): Promise<ResultadoMontagemDps> {
  const issues: Ocorrencia[] = [];
  const offset = opcoes.deslocamentoMin ?? BRASILIA;
  const verAplic = opcoes.verAplic ?? formatarVerProc('sinete', VERSAO_PACOTE);
  if (verAplic.length === 0 || verAplic.length > 20)
    throw new ErroDeConfiguracao('verAplic precisa ter de 1 a 20 caracteres');
  const versao = versaoLeiauteDe(opcoes.versaoLeiaute);
  const { vigencia, leiaute } =
    versao === '1.02'
      ? leiauteVigente102(opcoes.ambiente, opcoes.tempo.emissao)
      : leiauteVigente(opcoes.ambiente, opcoes.tempo.emissao);
  const raiz = leiaute.DPSElement as ElementoRaiz<unknown>;
  const dhEmi = formatarDataHoraComFuso(opcoes.tempo.emissao.agora(), offset);
  const dCompet = entrada.dCompet ?? formatarDataHoraComFuso(opcoes.tempo.fatoGerador.agora(), offset).slice(0, 10);
  if (dCompet > dhEmi.slice(0, 10)) {
    issues.push({
      caminho: 'dCompet',
      code: 'competencia_posterior_emissao',
      mensagem: 'a data de competência não pode ser posterior à data de emissão (E0015)',
    });
  }
  conferirVersao(entrada, versao, issues);
  const serie = texto(entrada.serie, /^(?:\d{1,4}|[0-8]\d{4})$/, 'serie', issues);
  const nDPS = texto(entrada.nDPS, /^[1-9]\d{0,14}$/, 'nDPS', issues);
  conferirDocumento(entrada.prestador as Doc, 'prestador', issues);
  conferirDocumento(entrada.tomador as Doc | undefined, 'tomador', issues);
  conferirDocumento(entrada.intermediario as Doc | undefined, 'intermediario', issues);
  const emitente = inscricaoDoEmitente(entrada, issues);
  let id = '';
  if (emitente !== undefined) {
    try {
      id = idDps({ cLocEmi: entrada.cLocEmi, emitente, serie, nDPS });
    } catch (e) {
      issues.push({ caminho: 'cLocEmi', code: 'campo_invalido', mensagem: (e as Error).message });
    }
  }
  const comum = {
    Id: id,
    tpAmb: tpAmbDoAmbiente(opcoes.ambiente),
    dhEmi,
    verAplic,
    serie,
    nDPS,
    dCompet,
    tpEmit: entrada.tpEmit ?? '1',
    ...(entrada.cMotivoEmisTI === undefined ? {} : { cMotivoEmisTI: entrada.cMotivoEmisTI }),
    ...(entrada.chNFSeRej === undefined ? {} : { chNFSeRej: entrada.chNFSeRej }),
    cLocEmi: entrada.cLocEmi,
    ...(entrada.substituicao === undefined ? {} : { subst: entrada.substituicao }),
    prest: entrada.prestador as Prestador,
    ...(entrada.tomador === undefined ? {} : { toma: entrada.tomador }),
    ...(entrada.intermediario === undefined ? {} : { interm: entrada.intermediario }),
    serv: servico(entrada, issues),
    valores: valores(entrada, issues),
  };
  const g = entrada.ibsCbs;
  const dest = entrada.destinatario ?? g?.destinatario;
  const caminhoDest = entrada.destinatario === undefined ? 'ibsCbs.destinatario' : 'destinatario';
  conferirDocumento(dest as Doc | undefined, caminhoDest, issues);
  const indDest = entrada.indDest ?? g?.indDest ?? (dest === undefined ? '0' : '1');
  if (versao === '1.02' && dest !== undefined && indDest === '0')
    issues.push({
      caminho: caminhoDest,
      code: 'campo_proibido',
      mensagem:
        'indDest 0 diz que o destinatário é o próprio tomador: informe indDest 1 ou tire o destinatário (E0908)',
    });
  // No 1.01, o nome do tomador e do intermediário é obrigatório: quem falta aparece na validação do XSD.
  const inf: TCInfDPS | TCInfDPS102 =
    versao === '1.02'
      ? {
          ...comum,
          finNFSe: g?.finNFSe ?? '0',
          indDest,
          ...(dest === undefined ? {} : { dest }),
          ...(g === undefined ? {} : { IBSCBS: ibsCbsDps102(g, issues) }),
        }
      : ({ ...comum, ...(g === undefined ? {} : { IBSCBS: ibsCbsDps(g, issues) }) } as TCInfDPS);
  conferirTextosDaEntrada(entrada, raiz.tipo as ComplexType, issues, versao === '1.02' ? CAMPOS_102 : CAMPOS);
  // Tudo o que foi conferido até aqui é da entrada (ADR 0011); daqui para baixo, do XML montado.
  if (issues.length > 0)
    return { ok: false, ocorrencias: issues.map((i) => ({ ...i, origem: i.origem ?? 'entrada' })) };
  const fora: Ocorrencia[] = [];
  // Só no 1.02: no 1.01, campo a mais num grupo repassado sempre foi ignorado, e recusar agora pararia quem já emite.
  if (versao === '1.02') camposForaDoLeiaute(raiz.tipo as ComplexType, { versao, infDPS: inf }, 'DPS', versao, fora);
  if (fora.length > 0) return { ok: false, ocorrencias: fora };
  let corpo: string;
  try {
    corpo = serializarRaiz(raiz, { versao, infDPS: inf });
  } catch (e) {
    if (!(e instanceof ErroSerializacao)) throw e;
    return {
      ok: false,
      ocorrencias: [{ caminho: e.caminho, code: 'schema', mensagem: e.message, origem: 'montagem' }],
    };
  }
  const xml = DECLARACAO_XML + corpo;
  const schema = validarNoSchema(raiz, xml);
  if (schema.length > 0) return { ok: false, ocorrencias: schema };
  const avisos = avisosDaDps(entrada, versao, opcoes.ambiente, dCompet);
  return {
    ok: true,
    valor: {
      xml,
      id,
      ambiente: opcoes.ambiente,
      modulo: vigencia.modulo,
      versaoLeiaute: versao,
      dhEmi,
      dCompet,
      ...(avisos.length === 0 ? {} : { avisos }),
    },
  };
}

/**
 * Validação estrita no schema, como ocorrências de `montagem` (ADR 0011). Texto com caractere proibido no XML (`\u0000` e afins) faz o parser
 * recusar o documento inteiro; isso também volta como ocorrência (`caractere_invalido`), nunca como exceção.
 */
export function validarNoSchema(raiz: ElementoRaiz<unknown>, xml: string): Ocorrencia[] {
  try {
    return validarRaiz(raiz, xml).map((i) => ({
      caminho: i.caminho,
      code: 'schema',
      mensagem: `${i.code}: ${i.mensagem}`,
      origem: 'montagem',
    }));
  } catch (e) {
    if (!(e instanceof ErroXml)) throw e;
    return [{ caminho: '/', code: 'caractere_invalido', mensagem: `XML inválido: ${e.message}`, origem: 'montagem' }];
  }
}

/** Assina a DPS (enveloped, `Reference` para o `infDPS`). A string devolvida é a que vai para a Sefin e para o banco. */
export async function assinarDps(dps: DpsMontada, assinador: Assinador): Promise<string> {
  return assinarXml(dps.xml, { id: dps.id }, assinador);
}

/** Relógio de emissão no fuso de Brasília, para quem monta outros documentos (`dhEvento`). */
export function dataHora(relogio: Relogio, offsetMinutes: number = BRASILIA): string {
  return formatarDataHoraComFuso(relogio.agora(), offsetMinutes);
}
