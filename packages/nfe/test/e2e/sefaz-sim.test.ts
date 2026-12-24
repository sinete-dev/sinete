/**
 * Ponta a ponta: o `@sinete/nfe` contra o `@sinete/sefaz-sim` pelo `@sinete/transport` real, em HTTPS com mTLS. A AC,
 * os e-CNPJ e o certificado do servidor são gerados na hora (nada vai para o repo). O cliente resolve os endpoints
 * pelos dados do transporte, como em produção; o `redirecionarParaSim` do simulador troca só a URL de cada pedido.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { contextoDeTempo, ErroDeTempoEsgotado, ErroDeValidacao, relogioFixo, relogioManual } from '@sinete/core';
import { validarRaiz } from '@sinete/schemas';
import { procEventoNFeElement } from '@sinete/schemas/nfe/evento-epec/PL_010d';
import type { CertificadoSintetico, SefazSim, SefazSimOpcoes } from '@sinete/sefaz-sim';
import { certificadoSintetico, criarSefazSim, iniciarServidorSefazSim, redirecionarParaSim } from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';
import { criarTransporte } from '@sinete/transport';
import { calcularDvChaveAcesso, calcularDvCnpj } from '@sinete/validators';
import type { ClienteNfe, ClienteNfeOpcoes, DadosNfe } from '../../src/index.ts';
import {
  assinarEpec,
  assinarNfe,
  carregarDatasetEmbarcado,
  criarClienteNfe,
  montarEpec,
  montarNfe,
  prazoConciliacaoEpec,
  prazoContingencia,
  recuperarEventoRegistrado,
  resolverEnvioSemResposta,
} from '../../src/index.ts';
import { CNPJ_DEST, CNPJ_EMIT, calculadoraFixa, EMISSAO, IE_SP, item, nota, opcoes } from '../helpers/nota.ts';

/** Transmissor terceiro (contabilidade): outra raiz de CNPJ. */
const CNPJ_TERCEIRO = `778889990001${calcularDvCnpj('778889990001')}`;

interface Certs {
  readonly ac: CertificadoSintetico;
  readonly servidor: CertificadoSintetico;
  readonly emitente: CertificadoSintetico;
  readonly destinatario: CertificadoSintetico;
  readonly terceiro: CertificadoSintetico;
}

let c: Certs;
const fechar: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const titular = (cnpj: string): Promise<CertificadoSintetico> =>
    certificadoSintetico({ relogio: clock, papel: 'titular', cnpj, emissor: ac });
  const [servidor, emitente, destinatario, terceiro] = await Promise.all([
    certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac }),
    titular(CNPJ_EMIT),
    titular(CNPJ_DEST),
    titular(CNPJ_TERCEIRO),
  ]);
  c = { ac, servidor, emitente, destinatario, terceiro };
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0)) await f();
});

afterAll(async () => {
  for (const f of fechar.splice(0)) await f();
});

interface Cenario {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  /** Caminhos pedidos ao simulador, na ordem (`/uf/ws/NFeAutorizacao4`...). */
  readonly caminhos: string[];
  readonly client: ClienteNfe;
  /** Outro cliente no mesmo simulador: canal TLS, assinatura e opções próprias. */
  cliente(o: {
    readonly canal: CertificadoSintetico;
    readonly assinante?: CertificadoSintetico;
    readonly opcoes?: Partial<ClienteNfeOpcoes>;
    readonly timeoutMs?: number;
  }): ClienteNfe;
  /** Monta e assina uma NF-e no relógio do cenário. */
  emitir(extra?: Partial<DadosNfe>, assinante?: CertificadoSintetico): Promise<{ chave: string; xml: string }>;
}

const DEST_CNPJ: NonNullable<DadosNfe['destinatario']> = {
  CNPJ: CNPJ_DEST,
  xNome: 'DESTINATARIO SINTETICO LTDA',
  indIEDest: '9',
  endereco: {
    xLgr: 'AVENIDA FICTICIA',
    nro: '1',
    xBairro: 'BAIRRO',
    cMun: '3550308',
    xMun: 'SAO PAULO',
    UF: 'SP',
  },
};

async function cenario(simOptions: Partial<SefazSimOpcoes> = {}): Promise<Cenario> {
  const clock = relogioManual(EMISSAO);
  const sim = criarSefazSim({
    relogio: clock,
    uf: 'SP',
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
    ...simOptions,
  });
  const server = await iniciarServidorSefazSim(sim, { certificado: c.servidor.pem, chave: c.servidor.chavePem });
  const caminhos: string[] = [];
  const transports: Transporte[] = [];
  fechar.push(async () => {
    for (const t of transports) await t.fechar();
    await server.fechar();
  });

  const cliente: Cenario['cliente'] = (o) => {
    // O transporte real, com o certificado do canal; o gravador só anota o caminho que chegou ao simulador.
    const real = criarTransporte({
      identidade: o.canal.identidadeTls,
      acsAdicionais: [c.ac.pem],
      timeoutMs: o.timeoutMs ?? 10_000,
    });
    const gravador: Transporte = {
      capacidades: real.capacidades,
      enviar: (r) => {
        caminhos.push(new URL(r.url).pathname);
        return real.enviar(r);
      },
      fechar: () => real.fechar(),
    };
    const transport = redirecionarParaSim(gravador, server.urlBase);
    transports.push(transport);
    return criarClienteNfe({
      transporte: transport,
      assinador: (o.assinante ?? o.canal).assinador,
      ambiente: 'homologacao',
      uf: 'SP',
      relogio: clock,
      // A espera entre consultas do recibo avança o relógio injetado, sem dormir.
      esperar: async (ms) => clock.avancar(ms),
      ...(o.timeoutMs === undefined ? {} : { timeoutMs: o.timeoutMs }),
      ...o.opcoes,
    });
  };

  const emitir: Cenario['emitir'] = async (extra = {}, assinante = c.emitente) => {
    const r = await montarNfe(
      nota({ destinatario: DEST_CNPJ, ...extra }),
      opcoes({ tempo: contextoDeTempo({ emissao: clock }) }),
    );
    if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
    return { chave: r.valor.chave, xml: await assinarNfe(r.valor, assinante.assinador) };
  };

  const client = cliente({ canal: c.emitente, opcoes: { autor: { CNPJ: CNPJ_EMIT } } });
  return { clock, sim, caminhos, client, cliente, emitir };
}

