/** CTeStatusServicoV4 (item 4.6, regras M01 a M05) e CTeConsultaV4 (item 4.5, regras L01 a L06) do MOC Visão Geral. */

import { ufPorCUf } from '@sinete/core';
import { serializarRaiz } from '@sinete/schemas';
import { lerChaveAcesso } from '@sinete/validators';
import type { TRetConsSitCTe, TRetConsStatServ } from '../schemas/servicos/4.00.ts';
import {
  consSitCTeElement,
  consStatServCTeElement,
  retConsSitCTeElement,
  retConsStatServCTeElement,
} from '../schemas/servicos/4.00.ts';
import { deslocamentoDaUf, formatarDh } from '../time.ts';
import type { PedidoCteSim, StatusSim } from './contexto.ts';
import { ehSvc, naoAtende, statusSim, texto } from './contexto.ts';
import { preludio } from './preludio.ts';
import { VER_APLIC } from './recepcao.ts';

/** Meses que a consulta alcança (L02). */
const MESES_DA_CONSULTA = 6;

export async function status(p: PedidoCteSim): Promise<string> {
  let cUF = '43';
  const ret = (s: StatusSim): string =>
    serializarRaiz(retConsStatServCTeElement, {
      versao: '4.00',
      tpAmb: p.estado.tpAmb,
      verAplic: VER_APLIC,
      cStat: s.cStat,
      xMotivo: s.xMotivo,
      cUF: cUF as TRetConsStatServ['cUF'],
      dhRecbto: formatarDh(p.agora, deslocamentoDaUf(ufPorCUf(cUF)?.sigla ?? 'RS')),
      tMed: '1',
    });
  const pre = await preludio(p, consStatServCTeElement);
  if (!pre.ok) return ret(pre.status);
  cUF = texto(pre.doc.raiz, 'cUF');
  const recusa = naoAtende(p, cUF);
  if (recusa !== undefined) return ret(recusa);
  if (texto(pre.doc.raiz, 'tpAmb') !== p.estado.tpAmb) return ret(statusSim('252'));
  if (ehSvc(p.autorizador)) {
    const ativa = p.estado.svcAtiva.get(cUF);
    if (ativa === undefined) return ret(statusSim('114', { SVC: p.autorizador }));
    if (ativa.ate !== undefined) return ret(statusSim('113', { fim: ativa.ate }));
  }
  return ret(statusSim('107'));
}

export async function consulta(p: PedidoCteSim): Promise<string> {
  let cUF = '43';
  const ret = (s: StatusSim, documentos = ''): string => {
    const xml = serializarRaiz(retConsSitCTeElement, {
      versao: '4.00',
      tpAmb: p.estado.tpAmb,
      verAplic: VER_APLIC,
      cStat: s.cStat,
      xMotivo: s.xMotivo,
      cUF: cUF as TRetConsSitCTe['cUF'],
    });
    const fim = xml.lastIndexOf('</retConsSitCTe>');
    return `${xml.slice(0, fim)}${documentos}${xml.slice(fim)}`;
  };
  const pre = await preludio(p, consSitCTeElement);
  if (!pre.ok) return ret(pre.status);
  const chCTe = texto(pre.doc.raiz, 'chCTe');
  if (ufPorCUf(chCTe.slice(0, 2)) !== undefined) cUF = chCTe.slice(0, 2);
  if (texto(pre.doc.raiz, 'tpAmb') !== p.estado.tpAmb) return ret(statusSim('252'));
  const c = lerChaveAcesso(chCTe);
  if (!c.ok) return ret(statusSim('236', { Motivo: c.erro.mensagem }));
  if (c.valor.mod !== '57' && c.valor.mod !== '67') {
    return ret(statusSim('236', { Motivo: 'Modelo diferente de 57/67/64' }));
  }
  const recusa = naoAtende(p, chCTe.slice(0, 2));
  if (recusa !== undefined) return ret(recusa);
  const hoje = formatarDh(p.agora, deslocamentoDaUf(c.valor.uf));
  const meses = (ano: string, mes: string): number => Number(ano) * 12 + Number(mes);
  if (meses(hoje.slice(2, 4), hoje.slice(5, 7)) - meses(chCTe.slice(2, 4), chCTe.slice(4, 6)) > MESES_DA_CONSULTA) {
    return ret(statusSim('731'));
  }
  // A SVC só conhece o que passou por ela. A SEFAZ da UF recebe por compartilhamento o que a SVC autorizou e registrou.
  const conhece = (r: { readonly autorizador: string }): boolean =>
    !ehSvc(p.autorizador) || r.autorizador === p.autorizador;
  const doAutorizador = [...p.estado.ctes.values()].filter(conhece);
  const achado = doAutorizador.find((r) => r.chave === chCTe);
  if (achado === undefined) {
    // L05 e L06: a mesma numeração do emitente com outra chave. A numeração vai da UF ao número, sem o ano e o mês.
    const numeracao = (chave: string): string => `${chave.slice(0, 2)}${chave.slice(6, 34)}`;
    const outro = doAutorizador.find((r) => numeracao(r.chave) === numeracao(chCTe));
    if (outro === undefined) return ret(statusSim('217'));
    return ret(statusSim(outro.cCT !== chCTe.slice(35, 43) ? '216' : '600'));
  }
  // O retConsSitCTe envolve o documento num elemento de mesmo nome com `versao` e um `xs:any`.
  const eventos = p.estado.eventos
    .filter((e) => e.chave === chCTe && conhece(e))
    .map((e) => `<procEventoCTe versao="4.00">${e.procEventoCTe}</procEventoCTe>`);
  return ret(
    statusSim(achado.situacao === 'cancelado' ? '101' : '100'),
    `<protCTe versao="4.00">${achado.protCTe}</protCTe>${eventos.join('')}`,
  );
}
