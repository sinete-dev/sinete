/** Cenário do CT-e contra o simulador em processo: certificado sintético, transporte e cliente. */
import type { RelogioManual } from '@sinete/core';
import { ErroDeValidacao, relogioManual } from '@sinete/core';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { PedidoTransporte, Transporte } from '@sinete/transport';
import { lerChaveAcesso, montarChaveAcesso } from '@sinete/validators';
import type {
  ClienteCte,
  ClienteCteOpcoes,
  CteMontado,
  CteOsMontado,
  CteSimplificadoMontado,
  DadosCte,
  MontarCteOpcoes,
} from '../../src/index.ts';
import { assinarCte, criarClienteCte, montarCte } from '../../src/index.ts';
import type { SefazSimCte } from '../../src/sefaz-sim/index.ts';
import { criarSefazSimCte, redirecionarCteParaSim } from '../../src/sefaz-sim/index.ts';
import { CNPJ_EMIT, cte, EMISSAO, opcoes } from './cte.ts';

export const certificado = (extra: { cnpj?: string } = {}): Promise<CertificadoSintetico> =>
  certificadoSintetico({ relogio: relogioManual(EMISSAO), papel: 'titular', cnpj: extra.cnpj ?? CNPJ_EMIT });

export interface Cenario {
  readonly relogio: RelogioManual;
  readonly sim: SefazSimCte;
  readonly cliente: ClienteCte;
  /** Pedidos que saíram do cliente, antes do redirecionamento. */
  readonly pedidos: PedidoTransporte[];
}

export function cenario(c: CertificadoSintetico, extra: Partial<ClienteCteOpcoes> = {}): Cenario {
  const relogio = relogioManual(EMISSAO);
  const sim = criarSefazSimCte({ relogio, ambiente: extra.ambiente ?? 'homologacao' });
  const pedidos: PedidoTransporte[] = [];
  const real = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: c.der }), URL_BASE_SIM);
  const transporte: Transporte = {
    ...real,
    enviar: (p) => {
      pedidos.push(p);
      return real.enviar(p);
    },
  };
  return {
    relogio,
    sim,
    pedidos,
    cliente: criarClienteCte({
      transporte,
      relogio,
      assinador: c.assinador,
      ambiente: 'homologacao',
      uf: 'MT',
      timeoutMs: 500,
      ...extra,
    }),
  };
}

export async function montado(e: DadosCte = cte(), o: Partial<MontarCteOpcoes> = {}): Promise<CteMontado> {
  const r = await montarCte(e, opcoes(o));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

/** O CT-e com outros campos do `ide` e a chave refeita. */
export function comIde<T extends CteMontado | CteSimplificadoMontado | CteOsMontado>(
  c: T,
  campos: Readonly<Record<string, string>>,
): T {
  const lida = lerChaveAcesso(c.chave);
  if (!lida.ok) throw new Error(lida.erro.mensagem);
  const v = lida.valor;
  const chave = montarChaveAcesso({
    cUF: v.cUF,
    aamm: v.aamm,
    emitente: c.chave.slice(6, 20),
    mod: c.chave.slice(20, 22) as '57' | '67',
    serie: Number(campos.serie ?? v.serie),
    nNF: Number(campos.nCT ?? c.chave.slice(25, 34)),
    tpEmis: campos.tpEmis ?? c.chave.slice(34, 35),
    cNF: campos.cCT ?? c.chave.slice(35, 43),
  });
  let xml = c.xml.replaceAll(c.chave, chave).replace(/<cDV>\d<\/cDV>/, `<cDV>${chave.slice(43)}</cDV>`);
  for (const [nome, valor] of Object.entries(campos)) {
    xml = xml.replace(new RegExp(`<${nome}>[^<]*</${nome}>`), `<${nome}>${valor}</${nome}>`);
  }
  return { ...c, chave, id: `CTe${chave}`, xml };
}

export const assinar = (
  c: CteMontado | CteSimplificadoMontado | CteOsMontado,
  cert: CertificadoSintetico,
): Promise<string> => assinarCte(c, cert.assinador);

export const codigo = (r: { readonly tipo: string; readonly cStat: string }): string => `${r.tipo} ${r.cStat}`;

/** Um CT-e autorizado no simulador, na UF ou na SVC. */
export async function autorizado(
  cert: CertificadoSintetico,
  e?: DadosCte,
  tpEmis?: '7',
): Promise<Cenario & { readonly chave: string; readonly nProt: string }> {
  const cen = cenario(cert);
  cen.sim.definirSvc('MT', true);
  const normal = await montado(e);
  const m = tpEmis === undefined ? normal : comIde(normal, { tpEmis });
  const r = await cen.cliente.autorizar(await assinar(m, cert));
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  return { ...cen, chave: m.chave, nProt: r.valor.nProt ?? '' };
}

/** As ocorrências do `ErroDeValidacao` de um pedido, como `caminho code origem`. */
export async function ocorrencias(p: Promise<unknown>): Promise<string[]> {
  const e = await p.catch((x: unknown) => x);
  if (!(e instanceof ErroDeValidacao)) throw new Error(`esperava ErroDeValidacao, veio ${String(e)}`);
  return e.ocorrencias.map((o) => `${o.caminho} ${o.code} ${o.origem ?? ''}`.trim());
}