describe('NF-e contra a SEFAZ simulada, HTTPS com mTLS', () => {
  test('status do serviço', async () => {
    const { client, caminhos } = await cenario();
    const r = await client.statusServico();
    expect(r.tipo).toBe('autorizado');
    if (r.tipo === 'autorizado') expect(r.valor.cUF).toBe('35');
    expect(caminhos).toEqual(['/uf/ws/NFeStatusServico4']);
  });

  test('status do serviço da NFC-e: o autorizador do modelo 65', async () => {
    const { client, sim } = await cenario();
    expect((await client.statusServico({ mod: '65' })).tipo).toBe('autorizado');
    sim.definirParalisacao('108');
    expect((await client.statusServico({ mod: '65' })).cStat).toBe('108');
  });

  test('montagem, assinatura e autorização síncrona; consulta confirma o digVal', async () => {
    const { client, emitir, sim } = await cenario();
    const nfe = await emitir({ nNF: 1 });
    const r = await client.autorizar(nfe.xml);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);
    if (r.tipo !== 'autorizado') throw new Error('não autorizou');
    expect(r.valor.nProt).toBe(sim.inspecao.nfe(nfe.chave)?.nProt as string);
    // O nfeProc leva a NF-e assinada byte a byte.
    expect(r.valor.nfeProc).toContain(nfe.xml);
    const consulta = await client.consultar(nfe.chave, nfe.xml);
    expect(consulta.tipo).toBe('autorizado');
    if (consulta.tipo === 'autorizado') {
      expect(consulta.valor.situacao).toBe('autorizada');
      expect(consulta.valor.digValConfere).toBe(true);
    }
  });

  test('contribuinte exclusivo do IBS/CBS (NT 2026.007): NF-e sem IE autorizada na SVRS, 166 na SEFAZ-SP', async () => {
    const semIe = async (clock: RelogioManual, nNF: number): Promise<{ chave: string; xml: string }> => {
      const base = nota({ destinatario: DEST_CNPJ, nNF });
      const { IE: _, ...emitente } = base.emitente;
      const it = item();
      const r = await montarNfe(
        {
          ...base,
          emitente: emitente as DadosNfe['emitente'],
          itens: [
            {
              ...it,
              impostos: {
                pis: it.impostos.pis,
                cofins: it.impostos.cofins,
                ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } },
              },
            } as DadosNfe['itens'][number],
          ],
        },
        opcoes({ tempo: contextoDeTempo({ emissao: clock }), ibsCbs: calculadoraFixa }),
      );
      if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
      return { chave: r.valor.chave, xml: await assinarNfe(r.valor, c.emitente.assinador) };
    };
    // SC é atendida pela SVRS: o cliente manda a NF-e sem IE à SVRS e o simulador a autoriza.
    const svrs = await cenario({ uf: 'SC', cadastro: [] });
    const nfe = await semIe(svrs.clock, 60);
    const r = await svrs.client.autorizar(nfe.xml);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);
    if (r.tipo !== 'autorizado') throw new Error('não autorizou');
    expect(r.valor.nProt).toBe(svrs.sim.inspecao.nfe(nfe.chave)?.nProt as string);
    const consulta = await svrs.client.consultar(nfe.chave, nfe.xml);
    expect([consulta.tipo, consulta.cStat]).toEqual(['autorizado', '100']);
    // SP tem autorizador próprio: a mesma nota é recusada com 166, nunca 229.
    const sp = await cenario();
    expect((await sp.client.autorizar((await semIe(sp.clock, 61)).xml)).cStat).toBe('166');
  });

  test('NF-e com DANFE Simplificado Tipo 2 (tpImp 6): o infNFeSupl vai e volta no nfeProc, autorizada', async () => {
    const { client, emitir } = await cenario();
    const nfe = await emitir({ nNF: 50, tpImp: '6', indFinal: '1', indPres: '1' });
    const supl = /<infNFeSupl>.*<\/infNFeSupl>/.exec(nfe.xml)?.[0];
    expect(supl).toContain(`?p=${nfe.chave}|3|2</qrCode>`);
    const r = await client.autorizar(nfe.xml);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);
    if (r.tipo === 'autorizado') expect(r.valor.nfeProc).toContain(nfe.xml);
  });

  test('autorização assíncrona: recibo pendente (105) e consulta até o lote ser processado', async () => {
    const { client, emitir, caminhos } = await cenario({ atrasoProcessamentoMs: 3000 });
    const nfe = await emitir({ nNF: 2 });
    const pendente = await client.autorizar(nfe.xml, { sincrono: false });
    expect([pendente.tipo, pendente.cStat]).toEqual(['pendente', '103']);
    if (pendente.tipo !== 'pendente') throw new Error('sem recibo');
    const nRec = pendente.referencia as string;
    expect((await client.consultarRecibo(nRec, nfe.xml)).cStat).toBe('105');
    const r = await client.aguardarRecibo(nRec, nfe.xml, { esperaMinimaMs: 1000, multiplicador: 2 });
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);
    if (r.tipo === 'autorizado') expect(r.valor.nfeProc).toContain(nfe.xml);
    expect(caminhos.filter((p) => p === '/uf/ws/NFeRetAutorizacao4').length).toBeGreaterThanOrEqual(3);
  });

  test('processou e não respondeu: timeout, reenvio com 204 e 539 resolvidos pela consulta protocolo', async () => {
    const cen = await cenario();
    const nfe = await cen.emitir({ nNF: 3 });
    cen.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'NFeAutorizacao' });
    const apressado = cen.cliente({ canal: c.emitente, timeoutMs: 400 });
    expect(await apressado.autorizar(nfe.xml).catch((e: unknown) => e)).toBeInstanceOf(ErroDeTempoEsgotado);
    expect(cen.sim.inspecao.nfe(nfe.chave)?.situacao).toBe('autorizada');

    // Sem resposta: a consulta recupera o protocolo e monta o nfeProc com os bytes gravados.
    const semResposta = await resolverEnvioSemResposta(cen.client, nfe.xml);
    expect(semResposta.acao).toBe('concluida');
    if (semResposta.acao === 'concluida') {
      expect(semResposta.resultado.tipo).toBe('autorizado');
      if (semResposta.resultado.tipo === 'autorizado') expect(semResposta.resultado.valor.nfeProc).toContain(nfe.xml);
    }

    // Reenvio dos mesmos bytes: 204; o resolvedor conclui pela consulta.
    const dup = await cen.client.autorizar(nfe.xml);
    expect([dup.tipo, dup.cStat]).toEqual(['recusado', '204']);
    const r204 = await resolverEnvioSemResposta(cen.client, nfe.xml, dup);
    expect(r204.acao).toBe('concluida');

    // Nota remontada com outro cNF para o mesmo número: 539 com a chave autorizada, e a local deve ser descartada.
    const regerada = await cen.emitir({ nNF: 3, cNF: '87654321' });
    expect(regerada.chave).not.toBe(nfe.chave);
    const r539 = await cen.client.autorizar(regerada.xml);
    expect([r539.tipo, r539.cStat]).toEqual(['recusado', '539']);
    const divergente = await resolverEnvioSemResposta(cen.client, regerada.xml, r539);
    expect(divergente).toMatchObject({ acao: 'divergente', chNFe: nfe.chave });

    // Chave que nunca chegou: 217 na consulta, reenviar os mesmos bytes.
    const inedita = await cen.emitir({ nNF: 4 });
    expect(await resolverEnvioSemResposta(cen.client, inedita.xml)).toEqual({
      acao: 'reenviar',
      nfeAssinada: inedita.xml,
    });
  });

  test('CC-e com sequência 1 e 2, repetição rejeitada (573); cancelamento e consulta 101', async () => {
    const { client, emitir, clock } = await cenario();
    const nfe = await emitir({ nNF: 5 });
    const aut = await client.autorizar(nfe.xml);
    if (aut.tipo !== 'autorizado') throw new Error('não autorizou');
    clock.avancar(60_000);
    for (const nSeqEvento of [1, 2]) {
      const r = await client.cartaCorrecao({
        chave: nfe.chave,
        xCorrecao: `CORRECAO NUMERO ${nSeqEvento}`,
        nSeqEvento,
      });
      expect([r.tipo, r.cStat]).toEqual(['autorizado', '135']);
      if (r.tipo === 'autorizado') {
        expect(r.valor.nSeqEvento).toBe(String(nSeqEvento));
        expect(r.valor.procEventoNFe).toContain('<procEventoNFe');
      }
    }
    const repetida = await client.cartaCorrecao({ chave: nfe.chave, xCorrecao: 'CORRECAO REPETIDA', nSeqEvento: 1 });
    expect([repetida.tipo, repetida.cStat]).toEqual(['recusado', '573']);

    const canc = await client.cancelar({
      chave: nfe.chave,
      nProt: aut.valor.nProt as string,
      xJust: 'Cancelamento por erro na digitacao do pedido',
    });
    expect([canc.tipo, canc.cStat]).toEqual(['autorizado', '135']);
    const consulta = await client.consultar(nfe.chave, nfe.xml);
    expect(consulta.cStat).toBe('101');
    if (consulta.tipo === 'autorizado') {
      expect(consulta.valor.situacao).toBe('cancelada');
      expect(consulta.valor.eventos.length).toBeGreaterThanOrEqual(1);
    }
  });

  test('destinatário: resumo na distribuição, ciência no AN e a NF-e completa depois', async () => {
    const cen = await cenario();
    const nfe = await cen.emitir({ nNF: 6 });
    expect((await cen.client.autorizar(nfe.xml)).tipo).toBe('autorizado');
    const dest = cen.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });

    const antes = await dest.distribuicaoDFe({ ultNSU: 0 });
    if (antes.tipo !== 'autorizado') throw new Error(`distribuição ${antes.cStat}`);
    const resumo = antes.valor.documentos.find((d) => d.tipo === 'resNFe');
    expect(resumo?.resNFe?.chNFe).toBe(nfe.chave);
    expect(antes.valor.documentos.some((d) => d.tipo === 'procNFe')).toBe(false);

    const ciencia = await dest.manifestar({ chave: nfe.chave, tipo: 'ciencia' });
    expect([ciencia.tipo, ciencia.cStat]).toEqual(['autorizado', '135']);
    expect(cen.caminhos).toContain('/an/ws/NFeRecepcaoEvento4');

    const depois = await dest.distribuicaoDFe({ ultNSU: antes.valor.ultNSU });
    if (depois.tipo !== 'autorizado') throw new Error(`distribuição ${depois.cStat}`);
    const proc = depois.valor.documentos.find((d) => d.tipo === 'procNFe');
    expect(proc?.xml).toContain(nfe.xml);
    const porChave = await dest.distribuicaoDFe({ chNFe: nfe.chave });
    if (porChave.tipo !== 'autorizado') throw new Error(`consChNFe ${porChave.cStat}`);
    expect(porChave.valor.documentos.map((d) => d.tipo)).toEqual(['procNFe']);
    expect(cen.caminhos.filter((p) => p === '/an/ws/NFeDistribuicaoDFe')).toHaveLength(3);
  });

  test('inutilização com CNPJ homologada (e 563 ao repetir); com CPF recusada antes de enviar', async () => {
    const { client, caminhos } = await cenario();
    const pedido = { ano: 2026, serie: 1, nNFIni: 50, nNFFin: 52, xJust: 'Numeracao pulada por falha no sistema' };
    const r = await client.inutilizar(pedido);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '102']);
    if (r.tipo === 'autorizado') expect(r.valor.procInutNFe).toContain('<ProcInutNFe');
    const repetida = await client.inutilizar(pedido);
    expect([repetida.tipo, repetida.cStat]).toEqual(['recusado', '563']);
    // I07: o 563 traz o protocolo da inutilização que valeu, o único caminho depois de uma resposta perdida.
    if (r.tipo === 'autorizado' && repetida.tipo === 'recusado') {
      expect(repetida.anterior?.nProt).toBe(r.valor.nProt);
      expect(r.valor.nProt).toBeDefined();
    }
    const outra = await client.inutilizar({ ...pedido, nNFIni: 60, nNFFin: 61 });
    if (outra.tipo !== 'autorizado') throw new Error(`outra faixa ${outra.cStat}`);
    const outraDeNovo = await client.inutilizar({ ...pedido, nNFIni: 60, nNFFin: 61 });
    expect(outraDeNovo.tipo === 'recusado' ? outraDeNovo.anterior?.nProt : undefined).toBe(outra.valor.nProt);
    expect(outra.valor.nProt).not.toBe(r.tipo === 'autorizado' ? r.valor.nProt : undefined);
    const sobreposta = await client.inutilizar({ ...pedido, nNFIni: 51, nNFFin: 55 });
    expect([sobreposta.tipo, sobreposta.cStat]).toEqual(['recusado', '256']);
    expect('anterior' in sobreposta).toBe(false);
    const enviados = caminhos.length;
    // NT 2018.001 v1.10, item 6.1: o controle de inutilização não se aplica ao emitente pessoa física.
    const cpf = await client
      .inutilizar({ ...pedido, serie: 920, autor: { CPF: '11144477735' } })
      .catch((e: unknown) => e);
    expect(cpf).toBeInstanceOf(ErroDeValidacao);
    expect(caminhos).toHaveLength(enviados);
  });

  test('consulta cadastro', async () => {
    const { client } = await cenario();
    const r = await client.consultarCadastro({ uf: 'SP', CNPJ: CNPJ_EMIT });
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '111']);
    if (r.tipo === 'autorizado') expect(r.valor.infCad[0]?.IE).toBe(IE_SP);
    expect((await client.consultarCadastro({ uf: 'SP', CNPJ: CNPJ_DEST })).cStat).toBe('259');
  });

  test('contingência SVC: a UF responde 108 e a NF-e tpEmis 6 é autorizada no SVC-AN', async () => {
    const cen = await cenario();
    cen.sim.definirContingencia('SVC-AN');
    expect((await cen.client.statusServico()).cStat).toBe('108');
    const svc = cen.cliente({ canal: c.emitente, opcoes: { contingencia: 'svc' } });
    expect((await svc.statusServico()).cStat).toBe('107');
    const nfe = await cen.emitir({
      nNF: 7,
      contingencia: {
        tpEmis: '6',
        dhCont: cen.clock.agora(),
        xJust: 'SEFAZ de origem fora do ar no momento da emissao',
      },
    });
    const r = await svc.autorizar(nfe.xml);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);
    expect(cen.caminhos).toContain('/svc/ws/NFeAutorizacao4');
    const consulta = await svc.consultar(nfe.chave, nfe.xml);
    expect(consulta.tipo).toBe('autorizado');
    expect(cen.caminhos.at(-1)).toBe('/svc/ws/NFeConsultaProtocolo4');
  });

  test('transmissor terceiro: canal de outro CNPJ com assinatura do emitente é aceito; assinatura de outra raiz é 213', async () => {
    const cen = await cenario();
    const contabilidade = cen.cliente({ canal: c.terceiro });
    const nfe = await cen.emitir({ nNF: 8 });
    const r = await contabilidade.autorizar(nfe.xml);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '100']);

    const assinadaPeloTerceiro = await cen.emitir({ nNF: 9 }, c.terceiro);
    const r213 = await contabilidade.autorizar(assinadaPeloTerceiro.xml);
    expect([r213.tipo, r213.cStat]).toEqual(['recusado', '213']);
    // Rejeição enriquecida pelo @sinete/rejeicoes: causa, correção e a regra de origem.
    if (r213.tipo === 'recusado') {
      expect(r213.dica?.fonte).toContain('F03');
      expect(r213.dica?.comoCorrigir).toContain('e-CNPJ');
    }
  });
});

