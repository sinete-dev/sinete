/**
 * `criarEmissorMdfe` contra o `@sinete/sefaz-sim` em HTTPS com mTLS, com o PFX sintético de um produtor rural (e-CPF) e
 * os bytes gravados no adaptador em memória. Os cenários são os de transmissão de um integrador em produção (autorizado
 * e sem resposta, a retomada depois de reiniciar guarda com os mesmos bytes; dois cliques) e os do protocolo do MDF-e:
 * encerrado ou cancelado fora, divergente, cancelamento com recuperação.
 */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { ErroDeValidacao, relogioManual } from '@sinete/core';
import * as da from '@sinete/da/mdfe';
import type { InclusaoDfePedido } from '@sinete/mdfe';
import type { CertificadoSintetico, SefazSim } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  iniciarServidorSefazSim,
  pfxSintetico,
  redirecionarParaSim,
} from '@sinete/sefaz-sim';
import type { RespostaTransporte } from '@sinete/transport';
import { criarTransporte, ErroTransporte } from '@sinete/transport';
import type { Desfecho, EmissorRetomavel, TransmissaoStore } from '../src/index.ts';
import { ErroTransmissaoEmAndamento, retomarPendentes } from '../src/index.ts';
import type { DesfechoMdfe, EmissorMdfe, EmissorMdfeOpcoes } from '../src/mdfe.ts';
import { criarEmissorMdfe } from '../src/mdfe.ts';
import type { BancoMemoria } from '../src/memoria.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import { CPF_CONDUTOR, CPF_EMIT, cargaPropria, carregamentoPosterior, chaveDoc, EMISSAO } from './helpers/mdfe.ts';
import { trocarPorRecusa } from './helpers/resposta.ts';

type Doc = InclusaoDfePedido['documentos'][number];

const SENHA = 'senha-sintetica';

let ac: CertificadoSintetico;
let servidor: CertificadoSintetico;
let pfx: Uint8Array;
const fechar: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const produtor = await certificadoSintetico({ relogio: clock, papel: 'titular', cpf: CPF_EMIT, emissor: ac });
  servidor = await certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac });
  pfx = pfxSintetico(produtor, SENHA, { cadeia: [ac] });
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0)) await f();
});

interface Cenario {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  readonly banco: BancoMemoria;
  readonly store: TransmissaoStore;
  readonly emissor: EmissorMdfe;
  readonly guardados: { readonly ref: string; readonly desfecho: Desfecho }[];
  readonly caminhos: string[];
  novoEmissor(): Promise<EmissorMdfe>;
}

