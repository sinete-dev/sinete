/**
 * Injeção de falha no emissor do CT-e: todas as combinações de resposta em cada chamada da emissão, e a queda em cada passo
 * do store. Em nenhuma o CT-e que existe na SEFAZ, ou já impresso, pode ficar sem os bytes.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { relogioManual } from '@sinete/core';
import type { CertificadoAberto, TransmissaoStore } from '@sinete/emissor';
import { abrirCertificado, retomarPendentes } from '@sinete/emissor';
import { criarBancoMemoria, criarMemoriaStore } from '@sinete/emissor/memoria';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, pfxSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { PedidoTransporte } from '@sinete/transport';
import { ErroTransporte } from '@sinete/transport';
import tabela from '../src/data/emissor.json' with { type: 'json' };
import type { DesfechoCte, EmissorCte } from '../src/emissor/index.ts';
import { criarEmissorCte } from '../src/emissor/index.ts';
import type { DadosCte } from '../src/index.ts';
import type { SefazSimCte } from '../src/sefaz-sim/index.ts';
import { criarSefazSimCte, redirecionarCteParaSim } from '../src/sefaz-sim/index.ts';
import { CNPJ_EMIT, cte, EMISSAO } from './helpers/cte.ts';

/**
 * O que acontece com uma chamada: responde; se perde na ida; se perde na volta; chega à SEFAZ só depois da emissão; ou é
 * recusada sem a SEFAZ olhar o CT-e.
 */
const ACOES = ['responde', 'perde-ida', 'perde-volta', 'atrasa', '108', '678', '999'] as const;
/** Um cStat sozinho responde sem a SEFAZ olhar o CT-e; `processa`, depois de ela o julgar. */
type Acao = (typeof ACOES)[number] | `${number}` | `processa ${number}`;

const SENHA = 'senha-sintetica';
const REF = 'cte-1';
const TIPO = 'cte' as never;

let titular: CertificadoSintetico;
/** Aberto uma vez: cada cenário cria um emissor, e abrir o PFX é a parte lenta. */
let certificado: CertificadoAberto;
beforeAll(async () => {
  const relogio = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio, papel: 'ac', diasDeValidade: 3650 });
  titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  const pfx = pfxSintetico(titular, SENHA, { cadeia: [ac] });
  certificado = await abrirCertificado({ pfx, senha: SENHA }, { relogio });
}, 60_000);

interface Cenario {
  readonly relogio: RelogioManual;
  readonly sim: SefazSimCte;
  readonly store: TransmissaoStore;
  readonly emissor: EmissorCte;
  /** A chave de cada documento que o integrador guardou. */
  readonly guardados: string[];
  /** Uma ação por chamada. Sem mais nenhuma, a chamada responde. */
  roteiro: Acao[];
  chamadas: number;
  /** A chamada em que chega à SEFAZ o que estava na rede. */
  chegaNaChamada?: number;
  /** Entrega à SEFAZ o que ainda está na rede. */
  entregar(): Promise<void>;
}

async function cenario(store?: (s: TransmissaoStore) => TransmissaoStore): Promise<Cenario> {
  const relogio = relogioManual(EMISSAO);
  const sim = criarSefazSimCte({ relogio });
  const memoria = criarMemoriaStore({ relogio, banco: criarBancoMemoria() });
  const naRede: (() => Promise<unknown>)[] = [];
  const guardados: string[] = [];
  const emissor = await criarEmissorCte({
    certificado,
    ambiente: 'homologacao',
    uf: 'MT',
    relogio,
    store: store?.(memoria) ?? memoria,
    recusaRepetida: false,
    aoDecidir: (_r, d) => {
      if ('proc' in d && d.proc !== undefined) guardados.push(d.id);
    },
    transporte: () => {
      const real = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM);
      const enviar = async (p: PedidoTransporte): ReturnType<typeof real.enviar> => {
        if (c.chamadas === c.chegaNaChamada) await entregar();
        const acao = c.roteiro[c.chamadas++] ?? 'responde';
        if (acao === 'responde') return real.enviar(p);
        if (acao === 'perde-volta' || acao.startsWith('processa')) await real.enviar(p);
        if (acao === 'atrasa') naRede.push(() => real.enviar(p));
        const cStat = /\d+$/.exec(acao)?.[0];
        if (cStat === undefined) throw new ErroTransporte('falha_rede', `sem resposta (${acao})`);
        // A resposta do serviço paralisado, com o código pedido.
        sim.definirParalisacao('108', 'MT');
        const r = await real.enviar(p);
        sim.definirParalisacao(undefined, 'MT');
        const texto = r.texto().replace('<cStat>108<', `<cStat>${cStat}<`);
        return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
      };
      return { ...real, enviar };
    },
  });
  const entregar = async (): Promise<void> => {
    for (const chega of naRede.splice(0)) await chega();
  };
  const c: Cenario = { relogio, sim, store: memoria, emissor, guardados, roteiro: [], chamadas: 0, entregar };
  return c;
}