test('FS-DA (tpEmis 5): impressa com a UF parada, a mesma nota é autorizada depois, dentro do prazo', async () => {
  const k = await cenario();
  k.sim.definirParalisacao('108');
  const emissao = k.clock.agora();
  const n = await k.emitir({ contingencia: { tpEmis: '5', dhCont: emissao, xJust: 'SEFAZ da UF sem resposta' } });
  expect((await k.client.autorizar(n.xml)).cStat).toBe('108');
  k.sim.definirParalisacao(undefined);
  k.clock.avancar(prazoContingencia(emissao).getTime() - emissao.getTime());
  expect(prazoContingencia(emissao).getTime() - emissao.getTime()).toBe(168 * 3_600_000);
  const r = await k.client.autorizar(n.xml);
  expect(r.cStat).toBe('100');
  expect(r.tipo === 'autorizado' && r.valor.nfeProc?.includes(n.xml)).toBe(true);
});

describe('EPEC no Ambiente Nacional e a NF-e dele na UF (NT 2014.001)', () => {
  const HORA = 3_600_000;
  type C = Cenario;
  /** NF-e com `tpEmis` 4 e o EPEC dela, os dois assinados. */
  async function comEpec(k: C, extra: Partial<DadosNfe> = {}): Promise<{ chave: string; xml: string; epec: string }> {
    const nfe = await k.emitir({
      ...extra,
      contingencia: { tpEmis: '4', dhCont: k.clock.agora(), xJust: 'SEFAZ da UF sem resposta' },
    });
    const r = montarEpec(nfe.xml, { relogio: k.clock });
    if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
    return { ...nfe, epec: await assinarEpec(r.valor, c.emitente.assinador) };
  }

  test('com a UF parada, registra o EPEC; quando ela volta, a mesma nota é autorizada e concilia', async () => {
    const k = await cenario();
    k.sim.definirParalisacao('108');
    const n = await comEpec(k, { nNF: 1 });
    expect((await k.client.autorizar(n.xml)).cStat).toBe('108');
    k.caminhos.length = 0;
    const r = await k.client.registrarEpec(n.epec);
    expect([r.tipo, r.cStat]).toEqual(['autorizado', '136']);
    if (r.tipo !== 'autorizado') throw new Error('não registrou');
    expect(k.caminhos).toEqual(['/an/ws/NFeRecepcaoEvento4']);
    expect(r.valor).toMatchObject({ chNFe: n.chave, tpEvento: '110140', nSeqEvento: '1' });
    expect(r.valor.procEventoNFe).toContain(n.epec);
    expect(validarRaiz(procEventoNFeElement, r.valor.procEventoNFe)).toEqual([]);

    k.sim.definirParalisacao(undefined);
    const so = await k.client.consultar(n.chave, n.xml);
    expect([so.tipo, so.cStat, so.tipo === 'recusado' && so.eventos?.length]).toEqual(['recusado', '124', 1]);
    const rec = await recuperarEventoRegistrado(k.client, n.chave, '110140');
    expect(rec.registrado && rec.evento.nProt).toBe(r.valor.nProt as string);
    expect(await resolverEnvioSemResposta(k.client, n.xml)).toEqual({ acao: 'reenviar', nfeAssinada: n.xml });

    expect((await k.client.autorizar(n.xml)).cStat).toBe('100');
    const depois = await k.client.consultar(n.chave, n.xml);
    expect(depois.tipo === 'autorizado' && [depois.valor.situacao, depois.valor.eventos.length]).toEqual([
      'autorizada',
      1,
    ]);
    // Conciliado: passado o prazo, o emitente continua podendo registrar.
    k.clock.avancar(200 * HORA);
    expect((await k.client.registrarEpec((await comEpec(k, { nNF: 2 })).epec)).cStat).toBe('136');
  });

  test('a nota diferente do EPEC é recusada: 692, 691, 467 e, sem EPEC, 468', async () => {
    const k = await cenario();
    const n = await comEpec(k, { nNF: 1 });
    expect((await k.client.autorizar(n.xml)).cStat).toBe('468');
    await k.client.registrarEpec(n.epec);
    const normal = await k.client.autorizar((await k.emitir({ nNF: 1 })).xml);
    expect([normal.cStat, normal.xMotivo.includes(n.chave)]).toEqual(['692', true]);
    expect(normal.tipo === 'recusado' && normal.dica?.comoCorrigir).toContain('tpEmis 4');
    const outra = await k.client.autorizar((await comEpec(k, { nNF: 1, cNF: '87654321' })).xml);
    expect([outra.cStat, outra.xMotivo.includes(n.chave)]).toEqual(['691', true]);
    const m = await comEpec(k, { nNF: 2, cNF: '11223344' });
    await k.client.registrarEpec(m.epec);
    const valor = await comEpec(k, {
      nNF: 2,
      cNF: '11223344',
      itens: [item({ produto: { ...item().produto, qCom: '11' } })],
    });
    expect(valor.chave).toBe(m.chave);
    const div = await k.client.autorizar(valor.xml);
    expect([div.cStat, div.xMotivo.includes('vNF')]).toEqual(['467', true]);
    expect(
      (await k.client.inutilizar({ ano: 2026, serie: 1, nNFIni: 1, nNFFin: 3, xJust: 'numeração pulada' })).cStat,
    ).toBe('241');
  });

  test('registro repetido e número já usado: 573, 485 e 661', async () => {
    const k = await cenario();
    const n = await comEpec(k, { nNF: 1 });
    await k.client.registrarEpec(n.epec);
    expect((await k.client.registrarEpec(n.epec)).cStat).toBe('573');
    expect((await k.client.registrarEpec((await comEpec(k, { nNF: 1, cNF: '87654321' })).epec)).cStat).toBe('485');
    await k.client.autorizar((await k.emitir({ nNF: 5 })).xml);
    expect((await k.client.registrarEpec((await comEpec(k, { nNF: 5 })).epec)).cStat).toBe('661');
  });

  test('EPEC sem nota há mais de 168 horas bloqueia o emitente, com as chaves pendentes', async () => {
    const k = await cenario();
    const n = await comEpec(k, { nNF: 1 });
    const r = await k.client.registrarEpec(n.epec);
    if (r.tipo !== 'autorizado') throw new Error('não registrou');
    const registro = relogioFixo(r.valor.dhRegEvento).agora();
    k.clock.avancar(prazoConciliacaoEpec(registro).getTime() - k.clock.agora().getTime());
    const m = await comEpec(k, { nNF: 2 });
    expect((await k.client.registrarEpec(m.epec)).cStat).toBe('136');
    k.clock.avancar(1000);
    const b = await k.client.registrarEpec((await comEpec(k, { nNF: 3 })).epec);
    expect(b).toMatchObject({ tipo: 'recusado', cStat: '142', pendentes: [n.chave, m.chave] });
    await k.client.autorizar(n.xml);
    expect((await k.client.registrarEpec((await comEpec(k, { nNF: 3 })).epec)).cStat).toBe('136');
  });

  test('recusa antes de enviar: outro evento, outro ambiente e EPEC sem assinatura', async () => {
    const k = await cenario();
    const n = await comEpec(k);
    const producao = k.cliente({ canal: c.emitente, opcoes: { ambiente: 'producao' } });
    await expect(producao.registrarEpec(n.epec)).rejects.toThrow('ambiente producao');
    await expect(k.client.registrarEpec(n.epec.replaceAll('110140', '110111'))).rejects.toThrow('não é um EPEC');
    await expect(k.client.registrarEpec(n.epec.replace(/<Signature.*<\/Signature>/, ''))).rejects.toThrow('assinatura');
    expect(k.caminhos).toEqual([]);
  });
});

