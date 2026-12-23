import { beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeConfiguracao, ErroDeTempoEsgotado, ErroRespostaInvalida } from '@sinete/core';
import { conferirAssinatura } from '@sinete/core/xml';
import { comprimirGzipBase64, descomprimirGzipBase64 } from '@sinete/mdfe';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { ErroPolitica } from '@sinete/transport';
import eventosDoCte from '../src/data/eventos.json' with { type: 'json' };
import servicosDoCte from '../src/data/servicos.json' with { type: 'json' };
import type { CteServicoCliente, CteTipoDeEvento } from '../src/index.ts';
import {
  chaveDaDuplicidade,
  cteEndpoint,
  documentoAssinadoCte,
  qrCodeCte,
  resolverEnvioSemResposta,
} from '../src/index.ts';
import { CTeElement, cteProcElement } from '../src/schemas/4.00.ts';
import { CNPJ_TERCEIRO, chaveDoc } from './helpers/cte.ts';
import { assinar, cenario, certificado, codigo, comIde, montado } from './helpers/sim.ts';

let c: CertificadoSintetico;
beforeAll(async () => {
  c = await certificado();
}, 60_000);

test('os serviços e os eventos dos tipos públicos são os dos arquivos de dados', () => {
  // O tsc acusa o que falta e o que sobra em cada união.
  const servicos: Record<CteServicoCliente, true> & Record<keyof typeof servicosDoCte.servicos, true> = {
    CTeRecepcaoSincV4: true,
    CTeRecepcaoSimpV4: true,
    CTeRecepcaoOSV4: true,
    CTeConsultaV4: true,
    CTeStatusServicoV4: true,
    CTeRecepcaoEventoV4: true,
  };
  expect(Object.keys(servicos).toSorted()).toEqual(Object.keys(servicosDoCte.servicos).toSorted());
  const eventos: Record<CteTipoDeEvento, true> & Record<keyof typeof eventosDoCte.eventos, true> = {
    '110111': true,
    '110110': true,
    '110160': true,
    '110180': true,
    '110181': true,
    '110190': true,
    '110191': true,
    '610110': true,
    '610111': true,
    '211110': true,
    '211111': true,
  };
  expect(Object.keys(eventos).toSorted()).toEqual(Object.keys(eventosDoCte.eventos).toSorted());
});

describe('assinatura e QR Code', () => {
  test('o CT-e assinado confere, passa no schema e leva o QR Code da UF', async () => {
    const m = await montado();
    const xml = await assinar(m, c);
    expect(validarRaiz(CTeElement, xml)).toEqual([]);
    expect((await conferirAssinatura(xml, { id: m.id, elemento: 'infCte' })).ok).toBe(true);
    expect(xml).toContain(
      `<infCTeSupl><qrCodCTe>https://homologacao.sefaz.mt.gov.br/cte/qrcode?chCTe=${m.chave}&amp;tpAmb=2</qrCodCTe></infCTeSupl><Signature`,
    );
    expect(qrCodeCte(m.chave, '1')).toStartWith('https://www.sefaz.mt.gov.br/cte/qrcode?');
    expect(() => qrCodeCte('123', '1')).toThrow(ErroDeConfiguracao);
  });
});