const resumo = (d: DesfechoCte | undefined): string =>
  d === undefined ? '' : [d.tipo, 'motivo' in d ? d.motivo : '', 'cStat' in d ? d.cStat : ''].filter(Boolean).join(' ');

/** Os roteiros que diferem em alguma chamada feita: a ação além da última chamada não muda nada. */
async function percorrer(roda: (roteiro: Acao[]) => Promise<number>, maximo: number): Promise<number> {
  let feitos = 0;
  const fila: Acao[][] = ACOES.map((a) => [a]);
  for (let r = fila.shift(); r !== undefined; r = fila.shift()) {
    const chamadas = await roda(r);
    if (chamadas > r.length && r.length < maximo) fila.push(...ACOES.map((a) => [...(r as Acao[]), a]));
    else feitos++;
  }
  return feitos;
}

const OFFLINE: DadosCte = cte({
  contingencia: {
    tpEmis: '2',
    dhCont: relogioManual(EMISSAO).agora(),
    xJust: 'Sem acesso à internet na filial',
  },
});

/** O que a emissão deixou, depois que tudo o que estava na rede chegou: `undefined` quando está certo. */
async function defeito(c: Cenario, d: DesfechoCte | undefined, impresso: boolean): Promise<string | undefined> {
  if (d === undefined) return 'sem desfecho';
  await c.entregar();
  const gravado = await c.store.ler(TIPO, REF);
  const naSefaz = c.sim.cte(d.id);
  const guardado = c.guardados.includes(d.id);
  if (d.tipo === 'autorizado' && !guardado) return 'autorizado sem o integrador guardar';
  if (d.tipo === 'autorizado' && naSefaz === undefined) return 'autorizado que não existe na SEFAZ';
  if (gravado !== undefined && gravado.id !== d.id) return 'gravação de outra chave';
  if (naSefaz !== undefined && !guardado && gravado === undefined) return `na SEFAZ, sem os bytes (${resumo(d)})`;
  if (impresso && !guardado && gravado === undefined) return `impresso, sem os bytes (${resumo(d)})`;
  if (naSefaz !== undefined && d.tipo === 'recusado') return `na SEFAZ, e o desfecho é ${resumo(d)}`;
  return undefined;
}

describe('falha em cada chamada', () => {
  for (const [nome, entrada, impresso] of [
    ['normal', cte(), false],
    ['off-line', OFFLINE, true],
  ] as const) {
    test(`emissão ${nome}, e a retomada sem falha termina com a mesma chave`, async () => {
      const defeitos: string[] = [];
      const feitos = await percorrer(async (roteiro) => {
        const c = await cenario();
        c.roteiro = roteiro;
        const d = await c.emissor.emitir(REF, entrada);
        const { chamadas } = c;
        const x = await defeito(c, d, impresso);
        if (x !== undefined) defeitos.push(`${roteiro.join(', ')}: ${x}`);
        else if (d.tipo === 'pendente') {
          const r = await c.emissor.retomar(REF);
          if (r?.tipo !== 'autorizado' || r.id !== d.id) defeitos.push(`${roteiro.join(', ')}: retomada ${resumo(r)}`);
        }
        return chamadas;
      }, 4);
      expect(feitos).toBeGreaterThan(50);
      expect(defeitos).toEqual([]);
    }, 60_000);

    test(`retomada ${nome} do que ficou sem resposta`, async () => {
      const defeitos: string[] = [];
      for (const primeira of ['perde-ida', 'perde-volta', 'atrasa'] as const) {
        await percorrer(async (roteiro) => {
          const c = await cenario();
          c.roteiro = [primeira, 'perde-ida'];
          const antes = await c.emissor.emitir(REF, entrada);
          expect(resumo(antes)).toBe('pendente sem-resposta');
          c.roteiro = roteiro;
          c.chamadas = 0;
          const d = await c.emissor.retomar(REF);
          const { chamadas } = c;
          const x = d?.id === antes.id ? await defeito(c, d, impresso) : 'outra chave';
          if (x !== undefined) defeitos.push(`${primeira} / ${roteiro.join(', ')}: ${x}`);
          return chamadas;
        }, 3);
      }
      expect(defeitos).toEqual([]);
    }, 60_000);
  }
});

