/**
 * O número preso por um envio que nunca saiu (#244), contra o simulador em HTTPS, com uma frente TCP que derruba a
 * conexão antes do handshake (nada sai) ou depois de o pedido chegar (a SEFAZ pode ter autorizado).
 */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import net from 'node:net';
import type { RelogioManual } from '@sinete/core';
import { relogioManual } from '@sinete/core';
import type { DadosNfe } from '@sinete/nfe';
import type { CertificadoSintetico, ContextoAutorizacao, RegraSim, SefazSim } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  iniciarServidorSefazSim,
  pfxSintetico,
  REGRAS_PADRAO,
  redirecionarParaSim,
} from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';
import { criarTransporte, erroHttp403, vincularRepasse } from '@sinete/transport';
import type { Desfecho, TransmissaoStore } from '../src/index.ts';
import { retomarPendentes } from '../src/index.ts';
import type { BancoMemoria } from '../src/memoria.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import type { EmissorNfe, EmissorNfeOpcoes } from '../src/nfe.ts';
import { criarEmissorNfe } from '../src/nfe.ts';
import { CNPJ_EMIT, EMISSAO, IE_SP, item, nota } from './helpers/nota.ts';

const SENHA = 'senha-sintetica';
let ac: CertificadoSintetico;
let servidor: CertificadoSintetico;
let pfx: Uint8Array;
const fechar: (() => Promise<unknown>)[] = [];

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const emitente = await certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  servidor = await certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac });
  pfx = pfxSintetico(emitente, SENHA, { cadeia: [ac] });
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0).reverse()) await f();
});

const nfce = (extra: Partial<DadosNfe> = {}): DadosNfe => {
  const { destinatario: _sem, ...base } = nota({
    modelo: '65',
    cNF: '31415926',
    nNF: 7,
    itens: [item()],
    pagamento: { detPag: [{ tPag: '01', vPag: '20.00' }] },
    ...extra,
  });
  return base;
};

/** O que a frente faz com cada conexão, na ordem: `corta` ou `cala` antes do handshake, `engole` a resposta, ou `passa`. */
type Vez = 'corta' | 'cala' | 'engole' | 'passa';

interface Mundo {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  readonly banco: BancoMemoria;
  readonly store: TransmissaoStore;
  /** Plano das próximas conexões; o último vale para as seguintes. */
  plano: Vez[];
  /** Com `cStat`, a autorização recusa com ele. */
  recusa: string | undefined;
  /** Liga a 704 (B09-40): NFC-e em emissão normal com mais de 5 minutos. */
  atraso: boolean;
  /** Pedidos de autorização que chegaram ao simulador. */
  recebidos: number;
  emissor(
    extra?: Partial<EmissorNfeOpcoes>,
    embrulho?: (t: Transporte) => Transporte,
    acs?: readonly string[],
  ): Promise<EmissorNfe>;
}

async function mundo(): Promise<Mundo> {
  const clock = relogioManual(EMISSAO);
  const recusar: RegraSim<ContextoAutorizacao> = {
    id: 'TESTE',
    fonte: 'recusa forçada pelo teste',
    conferir: ({ nfe, agora }) => {
      m.recebidos++;
      if (m.atraso && nfe.tpEmis === '1' && agora - Date.parse(nfe.dhEmi) > 5 * 60_000) return { cStat: '704' };
      return m.recusa === undefined ? undefined : { cStat: m.recusa };
    },
  };
  const sim = criarSefazSim({
    regras: { ...REGRAS_PADRAO, autorizacao: [recusar, ...REGRAS_PADRAO.autorizacao] },
    relogio: clock,
    uf: 'SP',
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
  });
  const https = await iniciarServidorSefazSim(sim, { certificado: servidor.pem, chave: servidor.chavePem });
  const frente = net.createServer((c) => {
    const vez = m.plano.length > 1 ? m.plano.shift() : m.plano[0];
    c.on('error', () => {});
    if (vez === 'corta') return void c.resetAndDestroy();
    if (vez === 'cala') return void c.resume();
    const s = net.connect(https.porta, '127.0.0.1');
    let pedido = 0;
    c.on('data', (d) => {
      pedido += d.length;
      s.write(d);
    });
    // Passado o handshake, o pedido chega ao simulador e a resposta não volta.
    s.on('data', (d) => {
      if (vez === 'engole' && pedido > 6_000 && d[0] === 23) return void c.resetAndDestroy();
      c.write(d);
    });
    s.on('error', () => c.destroy());
    s.on('close', () => c.destroy());
    c.on('close', () => s.destroy());
  });
  await new Promise<void>((r) => frente.listen(0, '127.0.0.1', r));
  fechar.push(() => https.fechar());
  fechar.push(async () => void frente.close());
  const banco = criarBancoMemoria();
  const store = criarMemoriaStore({ relogio: clock, banco });
  const m: Mundo = {
    clock,
    sim,
    banco,
    store,
    plano: ['passa'],
    recusa: undefined,
    atraso: false,
    recebidos: 0,
    async emissor(extra = {}, embrulho = (t) => t, acs = [ac.pem]) {
      const e = await criarEmissorNfe({
        pfx,
        senha: SENHA,
        uf: 'SP',
        ambiente: 'homologacao',
        relogio: clock,
        store,
        aoDecidir: () => undefined,
        transporte: ({ politica: _so127, ...o }) =>
          embrulho(
            redirecionarParaSim(
              criarTransporte({ ...o, acsAdicionais: acs, manterConexao: false }),
              `https://127.0.0.1:${(frente.address() as net.AddressInfo).port}`,
            ),
          ),
        ...extra,
      });
      fechar.push(() => e.fechar());
      return e;
    },
  };
  return m;
}

