/**
 * Os caminhos dos perfis que o simulador não produz sozinho, com clientes de mentira: o reenvio que volta de novo
 * como duplicidade ou sem resposta (não há um terceiro envio), o protocolo sem digVal, a consulta indecisa e os erros
 * que não são de rede (sobem como estão). Os bytes são assinados de verdade, pelo `assinar` de cada emissor.
 */

import { beforeAll, describe, expect, test } from 'bun:test';
import {
  contextoDeTempo,
  ErroDeConfiguracao,
  ErroDeTempoEsgotado,
  ErroRespostaInvalida,
  ehErroSinete,
  relogioFixo,
  relogioManual,
} from '@sinete/core';
import type { ClienteMdfe } from '@sinete/mdfe';
import type { ClienteNfe } from '@sinete/nfe';
import type { ClienteNfse } from '@sinete/nfse';
import { certificadoSintetico, pfxSintetico } from '@sinete/sefaz-sim';
import { ErroTransporte } from '@sinete/transport';
import { respostaALembrar } from '../src/cstat.ts';
import type { Desfecho, DocumentoAssinado, EmissorOpcoes } from '../src/index.ts';
import { criarEmissorMdfe, perfilMdfe } from '../src/mdfe.ts';
import { criarMemoriaStore } from '../src/memoria.ts';
import { criarEmissorNfe, perfilNfe } from '../src/nfe.ts';
import { criarEmissorNfse, perfilNfse } from '../src/nfse.ts';
import { CPF_EMIT, cargaPropria } from './helpers/mdfe.ts';
import { dps, gerarCerts } from './helpers/nfse.ts';
import { CNPJ_DEST, CNPJ_EMIT, EMISSAO, nota } from './helpers/nota.ts';

const SENHA = 'senha-sintetica';
/** A NF-e (modelo 55) sempre leva o endereço do destinatário (MOC 7.0 Anexo I, RV E05-10). */
const DESTINATARIO = {
  CNPJ: CNPJ_DEST,
  xNome: 'DESTINATARIO SINTETICO LTDA',
  indIEDest: '9',
  endereco: { xLgr: 'RUA B', nro: '2', xBairro: 'CENTRO', cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
} as const;
let nfe: DocumentoAssinado;
let mdfe: DocumentoAssinado;
let nfse: DocumentoAssinado;
let emissorNfe: Awaited<ReturnType<typeof criarEmissorNfe>>;
let pfxNfe: Uint8Array;
let emissorMdfe: Awaited<ReturnType<typeof criarEmissorMdfe>>;

const comum = (pfx: Uint8Array): EmissorOpcoes => ({
  pfx,
  senha: SENHA,
  ambiente: 'homologacao',
  relogio: relogioManual(EMISSAO),
  store: criarMemoriaStore(),
  aoDecidir: () => {},
});

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const emitente = await certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  const produtor = await certificadoSintetico({ relogio: clock, papel: 'titular', cpf: CPF_EMIT, emissor: ac });
  const c = await gerarCerts();
  pfxNfe = pfxSintetico(emitente, SENHA, { cadeia: [ac] });
  const eNfe = await criarEmissorNfe(comum(pfxNfe));
  emissorNfe = eNfe;
  nfe = await eNfe.assinar(nota({ nNF: 1, destinatario: DESTINATARIO }));
  const eMdfe = await criarEmissorMdfe({
    ...comum(pfxSintetico(produtor, SENHA, { cadeia: [ac] })),
    relogio: relogioManual('2026-09-26T10:00:00-04:00'),
  });
  mdfe = await eMdfe.assinar(cargaPropria());
  emissorMdfe = eMdfe;
  const eNfse = await criarEmissorNfse({
    ...comum(pfxSintetico(c.prestador, SENHA, { cadeia: [c.ac] })),
    relogio: relogioManual('2026-09-25T10:00:00-03:00'),
  });
  nfse = await eNfse.assinar(dps());
}, 60_000);

const naoConsta = { tipo: 'recusado', cStat: '217', xMotivo: 'Rejeição: NF-e não consta na base de dados da SEFAZ' };
const duplicidade = { tipo: 'recusado', cStat: '204', xMotivo: 'Rejeição: Duplicidade de NF-e' };
const timeout = (): ErroDeTempoEsgotado => new ErroDeTempoEsgotado('sem resposta', 400);

