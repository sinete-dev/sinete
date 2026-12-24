/**
 * Matriz dos eventos do emissor de CT-e, como a do `@sinete/emissor`: primeiro pedido × consulta × resposta da repetição ×
 * consulta seguinte, com e sem o `nProt`. Com o evento registrado no simulador, nenhuma combinação pode dizer
 * `recusado`, fora o limite escrito em `LIMITE`. A regra é `decidirEvento`, em `src/emissor/evento.ts`.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { relogioManual } from '@sinete/core';
import type { CertificadoAberto } from '@sinete/emissor';
import { abrirCertificado } from '@sinete/emissor';
import { criarBancoMemoria, criarMemoriaStore } from '@sinete/emissor/memoria';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, pfxSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { PedidoTransporte, RespostaTransporte } from '@sinete/transport';
import { ErroTransporte } from '@sinete/transport';
import { decidirEvento as referencia } from '../../emissor/src/evento.ts';
import type { EstadoDoPedido, LeituraDoEvento } from '../src/emissor/evento.ts';
import { decidirEvento } from '../src/emissor/evento.ts';
import type { DesfechoEventoCte, EmissorCte } from '../src/emissor/index.ts';
import { criarEmissorCte } from '../src/emissor/index.ts';
import { criarSefazSimCte, redirecionarCteParaSim } from '../src/sefaz-sim/index.ts';
import { CNPJ_EMIT, cte, EMISSAO } from './helpers/cte.ts';

/** O que acontece com uma chamada à rede. */
type Falha =
  | 'ok'
  /** A SEFAZ processa e a resposta se perde. */
  | 'sem-resposta'
  /** A SEFAZ processa e a resposta chega pela metade. */
  | 'truncada'
  /** A SEFAZ processa e a resposta é uma página de erro. */
  | 'http-500'
  /** O servidor recusa o certificado do cliente, sem a SEFAZ receber. */
  | 'http-403'
  /** A consulta responde sem o evento: só a situação mostra o cancelamento. */
  | 'sem-evento'
  /** A consulta responde como antes do evento. */
  | 'evento-atrasado'
  /** A SEFAZ processa, e a exceção vem depois. */
  | '999-depois'
  /** A SEFAZ recusa com este código, sem processar. */
  | `${number}`;

const XJUST = 'Cancelamento de teste sintético';
const SENHA = 'senha-sintetica';
let titular: CertificadoSintetico;
let certificado: CertificadoAberto;
beforeAll(async () => {
  const relogio = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio, papel: 'ac', diasDeValidade: 3650 });
  titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  certificado = await abrirCertificado(
    { pfx: pfxSintetico(titular, SENHA, { cadeia: [ac] }), senha: SENHA },
    { relogio },
  );
}, 60_000);

const troca = (r: RespostaTransporte, texto: string): RespostaTransporte => ({
  ...r,
  corpo: new TextEncoder().encode(texto),
  texto: () => texto,
});

interface Mundo {
  readonly relogio: RelogioManual;
  readonly emissor: EmissorCte;
  readonly chave: string;
  readonly nProt: string;
  /** Falhas das próximas chamadas. Acabou a lista, tudo responde. */
  falhas: Falha[];
  /** Serviço de cada chamada. */
  readonly chamadas: string[];
  /** Tipo e sequência de cada evento registrado. */
  eventos(): string[];
}

