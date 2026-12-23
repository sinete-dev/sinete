import { beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeTempoEsgotado, ErroDeValidacao, ErroRespostaInvalida } from '@sinete/core';
import { conferirAssinatura } from '@sinete/core/xml';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import vedados from '../src/data/carta-correcao.json' with { type: 'json' };
import type { CorrecaoCte } from '../src/index.ts';
import { campoVedadoNaCartaCorrecao, recuperarEventoRegistrado } from '../src/index.ts';
import { procEventoCTeElement } from '../src/schemas/eventos/4.00.ts';
import { chaveDoc } from './helpers/cte.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, cenario, certificado, comIde, montado } from './helpers/sim.ts';

let c: CertificadoSintetico;
beforeAll(async () => {
  c = await certificado();
}, 60_000);

const JUST = 'Carga recusada antes da coleta';
const OBS: CorrecaoCte = { grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'ENTREGAR NA DOCA 2' };
const codigo = (r: { readonly tipo: string; readonly cStat: string }): string => `${r.tipo} ${r.cStat}`;

/** Um CT-e autorizado no simulador, na UF ou na SVC. */
async function autorizado(tpEmis: '1' | '7' = '1'): Promise<Cenario & { chave: string; nProt: string }> {
  const cen = cenario(c);
  cen.sim.definirSvc('MT', true);
  const m = tpEmis === '1' ? await montado() : comIde(await montado(), { tpEmis });
  const r = await cen.cliente.autorizar(await assinar(m, c));
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  return { ...cen, chave: m.chave, nProt: r.valor.nProt ?? '' };
}

async function ocorrencias(p: Promise<unknown>): Promise<string[]> {
  const e = await p.catch((x: unknown) => x);
  if (!(e instanceof ErroDeValidacao)) throw new Error(`esperava ErroDeValidacao, veio ${String(e)}`);
  return e.ocorrencias.map((o) => `${o.caminho} ${o.code} ${o.origem ?? ''}`.trim());
}

describe('cancelar', () => {
  test('registra, monta o procEventoCTe e a consulta passa a 101', async () => {
    const { cliente, chave, nProt } = await autorizado();
    const r = await cliente.cancelar({ chave, nProt, xJust: JUST });
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.cStat).toBe('135');
    expect(r.valor).toMatchObject({ chCTe: chave, tpEvento: '110111', nSeqEvento: '1' });
    expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
    const id = `ID110111${chave}001`;
    expect((await conferirAssinatura(r.valor.procEventoCTe, { id, elemento: 'infEvento' })).ok).toBe(true);
    expect(r.valor.procEventoCTe).toContain('<dhEvento>2026-12-23T10:00:00-04:00</dhEvento>');
    const q = await cliente.consultar(chave);
    if (q.tipo !== 'autorizado') throw new Error(JSON.stringify(q));
    expect(q).toMatchObject({ cStat: '101', valor: { situacao: 'cancelado' } });
    expect(q.valor.eventos).toHaveLength(1);
    expect(validarRaiz(procEventoCTeElement, q.valor.eventos[0] ?? '')).toEqual([]);
  });

  test('rejeições: protocolo, prazo, CT-e inexistente e carta de correção associada', async () => {
    const { cliente, relogio, chave, nProt } = await autorizado();
    expect(codigo(await cliente.cancelar({ chave, nProt: '1'.repeat(15), xJust: JUST }))).toBe('recusado 222');
    expect(codigo(await cliente.cancelar({ chave: chaveDoc(77, '57'), nProt, xJust: JUST }))).toBe('recusado 217');
    await cliente.cartaCorrecao({ chave, correcoes: [OBS], nSeqEvento: 1 });
    expect(codigo(await cliente.cancelar({ chave, nProt, xJust: JUST }))).toBe('recusado 523');
    relogio.avancar(169 * 3_600_000);
    expect(codigo(await cliente.cancelar({ chave, nProt, xJust: JUST }))).toBe('recusado 220');
  });

  test('a entrada errada volta por campo, antes de qualquer envio', async () => {
    const { cliente, pedidos } = cenario(c);
    const chave = chaveDoc(1, '57');
    expect(await ocorrencias(cliente.cancelar({ chave, nProt: '12', xJust: 'curta' }))).toEqual([
      'nProt campo_invalido entrada',
      'xJust campo_invalido entrada',
    ]);
    const nfe = await ocorrencias(cliente.cancelar({ chave: chaveDoc(1), nProt: '1'.repeat(15), xJust: JUST }));
    expect(nfe).toEqual(['chave chave_invalida']);
    expect(pedidos).toHaveLength(0);
  });
});