describe('solicitação de crédito presumido (211110, NT 2026.011)', () => {
  const ITEM = {
    nItem: 1,
    cCredPres: '01',
    vBCCredPres: '1000',
    gIBSCredPres: { pCredPres: '1.5' },
    gCBSCredPres: { pCredPres: '2.25' },
  };

  test('destinatário da nota do fornecedor: valores calculados e registro na SVRS', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    expect((await s.client.autorizar(xml)).tipo).toBe('autorizado');
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    s.caminhos.length = 0;
    const r = await dest.solicitarCreditoPresumido({
      chave,
      tpAutor: '2',
      itens: [ITEM, { nItem: 2, cCredPres: '8', vBCCredPres: '33.33', gIBSCredPres: { pCredPres: '10' } }],
    });
    expect(r).toMatchObject({ tipo: 'autorizado', cStat: '135' });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    const proc = r.valor.procEventoNFe;
    expect(proc).toContain(`<cOrgao>35</cOrgao><tpAmb>2</tpAmb><CNPJ>${CNPJ_DEST}</CNPJ>`);
    expect(proc).toContain('<descEvento>Solicitação de Apropriação de crédito presumido</descEvento>');
    expect(proc).toContain('<cOrgaoAutor>35</cOrgaoAutor><tpAutor>2</tpAutor>');
    expect(proc).toContain(
      '<gCredPresOper nItem="1"><vBCCredPres>1000.00</vBCCredPres><cCredPres>01</cCredPres>' +
        '<gIBSCredPres><pCredPres>1.50</pCredPres><vCredPres>15.00</vCredPres></gIBSCredPres>' +
        '<gCBSCredPres><pCredPres>2.25</pCredPres><vCredPres>22.50</vCredPres></gCBSCredPres></gCredPresOper>',
    );
    expect(proc).toContain(
      '<cCredPres>08</cCredPres><gIBSCredPres><pCredPres>10.00</pCredPres><vCredPres>3.33</vCredPres>',
    );
    // Evento incremental: o mesmo número é duplicidade, e o seguinte é outra solicitação.
    expect((await dest.solicitarCreditoPresumido({ chave, tpAutor: '2', itens: [ITEM] })).cStat).toBe('573');
    expect((await dest.solicitarCreditoPresumido({ chave, tpAutor: '2', itens: [ITEM], nSeqEvento: 2 })).cStat).toBe(
      '135',
    );
    // A consulta da chave não traz este tipo de evento.
    expect((await recuperarEventoRegistrado(dest, chave, '211110', 2)).registrado).toBe(false);
  });

  test('vai ao endereço da SVRS, e a UF do autor pode ser informada', async () => {
    const urls: string[] = [];
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    const real = s.cliente({ canal: c.destinatario }).opcoes.transporte;
    const dest = criarClienteNfe({
      ...s.cliente({ canal: c.destinatario }).opcoes,
      transporte: { ...real, enviar: (r) => (urls.push(r.url), real.enviar(r)) },
    });
    const r = await dest.solicitarCreditoPresumido({
      chave,
      tpAutor: '2',
      itens: [ITEM],
      autor: { CNPJ: CNPJ_DEST },
      ufAutor: 'MT',
      cOrgao: '92',
    });
    expect(urls).toEqual(['https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx']);
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    expect(r.valor.procEventoNFe).toContain('<cOrgao>92</cOrgao>');
    expect(r.valor.procEventoNFe).toContain('<cOrgaoAutor>51</cOrgaoAutor>');
    // Fuso de quem solicita: Mato Grosso.
    expect(r.valor.procEventoNFe).toMatch(/<dhEvento>[^<]+-04:00<\/dhEvento>/);
  });

  test('autor trocado: 1347, 574 antes do envio e 575', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    expect((await s.client.solicitarCreditoPresumido({ chave, tpAutor: '1', itens: [ITEM] })).cStat).toBe('1347');
    const terceiro = s.cliente({ canal: c.terceiro, opcoes: { autor: { CNPJ: CNPJ_TERCEIRO } } });
    expect((await terceiro.solicitarCreditoPresumido({ chave, tpAutor: '2', itens: [ITEM] })).cStat).toBe('575');
    await expect(
      terceiro.solicitarCreditoPresumido({ chave, tpAutor: '1', itens: [ITEM], autor: { CNPJ: CNPJ_TERCEIRO } }),
    ).rejects.toThrow('o autor do evento não é o emitente');
  });

  test('nota de entrada: quem solicita é o emitente', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir({ tpNF: '0' });
    expect((await s.client.autorizar(xml)).tipo).toBe('autorizado');
    expect((await s.client.solicitarCreditoPresumido({ chave, tpAutor: '1', itens: [ITEM] })).cStat).toBe('135');
  });

  test('pedido inválido: junta as ocorrências e não envia', async () => {
    const s = await cenario();
    const emitida = (await s.emitir()).chave;
    // Em 2029 os códigos da tabela já valem para os dois tributos.
    const base = `${emitida.slice(0, 2)}2901${emitida.slice(6, 43)}`;
    const chave = base + calcularDvChaveAcesso(base);
    const dataset = await carregarDatasetEmbarcado();
    const falhas = async (
      itens: Parameters<ClienteNfe['solicitarCreditoPresumido']>[0]['itens'],
      comTabela = true,
      daNota = chave,
    ): Promise<string[]> => {
      try {
        const tabela = comTabela ? { dataset } : {};
        await s.client.solicitarCreditoPresumido({ chave: daNota, tpAutor: '2', itens, ...tabela });
      } catch (e) {
        if (e instanceof ErroDeValidacao) return e.ocorrencias.map((o) => `${o.caminho} ${o.code}`);
        throw e;
      }
      throw new Error('deveria recusar');
    };
    s.caminhos.length = 0;
    expect(await falhas([])).toEqual(['itens itens_limite']);
    expect(await falhas([{ nItem: 0, cCredPres: 'A', vBCCredPres: '1,5' }], false)).toEqual([
      'itens[0].nItem campo_invalido',
      'itens[0].cCredPres campo_invalido',
      'itens[0].vBCCredPres decimal_invalido',
      'itens[0] campo_obrigatorio',
    ]);
    expect(await falhas([ITEM, ITEM])).toEqual(['itens[1].nItem campo_invalido']);
    expect(await falhas([{ ...ITEM, cCredPres: '99' }])).toEqual(['itens[0].cCredPres campo_invalido']);
    // O 04 só vai na própria nota (tabela cCredPres).
    expect(await falhas([{ ...ITEM, cCredPres: '04' }])).toEqual(['itens[0].cCredPres combinacao_invalida']);
    // O 02 é do frete: CT-e e NFS-e.
    expect(await falhas([{ ...ITEM, cCredPres: '02' }])).toEqual(['itens[0].cCredPres combinacao_invalida']);
    expect(await falhas([{ ...ITEM, cCredPres: '08' }])).toEqual(['itens[0].gCBSCredPres grupo_vedado']);
    // Em 2026 o código 01 ainda não vale para nenhum dos dois.
    expect(await falhas([ITEM], true, emitida)).toEqual(['itens[0].cCredPres combinacao_invalida']);
    expect(s.caminhos).toEqual([]);
    // Sem problema na tabela, o pedido vai.
    await s.client.solicitarCreditoPresumido({ chave, tpAutor: '2', itens: [ITEM], dataset });
    expect(s.caminhos).toHaveLength(1);
  });
});

