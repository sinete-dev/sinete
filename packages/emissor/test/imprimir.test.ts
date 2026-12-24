/**
 * O documento off-line só se imprime com o `podeImprimir` da chamada que gravou os bytes (ADR 0010, ajuste 18). NFC-e
 * (`tpEmis` 9) e MDF-e (`tpEmis` 2) pelo emissor inteiro, contra o `@sinete/sefaz-sim`. A tabela completa de códigos,
 * documentos e formas de emissão está em `impressao.test.ts`. Tudo é sintético.
 */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { relogioManual } from '@sinete/core';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  pfxSintetico,
  redirecionarParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import type { PedidoTransporte, RespostaTransporte, Transporte } from '@sinete/transport';
import { ErroTransporte } from '@sinete/transport';
import type { Desfecho, TransmissaoStore } from '../src/index.ts';
import { ErroTravaPerdida } from '../src/index.ts';
import { criarEmissorMdfe } from '../src/mdfe.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import { criarEmissorNfe } from '../src/nfe.ts';
import { CPF_EMIT, cargaPropria, EMISSAO as EMISSAO_MDFE } from './helpers/mdfe.ts';
import { CNPJ_EMIT, EMISSAO, IE_SP, item, nota } from './helpers/nota.ts';
import { trocarPorRecusa } from './helpers/resposta.ts';

const SENHA = 'senha-sintetica';
const MINUTO = 60_000;

type Tipo = 'nfe' | 'mdfe';
/** A resposta de cada envio à autorização, na ordem: `responde` é a do simulador, e um código é uma recusa com ele. */
type Passo = 'responde' | 'sem-rede' | 'ilegivel' | `${number}`;

interface Emissor {
  emitir(ref: string, entrada: unknown): Promise<Desfecho>;
  retomar(ref: string): Promise<Desfecho | undefined>;
  fechar(): Promise<void>;
}

interface Cenario {
  readonly clock: RelogioManual;
  /** O que ainda falta responder. Vazio, o simulador responde. */
  roteiro: Passo[];
  /** `true`: a consulta da chave também cai. */
  consultaFora: boolean;
  envios: number;
  /** Roda com o pedido de autorização já na rede, antes da resposta. */
  duranteOEnvio?: (() => Promise<void>) | undefined;
  readonly emissor: Emissor;
  readonly store: TransmissaoStore;
  novoEmissor(store?: TransmissaoStore): Promise<Emissor>;
}

const DOCUMENTOS = {
  nfe: {
    nome: 'NFC-e',
    emissao: EMISSAO,
    uf: 'SP',
    protocolo: 'protNFe',
    // O consumo indevido é o 656 na NF-e e o 678 no MDF-e, em que o 656 é recusa do documento.
    naoJulga: ['108', '109', '656', '999'],
    recusas: ['203', '225', '281', '284', '703', '781', '7777'],
  },
  mdfe: {
    nome: 'MDF-e',
    emissao: EMISSAO_MDFE,
    uf: 'MT',
    protocolo: 'protMDFe',
    naoJulga: ['108', '109', '678', '999'],
    recusas: ['203', '215', '281', '611', '656', '662', '7777'],
  },
} as const;

/** O documento off-line número `n`. `correcao` muda o conteúdo, e não a chave. */
function entrada(tipo: Tipo, n: number, correcao = false): unknown {
  if (tipo === 'mdfe') {
    return { mdfe: cargaPropria({ nMDF: n, cMDF: '27182818' }), montagem: { tpEmis: '2' } };
  }
  const { destinatario: _semDestinatario, ...base } = nota({
    modelo: '65',
    cNF: '31415926',
    serie: 1,
    nNF: n,
    itens: [item()],
    pagamento: { detPag: [{ tPag: '01', vPag: correcao ? '30.00' : '20.00' }] },
    contingencia: { tpEmis: '9', dhCont: new Date(EMISSAO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ AUTORIZADORA' },
  });
  return base;
}

let ac: CertificadoSintetico;
const titulares: Partial<Record<Tipo, CertificadoSintetico>> = {};
const fechar: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const relogio = relogioManual(EMISSAO);
  ac = await certificadoSintetico({ relogio, papel: 'ac', diasDeValidade: 3650 });
  const comum = { relogio, papel: 'titular', emissor: ac, diasDeValidade: 1000 } as const;
  titulares.nfe = await certificadoSintetico({ ...comum, cnpj: CNPJ_EMIT });
  titulares.mdfe = await certificadoSintetico({ ...comum, cpf: CPF_EMIT });
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0)) await f();
});

