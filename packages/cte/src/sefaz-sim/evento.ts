/**
 * CTeRecepcaoEventoV4: um evento por chamada, sem compactação. Regras gerais N01 a N25 (MOC CT-e 4.00 Visão Geral, item
 * 5.1.5) e as do cancelamento (6.2.1) e da carta de correção (6.4.1). Fora do simulador: cadastro do emitente,
 * circulação, MDF-e e CT-e complementar ou de substituição associados.
 */

import { relogioFixo, ufPorCUf } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { atributoDe, elementosFilhos, lerXml } from '@sinete/core/xml';
import { serializarRaiz } from '@sinete/schemas';
import type { Documento } from '@sinete/sefaz-sim';
import { conferirAssinaturaDoDocumento } from '@sinete/sefaz-sim';
import { cnpjValido, lerChaveAcesso } from '@sinete/validators';
import endpoints from '../data/endpoints.json' with { type: 'json' };
import tabela from '../data/eventos.json' with { type: 'json' };
import type { TRetEvento } from '../schemas/eventos/4.00.ts';
import { eventoCTeElement, retEventoCTeElement } from '../schemas/eventos/4.00.ts';
import { campoVedadoNaCartaCorrecao } from '../services/eventos.ts';
import { embutido, envelope } from '../services/proc.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import type { PedidoCteSim, RegistroCte, StatusSim } from './contexto.ts';
import { ehSvc, em, naoAtende, novoProtocolo, statusSim, texto } from './contexto.ts';
import { preludio } from './preludio.ts';
import { VER_APLIC } from './recepcao.ts';

const CINCO_MINUTOS = 5 * 60_000;
const PRAZO_DE_CANCELAMENTO = 168 * 3_600_000;

type Tipo = (typeof tabela.eventos)[keyof typeof tabela.eventos];
const TIPOS: Readonly<Record<string, Tipo>> = tabela.eventos;

/** Regras do item 6 para cada tipo. */
function regrasDoTipo(p: PedidoCteSim, tpEvento: string, det: ElementoXml, cte: RegistroCte): StatusSim | undefined {
  const registrados = p.estado.eventos.filter((e) => e.chave === cte.chave);
  const cancelamento = registrados.find((e) => e.tpEvento === '110111');
  if (tpEvento === '110110') {
    const vedada = elementosFilhos(det)
      .filter((e) => e.local === 'infCorrecao')
      .some((c) => campoVedadoNaCartaCorrecao(texto(c, 'grupoAlterado'), texto(c, 'campoAlterado')));
    if (vedada) return statusSim('681');
  }
  if (cancelamento !== undefined) {
    return statusSim('218', { nProt: cancelamento.nProt, dhCanc: cancelamento.dhRegEvento });
  }
  if (tpEvento !== '110111') return undefined;
  if (p.agora.getTime() - cte.dhRecbtoMs > PRAZO_DE_CANCELAMENTO) return statusSim('220');
  if (texto(det, 'nProt') !== cte.nProt) return statusSim('222');
  return registrados.some((e) => e.tpEvento === '110110') ? statusSim('523') : undefined;
}