/** Cliente de mentira: cada método devolve (ou lança) o próximo da fila. */
function cliente<C>(filas: Record<string, unknown[]>): C {
  const c: Record<string, () => Promise<unknown>> = {};
  for (const [nome, fila] of Object.entries(filas)) {
    c[nome] = async () => {
      const r = fila.shift();
      if (r instanceof Error) throw r;
      return r;
    };
  }
  return c as C;
}

const tipo = (d: Desfecho): string => (d.tipo === 'pendente' ? `pendente/${d.motivo}` : d.tipo);

describe('perfil da NF-e', () => {
  const enviar = (c: Partial<Record<string, unknown[]>>, modo: 'primeiro' | 'retomada' = 'primeiro') =>
    perfilNfe().enviar(cliente<ClienteNfe>(c as Record<string, unknown[]>), nfe.xml, modo);

  test('reenvio que volta 204 de novo e a consulta não acha: pendente com o 204, nunca recusado', async () => {
    const d = await enviar({ autorizar: [duplicidade, duplicidade], consultar: [naoConsta, naoConsta] });
    expect([tipo(d), d.tipo === 'pendente' && d.cStat]).toEqual(['pendente/consulta-indefinida', '204']);
  });

  test('reenvio sem resposta: pendente com o erro do envio', async () => {
    const e = timeout();
    const d = await enviar({ autorizar: [timeout(), e], consultar: [naoConsta, naoConsta] });
    expect([tipo(d), d.tipo === 'pendente' && d.causa]).toEqual(['pendente/sem-resposta', e]);
  });

  test('protocolo sem digVal: a consulta decide; se a nota não consta depois do reenvio, pendente', async () => {
    const semDigVal = { tipo: 'autorizado', cStat: '100', xMotivo: 'Autorizado', valor: { chNFe: nfe.id } };
    const d = await enviar({ autorizar: [semDigVal], consultar: [naoConsta] });
    expect([tipo(d), d.tipo === 'pendente' && d.xMotivo]).toEqual([
      'pendente/consulta-indefinida',
      'a NF-e não consta depois do reenvio',
    ]);
  });

  test('autorização pendente sem recibo e consulta pendente: pendentes com o motivo certo', async () => {
    const lote = { tipo: 'pendente', cStat: '105', xMotivo: 'Lote em processamento' };
    expect(tipo(await enviar({ autorizar: [lote] }))).toBe('pendente/lote-em-processamento');
    const d = await enviar({ consultar: [lote] }, 'retomada');
    expect([tipo(d), d.tipo === 'pendente' && d.cStat]).toEqual(['pendente/consulta-indefinida', '105']);
  });

  test('204 que a consulta não decide: a pendência leva a recusa anterior', async () => {
    const lote = { tipo: 'pendente', cStat: '105', xMotivo: 'Lote em processamento' };
    const indecisa = await enviar({ autorizar: [duplicidade], consultar: [lote] });
    expect(indecisa).toMatchObject({
      tipo: 'pendente',
      motivo: 'consulta-indefinida',
      cStat: '105',
      anterior: { cStat: '204', xMotivo: duplicidade.xMotivo },
    });
    const semResposta = await enviar({ autorizar: [duplicidade], consultar: [timeout()] });
    expect(semResposta).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta', anterior: { cStat: '204' } });
    // Sem recusa antes, sem `anterior`.
    const d = await enviar({ consultar: [lote] }, 'retomada');
    expect(d.tipo === 'pendente' && d.anterior).toBeUndefined();
  });

  test('a montagem da nota vale sobre a do emissor (a data de emissão fixada pelo integrador)', async () => {
    const emissao = new Date('2026-09-27T08:30:00-03:00');
    const a = await emissorNfe.assinar({
      nfe: nota({ nNF: 2, destinatario: DESTINATARIO }),
      montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(emissao) }) },
    });
    expect(a.xml).toContain('<dhEmi>2026-09-27T08:30:00-03:00</dhEmi>');
    expect(nfe.xml).not.toContain('<dhEmi>2026-09-27T08:30:00-03:00</dhEmi>');
  });

  test('erro que não é de rede sobe como está, no envio e na consulta', async () => {
    await expect(enviar({ autorizar: [new ErroDeConfiguracao('uf')] })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(enviar({ consultar: [new ErroDeConfiguracao('x')] }, 'retomada')).rejects.toBeInstanceOf(
      ErroDeConfiguracao,
    );
  });
});