async function mundo(): Promise<Mundo> {
  const relogio = relogioManual(EMISSAO);
  const sim = criarSefazSimCte({ relogio });
  const chamadas: string[] = [];
  const estado: { falhas: Falha[] } = { falhas: [] };
  const emissor = await criarEmissorCte({
    certificado,
    ambiente: 'homologacao',
    uf: 'MT',
    relogio,
    store: criarMemoriaStore({ relogio, banco: criarBancoMemoria() }),
    aoDecidir: () => {},
    transporte: () => {
      const real = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM);
      const recusar = async (p: PedidoTransporte, cStat: string): Promise<RespostaTransporte> => {
        sim.definirParalisacao('108', 'MT');
        const r = await real.enviar(p);
        sim.definirParalisacao(undefined, 'MT');
        return troca(r, r.texto().replace('<cStat>108<', `<cStat>${cStat}<`));
      };
      const semEvento = (t: string): string => t.replace(/<procEventoCTe[\s\S]*<\/procEventoCTe>/, '');
      const enviar = async (p: PedidoTransporte): Promise<RespostaTransporte> => {
        chamadas.push(p.url.split('/').at(-1) ?? '');
        const falha = estado.falhas.shift() ?? 'ok';
        switch (falha) {
          case 'ok':
            return real.enviar(p);
          case 'sem-resposta':
            await real.enviar(p);
            throw new ErroTransporte('falha_rede', 'sem resposta');
          case 'truncada': {
            const r = await real.enviar(p);
            const t = r.texto();
            return troca(r, t.slice(0, Math.floor(t.length * 0.6)));
          }
          case 'http-500':
            return { ...troca(await real.enviar(p), '<html><body>erro</body></html>'), status: 500 };
          case 'http-403':
            throw new ErroTransporte('certificado_ausente_ou_recusado', 'HTTP 403');
          case 'sem-evento': {
            const r = await real.enviar(p);
            return troca(r, semEvento(r.texto()));
          }
          case 'evento-atrasado': {
            const r = await real.enviar(p);
            return troca(r, semEvento(r.texto()).replace('<cStat>101<', '<cStat>100<'));
          }
          case '999-depois':
            await real.enviar(p);
            return recusar(p, '999');
          default:
            return recusar(p, falha);
        }
      };
      return { ...real, enviar };
    },
  });
  const d = await emissor.emitir('cte-1', cte());
  if (d.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${d.tipo}`);
  relogio.avancar(60_000);
  chamadas.length = 0;
  return {
    relogio,
    emissor,
    chave: d.id,
    nProt: d.protocolo.nProt as string,
    chamadas,
    eventos: () => sim.eventos(d.id).map((e) => `${e.tpEvento}-${Number(e.nSeqEvento)}`),
    get falhas(): Falha[] {
      return estado.falhas;
    },
    set falhas(f: Falha[]) {
      estado.falhas = f;
    },
  };
}

describe('decidirEvento, a tabela inteira', () => {
  const PEDIDOS: readonly EstadoDoPedido[] = ['antes', 'sem-resposta', 'servico', 'excecao', 'existe', 'pedido'];
  const tabela: Readonly<Record<LeituraDoEvento, readonly string[]>> = {
    este: ['registrado', 'registrado', 'registrado', 'registrado', 'registrado', 'registrado'],
    outro: ['pendente', 'pendente', 'pendente', 'pendente', 'recusado', 'recusado'],
    livre: ['enviar', 'pendente', 'pendente', 'pendente', 'pendente', 'recusado'],
    feito: ['pendente', 'pendente', 'pendente', 'pendente', 'pendente', 'pendente'],
    impedido: ['recusado', 'pendente', 'pendente', 'pendente', 'recusado', 'recusado'],
    nada: ['pendente', 'pendente', 'pendente', 'pendente', 'pendente', 'pendente'],
  };
  test.each(Object.entries(tabela))('consulta: %s, igual à do @sinete/emissor', (l, esperado) => {
    const leitura = l as LeituraDoEvento;
    expect(PEDIDOS.map((p) => decidirEvento(p, leitura))).toEqual([...esperado] as never);
    expect(PEDIDOS.map((p) => referencia(p, leitura))).toEqual([...esperado] as never);
  });
});

interface Caso {
  readonly nome: string;
  readonly evento: string;
  /** O pedido consulta antes, para achar o protocolo. */
  readonly consultaAntes: boolean;
  readonly pedir: (m: Mundo) => Promise<DesfechoEventoCte>;
}

const CORRECOES = [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }];
const corrigir = (m: Mundo, valorAlterado = 'Entregar na doca 2'): Promise<DesfechoEventoCte> =>
  m.emissor.cartaCorrecao({
    chave: m.chave,
    nSeqEvento: 1,
    correcoes: CORRECOES.map((c) => ({ ...c, valorAlterado })),
  });

const CASOS: readonly Caso[] = [
  {
    nome: 'cancelar com nProt',
    evento: '110111-1',
    consultaAntes: false,
    pedir: (m) => m.emissor.cancelar({ chave: m.chave, xJust: XJUST, nProt: m.nProt }),
  },
  {
    nome: 'cancelar sem nProt',
    evento: '110111-1',
    consultaAntes: true,
    pedir: (m) => m.emissor.cancelar({ chave: m.chave, xJust: XJUST }),
  },
  { nome: 'carta de correção', evento: '110110-1', consultaAntes: false, pedir: (m) => corrigir(m) },
];

const PRIMEIRO: readonly Falha[] = ['999-depois', 'sem-resposta', 'truncada', 'http-500'];
const CONSULTA: readonly Falha[] = [
  'ok',
  'evento-atrasado',
  'sem-evento',
  'sem-resposta',
  'http-403',
  '108',
  '678',
  '999',
  '217',
];
/** Uma de cada classe: duplicidade de verdade, serviço, certificado, exceção, recusa do pedido e código desconhecido. */
const REPETICAO: readonly Falha[] = ['ok', '108', '678', '280', '999', '220', '9999', 'sem-resposta'];

/**
 * O que o emissor não tem como distinguir: a repetição recusada por outro motivo, com a consulta que responde mas ainda
 * não mostra o evento, é igual a uma recusa de verdade no primeiro pedido. A carta não muda a situação do CT-e, e a
 * consulta sem o evento é igual à atrasada.
 */
const LIMITE = (evento: string, repeticao: Falha, consulta: Falha): boolean =>
  (consulta === 'evento-atrasado' || (consulta === 'sem-evento' && evento.startsWith('110110'))) &&
  ['220', '9999'].includes(repeticao);

describe.each([...CASOS])('$nome: evento registrado nunca sai recusado', ({ evento, consultaAntes, pedir }) => {
  test.each([...PRIMEIRO])(
    'primeiro pedido: %s',
    async (primeiro) => {
      const m = await mundo();
      const errados: string[] = [];
      let limites = 0;
      const conferir = (quando: string, d: DesfechoEventoCte, limite: boolean): void => {
        if (d.tipo !== 'recusado') return;
        if (limite) limites++;
        else errados.push(`${quando}: ${d.cStat}`);
      };
      m.falhas = [...(consultaAntes ? (['ok'] as const) : []), primeiro, 'evento-atrasado'];
      conferir('primeiro', await pedir(m), false);
      expect(m.eventos()).toEqual([evento]);
      for (const antes of consultaAntes ? CONSULTA : ([undefined] as const)) {
        for (const repeticao of REPETICAO) {
          for (const depois of CONSULTA) {
            m.falhas = [...(antes === undefined ? [] : [antes]), repeticao, depois];
            const caminho = `${antes ?? '-'} > ${repeticao} > ${depois}`;
            const r = await pedir(m).catch((e: unknown) => {
              // Com o pedido já enviado, nenhum erro sai como exceção. Na consulta de antes, o 403 é lançado.
              if (antes === 'http-403') return undefined;
              errados.push(`${caminho}: lançou ${String(e)}`);
              return undefined;
            });
            if (r !== undefined) conferir(caminho, r, LIMITE(evento, repeticao, depois));
          }
        }
      }
      expect(errados).toEqual([]);
      // O limite existe e está medido: se ele sumir, tire-o daqui e do README.
      expect(limites).toBeGreaterThan(0);
      expect(m.eventos()).toEqual([evento]);
      m.falhas = [];
      expect(await pedir(m)).toMatchObject({ tipo: 'registrado', recuperado: true });
    },
    60_000,
  );
});

describe('a recusa de verdade continua saindo', () => {
  test('a recusa do pedido, com a consulta em dia, é recusado: com e sem nProt, e na carta', async () => {
    for (const { pedir } of CASOS) {
      const m = await mundo();
      const nova = (): Falha[] => (pedir === CASOS[1]?.pedir ? ['ok', '220'] : ['220']);
      m.falhas = nova();
      expect(await pedir(m)).toMatchObject({ tipo: 'recusado', cStat: '220' });
      expect(m.eventos()).toEqual([]);
    }
  });

  test('o serviço recusou o pedido: pendente, sem gastar uma consulta', async () => {
    for (const cStat of ['108', '109', '114', '678', '280'] as const) {
      const m = await mundo();
      m.falhas = [cStat];
      expect(await corrigir(m)).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat });
      expect(m.chamadas).toHaveLength(1);
    }
  });

  test('sem nProt, a consulta recusada não diz nada do evento, e o pedido não sai', async () => {
    for (const cStat of ['108', '678', '999', '217'] as const) {
      const m = await mundo();
      m.falhas = [cStat];
      expect(await m.emissor.cancelar({ chave: m.chave, xJust: XJUST })).toMatchObject({ tipo: 'pendente', cStat });
      expect(m.chamadas).toHaveLength(1);
    }
  });

  test('999 no pedido, e a consulta em dia já mostra o evento: registrado', async () => {
    for (const { pedir, consultaAntes } of CASOS) {
      const m = await mundo();
      m.falhas = consultaAntes ? ['ok', '999-depois'] : ['999-depois'];
      expect(await pedir(m)).toMatchObject({ tipo: 'registrado', recuperado: true });
    }
  });

  test('o sequencial da carta ocupado por outro texto é recusado, mesmo com outra recusa do pedido', async () => {
    const m = await mundo();
    expect(await corrigir(m)).toMatchObject({ tipo: 'registrado', recuperado: false });
    expect(await corrigir(m, 'Entregar na doca 9')).toMatchObject({ tipo: 'recusado', cStat: '631' });
    m.falhas = ['999'];
    expect(await corrigir(m, 'Entregar na doca 9')).toMatchObject({ tipo: 'pendente', cStat: '999' });
  });
});