async function cenario(
  extra: Partial<EmissorMdfeOpcoes> = {},
  depois?: (caminho: string) => void,
  responder?: (caminho: string, resposta: RespostaTransporte) => RespostaTransporte,
): Promise<Cenario> {
  const clock = relogioManual(EMISSAO);
  const sim = criarSefazSim({ relogio: clock, uf: 'MT' });
  const server = await iniciarServidorSefazSim(sim, { certificado: servidor.pem, chave: servidor.chavePem });
  const banco = criarBancoMemoria();
  const guardados: Cenario['guardados'] = [];
  const caminhos: string[] = [];
  const emissores: EmissorMdfe[] = [];
  const novoEmissor = async (): Promise<EmissorMdfe> => {
    const e = await criarEmissorMdfe({
      pfx,
      senha: SENHA,
      ambiente: 'homologacao',
      relogio: clock,
      store: criarMemoriaStore({ relogio: clock, banco }),
      aoDecidir: (r, desfecho) => {
        guardados.push({ ref: r.ref, desfecho });
      },
      transporte: ({ politica: _policy, ...o }) => {
        const real = criarTransporte({ ...o, acsAdicionais: [ac.pem] });
        return redirecionarParaSim(
          {
            capacidades: real.capacidades,
            enviar: async (r) => {
              const caminho = new URL(r.url).pathname;
              caminhos.push(caminho);
              const resposta = await real.enviar(r);
              depois?.(caminho);
              return responder?.(caminho, resposta) ?? resposta;
            },
            fechar: () => real.fechar(),
          },
          server.urlBase,
        );
      },
      ...extra,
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
    caminhos,
    novoEmissor,
  };
}

const recepcoes = (c: Cenario): number => c.caminhos.filter((p) => p.endsWith('/MDFeRecepcaoSinc')).length;

function autorizado(d: Desfecho | undefined): Extract<DesfechoMdfe, { tipo: 'autorizado' }> {
  if (d?.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${JSON.stringify(d?.tipo)}`);
  return d as Extract<DesfechoMdfe, { tipo: 'autorizado' }>;
}

const encerramento = (d: Extract<DesfechoMdfe, { tipo: 'autorizado' }>) => ({
  chave: d.id,
  nProt: d.protocolo.nProt ?? '',
  uf: 'SP',
  cMun: '3550308',
});

describe('criarEmissorMdfe contra a SEFAZ simulada, HTTPS com mTLS', () => {
  test('emitir guarda com os bytes gravados; consulta, encerramento, DAMDFE e não encerrados pelo emissor', async () => {
    const c = await cenario();
    expect(c.emissor.titular.cpf).toBe(CPF_EMIT);
    const d = autorizado(await c.emissor.emitir('mdfe-1', cargaPropria()));
    expect(c.guardados.map((g) => g.ref)).toEqual(['mdfe-1']);
    expect(d.proc).toContain(c.sim.inspecao.mdfe(d.id)?.xml as string);
    expect(await c.store.ler('mdfe', 'mdfe-1')).toBeUndefined();
    const q = await c.emissor.consultar(d.id);
    expect(q.tipo).toBe('autorizado');
    const abertos = await c.emissor.cliente.consultarNaoEncerrados();
    expect(abertos.tipo === 'autorizado' && abertos.valor.map((m) => m.chMDFe)).toEqual([d.id]);
    c.clock.avancar(3_600_000);
    const enc = await c.emissor.encerrar(encerramento(d));
    expect([enc.tipo, enc.cStat]).toEqual(['registrado', '135']);
    const pdf = await c.emissor.pdf(d.proc);
    expect(pdf).toEqual(da.gerarPdf(da.damdfe(d.proc)));
  });

  test('a SEFAZ autoriza e a rede cai: a retomada, depois de reiniciar, guarda o MDF-e com os mesmos bytes', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'MDFeRecepcaoSinc', vezes: 1 });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeConsulta', vezes: Infinity });
    const p = await c.emissor.emitir('mdfe-2', cargaPropria({ nMDF: 2 }));
    expect([p.tipo, p.tipo === 'pendente' && p.motivo]).toEqual(['pendente', 'sem-resposta']);
    const gravado = await c.store.ler('mdfe', 'mdfe-2');
    expect(c.sim.inspecao.mdfe(gravado?.id as string)?.xml).toBe(gravado?.xml as string);
    c.sim.limparFalhas();
    c.clock.avancar(5 * 60_000);
    const depois = await c.novoEmissor();
    const d = autorizado(await depois.emitir('mdfe-2', cargaPropria({ nMDF: 9 })));
    expect(d.id).toBe(gravado?.id as string);
    expect(d.proc).toContain(gravado?.xml as string);
    expect(recepcoes(c)).toBe(1);
    expect(c.guardados.map((g) => g.ref)).toEqual(['mdfe-2']);
    expect(await c.store.ler('mdfe', 'mdfe-2')).toBeUndefined();
  });

  test('dois cliques ao mesmo tempo: um transmite, o outro é recusado', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'atraso', ms: 400 }, { servico: 'MDFeRecepcaoSinc', vezes: 1 });
    const outro = await c.novoEmissor();
    const r = await Promise.allSettled([
      c.emissor.emitir('mdfe-3', cargaPropria({ nMDF: 3 })),
      Bun.sleep(100).then(() => outro.emitir('mdfe-3', cargaPropria({ nMDF: 3 }))),
    ]);
    expect(r[0].status).toBe('fulfilled');
    expect(r[1].status === 'rejected' && r[1].reason).toBeInstanceOf(ErroTransmissaoEmAndamento);
    expect(recepcoes(c)).toBe(1);
  });

  test('não chegou, e envio cancelado depois de sair: a consulta decide', async () => {
    let cancelou = false;
    const c = await cenario({}, (caminho) => {
      if (!caminho.endsWith('/MDFeRecepcaoSinc') || cancelou) return;
      cancelou = true;
      throw new ErroTransporte('cancelado', 'envio cancelado');
    });
    autorizado(await c.emissor.emitir('mdfe-4', cargaPropria({ nMDF: 4 })));
    expect(recepcoes(c)).toBe(1);
    expect(c.caminhos.at(-1)?.endsWith('/MDFeConsulta')).toBe(true);

    const d = await cenario();
    d.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeRecepcaoSinc', vezes: 1 });
    autorizado(await d.emissor.emitir('mdfe-5', cargaPropria({ nMDF: 5 })));
    expect(recepcoes(d)).toBe(2);
  });

  for (const cStat of ['108', '109'] as const) {
    test(`off-line (tpEmis 2) com o serviço em ${cStat}: os bytes ficam no envio e na retomada, e autorizam depois`, async () => {
      let sim: SefazSim | undefined;
      // Só a recepção para: depois da consulta, que diz 217, o reenvio encontra o serviço paralisado.
      const c = await cenario({ montagem: { tpEmis: '2' } }, (caminho) => {
        if (caminho.endsWith('/MDFeConsulta')) sim?.definirParalisacaoMdfe(cStat);
      });
      c.sim.definirParalisacaoMdfe(cStat);
      const d = await c.emissor.emitir('mdfe-6', cargaPropria({ nMDF: 6 }));
      expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat });
      const gravado = await c.store.ler('mdfe', 'mdfe-6');
      if (gravado === undefined) throw new Error('os bytes foram descartados');
      expect(gravado.id).toBe(d.id);

      sim = c.sim;
      sim.definirParalisacaoMdfe(undefined);
      expect(await c.emissor.retomar('mdfe-6')).toMatchObject({ tipo: 'pendente', cStat });
      expect(recepcoes(c)).toBe(2);
      expect((await c.store.ler('mdfe', 'mdfe-6'))?.xml).toBe(gravado.xml);

      sim.definirParalisacaoMdfe(undefined);
      sim = undefined;
      const r = autorizado(await c.emissor.retomar('mdfe-6'));
      expect(r.proc).toContain(gravado.xml.replace(/^<\?xml[^>]*\?>/, ''));
    });
  }

  test('off-line com o MDF-e anterior da placa aberto (611): fica pendente, e autoriza depois do encerramento', async () => {
    const c = await cenario();
    const anterior = autorizado(await c.emissor.emitir('mdfe-8', cargaPropria({ nMDF: 8 })));
    const offline = { mdfe: cargaPropria({ nMDF: 9 }), montagem: { tpEmis: '2' as const } };
    const d = await c.emissor.emitir('mdfe-9', offline);
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '611' });
    // O que o guia da retomada ensina: o desfecho de cada tentativa aparece no usarEmissor, para avisar, e ela continua.
    const emissor: EmissorRetomavel = c.emissor;
    const avisados: string[] = [];
    const executar = () =>
      retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) =>
          fn({
            retomar: async (ref, opcoes) => {
              const r = await emissor.retomar(ref, opcoes);
              if (r?.tipo === 'pendente' && r.cStat === '611') avisados.push(ref);
              return r;
            },
          }),
        aoAlertar: () => {},
      });
    c.clock.avancar(10 * 60_000);
    expect((await executar()).desfechos).toEqual({ 'sem-desfecho': 1 });
    c.clock.avancar(10 * 60_000);
    expect((await executar()).desfechos).toEqual({ 'sem-desfecho': 1 });
    expect(avisados).toEqual(['mdfe-9', 'mdfe-9']);
    c.clock.avancar(60_000);
    expect((await c.emissor.encerrar(encerramento(anterior))).tipo).toBe('registrado');
    expect(autorizado(await c.emissor.retomar('mdfe-9')).id).toBe(d.id);
  });

  test('999 depois de a SEFAZ autorizar: a consulta acha o MDF-e, e ele é guardado', async () => {
    const c = await cenario({}, undefined, (caminho, r) =>
      /Recepcao/i.test(caminho) && !/Evento/i.test(caminho) ? trocarPorRecusa(r, '999', 'protMDFe') : r,
    );
    autorizado(await c.emissor.emitir('mdfe-999', cargaPropria({ nMDF: 12 })));
    expect(c.caminhos.length).toBe(2);
    expect(await c.store.ler('mdfe', 'mdfe-999')).toBeUndefined();
  });

  // Um dia de limpeza da tabela de recusas é o que o guia do store ensinava: a conta some, e as tentativas seguram.
  for (const { dias, limpeza } of [
    { dias: 7, limpeza: false },
    { dias: 3, limpeza: true },
  ]) {
    test(`off-line com a mesma rejeição por ${dias} dias${limpeza ? ', com limpeza diária das recusas' : ''}: abaixo das 30 que bloqueiam o emitente`, async () => {
      const c = await cenario();
      await c.emissor.emitir('mdfe-10', cargaPropria({ nMDF: 10 }));
      const emissor: EmissorRetomavel = c.emissor;
      const recusas: string[] = [];
      const conta = <D extends { tipo: string; cStat?: string } | undefined>(d: D): D => {
        if (d?.tipo === 'pendente' && d.cStat !== undefined) recusas.push(d.cStat);
        return d;
      };
      const offline = { mdfe: cargaPropria({ nMDF: 11 }), montagem: { tpEmis: '2' as const } };
      conta(await c.emissor.emitir('mdfe-11', offline));
      const noDia: number[] = [];
      // O job de um integrador, a cada 15 minutos.
      for (let i = 1; i <= dias * 24 * 4; i++) {
        c.clock.avancar(15 * 60_000);
        if (limpeza && i % (24 * 4) === 0) c.banco.recusas.clear();
        await retomarPendentes({
          store: c.store,
          relogio: c.clock,
          politica: { idadeMaximaMs: dias * 24 * 60 * 60_000 },
          usarEmissor: (_r, fn) => fn({ retomar: async (ref, o) => conta(await emissor.retomar(ref, o)) }),
          aoAlertar: () => {},
        });
        if (i % (24 * 4) === 0) noDia.push(recusas.length);
      }
      expect(new Set(recusas)).toEqual(new Set(['611']));
      // Espaça, mas não para: ainda há tentativas no terceiro dia.
      expect(noDia[2]).toBeGreaterThan(noDia[1] ?? 0);
      expect(recusas.length).toBeLessThanOrEqual(30);
    });
  }

  test('emissão normal com o serviço paralisado: recusado, e os bytes saem', async () => {
    const c = await cenario();
    c.sim.definirParalisacaoMdfe('108');
    expect(await c.emissor.emitir('mdfe-7', cargaPropria({ nMDF: 7 }))).toMatchObject({
      tipo: 'recusado',
      cStat: '108',
    });
    expect(await c.store.ler('mdfe', 'mdfe-7')).toBeUndefined();
  });

  test('encerrado ou cancelado fora: guarda com situacaoAtual', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'MDFeRecepcaoSinc', vezes: 1 });
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeConsulta', vezes: 1 });
    expect((await c.emissor.emitir('mdfe-6', cargaPropria({ nMDF: 6 }))).tipo).toBe('pendente');
    const gravado = await c.store.ler('mdfe', 'mdfe-6');
    const noSim = c.sim.inspecao.mdfe(gravado?.id as string);
    c.clock.avancar(3_600_000);
    const enc = await c.emissor.encerrar({
      chave: noSim?.chave as string,
      nProt: noSim?.nProt as string,
      uf: 'SP',
      cMun: '3550308',
    });
    expect(enc.tipo).toBe('registrado');
    const d = autorizado(await c.emissor.retomar('mdfe-6'));
    expect(d.situacaoAtual).toBe('encerrado');
    expect(c.guardados).toHaveLength(1);

    const outro = await cenario();
    outro.sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'MDFeRecepcaoSinc', vezes: 1 });
    outro.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeConsulta', vezes: 1 });
    expect((await outro.emissor.emitir('mdfe-7', cargaPropria({ nMDF: 7 }))).tipo).toBe('pendente');
    const g = await outro.store.ler('mdfe', 'mdfe-7');
    const canc = await outro.emissor.cancelar({ chave: g?.id as string, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
    expect(canc.tipo === 'registrado' && canc.recuperado).toBe(false);
    expect(autorizado(await outro.emissor.retomar('mdfe-7')).situacaoAtual).toBe('cancelado');
  });

  test('mesma chave com outro conteúdo: divergente, sem reenviar, e os bytes ficam', async () => {
    const c = await cenario();
    const primeiro = autorizado(await c.emissor.emitir('a', cargaPropria({ nMDF: 8, cMDF: '31415926' })));
    const outro = await c.emissor.assinar(
      cargaPropria({ nMDF: 8, cMDF: '31415926', informacoesAdicionais: { infCpl: 'OUTRO CONTEUDO' } }),
    );
    expect(outro.id).toBe(primeiro.id);
    const t = await c.store.travar('mdfe', 'b', 60_000);
    if (t === undefined) throw new Error('sem trava');
    await c.store.gravar(t, { xml: outro.xml, id: outro.id, meta: {} });
    await c.store.soltar(t);
    const d = await c.emissor.retomar('b');
    expect([d?.tipo, d?.tipo === 'divergente' && d.chaveRegistrada]).toEqual(['divergente', outro.id]);
    expect(await c.store.ler('mdfe', 'b')).toBeDefined();
    expect(recepcoes(c)).toBe(1);

    const invalido = await c.emissor.emitir('c', cargaPropria({ nMDF: 9, percurso: [] })).catch((e: unknown) => e);
    expect(invalido).toBeInstanceOf(ErroDeValidacao);
    expect(await c.store.ler('mdfe', 'c')).toBeUndefined();
  });

  test('número usado fora com outro cMDF: 539 no envio e, na retomada, 216 na consulta, os dois divergentes', async () => {
    const c = await cenario();
    // O emitente já tem o MDF-e 30 na SEFAZ, emitido por outro sistema.
    const fora = autorizado(await c.emissor.emitir('fora', cargaPropria({ nMDF: 30, cMDF: '11111111' })));
    const envio = await c.emissor.emitir('local', cargaPropria({ nMDF: 30, cMDF: '22222222' }));
    expect([envio.tipo, envio.tipo === 'divergente' && envio.chaveRegistrada]).toEqual(['divergente', fora.id]);
    // Os bytes ficam e a retomada consulta a chave deles: a SEFAZ acha o número com outro cMDF (216).
    expect(await c.store.ler('mdfe', 'local')).toBeDefined();
    const d = await c.emissor.retomar('local');
    expect(d?.tipo === 'divergente' && d.cStat).toBe('216');
    expect(await c.store.ler('mdfe', 'local')).toBeDefined();
    expect(recepcoes(c)).toBe(2);
  });

  test('protocolo sem digVal: a consulta prova e guarda; sem digVal nem na consulta, divergente com os bytes', async () => {
    const c = await cenario();
    c.sim.definirProtocoloSemDigVal('todos', 'autorizacao');
    const d = autorizado(await c.emissor.emitir('mdfe-20', cargaPropria({ nMDF: 20 })));
    expect(d.proc).toContain(c.sim.inspecao.mdfe(d.id)?.xml as string);
    expect(c.caminhos.at(-1)?.endsWith('/MDFeConsulta')).toBe(true);

    // Outro cenário: o MDF-e não encerrado do primeiro barraria o segundo com a mesma placa (611).
    const o = await cenario();
    o.sim.definirProtocoloSemDigVal('todos');
    const sem = await o.emissor.emitir('mdfe-21', cargaPropria({ nMDF: 21 }));
    if (sem.tipo !== 'divergente') throw new Error(`esperava divergente, veio ${sem.tipo}`);
    expect([sem.conteudo, sem.cStat, sem.situacaoAtual]).toEqual(['sem-digval', '100', undefined]);
    expect((await o.store.ler('mdfe', 'mdfe-21'))?.id).toBe(sem.id);
    expect(o.guardados).toHaveLength(0);
    // Com o digVal de volta na consulta, a retomada prova o conteúdo e guarda, sem reenviar.
    o.sim.definirProtocoloSemDigVal(undefined);
    expect(autorizado(await o.emissor.retomar('mdfe-21')).id).toBe(sem.id);
    expect(recepcoes(o)).toBe(1);
  });

  test('cancelamento sem resposta e duplicado: o evento vem da consulta; DAMDFE com a marca', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-10', cargaPropria({ nMDF: 10 })));
    c.clock.avancar(60_000);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    const pedido = { chave: d.id, nProt: d.protocolo.nProt, xJust: 'CANCELAMENTO DE TESTE SINTETICO' };
    const r = await c.emissor.cancelar(pedido);
    if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
    expect([r.recuperado, r.cStat, r.evento.tpEvento]).toEqual([true, '135', '110111']);
    const denovo = await c.emissor.cancelar(pedido);
    expect(denovo.tipo === 'registrado' && [denovo.recuperado, denovo.procEvento]).toEqual([true, r.procEvento]);
    const pdf = await c.emissor.pdfCancelado(d.proc, r.procEvento);
    expect(pdf).toEqual(da.gerarPdf(da.damdfe(d.proc, { cancelado: r.procEvento })));
    const sem = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
    expect(sem.tipo === 'registrado' && sem.recuperado).toBe(true);
  });

  test('encerramento sem resposta e duplicado: o evento vem da consulta, nunca do cStat', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-13', cargaPropria({ nMDF: 13 })));
    c.clock.avancar(60_000);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    const r = await c.emissor.encerrar(encerramento(d));
    if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
    expect([r.recuperado, r.cStat, r.evento.tpEvento]).toEqual([true, '135', '110112']);
    // De novo: a SEFAZ recusa com 631 (duplicidade de evento), e a consulta confirma o mesmo encerramento.
    const denovo = await c.emissor.encerrar(encerramento(d));
    expect(denovo.tipo === 'registrado' && [denovo.recuperado, denovo.procEvento]).toEqual([true, r.procEvento]);
  });

  test('cancelar um MDF-e encerrado, sem nProt: o pedido sai, e a SEFAZ recusa', async () => {
    const c = await cenario();
    const d = autorizado(await c.emissor.emitir('mdfe-15', cargaPropria({ nMDF: 15 })));
    c.clock.avancar(60_000);
    expect((await c.emissor.encerrar(encerramento(d))).tipo).toBe('registrado');
    const r = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
    expect([r.tipo, r.cStat]).toEqual(['recusado', '609']);
  });

  test('encerramento recusado por evento já registrado em outro município: recusado, com o 631', async () => {
    const c = await cenario();
    const d = autorizado(await c.emissor.emitir('mdfe-14', cargaPropria({ nMDF: 14 })));
    c.clock.avancar(60_000);
    const r = await c.emissor.encerrar(encerramento(d));
    expect([r.tipo, r.tipo === 'registrado' && r.recuperado]).toEqual(['registrado', false]);
    const outro = await c.emissor.encerrar({ ...encerramento(d), cMun: '3509502' });
    expect([outro.tipo, outro.tipo === 'recusado' && outro.cStat]).toEqual(['recusado', '631']);
    // O 631 não decide sozinho: a consulta mostrou o encerramento em outro município.
    expect(outro.tipo === 'recusado' && outro.bruto.tipo === 'autorizado' && 'situacao' in outro.bruto.valor).toBe(
      true,
    );
  });

  test('inclusão de condutor sem resposta: o evento vem da consulta, pelo sequencial e pelo condutor', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-16', cargaPropria({ nMDF: 16 })));
    c.clock.avancar(60_000);
    const dois = { chave: d.id, nSeqEvento: 1, condutor: { xNome: 'CONDUTOR DOIS & FILHO', CPF: '111.444.777-35' } };
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    const r = await c.emissor.incluirCondutor(dois);
    if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
    expect([r.recuperado, r.cStat, r.evento.tpEvento, r.evento.nSeqEvento]).toEqual([true, '135', '110114', '1']);
    // A repetição volta 631, e a consulta mostra o mesmo condutor.
    expect(await c.emissor.incluirCondutor(dois)).toMatchObject({ tipo: 'registrado', recuperado: true });
    // O sequencial 1 já é de outro condutor: o 631 é a resposta.
    const tres = { ...dois, condutor: { xNome: 'CONDUTOR TRES', CPF: CPF_CONDUTOR } };
    expect(await c.emissor.incluirCondutor(tres)).toMatchObject({ tipo: 'recusado', cStat: '631' });
    const outroNome = { ...dois, condutor: { ...dois.condutor, xNome: 'NOME CORRIGIDO' } };
    expect(await c.emissor.incluirCondutor(outroNome)).toMatchObject({ tipo: 'recusado', cStat: '631' });
    expect(await c.emissor.incluirCondutor({ ...tres, nSeqEvento: 2 })).toMatchObject({
      tipo: 'registrado',
      recuperado: false,
    });
    // Com dois eventos do mesmo tipo, a busca é pelo sequencial, e não pelo maior.
    expect(await c.emissor.incluirCondutor(dois)).toMatchObject({ tipo: 'registrado', procEvento: r.procEvento });
  });

  test('inclusão de condutor: encerrado é recusado, e sem resposta nem evento na consulta fica pendente', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-17', cargaPropria({ nMDF: 17 })));
    c.clock.avancar(60_000);
    const pedido = { chave: d.id, nSeqEvento: 1, condutor: { xNome: 'CONDUTOR DOIS', CPF: CPF_EMIT } };
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'MDFeRecepcaoEvento' });
    expect(await c.emissor.incluirCondutor(pedido)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
    expect((await c.emissor.encerrar(encerramento(d))).tipo).toBe('registrado');
    expect(await c.emissor.incluirCondutor(pedido)).toMatchObject({ tipo: 'recusado', cStat: '609' });
  });

  test.each([
    ['sem evento nenhum na consulta', /<procEventoMDFe[ >].*<\/procEventoMDFe>/gs],
    // O retorno traz um procEventoMDFe dentro de outro, e a troca tira o par inteiro.
    [
      'com o encerramento e sem a inclusão',
      /<procEventoMDFe[^>]*><procEventoMDFe(?:(?!<\/procEventoMDFe>).)*<tpEvento>110114<.*?<\/procEventoMDFe><\/procEventoMDFe>/gs,
    ],
  ])('inclusão de condutor registrada antes do encerramento, %s: 631 fica pendente', async (_, escondido) => {
    let esconder = true;
    const c = await cenario({ timeoutMs: 400 }, undefined, (caminho, r) => {
      if (!esconder || !/Consulta/i.test(caminho)) return r;
      const texto = r.texto().replaceAll(escondido, '');
      return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
    });
    const d = autorizado(await c.emissor.emitir('mdfe-18', cargaPropria({ nMDF: 18 })));
    c.clock.avancar(60_000);
    const pedido = { chave: d.id, nSeqEvento: 1, condutor: { xNome: 'CONDUTOR DOIS', CPF: CPF_EMIT } };
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    expect((await c.emissor.incluirCondutor(pedido)).tipo).toBe('pendente');
    expect((await c.emissor.encerrar(encerramento(d))).tipo).toBe('registrado');
    // A SEFAZ já tem o evento (631), e a consulta diz só "encerrado": nada prova de quem é o sequencial.
    expect(await c.emissor.consultar(d.id)).toMatchObject({ tipo: 'autorizado', valor: { situacao: 'encerrado' } });
    expect(await c.emissor.incluirCondutor(pedido)).toMatchObject({ tipo: 'pendente', cStat: '631' });
    esconder = false;
    expect(await c.emissor.incluirCondutor(pedido)).toMatchObject({ tipo: 'registrado', recuperado: true });
  });

  /** Inclusão de duas NF-e no MDF-e de carregamento posterior. */
  const inclusaoDfe = (d: Extract<DesfechoMdfe, { tipo: 'autorizado' }>): InclusaoDfePedido => ({
    chave: d.id,
    nProt: d.protocolo.nProt ?? '',
    nSeqEvento: 1,
    carregamento: { cMun: '5103403', xMun: 'CUIABA' },
    documentos: [
      { cMunDescarga: '5103403', xMunDescarga: 'CUIABA', chNFe: chaveDoc(1) },
      { cMunDescarga: '5108402', xMunDescarga: 'VARZEA GRANDE', chNFe: chaveDoc(2) },
    ],
  });

  test('inclusão de DF-e sem resposta: o evento vem da consulta, pelo sequencial, municípios e documentos', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-19', carregamentoPosterior({ nMDF: 19 })));
    c.clock.avancar(60_000);
    const pedido = inclusaoDfe(d);
    const [um, dois] = pedido.documentos as [Doc, Doc];
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    const r = await c.emissor.incluirDFe(pedido);
    if (r.tipo !== 'registrado') throw new Error(`esperava registrado, veio ${r.tipo}`);
    expect([r.recuperado, r.cStat, r.evento.tpEvento, r.evento.nSeqEvento]).toEqual([true, '135', '110115', '1']);
    // A repetição volta 631. A ordem dos documentos, a máscara da chave e o nome do município não mudam o pedido.
    const mascara = um.chNFe.replace(/(.{4})/g, '$1 ');
    const mesmo = { ...pedido, documentos: [dois, { ...um, chNFe: mascara, xMunDescarga: 'Cuiabá' }] };
    for (const p of [pedido, mesmo]) {
      expect(await c.emissor.incluirDFe(p)).toMatchObject({ tipo: 'registrado', recuperado: true });
    }
    // O sequencial 1 já é de outro conteúdo: o 631 é a resposta.
    const outros: InclusaoDfePedido[] = [
      { ...pedido, carregamento: { cMun: '5108402', xMun: 'VARZEA GRANDE' } },
      { ...pedido, documentos: [um] },
      { ...pedido, documentos: [um, dois, { ...um, chNFe: chaveDoc(3) }] },
      { ...pedido, documentos: [um, { ...dois, chNFe: chaveDoc(3) }] },
      { ...pedido, documentos: [um, { ...dois, cMunDescarga: '5103403' }] },
      // Os mesmos municípios e as mesmas chaves, em pares trocados.
      {
        ...pedido,
        documentos: [
          { ...um, chNFe: dois.chNFe },
          { ...dois, chNFe: um.chNFe },
        ],
      },
    ];
    for (const p of outros) expect(await c.emissor.incluirDFe(p)).toMatchObject({ tipo: 'recusado', cStat: '631' });
    // Com outro sequencial, a NF-e que já está no MDF-e é recusada, e uma nova entra.
    expect(await c.emissor.incluirDFe({ ...pedido, nSeqEvento: 2 })).toMatchObject({ tipo: 'recusado', cStat: '711' });
    const segunda = { ...pedido, nSeqEvento: 2, documentos: [{ ...um, chNFe: chaveDoc(3) }] };
    expect(await c.emissor.incluirDFe(segunda)).toMatchObject({ tipo: 'registrado', recuperado: false });
    // Com dois eventos do mesmo tipo, a busca é pelo sequencial, e não pelo maior.
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'registrado', procEvento: r.procEvento });
  });

  test('inclusão de DF-e: sem resposta nem evento na consulta fica pendente, e no encerrado é recusada', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-20', carregamentoPosterior({ nMDF: 20 })));
    c.clock.avancar(60_000);
    const pedido = inclusaoDfe(d);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'MDFeRecepcaoEvento' });
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
    expect((await c.emissor.incluirDFe(pedido)).tipo).toBe('registrado');
    const fim = { chave: d.id, nProt: pedido.nProt, uf: 'MT', cMun: '5103403' } as const;
    expect((await c.emissor.encerrar(fim)).tipo).toBe('registrado');
    const nova = { ...pedido, nSeqEvento: 2, documentos: pedido.documentos.map((x) => ({ ...x, chNFe: chaveDoc(4) })) };
    expect(await c.emissor.incluirDFe(nova)).toMatchObject({ tipo: 'recusado', cStat: '609' });
    // A que entrou antes do encerramento continua sendo achada.
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'registrado', recuperado: true });
  });

  test('inclusão de DF-e com 631 e sem o sequencial na consulta: pendente, com o MDF-e aberto ou encerrado', async () => {
    let esconder = true;
    const c = await cenario({ timeoutMs: 400 }, undefined, (caminho, r) => {
      if (!esconder || !/Consulta/i.test(caminho)) return r;
      const inclusao =
        /<procEventoMDFe[^>]*><procEventoMDFe(?:(?!<\/procEventoMDFe>).)*<tpEvento>110115<.*?<\/procEventoMDFe><\/procEventoMDFe>/gs;
      const texto = r.texto().replaceAll(inclusao, '');
      return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
    });
    const d = autorizado(await c.emissor.emitir('mdfe-21', carregamentoPosterior({ nMDF: 21 })));
    c.clock.avancar(60_000);
    const pedido = inclusaoDfe(d);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    expect((await c.emissor.incluirDFe(pedido)).tipo).toBe('pendente');
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'pendente', cStat: '631' });
    const fim = { chave: d.id, nProt: pedido.nProt, uf: 'MT', cMun: '5103403' } as const;
    expect((await c.emissor.encerrar(fim)).tipo).toBe('registrado');
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'pendente', cStat: '631' });
    esconder = false;
    expect(await c.emissor.incluirDFe(pedido)).toMatchObject({ tipo: 'registrado', recuperado: true });
  });

  test('encerramento sem resposta e sem o evento na consulta: pendente, com o erro do pedido', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const d = autorizado(await c.emissor.emitir('mdfe-15', cargaPropria({ nMDF: 15 })));
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'MDFeRecepcaoEvento' });
    const r = await c.emissor.encerrar(encerramento(d));
    expect([r.tipo, r.tipo === 'pendente' && r.motivo]).toEqual(['pendente', 'sem-resposta']);
    expect(r.tipo === 'pendente' && r.causa).toBeInstanceOf(Error);
  });

  test('cancelamento: chave que não consta fica pendente, com ou sem o nProt; sem resposta nenhuma fica pendente', async () => {
    const c = await cenario({ timeoutMs: 400 });
    const inedito = await c.emissor.assinar(cargaPropria({ nMDF: 11 }));
    const nada = await c.emissor.cancelar({ chave: inedito.id, xJust: 'CANCELAMENTO DE TESTE SINTETICO' });
    expect(nada).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '217' });
    // Com o protocolo, o pedido sai e é recusado, mas a consulta também não acha a chave e não decide.
    const comProtocolo = await c.emissor.cancelar({
      chave: inedito.id,
      nProt: '935260000000001',
      xJust: 'CANCELAMENTO DE TESTE SINTETICO',
    });
    expect(comProtocolo.tipo).toBe('pendente');
    const d = autorizado(await c.emissor.emitir('mdfe-12', cargaPropria({ nMDF: 12 })));
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'MDFeRecepcaoEvento' });
    const r = await c.emissor.cancelar({ chave: d.id, nProt: d.protocolo.nProt, xJust: 'CANCELAMENTO DE TESTE' });
    expect([r.tipo, r.tipo === 'pendente' && r.motivo]).toEqual(['pendente', 'sem-resposta']);
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeConsulta' });
    const semConsulta = await c.emissor.cancelar({ chave: d.id, xJust: 'CANCELAMENTO DE TESTE' });
    expect(semConsulta.tipo).toBe('pendente');
  });
});
