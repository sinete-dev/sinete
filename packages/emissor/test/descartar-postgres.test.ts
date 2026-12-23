/**
 * `descartar` contra um envio de outro processo do sistema, num PostgreSQL de verdade, com o adaptador do guia. O PGlite
 * roda dentro de um processo só e não prova a trava entre dois.
 *
 * Precisa de `SINETE_TESTE_PG_URL`, um PostgreSQL em que o usuário possa criar bancos: o teste cria o dele e o apaga no
 * fim. Sem a variável, os testes são pulados, com aviso. A CI tem um.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { relogioManual } from '@sinete/core';
import { certificadoSintetico, pfxSintetico } from '@sinete/sefaz-sim';
import { SQL } from 'bun';
import { casosDoContrato } from '../src/contrato.ts';
import type { TransmissaoStore } from '../src/index.ts';
import { emissorDe } from './helpers/emissor-de-processo.ts';
import type { Conexao } from './helpers/store-do-guia.ts';
import { conectar, escreverStoreDoGuia, tabelasDoGuia } from './helpers/store-do-guia.ts';

const URL_PG = process.env.SINETE_TESTE_PG_URL;
if (URL_PG === undefined) {
  console.warn('descartar-postgres: PULADO, sem SINETE_TESTE_PG_URL. Veja CONTRIBUTING.md, "Teste com PostgreSQL".');
}

/** SEFAZ de mentira. A consulta é atrasada: diz que não consta mesmo com a nota aceita, que é quando apagar perde. */
function criarSefaz() {
  const s = {
    aceitas: new Set<string>(),
    pedidos: [] as string[],
    resposta: 'autorizado' as 'autorizado' | 'perdida' | '999',
    portoes: {} as Record<string, Promise<void> | undefined>,
    async ate(caminho: string): Promise<void> {
      while (!s.pedidos.includes(caminho)) await Bun.sleep(5);
    },
  };
  const servidor = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    idleTimeout: 60,
    async fetch(req) {
      const caminho = new URL(req.url).pathname.slice(1);
      const xml = await req.text();
      s.pedidos.push(caminho);
      if (caminho === 'envio') s.aceitas.add(xml);
      await s.portoes[caminho];
      return new Response(caminho === 'envio' ? s.resposta : 'nao-consta');
    },
  });
  return { s, servidor };
}

