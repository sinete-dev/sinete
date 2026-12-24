/**
 * O evento registrado cuja resposta não confirma, com a consulta feita na hora ainda sem ele: o desfecho é `pendente`,
 * nunca `recusado`, e o mesmo pedido, depois, recupera o evento sem registrar outro (issue #253).
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { DesfechoEvento } from '../src/desfecho.ts';
import type { Doc, Falha, Processo } from './helpers/matriz.ts';
import { certsDaMatriz, mundo } from './helpers/matriz.ts';

let certs: Awaited<ReturnType<typeof certsDaMatriz>>;
beforeAll(async () => {
  certs = await certsDaMatriz();
}, 60_000);

interface Caso {
  readonly nome: string;
  readonly doc: Doc;
  /** Consultas que o método faz antes do pedido. */
  readonly antes: number;
  /** O pedido repetido, com o evento já registrado. */
  readonly repetido: string;
  readonly evento: string;
  readonly pedir: (p: Processo, chave: string, nProt: string) => Promise<DesfechoEvento>;
}

const cancelar = (p: Processo, chave: string, nProt: string): Promise<DesfechoEvento> => p.cancelar(chave, nProt);
const cancelarSemProtocolo = (p: Processo, chave: string): Promise<DesfechoEvento> => p.cancelar(chave);
const corrigir = (p: Processo, chave: string): Promise<DesfechoEvento> =>
  p.corrigir?.(chave, 1) ?? Promise.reject(new Error('sem CC-e'));
const encerrar = (p: Processo, chave: string, nProt: string): Promise<DesfechoEvento> =>
  p.encerrar?.(chave, nProt) ?? Promise.reject(new Error('sem encerramento'));

const CASOS: readonly Caso[] = [
  { nome: 'cancelamento da NF-e', doc: 'nfe', antes: 0, repetido: '573', evento: '110111-1', pedir: cancelar },
  {
    nome: 'cancelamento da NF-e sem o nProt',
    doc: 'nfe',
    antes: 1,
    repetido: '573',
    evento: '110111-1',
    pedir: cancelarSemProtocolo,
  },
  { nome: 'CC-e da NF-e', doc: 'nfe', antes: 0, repetido: '573', evento: '110110-1', pedir: corrigir },
  {
    nome: 'cancelamento da NFC-e',
    doc: 'nfce-offline',
    antes: 0,
    repetido: '573',
    evento: '110111-1',
    pedir: cancelar,
  },
  { nome: 'cancelamento do MDF-e', doc: 'mdfe', antes: 0, repetido: '631', evento: '110111-1', pedir: cancelar },
  { nome: 'encerramento do MDF-e', doc: 'mdfe', antes: 0, repetido: '631', evento: '110112-1', pedir: encerrar },
];

