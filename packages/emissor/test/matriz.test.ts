/**
 * Matriz de falhas do emissor (ADR 0010, ajuste 12): cada falha de rede em cada chamada, com a queda do processo em
 * cada operação do store. A pergunta é uma: existe caminho em que o documento está, ou pode ficar, na SEFAZ, ou já
 * está impresso, e o emissor perde os bytes ou diz que está resolvido?
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { Desfecho, ResumoRetomada } from '../src/index.ts';
import type { Certs, Doc, Falha, Mundo } from './helpers/matriz.ts';
import { certsDaMatriz, DOCS, FALHAS_NFSE, FALHAS_SOAP, mundo, Queda, REF, TIPO } from './helpers/matriz.ts';

let certs: Certs;
beforeAll(async () => {
  certs = await certsDaMatriz();
}, 60_000);

const falhasDe = (doc: Doc): readonly Falha[] => (doc === 'nfse' ? FALHAS_NFSE : FALHAS_SOAP);
/** O papel sai antes da autorização: off-line da NFC-e (9) e do MDF-e (2), pelo `tpEmis` da chave. */
const impresso = (doc: Doc, id: string): boolean => doc !== 'nfse' && ['2', '9'].includes(id.charAt(34));

const TRIOS: ReadonlySet<Falha> = new Set(['ok', 'sem-resposta', 'atrasada', '108', '999']);

/** Todas as sequências de `n` falhas. */
function* sequencias(falhas: readonly Falha[], n: number): Generator<Falha[]> {
  if (n === 0) {
    yield [];
    return;
  }
  for (const s of sequencias(falhas, n - 1)) for (const f of falhas) yield [...s, f];
}

/** O que está na SEFAZ e ninguém tem: nem guardado, nem com os bytes no store. */
async function perdidos(m: Mundo, doc: Doc): Promise<string[]> {
  const gravado = await m.store.ler(TIPO(doc), REF);
  return m.naSefaz().filter((id) => !m.guardados.includes(id) && gravado?.id !== id);
}

const resumo = (d: Desfecho | undefined): string =>
  d === undefined ? 'nada' : 'cStat' in d && d.cStat !== undefined ? `${d.tipo} ${d.cStat}` : d.tipo;

/** Roda até o fim, com a SEFAZ de volta: devolve o defeito, se houver. */
async function conferir(
  m: Mundo,
  doc: Doc,
  d: Desfecho | undefined,
  assinado: string | undefined,
): Promise<string | undefined> {
  await m.entregarAtrasadas();
  const antes = await perdidos(m, doc);
  if (antes.length > 0) return `${resumo(d)}: na SEFAZ e sem os bytes`;
  if (assinado !== undefined && impresso(doc, assinado) && !m.guardados.includes(assinado)) {
    if ((await m.store.ler(TIPO(doc), REF))?.id !== assinado) return `${resumo(d)}: impresso e sem os bytes`;
  }
  // A volta: o processo novo retoma os bytes que ficaram, e eles têm de chegar à SEFAZ e ao integrador.
  m.falhas = [];
  m.queda = undefined;
  m.clock.avancar(20 * 60_000);
  const gravado = await m.store.ler(TIPO(doc), REF);
  if (gravado === undefined) return undefined;
  const p = await m.processo();
  let volta: ResumoRetomada | undefined;
  for (let i = 0; i < 3 && (await m.store.ler(TIPO(doc), REF)) !== undefined; i++) {
    volta = await p.retomarPendentes();
    m.clock.avancar(20 * 60_000);
  }
  if (!m.guardados.includes(gravado.id) || !m.naSefaz().includes(gravado.id)) {
    return `${resumo(d)}: a retomada não resolveu (${JSON.stringify(volta)})`;
  }
  return undefined;
}