describe('imobilização de item (211130) e cancelamento de evento (110001), NT 2026.011', () => {
  const ITEM = { nItem: 1, vIBS: '1', vCBS: '9.5', qImobilizado: '0.5', uImobilizado: 'UN' };

  async function comprada(): Promise<{ s: Cenario; chave: string; dest: ClienteNfe }> {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    expect((await s.client.autorizar(xml)).tipo).toBe('autorizado');
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    return { s, chave, dest };
  }

  test('registra, cancela pelo número e pelo protocolo, e o segundo cancelamento é duplicidade', async () => {
    const { chave, dest } = await comprada();
    const um = await dest.informarImobilizacao({ chave, itens: [ITEM] });
    const dois = await dest.informarImobilizacao({ chave, itens: [ITEM], nSeqEvento: 2 });
    if (um.tipo !== 'autorizado' || dois.tipo !== 'autorizado') throw new Error(`${um.xMotivo} ${dois.xMotivo}`);
    expect(um.valor.procEventoNFe).toContain(
      '<descEvento>Imobilização de Item</descEvento><cOrgaoAutor>35</cOrgaoAutor><tpAutor>2</tpAutor>',
    );
    expect(um.valor.procEventoNFe).toContain(
      '<gImobilizacao nItem="1"><vIBS>1.00</vIBS><vCBS>9.50</vCBS><gControleEstoque>' +
        '<qImobilizado>0.5000</qImobilizado><uImobilizado>UN</uImobilizado></gControleEstoque></gImobilizacao>',
    );
    const alvo = { chave, tpEvento: '211130', nSeqEvento: 2 } as const;
    const nProt = dois.valor.nProt as string;
    expect((await dest.cancelarEvento({ ...alvo, nProt: um.valor.nProt as string })).cStat).toBe('460');
    expect((await dest.cancelarEvento({ ...alvo, nProt, ufAutor: 'MT' })).cStat).toBe('1178');
    expect((await dest.cancelarEvento({ ...alvo, nSeqEvento: 3, nProt })).cStat).toBe('459');
    expect((await dest.cancelarEvento({ ...alvo, tpEvento: '211124', nProt })).cStat).toBe('459');
    const r = await dest.cancelarEvento({ ...alvo, nProt });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    expect(r.valor.nSeqEvento).toBe('2');
    expect(r.valor.procEventoNFe).toContain(`<tpEventoAut>211130</tpEventoAut><nProtEvento>${nProt}</nProtEvento>`);
    expect((await dest.cancelarEvento({ ...alvo, nProt })).cStat).toBe('573');
  });

  test('aoAssinar recebe o evento antes do envio, e se lançar nada é enviado', async () => {
    const { s, chave, dest } = await comprada();
    s.caminhos.length = 0;
    const guardados: string[] = [];
    const aoAssinar = async (xml: string): Promise<void> => {
      await Promise.resolve();
      expect(s.caminhos).toEqual([]);
      guardados.push(xml);
    };
    const r = await dest.informarImobilizacao({ chave, itens: [ITEM], aoAssinar });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    expect(guardados).toHaveLength(1);
    expect(r.valor.procEventoNFe).toContain(guardados[0] as string);
    s.caminhos.length = 0;
    const falha = (): never => {
      throw new Error('sem disco');
    };
    await expect(dest.informarImobilizacao({ chave, itens: [ITEM], nSeqEvento: 2, aoAssinar: falha })).rejects.toThrow(
      'sem disco',
    );
    expect(s.caminhos).toEqual([]);
  });

  test('só o destinatário informa (575), e só o autor cancela (1113)', async () => {
    const { s, chave, dest } = await comprada();
    expect((await s.client.informarImobilizacao({ chave, itens: [ITEM] })).cStat).toBe('575');
    const r = await dest.informarImobilizacao({ chave, itens: [ITEM] });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    const pedido = { chave, tpEvento: '211130', nSeqEvento: 1, nProt: r.valor.nProt as string } as const;
    expect((await s.client.cancelarEvento(pedido)).cStat).toBe('1113');
  });

  test('pedido inválido: junta as ocorrências e não envia', async () => {
    const { s, chave, dest } = await comprada();
    s.caminhos.length = 0;
    const falhas = async (p: Promise<unknown>): Promise<string[]> => {
      try {
        await p;
      } catch (e) {
        if (e instanceof ErroDeValidacao) return e.ocorrencias.map((o) => `${o.caminho} ${o.code}`);
        throw e;
      }
      throw new Error('deveria recusar');
    };
    expect(await falhas(dest.informarImobilizacao({ chave, itens: [] }))).toEqual(['itens itens_limite']);
    expect(
      await falhas(
        dest.informarImobilizacao({
          chave,
          itens: [ITEM, ITEM, { nItem: 991, vIBS: '1.234', vCBS: '-1', qImobilizado: '0', uImobilizado: 'UNIDADE' }],
        }),
      ),
    ).toEqual([
      'itens[1].nItem campo_invalido',
      'itens[2].nItem campo_invalido',
      'itens[2].vIBS decimal_invalido',
      'itens[2].vCBS decimal_invalido',
      'itens[2].qImobilizado campo_invalido',
      'itens[2].uImobilizado campo_invalido',
    ]);
    expect(
      await falhas(dest.cancelarEvento({ chave, tpEvento: '211110' as '211130', nSeqEvento: 1, nProt: '123' })),
    ).toEqual(['tpEvento campo_invalido', 'nProt campo_invalido']);
    expect(s.caminhos).toEqual([]);
  });
});

