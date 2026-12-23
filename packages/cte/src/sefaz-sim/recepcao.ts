/**
 * CTeRecepcaoSincV4, CTeRecepcaoSimpV4 e CTeRecepcaoOSV4: recepção síncrona de um CT-e normal, Simplificado ou OS. Regras do MOC CT-e 4.00 Anexo I, na ordem dele: ambiente e
 * literal de homologação (G001 a G007), SVC (C09, G011, G012), chave (G014, G015), datas (G102, G103), emitente (G104),
 * contingência (G008, G009), QR Code (G212 a G217), substituição, duplicidade
 * (G157 a G159) e complementar (`finalidade.ts`). As regras de preenchimento do `montarCte` não se repetem aqui, e o
 * cadastro e as bases da SEFAZ ficam fora. No Simplificado, a rejeição é a da NT 2024.002, grupo G, e no OS,
 * a do grupo H, com as regras na ordem do G. A GTV-e e o BP-e que o CT-e OS relaciona não existem aqui (H030 a H034 e H047 a
 * H049).
 */

import { relogioFixo, ufPorCUf } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { atributoDe, decodificarBase64, lerXml } from '@sinete/core/xml';
import { serializarRaiz } from '@sinete/schemas';
import type { Documento } from '@sinete/sefaz-sim';
import { conferirAssinaturaDoDocumento } from '@sinete/sefaz-sim';
import { calcularDvChaveAcesso, cnpjValido } from '@sinete/validators';
import { XNOME_HOMOLOGACAO } from '../build/participantes.ts';
import dados from '../data/endpoints.json' with { type: 'json' };
import { cteUrlQrCode } from '../endpoints.ts';
import type { TProtCTe, TRetCTe } from '../schemas/4.00.ts';
import { CTeElement, retCTeElement } from '../schemas/4.00.ts';
import { CTeOSElement, retCTeOSElement } from '../schemas/os/4.00.ts';
import { CTeSimpElement, retCTeSimpElement } from '../schemas/simplificado/4.00.ts';
import { avulso } from '../services/proc.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import type { PedidoCteSim, StatusSim } from './contexto.ts';
import { documento, ehSvc, em, naoAtende, novoProtocolo, statusSim, texto } from './contexto.ts';
import {
  chavesRelacionadas,
  conferirCanceladoDoOs,
  conferirComplementar,
  conferirMultaJuros,
  conferirPagamentoAntecipado,
  conferirSubstituicao,
  conferirSubstituicaoDoOs,
  conferirSubstituicaoDoSimplificado,
} from './finalidade.ts';
import { preludio } from './preludio.ts';

const CINCO_MINUTOS = 5 * 60_000;
const PRAZO_DE_EMISSAO = 168 * 3_600_000;
const TP_EMIS_OFFLINE = '2';
export const VER_APLIC = 'SINETE_SIM_CTE';

/** O que muda entre o CT-e normal, o Simplificado e o OS. */
const NORMAL = {
  mod: '57',
  raiz: CTeElement,
  retorno: retCTeElement,
  /** Participantes com o nome literal em homologação. */
  participantes: [
    ['rem', '646'],
    ['exped', '647'],
    ['receb', '648'],
    ['dest', '649'],
  ],
  svc: { tpCTe: '0', recusa: '517' },
  motivoNaNormal: '586',
  substituicao: { tpCTe: '3', conferir: conferirSubstituicao },
} as const;
const SIMPLIFICADO = {
  mod: '57',
  raiz: CTeSimpElement,
  retorno: retCTeSimpElement,
  participantes: [['toma', '938']],
  svc: { tpCTe: '5', recusa: '940' },
  motivoNaNormal: '939',
  substituicao: { tpCTe: '6', conferir: conferirSubstituicaoDoSimplificado },
} as const;

const OS = {
  mod: '67',
  raiz: CTeOSElement,
  retorno: retCTeOSElement,
  participantes: [],
  svc: { tpCTe: '0', recusa: '517' },
  motivoNaNormal: '586',
  substituicao: { tpCTe: '3', conferir: conferirSubstituicaoDoOs },
} as const;
const LEIAUTES = { CTeRecepcaoSincV4: NORMAL, CTeRecepcaoSimpV4: SIMPLIFICADO, CTeRecepcaoOSV4: OS } as const;

/** RSA-SHA1 da chave com o certificado que assinou o CT-e. */
async function signConfere(sign: string, chave: string, spki: Uint8Array): Promise<boolean> {
  const { subtle } = globalThis.crypto;
  const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1' };
  try {
    const publica = await subtle.importKey('spki', new Uint8Array(spki), rsa, false, ['verify']);
    return await subtle.verify(rsa.name, publica, decodificarBase64(sign), new TextEncoder().encode(chave));
  } catch {
    return false;
  }
}

