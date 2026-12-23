/**
 * `criarEmissorNfe` contra o `@sinete/sefaz-sim` em HTTPS com mTLS, com os bytes gravados no adaptador em memória. Os
 * cenários são os de transmissão e retomada de um integrador em produção, que são a especificação: a SEFAZ
 * autoriza e a rede cai (a retomada, depois de um "reinício", guarda a nota com os mesmos bytes, sem montar de novo);
 * não chegou (217, os mesmos bytes vão de novo); 204 e 539; recibo 103; divergente; cancelada fora; retomada em SVC
 * pela chave; dois cliques e o job concorrendo; rejeição que descarta; cancelamento com 573 ou 580.
 *
 * O "reinício" é um emissor novo sobre o mesmo `BancoMemoria`: nada em memória, só o que o store gravou. Nada é
 * certificado real: AC, e-CNPJ e servidor são gerados na hora.
 */

import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { Logger, RelogioManual } from '@sinete/core';
import {
  contextoDeTempo,
  ErroDeConfiguracao,
  ErroDeValidacao,
  ehErroSinete,
  loggerEmMemoria,
  relogioFixo,
  relogioManual,
} from '@sinete/core';
import * as da from '@sinete/da/nfe';
import type { DadosNfe } from '@sinete/nfe';
import { assinarEpec, calculadoraIbsCbs, montarEpec } from '@sinete/nfe';
import { aliquotasOficiais, comAliquotasInformadas } from '@sinete/nfe/ibs-cbs';
import type {
  CertificadoSintetico,
  ContextoAutorizacao,
  Contribuinte,
  RegraSim,
  SefazSim,
  SefazSimOpcoes,
} from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  iniciarServidorSefazSim,
  pfxSintetico,
  REGRAS_PADRAO,
  redirecionarParaSim,
} from '@sinete/sefaz-sim';
import type { CriarTransporteOpcoes, RespostaTransporte } from '@sinete/transport';
import { criarTransporte, ErroPolitica, ErroTransporte } from '@sinete/transport';
import { conteudoNfe } from '../src/conteudo.ts';
import type { AvisoRetomada, Desfecho, RegistroTransmissao, TransmissaoStore, Trava } from '../src/index.ts';
import {
  criarPoolDeEmissores,
  ErroRecusaRepetida,
  ErroTransmissaoEmAndamento,
  retomarPendentes,
} from '../src/index.ts';
import type { BancoMemoria } from '../src/memoria.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import type { DesfechoNfe, EmissorNfe, EmissorNfeOpcoes } from '../src/nfe.ts';
import { criarEmissorNfe, perfilNfe } from '../src/nfe.ts';
import { CNPJ_DEST, CNPJ_EMIT, EMISSAO, IE_SP, nota } from './helpers/nota.ts';
import { gravarRejeicao } from './helpers/rejeicao.ts';
import { trocarPorRecusa } from './helpers/resposta.ts';

const SENHA = 'senha-sintetica';

let ac: CertificadoSintetico;
let servidor: CertificadoSintetico;
let emitente: CertificadoSintetico;
let pfx: Uint8Array;
const fechar: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  emitente = await certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  servidor = await certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac });
  pfx = pfxSintetico(emitente, SENHA, { cadeia: [ac] });
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0)) await f();
});

