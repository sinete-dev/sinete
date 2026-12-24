/**
 * `envioNaoSaiu`: a prova de que nenhum byte do pedido saiu. Cada cenário confere a resposta contra o que chegou ao
 * outro lado, contado num relé TCP: registros TLS de dados de aplicação e bytes decifrados pelo servidor.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test';
import net from 'node:net';
import path from 'node:path';
import tls from 'node:tls';
import type { HelperTlsExterno, Transporte } from '../src/index.node.ts';
import { criarTransporteNode, envioNaoSaiu, vincularRepasse } from '../src/index.node.ts';
import type { LabClientInput, LabClientResult } from './lab/client-core.ts';
import { runLabClient } from './lab/client-core.ts';
import type { Pki } from './lab/pki.ts';
import { createPki, findOpenssl } from './lab/pki.ts';

const CORPO = 'x'.repeat(60_000);
/** O handshake do TLS 1.3 também sai em registros de dados de aplicação: até aqui não há pedido. */
const SO_HANDSHAKE = 8_000;

interface Rele {
  readonly url: string;
  readonly visto: { conexoes: number; aplicacao: number; decifrado: number };
  /** A ordem (`#n#`) de cada corpo que o servidor leu, mesmo que só o começo. */
  readonly ordens: Set<number>;
}

const temNode = Bun.spawnSync(['node', '-e', 'process.exit(process.features.typescript ? 0 : 1)']).exitCode === 0;