describe('a resposta de que a SEFAZ tem o documento acompanha o pendente até o fim da chamada', () => {
  const abortado = new AbortController();
  const envia = (doc: 'nfe' | 'mdfe', c: Record<string, unknown[]>): Promise<Desfecho> =>
    doc === 'nfe'
      ? perfilNfe().enviar(cliente<ClienteNfe>(c), nfe.xml, 'primeiro')
      : perfilMdfe().enviar(cliente<ClienteMdfe>(c), mdfe.xml, 'primeiro');
  const recusa = (cStat: string) => ({ tipo: 'recusado', cStat, xMotivo: `Rejeição ${cStat}` });

  for (const doc of ['nfe', 'mdfe'] as const) {
    test(`${doc}: 204, a consulta diz que não consta, e o reenvio cai ou volta com outra rejeição`, async () => {
      for (const reenvio of [timeout(), recusa('999'), recusa('280')]) {
        const d = await envia(doc, { autorizar: [duplicidade, reenvio], consultar: [naoConsta, naoConsta] });
        expect(d).toMatchObject({ tipo: 'pendente', podeConstar: { cStat: '204' } });
        expect(respostaALembrar(doc, d)?.prova?.cStat).toBe('204');
      }
    });

    test(`${doc}: sem duplicidade nem lote, nada diz que a SEFAZ tem o documento`, async () => {
      for (const cStat of ['280', '999']) {
        const d = await envia(doc, { autorizar: [timeout(), recusa(cStat)], consultar: [naoConsta, naoConsta] });
        expect(d).toMatchObject({ tipo: 'pendente', cStat });
        expect(d.tipo === 'pendente' && d.podeConstar).toBeUndefined();
        expect(respostaALembrar(doc, d)).toMatchObject({ cStat });
        expect(respostaALembrar(doc, d)?.prova?.cStat).toBeUndefined();
      }
    });
  }

  test('nfe: o lote recebido vale mais que a recusa do reenvio e a da consulta do recibo', async () => {
    const lote = { tipo: 'pendente', cStat: '103', xMotivo: 'Lote recebido', referencia: '350000000000001' };
    const casos: Record<string, unknown[]>[] = [
      ...['203', '280', '999'].map((c) => ({
        autorizar: [lote, recusa(c)],
        aguardarRecibo: [timeout()],
        consultar: [naoConsta, naoConsta],
      })),
      ...['114', '656', '999'].map((c) => ({ autorizar: [lote], aguardarRecibo: [recusa(c)] })),
    ];
    for (const c of casos) {
      const d = await envia('nfe', c);
      expect(d).toMatchObject({ tipo: 'pendente', podeConstar: { cStat: '103' } });
      // A rejeição é a de verdade, para a retomada espaçar por ela, e o lote vai à parte.
      expect(respostaALembrar('nfe', d)).toMatchObject({
        cStat: d.tipo === 'pendente' ? d.cStat : '',
        prova: { cStat: '103' },
      });
    }
    // O protocolo da nota com o 999: o lote já foi julgado, e nada mais está na fila.
    const julgado = { ...recusa('999'), loteProcessado: true };
    const d = await envia('nfe', { autorizar: [lote], aguardarRecibo: [julgado] });
    expect(d).toMatchObject({ tipo: 'pendente', cStat: '999', motivo: 'lote-em-processamento' });
    expect(d.tipo === 'pendente' && d.podeConstar).toBeUndefined();
  });

  test('nfe: o lote do reenvio não troca o 204 do primeiro envio, que não vence', async () => {
    const lote = { tipo: 'pendente', cStat: '103', xMotivo: 'Lote recebido', referencia: '350000000000001' };
    const naFila = { tipo: 'pendente', cStat: '105', xMotivo: 'Lote em processamento' };
    for (const recibo of [naFila, timeout()]) {
      const c = { autorizar: [duplicidade, lote], aguardarRecibo: [recibo], consultar: [naoConsta, naoConsta] };
      const d = await envia('nfe', c);
      expect(d).toMatchObject({ tipo: 'pendente', podeConstar: { cStat: '204' } });
      expect(respostaALembrar('nfe', d)?.prova?.cStat).toBe('204');
    }
  });

  for (const doc of ['nfe', 'mdfe'] as const) {
    test(`${doc}: resposta ao envio que não deu para ler conta como documento que pode ter sido recebido`, async () => {
      const ilegivel = new ErroRespostaInvalida('resposta sem o recibo');
      const d = await envia(doc, { autorizar: [ilegivel, timeout()], consultar: [naoConsta, naoConsta] });
      expect(d).toMatchObject({ tipo: 'pendente', podeConstar: { cStat: '103' } });
    });
  }

  test('nfe: o abort durante a consulta não perde o 204', async () => {
    const cli = cliente<ClienteNfe>({ autorizar: [duplicidade] });
    const consultar = async () => {
      abortado.abort();
      return naoConsta;
    };
    const d = await perfilNfe().enviar({ ...cli, consultar } as unknown as ClienteNfe, nfe.xml, 'primeiro', {
      signal: abortado.signal,
    });
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta', podeConstar: { cStat: '204' } });
  });
});