describe('previsão de entrega (112150) e aceite da nota de crédito (211128), NT 2026.011', () => {
  const ocorrencias = async (p: Promise<unknown>): Promise<string[]> => {
    try {
      await p;
    } catch (e) {
      if (e instanceof ErroDeValidacao) return e.ocorrencias.map((o) => `${o.caminho} ${o.code}`);
      throw e;
    }
    throw new Error('deveria recusar');
  };

  test('previsão de entrega: do dia da emissão a 3 meses depois, só pelo emitente', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    expect((await s.client.autorizar(xml)).tipo).toBe('autorizado');
    const dia = /<dhEmi>([^T]+)/.exec(xml)?.[1] as string;
    expect(dia).toBe('2026-09-26');
    const enviar = (dPrevEntrega: string, nSeqEvento?: number) =>
      s.client.atualizarPrevisaoEntrega({ chave, dPrevEntrega, ...(nSeqEvento === undefined ? {} : { nSeqEvento }) });
    expect((await enviar('2026-12-27')).cStat).toBe('1154');
    expect((await enviar('2026-09-25')).cStat).toBe('1155');
    const r = await enviar('2026-12-26');
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    expect(r.valor.procEventoNFe).toContain('<tpAutor>1</tpAutor>');
    expect(r.valor.procEventoNFe).toContain('<dPrevEntrega>2026-12-26</dPrevEntrega>');
    expect((await enviar('2026-09-26')).cStat).toBe('573');
    expect((await enviar('2026-09-26', 2)).cStat).toBe('135');
    s.caminhos.length = 0;
    // O mês da chave já prova que estas não passam.
    for (const d of ['2026-08-31', '2027-01-01', '2026-02-30', '26/09/2026'])
      expect(await ocorrencias(enviar(d)), d).toEqual(['dPrevEntrega campo_invalido']);
    const terceiro = { CNPJ: CNPJ_TERCEIRO };
    await expect(
      s.client.atualizarPrevisaoEntrega({ chave, dPrevEntrega: '2026-10-01', autor: terceiro }),
    ).rejects.toThrow('o autor do evento não é o emitente');
    expect(s.caminhos).toEqual([]);
  });

  test('nota de crédito: o destinatário responde e troca a resposta; outra nota é 1353', async () => {
    const s = await cenario();
    const venda = await s.emitir();
    await s.client.autorizar(venda.xml);
    const credito = await s.emitir({
      nNF: 2,
      finNFe: '5',
      tpNFCredito: '01',
      tpNF: '0',
      referenciadas: [{ refNFe: venda.chave }],
    });
    expect((await s.client.autorizar(credito.xml)).tipo).toBe('autorizado');
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    expect((await dest.responderNotaCredito({ chave: venda.chave, aceita: true })).cStat).toBe('1353');
    expect((await s.client.responderNotaCredito({ chave: credito.chave, aceita: true })).cStat).toBe('575');
    const sim = await dest.responderNotaCredito({ chave: credito.chave, aceita: true });
    const nao = await dest.responderNotaCredito({ chave: credito.chave, aceita: false, nSeqEvento: 2 });
    if (sim.tipo !== 'autorizado' || nao.tipo !== 'autorizado') throw new Error(`${sim.xMotivo} ${nao.xMotivo}`);
    expect(sim.valor.procEventoNFe).toContain('<indAceitacao>1</indAceitacao>');
    expect(nao.valor.procEventoNFe).toContain('<indAceitacao>0</indAceitacao>');
    // Fora do TypeScript, um campo esquecido não vira recusa.
    expect(await ocorrencias(dest.responderNotaCredito({ chave: credito.chave } as never))).toEqual([
      'aceita campo_obrigatorio',
    ]);
  });
});

