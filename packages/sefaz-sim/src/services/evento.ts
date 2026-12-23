/**
 * NFeRecepcaoEvento4 (MOC 7.0 Visão Geral, itens 5.8 a 5.11): cancelamento (110111), cancelamento por substituição
 * (110112), carta de correção (110110) na UF, e manifestação do destinatário (210200, 210210, 210220, 210240) no
 * Ambiente Nacional, com `cOrgao` 91. Os eventos da reforma (`EVENTOS_RTC`, NT 2026.011) são da SVRS, que aqui
 * é o autorizador da UF. O EPEC (110140, NT 2014.001) também é do Ambiente Nacional e não tem NF-e.
 *
 * O lote é validado pelo schema genérico do envelope; cada evento, pelo schema do seu tipo (regras D04 a D06), todos
 * gerados dos XSD oficiais (o 110112 pelo e110112_v1.00.xsd do Evento_CancSubst_v1.01).
 */

import type { DocumentoXml, ElementoXml } from '@sinete/core/xml';
import { atributoDe, elementosFilhos, textoDe } from '@sinete/core/xml';
import type { ElementoRaiz } from '@sinete/schemas';
import { serializarRaiz, validarRaiz } from '@sinete/schemas';
import * as aceite from '@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d';
import * as canc from '@sinete/schemas/nfe/evento-cancelamento/PL_010d';
import * as cancEvento from '@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d';
import * as cancSubst from '@sinete/schemas/nfe/evento-cancelamento-substituicao/PL_010d';
import * as cce from '@sinete/schemas/nfe/evento-cce/PL_010d';
import * as ciencia from '@sinete/schemas/nfe/evento-ciencia-operacao/PL_010d';
import * as confirmacao from '@sinete/schemas/nfe/evento-confirmacao-operacao/PL_010d';
import * as credAtiv from '@sinete/schemas/nfe/evento-credito-atividade/PL_010d';
import * as credComb from '@sinete/schemas/nfe/evento-credito-combustivel/PL_010d';
import * as credPres from '@sinete/schemas/nfe/evento-credito-presumido/PL_010d';
import * as desconhecimento from '@sinete/schemas/nfe/evento-desconhecimento-operacao/PL_010d';
import type { TRetEnvEvento, TRetEvento } from '@sinete/schemas/nfe/evento-epec/PL_010d';
import * as epec from '@sinete/schemas/nfe/evento-epec/PL_010d';
import * as naoFornecido from '@sinete/schemas/nfe/evento-fornecimento-nao-realizado/PL_010d';
import * as perdaForn from '@sinete/schemas/nfe/evento-perda-transporte-fornecedor/PL_010d';
import * as perdaAdq from '@sinete/schemas/nfe/evento-perda-transporte-adquirente/PL_010d';
import * as sucIbs from '@sinete/schemas/nfe/evento-sucessao-ibs/PL_010d';
import * as sucCbs from '@sinete/schemas/nfe/evento-sucessao-cbs/PL_010d';
import * as imobilizacao from '@sinete/schemas/nfe/evento-imobilizacao/PL_010d';
import * as naoIsenta from '@sinete/schemas/nfe/evento-importacao-nao-isenta/PL_010d';
import * as naoRealizada from '@sinete/schemas/nfe/evento-operacao-nao-realizada/PL_010d';
import * as previsao from '@sinete/schemas/nfe/evento-previsao-entrega/PL_010d';
import { conferirAssinaturaDoDocumento } from '../certs.ts';
import type { ContextoDoPedido, Status } from '../context.ts';
import { dh, prelude, status, tipoAutorizador, verAplic } from '../context.ts';
import { retEventoXml, standalone } from '../docs.ts';
import { motivo } from '../messages.ts';
import type { FatosEvento } from '../rules.ts';
import { pendente, primeiraRejeicao } from '../rules.ts';
import { NFE_NS } from '../services.ts';
import type { RegistroEvento } from '../state.ts';
import { yearOf } from '../time.ts';
import { all, at, documento, hasPrefix, req, text } from '../xmlutil.ts';
import { viewOf } from './autorizacao.ts';
import { distribuirEvento } from './distribuicao.ts';

