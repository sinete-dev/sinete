/**
 * Matriz dos eventos: primeiro pedido × consulta × resposta da repetição × consulta seguinte, com e sem o `nProt`. Com o
 * evento registrado na SEFAZ simulada, nenhuma combinação pode dizer `recusado`, fora os limites escritos em `LIMITES`.
 * A regra é `decidirEvento`, em `src/evento.ts`.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { DesfechoEvento } from '../src/desfecho.ts';
import type { EstadoDoPedido, LeituraDoEvento } from '../src/evento.ts';
import { decidirEvento } from '../src/evento.ts';
import type { Doc, Falha, Processo } from './helpers/matriz.ts';
import { certsDaMatriz, mundo } from './helpers/matriz.ts';

let certs: Awaited<ReturnType<typeof certsDaMatriz>>;
beforeAll(async () => {
  certs = await certsDaMatriz();
}, 60_000);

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
  test.each(Object.entries(tabela))('consulta: %s', (leitura, esperado) => {
    expect(PEDIDOS.map((p) => decidirEvento(p, leitura as LeituraDoEvento))).toEqual([...esperado] as never);
  });
  test('encerramento já feito, sem o evento legível: final, fora o pedido que pode ter encerrado agora', () => {
    const esperado = ['recusado', 'pendente', 'recusado', 'pendente', 'recusado', 'recusado'];
    expect(PEDIDOS.map((p) => decidirEvento(p, 'feito', true))).toEqual(esperado as never);
  });
});

interface Caso {
  readonly nome: string;
  readonly doc: Doc;
  readonly evento: string;
  /** O pedido faz uma consulta antes, para achar o protocolo. */
  readonly consultaAntes: boolean;
  readonly pedir: (p: Processo, chave: string, nProt: string) => Promise<DesfechoEvento>;
}

const CASOS: readonly Caso[] = [
  ...(['nfe', 'nfce-offline', 'mdfe'] as const).flatMap((doc): Caso[] => [
    {
      nome: `cancelar ${doc} com nProt`,
      doc,
      evento: '110111-1',
      consultaAntes: false,
      pedir: (p, chave, nProt) => p.cancelar(chave, nProt),
    },
    {
      nome: `cancelar ${doc} sem nProt`,
      doc,
      evento: '110111-1',
      consultaAntes: true,
      pedir: (p, chave) => p.cancelar(chave),
    },
  ]),
  {
    nome: 'CC-e da NF-e',
    doc: 'nfe',
    evento: '110110-1',
    consultaAntes: false,
    pedir: (p, chave) => p.corrigir?.(chave, 1) ?? Promise.reject(new Error('sem CC-e')),
  },
  {
    nome: 'encerrar MDF-e',
    doc: 'mdfe',
    evento: '110112-1',
    consultaAntes: false,
    pedir: (p, chave, nProt) => p.encerrar?.(chave, nProt) ?? Promise.reject(new Error('sem encerramento')),
  },
  {
    nome: 'incluir condutor no MDF-e',
    doc: 'mdfe',
    evento: '110114-1',
    consultaAntes: false,
    pedir: (p, chave) => p.incluirCondutor?.(chave, 1) ?? Promise.reject(new Error('sem inclusão de condutor')),
  },
  {
    nome: 'incluir DF-e no MDF-e',
    doc: 'mdfe-posterior',
    evento: '110115-1',
    consultaAntes: false,
    pedir: (p, chave, nProt) => p.incluirDFe?.(chave, nProt, 1) ?? Promise.reject(new Error('sem inclusão de DF-e')),
  },
  {
    nome: 'cancelar NFS-e',
    doc: 'nfse',
    evento: '101101-1',
    consultaAntes: false,
    pedir: (p, chave) => p.cancelar(chave),
  },
];