async function cenario(tipo: Tipo): Promise<Cenario> {
  const { emissao, uf, protocolo } = DOCUMENTOS[tipo];
  const titular = titulares[tipo] as CertificadoSintetico;
  const clock = relogioManual(emissao);
  const opcoesSim = {
    relogio: clock,
    uf,
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
  } as const;
  const der = { certificadoDoCliente: titular.der };
  const sim = criarSefazSim(opcoesSim);
  const banco = criarBancoMemoria();
  const transporte = (): Transporte => {
    const real = redirecionarParaSim(transporteSim(sim, der), URL_BASE_SIM);
    return {
      capacidades: real.capacidades,
      enviar: async (r: PedidoTransporte): Promise<RespostaTransporte> => {
        if (!/Autorizacao|RecepcaoSinc/i.test(new URL(r.url).pathname)) {
          if (c.consultaFora) throw new ErroTransporte('falha_rede', 'sem rede no teste');
          return real.enviar(r);
        }
        c.envios++;
        const passo = c.roteiro.shift() ?? 'responde';
        await c.duranteOEnvio?.();
        if (passo === 'responde') return real.enviar(r);
        if (passo === 'sem-rede') throw new ErroTransporte('falha_rede', 'sem rede no teste');
        // A recusa sai de um simulador à parte, para o documento não constar no principal.
        const aparte = redirecionarParaSim(transporteSim(criarSefazSim(opcoesSim), der), URL_BASE_SIM);
        const resposta = await aparte.enviar(r);
        if (passo !== 'ilegivel') return trocarPorRecusa(resposta, passo, protocolo);
        const texto = '<html><body>erro no proxy</body></html>';
        return { ...resposta, corpo: new TextEncoder().encode(texto), texto: () => texto };
      },
      fechar: () => real.fechar(),
    };
  };
  const novoEmissor = async (store?: TransmissaoStore): Promise<Emissor> => {
    const opcoes = {
      pfx: pfxSintetico(titular, SENHA, { cadeia: [ac] }),
      senha: SENHA,
      uf,
      ambiente: 'homologacao',
      relogio: clock,
      store: store ?? criarMemoriaStore({ relogio: clock, banco }),
      aoDecidir: () => undefined,
      transporte,
    } as const;
    const e = (await (tipo === 'nfe' ? criarEmissorNfe(opcoes) : criarEmissorMdfe(opcoes))) as unknown as Emissor;
    fechar.push(() => e.fechar());
    return e;
  };
  const c: Cenario = {
    clock,
    roteiro: [],
    consultaFora: false,
    envios: 0,
    emissor: await novoEmissor(),
    store: criarMemoriaStore({ relogio: clock, banco }),
    novoEmissor,
  };
  return c;
}

const resumo = (d: Desfecho | undefined): string =>
  d?.tipo === 'pendente'
    ? `pendente ${d.cStat ?? d.motivo}, podeImprimir: ${d.podeImprimir}`
    : `${d?.tipo} ${d !== undefined && 'cStat' in d ? d.cStat : ''}`.trim();

/** O que o guia da 0.9.1 ensinava depois do `emitir` off-line: imprimir em `pendente`, e corrigir em `recusado`. */
const comoNa091 = (d: Desfecho): 'imprime' | 'corrige' | 'outro' =>
  d.tipo === 'pendente' ? 'imprime' : d.tipo === 'recusado' ? 'corrige' : 'outro';