describe('autorizar', () => {
  test('autoriza, monta o cteProc byte a byte e consulta', async () => {
    const { sim, cliente, pedidos } = cenario(c);
    const m = await montado();
    const xml = await assinar(m, c);
    const r = await cliente.autorizar(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor).toMatchObject({ cStat: '100', chCTe: m.chave, nProt: '151260000000001' });
    const proc = r.valor.cteProc ?? '';
    expect(proc).toContain(xml);
    expect(validarRaiz(cteProcElement, proc)).toEqual([]);
    expect(sim.cte(m.chave)?.xml).toBe(xml);

    const [p] = pedidos;
    expect(p?.url).toBe('https://homologacao.sefaz.mt.gov.br/ctews2/services/CTeRecepcaoSincV4');
    expect(p?.cabecalhos?.['content-type']).toContain(
      'http://www.portalfiscal.inf.br/cte/wsdl/CTeRecepcaoSincV4/cteRecepcao',
    );
    const dados = /<cteDadosMsg xmlns="[^"]+">([^<]+)<\/cteDadosMsg>/.exec(String(p?.corpo))?.[1] ?? '';
    expect(await descomprimirGzipBase64(dados)).toBe(xml);

    const q = await cliente.consultar(m.chave, xml);
    if (q.tipo !== 'autorizado') throw new Error(JSON.stringify(q));
    expect(q.valor).toMatchObject({ situacao: 'autorizado', digValConfere: true, eventos: [] });
    expect(validarRaiz(cteProcElement, q.valor.protocolo?.cteProc ?? '')).toEqual([]);
    const semXml = await cliente.consultar(m.chave);
    if (semXml.tipo !== 'autorizado') throw new Error(JSON.stringify(semXml));
    expect(semXml.valor.protocolo?.nProt).toBe('151260000000001');
    expect(semXml.valor.protocolo?.cteProc).toBeUndefined();
  });

  test('CT-e de outro ambiente é recusado antes do envio', async () => {
    const { cliente, pedidos } = cenario(c);
    const xml = await assinar(await montado(undefined, { ambiente: 'producao' }), c);
    await expect(cliente.autorizar(xml)).rejects.toBeInstanceOf(ErroPolitica);
    expect(pedidos).toHaveLength(0);
  });

  test('rejeições da SEFAZ são desfecho, não exceção', async () => {
    const { sim, cliente, relogio } = cenario(c);
    const m = await montado();
    const xml = await assinar(m, c);
    const outro = await certificado({ cnpj: CNPJ_TERCEIRO });
    expect(codigo(await cliente.autorizar(await assinar(m, outro)))).toBe('recusado 213');
    expect(codigo(await cliente.autorizar(xml.replace(/<vTPrest>[^<]+/, '<vTPrest>9.99')))).toBe('recusado 297');
    expect(codigo(await cliente.autorizar(xml.replace(/<RNTRC>[^<]+/, '<RNTRC>X')))).toBe('recusado 580');
    sim.definirParalisacao('109', 'MT');
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 109');
    sim.definirParalisacao(undefined, 'MT');
    relogio.avancar(169 * 3_600_000);
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 228');
    expect(sim.ctes()).toHaveLength(0);
  });

  test('duplicidade: 204 com a mesma chave, 539 com outro cCT', async () => {
    const { cliente } = cenario(c);
    const m = await montado();
    const xml = await assinar(m, c);
    await cliente.autorizar(xml);
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 204');
    const outro = await assinar(comIde(m, { cCT: '87654321' }), c);
    const r = await cliente.autorizar(outro);
    expect(codigo(r)).toBe('recusado 539');
    expect(chaveDaDuplicidade(r.tipo === 'recusado' ? r.xMotivo : '')).toBe(m.chave);
  });

  test('a chave com tpEmis de SVC vai à SVC da UF, na autorização e na consulta', async () => {
    const { sim, cliente, pedidos } = cenario(c);
    const m = comIde(await montado(), { tpEmis: '7' });
    const xml = await assinar(m, c);
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 114');
    sim.definirSvc('MT', true);
    const r = await cliente.autorizar(xml);
    expect(codigo(r)).toBe('autorizado 100');
    expect(sim.cte(m.chave)).toMatchObject({ autorizador: 'SVC-RS', nProt: '751260000000001' });
    // A consulta não depende de a SVC seguir ligada.
    sim.definirSvc('MT', false);
    expect(codigo(await cliente.consultar(m.chave))).toBe('autorizado 100');
    expect(new Set(pedidos.map((p) => new URL(p.url).hostname))).toEqual(new Set(['cte-homologacao.svrs.rs.gov.br']));
  });

  test('protocolo de outro conteúdo ou de outra chave não vira cteProc', async () => {
    const m = await montado();
    const xml = await assinar(m, c);
    const trocando = (de: RegExp, para: string): Promise<unknown> => {
      const cen = cenario(c);
      const { transporte } = cen.cliente.opcoes;
      const alterado = cenario(c, {
        transporte: {
          ...transporte,
          enviar: async (p) => {
            const r = await transporte.enviar(p);
            return { ...r, texto: () => r.texto().replace(de, para) };
          },
        },
      });
      return alterado.cliente.autorizar(xml);
    };
    const digest = 'AAAAAAAAAAAAAAAAAAAAAAAAAAA=';
    await expect(trocando(/<digVal>[^<]+/, `<digVal>${digest}`)).rejects.toBeInstanceOf(ErroRespostaInvalida);
    await expect(trocando(/<chCTe>[^<]+/, `<chCTe>${chaveDoc(9, '57')}`)).rejects.toBeInstanceOf(ErroRespostaInvalida);
    await expect(trocando(/<cStat>100<\/cStat>/, '')).rejects.toBeInstanceOf(ErroRespostaInvalida);
  });

  test('documento que não é CT-e assinado é erro de configuração', async () => {
    const { cliente } = cenario(c);
    const m = await montado();
    await expect(cliente.autorizar(m.xml)).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(cliente.autorizar('<NFe/>')).rejects.toBeInstanceOf(ErroDeConfiguracao);
    expect(() => documentoAssinadoCte('<CTe', 'CTe', 'infCte')).toThrow(ErroDeConfiguracao);
    await expect(cliente.consultar(chaveDoc(1, '55'))).rejects.toThrow('a chave não é de CT-e');
  });
});