const DEST: NonNullable<DadosNfe['destinatario']> = {
  CNPJ: CNPJ_DEST,
  xNome: 'DESTINATARIO SINTETICO LTDA',
  indIEDest: '9',
  endereco: { xLgr: 'AVENIDA FICTICIA', nro: '1', xBairro: 'BAIRRO', cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
};

const regrasQueRecusam = (cStat: string, vale: () => boolean = () => true): typeof REGRAS_PADRAO => {
  const recusar: RegraSim<ContextoAutorizacao> = {
    id: 'TESTE',
    fonte: 'recusa forçada pelo teste',
    conferir: () => (vale() ? { cStat } : undefined),
  };
  return { ...REGRAS_PADRAO, autorizacao: [recusar, ...REGRAS_PADRAO.autorizacao] };
};
const n = (nNF: number, extra: Partial<DadosNfe> = {}): DadosNfe => nota({ nNF, destinatario: DEST, ...extra });

interface Cenario {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  readonly banco: BancoMemoria;
  readonly store: TransmissaoStore;
  readonly emissor: EmissorNfe;
  /** Documentos guardados pelo `aoDecidir`, por ref, na ordem. */
  readonly guardados: { readonly ref: string; readonly desfecho: Desfecho }[];
  /** Para cada gravação: o simulador já conhecia a chave? */
  readonly conhecidaAoGravar: boolean[];
  /** Caminhos pedidos ao simulador, na ordem. */
  readonly caminhos: string[];
  readonly padrao: () => CriarTransporteOpcoes;
  /** "Reinício": emissor novo sobre o mesmo banco, sem nada em memória. */
  novoEmissor(extra?: Partial<EmissorNfeOpcoes>): Promise<EmissorNfe>;
}

interface OpcoesCenario {
  /** Roda depois de cada resposta do simulador; lançar aqui simula a falha depois do envio. */
  readonly depois?: (caminho: string) => void;
  /** Roda antes de cada pedido e devolve o corpo a enviar. */
  readonly antes?: (caminho: string, corpo: string) => string;
  /** Troca a resposta depois de a SEFAZ processar o pedido. */
  readonly responder?: (caminho: string, resposta: RespostaTransporte) => RespostaTransporte;
  readonly sim?: Pick<SefazSimOpcoes, 'respostaSincrona' | 'atrasoProcessamentoMs' | 'cadastro' | 'regras'>;
  /** A espera do recibo avança o relógio injetado em vez de dormir. */
  readonly esperaAvancaRelogio?: boolean;
}

async function cenario(extra: Partial<EmissorNfeOpcoes> = {}, opcoes: OpcoesCenario = {}): Promise<Cenario> {
  const clock = relogioManual(EMISSAO);
  const sim = criarSefazSim({
    relogio: clock,
    uf: 'SP',
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
    ...opcoes.sim,
  });
  const server = await iniciarServidorSefazSim(sim, { certificado: servidor.pem, chave: servidor.chavePem });
  const banco = criarBancoMemoria();
  const guardados: Cenario['guardados'] = [];
  const conhecidaAoGravar: boolean[] = [];
  const caminhos: string[] = [];
  let padrao: CriarTransporteOpcoes | undefined;
  const emissores: EmissorNfe[] = [];

  const storeDoProcesso = (): TransmissaoStore => {
    const s = criarMemoriaStore({ relogio: clock, banco });
    return {
      ...s,
      async gravar(t, g) {
        conhecidaAoGravar.push(sim.inspecao.nfe(g.id) !== undefined);
        return s.gravar(t, g);
      },
    };
  };

  const novoEmissor = async (mais: Partial<EmissorNfeOpcoes> = {}): Promise<EmissorNfe> => {
    const e = await criarEmissorNfe({
      pfx,
      senha: SENHA,
      uf: 'SP',
      ambiente: 'homologacao',
      relogio: clock,
      store: storeDoProcesso(),
      aoDecidir: (r: RegistroTransmissao, desfecho) => {
        guardados.push({ ref: r.ref, desfecho });
      },
      ...(opcoes.esperaAvancaRelogio === true
        ? {
            cliente: {
              esperar: async (ms: number): Promise<void> => {
                clock.avancar(ms);
              },
            },
          }
        : {}),
      transporte: (o) => {
        padrao = o;
        // A política padrão é a allowlist dos hosts reais; o simulador em 127.0.0.1 fica fora dela.
        const { politica: _policy, ...semPolitica } = o;
        const real = criarTransporte({ ...semPolitica, acsAdicionais: [ac.pem] });
        return redirecionarParaSim(
          {
            capacidades: real.capacidades,
            enviar: async (r) => {
              const caminho = new URL(r.url).pathname;
              caminhos.push(caminho);
              const corpo = typeof r.corpo === 'string' ? opcoes.antes?.(caminho, r.corpo) : undefined;
              const resposta = await real.enviar(corpo === undefined ? r : { ...r, corpo });
              opcoes.depois?.(caminho);
              return opcoes.responder?.(caminho, resposta) ?? resposta;
            },
            fechar: () => real.fechar(),
          },
          server.urlBase,
        );
      },
      ...extra,
      ...mais,
    });
    emissores.push(e);
    return e;
  };

  const emissor = await novoEmissor();
  fechar.push(async () => {
    for (const e of emissores) await e.fechar();
    await server.fechar();
  });
  return {
    clock,
    sim,
    banco,
    store: criarMemoriaStore({ relogio: clock, banco }),
    emissor,
    guardados,
    conhecidaAoGravar,
    caminhos,
    padrao: () => {
      if (padrao === undefined) throw new Error('transporte ainda não criado');
      return padrao;
    },
    novoEmissor,
  };
}

const autorizacoes = (c: Cenario): number => c.caminhos.filter((p) => p.endsWith('/NFeAutorizacao4')).length;
const noSim = (c: Cenario, nNF: number) => c.sim.inspecao.nfes().filter((x) => x.nNF === String(nNF));

function autorizado(d: Desfecho | undefined): Extract<DesfechoNfe, { tipo: 'autorizado' }> {
  if (d?.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${JSON.stringify(d?.tipo)}`);
  return d as Extract<DesfechoNfe, { tipo: 'autorizado' }>;
}

describe('criarEmissorNfe contra a SEFAZ simulada, HTTPS com mTLS', () => {
  test('emitir grava antes do envio, guarda pelo aoDecidir e conclui; consulta, CC-e, cancelamento e PDF', async () => {
    const c = await cenario();
    expect(c.emissor.titular.cnpj).toBe(CNPJ_EMIT);
    const d = autorizado(await c.emissor.emitir('nota-1', n(1), { meta: { pedido: 'P-1' } }));
    expect([d.documento, d.cStat, d.situacaoAtual]).toEqual(['nfe', '100', undefined]);
    // Gravado antes do envio: o simulador ainda não conhecia a chave.
    expect(c.conhecidaAoGravar).toEqual([false]);
    expect(c.guardados).toHaveLength(1);
    expect(c.guardados[0]?.ref).toBe('nota-1');
    expect(d.proc).toBe(d.protocolo.nfeProc as string);
    expect(noSim(c, 1)[0]?.xml).toBeDefined();
    expect(d.proc).toContain(noSim(c, 1)[0]?.xml as string);
    expect(await c.store.ler('nfe', 'nota-1')).toBeUndefined();
    expect(autorizacoes(c)).toBe(1);

    // O transporte padrão vem do certificado, com a allowlist do ambiente e o tpAmb do corpo.
    const o = c.padrao();
    expect(o.identidade.tipo).toBe('pem');
    const politica = o.politica;
    if (politica === undefined) throw new Error('sem política');
    const pedido = (url: string, body: string) =>
      politica.conferir({ url: new URL(url), metodo: 'POST', corpo: body, endpoint: undefined });
    expect(() => pedido('https://127.0.0.1/ws', '<tpAmb>2</tpAmb>')).toThrow(ErroPolitica);
    expect(() => pedido('https://homologacao.nfe.fazenda.sp.gov.br/ws', '<tpAmb>1</tpAmb>')).toThrow(ErroPolitica);
    expect(() => pedido('https://homologacao.nfe.fazenda.sp.gov.br/ws', '<tpAmb>2</tpAmb>')).not.toThrow();

    const chave = d.id;
    const consulta = await c.emissor.consultar(chave);
    expect(consulta.tipo).toBe('autorizado');
    c.clock.avancar(60_000);
    const cce = await c.emissor.cartaCorrecao({ chave, xCorrecao: 'CORRECAO DE TESTE', nSeqEvento: 1 });
    expect([cce.tipo, cce.cStat]).toEqual(['registrado', '135']);
    const canc = await c.emissor.cancelar({
      chave,
      nProt: d.protocolo.nProt,
      xJust: 'CANCELAMENTO DE TESTE SINTETICO',
    });
    if (canc.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${canc.tipo}`);
    expect([canc.cStat, canc.recuperado, canc.evento.tpEvento]).toEqual(['135', false, '110111']);
    expect(canc.procEvento).toStartWith('<procEventoNFe');

    const pdf = await c.emissor.pdf(d.proc, { formato: 'paisagem' });
    expect(new TextDecoder().decode(pdf.subarray(0, 5))).toBe('%PDF-');
    const cancelado = await c.emissor.pdfCancelado(d.proc, canc.procEvento);
    expect(new TextDecoder().decode(cancelado.subarray(0, 5))).toBe('%PDF-');
    expect(cancelado).toEqual(da.gerarPdf(da.danfe(d.proc, { cancelamento: canc.procEvento })));
    expect(cancelado).not.toEqual(pdf);
    expect((await c.emissor.cliente.statusServico()).tipo).toBe('autorizado');
  });

  test('alíquota de IBS/CBS informada por quem integra: emite e avisa no log, com a chave e o motivo', async () => {
    const log = loggerEmMemoria();
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [
      { tributo: 'CBS', valor: '0.9', motivo: 'conferência do aviso' },
    ]);
    const c = await cenario({ logger: log, montagem: { ibsCbs: calculadoraIbsCbs({ aliquotas }) } });
    const base = n(47);
    const [primeiro, ...resto] = base.itens;
    if (primeiro === undefined) throw new Error('nota sem item');
    const classificado = {
      ...primeiro,
      impostos: {
        ...primeiro.impostos,
        ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '10.00' } },
      },
    };
    const d = autorizado(await c.emissor.emitir('nota-47', { ...base, itens: [classificado, ...resto] }));
    const aviso = log.entradas.filter(
      (e) => e.nivel === 'warn' && e.mensagem.includes('alíquota de IBS/CBS informada'),
    );
    expect(aviso).toHaveLength(1);
    expect(aviso[0]?.campos).toMatchObject({
      chave: d.id,
      aliquotas: ['1:CBS=0.9'],
      motivos: ['conferência do aviso'],
    });
    // Com as alíquotas oficiais, nada.
    const log2 = loggerEmMemoria();
    const c2 = await cenario({ logger: log2 });
    autorizado(await c2.emissor.emitir('nota-48', { ...n(48), itens: [classificado, ...resto] }));
    expect(log2.entradas.filter((e) => e.mensagem.includes('alíquota de IBS/CBS informada'))).toEqual([]);
  });

  test('IBS e CBS na base do ICMS: sem escolha, o aviso sai no log; com a escolha do emitente ou da nota, não', async () => {
    const [primeiro, ...resto] = n(52).itens;
    if (primeiro === undefined) throw new Error('nota sem item');
    const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001', vBC: '10.00' } };
    const itens = [{ ...primeiro, impostos: { ...primeiro.impostos, ibsCbs } }, ...resto];
    const avisos = async (numero: number, doEmitente?: boolean, daNota?: boolean): Promise<unknown[]> => {
      const log = loggerEmMemoria();
      const montagem = doEmitente === undefined ? {} : { ibsCbsNaBaseDoIcms: doEmitente };
      const c = await cenario({ logger: log, montagem });
      c.clock.ajustar('2027-03-15T10:00:00-03:00');
      const nfe = { ...n(numero), itens };
      const entrada = daNota === undefined ? nfe : { nfe, montagem: { ibsCbsNaBaseDoIcms: daNota } };
      autorizado(await c.emissor.emitir(`nota-${numero}`, entrada));
      return log.entradas.flatMap((e) => (e.campos?.code === 'icms_sem_ibs_cbs' ? [e.campos.itens] : []));
    };
    expect(await avisos(52)).toEqual([[1]]);
    expect(await avisos(53, false)).toEqual([]);
    expect(await avisos(54, undefined, true)).toEqual([]);
  });

  test('a SEFAZ autoriza e a rede cai: a retomada, depois de reiniciar, guarda a nota com os mesmos bytes', async () => {
    const c = await cenario();
    // A autorização é processada e a resposta se perde; a consulta de recuperação também não chega.
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: Infinity });
    const d = await c.emissor.emitir('nota-2', n(2));
    if (d.tipo !== 'pendente') throw new Error(`esperava pendente, veio ${d.tipo}`);
    expect(d.motivo).toBe('sem-resposta');
    expect(d.causa).toBeInstanceOf(ErroTransporte);
    // Na SEFAZ: autorizada. No integrador: nada guardado, com os bytes gravados.
    const naSefaz = noSim(c, 2);
    expect(naSefaz).toHaveLength(1);
    const gravado = await c.store.ler('nfe', 'nota-2');
    expect(gravado?.id).toBe(naSefaz[0]?.chave as string);
    expect(gravado?.xml).toBe(naSefaz[0]?.xml as string);
    expect(c.guardados).toHaveLength(0);

    // "Reinício": emissor novo, rede de volta, relógio adiantado. A nota "editada" pede outro número: vale o gravado.
    c.sim.limparFalhas();
    c.clock.avancar(10 * 60_000);
    const depois = await c.novoEmissor();
    const r = autorizado(await depois.emitir('nota-2', n(9)));
    expect(r.id).toBe(gravado?.id as string);
    expect(r.proc).toContain(gravado?.xml as string);
    expect(noSim(c, 2)).toHaveLength(1);
    expect(noSim(c, 9)).toHaveLength(0);
    expect(autorizacoes(c)).toBe(1);
    expect(c.guardados.map((g) => g.ref)).toEqual(['nota-2']);
    expect(await c.store.ler('nfe', 'nota-2')).toBeUndefined();
  });

  test('não chegou: a consulta diz 217 e os mesmos bytes vão de novo', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: 1 });
    const r = autorizado(await c.emissor.emitir('nota-3', n(3)));
    expect(c.caminhos).toEqual(['/uf/ws/NFeAutorizacao4', '/uf/ws/NFeConsultaProtocolo4', '/uf/ws/NFeAutorizacao4']);
    expect(noSim(c, 3)).toHaveLength(1);
    expect(r.proc).toContain(noSim(c, 3)[0]?.xml as string);
  });

  test('envio cancelado depois de sair: conta como sem resposta e a consulta conclui', async () => {
    let cancelou = false;
    const c = await cenario(
      {},
      {
        depois: (caminho) => {
          if (!caminho.endsWith('/NFeAutorizacao4') || cancelou) return;
          cancelou = true;
          throw new ErroTransporte('cancelado', 'envio cancelado');
        },
      },
    );
    autorizado(await c.emissor.emitir('nota-4', n(4)));
    expect(cancelou).toBe(true);
    expect(autorizacoes(c)).toBe(1);
    expect(c.caminhos.at(-1)).toBe('/uf/ws/NFeConsultaProtocolo4');
  });

  test('lote recebido (103): espera o recibo; recibo que não sai de pendente mantém os bytes com o nRec', async () => {
    const logger = loggerEmMemoria();
    const c = await cenario(
      { logger },
      { sim: { respostaSincrona: 'assincrona', atrasoProcessamentoMs: 3000 }, esperaAvancaRelogio: true },
    );
    const { id } = autorizado(await c.emissor.emitir('nota-5', n(5)));
    // Quem integra registra que a nota passou por recibo, mesmo autorizada: a chave liga o log ao desfecho.
    const doLog = (evento: string) => logger.entradas.find((e) => e.mensagem === evento)?.campos;
    const envio = doLog('nfe.autorizacao');
    expect(envio).toMatchObject({ chNFe: id, cStat: '103', nRec: expect.stringMatching(/^[0-9]{15}$/) });
    expect(doLog('nfe.recibo')).toMatchObject({ chNFe: id, nRec: envio?.nRec });
    // Só chave, recibo e código: nada do destinatário nem do XML vai para o log.
    const campos = (evento: string) => Object.keys(doLog(evento) ?? {}).sort();
    expect(campos('nfe.autorizacao')).toEqual(['ambiente', 'cStat', 'chNFe', 'modulo', 'nRec', 'sincrono']);
    expect(campos('nfe.recibo')).toEqual(['ambiente', 'cStat', 'chNFe', 'modulo', 'nRec']);
    expect(c.caminhos.filter((p) => p.endsWith('/NFeRetAutorizacao4')).length).toBeGreaterThan(0);

    const lento = await cenario(
      { recibo: { maxTentativas: 2, esperaMinimaMs: 0 } },
      { sim: { respostaSincrona: 'assincrona', atrasoProcessamentoMs: 60_000 }, esperaAvancaRelogio: true },
    );
    const d = await lento.emissor.emitir('nota-6', n(6));
    if (d.tipo !== 'pendente') throw new Error(`esperava pendente, veio ${d.tipo}`);
    expect([d.motivo, d.cStat]).toEqual(['lote-em-processamento', '105']);
    expect(d.nRec).toMatch(/^[0-9]{15}$/);
    expect(await lento.store.ler('nfe', 'nota-6')).toBeDefined();
    // Com o lote processado, a retomada consulta a chave e guarda.
    lento.clock.avancar(60_000);
    await lento.sim.processarLotes();
    autorizado(await lento.emissor.retomar('nota-6'));
    expect(await lento.store.ler('nfe', 'nota-6')).toBeUndefined();
  });

  test('descartar com o lote na fila: a consulta diz que não consta, e nada sai até o lote ser processado', async () => {
    for (const queda of [false, true]) {
      const c = await cenario(
        { recibo: { maxTentativas: 2, esperaMinimaMs: 0 } },
        { sim: { respostaSincrona: 'assincrona', atrasoProcessamentoMs: 60 * 60_000 }, esperaAvancaRelogio: true },
      );
      // Na queda, a consulta do recibo não responde, e a reconsulta da chave também não.
      if (queda) {
        for (const servico of ['NFeRetAutorizacao', 'NfeConsultaProtocolo'] as const)
          c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico, vezes: Infinity });
      }
      const d = await c.emissor.emitir('nota-fila', n(queda ? 69 : 68));
      expect(d.tipo === 'pendente' && d.nRec).toMatch(/^[0-9]{15}$/);
      c.sim.limparFalhas();
      c.clock.avancar(6 * 60_000);
      const outro = await c.novoEmissor();
      expect(await outro.descartar('nota-fila')).toMatchObject({
        tipo: 'mantido',
        motivo: 'ultima-resposta',
        cStat: '103',
      });
      c.clock.avancar(60 * 60_000);
      await c.sim.processarLotes();
      expect(autorizado(await outro.retomar('nota-fila')).id).toBe(d.id);
    }
  });

  for (const cStat of ['106', '108', '215'] as const) {
    test(`lote recebido e a consulta do recibo recusada com ${cStat}: a nota pode estar autorizada, e os bytes ficam`, async () => {
      let sim: SefazSim | undefined;
      const c = await cenario(
        {},
        {
          sim: { respostaSincrona: 'assincrona' },
          esperaAvancaRelogio: true,
          antes: (caminho, corpo) => {
            if (!caminho.endsWith('/NFeRetAutorizacao4')) return corpo;
            if (cStat === '108') sim?.definirParalisacao('108');
            // 215: recibo fora do leiaute. 106: um recibo que a SEFAZ não conhece.
            else if (cStat === '215') return corpo.replace(/<nRec>\d+/, '<nRec>35');
            else return corpo.replace(/<nRec>(\d{2})\d{13}/, '<nRec>$19999999999999');
            return corpo;
          },
        },
      );
      sim = c.sim;
      const d = await c.emissor.emitir('nota-lote', n(67));
      expect(d).toMatchObject({ tipo: 'pendente', motivo: 'lote-em-processamento', cStat });
      expect(d.tipo === 'pendente' && d.nRec).toMatch(/^[0-9]{15}$/);
      sim.definirParalisacao(undefined);
      await sim.processarLotes();
      expect(autorizado(await c.emissor.retomar('nota-lote')).id).toBe(d.id);
      expect(autorizacoes(c)).toBe(1);
    });
  }

  describe('999 (erro não catalogado) na resposta do envio, em emissão normal', () => {
    const responder = (caminho: string, r: RespostaTransporte): RespostaTransporte =>
      caminho.endsWith('/NFeAutorizacao4') ? trocarPorRecusa(r, '999', 'protNFe') : r;

    test('a SEFAZ autorizou antes da exceção: a consulta acha a nota, e ela é guardada', async () => {
      const c = await cenario({}, { responder });
      const d = autorizado(await c.emissor.emitir('nota-999', n(80)));
      expect(noSim(c, 80).map((x) => x.chave)).toEqual([d.id]);
      expect(c.caminhos).toEqual(['/uf/ws/NFeAutorizacao4', '/uf/ws/NFeConsultaProtocolo4']);
      expect(await c.store.ler('nfe', 'nota-999')).toBeUndefined();
    });

    test('a nota não consta: pendente, na emissão e na retomada, e os bytes ficam até alguém descartar', async () => {
      // O pedido cai antes de processar, e a resposta é a da exceção.
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      const d = await c.emissor.emitir('nota-999', n(81));
      expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '999' });
      expect(c.caminhos).toEqual(['/uf/ws/NFeAutorizacao4', '/uf/ws/NFeConsultaProtocolo4']);
      // Repetido na retomada: o reenvio também pode ter sido gravado antes da exceção.
      expect(await c.emissor.retomar('nota-999')).toMatchObject({ tipo: 'pendente', cStat: '999', id: d.id });
      expect((await c.store.ler('nfe', 'nota-999'))?.id).toBe(d.id);
    });

    test('a consulta não vê a nota recém-autorizada: pendente, e a retomada guarda a que existe', async () => {
      let atrasada = true;
      const c = await cenario(
        {},
        {
          responder: (caminho, r) => {
            if (!atrasada) return r;
            if (!caminho.endsWith('/NFeConsultaProtocolo4')) return responder(caminho, r);
            atrasada = false;
            return trocarPorRecusa(r, '217', 'protNFe');
          },
        },
      );
      const d = await c.emissor.emitir('nota-999', n(83));
      expect(d).toMatchObject({ tipo: 'pendente', cStat: '999' });
      expect(autorizado(await c.emissor.retomar('nota-999')).id).toBe(d.id);
      expect(noSim(c, 83).map((x) => x.chave)).toEqual([d.id]);
      expect(await c.store.ler('nfe', 'nota-999')).toBeUndefined();
    });

    for (const lembra of [true, false]) {
      test(`999 repetido na retomada em lote, store ${lembra ? 'com' : 'sem'} memória de recusas: alerta com motivo próprio`, async () => {
        const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
        const { registrarRecusa: _r, recusaRecente: _q, ...semMemoria } = c.store;
        const store: TransmissaoStore = lembra ? c.store : semMemoria;
        const d = await c.emissor.emitir('nota-999', n(85));
        const avisos: { aviso: AvisoRetomada | undefined; tentativas: number }[] = [];
        for (let i = 0; i < 3; i++) {
          c.clock.avancar(10 * 60_000);
          await retomarPendentes({
            store,
            relogio: c.clock,
            usarEmissor: (_r, fn) => fn(c.emissor),
            aoAlertar: (_r, _ultimo, tentativas, aviso) => {
              avisos.push({ aviso, tentativas });
            },
          });
        }
        // Com a memória, o segundo 999 já alerta. Sem ela, vale o limite de tentativas da política.
        expect(avisos.map((a) => [a.aviso?.motivo, a.tentativas])).toEqual([['999-repetido', lembra ? 1 : 3]]);
        expect(avisos[0]?.aviso?.mensagem).toContain('número está preso');
        expect(avisos[0]?.aviso?.mensagem).toContain('descartar');
        expect((await c.store.ler('nfe', 'nota-999'))?.id).toBe(d.id);
      });
    }

    test('emitir com a entrada corrigida enquanto o número está preso: reenvia o XML gravado e diz que ignorou a entrada', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      const d = await c.emissor.emitir('nota-999', n(90));
      expect(d.entradaIgnorada).toBeUndefined();
      const corrigida = n(90, { informacoesAdicionais: { infCpl: 'corrigida' } });
      const e = await c.emissor.emitir('nota-999', corrigida);
      expect(e).toMatchObject({ tipo: 'pendente', cStat: '999', id: d.id, entradaIgnorada: true });
      expect((await c.store.ler('nfe', 'nota-999'))?.xml).not.toContain('corrigida');
      expect((await c.emissor.retomar('nota-999'))?.entradaIgnorada).toBeUndefined();
    });

    test('descartar: a SEFAZ diz que não consta, os bytes saem, e a nota corrigida é autorizada no mesmo número', async () => {
      let excecao = true;
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999', () => excecao) } });
      const d = await c.emissor.emitir('nota-999', n(91));
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'recente', id: d.id });
      c.clock.avancar(6 * 60_000);
      c.caminhos.length = 0;
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'descartado', registro: { id: d.id } });
      expect(c.caminhos).toEqual(['/uf/ws/NFeConsultaProtocolo4']);
      expect(await c.emissor.descartar('nota-999')).toBeUndefined();
      excecao = false;
      const e = autorizado(await c.emissor.emitir('nota-999', n(91)));
      expect(e.entradaIgnorada).toBeUndefined();
      expect(noSim(c, 91).map((x) => x.chave)).toEqual([e.id]);
    });

    test('203 no reenvio de um envio sem resposta: o número fica preso, e o descartar o libera para a nota corrigida', async () => {
      let habilitado = false;
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('203', () => !habilitado) } });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: 1 });
      const d = await c.emissor.emitir('nota-203', n(94));
      expect(d).toMatchObject({ tipo: 'pendente', cStat: '203' });
      c.clock.avancar(10 * 60_000);
      expect(await c.emissor.retomar('nota-203')).toMatchObject({ tipo: 'pendente', cStat: '203', id: d.id });
      const corrigida = n(94, { informacoesAdicionais: { infCpl: 'corrigida' } });
      expect(await c.emissor.emitir('nota-203', corrigida)).toMatchObject({ tipo: 'pendente', entradaIgnorada: true });
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-203')).toMatchObject({ tipo: 'descartado', registro: { id: d.id } });
      habilitado = true;
      const e = autorizado(await c.emissor.emitir('nota-203', corrigida));
      expect(noSim(c, 94).map((x) => x.chave)).toEqual([e.id]);
      expect(e.proc).toContain('corrigida');
    });

    test('203 na primeira resposta, sem envio anterior: recusado, e o número sai na hora', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('203') } });
      expect(await c.emissor.emitir('nota-203', n(95))).toMatchObject({ tipo: 'recusado', cStat: '203' });
      expect(await c.store.ler('nfe', 'nota-203')).toBeUndefined();
    });

    test('203 no reenvio, mas o primeiro envio foi autorizado: o descartar recusa, e a retomada guarda a nota', async () => {
      let recusa = false;
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('203', () => recusa) } });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      const d = await c.emissor.emitir('nota-203', n(96));
      expect(d.tipo).toBe('pendente');
      recusa = true;
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-203')).toMatchObject({ tipo: 'mantido', motivo: 'consta', cStat: '100' });
      expect(autorizado(await c.emissor.retomar('nota-203')).id).toBe(d.id);
    });

    test('descartar logo depois de um retomar à mão sem resposta: recente, e só apaga 5 minutos depois', async () => {
      const c = await cenario();
      const { emissor } = c;
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await emissor.emitir('nota-999', n(94));
      c.clock.avancar(60 * 60_000);
      // O envio à mão fica sem resposta. Ele não conta tentativa, mas pegou a trava.
      expect(await emissor.retomar('nota-999')).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
      c.sim.limparFalhas();
      // Quem insiste em descartar não empurra a própria espera.
      for (let i = 0; i < 4; i++) {
        c.clock.avancar(60_000);
        expect(await emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'recente' });
      }
      expect(await c.store.ler('nfe', 'nota-999')).toBeDefined();
      c.clock.avancar(60_000);
      // Só houve envio sem resposta: ninguém sabe se ele chegou, e o XML fica até a SEFAZ responder a um envio.
      expect(await emissor.descartar('nota-999')).toMatchObject({
        tipo: 'mantido',
        motivo: 'sem-rejeicao',
        cStat: '217',
      });
      await gravarRejeicao(c.store, 'nfe', 'nota-999');
      c.clock.avancar(6 * 60_000);
      expect(await emissor.descartar('nota-999')).toMatchObject({ tipo: 'descartado' });
    });

    test('descartar: cada método que falta no store é dito no erro, com o guia, e nada sai', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      await c.emissor.emitir('nota-999', n(95));
      c.clock.avancar(6 * 60_000);
      const sem = (...nomes: (keyof TransmissaoStore)[]): TransmissaoStore =>
        Object.fromEntries(Object.entries(c.store).filter(([k]) => !nomes.includes(k as never))) as never;
      const erro = (p: Promise<unknown>) =>
        p.then(
          () => undefined,
          (e: ErroDeConfiguracao) => ({ code: e.code, faltam: e.detalhes?.faltam, mensagem: e.message }),
        );
      const guia = expect.stringContaining('docs/guia/como-fazer/store-sql.md');
      const semParado = await erro((await c.novoEmissor({ store: sem('travarParado') })).descartar('nota-999'));
      expect(semParado).toEqual({ code: 'config_invalida', faltam: ['travarParado'], mensagem: guia });
      expect(semParado?.mensagem).toContain('falta no store travarParado.');
      const dois = await c.novoEmissor({ store: sem('travarParado', 'anotarEnvios') });
      expect(await erro(dois.descartar('nota-999'))).toMatchObject({
        faltam: ['travarParado', 'anotarEnvios'],
        mensagem: guia,
      });
      // Só um dos dois métodos de recusa: o erro já sai na criação do emissor.
      for (const falta of ['registrarRecusa', 'recusaRecente'] as const) {
        const e = await erro(c.novoEmissor({ store: sem(falta) }));
        expect(e).toEqual({ code: 'config_invalida', faltam: [falta], mensagem: guia });
        expect(e?.mensagem).toContain(`falta ${falta}.`);
      }
      expect(await c.store.ler('nfe', 'nota-999')).toBeDefined();
    });

    test('descartar: outro processo envia e perde a resposta entre a leitura e a trava: recente, e a nota é guardada depois', async () => {
      const c = await cenario();
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      const d = await c.emissor.emitir('nota-999', n(96));
      c.sim.limparFalhas();
      c.clock.avancar(60 * 60_000);
      const store: TransmissaoStore = {
        ...c.store,
        async travarParado(tipo, ref, prazo, parada) {
          c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: 1 });
          expect(await c.emissor.retomar(ref)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
          return c.store.travarParado?.(tipo, ref, prazo, parada);
        },
      };
      const outro = await c.novoEmissor({ store });
      expect(await outro.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'recente', id: d.id });
      expect(autorizado(await c.emissor.retomar('nota-999')).id).toBe(d.id);
    });

    for (const cStat of ['204', '205', '218', '539', '635']) {
      test(`descartar depois do ${cStat}, com a consulta dizendo que a nota não consta: a última resposta vale, e nada sai`, async () => {
        let recusa = true;
        const c = await cenario({}, { sim: { regras: regrasQueRecusam(cStat, () => recusa) } });
        const d = await c.emissor.emitir('nota-e', n(97));
        expect(['pendente', 'divergente']).toContain(d.tipo);
        c.clock.avancar(6 * 60_000);
        const outro = await c.novoEmissor();
        expect(await outro.descartar('nota-e')).toMatchObject({ tipo: 'mantido', motivo: 'ultima-resposta', cStat });
        recusa = false;
        expect(autorizado(await outro.retomar('nota-e')).id).toBe(d.id);
      });
    }

    /** Envia com o 204 ou com o lote sem recibo, e a retomada seguinte volta com `depois` na consulta ou no reenvio. */
    async function vistaEDepois(vista: '204' | '103', depois: string, onde: 'consulta' | 'reenvio', dias = 3) {
      let fase = 0;
      const lote = vista === '103';
      const c = await cenario(
        { recibo: { maxTentativas: 1, esperaMinimaMs: 0 } },
        {
          sim: {
            ...(lote ? { respostaSincrona: 'assincrona' as const, atrasoProcessamentoMs: dias * 24 * 3_600_000 } : {}),
            regras: regrasQueRecusam('204', () => !lote && fase <= 1),
          },
          esperaAvancaRelogio: true,
          responder: (caminho, r) => {
            const consulta = caminho.endsWith('/NFeConsultaProtocolo4');
            if (fase === 0 && caminho.endsWith('/NFeRetAutorizacao4')) return trocarPorRecusa(r, '280', 'protNFe');
            if (fase !== 1 || consulta !== (onde === 'consulta')) return r;
            return trocarPorRecusa(r, depois, 'protNFe');
          },
        },
      );
      const d = await c.emissor.emitir('nota-vista', n(99));
      expect(d.tipo).toBe('pendente');
      fase = 1;
      for (let i = 0; i < 2; i++) {
        c.clock.avancar(6 * 60_000);
        expect(await c.emissor.retomar('nota-vista')).toMatchObject({ tipo: 'pendente', cStat: depois });
      }
      fase = 2;
      c.clock.avancar(6 * 60_000);
      return {
        c,
        d,
        irPara: (f: number) => {
          fase = f;
        },
      };
    }

    for (const vista of ['204', '103'] as const) {
      for (const [depois, onde] of [
        ['656', 'consulta'],
        ['280', 'reenvio'],
        ['999', 'reenvio'],
      ] as const) {
        test(`descartar: o ${vista} visto antes vale mesmo depois de ${depois} na ${onde} seguinte, e nada sai`, async () => {
          const { c, d } = await vistaEDepois(vista, depois, onde);
          const guardada = await c.store.recusaRecente?.('nfe', 'nota-vista', 1e10);
          expect(guardada?.cStat).toBe(depois);
          const r = await (await c.novoEmissor()).descartar('nota-vista');
          expect(r).toMatchObject({ tipo: 'mantido', motivo: 'ultima-resposta', id: d.id, cStat: vista });
          expect((await c.store.ler('nfe', 'nota-vista'))?.id).toBe(d.id);
        });
      }
    }

    test('descartar: o lote sem resultado segura o XML depois de 24 horas e de 30 dias, até o recibo ou a chave decidir', async () => {
      const { c, d } = await vistaEDepois('103', '999', 'reenvio', 60);
      for (const dias of [1, 1, 29]) {
        c.clock.avancar(dias * 24 * 3_600_000 + 3_600_000);
        c.caminhos.length = 0;
        const r = await c.emissor.descartar('nota-vista');
        expect(r).toMatchObject({ tipo: 'mantido', motivo: 'ultima-resposta', cStat: '103' });
        expect(r?.tipo === 'mantido' && r.oQueFazer).toContain('ainda não há o resultado');
        expect(c.caminhos).toEqual(['/uf/ws/NFeConsultaProtocolo4', '/uf/ws/NFeRetAutorizacao4']);
      }
      c.clock.avancar(30 * 24 * 3_600_000);
      await c.sim.processarLotes();
      expect(await c.emissor.descartar('nota-vista')).toMatchObject({ tipo: 'mantido', motivo: 'consta' });
      expect(autorizado(await c.emissor.retomar('nota-vista')).id).toBe(d.id);
    });

    for (const [cStat, fim] of [
      ['999', { tipo: 'descartado' }],
      ['204', { tipo: 'mantido', motivo: 'ultima-resposta', cStat: '103' }],
    ] as const) {
      test(`descartar: o recibo diz que o lote foi julgado com ${cStat}: ${fim.tipo}`, async () => {
        let cai = true;
        const c = await cenario(
          { recibo: { maxTentativas: 1, esperaMinimaMs: 0 } },
          {
            sim: { regras: regrasQueRecusam(cStat), respostaSincrona: 'assincrona' },
            esperaAvancaRelogio: true,
            responder: (caminho, r) =>
              cai && caminho.endsWith('/NFeRetAutorizacao4') ? trocarPorRecusa(r, '280', 'protNFe') : r,
          },
        );
        await c.emissor.emitir('nota-lote', n(103));
        c.clock.avancar(6 * 60_000);
        expect(await c.emissor.descartar('nota-lote')).toMatchObject({ motivo: 'ultima-resposta', cStat: '103' });
        cai = false;
        c.clock.avancar(6 * 60_000);
        expect(await c.emissor.descartar('nota-lote')).toMatchObject(fim);
      });
    }

    test('descartar: o 204 não depende da conta de rejeições, que vence e se limpa', async () => {
      const { c, irPara } = await vistaEDepois('204', '999', 'reenvio');
      c.banco.recusas.clear();
      c.clock.avancar(31 * 24 * 3_600_000);
      expect(await c.emissor.descartar('nota-vista')).toMatchObject({ motivo: 'ultima-resposta', cStat: '204' });
      // Nem a rejeição que vem depois o desmente.
      irPara(1);
      expect(await c.emissor.retomar('nota-vista')).toMatchObject({ tipo: 'pendente', cStat: '999' });
      irPara(2);
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-vista')).toMatchObject({ motivo: 'ultima-resposta', cStat: '204' });
    });

    for (const antes of [false, true]) {
      test(`descartar: o processo cai na espera do recibo${antes ? ', depois de um 999' : ''}, e o lote já está gravado`, async () => {
        let fase = antes ? 0 : 1;
        const c = await cenario(
          {},
          {
            sim: { respostaSincrona: 'assincrona', atrasoProcessamentoMs: 12 * 3_600_000 },
            esperaAvancaRelogio: true,
            responder: (caminho, r) => {
              if (fase === 0 && caminho.endsWith('/NFeAutorizacao4')) return trocarPorRecusa(r, '999', 'protNFe');
              // O processo cai: nada depois deste ponto roda no envio.
              if (fase === 1 && caminho.endsWith('/NFeRetAutorizacao4')) throw new RangeError('queda do processo');
              return r;
            },
          },
        );
        if (antes) {
          expect(await c.emissor.emitir('nota-queda', n(101))).toMatchObject({ tipo: 'pendente', cStat: '999' });
          fase = 1;
        }
        await expect(c.emissor.emitir('nota-queda', n(101))).rejects.toBeInstanceOf(RangeError);
        fase = 2;
        c.clock.avancar(20 * 60_000);
        const outro = await c.novoEmissor();
        expect(await outro.descartar('nota-queda')).toMatchObject({ motivo: 'ultima-resposta', cStat: '103' });
        c.clock.avancar(12 * 3_600_000);
        await c.sim.processarLotes();
        expect(autorizado(await outro.retomar('nota-queda')).tipo).toBe('autorizado');
      });
    }

    for (const banco of [true, false]) {
      test(`descartar: 204, o reenvio vai para um lote e o processo cai${banco ? '' : ', com o banco falhando'}: nada sai`, async () => {
        let envios = 0;
        const c = await cenario(
          {},
          {
            sim: { respostaSincrona: 'assincrona', atrasoProcessamentoMs: 12 * 3_600_000 },
            esperaAvancaRelogio: true,
            responder: (caminho, r) => {
              if (caminho.endsWith('/NFeAutorizacao4') && ++envios === 1) return trocarPorRecusa(r, '204', 'protNFe');
              if (envios === 2 && caminho.endsWith('/NFeRetAutorizacao4')) throw new RangeError('queda do processo');
              return r;
            },
          },
        );
        const anotarEnvios = async (): Promise<never> => {
          throw new Error('banco fora');
        };
        const e = await c.novoEmissor(banco ? {} : { store: { ...c.store, anotarEnvios } });
        await expect(e.emitir('nota-queda', n(104))).rejects.toBeInstanceOf(RangeError);
        envios = 9;
        c.clock.avancar(20 * 60_000);
        expect(await (await c.novoEmissor()).descartar('nota-queda')).toMatchObject(
          banco ? { motivo: 'ultima-resposta', cStat: '204' } : { motivo: 'envio-desconhecido' },
        );
      });
    }

    test('descartar: a conta das rejeições que não lê nem grava não apaga o 204', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('204') } });
      const falha = async (): Promise<never> => {
        throw new Error('banco fora');
      };
      const store = { ...c.store, registrarRecusa: falha, recusaRecente: falha };
      const e = await c.novoEmissor({ store, recusaRepetida: false });
      expect((await e.emitir('nota-204', n(105))).tipo).toBe('pendente');
      c.clock.avancar(6 * 60_000);
      expect(await e.descartar('nota-204')).toMatchObject({ motivo: 'ultima-resposta', cStat: '204' });
    });

    test('descartar: o 656 da consulta não é rejeição da nota, e o envio sem resposta segura', async () => {
      let consumo = true;
      const c = await cenario(
        {},
        {
          responder: (caminho, r) =>
            consumo && caminho.endsWith('/NFeConsultaProtocolo4') ? trocarPorRecusa(r, '656', 'protNFe') : r,
        },
      );
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: Infinity });
      expect(await c.emissor.emitir('nota-656', n(106))).toMatchObject({ tipo: 'pendente' });
      c.sim.limparFalhas();
      consumo = false;
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-656')).toMatchObject({ tipo: 'mantido', motivo: 'sem-rejeicao' });
    });

    test('descartar: a anotação que não grava, e os bytes de antes dela, ficam', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      const anotarEnvios = async (): Promise<never> => {
        throw new Error('banco fora');
      };
      const e = await c.novoEmissor({ store: { ...c.store, anotarEnvios } });
      expect(await e.emitir('nota-999', n(107))).toMatchObject({ tipo: 'pendente', cStat: '999' });
      c.clock.avancar(6 * 60_000);
      const r = await c.emissor.descartar('nota-999');
      expect(r).toMatchObject({ tipo: 'mantido', motivo: 'envio-desconhecido' });
      expect(r?.tipo === 'mantido' && r.oQueFazer).toContain('Não há registro');
      // Outro 999 não conta o que houve no envio de antes.
      await c.emissor.retomar('nota-999');
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ motivo: 'envio-desconhecido' });
    });

    test('descartar: o 999 que vem no resultado do lote libera o número, mesmo com a UF que sempre responde 103', async () => {
      const c = await cenario(
        {},
        { sim: { regras: regrasQueRecusam('999'), respostaSincrona: 'assincrona' }, esperaAvancaRelogio: true },
      );
      await c.emissor.emitir('nota-999', n(100));
      c.clock.avancar(6 * 60_000);
      await c.emissor.retomar('nota-999');
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'descartado' });
    });

    test('descartar: emissor de outro ambiente sobre o mesmo store não consulta nem apaga', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      await c.emissor.emitir('nota-999', n(98));
      c.clock.avancar(6 * 60_000);
      const producao = await c.novoEmissor({ ambiente: 'producao' });
      const antes = c.caminhos.length;
      await expect(producao.descartar('nota-999')).rejects.toBeInstanceOf(ErroDeConfiguracao);
      expect(c.caminhos).toHaveLength(antes);
      expect(await c.store.ler('nfe', 'nota-999')).toBeDefined();
    });

    test('descartar: a nota consta, e os bytes ficam para a retomada guardar', async () => {
      const c = await cenario();
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      const d = await c.emissor.emitir('nota-999', n(92));
      expect(d.tipo).toBe('pendente');
      c.sim.limparFalhas();
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'consta', cStat: '100' });
      expect(autorizado(await c.emissor.retomar('nota-999')).id).toBe(d.id);
    });

    test('descartar: consulta parada ou sem resposta, outra gravação e trava de outro processo não apagam', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      const d = await c.emissor.emitir('nota-999', n(93));
      c.clock.avancar(6 * 60_000);
      c.sim.definirParalisacao('108');
      expect(await c.emissor.descartar('nota-999')).toMatchObject({
        tipo: 'mantido',
        motivo: 'consulta-indefinida',
        cStat: '108',
      });
      c.sim.definirParalisacao(undefined);
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: 1 });
      // A consulta anterior pegou a trava, e a espera recomeça.
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'recente' });
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'sem-resposta' });
      c.sim.limparFalhas();
      expect(await c.emissor.descartar('nota-999', { gravacao: 'outra' })).toBeUndefined();
      const trava = (await c.store.travar('nfe', 'nota-999', 60 * 60_000)) as Trava;
      c.clock.avancar(6 * 60_000);
      expect(await c.emissor.descartar('nota-999')).toMatchObject({ tipo: 'mantido', motivo: 'recente' });
      await c.store.soltar(trava);
      expect((await c.store.ler('nfe', 'nota-999'))?.id).toBe(d.id);
    });

    /** Uma execução do job, 10 minutos (ou `min`) depois. Devolve o motivo do alerta, se houve. */
    async function job(c: Cenario, min = 10): Promise<string | undefined> {
      c.clock.avancar(min * 60_000);
      let motivo: string | undefined;
      await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: (_r, _u, _t, aviso) => {
          motivo = aviso?.motivo;
        },
      });
      return motivo;
    }

    test('o alerta comum já saiu na queda: o 999 que se repete depois ainda avisa, uma vez', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await c.emissor.emitir('nota-999', n(86));
      expect([await job(c), await job(c), await job(c)]).toEqual([undefined, undefined, 'sem-desfecho']);
      c.sim.limparFalhas();
      expect([await job(c, 61), await job(c, 61), await job(c, 61)]).toEqual([undefined, '999-repetido', undefined]);
    });

    test('o 999 se repetiu em cliques, fora do job: a execução seguinte avisa, mesmo com o alerta comum já gasto', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await c.emissor.emitir('nota-999', n(88));
      expect([await job(c), await job(c), await job(c)]).toEqual([undefined, undefined, 'sem-desfecho']);
      c.sim.limparFalhas();
      c.clock.avancar(60_000);
      await c.emissor.retomar('nota-999');
      await c.emissor.retomar('nota-999');
      expect([await job(c, 61), await job(c, 61)]).toEqual(['999-repetido', undefined]);
      // Mais cliques depois do aviso não o repetem.
      c.clock.avancar(60_000);
      await c.emissor.retomar('nota-999');
      expect(await job(c, 61)).toBeUndefined();
    });

    test('gravação da versão publicada, já alertada e com a conta em 5, sem a marca do aviso: avisa uma vez', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      await c.emissor.emitir('nota-999', n(90));
      for (let i = 0; i < 4; i++) await c.emissor.retomar('nota-999');
      const [r] = await c.store.listarPendentes({
        idadeMaximaMs: 86_400_000,
        paradaHaMs: 0,
        intervaloDepoisDoAlertaMs: 0,
        limite: 1,
      });
      if (r === undefined) throw new Error('esperava a gravação pendente');
      expect((await c.store.registrarTentativa(r, { alertar: true })).alertou).toBe(true);
      expect([await job(c, 61), await job(c, 61)]).toEqual(['999-repetido', undefined]);
    });

    const semMemoria = (s: TransmissaoStore): TransmissaoStore => {
      const { registrarRecusa: _r, recusaRecente: _q, ...resto } = s;
      return resto;
    };
    /** Um store de terceiros com a `ref` numa coluna de 36 caracteres, que recusa a maior. */
    const comRefCurta = (s: TransmissaoStore): TransmissaoStore => ({
      ...s,
      async registrarRecusa(tipo, ref, recusa, janelaMs) {
        if (ref.length > 36) throw new Error('value too long for type character varying(36)');
        await s.registrarRecusa?.(tipo, ref, recusa, janelaMs);
      },
    });
    /** Um store que corta o `xMotivo` na largura da coluna. */
    const comMotivoCurto = (s: TransmissaoStore): TransmissaoStore => ({
      ...s,
      registrarRecusa: async (tipo, ref, recusa, janelaMs) =>
        s.registrarRecusa?.(tipo, ref, { ...recusa, xMotivo: recusa.xMotivo.slice(0, 20) }, janelaMs),
    });
    /** Os dois métodos existem, e a tabela deles não. */
    const semTabela = (s: TransmissaoStore): TransmissaoStore => {
      const falha = async (): Promise<never> => {
        throw new Error('relation "transmissao_recusa" does not exist');
      };
      return { ...s, registrarRecusa: falha, recusaRecente: falha };
    };
    const UUID = '0f8fad5b-d9cb-469f-a165-70867728950e';
    const configuracoes: readonly [
      string,
      (s: TransmissaoStore) => TransmissaoStore,
      Partial<EmissorNfeOpcoes>,
      boolean,
    ][] = [
      ['store sem memória de recusas', semMemoria, {}, false],
      ['store sem a tabela de recusas', semTabela, { recusaRepetida: false }, false],
      ['recusaRepetida: false', (s) => s, { recusaRepetida: false }, true],
      ['store com a ref em 36 caracteres', comRefCurta, {}, true],
      ['store que corta o xMotivo', comMotivoCurto, {}, true],
    ];
    /**
     * A queda gasta o alerta comum, e depois a SEFAZ devolve sempre 999. `processoNovo`: cada execução do job usa outro
     * objeto de store. `publico` junta o que quem usa o pacote vê: os argumentos do alerta, os desfechos e o log.
     */
    async function quedaE999(
      adaptar: (s: TransmissaoStore) => TransmissaoStore,
      mais: Partial<EmissorNfeOpcoes>,
      processoNovo: boolean,
      execucoes: number,
    ) {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      const publico: unknown[] = [];
      const anotar = (...a: unknown[]): void => {
        publico.push(a);
      };
      const logger: Logger = { debug: anotar, info: anotar, warn: anotar, error: anotar, child: () => logger };
      const doProcesso = adaptar(c.store);
      const store = (): TransmissaoStore => (processoNovo ? adaptar({ ...c.store }) : doProcesso);
      const emissor = await c.novoEmissor({ store: doProcesso, logger, ...mais });
      const execucao = async (min: number): Promise<string | undefined> => {
        c.clock.avancar(min * 60_000);
        let motivo: string | undefined;
        await retomarPendentes({
          store: store(),
          relogio: c.clock,
          usarEmissor: (_r, fn) => fn(emissor),
          aoAlertar: (registro, ultimo, _t, aviso) => {
            motivo = aviso?.motivo;
            publico.push(registro, ultimo, aviso);
          },
        });
        return motivo;
      };
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await emissor.emitir(UUID, n(91));
      expect([await execucao(10), await execucao(10), await execucao(10)]).toEqual([
        undefined,
        undefined,
        'sem-desfecho',
      ]);
      c.sim.limparFalhas();
      const motivos: (string | undefined)[] = [];
      for (let i = 0; i < execucoes; i++) motivos.push(await execucao(61));
      c.clock.avancar(60_000);
      publico.push(await emissor.retomar(UUID), await emissor.emitir(UUID, n(91)));
      expect(await c.store.ler('nfe', UUID)).toBeDefined();
      return { c, publico: JSON.stringify(publico), avisos: motivos.filter((m) => m !== undefined) };
    }

    for (const [nome, adaptar, mais, processoNovo] of configuracoes) {
      test(`o alerta comum já saiu na queda, ${nome}: avisa do número preso uma vez só`, async () => {
        const { c, publico, avisos } = await quedaE999(adaptar, mais, processoNovo, 50);
        expect(avisos).toEqual(['999-repetido']);
        // A marca fica no store, e não sai no alerta, no desfecho nem no log.
        const guardada = await c.store.recusaRecente?.('nfe', UUID, 30 * 86_400_000);
        if (processoNovo) expect(guardada?.xMotivo).toStartWith('[avisado] ');
        expect(publico).toContain('999-repetido');
        expect(publico).not.toContain('[avisado]');
      });
    }

    test('store sem memória de recusas e um processo por execução: o aviso se repete, em vez de não sair', async () => {
      const { avisos, publico } = await quedaE999(semMemoria, {}, true, 5);
      expect(avisos).toEqual(Array(5).fill('999-repetido'));
      expect(publico).toContain('esta pode ter sido a primeira');
    });

    test('o 999 que vem pelo recibo também avisa que o número está preso', async () => {
      const c = await cenario(
        {},
        { sim: { regras: regrasQueRecusam('999'), respostaSincrona: 'assincrona' }, esperaAvancaRelogio: true },
      );
      expect(await c.emissor.emitir('nota-999', n(89))).toMatchObject({
        cStat: '999',
        motivo: 'lote-em-processamento',
      });
      expect([await job(c), await job(c)]).toEqual(['999-repetido', undefined]);
      expect(await c.store.ler('nfe', 'nota-999')).toBeDefined();
    });

    test('o primeiro 999 na terceira tentativa não gasta o alerta: o segundo avisa com o motivo certo', async () => {
      const c = await cenario({}, { sim: { regras: regrasQueRecusam('999') } });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await c.emissor.emitir('nota-999', n(87));
      expect([await job(c), await job(c)]).toEqual([undefined, undefined]);
      c.sim.limparFalhas();
      expect([await job(c), await job(c)]).toEqual([undefined, '999-repetido']);
    });

    test('999 na própria consulta: o alerta não diz que a nota não consta', async () => {
      const c = await cenario(
        {},
        {
          responder: (caminho, r) =>
            caminho.endsWith('/NFeConsultaProtocolo4') ? trocarPorRecusa(r, '999', 'protNFe') : r,
        },
      );
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      await c.emissor.emitir('nota-999', n(88));
      c.sim.limparFalhas();
      expect([await job(c), await job(c), await job(c)]).toEqual([undefined, undefined, 'sem-desfecho']);
    });

    test('a nota não entrou: a retomada consulta, reenvia o mesmo XML, e ele é autorizado', async () => {
      let excecao = true;
      const c = await cenario(
        {},
        {
          sim: {
            regras: regrasQueRecusam('999', () => excecao),
          },
        },
      );
      const d = await c.emissor.emitir('nota-999', n(84));
      expect(d).toMatchObject({ tipo: 'pendente', cStat: '999' });
      const xml = (await c.store.ler('nfe', 'nota-999'))?.xml as string;
      excecao = false;
      c.caminhos.length = 0;
      const r = autorizado(await c.emissor.retomar('nota-999'));
      expect(c.caminhos).toEqual(['/uf/ws/NFeConsultaProtocolo4', '/uf/ws/NFeAutorizacao4']);
      expect(r.id).toBe(d.id);
      expect(r.proc).toContain(xml.slice(xml.indexOf('<NFe')));
      expect(await c.store.ler('nfe', 'nota-999')).toBeUndefined();
    });

    test('a consulta também não decide: pendente, com o 999 em anterior, e a retomada guarda', async () => {
      let sim: SefazSim | undefined;
      const c = await cenario(
        {},
        {
          responder: (caminho, r) => {
            if (caminho.endsWith('/NFeAutorizacao4')) sim?.definirParalisacao('108');
            return responder(caminho, r);
          },
        },
      );
      sim = c.sim;
      const d = await c.emissor.emitir('nota-999', n(82));
      expect(d).toMatchObject({ tipo: 'pendente', cStat: '108', anterior: { cStat: '999' } });
      sim.definirParalisacao(undefined);
      expect(autorizado(await c.emissor.retomar('nota-999')).id).toBe(d.id);
    });

    test('656 e 108 saem antes do processamento: recusado, sem consulta a mais', async () => {
      for (const cStat of ['656', '108']) {
        const c = await cenario({}, { sim: { regras: regrasQueRecusam(cStat) } });
        expect(await c.emissor.emitir('nota-656', n(83))).toMatchObject({ tipo: 'recusado', cStat });
        expect(c.caminhos).toEqual(['/uf/ws/NFeAutorizacao4']);
      }
    });
  });

  test('não chegou e o reenvio cai em lote: o reenvio também espera o recibo', async () => {
    const c = await cenario({}, { sim: { respostaSincrona: 'assincrona' }, esperaAvancaRelogio: true });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: 1 });
    autorizado(await c.emissor.emitir('nota-7', n(7)));
    expect(c.caminhos).toEqual([
      '/uf/ws/NFeAutorizacao4',
      '/uf/ws/NFeConsultaProtocolo4',
      '/uf/ws/NFeAutorizacao4',
      '/uf/ws/NFeRetAutorizacao4',
    ]);
  });

  test('204 no envio: a consulta da chave conclui com os bytes que a SEFAZ já tem', async () => {
    const c = await cenario();
    const a = await c.emissor.assinar(n(8));
    expect((await c.emissor.cliente.autorizar(a.xml)).tipo).toBe('autorizado');
    const d = autorizado(await perfilNfe().enviar(c.emissor.cliente, a.xml, 'primeiro'));
    expect(d.proc).toContain(a.xml);
    expect(c.caminhos.slice(-2)).toEqual(['/uf/ws/NFeAutorizacao4', '/uf/ws/NFeConsultaProtocolo4']);
  });

  test('outra nota no número (539): divergente com a chave registrada, e os bytes ficam', async () => {
    const c = await cenario();
    const primeira = autorizado(await c.emissor.emitir('a', n(10, { cNF: '31415926' })));
    const d = await c.emissor.emitir('b', n(10, { cNF: '27182818' }));
    if (d.tipo !== 'divergente') throw new Error(`esperava divergente, veio ${d.tipo}`);
    expect([d.cStat, d.chaveRegistrada]).toEqual(['539', primeira.id]);
    expect(await c.store.ler('nfe', 'b')).toBeDefined();
    expect(c.guardados.map((g) => g.ref)).toEqual(['a']);
  });

  test('retomada dos bytes de uma nota cujo número já tem outra chave (562): divergente, sem reenviar', async () => {
    const c = await cenario();
    const primeira = autorizado(await c.emissor.emitir('a', n(13, { cNF: '31415926' })));
    expect((await c.emissor.emitir('b', n(13, { cNF: '27182818' }))).tipo).toBe('divergente');
    const d = await c.emissor.retomar('b');
    if (d?.tipo !== 'divergente') throw new Error(`esperava divergente, veio ${d?.tipo}`);
    expect([d.cStat, d.chaveRegistrada]).toEqual(['562', primeira.id]);
    expect(await c.store.ler('nfe', 'b')).toBeDefined();
    expect(noSim(c, 13)).toHaveLength(1);
  });

  test('mesma chave com outro conteúdo: a retomada não reenvia e mantém os bytes', async () => {
    const c = await cenario();
    // A que a SEFAZ tem (montada antes, como um caminho que remontava) e a que o integrador gravou, com outro conteúdo.
    const naSefaz = await c.emissor.assinar(n(11, { cNF: '31415926' }));
    expect((await c.emissor.cliente.autorizar(naSefaz.xml)).tipo).toBe('autorizado');
    const t = await c.store.travar('nfe', 'local', 60_000);
    if (t === undefined) throw new Error('sem trava');
    const local = await c.emissor.assinar(n(11, { cNF: '31415926', natOp: 'OUTRA NATUREZA' }));
    expect(local.id).toBe(naSefaz.id);
    await c.store.gravar(t, { xml: local.xml, id: local.id, meta: {} });
    await c.store.soltar(t);
    const d = await c.emissor.retomar('local');
    if (d?.tipo !== 'divergente') throw new Error(`esperava divergente, veio ${d?.tipo}`);
    expect([d.cStat, d.chaveRegistrada]).toEqual([undefined, local.id]);
    expect(await c.store.ler('nfe', 'local')).toBeDefined();
    expect(autorizacoes(c)).toBe(1);
  });

  test('primeiro envio sem resposta e outra NF-e na chave: divergente, não erro de rede', async () => {
    const c = await cenario();
    const naSefaz = await c.emissor.assinar(n(12, { cNF: '31415926' }));
    expect((await c.emissor.cliente.autorizar(naSefaz.xml)).tipo).toBe('autorizado');
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
    const d = await c.emissor.emitir('local', n(12, { cNF: '31415926', natOp: 'OUTRA NATUREZA' }));
    expect(d.tipo).toBe('divergente');
    expect(noSim(c, 12)).toHaveLength(1);
    expect(await c.store.ler('nfe', 'local')).toBeDefined();
  });

  test('cancelada fora antes da retomada: guarda com situacaoAtual cancelado, nunca como nota ativa', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
    expect((await c.emissor.emitir('nota-13', n(13))).tipo).toBe('pendente');
    const naSefaz = noSim(c, 13)[0];
    if (naSefaz === undefined) throw new Error('não autorizou');
    c.clock.avancar(60_000);
    const canc = await c.emissor.cliente.cancelar({
      chave: naSefaz.chave,
      nProt: naSefaz.nProt as string,
      xJust: 'CANCELAMENTO FORA DO FLUXO DE TESTE',
    });
    expect(canc.tipo).toBe('autorizado');
    const d = autorizado(await c.emissor.retomar('nota-13'));
    expect([d.cStat, d.situacaoAtual]).toEqual(['100', 'cancelado']);
    expect(d.proc).toContain(naSefaz.xml);
    expect(c.guardados).toHaveLength(1);
    expect(await c.store.ler('nfe', 'nota-13')).toBeUndefined();
  });

  test('a retomada vai ao autorizador da chave (SVC), depois de reiniciar, sem opção de contingência', async () => {
    const c = await cenario();
    c.sim.definirContingencia('SVC-AN');
    const contingencia = { tpEmis: '6', dhCont: c.clock.agora(), xJust: 'SEFAZ DA UF FORA DO AR NO TESTE' } as const;
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
    expect((await c.emissor.emitir('nota-14', n(14, { contingencia }))).tipo).toBe('pendente');
    // A UF segue fora do ar (108): só o autorizador da chave responde.
    const depois = await c.novoEmissor();
    const d = autorizado(await depois.retomar('nota-14'));
    expect(d.id.charAt(34)).toBe('6');
    expect(c.caminhos.at(-1)).toBe('/svc/ws/NFeConsultaProtocolo4');
    expect(c.caminhos.filter((p) => p.startsWith('/uf/'))).toEqual([]);
  });

  test('rejeição da SEFAZ descarta os bytes; a próxima monta de novo e autoriza', async () => {
    const c = await cenario();
    c.sim.definirParalisacao('108');
    const d = await c.emissor.emitir('nota-15', n(15));
    expect([d.tipo, d.tipo === 'recusado' && d.cStat]).toEqual(['recusado', '108']);
    expect(await c.store.ler('nfe', 'nota-15')).toBeUndefined();
    c.sim.definirParalisacao(undefined);
    autorizado(await c.emissor.emitir('nota-15', n(15)));
    expect(c.conhecidaAoGravar).toEqual([false, false]);
  });

  test('formulário de segurança (FS-IA, FS-DA) e EPEC com o serviço paralisado: pendente, com os bytes', async () => {
    const c = await cenario();
    c.sim.definirParalisacao('108');
    for (const [i, tpEmis] of (['2', '4', '5'] as const).entries()) {
      const contingencia = { tpEmis, dhCont: c.clock.agora(), xJust: 'SEFAZ DA UF FORA DO AR NO TESTE' };
      const ref = `impressa-${tpEmis}`;
      const d = await c.emissor.emitir(ref, n(60 + i, { contingencia }));
      expect([tpEmis, d.tipo, d.tipo === 'pendente' && d.cStat]).toEqual([tpEmis, 'pendente', '108']);
      expect((await c.store.ler('nfe', ref))?.id).toBe(d.id);
    }
    c.sim.definirParalisacao(undefined);
    c.clock.avancar(6 * 60_000);
    // O papel já circula: o descarte recusa sem consultar, e só a opção explícita libera.
    const antes = c.caminhos.length;
    for (const tpEmis of ['2', '4', '5']) {
      const r = await c.emissor.descartar(`impressa-${tpEmis}`);
      expect(r).toMatchObject({ tipo: 'mantido', motivo: 'impresso' });
      expect(await c.store.ler('nfe', `impressa-${tpEmis}`)).toBeDefined();
    }
    expect(c.caminhos).toHaveLength(antes);
    expect(await c.emissor.descartar('impressa-2', { mesmoImpresso: true })).toMatchObject({ motivo: 'sem-rejeicao' });
    await gravarRejeicao(c.store, 'nfe', 'impressa-2');
    c.clock.avancar(6 * 60_000);
    expect(await c.emissor.descartar('impressa-2', { mesmoImpresso: true })).toMatchObject({ tipo: 'descartado' });
    expect(autorizado(await c.emissor.retomar('impressa-5')).id.charAt(34)).toBe('5');
  });

  test('EPEC: 468 mantém a nota; registrado o evento dos bytes gravados, a retomada autoriza a mesma chave', async () => {
    const c = await cenario();
    const contingencia = { tpEmis: '4', dhCont: c.clock.agora(), xJust: 'SEFAZ DA UF FORA DO AR NO TESTE' } as const;
    const d = await c.emissor.emitir('epec', n(66, { contingencia }));
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '468' });
    const gravado = await c.store.ler('nfe', 'epec');
    if (gravado === undefined) throw new Error('os bytes foram descartados');
    const epec = montarEpec(gravado.xml, { relogio: c.clock });
    if (!epec.ok) throw new Error(JSON.stringify(epec.ocorrencias));
    const evento = await assinarEpec(epec.valor, emitente.assinador);
    expect((await c.emissor.cliente.registrarEpec(evento)).tipo).toBe('autorizado');
    expect(autorizado(await c.emissor.retomar('epec')).id).toBe(gravado.id);
  });

  test('EPEC: rejeitada por erro da nota, a corrigida com o mesmo cNF e a mesma emissão autoriza na mesma chave', async () => {
    let recusa: string | undefined;
    const recusar: RegraSim<ContextoAutorizacao> = {
      id: 'TESTE',
      fonte: 'recusa forçada pelo teste',
      conferir: () => (recusa === undefined ? undefined : { cStat: recusa }),
    };
    const regras = { ...REGRAS_PADRAO, autorizacao: [recusar, ...REGRAS_PADRAO.autorizacao] };
    const c = await cenario({}, { sim: { regras } });
    const emitidaEm = c.clock.agora();
    const contingencia = { tpEmis: '4', dhCont: emitidaEm, xJust: 'SEFAZ DA UF FORA DO AR NO TESTE' } as const;
    const emitir = (natOp: string, cNF?: string): Promise<DesfechoNfe> =>
      c.emissor.emitir('epec-2', {
        nfe: { ...n(68, { contingencia }), natOp, ...(cNF === undefined ? {} : { cNF }) },
        montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(emitidaEm) }) },
      });
    const primeira = await emitir('VENDA ERRADA', '31415926');
    const gravado = await c.store.ler('nfe', 'epec-2');
    if (gravado === undefined) throw new Error('os bytes foram descartados');
    const epec = montarEpec(gravado.xml, { relogio: c.clock });
    if (!epec.ok) throw new Error(JSON.stringify(epec.ocorrencias));
    await c.emissor.cliente.registrarEpec(await assinarEpec(epec.valor, emitente.assinador));
    recusa = '778';
    expect(await c.emissor.retomar('epec-2')).toMatchObject({ tipo: 'recusado', cStat: '778' });
    expect(await c.store.ler('nfe', 'epec-2')).toBeUndefined();
    recusa = undefined;
    c.clock.avancar(60_000);
    // Com o cNF sorteado a chave muda, e a UF recusa pela divergência com o EPEC.
    expect(await emitir('VENDA')).toMatchObject({ tipo: 'recusado', cStat: '691' });
    expect(autorizado(await emitir('VENDA', '31415926')).id).toBe(primeira.id);
  });

  test('SVC com o serviço paralisado: recusado, sem os bytes, porque o DANFE só sai autorizado', async () => {
    const c = await cenario();
    c.sim.definirContingencia('SVC-AN');
    c.sim.definirParalisacao('108', 'svc');
    const contingencia = { tpEmis: '6', dhCont: c.clock.agora(), xJust: 'SEFAZ DA UF FORA DO AR NO TESTE' } as const;
    expect(await c.emissor.emitir('svc', n(64, { contingencia }))).toMatchObject({ tipo: 'recusado', cStat: '108' });
    expect(await c.store.ler('nfe', 'svc')).toBeUndefined();
  });

  test('dois cliques ao mesmo tempo: um transmite, o outro é recusado sem tocar a SEFAZ', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'atraso', ms: 400 }, { servico: 'NFeAutorizacao', vezes: 1 });
    const outro = await c.novoEmissor();
    const r = await Promise.allSettled([
      c.emissor.emitir('nota-16', n(16)),
      Bun.sleep(100).then(() => outro.emitir('nota-16', n(16))),
    ]);
    expect(r[0].status).toBe('fulfilled');
    expect(r[1].status === 'rejected' && r[1].reason).toBeInstanceOf(ErroTransmissaoEmAndamento);
    expect(noSim(c, 16)).toHaveLength(1);
    expect(autorizacoes(c)).toBe(1);
  });

  describe('retomada automática (o job pelo mesmo caminho do clique)', () => {
    /** Sem resposta: a SEFAZ autoriza e a resposta e a consulta se perdem. A gravação fica parada há 10 minutos. */
    async function semResposta(c: Cenario, ref: string, nNF: number): Promise<void> {
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      expect((await c.emissor.emitir(ref, n(nNF))).tipo).toBe('pendente');
      c.sim.limparFalhas();
      c.clock.avancar(10 * 60_000);
    }

    test('guarda sozinho a nota que a SEFAZ autorizou e cuja resposta se perdeu, pelo pool', async () => {
      const c = await cenario();
      await semResposta(c, 'nota-17', 17);
      const pool = criarPoolDeEmissores({ relogio: c.clock, criar: () => c.novoEmissor() });
      const r = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => pool.usar({ pfx, senha: SENHA }, fn),
        aoAlertar: () => {
          throw new Error('não devia alertar');
        },
      });
      await pool.fechar();
      expect(r.desfechos).toEqual({ resolvida: 1 });
      expect(c.guardados.map((g) => g.ref)).toEqual(['nota-17']);
      expect(noSim(c, 17)).toHaveLength(1);
      expect(await c.store.ler('nfe', 'nota-17')).toBeUndefined();
    });

    test('o job e o clique ao mesmo tempo: um guarda, o outro é recusado sem tocar a SEFAZ', async () => {
      const c = await cenario();
      await semResposta(c, 'nota-18', 18);
      c.sim.injetarFalha({ tipo: 'atraso', ms: 400 }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      const clique = await c.novoEmissor();
      const antes = c.caminhos.length;
      const [job, usuario] = await Promise.allSettled([
        retomarPendentes({
          store: c.store,
          relogio: c.clock,
          usarEmissor: (_r, fn) => fn(c.emissor),
          aoAlertar: () => {},
        }),
        Bun.sleep(100).then(() => clique.emitir('nota-18', n(18))),
      ]);
      expect(job.status === 'fulfilled' && job.value.desfechos).toEqual({ resolvida: 1 });
      expect(usuario.status === 'rejected' && usuario.reason).toBeInstanceOf(ErroTransmissaoEmAndamento);
      expect(c.caminhos.length - antes).toBe(1);
      expect(c.guardados.map((g) => g.ref)).toEqual(['nota-18']);
    });

    test('o clique primeiro: o job não pega a nota com a trava em vigor', async () => {
      const c = await cenario();
      await semResposta(c, 'nota-19', 19);
      c.sim.injetarFalha({ tipo: 'atraso', ms: 400 }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      const clique = c.emissor.emitir('nota-19', n(19));
      await Bun.sleep(100);
      const r = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: () => {},
      });
      autorizado(await clique);
      expect(r.candidatas).toBe(0);
      expect(noSim(c, 19)).toHaveLength(1);
    });

    test('divergente alerta na primeira tentativa e mantém os bytes', async () => {
      const c = await cenario();
      // A SEFAZ tem a chave com outro conteúdo; o integrador gravou a versão local.
      const naSefaz = await c.emissor.assinar(n(20, { cNF: '31415926' }));
      expect((await c.emissor.cliente.autorizar(naSefaz.xml)).tipo).toBe('autorizado');
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      const local = await c.emissor.emitir('b', n(20, { cNF: '31415926', natOp: 'OUTRA NATUREZA' }));
      expect(local.tipo).toBe('pendente');
      c.clock.avancar(10 * 60_000);
      const alertas: Desfecho[] = [];
      const r = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: (_r, ultimo) => {
          alertas.push(ultimo as Desfecho);
        },
      });
      expect(r).toEqual({ candidatas: 1, desfechos: { 'sem-desfecho': 1 }, alertas: 1, adiadas: 0 });
      expect(alertas[0]?.tipo).toBe('divergente');
      expect((await c.store.ler('nfe', 'b'))?.tentativas).toBe(1);
    });
  });

  describe('protocolo sem digVal (o digVal é opcional no protNFe)', () => {
    const IRREGULAR: Contribuinte[] = [
      { UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA', situacao: 'irregular' },
    ];

    function denegado(d: Desfecho | undefined): Extract<DesfechoNfe, { tipo: 'denegado' }> {
      if (d?.tipo !== 'denegado') throw new Error(`esperava denegado, veio ${JSON.stringify(d?.tipo)}`);
      return d as Extract<DesfechoNfe, { tipo: 'denegado' }>;
    }

    test('denegada na resposta: definitiva e guardada, com ou sem digVal, sem consultar', async () => {
      const c = await cenario({}, { sim: { cadastro: IRREGULAR } });
      const com = denegado(await c.emissor.emitir('nota-30', n(30)));
      expect([com.cStat, com.conteudo]).toEqual(['301', 'confere']);
      expect(com.proc).toBe(com.protocolo.nfeProc as string);
      expect(com.proc).toContain(com.xml);

      c.sim.definirProtocoloSemDigVal('denegacao');
      const antes = c.caminhos.length;
      const sem = denegado(await c.emissor.emitir('nota-31', n(31)));
      expect([sem.cStat, sem.conteudo, sem.proc]).toEqual(['301', 'sem-digval', undefined]);
      expect(sem.protocolo.digVal).toBeUndefined();
      expect(sem.protocolo.protNFe).toContain('<cStat>301</cStat>');
      expect(sem.protocolo.nProt).toMatch(/^[0-9]{15}$/);
      // Os bytes do desfecho são os gravados, e o simulador registrou a denegação com eles.
      expect(sem.xml).toBe(noSim(c, 31)[0]?.xml as string);
      expect(c.caminhos.slice(antes)).toEqual(['/uf/ws/NFeAutorizacao4']);
      expect(c.guardados.map((g) => [g.ref, g.desfecho.tipo])).toEqual([
        ['nota-30', 'denegado'],
        ['nota-31', 'denegado'],
      ]);
      expect(await c.store.ler('nfe', 'nota-31')).toBeUndefined();
    });

    test('denegada, resposta perdida e consulta sem digVal: a retomada conclui, sem repetir para sempre', async () => {
      const c = await cenario({}, { sim: { cadastro: IRREGULAR } });
      c.sim.definirProtocoloSemDigVal('denegacao');
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'NFeAutorizacao', vezes: 1 });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo', vezes: 1 });
      expect((await c.emissor.emitir('nota-32', n(32))).tipo).toBe('pendente');
      c.clock.avancar(10 * 60_000);
      const r = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: () => {
          throw new Error('não devia alertar');
        },
      });
      expect(r.desfechos).toEqual({ resolvida: 1 });
      const d = denegado(c.guardados[0]?.desfecho);
      expect([d.conteudo, d.proc, d.cStat]).toEqual(['sem-digval', undefined, '301']);
      expect(await c.store.ler('nfe', 'nota-32')).toBeUndefined();
      expect(autorizacoes(c)).toBe(1);
    });

    test('a chave denegada com outro conteúdo: denegado com conteudo difere, e o número sai como denegado', async () => {
      const c = await cenario({}, { sim: { cadastro: IRREGULAR } });
      const naSefaz = await c.emissor.assinar(n(33, { cNF: '27182818' }));
      expect((await c.emissor.cliente.autorizar(naSefaz.xml)).tipo).toBe('denegado');
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: 1 });
      const d = denegado(await c.emissor.emitir('nota-33', n(33, { cNF: '27182818', natOp: 'OUTRA NATUREZA' })));
      expect([d.conteudo, d.proc]).toEqual(['difere', undefined]);
      expect(d.xml).not.toBe(naSefaz.xml);
      expect(d.protocolo.digVal).toBe(noSim(c, 33)[0]?.digVal as string);
      expect(c.guardados.map((g) => g.ref)).toEqual(['nota-33']);
    });

    test('autorizada sem digVal na resposta e com digVal na consulta: a consulta prova e guarda', async () => {
      const c = await cenario();
      c.sim.definirProtocoloSemDigVal('todos', 'autorizacao');
      const d = autorizado(await c.emissor.emitir('nota-34', n(34)));
      expect(d.proc).toContain(noSim(c, 34)[0]?.xml as string);
      expect(c.caminhos).toEqual(['/uf/ws/NFeAutorizacao4', '/uf/ws/NFeConsultaProtocolo4']);
    });

    test('autorizada sem digVal nem na consulta: divergente sem-digval, bytes mantidos, alerta na primeira retomada', async () => {
      const c = await cenario();
      c.sim.definirProtocoloSemDigVal('todos');
      const d = await c.emissor.emitir('nota-35', n(35));
      if (d.tipo !== 'divergente') throw new Error(`esperava divergente, veio ${d.tipo}`);
      expect([d.conteudo, d.cStat, d.chaveRegistrada]).toEqual(['sem-digval', '100', undefined]);
      expect(c.guardados).toHaveLength(0);
      expect((await c.store.ler('nfe', 'nota-35'))?.xml).toBe(noSim(c, 35)[0]?.xml as string);
      expect(autorizacoes(c)).toBe(1);

      c.clock.avancar(10 * 60_000);
      const alertas: Desfecho[] = [];
      const job = () =>
        retomarPendentes({
          store: c.store,
          relogio: c.clock,
          usarEmissor: (_r, fn) => fn(c.emissor),
          aoAlertar: (_r, ultimo) => {
            alertas.push(ultimo as Desfecho);
          },
        });
      expect((await job()).alertas).toBe(1);
      expect(alertas[0]).toMatchObject({ tipo: 'divergente', conteudo: 'sem-digval' });
      // Se a SEFAZ passa a mandar o digVal, a próxima tentativa prova o conteúdo e guarda.
      c.sim.definirProtocoloSemDigVal(undefined);
      c.clock.avancar(2 * 60 * 60_000);
      expect((await job()).desfechos).toEqual({ resolvida: 1 });
      expect(autorizado(c.guardados[0]?.desfecho).id).toBe(d.id);
      expect(autorizacoes(c)).toBe(1);
    });
  });

  describe('cancelamento com recuperação', () => {
    test('sem resposta e depois 573 ou 580: o evento vem da consulta, nunca do cStat', async () => {
      const c = await cenario({ timeoutMs: 400 });
      const d = autorizado(await c.emissor.emitir('nota-21', n(21)));
      c.clock.avancar(60_000);
      c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'RecepcaoEvento' });
      const pedido = { chave: d.id, nProt: d.protocolo.nProt, xJust: 'CANCELAMENTO DE TESTE SINTETICO' };
      const r = await c.emissor.cancelar(pedido);
      if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
      expect([r.recuperado, r.cStat, r.evento.nProt]).toEqual([true, '135', c.sim.inspecao.eventos(d.id)[0]?.nProt]);
      // De novo: a SEFAZ responde 573 ou 580, e a consulta confirma o mesmo evento.
      const denovo = await c.emissor.cancelar(pedido);
      if (denovo.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${denovo.tipo}`);
      // A segunda resposta foi recusa (senão viria `recuperado: false`), e o evento é o mesmo, lido da consulta.
      expect([denovo.recuperado, denovo.procEvento]).toEqual([true, r.procEvento]);
      expect(c.caminhos.filter((p) => p.endsWith('/NFeRecepcaoEvento4'))).toHaveLength(2);
    });

    test('sem nProt: tira da consulta; já cancelada, devolve o evento; não consta, recusa', async () => {
      const c = await cenario();
      const d = autorizado(await c.emissor.emitir('nota-22', n(22)));
      c.clock.avancar(60_000);
      const r = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
      expect(r.tipo === 'registrado' && r.recuperado).toBe(false);
      const outra = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
      expect(outra.tipo === 'registrado' && outra.recuperado).toBe(true);
      expect(c.caminhos.filter((p) => p.endsWith('/NFeRecepcaoEvento4'))).toHaveLength(1);
      const inedita = await c.emissor.assinar(n(23));
      const nada = await c.emissor.cancelar({ chave: inedita.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
      expect([nada.tipo, nada.tipo === 'recusado' && nada.cStat]).toEqual(['recusado', '217']);
    });

    test('sem resposta e sem o evento na consulta: pendente, com o erro do pedido', async () => {
      const c = await cenario({ timeoutMs: 400 });
      const d = autorizado(await c.emissor.emitir('nota-24', n(24)));
      c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'RecepcaoEvento' });
      const r = await c.emissor.cancelar({ chave: d.id, nProt: d.protocolo.nProt, xJust: 'CANCELAMENTO DE TESTE' });
      expect([r.tipo, r.tipo === 'pendente' && r.motivo]).toEqual(['pendente', 'sem-resposta']);
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'RecepcaoEvento' });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo' });
      const semNada = await c.emissor.cancelar({
        chave: d.id,
        nProt: d.protocolo.nProt,
        xJust: 'CANCELAMENTO DE TESTE',
      });
      expect(semNada.tipo).toBe('pendente');
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NfeConsultaProtocolo' });
      const semConsulta = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE' });
      expect(semConsulta.tipo).toBe('pendente');
    });
  });

  describe('carta de correção com recuperação', () => {
    const cce = (chave: string, xCorrecao = 'CORRECAO DE TESTE SINTETICO') => ({ chave, xCorrecao, nSeqEvento: 1 });

    test('sem resposta e depois 573: o evento vem da consulta, nunca do cStat', async () => {
      const c = await cenario({ timeoutMs: 400 });
      const d = autorizado(await c.emissor.emitir('nota-25', n(25)));
      c.clock.avancar(60_000);
      c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'RecepcaoEvento' });
      const r = await c.emissor.cartaCorrecao(cce(d.id));
      if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
      expect([r.recuperado, r.cStat, r.evento.tpEvento, r.evento.nSeqEvento]).toEqual([true, '135', '110110', '1']);
      // De novo: a SEFAZ responde 573, e a consulta confirma a mesma correção.
      const denovo = await c.emissor.cartaCorrecao(cce(d.id));
      expect(denovo.tipo === 'registrado' && [denovo.recuperado, denovo.procEvento]).toEqual([true, r.procEvento]);
      expect(c.caminhos.filter((p) => p.endsWith('/NFeRecepcaoEvento4'))).toHaveLength(2);
    });

    test('recusada por evento já registrado com outro texto na mesma sequência: recusado, com o 573', async () => {
      const c = await cenario();
      const d = autorizado(await c.emissor.emitir('nota-26', n(26)));
      c.clock.avancar(60_000);
      const r = await c.emissor.cartaCorrecao(cce(d.id));
      expect([r.tipo, r.tipo === 'registrado' && r.recuperado]).toEqual(['registrado', false]);
      const outra = await c.emissor.cartaCorrecao(cce(d.id, 'OUTRA CORRECAO DE TESTE SINTETICO'));
      expect([outra.tipo, outra.tipo === 'recusado' && outra.cStat]).toEqual(['recusado', '573']);
      // O 573 não decide sozinho: a consulta mostrou a sequência com outro texto.
      expect(outra.tipo === 'recusado' && outra.bruto.tipo === 'autorizado' && 'situacao' in outra.bruto.valor).toBe(
        true,
      );
      // A sequência seguinte é outra CC-e, registrada normalmente.
      const seguinte = await c.emissor.cartaCorrecao({
        ...cce(d.id, 'OUTRA CORRECAO DE TESTE SINTETICO'),
        nSeqEvento: 2,
      });
      expect(seguinte.tipo === 'registrado' && seguinte.evento.nSeqEvento).toBe('2');
    });

    test('sem resposta e sem o evento na consulta: pendente, com o erro do pedido', async () => {
      const c = await cenario({ timeoutMs: 400 });
      const d = autorizado(await c.emissor.emitir('nota-27', n(27)));
      c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'RecepcaoEvento' });
      const r = await c.emissor.cartaCorrecao(cce(d.id));
      expect([r.tipo, r.tipo === 'pendente' && r.motivo]).toEqual(['pendente', 'sem-resposta']);
      expect(r.tipo === 'pendente' && r.causa).toBeInstanceOf(Error);
    });
  });

  test('pdf pelo @sinete/da injetado', async () => {
    let chamadas = 0;
    const c = await cenario({
      da: {
        danfe: (xml: string, o?: object) => {
          chamadas++;
          return da.danfe(xml, o);
        },
        gerarPdf: da.gerarPdf,
      },
    });
    const d = autorizado(await c.emissor.emitir('nota-25', n(25)));
    expect(await c.emissor.pdf(d.proc)).toEqual(da.gerarPdf(da.danfe(d.proc)));
    expect(chamadas).toBe(1);
  });

  test('emitente de outro CNPJ-base que o certificado: ErroDeValidacao antes de gravar (F03, rejeição 213)', async () => {
    const c = await cenario();
    const outro = n(46, { emitente: { ...n(46).emitente, CNPJ: CNPJ_DEST } as DadosNfe['emitente'] });
    const e = await c.emissor.emitir('nota-46', outro).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ErroDeValidacao);
    expect((e as ErroDeValidacao).ocorrencias).toEqual([
      expect.objectContaining({ caminho: 'emitente.CNPJ', code: 'emitente_difere_do_certificado', origem: 'entrada' }),
    ]);
    expect(await c.store.ler('nfe', 'nota-46')).toBeUndefined();
    expect(autorizacoes(c)).toBe(0);
  });

  describe('recusa repetida: a mesma nota recusada volta à SEFAZ até o limite dentro da janela', () => {
    /** Emitente fora do cadastro habilitado: a SEFAZ responde 203 (MOC 7.0 Anexo I, RV 1C17-34). */
    const cadastro = (): Contribuinte[] => [
      { UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA', situacao: 'nao-habilitado' },
    ];
    /** Mesmos bytes a cada montagem: cNF e data de emissão fixos. */
    const fixa = (nNF: number, extra: Partial<DadosNfe> = {}) => ({
      nfe: n(nNF, { cNF: '31415926', ...extra }),
      montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(EMISSAO) }) },
    });
    const repetida = async (p: Promise<unknown>): Promise<ErroRecusaRepetida> => {
      try {
        await p;
      } catch (e) {
        if (e instanceof ErroRecusaRepetida) return e;
        throw e;
      }
      throw new Error('esperava ErroRecusaRepetida');
    };

    /** Emite a mesma entrada `vezes` vezes e confere que cada uma foi à SEFAZ e voltou recusada. */
    const recusadas = async (e: { emitir: EmissorNfe['emitir'] }, ref: string, entrada: () => unknown, vezes = 3) => {
      for (let i = 0; i < vezes; i++) {
        const d = await e.emitir(ref, entrada() as Parameters<EmissorNfe['emitir']>[1]);
        expect([d.tipo, d.tipo === 'recusado' && d.cStat]).toEqual(['recusado', '203']);
      }
    };

    test('três recusas iguais vão à SEFAZ; a quarta é barrada, também em outro processo; a nota corrigida vai', async () => {
      const c = await cenario({}, { sim: { cadastro: cadastro() } });
      await recusadas(c.emissor, 'nota-40', () => fixa(40));
      expect(autorizacoes(c)).toBe(3);
      const outro = await c.novoEmissor();
      const e = await repetida(outro.emitir('nota-40', fixa(40)));
      expect(ehErroSinete(e, 'recusa_repetida')).toBe(true);
      expect(e.detalhes).toMatchObject({ tipo: 'nfe', cStat: '203', vezes: 3, limite: 3, janelaMs: 3_600_000 });
      expect(autorizacoes(c)).toBe(3);
      expect(await c.store.ler('nfe', 'nota-40')).toBeUndefined();
      // A nota mudou (outro conteúdo): vai à SEFAZ e recomeça a conta.
      const corrigida = await outro.emitir('nota-40', fixa(40, { natOp: 'VENDA DE MERCADORIA ADQUIRIDA' }));
      expect(corrigida.tipo).toBe('recusado');
      expect(autorizacoes(c)).toBe(4);
      expect((await c.store.recusaRecente?.('nfe', 'nota-40', 3_600_000))?.vezes).toBe(1);
    });

    test('o erro da barreira traz o motivo da SEFAZ sem a marca que a retomada guarda', async () => {
      const c = await cenario({}, { sim: { cadastro: cadastro() } });
      await recusadas(c.emissor, 'nota-40', () => fixa(40));
      const r = await c.store.recusaRecente?.('nfe', 'nota-40', 3_600_000);
      if (r === undefined) throw new Error('esperava a recusa');
      const marcada = { digest: r.digest, cStat: r.cStat, xMotivo: `[avisado] ${r.xMotivo}` };
      await c.store.registrarRecusa?.('nfe', 'nota-40', marcada, 3_600_000);
      const e = await repetida(c.emissor.emitir('nota-40', fixa(40)));
      expect(e.detalhes).toMatchObject({ xMotivo: r.xMotivo });
      expect(`${e.message} ${JSON.stringify(e)}`).not.toContain('[avisado]');
    });

    test('quem remonta a cada tentativa (hora de agora, cNF novo) também é contado; o conteúdo corrigido vai', async () => {
      const c = await cenario({}, { sim: { cadastro: cadastro() } });
      const agora = () => ({ nfe: n(47), montagem: { tempo: contextoDeTempo({ emissao: c.clock }) } });
      const primeira = await c.emissor.assinar(agora());
      for (let i = 0; i < 3; i++) {
        c.clock.avancar(90_000);
        expect((await c.emissor.emitir('nota-47', agora())).tipo).toBe('recusado');
      }
      c.clock.avancar(90_000);
      const outra = await c.emissor.assinar(agora());
      expect(outra.xml).not.toBe(primeira.xml);
      const e = await repetida(c.emissor.emitir('nota-47', agora()));
      expect(e.detalhes).toMatchObject({ cStat: '203', vezes: 3 });
      expect(autorizacoes(c)).toBe(3);
      const corrigida = await c.emissor.emitir('nota-47', {
        nfe: n(47, { natOp: 'VENDA DE MERCADORIA ADQUIRIDA' }),
        montagem: { tempo: contextoDeTempo({ emissao: c.clock }) },
      });
      expect(corrigida.tipo).toBe('recusado');
      expect(autorizacoes(c)).toBe(4);
    });

    test('depois de corrigir o cadastro, a mesma nota vai abaixo do limite; acima, com reenviarRecusado', async () => {
      const cad = cadastro();
      const c = await cenario({}, { sim: { cadastro: cad } });
      expect((await c.emissor.emitir('nota-41', fixa(41))).tipo).toBe('recusado');
      cad[0] = { ...(cad[0] as Contribuinte), situacao: 'habilitado' };
      autorizado(await c.emissor.emitir('nota-41', fixa(41)));
      expect(autorizacoes(c)).toBe(2);

      cad[0] = { ...(cad[0] as Contribuinte), situacao: 'nao-habilitado' };
      await recusadas(c.emissor, 'nota-48', () => fixa(48));
      cad[0] = { ...(cad[0] as Contribuinte), situacao: 'habilitado' };
      await repetida(c.emissor.emitir('nota-48', fixa(48)));
      autorizado(await c.emissor.emitir('nota-48', fixa(48), { reenviarRecusado: true }));
      expect(autorizacoes(c)).toBe(6);
    });

    test('a janela conta desde a primeira recusa, pelo relógio do banco; janela e limite são configuráveis', async () => {
      const c = await cenario({}, { sim: { cadastro: cadastro() } });
      await recusadas(c.emissor, 'nota-42', () => fixa(42));
      c.clock.avancar(59 * 60_000);
      await repetida(c.emissor.emitir('nota-42', fixa(42)));
      c.clock.avancar(2 * 60_000);
      // Passou uma hora desde a primeira: a conta recomeça.
      expect((await c.emissor.emitir('nota-42', fixa(42))).tipo).toBe('recusado');
      expect((await c.store.recusaRecente?.('nfe', 'nota-42', 3_600_000))?.vezes).toBe(1);
      await recusadas(c.emissor, 'nota-42', () => fixa(42), 2);
      await repetida(c.emissor.emitir('nota-42', fixa(42)));
      const curta = await c.novoEmissor({ recusaRepetida: { janelaMs: 60_000 } });
      c.clock.avancar(61_000);
      expect((await curta.emitir('nota-42', fixa(42))).tipo).toBe('recusado');
      const rigida = await c.novoEmissor({ recusaRepetida: { limite: 1 } });
      await repetida(rigida.emitir('nota-42', fixa(42)));
      expect(autorizacoes(c)).toBe(7);
      await expect(c.novoEmissor({ recusaRepetida: { limite: 0 } })).rejects.toBeInstanceOf(ErroDeConfiguracao);
      await expect(c.novoEmissor({ recusaRepetida: { limite: 1.5 } })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    });

    test('serviço paralisado (108) não é da nota: os mesmos bytes vão de novo', async () => {
      const c = await cenario();
      c.sim.definirParalisacao('108');
      expect((await c.emissor.emitir('nota-43', fixa(43))).tipo).toBe('recusado');
      c.sim.definirParalisacao(undefined);
      autorizado(await c.emissor.emitir('nota-43', fixa(43)));
    });

    test('recusaRepetida: false desliga; store com um método só é recusado', async () => {
      const c = await cenario({ recusaRepetida: false }, { sim: { cadastro: cadastro() } });
      expect((await c.emissor.emitir('nota-44', fixa(44))).tipo).toBe('recusado');
      expect((await c.emissor.emitir('nota-44', fixa(44))).tipo).toBe('recusado');
      expect(autorizacoes(c)).toBe(2);
      const { recusaRecente: _r, ...meio } = criarMemoriaStore();
      await expect(c.novoEmissor({ store: meio })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    });

    test('a retomada dos bytes gravados nunca é barrada', async () => {
      const c = await cenario();
      const { xml, id } = await c.emissor.assinar(fixa(45));
      const t = await c.store.travar('nfe', 'nota-45', 60_000);
      if (t === undefined) throw new Error('sem trava');
      await c.store.gravar(t, { xml, id, meta: {} });
      await c.store.soltar(t);
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(conteudoNfe(xml)))),
        (b) => b.toString(16).padStart(2, '0'),
      ).join('');
      for (let i = 0; i < 3; i++) {
        await c.store.registrarRecusa?.('nfe', 'nota-45', { digest, cStat: '203', xMotivo: 'x' }, 3_600_000);
      }
      autorizado(await c.emissor.retomar('nota-45'));
    });
  });
});