test('quitação integral (112110, NT 2026.011): emitente na saída, destinatário na entrada', async () => {
  const s = await cenario();
  const saida = await s.emitir();
  await s.client.autorizar(saida.xml);
  const r = await s.client.informarQuitacao({ chave: saida.chave, tpAutor: '1' });
  if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
  expect(r.valor.procEventoNFe).toContain('<tpAutor>1</tpAutor>');
  expect(r.valor.procEventoNFe).toContain('<indQuitacao>1</indQuitacao>');
  // Reenvio com o mesmo número: já registrado.
  expect((await s.client.informarQuitacao({ chave: saida.chave, tpAutor: '1' })).cStat).toBe('573');

  const entrada = await s.emitir({ nNF: 2, tpNF: '0' });
  await s.client.autorizar(entrada.xml);
  expect((await s.client.informarQuitacao({ chave: entrada.chave, tpAutor: '1' })).cStat).toBe('1347');
  const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
  expect((await dest.informarQuitacao({ chave: entrada.chave, tpAutor: '2' })).cStat).toBe('135');
});

describe('eventos por item da NT 2026.011: 112120, 112140, 211140 e 211150', () => {
  const v = { nItem: 1, vIBS: '1', vCBS: '9.5' };

  test('do emitente: registra na SVRS, cancela, e outro autor é recusado', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    const importacao = await s.client.informarImportacaoNaoIsenta({ chave, itens: [{ ...v, qtde: 2, unidade: 'UN' }] });
    const naoFornecido = await s.client.informarFornecimentoNaoRealizado({
      chave,
      itens: [{ ...v, qNaoFornecida: '0.5', uNaoFornecida: 'KG' }],
    });
    if (importacao.tipo !== 'autorizado') throw new Error(importacao.xMotivo);
    if (naoFornecido.tipo !== 'autorizado') throw new Error(naoFornecido.xMotivo);
    expect(importacao.valor.procEventoNFe).toContain(
      '<gConsumo nItem="1"><vIBS>1.00</vIBS><vCBS>9.50</vCBS><gControleEstoque><qtde>2.0000</qtde><unidade>UN</unidade>',
    );
    expect(naoFornecido.valor.procEventoNFe).toContain(
      '<qNaoFornecida>0.5000</qNaoFornecida><uNaoFornecida>KG</uNaoFornecida></gControleEstoque></gItemNaoFornecido>',
    );
    for (const [tpEvento, r] of [
      ['112120', importacao],
      ['112140', naoFornecido],
    ] as const) {
      const nProt = r.valor.nProt as string;
      expect((await s.client.cancelarEvento({ chave, tpEvento, nSeqEvento: 1, nProt })).cStat, tpEvento).toBe('135');
    }
    await expect(
      s.client.informarImportacaoNaoIsenta({
        chave,
        itens: [{ ...v, qtde: 2, unidade: 'UN' }],
        autor: { CNPJ: CNPJ_TERCEIRO },
      }),
    ).rejects.toThrow('o autor do evento não é o emitente');
  });

  test('do destinatário: combustível sem IBS até 2028 (1357), e só ele pede (575)', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    const comb = { ...v, qComb: '10', uComb: 'L' };
    expect((await dest.solicitarCreditoCombustivel({ chave, itens: [comb] })).cStat).toBe('1357');
    const r = await dest.solicitarCreditoCombustivel({ chave, itens: [{ ...comb, vIBS: 0 }] });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    expect(r.valor.procEventoNFe).toContain('<qComb>10.0000</qComb><uComb>L</uComb></gControleEstoque></gConsumoComb>');
    const itens = [{ nItem: 1, vCredIBS: 0, vCredCBS: '9' }];
    expect((await s.client.solicitarCreditoAtividade({ chave, itens })).cStat).toBe('575');
    const a = await dest.solicitarCreditoAtividade({ chave, itens });
    if (a.tipo !== 'autorizado') throw new Error(a.xMotivo);
    expect(a.valor.procEventoNFe).toContain(
      '<gCredito nItem="1"><vCredIBS>0.00</vCredIBS><vCredCBS>9.00</vCredCBS></gCredito>',
    );
    // O texto do evento na resposta tem até 60 caracteres no schema.
    expect(/<xEvento>([^<]+)</.exec(a.valor.procEventoNFe ?? '')?.[1]?.length).toBeLessThanOrEqual(60);
    // Item inválido não sai daqui.
    s.caminhos.length = 0;
    await expect(
      dest.solicitarCreditoAtividade({ chave, itens: [{ nItem: 0, vCredIBS: '1.234', vCredCBS: 0 }] }),
    ).rejects.toBeInstanceOf(ErroDeValidacao);
    expect(s.caminhos).toEqual([]);
  });
});