const PRIMEIRO: readonly Falha[] = ['999-depois', 'sem-resposta', 'truncada', 'http-500'];
const CONSULTA: readonly Falha[] = [
  'ok',
  'evento-atrasado',
  'sem-evento',
  'sem-resposta',
  'http-503',
  '108',
  'consumo',
  '999',
  'recusa 217',
  'recusa 526',
];
/** Uma de cada classe: duplicidade de verdade, serviço, certificado, exceção, recusa do pedido e código desconhecido. */
const REPETICAO: readonly Falha[] = [
  'ok',
  '108',
  'consumo',
  'recusa 280',
  '999',
  'recusa 501',
  'recusa 9999',
  'sem-resposta',
];
const REPETICAO_NFSE: readonly Falha[] = [
  'ok',
  'recusa E1206',
  'recusa E0822',
  'recusa E9999',
  'sem-resposta',
  'http-503',
];

/**
 * O que o emissor não tem como distinguir. O evento não passa pelo store, então a repetição recusada por outro motivo e
 * a consulta que responde, mas atrasada, são iguais a uma recusa de verdade no primeiro pedido.
 */
const ATRASO_COM_RECUSA = (evento: string, repeticao: Falha, consulta: Falha): boolean =>
  // A CC-e e as inclusões de condutor e de DF-e não mudam a situação do documento: a consulta sem o evento é igual à atrasada.
  (consulta === 'evento-atrasado' || (consulta === 'sem-evento' && /^11011[045]/.test(evento))) &&
  ['recusa 501', 'recusa 9999', 'recusa E0822', 'recusa E9999'].includes(repeticao);
/** Encerrado sem o evento legível: nenhum pedido muda mais nada, e o desfecho traz a situação (132). */
const ENCERRADO_SEM_EVENTO = (d: DesfechoEvento): boolean => d.tipo === 'recusado' && d.cStat === '132';

describe.each([...CASOS])('$nome: evento registrado nunca sai recusado', ({ doc, evento, consultaAntes, pedir }) => {
  const nfse = doc === 'nfse';
  test.each([...PRIMEIRO.filter((x) => !nfse || x !== '999-depois')])(
    'primeiro pedido: %s',
    async (primeiro) => {
      const m = mundo(doc, certs);
      const p = await m.processo();
      const d = await p.emitir();
      if (d.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${d.tipo}`);
      const chave = m.chave(d);
      const nProt = (d.protocolo as { nProt?: string }).nProt ?? '';
      m.clock.avancar(60_000);
      const errados: string[] = [];
      const limites = new Set<string>();
      const conferir = (quando: string, desfecho: DesfechoEvento, limite: boolean): void => {
        if (desfecho.tipo !== 'recusado') return;
        if (limite || ENCERRADO_SEM_EVENTO(desfecho)) limites.add(quando);
        else errados.push(`${quando}: ${desfecho.cStat}`);
      };
      // Na NFS-e a consulta não traz situação nem cStat: ou responde o evento, ou não.
      const consultas = CONSULTA.filter(
        (c) => !nfse || ['ok', 'evento-atrasado', 'sem-resposta', 'http-503'].includes(c),
      );
      if (nfse) consultas.push('http-404');
      // O primeiro pedido registra o evento, qualquer que seja a consulta.
      m.falhas = [...(consultaAntes ? (['ok'] as const) : []), primeiro, 'evento-atrasado'];
      conferir('primeiro', await pedir(p, chave, nProt), false);
      expect(m.eventos(chave)).toEqual([evento]);
      for (const antes of consultaAntes ? consultas : ([undefined] as const)) {
        for (const repeticao of nfse ? REPETICAO_NFSE : REPETICAO) {
          for (const depois of consultas) {
            m.falhas = [...(antes === undefined ? [] : [antes]), repeticao, depois];
            const r = await pedir(p, chave, nProt);
            const caminho = `${antes ?? '-'} > ${repeticao} > ${depois}`;
            conferir(caminho, r, ATRASO_COM_RECUSA(evento, repeticao, depois));
          }
        }
      }
      expect(errados).toEqual([]);
      // O limite existe e está medido: se ele sumir, tire-o daqui e do ADR.
      expect(limites.size).toBeGreaterThan(0);
      // Nenhum caminho registrou outro evento, e a SEFAZ em dia encerra a pendência.
      expect(m.eventos(chave)).toEqual([evento]);
      m.falhas = [];
      expect(await pedir(p, chave, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
    },
    60_000,
  );
});
