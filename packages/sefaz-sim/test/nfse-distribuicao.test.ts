/**
 * Distribuição do ADN simulada, com pedidos crus: filas, lotes, acesso por mesma raiz e por procuração, e os erros do
 * manual. A nota emitida e o evento que entram na fila sozinhos são provados no ponta a ponta do `@sinete/nfse`.
 */

import { beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeConfiguracao, relogioManual } from '@sinete/core';
import type { NfseSim, NfseSimOpcoesCompletas, RespostaSim } from '../src/index.ts';
import { criarNfseSim } from '../src/index.ts';
import type { Certs } from './helpers.ts';
import { CPF, certs, cnpj, DESTINATARIO, EMITENTE, INICIO, TERCEIRO } from './helpers.ts';

const FILIAL = cnpj('112223330002');
const CHAVE = '3'.repeat(50);

let c: Certs;
beforeAll(async () => {
  c = await certs();
}, 60_000);

function novo(o: Partial<NfseSimOpcoesCompletas> = {}): NfseSim {
  return criarNfseSim({ relogio: relogioManual(INICIO), assinador: c.servidor.assinador, ...o });
}

/** Pedido com o certificado do emitente; `null` tira o certificado do canal. */
function pedir(s: NfseSim, caminho: string, canal: Uint8Array | null = c.emitente.der): Promise<RespostaSim> {
  const url = `/adn/contribuintes/${caminho}`;
  return s.atender(canal === null ? { caminho: url } : { caminho: url, certificadoDoCliente: canal });
}

const corpo = (r: RespostaSim): Record<string, unknown> => JSON.parse(String(r.corpo)) as Record<string, unknown>;
const itens = (r: RespostaSim): unknown[] => corpo(r).LoteDFe as unknown[];
const erro = (r: RespostaSim): [number, string | undefined, unknown] => [
  r.status,
  (corpo(r).Erros as { Codigo: string }[])[0]?.Codigo,
  corpo(r).StatusProcessamento,
];

describe('fila', () => {
  test('lotes em ordem, NSU por inscrição, fim da fila e o documento de um NSU', async () => {
    const s = novo({ distribuicao: { tamanhoDoLote: 2 } });
    const interessado = { CNPJ: EMITENTE };
    expect(s.distribuir({ interessado, xml: '<a/>', chaveAcesso: CHAVE })).toBe(1);
    s.distribuir({ interessado, arquivoXml: 'corrompido', tipoDocumento: 'CNC' });
    s.distribuir({ interessado, tipoDocumento: 'EVENTO', tipoEvento: 'CANCELAMENTO' });
    expect(s.distribuir({ interessado: { CNPJ: DESTINATARIO }, xml: '<b/>' })).toBe(1);

    const r = await pedir(s, 'DFe/0');
    expect(r.status).toBe(200);
    expect(corpo(r)).toMatchObject({
      TipoConsulta: 'InscricaoCertificado',
      StatusProcessamento: 'DOCUMENTOS_LOCALIZADOS',
      TipoAmbiente: 'HOMOLOGACAO',
      LoteDFe: [
        { NSU: 1, ChaveAcesso: CHAVE, TipoDocumento: 'NFSE' },
        { NSU: 2, ChaveAcesso: null, TipoDocumento: 'CNC', ArquivoXml: 'corrompido' },
      ],
    });
    expect(itens(await pedir(s, 'DFe/2?lote=true'))).toMatchObject([
      { NSU: 3, TipoEvento: 'CANCELAMENTO', ArquivoXml: null },
    ]);
    expect(erro(await pedir(s, 'DFe/3'))).toEqual([404, 'E2220', 'NENHUM_DOCUMENTO_LOCALIZADO']);
    expect(itens(await pedir(s, 'DFe/2?lote=false'))).toMatchObject([{ NSU: 2 }]);
    expect(erro(await pedir(s, 'DFe/9?lote=false'))[1]).toBe('E2230');
    expect(s.inspecao.distribuicao(interessado).map((d) => d.NSU)).toEqual([1, 2, 3]);
  });

  test('eventos de uma chave', async () => {
    const s = novo();
    const interessado = { CNPJ: FILIAL };
    s.distribuir({ interessado, chaveAcesso: CHAVE, xml: '<a/>' });
    const rota = `NFSe/${CHAVE}/Eventos`;
    expect(erro(await pedir(s, rota))).toEqual([404, 'E2240', 'NENHUM_DOCUMENTO_LOCALIZADO']);
    s.distribuir({ interessado, chaveAcesso: CHAVE, tipoDocumento: 'EVENTO', xml: '<e/>' });
    expect(itens(await pedir(s, rota))).toMatchObject([{ NSU: 2, ChaveAcesso: CHAVE }]);
    // A fila do próprio titular, com o NSU dela, vem antes da de outro CNPJ da mesma raiz.
    s.distribuir({ interessado: { CNPJ: EMITENTE }, chaveAcesso: CHAVE, tipoDocumento: 'EVENTO', xml: '<e/>' });
    expect(itens(await pedir(s, rota))).toMatchObject([{ NSU: 1 }]);
    expect(erro(await pedir(s, rota, c.terceiro.der))[1]).toBe('E2241');
    expect(erro(await pedir(s, `NFSe/${'9'.repeat(50)}/Eventos`))[1]).toBe('E2240');
  });
});

