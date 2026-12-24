import { describe, expect, test } from 'bun:test';
import { ErroDeValidacao, relogioFixo } from '@sinete/core';
import { nfeEndpoint } from '@sinete/transport';
import type { ClienteNfeOpcoes, QuitacaoPedido } from '../../src/index.ts';
import { CNPJ_DEST, chave, client, fakeTransport, mensagem, retEnvEvento, soap } from './helpers.ts';

/** Envia com o relógio em `agora` e devolve o pedido que saiu, ou as ocorrências que o impediram de sair. */
async function informar(
  agora: string,
  pedido: Partial<QuitacaoPedido> = {},
  over: Partial<ClienteNfeOpcoes> = {},
): Promise<{ url?: string; msg?: string; ocorrencias?: string[]; mensagens?: string[] }> {
  const ch = pedido.chave ?? chave();
  const t = fakeTransport(
    soap(retEnvEvento({ evento: { cStat: '135', tpEvento: '112110', chNFe: ch } }), 'NFeRecepcaoEvento4'),
  );
  const { c } = await client(t, { relogio: relogioFixo(agora), ...over });
  try {
    await c.informarQuitacao({ chave: ch, tpAutor: '1', ...pedido });
  } catch (e) {
    if (!(e instanceof ErroDeValidacao)) throw e;
    expect(t.requests).toHaveLength(0);
    return {
      ocorrencias: e.ocorrencias.map((o) => `${o.caminho} ${o.code}`),
      mensagens: e.ocorrencias.map((o) => o.mensagem),
    };
  }
  const req = t.requests[0];
  if (req === undefined) throw new Error('nada saiu');
  return { url: req.url, msg: mensagem(req) };
}

describe('informarQuitacao (112110, NT 2026.011, seção 2.3)', () => {
  test('emitente: leiaute do XSD, no endereço da SVRS', async () => {
    const r = await informar('2027-04-05T12:00:00Z', { verAplic: 'teste' });
    expect(r.url).toBe(nfeEndpoint({ ambiente: 'homologacao', servico: 'RecepcaoEvento', autorizador: 'SVRS' }).url);
    expect(r.msg).toContain(
      '<detEvento versao="1.00"><descEvento>Informação de efetivo pagamento integral para liberar crédito presumido ' +
        'do adquirente</descEvento><cOrgaoAutor>35</cOrgaoAutor><tpAutor>1</tpAutor><verAplic>teste</verAplic>' +
        '<indQuitacao>1</indQuitacao></detEvento>',
    );
  });

  test('destinatário, na nota de entrada: o autor e a UF são os do cliente', async () => {
    const r = await informar(
      '2027-04-05T12:00:00Z',
      { tpAutor: '2', chave: chave({ cUF: '51' }) },
      { uf: 'PR', autor: { CNPJ: CNPJ_DEST } },
    );
    expect(r.msg).toContain(`<CNPJ>${CNPJ_DEST}</CNPJ>`);
    expect(r.msg).toContain('<cOrgaoAutor>41</cOrgaoAutor><tpAutor>2</tpAutor>');
  });

  test('em produção só a partir de 2028 (P01-01, rejeição 1354), no fuso de quem assina', async () => {
    const producao = { ambiente: 'producao' } as const;
    // 01/01/2028 em UTC ainda é 31/12/2027 em São Paulo.
    const cedo = await informar('2028-01-01T02:59:59Z', {}, producao);
    expect(cedo.ocorrencias).toEqual(['ambiente combinacao_invalida']);
    expect(cedo.mensagens?.[0]).toContain('1354');
    expect((await informar('2028-01-01T03:00:00Z', {}, producao)).msg).toContain('<tpAmb>1</tpAmb>');
    // Em homologação a regra não se aplica.
    expect((await informar('2026-12-24T12:00:00Z')).msg).toContain('<tpAmb>2</tpAmb>');
  });

  test('NFC-e e autor inválido: junta as ocorrências e não envia', async () => {
    const r = await informar('2027-04-05T12:00:00Z', {
      chave: chave({ mod: '65' }),
      tpAutor: '3' as never,
      ufAutor: 'SP',
      autor: { CNPJ: CNPJ_DEST },
    });
    expect(r.ocorrencias).toEqual(['chave modelo_nao_suportado', 'tpAutor campo_invalido']);
  });
});