describe('perfil do MDF-e', () => {
  const enviar = (c: Partial<Record<string, unknown[]>>, modo: 'primeiro' | 'retomada' = 'primeiro') =>
    perfilMdfe().enviar(cliente<ClienteMdfe>(c as Record<string, unknown[]>), mdfe.xml, modo);

  test('recusa comum, duplicidade no reenvio e reenvio sem resposta', async () => {
    const recusa = { tipo: 'recusado', cStat: '611', xMotivo: 'Rejeição: existe MDF-e não encerrado' };
    expect([tipo(await enviar({ autorizar: [recusa] }))]).toEqual(['recusado']);
    const dup = await enviar({ autorizar: [duplicidade, duplicidade], consultar: [naoConsta, naoConsta] });
    expect([tipo(dup), dup.tipo === 'pendente' && dup.cStat]).toEqual(['pendente/consulta-indefinida', '204']);
    const semResposta = await enviar({ autorizar: [timeout(), timeout()], consultar: [naoConsta, naoConsta] });
    expect(tipo(semResposta)).toBe('pendente/sem-resposta');
  });

  test('protocolo sem digVal, pendência na recepção e consulta indecisa', async () => {
    const semDigVal = { tipo: 'autorizado', cStat: '100', xMotivo: 'Autorizado', valor: { chMDFe: mdfe.id } };
    expect(tipo(await enviar({ autorizar: [semDigVal], consultar: [naoConsta] }))).toBe('pendente/consulta-indefinida');
    const lote = { tipo: 'pendente', cStat: '105', xMotivo: 'Lote em processamento' };
    expect(tipo(await enviar({ autorizar: [lote] }))).toBe('pendente/lote-em-processamento');
    const paralisado = { tipo: 'recusado', cStat: '108', xMotivo: 'Serviço paralisado momentaneamente' };
    expect(tipo(await enviar({ consultar: [paralisado] }, 'retomada'))).toBe('pendente/consulta-indefinida');
    expect(tipo(await enviar({ consultar: [timeout()] }, 'retomada'))).toBe('pendente/sem-resposta');
  });

  test('duplicidade que a consulta não decide: a pendência leva a recusa anterior; a montagem do manifesto vale', async () => {
    const paralisado = { tipo: 'recusado', cStat: '108', xMotivo: 'Serviço paralisado momentaneamente' };
    const d = await enviar({ autorizar: [duplicidade], consultar: [paralisado] });
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', anterior: { cStat: '204' } });
    const emissao = new Date('2026-09-26T08:15:00-04:00');
    const a = await emissorMdfe.assinar({
      mdfe: cargaPropria(),
      montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(emissao) }) },
    });
    expect(a.xml).toContain('<dhEmi>2026-09-26T08:15:00-04:00</dhEmi>');
  });

  test('erro que não é de rede sobe como está', async () => {
    await expect(enviar({ autorizar: [new ErroDeConfiguracao('tpAmb')] })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(enviar({ consultar: [new ErroDeConfiguracao('x')] }, 'retomada')).rejects.toBeInstanceOf(
      ErroDeConfiguracao,
    );
  });
});