async function rodar(doc: Doc, falhas: Falha[], queda?: Mundo['queda']): Promise<string | undefined> {
  const m = mundo(doc, certs);
  m.falhas = [...falhas];
  m.queda = queda;
  let d: Desfecho | undefined;
  let assinado: string | undefined;
  try {
    d = await (await m.processo()).emitir();
    assinado = d.id;
  } catch (e) {
    if (!(e instanceof Queda)) throw e;
    assinado = (await m.store.ler(TIPO(doc), REF))?.id;
  }
  const defeito = await conferir(m, doc, d, assinado);
  return defeito === undefined
    ? undefined
    : `${falhas.join(' > ')}${queda ? ` [cai ${queda.quando} de ${m.operacoes[queda.em]}]` : ''}: ${defeito}`;
}

describe.each([...DOCS])('%s', (doc) => {
  // Todas as duplas, e os trios das falhas que dão caminhos diferentes (as outras se comportam como uma destas).
  test('falhas de rede em sequência, sem queda', async () => {
    const defeitos: string[] = [];
    const trios = falhasDe(doc).filter((f) => TRIOS.has(f));
    for (const s of [...sequencias(falhasDe(doc), 2), ...sequencias(trios, 3)]) {
      const x = await rodar(doc, s);
      if (x !== undefined) defeitos.push(x);
    }
    expect(defeitos).toEqual([]);
  }, 120_000);

  test('a queda do processo em cada operação do store, com uma falha de rede', async () => {
    const defeitos: string[] = [];
    for (const f of falhasDe(doc)) {
      const m = mundo(doc, certs);
      m.falhas = [f];
      await (await m.processo()).emitir();
      for (let em = 0; em < m.operacoes.length; em++) {
        for (const quando of ['antes', 'depois'] as const) {
          const x = await rodar(doc, [f], { em, quando });
          if (x !== undefined) defeitos.push(x);
        }
      }
    }
    expect(defeitos).toEqual([]);
  }, 120_000);

  test('retomada, avulsa e em lote, com falhas depois de um envio sem resposta', async () => {
    const defeitos: string[] = [];
    for (const primeira of ['sem-resposta', 'atrasada'] as const) {
      for (const s of sequencias(falhasDe(doc), 2)) {
        for (const lote of [false, true]) {
          const m = mundo(doc, certs);
          const p = await m.processo();
          // O envio e a consulta que o resolveria.
          m.falhas = [primeira, 'nao-chegou'];
          const { id } = await p.emitir();
          m.clock.avancar(10 * 60_000);
          m.falhas = [...s];
          const d = lote ? undefined : await p.retomar();
          if (lote) await p.retomarPendentes();
          const x = await conferir(m, doc, d, id);
          if (x !== undefined) defeitos.push(`${primeira}, retomada${lote ? ' em lote' : ''} ${s.join(' > ')}: ${x}`);
        }
      }
    }
    expect(defeitos).toEqual([]);
  }, 120_000);
});

test('a contingência automática entra: NF-e na SVC, NFC-e off-line', async () => {
  for (const [doc, tpEmis] of [
    ['nfe-auto', '6'],
    ['nfce-auto', '9'],
  ] as const) {
    const d = await (await mundo(doc, certs).processo()).emitir();
    expect([doc, d.id.charAt(34)]).toEqual([doc, tpEmis]);
  }
});

/**
 * O reenvio volta recusado, e a SEFAZ autoriza o primeiro envio, que estava a caminho: um código que o catálogo não tem,
 * um que depende de outra pessoa ou de outro documento e um que depende de uma tabela da SEFAZ (ADR 0010, ajuste 16).
 */
const RECUSAS: Readonly<Record<'nfe' | 'mdfe' | 'nfse', readonly string[]>> = {
  nfe: ['7777', '305', '233', '267', '778'],
  mdfe: ['7777', '677', '673', '657', '683'],
  nfse: ['E7777', 'E0204', 'E0035', 'E0240'],
};

test.each([...DOCS])('%s: a recusa do reenvio que não é do conteúdo não apaga o XML', async (doc) => {
  const defeitos: string[] = [];
  for (const codigo of RECUSAS[TIPO(doc)]) {
    const m = mundo(doc, certs);
    // A NFC-e da contingência automática é gravada sem envio, e o primeiro envio já é o da retomada.
    m.falhas = ['atrasada', 'ok', `recusa ${codigo}`];
    const d = await (await m.processo()).emitir();
    const x = await conferir(m, doc, d, d.id);
    if (x !== undefined) defeitos.push(`${codigo}: ${x}`);
  }
  expect(defeitos).toEqual([]);
});