const resumo = (d: Desfecho | undefined): string =>
  d === undefined ? 'nada' : 'cStat' in d && d.cStat !== undefined ? `${d.tipo} ${d.cStat}` : d.tipo;
const gravada = async (m: Mundo): Promise<boolean> => (await m.store.ler('nfe', 'v')) !== undefined;

describe("semEnvio: 'liberar'", () => {
  test('sem rede: nada saiu, o XML sai do store e a mesma venda vai de novo com a hora certa', async () => {
    const m = await mundo();
    m.plano = ['corta'];
    const e = await m.emissor({ semEnvio: 'liberar' });
    const d = await e.emitir('v', nfce());
    expect(d).toMatchObject({ tipo: 'nao-enviado', causa: { code: 'conexao_recusada' } });
    expect(d.id).toMatch(/^35\d{42}$/);
    expect(await gravada(m)).toBe(false);
    expect(m.recebidos).toBe(0);

    m.plano = ['passa'];
    m.clock.avancar(6 * 60_000);
    const depois = await e.emitir('v', nfce());
    expect(resumo(depois)).toBe('autorizado 100');
    expect(depois).not.toHaveProperty('entradaIgnorada');
    expect((depois as { proc: string }).proc).toContain('<dhEmi>2026-09-26T10:06:00-03:00</dhEmi>');
  });

  test('a SEFAZ recebeu e a resposta se perdeu: o número fica', async () => {
    const m = await mundo();
    m.plano = ['engole', 'corta'];
    const d = await (await m.emissor({ semEnvio: 'liberar' })).emitir('v', nfce());
    expect(m.recebidos).toBe(1);
    expect(resumo(d)).toBe('pendente');
    expect(await gravada(m)).toBe(true);
    m.plano = ['passa'];
    expect(resumo(await (await m.emissor()).retomar('v'))).toBe('autorizado 100');
  });

  test('o primeiro não saiu, mas o reenvio da mesma chamada saiu e se perdeu: o número fica', async () => {
    const m = await mundo();
    m.plano = ['corta', 'passa', 'engole', 'corta'];
    const d = await (await m.emissor({ semEnvio: 'liberar' })).emitir('v', nfce());
    expect(m.recebidos).toBe(1);
    expect(resumo(d)).toBe('pendente');
    expect(await gravada(m)).toBe(true);
  });

  test('transporte que tenta de novo por conta própria: o número fica', async () => {
    const m = await mundo();
    m.plano = ['engole', 'corta'];
    const e = await m.emissor({ semEnvio: 'liberar' }, (t) => ({
      ...t,
      enviar: (p) => t.enviar(p).catch(() => t.enviar(p)),
    }));
    expect(resumo(await e.emitir('v', nfce()))).toBe('pendente');
    expect(m.recebidos).toBe(1);
    expect(await gravada(m)).toBe(true);
  });

  test('a consulta seguinte foi recusada (108): nada saiu, e o número sai', async () => {
    const m = await mundo();
    m.plano = ['corta', 'passa'];
    m.sim.definirParalisacao('108');
    const e = await m.emissor({ semEnvio: 'liberar' });
    expect(await e.emitir('v', nfce())).toMatchObject({ tipo: 'nao-enviado', causa: { code: 'conexao_recusada' } });
    expect(await gravada(m)).toBe(false);
    expect(m.recebidos).toBe(0);
  });

  test('a consulta seguinte lança (403 do certificado): nada saiu, e o número sai', async () => {
    const m = await mundo();
    m.plano = ['corta', 'passa'];
    const recusa403 = (t: Transporte): Transporte =>
      vincularRepasse({ ...t, enviar: (p) => t.enviar(p).then(() => Promise.reject(erroHttp403('127.0.0.1'))) }, t);
    const d = await (await m.emissor({ semEnvio: 'liberar' }, recusa403)).emitir('v', nfce());
    expect(d).toMatchObject({ tipo: 'nao-enviado', causa: { code: 'conexao_recusada' } });
    expect(await gravada(m)).toBe(false);
    // Com o pedido entregue, o mesmo 403 não prova nada: lança, e o XML fica.
    await expect((await m.emissor({ semEnvio: 'liberar' }, recusa403)).emitir('v', nfce())).rejects.toMatchObject({
      code: 'certificado_ausente_ou_recusado',
    });
    expect(await gravada(m)).toBe(true);
  });

  test('a consulta diz que a chave existe, sem o protocolo: o número fica', async () => {
    const m = await mundo();
    m.plano = ['corta', 'passa'];
    const semProtocolo = (t: Transporte): Transporte => {
      const enviar: Transporte['enviar'] = async (p) => {
        const r = await t.enviar(p);
        const texto = r.texto().replace(/<cStat>\d+<\/cStat>/, '<cStat>100</cStat>');
        return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
      };
      return vincularRepasse({ ...t, enviar }, t);
    };
    const d = await (await m.emissor({ semEnvio: 'liberar' }, semProtocolo)).emitir('v', nfce());
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '100' });
    expect(await gravada(m)).toBe(true);
  });

  test('servidor não confiável: sai `nao-enviado` com a causa, e sem a opção segue lançando, com o XML', async () => {
    const m = await mundo();
    const e = await m.emissor(
      { semEnvio: 'liberar', contingencia: { automatica: true, limiteFalhas: 1 } },
      undefined,
      [],
    );
    const d = await e.emitir('v', nfce());
    expect(d).toMatchObject({ tipo: 'nao-enviado', causa: { code: 'cadeia_servidor_nao_confiavel' } });
    expect(await gravada(m)).toBe(false);
    // Não conta como falha da SEFAZ: a nota seguinte continua em emissão normal.
    expect((await e.emitir('v', nfce())).id.charAt(34)).toBe('1');
    const semOpcao = await m.emissor({}, undefined, []);
    await expect(semOpcao.emitir('v', nfce())).rejects.toMatchObject({ code: 'cadeia_servidor_nao_confiavel' });
    expect(await gravada(m)).toBe(true);
    const naImpressa = await m.emissor({ semEnvio: 'liberar' }, undefined, []);
    const contingencia = { tpEmis: '9', dhCont: new Date(EMISSAO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ' } as const;
    await expect(naImpressa.emitir('w', nfce({ nNF: 8, contingencia }))).rejects.toMatchObject({
      code: 'cadeia_servidor_nao_confiavel',
    });
    expect(await m.store.ler('nfe', 'w')).toBeDefined();
  });

  test('abortado antes de sair: o número sai', async () => {
    const m = await mundo();
    const e = await m.emissor({ semEnvio: 'liberar' });
    m.plano = ['cala'];
    const d = await e.emitir('v', nfce(), { signal: AbortSignal.timeout(400) });
    expect(d).toMatchObject({ tipo: 'nao-enviado', causa: { code: 'cancelado' } });
    expect(await gravada(m)).toBe(false);
  });

  test('bytes de outra chamada: `emitir` de novo, `retomar` e a retomada em lote não liberam', async () => {
    const m = await mundo();
    m.plano = ['engole', 'corta'];
    await (await m.emissor()).emitir('v', nfce());
    m.plano = ['corta'];
    const e = await m.emissor({ semEnvio: 'liberar' });
    expect(resumo(await e.emitir('v', nfce()))).toBe('pendente');
    expect(resumo(await e.retomar('v'))).toBe('pendente');
    m.clock.avancar(10 * 60_000);
    const r = await retomarPendentes({
      store: m.store,
      relogio: m.clock,
      usarEmissor: (_registro, fn) => fn(e),
      aoAlertar: () => undefined,
    });
    expect(r.candidatas).toBe(1);
    expect(await gravada(m)).toBe(true);
  });

  test('NFC-e off-line, que pode já estar impressa: o número fica', async () => {
    const m = await mundo();
    m.plano = ['corta'];
    const contingencia = { tpEmis: '9', dhCont: new Date(EMISSAO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ' } as const;
    const d = await (await m.emissor({ semEnvio: 'liberar' })).emitir('v', nfce({ contingencia }));
    expect(d).toMatchObject({ tipo: 'pendente', podeImprimir: true });
    expect(await gravada(m)).toBe(true);
  });

  test('a trava venceu e outro processo assumiu: o descarte é recusado, e os bytes ficam', async () => {
    const m = await mundo();
    m.plano = ['corta'];
    const roubada: TransmissaoStore = {
      ...m.store,
      async gravar(trava, g) {
        const r = await m.store.gravar(trava, g);
        m.clock.avancar(11 * 60_000);
        await m.store.travar('nfe', 'v', 60_000);
        return r;
      },
    };
    const e = await m.emissor({ semEnvio: 'liberar', store: roubada, trava: { renovarACadaMs: 0 } });
    await expect(e.emitir('v', nfce())).rejects.toMatchObject({ code: 'trava_perdida' });
    expect(await gravada(m)).toBe(true);
  });

  test('valor inválido é recusado na criação', async () => {
    const m = await mundo();
    await expect(m.emissor({ semEnvio: 'sim' as never })).rejects.toMatchObject({ code: 'config_invalida' });
  });
});

describe('sem a opção', () => {
  test('sem rede: segue pendente, com o XML no store, e a retomada entrega', async () => {
    const m = await mundo();
    m.plano = ['corta'];
    const e = await m.emissor();
    const d = await e.emitir('v', nfce());
    expect(resumo(d)).toBe('pendente');
    expect(d).not.toHaveProperty('naoSaiu');
    expect(await gravada(m)).toBe(true);
    m.plano = ['passa'];
    expect(resumo(await e.retomar('v'))).toBe('autorizado 100');
  });

  test('o primeiro não saiu e o segundo foi recusado: a recusa é o veredito, e o número sai', async () => {
    const m = await mundo();
    m.plano = ['corta', 'passa'];
    m.recusa = '228';
    expect(resumo(await (await m.emissor()).emitir('v', nfce()))).toBe('recusado 228');
    expect(m.recebidos).toBe(1);
    expect(await gravada(m)).toBe(false);
  });

  test('o primeiro se perdeu depois de chegar e o segundo foi recusado: o número fica', async () => {
    const m = await mundo();
    m.plano = ['engole', 'passa'];
    m.recusa = '228';
    expect(resumo(await (await m.emissor()).emitir('v', nfce()))).toBe('pendente 228');
    expect(await gravada(m)).toBe(true);
  });
});

describe('queda de dez minutos na NFC-e, uma venda por minuto', () => {
  /** Vendas autorizadas e números presos depois de a rede voltar, com o caixa tentando de novo o que não saiu. */
  async function queda(extra: Partial<EmissorNfeOpcoes>): Promise<{ autorizadas: number; presas: number }> {
    const m = await mundo();
    m.atraso = true;
    m.plano = ['corta'];
    const e = await m.emissor(extra);
    const refs = Array.from({ length: 10 }, (_, i) => `v${i}`);
    const emitir = (ref: string): Promise<Desfecho> => e.emitir(ref, nfce({ nNF: 100 + refs.indexOf(ref) }));
    const deNovo: string[] = [];
    for (const ref of refs) {
      if ((await emitir(ref)).tipo === 'nao-enviado') deNovo.push(ref);
      m.clock.avancar(60_000);
    }
    m.plano = ['passa'];
    for (const ref of deNovo) await emitir(ref);
    for (let i = 0; i < 4; i++) {
      m.clock.avancar(6 * 60_000);
      await retomarPendentes({
        store: m.store,
        relogio: m.clock,
        politica: { lote: 10 },
        usarEmissor: (_registro, fn) => fn(e),
        aoAlertar: () => undefined,
      });
    }
    const presas = (await Promise.all(refs.map((r) => m.store.ler('nfe', r)))).filter((r) => r !== undefined).length;
    return { autorizadas: m.sim.inspecao.nfes().length, presas };
  }
  const automatica = { contingencia: { automatica: true } } as const;

  test('sem nada, as dez ficam presas na 704', async () => {
    expect(await queda({})).toEqual({ autorizadas: 0, presas: 10 });
  }, 30_000);

  test('com a contingência automática, ficam as que vieram antes de ela entrar', async () => {
    expect(await queda(automatica)).toEqual({ autorizadas: 7, presas: 3 });
  }, 30_000);

  test("com `semEnvio: 'liberar'`, sozinha ou com a contingência, nenhuma fica", async () => {
    expect(await queda({ semEnvio: 'liberar' })).toEqual({ autorizadas: 10, presas: 0 });
    expect(await queda({ semEnvio: 'liberar', ...automatica })).toEqual({ autorizadas: 10, presas: 0 });
  }, 30_000);
});