describe('perfil da NFS-e', () => {
  const enviar = (c: Partial<Record<string, unknown[]>>, modo: 'primeiro' | 'retomada' = 'primeiro') =>
    perfilNfse().enviar(
      { ...cliente<ClienteNfse>(c as Record<string, unknown[]>), ambiente: 'homologacao' } as ClienteNfse,
      nfse.xml,
      modo,
    );
  const e0014 = { tipo: 'recusado', cStat: 'E0014', xMotivo: 'DPS já gerou NFS-e', erros: [], statusHttp: 400 };

  test('a lista de erros vale inteira: E0014 fora da primeira posição leva à consulta, e E1206 segura o reenvio', async () => {
    const lista = (...codigos: string[]) => ({
      tipo: 'recusado',
      cStat: codigos[0],
      xMotivo: 'x',
      erros: codigos.map((codigo) => ({ codigo, descricao: codigo })),
      statusHttp: 400,
    });
    const dup = await enviar({ autorizar: [lista('E0046', 'E0014')], consultarDps: [undefined] });
    expect(dup).toMatchObject({ tipo: 'pendente', anterior: { cStat: 'E0014' } });
    const lcr = await enviar({ autorizar: [timeout(), lista('E0100', 'E1206')], consultarDps: [undefined] });
    expect(lcr).toMatchObject({ tipo: 'pendente', cStat: 'E1206' });
    // Na primeira resposta, a recusa é a da Sefin, com o primeiro código.
    expect(await enviar({ autorizar: [lista('E0100', 'E1206')] })).toMatchObject({ tipo: 'recusado', cStat: 'E0100' });
  });

  test('recusa comum; duplicidade no reenvio; reenvio sem resposta', async () => {
    const recusa = { tipo: 'recusado', cStat: 'E0312', xMotivo: 'x', erros: [], statusHttp: 400 };
    expect(tipo(await enviar({ autorizar: [recusa] }))).toBe('recusado');
    const cli = { consultarDps: [undefined, undefined] };
    // E0014 e a consulta não acha a DPS: o resolvedor não decide (reenviar voltaria E0014), e os bytes ficam.
    const autorizar = [e0014, e0014];
    const dup = await enviar({ autorizar, consultarDps: [undefined] });
    expect([tipo(dup), dup.tipo === 'pendente' && dup.anterior?.cStat]).toEqual([
      'pendente/consulta-indefinida',
      'E0014',
    ]);
    expect(autorizar).toHaveLength(1);
    // O `descartar` lembra essa resposta: a Sefin tem a NFS-e desta DPS.
    const lembrada = respostaALembrar('nfse', dup);
    expect(lembrada).toMatchObject({ cStat: 'E0014', prova: { cStat: 'E0014' } });
    expect(tipo(await enviar({ autorizar: [timeout(), timeout()], ...cli }))).toBe('pendente/sem-resposta');
    expect(tipo(await enviar({ consultarDps: [timeout()] }, 'retomada'))).toBe('pendente/sem-resposta');
    await expect(enviar({ autorizar: [new ErroDeConfiguracao('x')] })).rejects.toBeInstanceOf(ErroDeConfiguracao);
  });

  test('DPS que consta sem a NFS-e: pendente com a consulta indefinida, sem exceção', async () => {
    const d = await enviar(
      { consultarDps: [{ idDps: 'DPS1', chaveAcesso: 'CHAVE' }], consultar: [undefined] },
      'retomada',
    );
    expect([tipo(d), d.tipo === 'pendente' && d.xMotivo]).toEqual([
      'pendente/consulta-indefinida',
      'a DPS consta como processada, mas a NFS-e não foi encontrada',
    ]);
  });

  test('DPS sem Id é erro de configuração', async () => {
    await expect(perfilNfse().enviar(cliente<ClienteNfse>({}), '<DPS/>', 'retomada')).rejects.toBeInstanceOf(
      ErroDeConfiguracao,
    );
  });
});

