/** Execução de um envio do laboratório, igual em Bun (em processo), Node e Deno (via `client.ts`). */
import { abrirPfx, decodificarBase64 } from '@sinete/cert';
import type { ErroSinete } from '@sinete/core';
import { relogioDoSistema } from '@sinete/core';
import type { EndpointResolvido, IdentidadeTls, PerfilTls, Transporte } from '../../src/index.node.ts';
import { criarTransporte, detectarRuntime, envioNaoSaiu, politicaDeHostsPermitidos } from '../../src/index.node.ts';

export interface LabClientInput {
  url: string;
  certChain?: string;
  key?: string;
  pfxB64?: string;
  password?: string;
  additionalCa: string[];
  /** Perfil TLS simulado para o host local (para exercitar a recusa do Deno). */
  profile?: Partial<PerfilTls>;
  allowHosts?: string[];
  timeoutMs?: number;
  /**
   * Com `antesDeConectar` que recusa a primeira conexão: dois envios, o primeiro vetado pelo gancho e o segundo
   * normal. Num servidor de uma conexão só (`-naccept 1`), o segundo só passa se o vetado não chegou a conectar.
   */
  vetarPrimeiraConexao?: boolean;
  /** Corpo do pedido. */
  corpo?: string;
  /**
   * Um envio por item, cancelado depois de tantas voltas do laço de eventos. O corpo de cada um começa por `#<ordem>#`,
   * e `naoSairam` traz a ordem dos que o transporte provou que não saíram.
   */
  abortos?: number[];
}

export interface LabClientResult {
  runtime: string;
  status?: number;
  body?: string;
  tls?: unknown;
  error?: { name: string | undefined; code: string | undefined; detalhes: unknown; message: string | undefined };
  /** Com `vetarPrimeiraConexao`: se o primeiro envio rejeitou com o próprio erro lançado pelo gancho. */
  vetoIntacto?: boolean;
  ganchos?: number;
  /** Com erro: `envioNaoSaiu` dele. */
  naoSaiu?: boolean;
  naoSairam?: number[];
}

function errorOf(e: unknown): NonNullable<LabClientResult['error']> {
  // O tipo do erro, e não uma forma solta: um membro renomeado no core quebra a compilação aqui.
  const err = e as Partial<Pick<ErroSinete, 'name' | 'code' | 'detalhes' | 'message'>>;
  return { name: err.name, code: err.code, detalhes: err.detalhes, message: err.message };
}

export async function runLabClient(input: LabClientInput): Promise<LabClientResult> {
  let identity: IdentidadeTls;
  if (input.pfxB64) {
    const ks = await abrirPfx(decodificarBase64(input.pfxB64), {
      senha: input.password ?? '',
      relogio: relogioDoSistema,
    });
    identity = { tipo: 'pem', ...ks.tlsPem() };
  } else identity = { tipo: 'pem', cadeia: input.certChain ?? '', chave: input.key ?? '' };
  const port = Number(new URL(input.url).port);
  const veto = new Error('sem vaga');
  let ganchos = 0;
  let transport: Transporte;
  try {
    transport = criarTransporte({
      identidade: identity,
      acsAdicionais: input.additionalCa,
      timeoutMs: input.timeoutMs ?? 10_000,
      ...(input.allowHosts ? { politica: politicaDeHostsPermitidos({ hosts: input.allowHosts, portas: [port] }) } : {}),
      ...(input.vetarPrimeiraConexao
        ? {
            antesDeConectar: () => {
              if (++ganchos === 1) throw veto;
            },
          }
        : {}),
    });
  } catch (e) {
    return { runtime: detectarRuntime(), error: errorOf(e) };
  }
  const endpoint = input.profile
    ? ({
        host: '127.0.0.1',
        url: input.url,
        tls: { host: '127.0.0.1', ...input.profile },
      } as unknown as EndpointResolvido)
    : undefined;
  try {
    let vetoIntacto: boolean | undefined;
    if (input.vetarPrimeiraConexao) {
      try {
        await transport.enviar({ url: input.url });
        vetoIntacto = false;
      } catch (e) {
        vetoIntacto = e === veto;
      }
    }
    if (input.abortos !== undefined) {
      const naoSairam: number[] = [];
      for (const [i, voltas] of input.abortos.entries()) {
        const corte = new AbortController();
        const envio = transport
          .enviar({ url: input.url, corpo: `#${i}#${input.corpo ?? ''}`, signal: corte.signal })
          .catch((e: unknown) => {
            if (envioNaoSaiu(e, transport)) naoSairam.push(i);
          });
        for (let k = 0; k < voltas; k++) await new Promise((r) => setImmediate(r));
        corte.abort();
        await envio;
      }
      return { runtime: transport.capacidades.runtime, naoSairam };
    }
    const res = await transport.enviar({
      url: input.url,
      ...(endpoint ? { endpoint } : {}),
      ...(input.corpo === undefined ? {} : { corpo: input.corpo }),
    });
    return {
      runtime: transport.capacidades.runtime,
      status: res.status,
      body: res.texto(),
      tls: res.tls,
      ...(vetoIntacto === undefined ? {} : { vetoIntacto, ganchos }),
    };
  } catch (e) {
    return { runtime: transport.capacidades.runtime, error: errorOf(e), naoSaiu: envioNaoSaiu(e, transport) };
  } finally {
    await transport.fechar();
  }
}
