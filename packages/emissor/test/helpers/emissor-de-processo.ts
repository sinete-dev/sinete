/**
 * Emissor sobre o store do guia e uma SEFAZ de mentira por HTTP. Importado pelo teste do Postgres e, rodado como
 * programa, é o outro processo do sistema: lê um comando por linha na entrada e responde um JSON por linha.
 */
import { createInterface } from 'node:readline';
import { relogioDoSistema } from '@sinete/core';
import type { Desfecho, Emissor, EmissorComDescarte, TransmissaoStore } from '../../src/index.ts';
import type { PerfilDocumento } from '../../src/perfil.ts';
import { criarEmissor } from '../../src/perfil.ts';
import { conectar } from './store-do-guia.ts';

export type Entrada = { readonly n: number };
const PRAZO_MS = 60_000;

function perfil(sefaz: string): PerfilDocumento<Entrada, object> {
  const pedir = async (caminho: string, xml: string): Promise<string> =>
    (await fetch(`${sefaz}/${caminho}`, { method: 'POST', body: xml })).text();
  const idDe = (xml: string): string => /id="([^"]+)"/.exec(xml)?.[1] ?? '';
  return {
    tipo: 'nfe',
    indefinido: () => false,
    criarCliente: () => ({}),
    assinar: async (e) => ({ id: `chave-${e.n}`, xml: `<doc id="chave-${e.n}"/>` }),
    async enviar(_c, xml, _modo, env): Promise<Desfecho> {
      const id = idDe(xml);
      await env?.relato?.comecar();
      const r = await pedir('envio', xml);
      env?.relato?.resposta(
        r === 'perdida'
          ? { tipo: 'sem-resposta' }
          : r === '999'
            ? { tipo: 'rejeitado' }
            : { tipo: 'tem', cStat: '100' },
      );
      if (r === 'perdida') return { documento: 'nfe', tipo: 'pendente', id, motivo: 'sem-resposta' };
      if (r === '999') {
        return { documento: 'nfe', tipo: 'pendente', id, motivo: 'consulta-indefinida', cStat: '999', xMotivo: 'x' };
      }
      return {
        documento: 'nfe',
        tipo: 'autorizado',
        id,
        cStat: '100',
        xMotivo: 'Autorizado',
        proc: '<proc/>',
        protocolo: {},
        bruto: {},
      };
    },
    async situacao(_c, xml) {
      const consta = (await pedir('consulta', xml)) === 'consta';
      return consta ? { situacao: 'consta', cStat: '100' } : { situacao: 'nao-consta', cStat: '217' };
    },
  };
}

export const emissorDe = (
  store: TransmissaoStore,
  sefaz: string,
  pfx: Uint8Array,
): Promise<Emissor<Entrada, object> & EmissorComDescarte> =>
  criarEmissor(perfil(sefaz), {
    pfx,
    senha: 'senha-sintetica',
    ambiente: 'homologacao',
    relogio: relogioDoSistema,
    store,
    aoDecidir: () => {},
  });

if (import.meta.main) {
  const { PG_URL, STORE, SEFAZ, PFX } = process.env as Record<string, string>;
  const { sql, store } = await conectar(PG_URL as string, STORE as string);
  const emissor = await emissorDe(store, SEFAZ as string, new Uint8Array(Buffer.from(PFX as string, 'base64')));
  const comandos: Record<string, (ref: string) => Promise<unknown>> = {
    emitir: (ref) => emissor.emitir(ref, { n: 2 }),
    retomar: (ref) => emissor.retomar(ref),
    // O envio que pegou a trava e ainda não fechou a transação: a linha fica presa no banco.
    async travarSemFechar(ref) {
      await sql.unsafe('BEGIN');
      return { travou: (await store.travar('nfe', ref, PRAZO_MS)) !== undefined };
    },
    fechar: async () => {
      await sql.unsafe('COMMIT');
      return {};
    },
  };
  console.log(JSON.stringify({ pid: process.pid }));
  for await (const linha of createInterface({ input: process.stdin })) {
    const [nome, ref] = linha.split(' ') as [string, string];
    const r = await comandos[nome]?.(ref).catch((e: { code?: string }) => ({ erro: e.code ?? String(e) }));
    console.log(JSON.stringify(r));
  }
  await sql.end();
}