async function conferirQrCode(
  p: PedidoCteSim,
  raiz: ElementoXml,
  chave: string,
  cUF: string,
  spki: Uint8Array,
): Promise<StatusSim | undefined> {
  const qr = texto(raiz, 'infCTeSupl/qrCodCTe');
  if (qr === '') return statusSim('850');
  const [url = '', query = ''] = qr.split('?', 2);
  const parametros = new Map(query.split('&').map((q) => [q.split('=', 1)[0], q.slice(q.indexOf('=') + 1)]));
  const uf = ufPorCUf(cUF)?.sigla;
  const prevista = uf && cteUrlQrCode(uf, p.estado.tpAmb === '1' ? 'producao' : 'homologacao');
  if (url.toLowerCase() !== prevista?.toLowerCase()) return statusSim('851');
  if (parametros.get('chCTe') !== chave) return statusSim('852');
  const sign = parametros.get('sign');
  if (texto(raiz, 'infCte/ide/tpEmis') !== TP_EMIS_OFFLINE) return sign === undefined ? undefined : statusSim('854');
  if (sign === undefined) return statusSim('853');
  return (await signConfere(sign, chave, spki)) ? undefined : statusSim('855');
}

/** O tomador: um dos participantes (`toma3`), outro (`toma4`) ou, no Simplificado e no OS, o `toma`. */
function tomador(inf: ElementoXml): Documento {
  const proprio = em(inf, 'toma');
  if (proprio !== undefined) return documento(proprio);
  const papel = ['rem', 'exped', 'receb', 'dest'][Number(texto(inf, 'ide/toma3/toma') || '4')];
  return documento(em(inf, papel ?? 'ide/toma4'));
}