/** Descrição do resultado (`xEvento`) por tipo, das tabelas de retorno de cada evento no MOC. */
const X_EVENTO: Readonly<Record<string, string>> = {
  '110110': 'Carta de Correção registrada',
  '110111': 'Cancelamento homologado',
  '110112': 'Cancelamento homologado',
  '110140': 'EPEC autorizado',
  '210200': 'Confirmacao de Operacao registrada',
  '210210': 'Ciencia da Operacao registrada',
  '210220': 'Desconhecimento da Operacao registrada',
  '210240': 'Operacao nao Realizada registrada',
  // A NT 2026.011 não dá o texto do retorno: é a descrição do evento, sem acento como as outras.
  '211110': 'Solicitacao de Apropriacao de credito presumido',
  '112150': 'Atualizacao da Data de Previsao de Entrega',
  '211128': 'Aceite de debito na apuracao por emissao de nota de credito',
  '112120': 'Importacao em ALC/ZFM nao convertida em isencao',
  '112140': 'Fornecimento nao realizado com pagamento antecipado',
  '211140': 'Solicitacao de Apropriacao de Credito de Combustivel',
  '211150': 'Solicitacao de Apropriacao de Credito para bens e servicos que dependem de atividade do adquirente',
  '112130': 'Perecimento, perda, roubo ou furto durante o transporte contratado pelo fornecedor',
  '211124': 'Perecimento, perda, roubo ou furto durante o transporte contratado pelo adquirente',
  '212110': 'Manifestacao sobre Pedido de Transferencia de Credito de IBS em Operacoes de Sucessao',
  '212120': 'Manifestacao sobre Pedido de Transferencia de Credito de CBS em Operacoes de Sucessao',
  '211130': 'Imobilizacao de Item',
  '110001': 'Cancelamento de Evento',
};

const SCHEMAS: Readonly<Record<string, ElementoRaiz<unknown>>> = {
  '110110': cce.envEventoElement,
  '110111': canc.envEventoElement,
  '110112': cancSubst.envEventoElement,
  '110140': epec.envEventoElement,
  '210200': confirmacao.envEventoElement,
  '210210': ciencia.envEventoElement,
  '210220': desconhecimento.envEventoElement,
  '210240': naoRealizada.envEventoElement,
  '211110': credPres.envEventoElement,
  '112150': previsao.envEventoElement,
  '211128': aceite.envEventoElement,
  '112120': naoIsenta.envEventoElement,
  '112140': naoFornecido.envEventoElement,
  '211140': credComb.envEventoElement,
  '211150': credAtiv.envEventoElement,
  '112130': perdaForn.envEventoElement,
  '211124': perdaAdq.envEventoElement,
  '212110': sucIbs.envEventoElement,
  '212120': sucCbs.envEventoElement,
  '211130': imobilizacao.envEventoElement,
  '110001': cancEvento.envEventoElement,
};

/**
 * Envelope genérico: qualquer schema de evento serve para o lote se as ocorrências ficarem restritas ao `detEvento`
 * (que é `xs:any` no leiaute genérico `envEvento_v1.00.xsd`).
 */
