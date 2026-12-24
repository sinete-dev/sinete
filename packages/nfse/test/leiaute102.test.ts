/** Leiaute 1.02 (NT SE/CGNFS-e 009): montagem, endereço por versão, eventos e o caminho inteiro contra o simulador. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { ContextoDeTempo } from '@sinete/core';
import { contextoDeTempo, exigirAutorizado, relogioFixo } from '@sinete/core';
import { conferirAssinatura } from '@sinete/core/xml';
import { validarRaiz } from '@sinete/schemas';
import { DPSElement, eventoElement, NFSeElement, pedRegEventoElement } from '@sinete/schemas/nfse/1.02-20261208';
import type { DadosDps, IbsCbsDps, MontarDpsOpcoes } from '../src/index.ts';
import {
  assinarDps,
  criarClienteNfse,
  lerChaveNfse,
  montarDps,
  montarPedidoCancelamento,
  recuperarEventoRegistrado,
  resolverEnvioSemResposta,
} from '../src/index.ts';
import type { Cenario, Certs } from './helpers.ts';
import { cenario, dps, gerarCerts, OUTRO, PRESTADOR, SAO_PAULO, TOMADOR } from './helpers.ts';

const AGORA = '2026-12-22T10:00:00-03:00';
const tempo = (em: string = AGORA): ContextoDeTempo => contextoDeTempo({ emissao: relogioFixo(em) });
const V102: MontarDpsOpcoes = { ambiente: 'homologacao', tempo: tempo(), versaoLeiaute: '1.02' };

const IBS: IbsCbsDps = {
  indFinal: '0',
  cIndOp: '100301',
  indDest: '0',
  classificacao: { CST: '000', cClassTrib: '000001' },
};

async function xmlDe(entrada: DadosDps, opcoes: MontarDpsOpcoes = V102): Promise<string> {
  const r = await montarDps(entrada, opcoes);
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  expect(validarRaiz(DPSElement, r.valor.xml)).toEqual([]);
  return r.valor.xml;
}

describe('aviso da E0855 (grupo do IBS e da CBS)', () => {
  const avisos = async (entrada: DadosDps, opcoes: Partial<MontarDpsOpcoes> = {}) => {
    const r = await montarDps(entrada, { ...V102, ...opcoes });
    if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
    return r.valor.avisos;
  };
  const regime = (opSimpNac: '1' | '3'): Partial<DadosDps> =>
    opSimpNac === '3'
      ? {}
      : {
          prestador: { CNPJ: PRESTADOR, regTrib: { opSimpNac, regEspTrib: '0' } },
          tributacao: {
            issqn: { tribISSQN: '1', tpRetISSQN: '1' },
            totTrib: { pTotTrib: { pTotTribFed: '10.00', pTotTribEst: '0.00', pTotTribMun: '2.00' } },
          },
        };

  test('sem o grupo, avisa e monta. Com o grupo, não avisa', async () => {
    expect(await avisos(dps(regime('1')))).toEqual([
      { code: 'ibs_cbs_ausente', caminho: 'ibsCbs', mensagem: expect.stringMatching(/E0855.*01\/10\/2026$/) },
    ]);
    expect(await avisos(dps({ ...regime('1'), ibsCbs: IBS }))).toBeUndefined();
  });

  test('a competência decide, e não a emissão', async () => {
    expect(await avisos(dps({ dCompet: '2026-09-30' }))).toBeUndefined();
    expect(await avisos(dps({ dCompet: '2026-10-01' }))).toHaveLength(1);
  });

  test('no Simples, o aviso cita o Ato Conjunto 27 só até fevereiro de 2027', async () => {
    expect((await avisos(dps()))?.[0]?.mensagem).toContain('nº 27/2026');
    const marco = await avisos(dps({ dCompet: '2027-03-01' }), { tempo: tempo('2027-03-02T10:00:00-03:00') });
    expect(marco?.[0]?.mensagem).not.toContain('nº 27/2026');
  });

  test('no 1.01, só na produção restrita: a planilha da produção não tem a regra', async () => {
    expect(await avisos(dps(), { versaoLeiaute: '1.01' })).toHaveLength(1);
    expect(await avisos(dps(), { versaoLeiaute: '1.01', ambiente: 'producao' })).toBeUndefined();
    expect(await avisos(dps(), { ambiente: 'producao' })).toHaveLength(1);
  });
});

describe('montagem', () => {
  test('finalidade e destinatário sobem para o infDPS, com ou sem IBS/CBS', async () => {
    const sem = await xmlDe(dps());
    expect(sem).toContain('<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.02">');
    expect(sem).toContain('</tpEmit><finNFSe>0</finNFSe><cLocEmi>');
    expect(sem).toContain('</toma><indDest>0</indDest><serv>');
    expect(sem).not.toContain('<IBSCBS>');

    const outro = { CNPJ: OUTRO, xNome: 'DESTINATARIO SINTETICO LTDA' };
    const com = await xmlDe(dps({ ibsCbs: { ...IBS, indDest: '1', destinatario: outro } }));
    expect(com).toContain(`</toma><indDest>1</indDest><dest><CNPJ>${OUTRO}</CNPJ>`);
    expect(com).toContain('<IBSCBS><indFinal>0</indFinal><cIndOp>100301</cIndOp><valores><trib><CST>000</CST>');
    expect(await xmlDe(dps({ indDest: '1', destinatario: outro }))).toContain(`<dest><CNPJ>${OUTRO}</CNPJ>`);
  });

  test('CST e cClassTrib ficam em trib, e gIBSCBS só sai com um grupo opcional', async () => {
    const simples = await xmlDe(dps({ ibsCbs: IBS }));
    expect(simples).toContain('<trib><CST>000</CST><cClassTrib>000001</cClassTrib></trib>');
    const dif = await xmlDe(
      dps({
        ibsCbs: {
          ...IBS,
          classificacao: { ...IBS.classificacao, diferimento: { pDifUF: 10, pDifMun: 0, pDifCBS: '5.5' } },
        },
      }),
    );
    expect(dif).toContain(
      '<cClassTrib>000001</cClassTrib><gIBSCBS><gDif><pDifUF>10.00</pDifUF><pDifMun>0.00</pDifMun><pDifCBS>5.50</pDifCBS></gDif></gIBSCBS>',
    );
    // Sem indicação de tributação, o cIndOp não vai (E0859).
    const { cIndOp: _, ...semIndOp } = IBS;
    expect(await xmlDe(dps({ ibsCbs: semIndOp }))).not.toContain('cIndOp');
  });

  test('ajuste da base, bens móveis e a descrição no fim do serviço', async () => {
    const xml = await xmlDe(
      dps({
        valores: { vServ: 1500, ajusteBC: { vAjusteBCISSQN: '100.00' } },
        ibsCbs: {
          ...IBS,
          bensMoveis: [{ cNCMBemMovel: '84713012', xNCMBemMovel: 'Notebook', qtdNCMBemMovel: '2' }],
        },
      }),
    );
    expect(xml).toContain('<vAjusteBC><vAjusteBCISSQN>100.00</vAjusteBCISSQN></vAjusteBC>');
    expect(xml).toContain('<bensMoveis><cNCMBemMovel>84713012</cNCMBemMovel>');
    expect(xml).toMatch(/<cNBS>\d{9}<\/cNBS><xDescServ>/);
  });

  test('campo de uma versão é recusado na outra, com o caminho da entrada', async () => {
    const so101 = dps({ valores: { vServ: 1, deducaoReducao: { vDR: '1.00' } } });
    const r = await montarDps(so101, V102);
    expect(r.ok ? [] : r.ocorrencias).toMatchObject([
      { caminho: 'valores.deducaoReducao', code: 'campo_proibido', origem: 'entrada' },
    ]);
    const { cIndOp: _, ...semIndOp } = IBS;
    const so102 = dps({
      indDest: '0',
      valores: { vServ: 1, ajusteBC: { vAjusteBCISSQN: '1.00' } },
      ibsCbs: semIndOp,
    });
    const q = await montarDps(so102, { ambiente: 'homologacao', tempo: tempo() });
    expect(q.ok ? [] : q.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([
      ['valores.ajusteBC', 'campo_proibido'],
      ['indDest', 'campo_proibido'],
      ['ibsCbs.cIndOp', 'campo_obrigatorio'],
    ]);
  });

  test('comércio exterior e evento: o campo da outra versão nunca some em silêncio', async () => {
    const comum = {
      mdPrestacao: '1',
      vincPrest: '0',
      tpMoeda: '220',
      mecAFComexP: '01',
      mecAFComexT: '01',
      movTempBens: '1',
      mdic: '0',
    } as const;
    const com = (comExt: object, atvEvento?: object): DadosDps => {
      const base = dps();
      return { ...base, servico: { ...base.servico, comExt, ...(atvEvento && { atvEvento }) } } as DadosDps;
    };
    const caminhos = async (e: DadosDps, o: MontarDpsOpcoes): Promise<unknown> => {
      const r = await montarDps(e, o);
      return r.ok ? [] : r.ocorrencias.map((x) => [x.caminho, x.code, x.origem]);
    };
    const V101: MontarDpsOpcoes = { ambiente: 'homologacao', tempo: tempo() };
    const de101 = { ...comum, vServMoeda: '1000.00', nDI: '123456789012' };
    const de102 = { ...comum, vFatura: '1000.00', nFatura: '1234' };
    expect(await caminhos(com(de101), V101)).toEqual([]);
    expect(await caminhos(com(de102), V102)).toEqual([]);
    expect(await caminhos(com(de101), V102)).toEqual([
      ['servico.comExt.vServMoeda', 'campo_proibido', 'entrada'],
      ['servico.comExt.nDI', 'campo_proibido', 'entrada'],
    ]);
    const evento = { xNome: 'FEIRA', dtIni: '2026-12-01', dtFim: '2026-12-02', idAtvEvt: '1', cMun: '3550308' };
    expect(await caminhos(com(de102, evento), V101)).toEqual([
      ['servico.comExt.nFatura', 'campo_proibido', 'entrada'],
      ['servico.comExt.vFatura', 'campo_proibido', 'entrada'],
      ['servico.atvEvento.cMun', 'campo_proibido', 'entrada'],
    ]);
    // Rede para o resto: campo que nenhum leiaute tem, num grupo repassado.
    expect(await caminhos(com({ ...de102, inventado: 'x' }), V102)).toEqual([
      ['DPS.infDPS.serv.comExt.inventado', 'campo_proibido', 'montagem'],
    ]);
  });

  test('destinatário sem indDest vira 1, e indDest 0 com destinatário é recusado', async () => {
    const semDv = {
      CNPJ: `${OUTRO.slice(0, 13)}${(Number(OUTRO[13]) + 1) % 10}`,
      xNome: 'DESTINATARIO SINTETICO LTDA',
    };
    const invalido = await montarDps(dps({ destinatario: semDv }), V102);
    expect(invalido.ok ? [] : invalido.ocorrencias).toMatchObject([
      { caminho: 'destinatario.CNPJ', code: 'documento_invalido' },
    ]);
    const destinatario = { CNPJ: OUTRO, xNome: 'DESTINATARIO SINTETICO LTDA' };
    expect(await xmlDe(dps({ destinatario }))).toContain('<indDest>1</indDest><dest>');
    for (const e of [dps({ destinatario, indDest: '0' }), dps({ destinatario, ibsCbs: IBS })]) {
      const r = await montarDps(e, V102);
      expect(r.ok ? [] : r.ocorrencias).toMatchObject([{ caminho: 'destinatario', code: 'campo_proibido' }]);
    }
  });

  test('padrão continua no 1.01; o 1.02 não existe antes de 08/12/2026', async () => {
    const r = await montarDps(dps(), { ambiente: 'producao', tempo: tempo() });
    expect(r.ok && r.valor).toMatchObject({ versaoLeiaute: '1.01', modulo: 'nfse/1.01-20260727' });
    const antes = montarDps(dps(), { ...V102, tempo: tempo('2026-12-07T10:00:00-03:00') });
    await expect(antes).rejects.toMatchObject({ code: 'pl_sem_vigencia' });
  });
});

test('chave do 1.02: as 4 últimas posições do código numérico aceitam letras', () => {
  const chave = `${SAO_PAULO}22${PRESTADOR}0000000000001261212345AB9Z7`;
  expect(lerChaveNfse(chave)).toMatchObject({ anoMes: '2612', cNum: '12345AB9Z', dv: '7' });
  const r = montarPedidoCancelamento(
    { chave, autor: { CNPJ: PRESTADOR }, cMotivo: '1', xMotivo: 'Erro na descrição do serviço' },
    { ambiente: 'homologacao', relogio: relogioFixo(AGORA), versaoLeiaute: '1.02' },
  );
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  expect(r.valor.xml).toContain('versao="1.02"');
  expect(validarRaiz(pedRegEventoElement, r.valor.xml)).toEqual([]);
  expect(() => lerChaveNfse(chave.replace('12345AB9Z', 'A2345AB9Z'))).toThrow();
});

describe('envio', () => {
  let c: Certs;
  const abertos: Cenario[] = [];
  beforeAll(async () => {
    c = await gerarCerts();
  }, 60_000);
  afterEach(async () => {
    for (const s of abertos.splice(0)) await s.close();
  });

  async function novo(): Promise<Cenario> {
    const s = await cenario(c);
    abertos.push(s);
    s.clock.avancar(Date.parse(AGORA) - s.clock.agora().getTime());
    return s;
  }

  async function assinada(
    entrada: DadosDps,
    versaoLeiaute: '1.01' | '1.02',
    ambiente = V102.ambiente,
  ): Promise<string> {
    const r = await montarDps(entrada, { ...V102, ambiente, versaoLeiaute });
    if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
    return assinarDps(r.valor, c.prestador.assinador);
  }

  test('DPS 1.02 vira NFS-e 1.02, é consultada, recuperada e cancelada', async () => {
    const s = await novo();
    const cliente = criarClienteNfse({ ...s.client.opcoes, versaoLeiaute: '1.02' });
    const xml = await assinada(dps({ ibsCbs: IBS }), '1.02');
    const v = exigirAutorizado(await cliente.autorizar(xml));
    expect(v.xml).toContain('versao="1.02"');
    expect(validarRaiz(NFSeElement, v.xml)).toEqual([]);
    expect(await conferirAssinatura(v.xml, { id: v.idDps, elemento: 'infDPS' })).toMatchObject({ ok: true });
    expect((await cliente.consultar(v.chaveAcesso))?.xml).toBe(v.xml);
    expect(await resolverEnvioSemResposta(s.client, xml)).toMatchObject({ acao: 'concluida' });
    const ev = exigirAutorizado(
      await cliente.cancelar({
        chave: v.chaveAcesso,
        autor: { CNPJ: PRESTADOR },
        cMotivo: '1',
        xMotivo: 'Erro na descrição do serviço',
      }),
    );
    expect(validarRaiz(eventoElement, ev.xml)).toEqual([]);
  });

  test('em produção, cada DPS vai ao endereço da própria versão, e a consulta da retomada também', async () => {
    const urls: string[] = [];
    const s = await novo();
    const cliente = criarClienteNfse({
      ...s.client.opcoes,
      ambiente: 'producao',
      versaoLeiaute: '1.02',
      transporte: {
        ...s.transport,
        enviar: (p) => {
          urls.push(p.url);
          return Promise.reject(new Error('sem rede'));
        },
      },
    });
    const antiga = await assinada(dps(), '1.01', 'producao');
    const nova = await assinada(dps(), '1.02', 'producao');
    await cliente.autorizar(antiga).catch(() => undefined);
    await cliente.autorizar(nova).catch(() => undefined);
    await resolverEnvioSemResposta(cliente, antiga).catch(() => undefined);
    await resolverEnvioSemResposta(cliente, nova).catch(() => undefined);
    const base = urls.map((u) => u.replace(/\/DPS.*$/, ''));
    expect(base).toEqual([
      'https://sefin.nfse.gov.br/SefinNacional/nfse',
      'https://sefin.nfse.gov.br/v2/nfse',
      'https://sefin.nfse.gov.br/SefinNacional/dps',
      'https://sefin.nfse.gov.br/v2/dps',
    ]);
  });

  test('o catálogo da rejeição é o da versão do documento enviado: DPS e evento', async () => {
    let codigo = 'E0855';
    const s = await novo();
    const cliente = criarClienteNfse({
      ...s.client.opcoes,
      transporte: {
        ...s.transport,
        enviar: () => {
          const corpo = new TextEncoder().encode(`{"erros":[{"Codigo":"${codigo}","Descricao":"da Sefin"}]}`);
          return Promise.resolve({
            status: 400,
            cabecalhos: {},
            corpo,
            tls: { protocolo: undefined, cifra: undefined, retomada: undefined, certificadoLocalCarregado: undefined },
            texto: () => new TextDecoder().decode(corpo),
          });
        },
      },
    });
    const catalogo = async (r: ReturnType<typeof cliente.autorizar> | ReturnType<typeof cliente.cancelar>) => {
      const d = await r;
      return d.tipo === 'recusado' ? `${d.xMotivo}: ${d.erros[0]?.catalogo?.mensagem}` : d.tipo;
    };
    const novoSentido = expect.stringMatching(/^da Sefin: É obrigatório declarar informações de IBS\/CBS/);
    const antigo = expect.stringMatching(/^da Sefin: .*EVENTO DE CANCELAMENTO/);
    expect(await catalogo(cliente.autorizar(await assinada(dps(), '1.02')))).toEqual(novoSentido);
    expect(await catalogo(cliente.autorizar(await assinada(dps(), '1.01')))).toEqual(antigo);
    const pedido = {
      chave: `${SAO_PAULO}22${PRESTADOR}${'1'.padStart(13, '0')}2609${'1'.padStart(9, '0')}7`,
      autor: { CNPJ: PRESTADOR },
      cMotivo: '1',
      xMotivo: 'Erro na descrição do serviço',
    } as const;
    expect(await catalogo(cliente.cancelar(pedido, { versaoLeiaute: '1.02' }))).toEqual(novoSentido);
    expect(await catalogo(cliente.cancelar(pedido, { versaoLeiaute: '1.01' }))).toEqual(antigo);
    // No 1.02, a E0860 é da DPS (cIndOp) e do evento (confirmação do prestador).
    codigo = 'E0860';
    expect(await catalogo(cliente.autorizar(await assinada(dps(), '1.02')))).toContain('cIndOp');
    expect(await catalogo(cliente.cancelar(pedido, { versaoLeiaute: '1.02' }))).toContain('CONFIRMAÇÃO DO PRESTADOR');
  });

  test('evento e consulta seguem a versão da nota informada na chamada, nos dois sentidos', async () => {
    const envios: { url: string; corpo: string }[] = [];
    const s = await novo();
    const criar = (versaoLeiaute: '1.01' | '1.02'): ReturnType<typeof criarClienteNfse> =>
      criarClienteNfse({
        ...s.client.opcoes,
        ambiente: 'producao',
        versaoLeiaute,
        transporte: {
          ...s.transport,
          enviar: (p) => {
            envios.push({ url: p.url, corpo: String(p.corpo ?? '') });
            return Promise.reject(new Error('sem rede'));
          },
        },
      });
    const comum = { autor: { CNPJ: PRESTADOR }, cMotivo: '1', xMotivo: 'Erro na descrição do serviço' } as const;
    // Chave com letras: só o schema do 1.02 a aceita.
    const nova = `${SAO_PAULO}22${PRESTADOR}0000000000001261212345AB9Z7`;
    const no101 = criar('1.01');
    await expect(no101.cancelar({ ...comum, chave: nova })).rejects.toThrow('pedido de cancelamento inválido');
    expect(envios).toEqual([]);
    const v102 = { versaoLeiaute: '1.02' } as const;
    await expect(no101.cancelar({ ...comum, chave: nova }, v102)).rejects.toThrow('sem rede');
    await expect(no101.solicitarAnaliseFiscal({ ...comum, chave: nova }, v102)).rejects.toThrow('sem rede');
    await expect(recuperarEventoRegistrado(no101, nova, '101101', 1, v102)).rejects.toThrow('sem rede');

    const antiga = `${SAO_PAULO}22${PRESTADOR}000000000000126121234567897`;
    const no102 = criar('1.02');
    const v101 = { versaoLeiaute: '1.01' } as const;
    await expect(no102.cancelar({ ...comum, chave: antiga }, v101)).rejects.toThrow('sem rede');
    await expect(no102.cancelar({ ...comum, chave: antiga })).rejects.toThrow('sem rede');
    expect(envios.map((e) => e.url.replace(/^https:\/\/sefin\.nfse\.gov\.br\/([^/]+)\/nfse\/[^/]+/, '$1'))).toEqual([
      'v2/eventos',
      'v2/eventos',
      'v2/eventos/101101/1',
      'SefinNacional/eventos',
      'v2/eventos',
    ]);
  });

  test('tomador sem nome: aceito no 1.02, recusado no 1.01', async () => {
    const entrada = dps({ tomador: { CNPJ: TOMADOR } });
    await xmlDe(entrada);
    expect((await montarDps(entrada, { ...V102, versaoLeiaute: '1.01' })).ok).toBe(false);
  });
});