describe('perda no transporte (112130 e 211124) e sucessão (212110 e 212120), NT 2026.011', () => {
  const PERDA = { nItem: 1, vIBS: '0.1', vCBS: '0.9', qPerecimento: 2, uPerecimento: 'UN' };

  test('perda: cada um informa a do transporte que contratou, e cancela', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    const cif = await s.client.informarPerdaDoFornecedor({
      chave,
      itens: [{ ...PERDA, gEstornoCred: { vIBS: 0, vCBS: '0.45' } }],
    });
    if (cif.tipo !== 'autorizado') throw new Error(cif.xMotivo);
    expect(cif.valor.procEventoNFe).toContain(
      '<gPerecimento nItem="1"><vIBS>0.10</vIBS><vCBS>0.90</vCBS><gControleEstoque><qPerecimento>2.0000</qPerecimento>' +
        '<uPerecimento>UN</uPerecimento><vIBS>0.00</vIBS><vCBS>0.45</vCBS></gControleEstoque></gPerecimento>',
    );
    // Cliente com outra UF e outro autor: o cancelamento tira os dois da chave, como o registro.
    const outro = s.cliente({ canal: c.emitente, opcoes: { uf: 'RJ', autor: { CNPJ: CNPJ_DEST } } });
    const doCif = cif.valor.nProt as string;
    expect((await outro.cancelarEvento({ chave, tpEvento: '112130', nSeqEvento: 1, nProt: doCif })).cStat).toBe('135');
    expect((await s.client.informarPerdaDoAdquirente({ chave, itens: [PERDA] })).cStat).toBe('575');
    const fob = await dest.informarPerdaDoAdquirente({ chave, itens: [PERDA] });
    if (fob.tipo !== 'autorizado') throw new Error(fob.xMotivo);
    expect(fob.valor.procEventoNFe).toContain('<uPerecimento>UN</uPerecimento></gControleEstoque></gPerecimento>');
    const nProt = fob.valor.nProt as string;
    expect((await dest.cancelarEvento({ chave, tpEvento: '211124', nSeqEvento: 1, nProt })).cStat).toBe('135');
    // Sem o estorno, o pedido em JavaScript não sai daqui.
    s.caminhos.length = 0;
    await expect(s.client.informarPerdaDoFornecedor({ chave, itens: [PERDA as never] })).rejects.toBeInstanceOf(
      ErroDeValidacao,
    );
    expect(s.caminhos).toEqual([]);
  });

  test('sucessão: uma resposta por tributo, de quem não é parte da nota', async () => {
    const s = await cenario();
    const { chave, xml } = await s.emitir();
    await s.client.autorizar(xml);
    const dest = s.cliente({ canal: c.destinatario, opcoes: { autor: { CNPJ: CNPJ_DEST } } });
    for (const [tributo, tpEvento, aceita] of [
      ['IBS', '212110', true],
      ['CBS', '212120', false],
    ] as const) {
      const r = await dest.responderTransferenciaSucessao({ chave, tributo, aceita });
      if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
      expect(r.valor.procEventoNFe).toContain(`<tpEvento>${tpEvento}</tpEvento>`);
      expect(r.valor.procEventoNFe).toContain(`Crédito de ${tributo} em Operações de Sucessão</descEvento>`);
      expect(r.valor.procEventoNFe).toContain(`<indAceitacao>${aceita ? 1 : 0}</indAceitacao>`);
    }
    // A numeração é da nota: outra sucessora com o mesmo número leva 573, e com o seguinte entra.
    const outra = s.cliente({ canal: c.terceiro, opcoes: { autor: { CNPJ: CNPJ_TERCEIRO } } });
    const repetido = await outra.responderTransferenciaSucessao({ chave, tributo: 'IBS', aceita: false });
    expect(repetido).toMatchObject({ tipo: 'recusado', cStat: '573' });
    const seguinte = await outra.responderTransferenciaSucessao({
      chave,
      tributo: 'IBS',
      aceita: false,
      nSeqEvento: 2,
    });
    expect(seguinte.tipo).toBe('autorizado');
    for (const p of [{ tributo: 'IS', aceita: true }, { tributo: 'IBS' }])
      await expect(dest.responderTransferenciaSucessao({ chave, ...p } as never)).rejects.toBeInstanceOf(
        ErroDeValidacao,
      );
  });
});