describe('recusa do serviço, que não entra na barreira da recusa repetida', () => {
  test('cada perfil marca como transitórios os códigos da tabela do documento', () => {
    expect(['108', '109', '999', '203'].map((c) => perfilNfe().transitorio?.(c))).toEqual([true, true, true, false]);
    expect(['108', '109', '611'].map((c) => perfilMdfe().transitorio?.(c))).toEqual([true, true, false]);
    expect(perfilNfse().transitorio?.('E0014')).toBe(false);
    // Recusa que se corrige no que muda a cada montagem: a barreira compara os bytes dela.
    expect(['228', '297', '978', '464', '203'].map((c) => perfilNfe().recusaPorCampoVolatil?.(c))).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(['212', '611'].map((c) => perfilMdfe().recusaPorCampoVolatil?.(c))).toEqual([true, false]);
    expect(['E0008', 'E0014'].map((c) => perfilNfse().recusaPorCampoVolatil?.(c))).toEqual([true, false]);
    const dps = (dh: string) => `<DPS><infDPS Id="DPS1"><dhEmi>${dh}</dhEmi></infDPS><Signature>x</Signature></DPS>`;
    expect(perfilNfse().conteudoParaRecusa?.(dps('a'))).toBe(perfilNfse().conteudoParaRecusa?.(dps('b')));
    expect(perfilMdfe().conteudoParaRecusa?.('<MDFe><dhEmi>a</dhEmi></MDFe>')).toBe('<MDFe></MDFe>');
    expect(perfilNfe().conteudoParaRecusa?.('<NFe><dhEmi>a</dhEmi></NFe>')).toBe('<NFe></NFe>');
  });
});

describe('signal nos perfis: depois do abort, nenhuma chamada nova', () => {
  /** Cliente que guarda o `signal` de cada chamada e aborta `ctrl` na primeira, lançando o que o transporte lança. */
  function abortaNaPrimeira<C>(ctrl: AbortController, chamadas: string[]): C {
    const registrar =
      (nome: string) =>
      async (...args: unknown[]): Promise<never> => {
        const o = args.at(-1) as { signal?: AbortSignal } | undefined;
        chamadas.push(`${nome}:${o?.signal === ctrl.signal ? 'signal' : 'sem'}`);
        ctrl.abort();
        throw new ErroTransporte('cancelado', 'envio cancelado');
      };
    return new Proxy({ ambiente: 'homologacao' } as Record<string, unknown>, {
      get: (t, nome: string) => (nome in t ? t[nome] : registrar(nome)),
    }) as C;
  }

  test('NF-e, MDF-e e NFS-e: abort no envio vira pendente sem-resposta, sem consulta nem reenvio', async () => {
    const casos = [
      [
        'nfe',
        (c: unknown, env: { signal: AbortSignal }) => perfilNfe().enviar(c as ClienteNfe, nfe.xml, 'primeiro', env),
      ],
      [
        'mdfe',
        (c: unknown, env: { signal: AbortSignal }) => perfilMdfe().enviar(c as ClienteMdfe, mdfe.xml, 'primeiro', env),
      ],
      [
        'nfse',
        (c: unknown, env: { signal: AbortSignal }) => perfilNfse().enviar(c as ClienteNfse, nfse.xml, 'primeiro', env),
      ],
    ] as const;
    for (const [doc, enviar] of casos) {
      const ctrl = new AbortController();
      const chamadas: string[] = [];
      const d = await enviar(abortaNaPrimeira(ctrl, chamadas), { signal: ctrl.signal });
      expect({ doc, tipo: tipo(d), chamadas }).toEqual({
        doc,
        tipo: 'pendente/sem-resposta',
        chamadas: ['autorizar:signal'],
      });
      expect(d.tipo === 'pendente' && ehErroSinete(d.causa, 'cancelado')).toBe(true);
    }
  });

  test('NF-e: abort na espera do recibo (a espera rejeita com o reason do sinal) vira o cancelado', async () => {
    const ctrl = new AbortController();
    const lote = { tipo: 'pendente', cStat: '103', xMotivo: 'Lote recebido', referencia: '123' };
    const c = {
      autorizar: async () => lote,
      aguardarRecibo: async (_n: string, _x: string, o: { signal?: AbortSignal }) => {
        expect(o.signal).toBe(ctrl.signal);
        ctrl.abort();
        throw ctrl.signal.reason;
      },
      consultar: async () => {
        throw new Error('não devia consultar depois do abort');
      },
    } as unknown as ClienteNfe;
    const d = await perfilNfe().enviar(c, nfe.xml, 'primeiro', { signal: ctrl.signal });
    expect(tipo(d)).toBe('pendente/sem-resposta');
    expect(d.tipo === 'pendente' && ehErroSinete(d.causa, 'cancelado')).toBe(true);
  });

  test('timeout no envio e abort na consulta de recuperação: a causa é o cancelado, não o timeout', async () => {
    const casos = [
      [
        'nfe',
        (c: unknown, env: { signal: AbortSignal }) => perfilNfe().enviar(c as ClienteNfe, nfe.xml, 'primeiro', env),
      ],
      [
        'mdfe',
        (c: unknown, env: { signal: AbortSignal }) => perfilMdfe().enviar(c as ClienteMdfe, mdfe.xml, 'primeiro', env),
      ],
      [
        'nfse',
        (c: unknown, env: { signal: AbortSignal }) => perfilNfse().enviar(c as ClienteNfse, nfse.xml, 'primeiro', env),
      ],
    ] as const;
    for (const [doc, enviar] of casos) {
      const ctrl = new AbortController();
      const aborta = async (): Promise<never> => {
        ctrl.abort();
        throw new ErroTransporte('cancelado', 'envio cancelado');
      };
      const c = {
        ambiente: 'homologacao',
        autorizar: async () => {
          throw timeout();
        },
        consultar: aborta,
        consultarDps: aborta,
      };
      const d = await enviar(c, { signal: ctrl.signal });
      expect({ doc, tipo: tipo(d) }).toEqual({ doc, tipo: 'pendente/sem-resposta' });
      expect({ doc, cancelado: d.tipo === 'pendente' && ehErroSinete(d.causa, 'cancelado') }).toEqual({
        doc,
        cancelado: true,
      });
    }
  });

  test('retomada com o sinal: a consulta recebe o signal', async () => {
    const ctrl = new AbortController();
    const chamadas: string[] = [];
    const d = await perfilNfe().enviar(abortaNaPrimeira(ctrl, chamadas), nfe.xml, 'retomada', { signal: ctrl.signal });
    expect([tipo(d), chamadas]).toEqual(['pendente/sem-resposta', ['consultar:signal']]);
  });
});