describe('envio sem veredito: o 217 e a recusa que não julga o CT-e não liberam o XML', () => {
  // A recusa do conteúdo vale para os dois envios, que levam os mesmos bytes.
  const JULGA = ['519', '676'];
  // O que não diz nada do envio anterior: queda, exceção, duplicidade, serviço, SVC desligada, consumo, cadastro e base.
  const NAO_JULGA = ['perde-ida', '999', '204', '205', '218', '539', '108', '109', '114', '678', '203', '230', '661'];
  // Escritos aqui também, para a matriz falhar se um deles sair da tabela.
  const TABELADOS = ['570', '228', '291', '563', '930', '520', '569', '652', '659', '231', '719'];
  // A do próprio CT-e já autorizado, a que depende do momento e a que depende de outro documento, inteiras.
  const MUDOU = [...tabela.talvezDoProprio, ...tabela.mudaComOMomento, ...tabela.mudaComOutroDocumento];
  const SEGUNDOS = [...JULGA, ...NAO_JULGA, ...TABELADOS, ...MUDOU] as Acao[];

  /** Emite com o primeiro desfecho, e o segundo é o do reenvio, na mesma chamada ou na retomada. */
  async function dois(primeiro: Acao, segundo: Acao, entrada: DadosCte): Promise<string> {
    const c = await cenario();
    c.roteiro = [primeiro, 'responde', segundo];
    let d: DesfechoCte | undefined = await c.emissor.emitir(REF, entrada);
    const { id } = d;
    if (c.chamadas < 3 && (await c.store.ler(TIPO, REF)) !== undefined) {
      c.roteiro = ['responde', segundo];
      c.chamadas = 0;
      d = await c.emissor.retomar(REF);
    }
    expect(d?.id).toBe(id);
    const gravado = await c.store.ler(TIPO, REF);
    if (gravado?.id !== id) return `sai (${resumo(d)})`;
    // O desfecho e o store dizem a mesma coisa: `recusado` manda emitir de novo com o mesmo número.
    return d?.tipo === 'recusado' ? `fica, e o desfecho é ${resumo(d)}` : 'fica';
  }

  for (const [nome, entrada, primeiros] of [
    ['normal', cte(), ['perde-ida', '999', '204']],
    ['off-line', OFFLINE, ['perde-ida', '999', '204', '114', '108']],
  ] as const) {
    for (const primeiro of primeiros) {
      test(`${nome}: ${primeiro}, e depois cada desfecho`, async () => {
        const obtido: Record<string, string> = {};
        for (const segundo of SEGUNDOS) obtido[segundo] = await dois(primeiro, segundo, entrada);
        const esperado = SEGUNDOS.map((s) => [s, JULGA.includes(s) ? `sai (recusado ${s})` : 'fica']);
        expect(obtido).toEqual(Object.fromEntries(esperado));
      }, 60_000);
    }
  }

  test('normal: 114, 108 e 570 na primeira resposta liberam, porque nenhum envio ficou sem resposta', async () => {
    for (const cStat of ['114', '108', '570'] as const) {
      const c = await cenario();
      c.roteiro = [cStat];
      const d = await c.emissor.emitir(REF, cte());
      expect(resumo(d)).toBe(`recusado ${cStat}`);
      expect(await c.store.ler(TIPO, REF)).toBeUndefined();
      // O que vier depois é de outro XML.
      expect((await c.emissor.emitir(REF, cte())).id).not.toBe(d.id);
    }
  });

  test('a SEFAZ autorizou, respondeu 999, 204 ou 218, e a consulta ainda não o mostrava: a retomada guarda o CT-e', async () => {
    for (const cStat of ['999', '204', '218'] as const) {
      const c = await cenario();
      c.roteiro = [`processa ${cStat}`, '217', '114', '217'];
      const d = await c.emissor.emitir(REF, cte());
      expect(d.tipo).toBe('pendente');
      expect(await defeito(c, d, false)).toBeUndefined();
      c.roteiro = [];
      expect(resumo(await c.emissor.retomar(REF))).toBe('autorizado 100');
      expect(c.guardados).toEqual([d.id]);
    }
  });

  test('a pendência diz que a chave não consta, e a retomada em lote avisa uma vez que o número está preso', async () => {
    const c = await cenario();
    c.roteiro = ['perde-ida', 'responde', '114', 'responde'];
    const d = await c.emissor.emitir(REF, cte());
    expect(d).toMatchObject({ tipo: 'pendente', cStat: '114', naoConsta: true });
    const avisos: string[] = [];
    for (let i = 1; i <= 5; i++) {
      c.relogio.avancar(61 * 60_000);
      c.chamadas = 0;
      c.roteiro = ['responde', '114', 'responde'];
      await retomarPendentes({
        store: c.store,
        relogio: c.relogio,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: (r, ultimo, tentativas, aviso) => {
          expect(ultimo).toMatchObject({ tipo: 'pendente', cStat: '114', naoConsta: true });
          avisos.push(`${tentativas} ${r.id === d.id} ${aviso?.motivo}`);
          expect(aviso?.mensagem).toContain('os bytes ficam');
        },
      });
    }
    // O motivo próprio (`reenvio-recusado`) vem da tabela do `@sinete/emissor`, que ganha o CT-e na publicação.
    expect(avisos).toEqual(['3 true sem-desfecho']);
    expect((await c.store.ler(TIPO, REF))?.id).toBe(d.id);
  });
});