describe('acesso', () => {
  test('mesma raiz dispensa procuração, outra inscrição precisa dela', async () => {
    const s = novo({
      distribuicao: { procuracoes: [{ de: { CNPJ: DESTINATARIO }, para: { CNPJ: EMITENTE } }], fimDaFila: 'E2215' },
    });
    for (const CNPJ of [EMITENTE, FILIAL, DESTINATARIO, TERCEIRO]) s.distribuir({ interessado: { CNPJ }, xml: '<a/>' });
    const tipo = async (q: string): Promise<unknown> => corpo(await pedir(s, `DFe/0?${q}`)).TipoConsulta;
    expect(await tipo(`cnpjConsulta=${EMITENTE}`)).toBe('InscricaoCertificado');
    expect(await tipo(`cnpjConsulta=${FILIAL}`)).toBe('CnpjBase');
    expect(await tipo(`cnpjConsulta=${DESTINATARIO}`)).toBe('Procuracao');
    // No fim da fila, o tipo é o do acesso daquela consulta.
    expect(corpo(await pedir(s, `DFe/1?cnpjConsulta=${FILIAL}`)).TipoConsulta).toBe('CnpjBase');
    expect(corpo(await pedir(s, `DFe/1?cnpjConsulta=${DESTINATARIO}`)).TipoConsulta).toBe('Procuracao');
    const sem = await pedir(s, `DFe/0?cnpjConsulta=${TERCEIRO}`);
    expect(erro(sem)).toEqual([400, 'E2245', 'REJEICAO']);
    expect(String(sem.corpo)).toContain(`Não há procuração da inscrição ${TERCEIRO} para a inscrição ${EMITENTE}.`);
    expect(erro(await pedir(s, `DFe/1?cnpjConsulta=${EMITENTE}`))[1]).toBe('E2215');
  });

  test('parâmetros inválidos', async () => {
    const s = novo();
    const codigo = async (q: string): Promise<unknown> => erro(await pedir(s, `DFe/0?${q}`))[1];
    expect(await codigo(`cnpjConsulta=${FILIAL}&cpfConsulta=${CPF}`)).toBe('E2244');
    expect(await codigo('cnpjConsulta=11222333000100')).toBe('E2246');
    expect(await codigo('cpfConsulta=12345678900')).toBe('E2247');
    expect(await codigo(`cpfConsulta=${CPF}`)).toBe('E2245');
    expect(() => novo({ distribuicao: { tamanhoDoLote: 0 } })).toThrow(ErroDeConfiguracao);
  });

  test('certificado do canal, recusa forçada, falha de rede e consulta sem interessado', async () => {
    const s = novo();
    expect((await pedir(s, 'DFe/0', null)).status).toBe(403);
    expect(erro(await pedir(s, 'DFe/0', c.vencido.der))).toEqual([400, 'E2213', 'REJEICAO']);
    s.recusarDistribuicao('E999');
    expect(erro(await pedir(s, 'DFe/0'))).toEqual([400, 'E999', 'REJEICAO']);
    expect(erro(await pedir(s, 'DFe/0'))[1]).toBe('E2220');
    s.recusarDistribuicao('E2245', Infinity);
    for (const _ of [1, 2]) {
      const r = await pedir(s, `DFe/0?cnpjConsulta=${TERCEIRO}`);
      expect(String(r.corpo)).toContain(`Não há procuração da inscrição ${TERCEIRO} para a inscrição ${EMITENTE}.`);
    }
    s.limparFalhas();
    expect(erro(await pedir(s, 'DFe/0'))[1]).toBe('E2220');
    s.injetarFalha({ tipo: 'http', status: 429 }, { rota: 'distribuicaoDFe' });
    expect((await pedir(s, 'DFe/0')).status).toBe(429);

    const relato = await pedir(novo({ distribuicao: { exigirInteressado: true } }), 'DFe/0');
    expect(erro(relato)).toEqual([400, undefined, 'REJEICAO']);
    const aberto = novo({ exigirCertificado: false });
    expect(erro(await pedir(aberto, 'DFe/0', null))[1]).toBe('E2210');
    expect(erro(await pedir(aberto, `DFe/0?cnpjConsulta=${EMITENTE}`, null))[1]).toBe('E2220');
  });
});