describe('statusServico', () => {
  test('107 na UF, 114, 107 e 113 na SVC, 108 paralisado', async () => {
    const { sim, cliente } = cenario(c);
    const r = await cliente.statusServico();
    expect(codigo(r)).toBe('autorizado 107');
    if (r.tipo === 'autorizado') expect(r.valor).toMatchObject({ cUF: '51', tMed: '1' });
    const svc = async (): Promise<string> => codigo(await cliente.statusServico({ contingencia: 'svc' }));
    expect(await svc()).toBe('recusado 114');
    sim.definirSvc('MT', true);
    expect(await svc()).toBe('autorizado 107');
    sim.definirSvc('MT', true, '23/12/26, às 18:00 horas');
    expect(await svc()).toBe('autorizado 113');
    sim.definirParalisacao('108', 'MT');
    expect(codigo(await cliente.statusServico())).toBe('recusado 108');
  });
});

describe('resolverEnvioSemResposta', () => {
  test('sem resposta depois de processar: conclui com o protocolo da consulta', async () => {
    const { sim, cliente } = cenario(c);
    const m = await montado();
    const xml = await assinar(m, c);
    sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
    expect(await cliente.autorizar(xml).catch((e: unknown) => e)).toBeInstanceOf(ErroDeTempoEsgotado);
    const r = await resolverEnvioSemResposta(cliente, xml);
    if (r.acao !== 'concluida' || r.resultado.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.situacao).toBe('autorizado');
    expect(validarRaiz(cteProcElement, r.resultado.valor.cteProc ?? '')).toEqual([]);
  });

  test('sem resposta antes de processar: reenvia os mesmos bytes', async () => {
    const { sim, cliente } = cenario(c);
    const xml = await assinar(await montado(), c);
    sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' });
    await cliente.autorizar(xml).catch(() => undefined);
    expect(await resolverEnvioSemResposta(cliente, xml)).toEqual({ acao: 'reenviar', cteAssinado: xml });
  });

  test('a mesma chave com outro conteúdo é divergente', async () => {
    const { cliente } = cenario(c);
    const m = await montado();
    await cliente.autorizar(await assinar(m, c));
    const outro = { ...m, xml: m.xml.replace(/<vTPrest>[^<]+/, '<vTPrest>1.00') };
    const xml = await assinar(outro, c);
    const anterior = await cliente.autorizar(xml);
    expect(codigo(anterior)).toBe('recusado 204');
    expect(await resolverEnvioSemResposta(cliente, xml, anterior)).toMatchObject({
      acao: 'divergente',
      chCTe: m.chave,
    });
  });

  test('o número de outra chave é divergente: 539 no envio, 216 na consulta', async () => {
    const { cliente } = cenario(c);
    const m = await montado();
    await cliente.autorizar(await assinar(m, c));
    const xml = await assinar(comIde(m, { cCT: '87654321' }), c);
    const anterior = await cliente.autorizar(xml);
    expect(await resolverEnvioSemResposta(cliente, xml, anterior)).toMatchObject({
      acao: 'divergente',
      chCTe: m.chave,
    });
    const semAnterior = await resolverEnvioSemResposta(cliente, xml);
    expect(semAnterior.acao).toBe('divergente');
  });

  test('serviço paralisado e chave antiga não decidem', async () => {
    const { sim, cliente, relogio } = cenario(c);
    const xml = await assinar(await montado(), c);
    sim.definirParalisacao('108', 'MT');
    expect((await resolverEnvioSemResposta(cliente, xml)).acao).toBe('indefinida');
    sim.definirParalisacao(undefined, 'MT');
    relogio.avancar(220 * 86_400_000);
    const r = await resolverEnvioSemResposta(cliente, xml);
    expect(r.acao === 'indefinida' && r.resultado.cStat).toBe('731');
  });
});