test('a recusa que veio depois de o primeiro envio ser autorizado não descarta o CT-e', async () => {
  // A SVC desligada (114) e o prazo de emissão (228) são conferidos antes da duplicidade.
  for (const cStat of ['114', '228', '676'] as const) {
    const c = await cenario();
    c.roteiro = ['atrasa', 'responde', cStat];
    c.chegaNaChamada = 2;
    expect(resumo(await c.emissor.emitir(REF, cte()))).toBe('autorizado 100');
    expect(c.guardados).toHaveLength(1);
  }
});

test('a recusa que o mesmo XML pode vencer depois guarda os bytes do envio sem resposta', async () => {
  // 661: a NF-e pode chegar à base depois do reenvio e antes do primeiro envio, que ainda está na rede.
  const c = await cenario();
  c.roteiro = ['atrasa', 'responde', '661'];
  const d = await c.emissor.emitir(REF, cte());
  expect(resumo(d)).toBe('pendente consulta-indefinida 661');
  expect(await defeito(c, d, false)).toBeUndefined();
  expect(resumo(await c.emissor.retomar(REF))).toBe('autorizado 100');
});

describe('queda entre os passos', () => {
  const QUEDA = new Error('processo caiu');
  const passos = ['gravar', 'renovar', 'concluir', 'descartar'] as const;

  test('em cada passo do store, antes e depois dele, a retomada não perde o CT-e nem autoriza dois', async () => {
    const defeitos: string[] = [];
    const cairam = new Set<string>();
    for (const passo of passos) {
      for (const quando of ['antes', 'depois'] as const) {
        for (const primeira of ['responde', 'perde-volta', '108', '676'] as const) {
          let cair = true;
          const c = await cenario((s) => ({
            ...s,
            [passo]: async (...a: never[]) => {
              if (cair && quando === 'antes') throw QUEDA;
              const r = await (s[passo] as (...x: never[]) => Promise<unknown>)(...a);
              if (cair) throw QUEDA;
              return r;
            },
          }));
          c.roteiro = [primeira];
          const nome = `${passo}, ${quando}, ${primeira}`;
          try {
            await c.emissor.emitir(REF, OFFLINE);
          } catch (e) {
            if (e === QUEDA) cairam.add(`${passo} ${quando}`);
            else defeitos.push(`${nome}: ${String(e)}`);
          }
          cair = false;
          c.roteiro = [];
          const gravado = await c.store.ler(TIPO, REF);
          if (gravado !== undefined) {
            const r = await c.emissor.retomar(REF);
            if (r?.tipo !== 'autorizado' || r.id !== gravado.id) defeitos.push(`${nome}: retomada ${resumo(r)}`);
          } else if (c.guardados.length === 0 && c.chamadas > 0 && primeira !== '676') {
            defeitos.push(`${nome}: enviado, e nada ficou`);
          }
          if (new Set(c.guardados).size > 1) defeitos.push(`${nome}: dois documentos`);
        }
      }
    }
    expect(defeitos).toEqual([]);
    expect(cairam.size).toBe(passos.length * 2);
  }, 60_000);

  test('o integrador falha ao guardar: os bytes ficam, e a retomada entrega o mesmo documento', async () => {
    const c = await cenario();
    const falha = c.emissor.emitir(REF, cte(), {
      aoDecidir: () => {
        throw QUEDA;
      },
    });
    await expect(falha).rejects.toBe(QUEDA);
    const gravado = await c.store.ler(TIPO, REF);
    const r = await c.emissor.retomar(REF);
    expect(resumo(r)).toBe('autorizado 100');
    expect(r?.id).toBe(gravado?.id as string);
    expect(c.guardados).toHaveLength(1);
  });
});