describe.skipIf(!findOpenssl())('envioNaoSaiu', () => {
  let pki: Pki;
  let servidor: { cert: string; key: string };
  const abertos: { close(): unknown }[] = [];
  const transportes: Transporte[] = [];

  beforeAll(async () => {
    pki = createPki();
    servidor = { cert: await Bun.file(pki.files.srv).text(), key: await Bun.file(pki.files.srvKey).text() };
  }, 60_000);
  afterEach(async () => {
    for (const t of transportes.splice(0)) await t.fechar();
    for (const s of abertos.splice(0)) s.close();
  });
  afterAll(() => pki?.cleanup());

  const criar = (extra: { timeoutMs?: number; ca?: readonly string[] } = {}): Transporte => {
    const t = criarTransporteNode({
      identidade: { tipo: 'pem', cadeia: pki.clientCertPem, chave: pki.clientKeyPem },
      acsAdicionais: extra.ca ?? [pki.caPem],
      timeoutMs: extra.timeoutMs ?? 3_000,
    });
    transportes.push(t);
    return t;
  };

  const ouvir = (s: net.Server): Promise<number> =>
    new Promise((resolve) => {
      abertos.push(s);
      s.listen(0, '127.0.0.1', () => resolve((s.address() as net.AddressInfo).port));
    });

  /** `aoPedido`: o que o servidor faz depois de ler o corpo inteiro. `naEntrada`: o que o relé faz com a conexão. */
  async function rele(
    aoPedido: (s: tls.TLSSocket, vez: number) => void,
    opcoes: { tls?: tls.TlsOptions; naEntrada?: 'resetar' | 'calar' } = {},
  ): Promise<Rele> {
    const visto = { conexoes: 0, aplicacao: 0, decifrado: 0 };
    const ordens = new Set<number>();
    let vez = 0;
    const porta = await ouvir(
      tls.createServer({ ...servidor, ...opcoes.tls }, (s) => {
        let lido = 0;
        s.on('error', () => {});
        s.on('data', (d) => {
          lido += d.length;
          visto.decifrado += d.length;
          for (const m of d.toString('latin1').matchAll(/#(\d+)#/g)) ordens.add(Number(m[1]));
          if (lido < CORPO.length) return;
          lido = 0;
          aoPedido(s, ++vez);
        });
      }),
    );
    const frente = await ouvir(
      net.createServer((c) => {
        visto.conexoes++;
        c.on('error', () => {});
        if (opcoes.naEntrada === 'resetar') return void c.resetAndDestroy();
        if (opcoes.naEntrada === 'calar') return void c.resume();
        const s = net.connect(porta, '127.0.0.1');
        let resto = Buffer.alloc(0);
        c.on('data', (d: Buffer) => {
          resto = Buffer.concat([resto, d]);
          while (resto.length >= 5 && resto.length >= 5 + resto.readUInt16BE(3)) {
            const n = resto.readUInt16BE(3);
            if (resto[0] === 23) visto.aplicacao += n;
            resto = resto.subarray(5 + n);
          }
          s.write(d);
        });
        s.on('data', (d) => c.write(d));
        s.on('error', () => c.destroy());
        s.on('close', () => c.destroy());
        c.on('close', () => s.destroy());
      }),
    );
    return { url: `https://127.0.0.1:${frente}/ws`, visto, ordens };
  }

  const falha = async (t: Transporte, url: string, signal?: AbortSignal): Promise<unknown> => {
    const e = await t.enviar({ url, corpo: CORPO, ...(signal ? { signal } : {}) }).then(
      (r) => new Error(`esperava falha, veio HTTP ${r.status}`),
      (e: unknown) => e,
    );
    await Bun.sleep(40);
    return e;
  };
  const ok = (s: tls.TLSSocket): void => void s.write('HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok');

  describe('nada saiu', () => {
    test('nome que não resolve e porta fechada', async () => {
      const t = criar();
      expect(envioNaoSaiu(await falha(t, 'https://nao-existe.invalid/ws'), t)).toBe(true);
      const s = net.createServer();
      const porta = await ouvir(s);
      await new Promise((r) => s.close(r));
      expect(envioNaoSaiu(await falha(t, `https://127.0.0.1:${porta}/ws`), t)).toBe(true);
    });

    test('conexão derrubada na entrada, e servidor mudo até o prazo', async () => {
      for (const naEntrada of ['resetar', 'calar'] as const) {
        const r = await rele(ok, { naEntrada });
        const t = criar({ timeoutMs: 400 });
        expect(envioNaoSaiu(await falha(t, r.url), t)).toBe(true);
        expect(r.visto).toEqual({ conexoes: 1, aplicacao: 0, decifrado: 0 });
      }
    });

    test('cancelado durante o handshake', async () => {
      const r = await rele(ok, { naEntrada: 'calar' });
      const t = criar();
      expect(envioNaoSaiu(await falha(t, r.url, AbortSignal.timeout(150)), t)).toBe(true);
    });

    test('servidor não confiável: o pedido não sai, em TLS 1.2 e 1.3', async () => {
      for (const v of ['TLSv1.2', 'TLSv1.3'] as const) {
        const r = await rele(ok, { tls: { minVersion: v, maxVersion: v } });
        const t = criar({ ca: [] });
        const e = await falha(t, r.url);
        expect(e).toMatchObject({ code: 'cadeia_servidor_nao_confiavel' });
        expect(envioNaoSaiu(e, t)).toBe(true);
        expect(r.visto.decifrado).toBe(0);
        expect(r.visto.aplicacao).toBeLessThan(SO_HANDSHAKE);
      }
    });
  });

  describe('pode ter saído', () => {
    test('a SEFAZ recebe tudo e cai: o mesmo código da porta fechada, sem a prova', async () => {
      for (const v of ['TLSv1.2', 'TLSv1.3'] as const) {
        const r = await rele((s) => s.destroy(), { tls: { minVersion: v, maxVersion: v } });
        const t = criar();
        const e = await falha(t, r.url);
        expect(e).toMatchObject({ code: 'conexao_recusada' });
        expect(envioNaoSaiu(e, t)).toBe(false);
        expect(r.visto.decifrado).toBeGreaterThan(CORPO.length);
      }
    });

    test('certificado recusado no TLS 1.3: o alerta chega depois do pedido', async () => {
      const r = await rele(ok, {
        tls: { minVersion: 'TLSv1.3', requestCert: true, rejectUnauthorized: true, ca: servidor.cert },
      });
      const t = criar();
      const e = await falha(t, r.url);
      expect(r.visto.aplicacao).toBeGreaterThan(CORPO.length);
      expect(envioNaoSaiu(e, t)).toBe(false);
    });

    test('sem resposta até o prazo, e cancelado com o pedido entregue', async () => {
      const r = await rele(() => {});
      const t = criar({ timeoutMs: 500 });
      expect(envioNaoSaiu(await falha(t, r.url), t)).toBe(false);
      const t2 = criar();
      expect(envioNaoSaiu(await falha(t2, r.url, AbortSignal.timeout(400)), t2)).toBe(false);
    });

    test('segundo pedido do mesmo transporte, com a conexão do primeiro', async () => {
      const r = await rele((s, vez) => (vez === 1 ? ok(s) : s.destroy()));
      const t = criar();
      expect((await t.enviar({ url: r.url, corpo: CORPO })).status).toBe(200);
      expect(envioNaoSaiu(await falha(t, r.url), t)).toBe(false);
      expect(r.visto.decifrado).toBeGreaterThan(2 * CORPO.length);
    });
  });

  test('aborto em qualquer ponto do handshake: nunca diz que não saiu com pedido no fio', async () => {
    let antes = 0;
    for (const v of ['TLSv1.2', 'TLSv1.3'] as const) {
      for (let i = 0; i < 40; i++) {
        const r = await rele(ok, { tls: { minVersion: v, maxVersion: v } });
        const t = criar();
        const corte = new AbortController();
        const envio = t.enviar({ url: r.url, corpo: CORPO, signal: corte.signal }).then(
          () => undefined,
          (e: unknown) => e,
        );
        for (let k = 0; k < i % 20; k++) await new Promise((x) => setImmediate(x));
        corte.abort();
        const e = await envio;
        await Bun.sleep(5);
        if (e === undefined || !envioNaoSaiu(e, t)) continue;
        antes++;
        expect(r.visto.decifrado).toBe(0);
        expect(r.visto.aplicacao).toBeLessThan(SO_HANDSHAKE);
        await t.fechar();
      }
    }
    expect(antes).toBeGreaterThan(5);
  });

  const entradaDe = (url: string, extra: Partial<LabClientInput>): LabClientInput => ({
    url,
    certChain: pki.clientCertPem,
    key: pki.clientKeyPem,
    additionalCa: [pki.caPem],
    timeoutMs: 1_500,
    corpo: CORPO,
    ...extra,
  });
  const noNode = async (url: string, extra: Partial<LabClientInput> = {}): Promise<LabClientResult> => {
    // O corpo não cabe num argumento com folga em todo sistema: vai pela entrada padrão.
    const p = Bun.spawn(['node', path.join(import.meta.dir, 'lab/client.ts'), '-'], {
      stdin: new TextEncoder().encode(JSON.stringify(entradaDe(url, extra))),
      stdout: 'pipe',
      stderr: 'inherit',
    });
    return JSON.parse(await new Response(p.stdout).text()) as LabClientResult;
  };

  test.each(temNode ? (['bun', 'node'] as const) : (['bun'] as const))(
    'abortos em sequência no mesmo transporte (%s): nenhum que o servidor leu passa por não enviado',
    async (runtime) => {
      for (const v of ['TLSv1.2', 'TLSv1.3'] as const) {
        const r = await rele(ok, { tls: { minVersion: v, maxVersion: v } });
        const abortos = Array.from({ length: 120 }, (_, i) => i % 40);
        const { naoSairam } = await (runtime === 'node'
          ? noNode(r.url, { abortos })
          : runLabClient(entradaDe(r.url, { abortos })));
        await Bun.sleep(100);
        expect(naoSairam?.length).toBeGreaterThan(5);
        expect(naoSairam?.filter((i) => r.ordens.has(i))).toEqual([]);
      }
    },
    30_000,
  );

  describe.skipIf(!temNode)('no Node', () => {
    test('nada saiu', async () => {
      const s = net.createServer();
      const porta = await ouvir(s);
      await new Promise((r) => s.close(r));
      const [dns, fechada] = await Promise.all([
        noNode('https://nao-existe.invalid/ws'),
        noNode(`https://127.0.0.1:${porta}/ws`),
      ]);
      expect(dns).toMatchObject({ runtime: 'node', naoSaiu: true });
      expect(fechada).toMatchObject({ error: { code: 'conexao_recusada' }, naoSaiu: true });
      const reles = await Promise.all([
        rele(ok, { naEntrada: 'resetar' }),
        rele(ok, { naEntrada: 'calar' }),
        rele(ok, { tls: { maxVersion: 'TLSv1.2' } }),
        rele(ok, { tls: { minVersion: 'TLSv1.3' } }),
      ]);
      const r = await Promise.all(reles.map((x, i) => noNode(x.url, i > 1 ? { additionalCa: [] } : {})));
      expect(r.map((x) => x.naoSaiu)).toEqual([true, true, true, true]);
      for (const x of reles) {
        expect(x.visto.conexoes).toBe(1);
        expect(x.visto.decifrado).toBe(0);
        expect(x.visto.aplicacao).toBeLessThan(SO_HANDSHAKE);
      }
    }, 20_000);

    test('pode ter saído', async () => {
      const reles = await Promise.all([
        rele((s) => s.destroy(), { tls: { maxVersion: 'TLSv1.2' } }),
        rele((s) => s.destroy(), { tls: { minVersion: 'TLSv1.3' } }),
        rele(() => {}),
        rele(ok, { tls: { minVersion: 'TLSv1.3', requestCert: true, rejectUnauthorized: true, ca: servidor.cert } }),
      ]);
      const r = await Promise.all(reles.map((x) => noNode(x.url)));
      expect(r.map((x) => x.naoSaiu)).toEqual([false, false, false, false]);
      for (const x of reles) expect(x.visto.aplicacao).toBeGreaterThan(CORPO.length);
    }, 20_000);
  });

  describe('de quem é a prova', () => {
    const fechada = async (): Promise<string> => {
      const s = net.createServer();
      const porta = await ouvir(s);
      await new Promise((r) => s.close(r));
      return `https://127.0.0.1:${porta}/ws`;
    };

    test('transporte embrulhado que tenta de novo: o erro da segunda não prova nada da primeira', async () => {
      const dentro = criar();
      const url = await fechada();
      const r = await rele((s) => s.destroy());
      const fora: Transporte = {
        ...dentro,
        enviar: (p) => dentro.enviar({ ...p, url: r.url }).catch(() => dentro.enviar({ ...p, url })),
      };
      const e = await falha(fora, url);
      expect(r.visto.decifrado).toBeGreaterThan(CORPO.length);
      expect(envioNaoSaiu(e, dentro)).toBe(true);
      expect(envioNaoSaiu(e, fora)).toBe(false);
    });

    test('`enviar` trocado no próprio objeto também perde a prova', async () => {
      const t = criar();
      const url = await fechada();
      const original = t.enviar;
      (t as { enviar: Transporte['enviar'] }).enviar = (p) => original(p).catch(() => original(p));
      expect(envioNaoSaiu(await falha(t, url), t)).toBe(false);
    });

    test('quem repassa cada pedido uma vez só se declara, e a prova volta a valer', async () => {
      const dentro = criar();
      const url = await fechada();
      const fora = vincularRepasse({ ...dentro, enviar: (p) => dentro.enviar({ ...p, url }) }, dentro);
      expect(envioNaoSaiu(await falha(fora, 'https://nao-existe.invalid/'), fora)).toBe(true);
      expect(envioNaoSaiu(await falha(criar(), url), fora)).toBe(false);
    });

    test('identidade helper: sem prova', async () => {
      const helper = {
        enviar: () => Promise.reject(new Error('dial tcp: connection refused')),
      } as unknown as HelperTlsExterno;
      const t = criarTransporteNode({ identidade: { tipo: 'helper', helper, identidade: 'x' } as never });
      transportes.push(t);
      expect(envioNaoSaiu(await falha(t, 'https://127.0.0.1/ws'), t)).toBe(false);
    });

    test('valor qualquer', () => {
      const t = criar();
      for (const e of [undefined, null, 'x', new Error('x')]) expect(envioNaoSaiu(e, t)).toBe(false);
    });
  });
});