describe('signal nos eventos do emissor', () => {
  test('abortado antes do pedido: cancelar, cartaCorrecao e encerrar lançam cancelado sem ir à rede', async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const env = { signal: ctrl.signal };
    const chave = '3'.repeat(44);
    const erros = await Promise.all([
      emissorNfe.cancelar({ chave, nProt: '1', xJust: 'justificativa sintetica' }, env).catch((e: unknown) => e),
      emissorNfe
        .cartaCorrecao({ chave, xCorrecao: 'correcao sintetica do texto', nSeqEvento: 1 }, env)
        .catch((e: unknown) => e),
      emissorMdfe.cancelar({ chave, nProt: '1', xJust: 'justificativa sintetica' }, env).catch((e: unknown) => e),
      emissorMdfe.encerrar({ chave, nProt: '1', uf: 'SP', cMun: '3550308' }, env).catch((e: unknown) => e),
    ]);
    expect(erros.map((e) => ehErroSinete(e, 'cancelado'))).toEqual([true, true, true, true]);
  });
});

describe('signal na recuperação de evento', () => {
  test('timeout no pedido e abort na consulta de recuperação: pendente com o cancelado como causa', async () => {
    const ctrl = new AbortController();
    let n = 0;
    const e = await criarEmissorNfe({
      ...comum(pfxNfe),
      transporte: (padrao) => ({
        capacidades: { ...(padrao as unknown as { capacidades?: object }).capacidades } as never,
        async enviar() {
          n++;
          if (n === 1) throw timeout();
          ctrl.abort();
          throw new ErroTransporte('cancelado', 'envio cancelado');
        },
        fechar: async () => {},
      }),
    });
    const chave = nfe.id;
    const d = await e.cancelar(
      { chave, nProt: '135260000000001', xJust: 'justificativa sintetica' },
      { signal: ctrl.signal },
    );
    expect(d.tipo).toBe('pendente');
    expect(d.tipo === 'pendente' && ehErroSinete(d.causa, 'cancelado')).toBe(true);
    expect(n).toBe(2);
  });
});