for (const tipo of ['nfe', 'mdfe'] as const) {
  const { nome, naoJulga, recusas } = DOCUMENTOS[tipo];

  describe(`${nome} off-line`, () => {
    test('recusada na primeira resposta: o código da 0.9.1 não imprime, e o número está livre', async () => {
      for (const [i, cStat] of recusas.entries()) {
        // Um por código: o MDF-e autorizado deixa a placa aberta, e o seguinte voltaria com 611.
        const c = await cenario(tipo);
        const ref = `recusa-${cStat}`;
        c.roteiro = [cStat];
        const d = await c.emissor.emitir(ref, entrada(tipo, i + 1));
        expect([cStat, comoNa091(d), resumo(d)]).toEqual([cStat, 'corrige', `recusado ${cStat}`]);
        expect(await c.store.ler(tipo, ref)).toBeUndefined();
        const corrigido = await c.emissor.emitir(ref, entrada(tipo, i + 1, true));
        expect([cStat, corrigido.tipo, corrigido.id]).toEqual([cStat, 'autorizado', d.id]);
      }
    });

    test('recusa que não julga o documento: imprime na primeira resposta, e a retomada autoriza os mesmos bytes', async () => {
      for (const [i, cStat] of naoJulga.entries()) {
        const c = await cenario(tipo);
        const ref = `servico-${cStat}`;
        c.roteiro = [cStat];
        const d = await c.emissor.emitir(ref, entrada(tipo, i + 1));
        expect(resumo(d)).toBe(`pendente ${cStat}, podeImprimir: true`);
        const gravado = await c.store.ler(tipo, ref);
        expect(gravado?.id).toBe(d.id);
        // A mesma recusa na retomada não autoriza mais: um envio anterior já foi, e ninguém sabe o que ele teve.
        c.roteiro = [cStat, cStat];
        expect(resumo(await c.emissor.retomar(ref))).toBe(`pendente ${cStat}, podeImprimir: false`);
        c.roteiro = [];
        const r = await c.emissor.retomar(ref);
        if (r?.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${resumo(r)}`);
        expect(r.proc).toContain((gravado?.xml ?? '').replace(/^<\?xml[^>]*\?>/, ''));
      }
    });

    test('sem resposta: imprime, com a consulta no ar ou não', async () => {
      const c = await cenario(tipo);
      c.roteiro = ['sem-rede', 'sem-rede'];
      expect(resumo(await c.emissor.emitir('a', entrada(tipo, 1)))).toBe('pendente sem-resposta, podeImprimir: true');
      c.consultaFora = true;
      c.roteiro = ['sem-rede'];
      expect(resumo(await c.emissor.emitir('b', entrada(tipo, 2)))).toBe('pendente sem-resposta, podeImprimir: true');
    });

    test('dois envios na mesma chamada: imprime só se nenhuma resposta julgou o documento', async () => {
      const c = await cenario(tipo);
      const casos: readonly (readonly [Passo[], boolean, string])[] = [
        [['sem-rede', '108'], false, 'pendente 108, podeImprimir: true'],
        [['sem-rede', '781'], false, 'pendente 781, podeImprimir: false'],
        [['sem-rede', '7777'], false, 'pendente 7777, podeImprimir: false'],
        // A SEFAZ diz que já tem o documento, e a rede cai antes de alguém provar que ele é este.
        [['204', 'sem-rede'], false, 'pendente sem-resposta, podeImprimir: false'],
        [['204'], true, 'pendente sem-resposta, podeImprimir: false'],
        // A resposta que não deu para ler pode ser uma recusa.
        [['ilegivel', 'sem-rede'], false, 'pendente sem-resposta, podeImprimir: false'],
        [['ilegivel'], true, 'pendente sem-resposta, podeImprimir: false'],
        [['sem-rede', 'ilegivel'], false, 'pendente sem-resposta, podeImprimir: false'],
      ];
      for (const [i, [roteiro, consultaFora, esperado]] of casos.entries()) {
        const nomeDoCaso = roteiro.join(', ');
        c.roteiro = [...roteiro];
        c.consultaFora = consultaFora;
        const d = await c.emissor.emitir(`caso-${i}`, entrada(tipo, i + 1));
        expect([nomeDoCaso, resumo(d)]).toEqual([nomeDoCaso, esperado]);
        expect(await c.store.ler(tipo, `caso-${i}`)).toBeDefined();
      }
    });

    test('539 e depois sem rede: o divergente não se imprime, e a tentativa seguinte também não', async () => {
      const c = await cenario(tipo);
      c.roteiro = ['539', '539'];
      const d = await c.emissor.emitir('a', entrada(tipo, 1));
      expect(d.tipo === 'pendente' && d.podeImprimir).toBe(false);
      c.roteiro = ['sem-rede', 'sem-rede'];
      c.consultaFora = true;
      expect(resumo(await c.emissor.emitir('a', entrada(tipo, 1)))).toBe('pendente sem-resposta, podeImprimir: false');
    });

    test('depois do 108, um novo emitir que recebe recusa fica pendente e não imprime', async () => {
      const c = await cenario(tipo);
      c.roteiro = ['108'];
      const a = await c.emissor.emitir('a', entrada(tipo, 1));
      expect(resumo(a)).toBe('pendente 108, podeImprimir: true');
      c.roteiro = ['781'];
      const b = await c.emissor.emitir('a', entrada(tipo, 1, true));
      expect([resumo(b), b.id]).toEqual(['pendente 781, podeImprimir: false', a.id]);
      expect((await c.store.ler(tipo, 'a'))?.id).toBe(a.id);
    });

    test('o processo cai entre gravar e enviar: a chamada seguinte é retomada, e não imprime', async () => {
      const c = await cenario(tipo);
      const queCai = criarQueCai(c.store);
      const morto = await c.novoEmissor(queCai);
      for (const [i, cStat] of ['108', '781', 'sem-rede'].entries()) {
        const ref = `queda-${cStat}`;
        await expect(morto.emitir(ref, entrada(tipo, i + 1))).rejects.toThrow('o processo caiu');
        const gravado = await c.store.ler(tipo, ref);
        expect([gravado === undefined, c.envios]).toEqual([false, 0]);
        // A trava do processo morto vence sozinha.
        c.clock.avancar(30 * MINUTO);
        c.roteiro = [cStat as Passo, cStat as Passo];
        const d = await c.emissor.emitir(ref, entrada(tipo, i + 1, true));
        const rotulo = cStat === 'sem-rede' ? 'sem-resposta' : cStat;
        expect([resumo(d), d.id]).toEqual([`pendente ${rotulo}, podeImprimir: false`, gravado?.id as string]);
        expect((await c.store.ler(tipo, ref))?.xml).toBe(gravado?.xml as string);
        c.envios = 0;
      }
    });

    test('dois processos na mesma ref: quem assume é retomada, e quem perdeu a trava não responde', async () => {
      const c = await cenario(tipo);
      const outro = await c.novoEmissor();
      let doOutro: Desfecho | undefined;
      c.duranteOEnvio = async () => {
        c.duranteOEnvio = undefined;
        // O primeiro está com o pedido na rede, e a trava dele venceu.
        c.clock.avancar(30 * MINUTO);
        doOutro = await outro.emitir('a', entrada(tipo, 1, true));
      };
      // A ordem é a da chegada: o primeiro processo leva o 108, e o segundo, a recusa.
      c.roteiro = ['108', '781'];
      await expect(c.emissor.emitir('a', entrada(tipo, 1))).rejects.toThrow(ErroTravaPerdida);
      expect(resumo(doOutro)).toBe('pendente 781, podeImprimir: false');
      expect((await c.store.ler(tipo, 'a'))?.id).toBe(doOutro?.id as string);
    });

    test('o banco não confirma a trava depois do envio: não imprime', async () => {
      const c = await cenario(tipo);
      const { store } = c;
      const semConferir: TransmissaoStore = {
        ...delegado(store),
        renovar: () => Promise.reject(new Error('banco fora do ar')),
      };
      const emissor = await c.novoEmissor(semConferir);
      c.roteiro = ['108'];
      expect(resumo(await emissor.emitir('a', entrada(tipo, 1)))).toBe('pendente 108, podeImprimir: false');
      expect(await store.ler(tipo, 'a')).toBeDefined();
    });
  });
}

/** O store sem as travas do protótipo: cada método chama o original. */
function delegado(store: TransmissaoStore): TransmissaoStore {
  return {
    travar: (...a) => store.travar(...a),
    renovar: (...a) => store.renovar(...a),
    soltar: (...a) => store.soltar(...a),
    ler: (...a) => store.ler(...a),
    gravar: (...a) => store.gravar(...a),
    descartar: (...a) => store.descartar(...a),
    concluir: (...a) => store.concluir(...a),
    listarPendentes: (...a) => store.listarPendentes(...a),
    registrarTentativa: (...a) => store.registrarTentativa(...a),
  };
}

/** Grava os bytes e cai: nada mais roda no processo, nem o `soltar`. */
function criarQueCai(store: TransmissaoStore): TransmissaoStore {
  return {
    ...delegado(store),
    gravar: async (...a) => {
      await store.gravar(...a);
      throw new Error('o processo caiu');
    },
    soltar: () => Promise.resolve(),
  };
}