test.each([...DOCS])('%s: a recusa que prende o número avisa quem integra, e a do conteúdo libera', async (doc) => {
  const DO_CONTEUDO = { nfe: '483', mdfe: '612', nfse: 'E0431' } as const;
  // Cada chamada consulta a chave, que não consta, e reenvia. A NFC-e da contingência automática sai sem o primeiro envio.
  const primeira: Falha[] = ['nao-chegou', 'ok'];
  const defeitos: string[] = [];
  for (const codigo of [...RECUSAS[TIPO(doc)], DO_CONTEUDO[TIPO(doc)]]) {
    const m = mundo(doc, certs);
    const p = await m.processo();
    m.falhas = [...primeira, `recusa ${codigo}`];
    await p.emitir();
    for (let i = 0; i < 6 && m.avisos.length === 0; i++) {
      m.clock.avancar(24 * 60 * 60_000);
      m.falhas = ['ok', `recusa ${codigo}`];
      await p.retomarPendentes();
    }
    const gravado = await m.store.ler(TIPO(doc), REF);
    const veio = gravado === undefined ? 'liberou' : m.avisos.join(', ');
    if (veio !== (codigo === DO_CONTEUDO[TIPO(doc)] ? 'liberou' : 'reenvio-recusado'))
      defeitos.push(`${codigo}: ${veio}`);
  }
  expect(defeitos).toEqual([]);
});

// O cancelamento não depende de como a nota foi emitida: um de cada documento.
describe.each(['nfe', 'mdfe', 'nfse'] as const)('eventos: %s', (doc) => {
  test('cancelamento: nunca diz recusado com o evento registrado, nem registrado sem ele', async () => {
    const defeitos: string[] = [];
    for (const s of sequencias(falhasDe(doc), 2)) {
      const m = mundo(doc, certs);
      const p = await m.processo();
      const nota = await p.emitir();
      // Na NFS-e a chave é a da nota gerada, não o Id da DPS.
      const chave = m.chave(nota);
      m.clock.avancar(60_000);
      // A primeira chamada é a consulta do protocolo, menos na NFS-e.
      m.falhas = [...(doc === 'nfse' ? [] : (['ok'] as const)), ...s];
      const d = await p.cancelar(chave);
      await m.entregarAtrasadas();
      const la = m.cancelada(chave);
      if ((d.tipo === 'recusado' && la) || (d.tipo === 'registrado' && !la)) {
        defeitos.push(`${s.join(' > ')}: ${d.tipo} ${d.cStat}, ${la ? 'e' : 'e não'} está na SEFAZ`);
      }
      // O usuário tenta de novo com o serviço ainda fora: um cancelamento já registrado não vira recusa.
      m.falhas = ['108'];
      const denovo = await p.cancelar(chave);
      if (denovo.tipo === 'recusado' && m.cancelada(chave))
        defeitos.push(`${s.join(' > ')}, de novo: recusado ${denovo.cStat}`);
      m.falhas = [];
      const volta = await p.cancelar(chave);
      if (volta.tipo !== 'registrado')
        defeitos.push(`${s.join(' > ')}: ${d.tipo}, e a repetição dá ${volta.tipo} ${volta.cStat}`);
    }
    expect(defeitos).toEqual([]);
  }, 120_000);
});

test.each(['nfe', 'mdfe'] as const)(
  '%s cancelado, e a consulta não traz o evento: pendente, nunca recusado',
  async (doc) => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const { id } = await p.emitir();
    m.clock.avancar(60_000);
    // A consulta do protocolo, o pedido registrado com 999 na resposta e a consulta que o confere.
    m.falhas = ['ok', '999-depois', 'sem-evento'];
    const d = await p.cancelar(id);
    expect(m.cancelada(id)).toBe(true);
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida' });
    expect((await p.cancelar(id)).tipo).toBe('registrado');
  },
);