describe('cartaCorrecao', () => {
  test('registra várias, cada uma com o sequencial dela', async () => {
    const { cliente, sim, chave } = await autorizado();
    for (const nSeqEvento of [1, 2]) {
      const r = await cliente.cartaCorrecao({
        chave,
        correcoes: [OBS, { grupoAlterado: 'infQ', campoAlterado: 'tpMed', valorAlterado: 'CAIXA', nroItemAlterado: 2 }],
        nSeqEvento,
      });
      if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
      expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
      expect(r.valor.nSeqEvento).toBe(String(nSeqEvento));
    }
    expect(sim.eventos(chave).map((e) => e.nSeqEvento)).toEqual([1, 2]);
    const repetida = await cliente.cartaCorrecao({ chave, correcoes: [OBS], nSeqEvento: 2 });
    expect(codigo(repetida)).toBe('recusado 631');
    const rec = await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110110', nSeqEvento: 2 });
    expect(rec.registrado && rec.evento.nSeqEvento).toBe('2');
    const primeira = await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110110', nSeqEvento: 1 });
    // A carta 3 não chegou: as anteriores não valem por ela.
    const terceira = await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110110', nSeqEvento: 3 });
    expect(terceira.registrado).toBe(false);
    expect(primeira.registrado && primeira.evento.nSeqEvento).toBe('1');
    expect((await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110111', nSeqEvento: 1 })).registrado).toBe(
      false,
    );
  });

  test('campos vedados, item e sequencial fora do permitido', async () => {
    const { cliente } = cenario(c);
    const chave = chaveDoc(1, '57');
    const com = (correcoes: CorrecaoCte[], nSeqEvento = 1): Promise<string[]> =>
      ocorrencias(cliente.cartaCorrecao({ chave, correcoes, nSeqEvento }));
    expect(await com([{ grupoAlterado: 'IDE', campoAlterado: 'cfop', valorAlterado: '6353' }])).toEqual([
      'correcoes[0].campoAlterado campo_invalido entrada',
    ]);
    expect(await com([OBS, { ...OBS, valorAlterado: '', nroItemAlterado: 100 }], 21)).toEqual([
      'nSeqEvento campo_invalido entrada',
      'correcoes[1].valorAlterado campo_invalido entrada',
      'correcoes[1].nroItemAlterado campo_invalido entrada',
    ]);
    expect(await com([])).toEqual(['correcoes campo_obrigatorio entrada']);
    expect(Object.values(vedados.modelo57).flat()).toHaveLength(70);
    expect(campoVedadoNaCartaCorrecao('enderReme', 'UF')).toBe(true);
    expect(campoVedadoNaCartaCorrecao('compl', 'xObs')).toBe(false);
  });
});

describe('CT-e autorizado na SVC', () => {
  test('o cancelamento vai à SVC; a carta de correção, ao autorizador da UF', async () => {
    const { cliente, sim, pedidos, chave, nProt } = await autorizado('7');
    // Os eventos não dependem de a SVC seguir ligada.
    sim.definirSvc('MT', false);
    expect(codigo(await cliente.cancelar({ chave, nProt, xJust: JUST }))).toBe('autorizado 135');
    expect(pedidos.at(-1)?.endpoint?.autorizador).toBe('SVC-RS');
    const outro = await autorizado('7');
    const r = await outro.cliente.cartaCorrecao({ chave: outro.chave, correcoes: [OBS], nSeqEvento: 1 });
    expect(codigo(r)).toBe('autorizado 135');
    expect(outro.pedidos.at(-1)?.endpoint?.autorizador).toBe('MT');
  });
});

describe('evento sem resposta', () => {
  test('no CT-e da SVC, a pergunta vai a quem recebe cada evento', async () => {
    for (const tpEvento of ['110110', '110111'] as const) {
      const { cliente, sim, pedidos, chave, nProt } = await autorizado('7');
      sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoEventoV4' });
      const envio =
        tpEvento === '110110'
          ? cliente.cartaCorrecao({ chave, correcoes: [OBS], nSeqEvento: 1 })
          : cliente.cancelar({ chave, nProt, xJust: JUST });
      expect(await envio.catch((e: unknown) => e)).toBeInstanceOf(ErroDeTempoEsgotado);
      const r = await recuperarEventoRegistrado(cliente, chave, { tpEvento, nSeqEvento: 1 });
      expect(r.registrado).toBe(true);
      expect(pedidos.at(-1)?.endpoint?.autorizador).toBe(tpEvento === '110110' ? 'MT' : 'SVC-RS');
      // A SVC não conhece a carta de correção que a UF registrou.
      const q = await cliente.consultar(chave);
      if (q.tipo !== 'autorizado') throw new Error(JSON.stringify(q));
      expect(q.valor.eventos).toHaveLength(tpEvento === '110110' ? 0 : 1);
    }
  });

  test('a consulta prova o registro e devolve o procEventoCTe', async () => {
    const { cliente, sim, chave, nProt } = await autorizado();
    sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoEventoV4' });
    const erro = await cliente.cancelar({ chave, nProt, xJust: JUST }).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDeTempoEsgotado);
    const r = await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110111', nSeqEvento: 1 });
    if (!r.registrado) throw new Error(JSON.stringify(r));
    expect(r.evento).toMatchObject({ chCTe: chave, tpEvento: '110111', nSeqEvento: '1' });
    expect(validarRaiz(procEventoCTeElement, r.evento.procEventoCTe)).toEqual([]);
  });

  test('retorno de outro evento não vira registro', async () => {
    const { cliente, chave, nProt } = await autorizado();
    const { transporte } = cliente.opcoes;
    const { cliente: alterado } = cenario(c, {
      transporte: {
        ...transporte,
        enviar: async (p) => {
          const r = await transporte.enviar(p);
          return { ...r, texto: () => r.texto().replace('<tpEvento>110111', '<tpEvento>110110') };
        },
      },
    });
    await expect(alterado.cancelar({ chave, nProt, xJust: JUST })).rejects.toBeInstanceOf(ErroRespostaInvalida);
  });
});