export async function evento(p: PedidoCteSim): Promise<string> {
  const { estado } = p;
  const pre = await preludio(p, eventoCTeElement);
  const inf = pre.doc && em(pre.doc.raiz, 'infEvento');
  const [chCTe, tpEvento, nSeq] = [texto(inf, 'chCTe'), texto(inf, 'tpEvento'), texto(inf, 'nSeqEvento')];
  const cUF = ufPorCUf(chCTe.slice(0, 2)) === undefined ? '43' : chCTe.slice(0, 2);
  const ret = (s: StatusSim, registro: Partial<TRetEvento['infEvento']> = {}): string =>
    serializarRaiz(retEventoCTeElement, {
      versao: '4.00',
      infEvento: {
        tpAmb: estado.tpAmb,
        verAplic: VER_APLIC,
        cOrgao: cUF as TRetEvento['infEvento']['cOrgao'],
        cStat: s.cStat,
        xMotivo: s.xMotivo,
        ...(/^[0-9]{6}[A-Z0-9]{12}[0-9]{26}$/.test(chCTe) ? { chCTe } : {}),
        ...(/^[0-9]{6}$/.test(tpEvento) ? { tpEvento } : {}),
        ...(/^[0-9]{1,3}$/.test(nSeq) ? { nSeqEvento: nSeq } : {}),
        ...registro,
      },
    });
  if (!pre.ok) return ret(pre.status);
  const rej = (cStat: string, valores?: Readonly<Record<string, string>>): string => ret(statusSim(cStat, valores));
  const infEl = inf as ElementoXml;
  const recusa = naoAtende(p, chCTe.slice(0, 2));
  if (recusa !== undefined) return ret(recusa);
  const cnpj = texto(infEl, 'CNPJ');
  const autor: Documento = cnpj === '' ? { CPF: texto(infEl, 'CPF') } : { CNPJ: cnpj };
  const id = atributoDe(infEl, 'Id') ?? '';
  const assinatura = await conferirAssinaturaDoDocumento({
    documento: pre.doc,
    id,
    elemento: 'infEvento',
    agora: p.agora.getTime(),
    titular: autor,
  });
  if (!assinatura.ok) return rej(assinatura.cStat === '227' ? '213' : assinatura.cStat);

  // N01 a N12.
  if (texto(infEl, 'tpAmb') !== estado.tpAmb) return rej('252');
  if (texto(infEl, 'cOrgao') !== chCTe.slice(0, 2)) return rej('677');
  if (autor.CNPJ !== undefined && !cnpjValido(autor.CNPJ)) return rej('627');
  if (id !== `ID${tpEvento}${chCTe}${nSeq.padStart(3, '0')}`) return rej('628');
  const tipo = Object.hasOwn(TIPOS, tpEvento) ? TIPOS[tpEvento] : undefined;
  if (tipo === undefined) return rej('629');
  if (ehSvc(p.autorizador)) {
    if (chCTe[34] !== endpoints.contingencia[p.autorizador].tpEmis) return rej('516', { SVC: p.autorizador });
    if (!tipo.svc) return rej('530');
  }
  const [det] = elementosFilhos(em(infEl, 'detEvento') as ElementoXml);
  if (det?.local !== tipo.elemento) return rej('630');
  const c = lerChaveAcesso(chCTe);
  if (!c.ok) return rej('236', { Motivo: c.erro.mensagem });
  if (c.valor.mod !== '57') return rej('732');

  // N16 a N22.
  const nSeqEvento = Number(nSeq);
  const igual = estado.eventos.find((e) => e.chave === chCTe && e.tpEvento === tpEvento && e.nSeqEvento === nSeqEvento);
  if (igual !== undefined) return rej('631', { nProt: igual.nProt, dhRegEvento: igual.dhRegEvento });
  if ((autor.CNPJ ?? `000${autor.CPF}`) !== chCTe.slice(6, 20)) return rej('632');
  // O CT-e autorizado na SVC é compartilhado com a SEFAZ da UF, que recebe os outros eventos dele.
  const cte = estado.ctes.get(chCTe);
  if (cte === undefined || (ehSvc(p.autorizador) && cte.autorizador !== p.autorizador)) return rej('217');

  // N23 a N25, com 5 minutos de tolerância.
  const dhEvento = relogioFixo(texto(infEl, 'dhEvento')).agora().getTime();
  if (dhEvento < cte.dhEmiMs - CINCO_MINUTOS) return rej('634');
  if (dhEvento < cte.dhRecbtoMs - CINCO_MINUTOS) return rej('637');
  if (dhEvento > p.agora.getTime() + CINCO_MINUTOS) return rej('635');
  if (nSeqEvento < 1 || nSeqEvento > tipo.maxSeq) return rej('636');
  const regra = regrasDoTipo(p, tpEvento, det, cte);
  if (regra !== undefined) return ret(regra);

  const dhRegEvento = formatarDh(p.agora, deslocamentoDaUf(c.valor.uf));
  const nProt = novoProtocolo(p, cUF, dhRegEvento);
  const xml = ret(statusSim('135'), { xEvento: tipo.descEvento, dhRegEvento, nProt });
  const resposta = lerXml(xml);
  estado.eventos.push({
    chave: chCTe,
    tpEvento,
    nSeqEvento,
    nProt,
    dhRegEvento,
    autorizador: p.autorizador,
    procEventoCTe: envelope('procEventoCTe', [embutido(pre.doc, pre.doc.raiz), embutido(resposta, resposta.raiz)]),
  });
  if (tpEvento === '110111') cte.situacao = 'cancelado';
  return xml;
}