describe('simulador', () => {
  test('recusa o que não é do CT-e e o SOAP fora da forma', async () => {
    const { sim, cliente } = cenario(c);
    const { transporte } = cliente.opcoes;
    const endpoint = cteEndpoint({ ambiente: 'homologacao', servico: 'CTeRecepcaoGTVeV4', uf: 'MT' });
    await expect(transporte.enviar({ url: endpoint.url, endpoint })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(transporte.enviar({ url: endpoint.url })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    const pedir = (corpo: string, tipo = 'application/soap+xml'): ReturnType<typeof sim.atender> =>
      sim.atender({
        caminho: sim.caminho('CTeRecepcaoSincV4', 'MT'),
        cabecalhos: { 'content-type': tipo },
        corpo,
        certificadoDoCliente: c.der,
      });
    expect((await pedir('<a/>', 'text/xml')).status).toBe(500);
    expect((await pedir('<a/>')).corpo).toContain('soap:Fault');
    const soap = (dados: string): string =>
      `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Body><cteDadosMsg xmlns="http://www.portalfiscal.inf.br/cte/wsdl/CTeRecepcaoSincV4">${dados}</cteDadosMsg></s:Body></s:Envelope>`;
    expect((await pedir(soap('bm90IGd6aXA='))).corpo).toContain('<cStat>244</cStat>');
    expect((await pedir(soap(await comprimirGzipBase64('<CTe')))).corpo).toContain('<cStat>243</cStat>');
    expect((await pedir(soap(await comprimirGzipBase64('<CTe/>')))).corpo).toContain('<cStat>215</cStat>');
    expect((await pedir('<a>')).corpo).toContain('envelope malformado');
    expect((await pedir('<a/>', 'application/soap+xml; action="outra"')).corpo).toContain('action outra');
    expect((await sim.atender({ caminho: '/cte/MT/Outro', corpo: '' })).status).toBe(404);
  });

  test('a falha armada vale para o autorizador do alvo e some com limparFalhas', async () => {
    const { sim, cliente } = cenario(c);
    sim.injetarFalha({ tipo: 'http', status: 503 }, { autorizador: 'SVSP' });
    expect(codigo(await cliente.statusServico())).toBe('autorizado 107');
    sim.injetarFalha({ tipo: 'http', status: 503 });
    sim.limparFalhas();
    expect(codigo(await cliente.statusServico())).toBe('autorizado 107');
  });
});