export async function recepcao(p: PedidoCteSim): Promise<string> {
  const { estado } = p;
  const leiaute = LEIAUTES[p.servico as keyof typeof LEIAUTES];
  let cUF = '';
  const ret = (s: StatusSim, protCTe?: TProtCTe): string =>
    serializarRaiz(leiaute.retorno, {
      versao: '4.00',
      tpAmb: estado.tpAmb,
      cUF: (cUF === '' ? '43' : cUF) as TRetCTe['cUF'],
      verAplic: VER_APLIC,
      cStat: s.cStat,
      xMotivo: s.xMotivo,
      ...(protCTe === undefined ? {} : { protCTe }),
    });
  const pre = await preludio(p, leiaute.raiz);
  if (!pre.ok) return ret(pre.status);
  const { raiz } = pre.doc;
  const inf = em(raiz, 'infCte') as ElementoXml;
  const ide = em(inf, 'ide') as ElementoXml;
  const emit = em(inf, 'emit') as ElementoXml;
  const id = atributoDe(inf, 'Id') ?? '';
  const chave = id.slice(3);
  cUF = texto(ide, 'cUF');
  const emitente = documento(emit);

  const recusa =
    naoAtende(p, cUF) ??
    (ehSvc(p.autorizador) && !estado.svcAtiva.has(cUF) ? statusSim('114', { SVC: p.autorizador }) : undefined);
  if (recusa !== undefined) return ret(recusa);
  const assinatura = await conferirAssinaturaDoDocumento({
    documento: pre.doc,
    id,
    elemento: 'infCte',
    agora: p.agora.getTime(),
    titular: emitente,
  });
  // Titular que não é o emitente: o CT-e usa 213 (E03); 227 e 202 são do emitente pessoa física nos outros documentos.
  if (!assinatura.ok) return ret(statusSim(assinatura.cStat === '227' ? '213' : assinatura.cStat));

  const rej = (cStat: string, valores?: Readonly<Record<string, string>>): string => ret(statusSim(cStat, valores));
  if (texto(ide, 'tpAmb') !== estado.tpAmb) return rej('252');
  if (estado.tpAmb === '2') {
    for (const [papel, cStat] of leiaute.participantes) {
      const el = em(inf, papel);
      if (el !== undefined && texto(el, 'xNome') !== XNOME_HOMOLOGACAO) return rej(cStat);
    }
  }
  if (texto(emit, 'enderEmit/UF') !== ufPorCUf(cUF)?.sigla) return rej('247');
  const tpEmis = texto(ide, 'tpEmis');
  if (ehSvc(p.autorizador)) {
    if (tpEmis !== dados.contingencia[p.autorizador].tpEmis) return rej('516', { SVC: p.autorizador });
    if (texto(ide, 'tpCTe') !== leiaute.svc.tpCTe) return rej(leiaute.svc.recusa);
  }
  const offline = tpEmis === TP_EMIS_OFFLINE;
  const [dhCont, xJust] = [texto(ide, 'dhCont'), texto(ide, 'xJust')];
  if (!offline && (dhCont !== '' || xJust !== '')) return rej(leiaute.motivoNaNormal);
  if (offline && (dhCont === '' || xJust === '')) return rej('587');
  const serie = texto(ide, 'serie');
  const nCT = texto(ide, 'nCT');
  const dhEmi = texto(ide, 'dhEmi');
  const doc14 = emitente.CNPJ ?? `000${emitente.CPF}`;
  const base = `${cUF}${dhEmi.slice(2, 4)}${dhEmi.slice(5, 7)}${doc14}${leiaute.mod}${serie.padStart(3, '0')}${nCT.padStart(9, '0')}${tpEmis}${texto(ide, 'cCT')}`;
  if (`CTe${base}${texto(ide, 'cDV')}` !== id) return rej('227');
  if (calcularDvChaveAcesso(base) !== texto(ide, 'cDV')) return rej('253');
  const dhEmiMs = relogioFixo(dhEmi).agora().getTime();
  const atraso = p.agora.getTime() - dhEmiMs;
  if (atraso < -CINCO_MINUTOS) return rej('212');
  const foraDoPrazo = atraso > PRAZO_DE_EMISSAO;
  // G103, exceção 2 (NT 2026.004): o prazo não vale para a multa e juros nem para a prestação já paga.
  const semPrazo = em(ide, 'gMultaJuros') !== undefined || em(ide, 'gPagAntecipado') !== undefined;
  if (foraDoPrazo && !offline && !semPrazo) return rej('228');
  if (emitente.CNPJ !== undefined && !cnpjValido(emitente.CNPJ)) return rej('207');
  const qr = await conferirQrCode(p, raiz, chave, cUF, assinatura.identidade.certificado.spki);
  if (qr !== undefined) return ret(qr);

  // A substituição (G076 a G101) vem antes da duplicidade, e o complementar (G160 a G177), depois.
  const tpCTe = texto(ide, 'tpCTe');
  const semCancelado = conferirCanceladoDoOs(p, inf);
  if (semCancelado !== undefined) return ret(semCancelado);
  const naoSubstitui = tpCTe === leiaute.substituicao.tpCTe ? leiaute.substituicao.conferir(p, inf) : undefined;
  if (naoSubstitui !== undefined) return ret(naoSubstitui);

  const existente = [...estado.ctes.values()].find(
    (c) =>
      c.autorizador === p.autorizador &&
      c.chave.slice(0, 2) === cUF &&
      c.chave.slice(6, 22) === `${doc14}${leiaute.mod}` &&
      c.serie === serie &&
      c.nCT === nCT,
  );
  if (existente !== undefined) {
    const valores = { chCTe: existente.chave, nProt: existente.nProt, dhAut: existente.dhRecbto };
    return rej(existente.chave === chave ? '204' : '539', valores);
  }
  const naoComplementa = tpCTe === '1' ? conferirComplementar(p, inf) : undefined;
  if (naoComplementa !== undefined) return ret(naoComplementa);
  const semReferencia = conferirPagamentoAntecipado(p, inf) ?? conferirMultaJuros(p, inf);
  if (semReferencia !== undefined) return ret(semReferencia);

  const uf = ufPorCUf(cUF)?.sigla ?? 'RS';
  const dhRecbto = formatarDh(p.agora, deslocamentoDaUf(uf));
  const nProt = novoProtocolo(p, cUF, dhRecbto);
  const autorizado = statusSim(foraDoPrazo && offline ? '150' : '100');
  const xml = ret(autorizado, {
    versao: '4.00',
    infProt: {
      tpAmb: estado.tpAmb,
      verAplic: VER_APLIC,
      chCTe: chave,
      dhRecbto,
      nProt,
      digVal: assinatura.digestValue,
      cStat: autorizado.cStat,
      xMotivo: autorizado.xMotivo,
    },
  });
  const resposta = lerXml(xml);
  estado.ctes.set(chave, {
    chave,
    autorizador: p.autorizador,
    emitente,
    tomador: tomador(inf),
    tpCTe,
    relacionados: chavesRelacionadas(inf),
    tpServ: texto(ide, 'tpServ'),
    modal: texto(ide, 'modal'),
    deAutonomoOuMei: tpEmis === '3' || texto(ide, 'procEmi') === '4' || texto(inf, 'emit/CRT') === '4',
    relacionaNfe: ['infCTeNorm/infDoc/infNFe', 'det/infNFe'].some((c) => em(inf, c) !== undefined),
    serie,
    nCT,
    cCT: texto(ide, 'cCT'),
    xml: avulso(pre.doc, raiz),
    digVal: assinatura.digestValue,
    nProt,
    dhEmiMs,
    dhRecbto,
    dhRecbtoMs: p.agora.getTime(),
    protCTe: avulso(resposta, em(resposta.raiz, 'protCTe') as ElementoXml),
    situacao: 'autorizado',
  });
  return xml;
}