describe.skipIf(URL_PG === undefined)('descartar com dois processos no PostgreSQL', () => {
  const banco = `sinete_teste_${crypto.randomUUID().replaceAll('-', '')}`;
  const dir = mkdtempSync(join(tmpdir(), 'sinete-pg-'));
  const { s, servidor } = criarSefaz();
  const sefaz = `http://127.0.0.1:${servidor.port}`;
  let admin: SQL;
  let url: string;
  let modulo: string;
  let a: Conexao;
  let b: Conexao;
  let pfx: Uint8Array;
  let outro: ReturnType<typeof subir>;
  let linhas: AsyncIterator<string>;
  let pidDoOutro: number;

  const subir = () =>
    Bun.spawn([process.execPath, join(import.meta.dir, 'helpers/emissor-de-processo.ts')], {
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'inherit',
      env: { ...process.env, PG_URL: url, STORE: modulo, SEFAZ: sefaz, PFX: Buffer.from(pfx).toString('base64') },
    });
  async function* lerLinhas(fluxo: ReadableStream<Uint8Array>): AsyncGenerator<string> {
    let resto = '';
    const texto = new TextDecoder();
    for await (const parte of fluxo) {
      resto += texto.decode(parte, { stream: true });
      const partes = resto.split('\n');
      resto = partes.pop() as string;
      yield* partes;
    }
  }
  /** Um comando ao outro processo. A resposta vem quando ele termina. */
  const pedir = async (comando: string): Promise<Record<string, unknown>> => {
    outro.stdin.write(`${comando}\n`);
    outro.stdin.flush();
    return JSON.parse((await linhas.next()).value);
  };
  const limpar = () => a.sql.unsafe('TRUNCATE transmissao, transmissao_recusa, autorizador_contingencia');
  const portao = (caminho: string): (() => void) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    s.portoes[caminho] = promise;
    return resolve;
  };
  const parar = () => a.sql.unsafe("UPDATE transmissao SET atividade_em = now() - interval '1 hour'");
  /** O descarte deste processo, com a conexão `a`. */
  const descartar = async (store: TransmissaoStore = a.store) => (await emissorDe(store, sefaz, pfx)).descartar('nota');

  beforeAll(async () => {
    admin = new SQL(URL_PG as string, { max: 1 });
    await admin.unsafe(`CREATE DATABASE ${banco}`);
    const u = new URL(URL_PG as string);
    u.pathname = `/${banco}`;
    url = u.href;
    modulo = escreverStoreDoGuia(dir);
    a = await conectar(url, modulo);
    b = await conectar(url, modulo);
    for (const t of tabelasDoGuia()) await a.sql.unsafe(t);
    const clock = relogioManual(new Date(Date.now()).toISOString());
    const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
    const titular = await certificadoSintetico({
      relogio: clock,
      papel: 'titular',
      cnpj: '11222333000181',
      emissor: ac,
    });
    pfx = pfxSintetico(titular, 'senha-sintetica', { cadeia: [ac] });
    outro = subir();
    linhas = lerLinhas(outro.stdout);
    pidDoOutro = JSON.parse((await linhas.next()).value).pid;
  }, 60_000);

  afterAll(async () => {
    outro?.stdin.end();
    await outro?.exited;
    await a?.sql.end();
    await b?.sql.end();
    await admin?.unsafe(`DROP DATABASE IF EXISTS ${banco}`);
    await admin?.end();
    servidor.stop(true);
    rmSync(dir, { recursive: true });
  });

  /** Uma nota presa há uma hora pelo 999, que a SEFAZ não tem. */
  beforeEach(async () => {
    s.portoes = {};
    await limpar();
    s.resposta = '999';
    const e = await emissorDe(a.store, sefaz, pfx);
    expect(await e.emitir('nota', { n: 1 })).toMatchObject({ tipo: 'pendente' });
    await parar();
    s.resposta = 'perdida';
    s.aceitas.clear();
    s.pedidos = [];
  });

  test('são dois processos e duas conexões', async () => {
    expect(pidDoOutro).not.toBe(process.pid);
    expect(await descartar()).toMatchObject({ tipo: 'descartado' });
    expect(await a.store.ler('nfe', 'nota')).toBeUndefined();
  });

  test('o envio pega a trava primeiro: o descarte perde, sem consultar, e a nota é autorizada', async () => {
    const soltar = portao('envio');
    s.resposta = 'autorizado';
    const envio = pedir('retomar nota');
    await s.ate('envio');
    expect(await descartar()).toMatchObject({ tipo: 'mantido', motivo: 'recente', id: 'chave-1' });
    expect(s.pedidos).toEqual(['envio']);
    expect((await a.store.ler('nfe', 'nota'))?.xml).toBe('<doc id="chave-1"/>');
    soltar();
    expect(await envio).toMatchObject({ tipo: 'autorizado', id: 'chave-1' });
  });

  test('os dois ao mesmo tempo: o descarte espera a linha do banco e perde quando o envio fecha a trava', async () => {
    expect(await pedir('travarSemFechar nota')).toEqual({ travou: true });
    let acabou = false;
    const descarte = descartar().finally(() => {
      acabou = true;
    });
    const esperando = async (): Promise<boolean> => {
      const r = await b.sql.unsafe(
        "SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
      );
      return r.length > 0;
    };
    while (!(await esperando())) await Bun.sleep(5);
    expect(acabou).toBe(false);
    await pedir('fechar');
    expect(await descarte).toMatchObject({ tipo: 'mantido', motivo: 'recente', id: 'chave-1' });
    expect(await a.store.ler('nfe', 'nota')).toBeDefined();
  });

  test('o descarte pega a trava primeiro: o envio é recusado sem chegar à SEFAZ, e o número fica livre', async () => {
    const soltar = portao('consulta');
    const descarte = descartar();
    await s.ate('consulta');
    expect(await pedir('retomar nota')).toEqual({ erro: 'transmissao_em_andamento' });
    expect(s.pedidos).toEqual(['consulta']);
    soltar();
    expect(await descarte).toMatchObject({ tipo: 'descartado' });
    s.resposta = 'autorizado';
    expect(await pedir('emitir nota')).toMatchObject({ tipo: 'autorizado', id: 'chave-2' });
    expect([...s.aceitas]).toEqual(['<doc id="chave-2"/>']);
  });

  /** O envio do outro processo começa e termina, sem resposta, entre a leitura do `descartar` e a trava dele. */
  const comEnvioNaBrecha = (travar: TransmissaoStore['travarParado']): TransmissaoStore => ({
    ...a.store,
    async travarParado(...args) {
      expect(await pedir('retomar nota')).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
      expect(s.aceitas.size).toBe(1);
      return travar?.(...args);
    },
  });

  test('o envio começa e termina entre a leitura e a trava: o descarte perde, e o XML aceito fica', async () => {
    expect(await descartar(comEnvioNaBrecha(a.store.travarParado))).toMatchObject({ motivo: 'recente' });
    expect(s.pedidos).toEqual(['envio']);
    s.resposta = 'autorizado';
    expect(await pedir('retomar nota')).toMatchObject({ tipo: 'autorizado', id: 'chave-1' });
  });

  test('mesmo com o travar comum no lugar do travarParado, a anotação do envio do outro processo segura o XML', async () => {
    const r = await descartar(comEnvioNaBrecha((tipo, ref, prazo) => a.store.travar(tipo, ref, prazo)));
    expect(r).toMatchObject({ tipo: 'mantido', motivo: 'sem-rejeicao' });
    expect([...s.aceitas]).toEqual(['<doc id="chave-1"/>']);
    expect((await a.store.ler('nfe', 'nota'))?.xml).toBe('<doc id="chave-1"/>');
  });

  for (const caso of casosDoContrato({
    criar: async () => {
      await limpar();
      return { a: a.store, b: b.store };
    },
  })) {
    test(`contrato: ${caso.nome}`, caso.rodar, 30_000);
  }
});