function envelopeOk(doc: DocumentoXml): boolean {
  return validarRaiz(canc.envEventoElement, doc).every((i) => /\/detEvento(?:\/|\[|$)/.test(i.caminho));
}

function factsOf(evento: ElementoXml): FatosEvento {
  const inf = at(evento, 'infEvento') as ElementoXml;
  const det: Record<string, string> = {};
  for (const c of elementosFilhos(at(inf, 'detEvento') as ElementoXml)) {
    det[c.local] = textoDe(c);
    if (c.local === 'dest') for (const d of elementosFilhos(c)) det[`dest/${d.local}`] = textoDe(d);
  }
  const creditos = all(at(inf, 'detEvento') as ElementoXml, 'gCredPresOper').map((g) => {
    const tributo = (nome: string): { pCredPres: string; vCredPres: string } | undefined => {
      const t = at(g, nome);
      return t === undefined ? undefined : { pCredPres: req(t, 'pCredPres'), vCredPres: req(t, 'vCredPres') };
    };
    const [ibs, cbs] = [tributo('gIBSCredPres'), tributo('gCBSCredPres')];
    return {
      nItem: atributoDe(g, 'nItem') ?? '',
      vBCCredPres: req(g, 'vBCCredPres'),
      ...(ibs === undefined ? {} : { ibs }),
      ...(cbs === undefined ? {} : { cbs }),
    };
  });
  const consumo = all(at(inf, 'detEvento') as ElementoXml, 'gConsumoComb').map((g) => ({
    nItem: atributoDe(g, 'nItem') ?? '',
    vIBS: req(g, 'vIBS'),
  }));
  return {
    ...(creditos.length === 0 ? {} : { creditos }),
    ...(consumo.length === 0 ? {} : { consumo }),
    id: atributoDe(inf, 'Id') ?? '',
    cOrgao: req(inf, 'cOrgao'),
    tpAmb: req(inf, 'tpAmb'),
    autor: documento(inf),
    chNFe: req(inf, 'chNFe'),
    dhEvento: req(inf, 'dhEvento'),
    tpEvento: req(inf, 'tpEvento'),
    nSeqEvento: req(inf, 'nSeqEvento'),
    verEvento: req(inf, 'verEvento'),
    det,
  };
}

/** NFeRecepcaoEvento4 (nfeRecepcaoEvento). */
export async function recepcaoEvento(ctx: ContextoDoPedido): Promise<string> {
  const cOrgao = ctx.autorizador === 'an' ? '91' : ctx.rt.configuracao.cUF;
  // D01 do lote: o envelope genérico, com o detEvento livre; cada evento é conferido depois pelo schema do tipo.
  const pre = prelude(ctx, { roots: [canc.envEventoElement], lote: false });
  const idLido = pre.doc === undefined ? undefined : text(pre.doc.raiz, 'idLote');
  const idLote = idLido !== undefined && /^[0-9]{1,15}$/.test(idLido) ? idLido : '0';
  const ret = (s: Status, retEvento?: TRetEvento[]): string => {
    const value: TRetEnvEvento = {
      versao: '1.00',
      idLote,
      tpAmb: ctx.rt.configuracao.tpAmb,
      verAplic: verAplic(ctx),
      cOrgao: cOrgao as TRetEnvEvento['cOrgao'],
      cStat: s.cStat,
      xMotivo: s.xMotivo,
      ...(retEvento === undefined ? {} : { retEvento }),
    };
    // O retorno do EPEC é o genérico mais o chNFePend, então serve para todos os tipos.
    return serializarRaiz(epec.retEnvEventoElement, value);
  };
  if (pre.ok) return ret(status('128'), await processarLote(ctx, pre.doc, cOrgao));
  // Falha só no detEvento: o lote passa e cada evento responde pelo próprio schema (D06).
  if (pre.status.cStat === '215' && pre.doc !== undefined && envelopeOk(pre.doc)) {
    // O resto do prelúdio depois do schema (D02) vale também para o lote aceito pelo envelope genérico.
    if (hasPrefix(pre.doc.raiz)) return ret(status('404'));
    return ret(status('128'), await processarLote(ctx, pre.doc, cOrgao));
  }
  return ret(pre.status);
}

async function processarLote(ctx: ContextoDoPedido, doc: DocumentoXml, cOrgao: string): Promise<TRetEvento[]> {
  const out: TRetEvento[] = [];
  for (const el of all(doc.raiz, 'evento')) out.push(await processarEvento(ctx, doc, el, cOrgao));
  return out;
}

async function processarEvento(
  ctx: ContextoDoPedido,
  doc: DocumentoXml,
  el: ElementoXml,
  cOrgao: string,
): Promise<TRetEvento> {
  const e = factsOf(el);
  const base = {
    tpAmb: ctx.rt.configuracao.tpAmb,
    verAplic: verAplic(ctx),
    cOrgao: cOrgao as TRetEvento['infEvento']['cOrgao'],
  };
  const fields = {
    chNFe: e.chNFe,
    tpEvento: e.tpEvento,
    nSeqEvento: e.nSeqEvento,
    dhRegEvento: dh(ctx, ctx.agora),
  };
  const rejeitado = (cStat: string, params?: Readonly<Record<string, string>>): TRetEvento => ({
    versao: '1.00',
    infEvento: { ...base, cStat, xMotivo: motivo(cStat, params), ...fields },
  });
  // D04, D05 e D06: tipo de evento, versão e schema específico (o evento isolado num lote de um evento só).
  const schema = SCHEMAS[e.tpEvento];
  if (schema === undefined) return rejeitado('491');
  if (e.verEvento !== '1.00') return rejeitado('492');
  const eventoXml = standalone(doc.texto, el);
  const single = `<envEvento versao="1.00" xmlns="${NFE_NS}"><idLote>0</idLote>${eventoXml}</envEvento>`;
  if (validarRaiz(schema, single).length > 0) return rejeitado('493');
  // Grupos E e F no lote como recebido (o C14N depende dos namespaces em escopo); o titular é o autor do evento.
  const sig = await conferirAssinaturaDoDocumento({
    documento: doc,
    id: e.id,
    elemento: 'infEvento',
    agora: ctx.agora,
    titular: e.autor,
  });
  if (!sig.ok) return rejeitado(sig.cStat);
  const view = viewOf(ctx.rt);
  const r = primeiraRejeicao(ctx.rt.configuracao.regras.evento, {
    evento: e,
    autorizador: ctx.autorizador,
    visao: view,
    agora: ctx.agora,
  });
  if (r?.cStat === '142') {
    // Nota *4 do item 3.9 da NT 2014.001: a recusa lista até 50 EPEC sem a NF-e.
    const chNFePend = view
      .epecs(e.chNFe.slice(6, 20))
      .filter((x) => pendente(x, view))
      .map((x) => x.chave)
      .slice(0, 50);
    const ret = rejeitado(r.cStat);
    return { ...ret, infEvento: { ...ret.infEvento, chNFePend } };
  }
  if (r !== undefined) return rejeitado(r.cStat, r.parametros);
  const nfe = view.nfe(e.chNFe);
  const ehEpec = e.tpEvento === '110140';
  if (nfe === undefined && !ehEpec) return rejeitado('494', { chNFe: e.chNFe });
  const nProt = ctx.rt.estado.nextProtocolo(
    tipoAutorizador(ctx),
    cOrgao,
    yearOf(ctx.agora, ctx.rt.configuracao.deslocamentoMin),
  );
  const xEvento = X_EVENTO[e.tpEvento] as string;
  const destino = e.tpEvento === '110111' ? nfe?.destinatario : undefined;
  const destFields =
    destino?.CNPJ !== undefined
      ? { CNPJDest: destino.CNPJ }
      : destino?.CPF !== undefined
        ? { CPFDest: destino.CPF }
        : {};
  const retEvento: TRetEvento = {
    versao: '1.00',
    infEvento: {
      Id: `ID${nProt}`,
      ...base,
      cStat: ehEpec ? '136' : '135',
      xMotivo: motivo(ehEpec ? '136' : '135'),
      chNFe: e.chNFe,
      tpEvento: e.tpEvento,
      xEvento,
      nSeqEvento: e.nSeqEvento,
      ...(e.tpEvento === '110112' || ehEpec
        ? { cOrgaoAutor: e.det.cOrgaoAutor as TRetEvento['infEvento']['cOrgao'] }
        : {}),
      ...destFields,
      dhRegEvento: fields.dhRegEvento,
      nProt,
    } as TRetEvento['infEvento'],
  };
  const record: RegistroEvento = {
    chave: e.chNFe,
    tpEvento: e.tpEvento,
    nSeqEvento: Number(e.nSeqEvento),
    cOrgao,
    autor: e.autor,
    dhEvento: e.dhEvento,
    dhRegEvento: fields.dhRegEvento,
    nProt,
    xEvento,
    det: e.det,
    xml: eventoXml,
    retEvento: retEventoXml(retEvento, NFE_NS),
  };
  ctx.rt.estado.eventos.push(record);
  // O EPEC não tem NF-e: o Ambiente Nacional o compartilha com as UFs, e a fila do destinatário não muda.
  if (nfe === undefined) return retEvento;
  if (e.tpEvento === '110111' || e.tpEvento === '110112') nfe.situacao = 'cancelada';
  distribuirEvento(ctx.rt.estado, record, nfe);
  return retEvento;
}
