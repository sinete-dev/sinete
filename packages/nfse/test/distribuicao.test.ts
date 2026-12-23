/**
 * Distribuição do ADN contra um transporte falso: o caminho pedido, a leitura do lote, o fim da fila, as recusas do
 * manual e o laço de sincronização. Os documentos são os que o simulador da Sefin gera.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeConfiguracao, ErroRespostaInvalida, exigirAutorizado, relogioFixo } from '@sinete/core';
import type { PedidoTransporte, RespostaTransporte, Transporte } from '@sinete/transport';
import type { ClienteNfse, DistribuicaoNfse, SincronizacaoNfseOpcoes } from '../src/index.ts';
import { comprimirGzipBase64, criarClienteNfse, sincronizarDistribuicao } from '../src/index.ts';
import type { Cenario } from './helpers.ts';
import { cenario, cnpj, dps, EMISSAO, gerarCerts, PRESTADOR, PRESTADOR_CPF, TOMADOR } from './helpers.ts';

type Resposta = { readonly status: number; readonly body: unknown };

function falso(respostas: Resposta[]): Transporte & { readonly pedidos: PedidoTransporte[] } {
  const pedidos: PedidoTransporte[] = [];
  return {
    pedidos,
    capacidades: {
      runtime: 'personalizada',
      renegociacao: true,
      tls12Cbc: true,
      tls12Dhe: true,
      controleDeSigalgs: false,
      conferenciaDoCertificadoLocal: false,
    },
    async enviar(req: PedidoTransporte): Promise<RespostaTransporte> {
      pedidos.push(req);
      const r = respostas.shift() ?? { status: 599, body: '' };
      const corpo = new TextEncoder().encode(typeof r.body === 'string' ? r.body : JSON.stringify(r.body));
      return {
        status: r.status,
        cabecalhos: {},
        corpo,
        tls: { protocolo: undefined, cifra: undefined, retomada: undefined, certificadoLocalCarregado: undefined },
        texto: (): string => new TextDecoder().decode(corpo),
      };
    },
    fechar: async (): Promise<void> => undefined,
  };
}

const cliente = (t: Transporte): ClienteNfse =>
  criarClienteNfse({ transporte: t, ambiente: 'homologacao', relogio: relogioFixo(EMISSAO) });

const lote = (itens: readonly unknown[], extra: object = {}): Resposta => ({
  status: 200,
  body: {
    TipoConsulta: 'InscricaoCertificado',
    StatusProcessamento: 'DOCUMENTOS_LOCALIZADOS',
    LoteDFe: itens,
    Alertas: [],
    TipoAmbiente: 'HOMOLOGACAO',
    VersaoAplicativo: '1.0.0.0',
    DataHoraProcessamento: '2026-12-23T10:00:00-03:00',
    ...extra,
  },
});

const erro = (status: number, Codigo: string, Descricao: string): Resposta => ({
  status,
  body: {
    TipoConsulta: 'InscricaoCertificado',
    StatusProcessamento: status === 404 ? 'NENHUM_DOCUMENTO_LOCALIZADO' : 'REJEICAO',
    Alertas: [],
    Erros: [{ Codigo, Descricao }],
  },
});
const FIM = erro(404, 'E2220', 'Nenhum documento localizado');

let c: Cenario;
let chave: string;
let nota: string;
let nota102: string;
let evento: string;
let item: (NSU: number | null, xml: string, extra?: object) => Promise<Record<string, unknown>>;

beforeAll(async () => {
  c = await cenario(await gerarCerts());
  const r = exigirAutorizado(await c.client.autorizar(await c.assinar(dps())));
  ({ chaveAcesso: chave, xml: nota } = r);
  const cancelamento = { chave, autor: { CNPJ: PRESTADOR }, cMotivo: '1', xMotivo: 'Erro na emissão da nota' } as const;
  evento = exigirAutorizado(await c.client.cancelar(cancelamento)).xml;
  // Só para a leitura: a mesma nota com a versão trocada. A assinatura não é conferida na distribuição.
  nota102 = nota.replaceAll('versao="1.01"', 'versao="1.02"');
  item = async (NSU, xml, extra = {}): Promise<Record<string, unknown>> => ({
    NSU,
    ChaveAcesso: chave,
    TipoDocumento: xml.includes('<infEvento') ? 'EVENTO' : 'NFSE',
    ArquivoXml: await comprimirGzipBase64(xml),
    DataHoraGeracao: '2026-12-23T09:00:00-03:00',
    ...extra,
  });
}, 30_000);

afterAll(() => c.close());

async function consultar(r: Resposta, ultNSU: number = 0): Promise<DistribuicaoNfse> {
  return exigirAutorizado(await cliente(falso([r])).distribuicaoDFe({ ultNSU }, { interessado: { CNPJ: TOMADOR } }));
}

describe('pedido', () => {
  const url = async (...a: Parameters<ClienteNfse['distribuicaoDFe']>): Promise<string> => {
    const t = falso([FIM]);
    await cliente(t).distribuicaoDFe(...a);
    expect(t.pedidos[0]?.metodo).toBe('GET');
    return (t.pedidos[0]?.url ?? '').replace('https://adn.producaorestrita.nfse.gov.br/contribuintes', '');
  };

  test('NSU no caminho e o interessado na consulta', async () => {
    expect(await url({ ultNSU: 0 })).toBe('/DFe/0?lote=true');
    expect(await url({ ultNSU: '000000000000714' }, { interessado: { CNPJ: TOMADOR } })).toBe(
      `/DFe/714?cnpjConsulta=${TOMADOR}&lote=true`,
    );
    expect(await url({ NSU: 9 }, { interessado: { CPF: PRESTADOR_CPF } })).toBe(
      `/DFe/9?cpfConsulta=${PRESTADOR_CPF}&lote=false`,
    );
  });

  test('entrada inválida nem sai', async () => {
    const t = falso([]);
    const cl = cliente(t);
    const dois = { CNPJ: TOMADOR, CPF: PRESTADOR_CPF } as unknown as { CNPJ: string };
    for (const interessado of [
      dois,
      { CNPJ: '11222333000100' },
      { CNPJ: '11.222.333/0001-81' },
      { CPF: '12345678900' },
    ])
      await expect(cl.distribuicaoDFe({ ultNSU: 0 }, { interessado })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    for (const ultNSU of [-1, 1.5, '', 'abc'])
      await expect(cl.distribuicaoDFe({ ultNSU })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    expect(t.pedidos).toEqual([]);
  });
});

describe('lote', () => {
  test('NFS-e e evento, com o XML como veio e o cursor no maior NSU', async () => {
    const v = await consultar(
      lote([await item(12, evento, { TipoEvento: 'CANCELAMENTO' }), await item(11, nota), await item(13, nota102)]),
    );
    expect(v).toMatchObject({ ultNSU: '13', tipoConsulta: 'InscricaoCertificado', versaoAplicativo: '1.0.0.0' });
    expect(v.documentos.map((d) => [d.NSU, d.tipo, d.xml])).toEqual([
      ['12', 'evento', evento],
      ['11', 'nfse', nota],
      ['13', 'nfse', nota102],
    ]);
    const [ev, nf] = v.documentos;
    if (ev?.tipo !== 'evento' || nf?.tipo !== 'nfse') throw new Error('tipo');
    expect(ev.evento).toMatchObject({ tpEvento: '101101', chaveAcesso: chave });
    expect(ev.tipoEvento).toBe('CANCELAMENTO');
    expect(nf.nfse.infNFSe.Id).toBe(`NFS${chave}`);
    expect(nf).toMatchObject({ chaveAcesso: chave, dataHoraGeracao: '2026-12-23T09:00:00-03:00' });
  });

  test('o que não dá para ler vira `outro`, com o NSU, o motivo e o que foi aberto', async () => {
    const nova = nota.replaceAll('versao="1.01"', 'versao="2.00"');
    const cnc = '<CNC xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.00"/>';
    const v = await consultar(
      lote([
        await item(1, nova),
        await item(2, cnc, { TipoDocumento: 'CNC' }),
        await item(3, '<quebrado'),
        await item(4, nota, { ArquivoXml: 'H4sIAAAA' }),
        await item(5, nota, { ArquivoXml: null }),
        await item(6, nota, { ChaveAcesso: `${chave.slice(0, -1)}${(Number(chave.at(-1)) + 1) % 10}` }),
        await item(7, '<evento xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01"/>'),
        await item(8, nota, { TipoDocumento: 'TIPO_NOVO' }),
        await item(null, nota),
      ]),
    );
    expect(v.ultNSU).toBe('8');
    expect(v.documentos.map((d) => [d.NSU, d.tipo, d.tipo === 'outro' ? d.motivo : ''])).toEqual([
      ['1', 'outro', 'NFSe de versão não reconhecida: 2.00'],
      ['2', 'outro', 'documento CNC não reconhecido'],
      ['3', 'outro', 'ArquivoXml não é XML bem formado'],
      ['4', 'outro', 'ArquivoXml não é um gzip UTF-8 válido'],
      ['5', 'outro', 'o item veio sem ArquivoXml'],
      ['6', 'outro', 'a chave do lote não é a da NFS-e'],
      ['7', 'outro', expect.stringContaining('resposta sem evento')],
      ['8', 'nfse', ''],
      [undefined, 'nfse', ''],
    ]);
    expect(v.documentos[0]?.xml).toBe(nova);
    expect(v.documentos[3]).toMatchObject({ xml: undefined, arquivoXml: 'H4sIAAAA' });
  });

  test('evento de outra nota vira `outro`, e o NSU também é lido em camelCase', async () => {
    const outra = `${chave.slice(0, -1)}${(Number(chave.at(-1)) + 1) % 10}`;
    const { NSU, ...resto } = await item(4, evento, { ChaveAcesso: outra });
    const v = await consultar(lote([{ ...resto, nsu: NSU }]));
    expect(v.ultNSU).toBe('4');
    expect(v.documentos).toMatchObject([{ NSU: '4', tipo: 'outro', motivo: 'o evento é de outra NFS-e', xml: evento }]);
    const r = await cliente(falso([lote([await item(1, evento, { ChaveAcesso: null })])])).distribuicaoEventos(outra);
    expect(exigirAutorizado(r).documentos).toMatchObject([{ tipo: 'outro', motivo: 'o evento é de outra NFS-e' }]);
  });

  test('NSU que o JSON não representa sem perda é erro, nunca um cursor arredondado', async () => {
    const corpo = JSON.stringify(lote([await item(1, nota)]).body).replace('"NSU":1,', '"NSU":9007199254740993,');
    await expect(consultar({ status: 200, body: corpo })).rejects.toThrow('NSU fora do formato');
  });
});

describe('fim da fila e recusa', () => {
  test('E2220 do manual, E2215 do Anexo IV e a situação sem código são fim da fila', async () => {
    for (const cod of ['E2215', 'E2220', 'E2230'])
      expect(await consultar(erro(404, cod, 'Nenhum documento localizado'), 714)).toMatchObject({
        ultNSU: '714',
        documentos: [],
      });
    const semCodigo = { StatusProcessamento: 'NENHUM_DOCUMENTO_LOCALIZADO', LoteDFe: null };
    for (const status of [200, 404]) expect((await consultar({ status, body: semCodigo }, 3)).documentos).toEqual([]);
  });

  test('os erros do manual são desfecho, inclusive o E999', async () => {
    for (const cod of ['E2210', 'E2243', 'E2244', 'E2245', 'E2246', 'E2247', 'E999']) {
      const r = await cliente(falso([erro(400, cod, 'motivo do ADN')])).distribuicaoDFe({ ultNSU: 1 });
      expect(r).toMatchObject({ tipo: 'recusado', cStat: cod, xMotivo: 'motivo do ADN', statusHttp: 400 });
    }
  });

  test('resposta sem código não vira fim da fila', async () => {
    const vazio400 = { status: 400, body: { StatusProcessamento: 'REJEICAO', Erros: [] } };
    await expect(cliente(falso([vazio400])).distribuicaoDFe({ ultNSU: 1 })).rejects.toThrow('sem interessado');
    await expect(consultar(vazio400)).rejects.toBeInstanceOf(ErroRespostaInvalida);
    const casos: Resposta[] = [
      { status: 404, body: '<html>404</html>' },
      { status: 404, body: {} },
      { status: 429, body: '' },
      { status: 200, body: { StatusProcessamento: 'DOCUMENTOS_LOCALIZADOS', LoteDFe: [] } },
      { ...erro(400, 'E999', 'falha'), status: 500 },
    ];
    for (const r of casos) await expect(consultar(r)).rejects.toBeInstanceOf(ErroRespostaInvalida);
  });
});

describe('eventos de uma chave', () => {
  test('todos os eventos, sem evento e chave de outro contribuinte', async () => {
    const t = falso([
      lote([await item(null, evento)]),
      erro(404, 'E2240', 'Nenhum documento'),
      erro(404, 'E2241', 'Chave não referencia'),
    ]);
    const cl = cliente(t);
    expect(exigirAutorizado(await cl.distribuicaoEventos(chave)).documentos).toMatchObject([
      { tipo: 'evento', evento: { tpEvento: '101101' } },
    ]);
    expect(t.pedidos[0]?.url).toEndWith(`/contribuintes/NFSe/${chave}/Eventos`);
    expect(exigirAutorizado(await cl.distribuicaoEventos(chave)).documentos).toEqual([]);
    expect(await cl.distribuicaoEventos(chave)).toMatchObject({ tipo: 'recusado', cStat: 'E2241' });
    await expect(cl.distribuicaoEventos('123')).rejects.toBeInstanceOf(ErroDeConfiguracao);
  });
});

describe('sincronizarDistribuicao', () => {
  const rodar = async (
    respostas: Resposta[],
    extra: Partial<SincronizacaoNfseOpcoes> = {},
  ): Promise<{ r: Promise<unknown>; cursores: string[]; urls: () => string[] }> => {
    const t = falso(respostas);
    const cursores: string[] = [];
    const r = sincronizarDistribuicao(cliente(t), {
      ultNSU: 0,
      interessado: { CNPJ: cnpj('112223330002') },
      aoReceber: (l) => void cursores.push(l.ultNSU),
      ...extra,
    });
    await r.catch(() => undefined);
    return { r, cursores, urls: () => t.pedidos.map((p) => new URL(p.url).pathname.replace(/^.*\/DFe\//, '')) };
  };

  test('vai até o fim, com o cursor de cada lote', async () => {
    const x = await rodar([lote([await item(3, nota)]), lote([await item(9, '<quebrado')]), FIM]);
    expect(await x.r).toEqual({ motivo: 'fim', ultNSU: '9', lotes: 2 });
    expect(x.cursores).toEqual(['3', '9']);
    expect(x.urls()).toEqual(['0', '3', '9']);
  });

  test('para no limite, na recusa e no lote que não avança', async () => {
    const um = lote([await item(3, nota)]);
    expect(await (await rodar([um], { maxLotes: 1 })).r).toEqual({ motivo: 'limite', ultNSU: '3', lotes: 1 });
    expect(await (await rodar([um, erro(400, 'E2245', 'Não há procuração')])).r).toMatchObject({
      motivo: 'recusado',
      ultNSU: '3',
      lotes: 1,
      recusa: { cStat: 'E2245' },
    });
    const parado = await rodar([um, um]);
    await expect(parado.r).rejects.toThrow('não avança o NSU');
    expect(parado.cursores).toEqual(['3']);
    await expect((await rodar([], { maxLotes: 0 })).r).rejects.toBeInstanceOf(ErroDeConfiguracao);
  });

  test('erro de quem grava interrompe antes do próximo pedido', async () => {
    const x = await rodar([lote([await item(3, nota)]), FIM], {
      aoReceber: async (): Promise<void> => {
        throw new Error('banco fora');
      },
    });
    await expect(x.r).rejects.toThrow('banco fora');
    expect(x.urls()).toEqual(['0']);
  });
});