describe.each([...CASOS])('$nome', ({ doc, antes, repetido, evento, pedir }) => {
  test('999 depois de registrar: pendente, e o mesmo pedido recupera o evento, sem registrar outro', async () => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const d = await p.emitir();
    if (d.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${d.tipo}`);
    const nProt = (d.protocolo as { nProt?: string }).nProt ?? '';
    m.clock.avancar(60_000);
    const consultas: Falha[] = Array<Falha>(antes).fill('evento-atrasado');

    m.falhas = [...consultas, '999-depois', 'evento-atrasado'];
    const primeiro = await pedir(p, d.id, nProt);
    expect(m.eventos(d.id)).toEqual([evento]);
    expect(primeiro).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat: '999' });

    // De novo, com a consulta ainda atrasada: a SEFAZ recusa a duplicidade, e o evento continua um só.
    m.falhas = [...consultas, 'ok', 'evento-atrasado'];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', cStat: repetido });

    // A consulta em dia mostra o evento.
    m.falhas = [];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(m.eventos(d.id)).toEqual([evento]);
  });

  test('o pedido registrado, e a consulta que falha por certificado: pendente com a causa, e nunca uma exceção', async () => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const d = await p.emitir();
    const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
    m.clock.avancar(60_000);
    const consultas: Falha[] = Array<Falha>(antes).fill('ok');
    m.falhas = [...consultas, 'sem-resposta', 'http-403'];
    expect(await pedir(p, d.id, nProt)).toMatchObject({
      tipo: 'pendente',
      motivo: 'sem-resposta',
      causa: { code: 'tempo_esgotado' },
    });
    expect(m.eventos(d.id)).toEqual([evento]);
    // Com a recusa em mãos, a causa é a da consulta, e o código da SEFAZ aparece.
    m.falhas = antes === 0 ? ['ok', 'http-403'] : [];
    expect(await pedir(p, d.id, nProt)).toMatchObject(
      antes === 0
        ? { tipo: 'pendente', cStat: repetido, causa: { code: 'certificado_ausente_ou_recusado' } }
        : { tipo: 'registrado', recuperado: true },
    );
    // Antes de o pedido sair, o erro continua sendo lançado: nada foi enviado.
    m.falhas = ['http-403'];
    await expect(pedir(p, d.id, nProt)).rejects.toMatchObject({ code: 'certificado_ausente_ou_recusado' });
    m.falhas = [];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(m.eventos(d.id)).toEqual([evento]);
  });

  test('999 depois de registrar, e a consulta não mostra nem o documento (217): pendente', async () => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const d = await p.emitir();
    const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
    m.clock.avancar(60_000);
    const consultas: Falha[] = Array<Falha>(antes).fill('ok');
    m.falhas = [...consultas, '999-depois', 'recusa 217'];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', cStat: '999' });
    // De novo, com o documento ainda fora da consulta, inclusive na que vem antes do pedido.
    m.falhas = antes === 0 ? ['ok', 'recusa 217'] : ['recusa 217'];
    expect((await pedir(p, d.id, nProt)).tipo).toBe('pendente');
    // Outra recusa da consulta depois do pedido também não diz nada do evento.
    m.falhas = [...consultas, 'ok', 'recusa 526'];
    expect((await pedir(p, d.id, nProt)).tipo).toBe(antes === 0 ? 'pendente' : 'registrado');
    m.falhas = [];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(m.eventos(d.id)).toEqual([evento]);
  });

  test('999 sem registrar: pendente, e o mesmo pedido registra o evento', async () => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const d = await p.emitir();
    const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
    m.clock.avancar(60_000);
    m.falhas = [...Array<Falha>(antes).fill('ok'), '999', 'ok'];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', cStat: '999' });
    expect(m.eventos(d.id)).toEqual([]);
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: false });
    expect(m.eventos(d.id)).toEqual([evento]);
  });

  test.each(['108', doc === 'mdfe' ? '678' : '656', '501'])(
    'pendente, e a repetição volta com %s: nunca recusado, com o evento registrado',
    async (codigo) => {
      const m = mundo(doc, certs);
      const p = await m.processo();
      const d = await p.emitir();
      const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
      m.clock.avancar(60_000);
      const consultas: Falha[] = Array<Falha>(antes).fill('evento-atrasado');
      m.falhas = [...consultas, '999-depois', 'evento-atrasado'];
      expect((await pedir(p, d.id, nProt)).tipo).toBe('pendente');
      m.falhas = [...consultas, `recusa ${codigo}`];
      expect((await pedir(p, d.id, nProt)).tipo).toBe(codigo === '501' ? 'registrado' : 'pendente');
      // A consulta recusada, com qualquer código, não decide, com nenhuma recusa do pedido.
      for (const daConsulta of ['217', '526']) {
        m.falhas = [...consultas, 'recusa 501', `recusa ${daConsulta}`];
        expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', cStat: '501' });
      }
      // Sem resposta da consulta, a recusa também não decide.
      m.falhas = [...consultas, 'recusa 501', 'sem-resposta'];
      expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta', cStat: '501' });
      m.falhas = [];
      expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
      expect(m.eventos(d.id)).toEqual([evento]);
    },
  );

  test('recusa de verdade continua recusada', async () => {
    const m = mundo(doc, certs);
    const p = await m.processo();
    const d = await p.emitir();
    const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
    m.clock.avancar(60_000);
    m.falhas = [...Array<Falha>(antes).fill('ok'), 'recusa 501'];
    expect(await pedir(p, d.id, nProt)).toMatchObject({ tipo: 'recusado', cStat: '501' });
  });
});

describe('CC-e da nota cancelada depois', () => {
  const cancelada = async (carta: boolean): Promise<{ m: ReturnType<typeof mundo>; p: Processo; chave: string }> => {
    const m = mundo('nfe', certs);
    const p = await m.processo();
    const d = await p.emitir();
    const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
    m.clock.avancar(60_000);
    if (carta) {
      m.falhas = ['999-depois', 'evento-atrasado'];
      expect((await corrigir(p, d.id)).tipo).toBe('pendente');
    }
    m.falhas = [];
    expect((await cancelar(p, d.id, nProt)).tipo).toBe('registrado');
    return { m, p, chave: d.id };
  };

  test('573, com o cancelamento na consulta e a carta ainda não: pendente até a consulta mostrar', async () => {
    const { m, p, chave } = await cancelada(true);
    m.falhas = ['ok', 'carta-atrasada'];
    expect(await corrigir(p, chave)).toMatchObject({
      tipo: 'pendente',
      motivo: 'consulta-indefinida',
      cStat: '573',
    });
    m.falhas = [];
    expect(await corrigir(p, chave)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(m.eventos(chave).filter((e) => e === '110110-1')).toHaveLength(1);
  });

  // O 580 fala da nota, e não da carta: com o cancelamento na consulta, a pendência não teria fim.
  test('580, com o cancelamento na consulta: recusado', async () => {
    const { m, p, chave } = await cancelada(false);
    expect(await corrigir(p, chave)).toMatchObject({ tipo: 'recusado', cStat: '580' });
    expect(m.eventos(chave)).toEqual(['110111-1']);
  });

  test('580, com a nota ainda autorizada na consulta: pendente', async () => {
    const { m, p, chave } = await cancelada(false);
    m.falhas = ['ok', 'evento-atrasado'];
    expect(await corrigir(p, chave)).toMatchObject({ tipo: 'pendente', cStat: '580' });
  });
});

// A SEFAZ não aceita CC-e no modelo 65: não há evento que se perca.
test('CC-e da NFC-e: recusada, sem evento registrado', async () => {
  const m = mundo('nfce-offline', certs);
  const p = await m.processo();
  const { id } = await p.emitir();
  m.clock.avancar(60_000);
  expect((await corrigir(p, id)).tipo).toBe('recusado');
  expect(m.eventos(id)).toEqual([]);
});

// A NFS-e não tem código de exceção como o 999. O evento se perde pela E0840, no segundo pedido.
test('cancelamento da NFS-e: sem resposta e depois E0840, com a consulta atrasada: pendente até a consulta mostrar', async () => {
  const m = mundo('nfse', certs);
  const p = await m.processo();
  const chave = m.chave(await p.emitir());
  m.clock.avancar(60_000);
  m.falhas = ['sem-resposta', 'evento-atrasado'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
  m.falhas = ['ok', 'evento-atrasado'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'pendente', cStat: 'E0840' });
  m.falhas = [];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'registrado', recuperado: true });
  expect(m.eventos(chave)).toEqual(['101101-1']);
});

test('cancelamento da NFS-e: a repetição recusada com outro código procura o evento, e a do serviço fica pendente', async () => {
  const m = mundo('nfse', certs);
  const p = await m.processo();
  const chave = m.chave(await p.emitir());
  m.clock.avancar(60_000);
  // Sem evento nenhum, a recusa vale.
  m.falhas = ['recusa E0822'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'recusado', cStat: 'E0822' });
  m.falhas = ['sem-resposta', 'evento-atrasado'];
  expect((await p.cancelar(chave)).tipo).toBe('pendente');
  m.falhas = ['sem-resposta', 'http-403'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'pendente', causa: { code: 'tempo_esgotado' } });
  m.falhas = ['ok', 'http-403'];
  expect(await p.cancelar(chave)).toMatchObject({
    tipo: 'pendente',
    cStat: 'E0840',
    bruto: { cStat: 'E0840' },
    causa: { code: 'certificado_ausente_ou_recusado' },
  });
  // A consulta recusada não diz nada do evento: a página de erro com 404, ou a nota que a Sefin não acha.
  for (const consulta of [
    ['http-404'],
    ['evento-atrasado', 'evento-atrasado'],
    ['evento-atrasado', 'http-503'],
  ] as const)
    for (const recusa of ['recusa E0822', 'recusa E9999'] as const) {
      m.falhas = [recusa, ...consulta];
      expect(await p.cancelar(chave)).toMatchObject({ tipo: 'pendente', cStat: recusa.slice('recusa '.length) });
      expect(m.falhas).toEqual([]);
    }
  m.falhas = ['recusa E1206'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'pendente', cStat: 'E1206' });
  m.falhas = ['recusa E0822'];
  expect(await p.cancelar(chave)).toMatchObject({ tipo: 'registrado', recuperado: true });
});

test('encerramento do MDF-e com 609: pendente se a consulta está atrasada, recusado se ele está encerrado sem o evento', async () => {
  const m = mundo('mdfe', certs);
  const p = await m.processo();
  const d = await p.emitir();
  const nProt = d.tipo === 'autorizado' ? ((d.protocolo as { nProt?: string }).nProt ?? '') : '';
  m.clock.avancar(60_000);
  m.falhas = ['999-depois', 'evento-atrasado'];
  expect((await encerrar(p, d.id, nProt)).tipo).toBe('pendente');
  m.falhas = ['recusa 609', 'evento-atrasado'];
  expect(await encerrar(p, d.id, nProt)).toMatchObject({ tipo: 'pendente', cStat: '609' });
  m.falhas = ['recusa 609', 'sem-evento'];
  // Encerrado sem o evento legível é final, e quem diz isso é a situação da consulta (132).
  expect(await encerrar(p, d.id, nProt)).toMatchObject({ tipo: 'recusado', cStat: '132' });
  // Sem resposta ou com 999, este pedido pode ter encerrado: a repetição decide.
  for (const pedido of ['sem-resposta', '999-depois'] as const) {
    m.falhas = [pedido, 'sem-evento'];
    expect((await encerrar(p, d.id, nProt)).tipo).toBe('pendente');
  }
  m.falhas = ['recusa 609'];
  expect(await encerrar(p, d.id, nProt)).toMatchObject({ tipo: 'registrado', recuperado: true });
});
