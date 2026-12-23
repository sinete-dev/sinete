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
import type { Envios } from '../src/envios.ts';
import { contarEnvios, lerEnvios } from '../src/envios.ts';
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

describe('o que a SEFAZ respondeu a cada envio, para o descartar', () => {
  type Clientes = Record<string, unknown[]>;
  /** A anotação que fica depois de uma chamada; `null` quando não se sabe. */
  async function anotado(
    doc: 'nfe' | 'mdfe' | 'nfse',
    c: Clientes,
    o: { antes?: string; modo?: 'primeiro' | 'retomada'; signal?: AbortSignal; muda?: object } = {},
  ): Promise<Envios | null> {
    const store = criarMemoriaStore();
    const trava = await store.travar(doc, 'doc', 60_000);
    if (trava === undefined) throw new Error('sem trava');
    const { xml, id } = { nfe, mdfe, nfse }[doc];
    let registro = await store.gravar(trava, { xml, id, meta: {} });
    if (o.antes !== undefined) {
      await store.anotarEnvios?.(trava, o.antes);
      registro = (await store.ler(doc, 'doc')) ?? registro;
    }
    const relato = contarEnvios(store, trava, registro, o.antes === undefined);
    const fila = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, [...v]]));
    const cli = { ...cliente<object>(fila), ambiente: 'homologacao', ...o.muda };
    const perfil = { nfe: perfilNfe(), mdfe: perfilMdfe(), nfse: perfilNfse() }[doc];
    const env = { relato, ...(o.signal === undefined ? {} : { signal: o.signal }) };
    await perfil.enviar(cli as never, xml, o.modo ?? 'primeiro', env).catch(() => undefined);
    await relato.guardar();
    return lerEnvios((await store.ler(doc, 'doc'))?.envios) ?? null;
  }
  const recusa = (cStat: string) => ({ tipo: 'recusado', cStat, xMotivo: `Rejeição ${cStat}` });
  const lote = { tipo: 'pendente', cStat: '103', xMotivo: 'Lote recebido', referencia: '350000000000001' };
  const comLote = { recibos: ['350000000000001'], julgado: true };
  const rejeitado = { recibos: [], julgado: true };
  const semResposta = { recibos: [], julgado: false };
  const duas = { consultar: [naoConsta, naoConsta] };

  for (const doc of ['nfe', 'mdfe'] as const) {
    test(`${doc}: 204, a consulta diz que não consta, e o reenvio cai ou volta com outra rejeição: a SEFAZ tem`, async () => {
      for (const reenvio of [timeout(), recusa('999'), recusa('280')]) {
        expect(await anotado(doc, { autorizar: [duplicidade, reenvio], ...duas })).toMatchObject({ tem: '204' });
      }
    });

    test(`${doc}: rejeição do envio libera, falta de resposta não, e a recusa do serviço não muda nada`, async () => {
      expect(await anotado(doc, { autorizar: [timeout(), recusa('999')], ...duas })).toEqual(rejeitado);
      expect(await anotado(doc, { autorizar: [timeout(), timeout()], ...duas })).toEqual(semResposta);
      const antes = JSON.stringify(semResposta);
      for (const c of ['108', '280', doc === 'nfe' ? '656' : '678']) {
        const servico = { autorizar: [recusa(c)], consultar: [naoConsta] };
        expect(await anotado(doc, servico, { antes, modo: 'retomada' })).toEqual(semResposta);
        expect(await anotado(doc, servico, { antes: JSON.stringify(rejeitado), modo: 'retomada' })).toEqual(rejeitado);
      }
    });

    test(`${doc}: a recusa da consulta não é resposta ao envio`, async () => {
      const consumo = recusa(doc === 'nfe' ? '656' : '678');
      expect(await anotado(doc, { autorizar: [timeout()], consultar: [consumo] })).toEqual(semResposta);
    });

    test(`${doc}: resposta que não deu para ler, ou erro no meio do envio: não se sabe, e a rejeição seguinte não muda isso`, async () => {
      for (const erro of [new ErroRespostaInvalida('resposta sem o recibo'), new RangeError('queda')]) {
        expect(await anotado(doc, { autorizar: [erro, recusa('999')], ...duas })).toBeNull();
      }
      const depois = { autorizar: [recusa('999')], consultar: [naoConsta] };
      expect(await anotado(doc, depois, { antes: '', modo: 'retomada' })).toBeNull();
      expect(await anotado(doc, depois, { antes: 'texto estragado', modo: 'retomada' })).toBeNull();
      const tem = { autorizar: [duplicidade, timeout()], ...duas, consultar: [naoConsta, naoConsta, naoConsta] };
      expect(await anotado(doc, tem, { antes: '', modo: 'retomada' })).toMatchObject({ tem: '204' });
    });
  }

  test('nfe: o recibo do lote fica até a SEFAZ julgar, e os de dois lotes somam', async () => {
    const perdido = { aguardarRecibo: [timeout()], ...duas };
    for (const c of ['203', '280', '999']) {
      expect(await anotado('nfe', { autorizar: [lote, recusa(c)], ...perdido })).toEqual(comLote);
    }
    for (const c of ['114', '656', '999']) {
      expect(await anotado('nfe', { autorizar: [lote], aguardarRecibo: [recusa(c)] })).toEqual(comLote);
    }
    const outro = { ...lote, referencia: '350000000000002' };
    const dois = { autorizar: [lote, outro], aguardarRecibo: [timeout(), timeout()], ...duas };
    expect((await anotado('nfe', dois))?.recibos).toEqual(['350000000000001', '350000000000002']);
    const julgado = { ...recusa('999'), loteProcessado: true };
    expect(await anotado('nfe', { autorizar: [lote], aguardarRecibo: [julgado] })).toEqual(rejeitado);
    // Julgado o segundo, o primeiro continua sem resultado.
    const umSo = { autorizar: [lote, outro], aguardarRecibo: [timeout(), julgado], ...duas };
    expect(await anotado('nfe', umSo)).toEqual(comLote);
  });

  test('a anotação que chegou ao banco e deu erro na volta é retirada antes do envio seguinte', async () => {
    const store = criarMemoriaStore();
    const trava = await store.travar('nfe', 'doc', 60_000);
    if (trava === undefined) throw new Error('sem trava');
    const registro = await store.gravar(trava, { xml: nfe.xml, id: nfe.id, meta: {} });
    let cai = true;
    const instavel = {
      ...store,
      async anotarEnvios(t: typeof trava, texto: string): Promise<void> {
        await store.anotarEnvios?.(t, texto);
        if (cai) throw new Error('conexão caiu na volta');
      },
    };
    const conta = contarEnvios(instavel, trava, registro, true);
    await conta.comecar();
    conta.resposta({ tipo: 'rejeitado' });
    await expect(conta.guardar()).rejects.toThrow('conexão');
    cai = false;
    await conta.comecar();
    expect(lerEnvios((await store.ler('nfe', 'doc'))?.envios)).toBeUndefined();
  });

  test('nfe: o lote do reenvio não troca o 204 do primeiro envio', async () => {
    const naFila = { tipo: 'pendente', cStat: '105', xMotivo: 'Lote em processamento' };
    for (const recibo of [naFila, timeout()]) {
      const c = { autorizar: [duplicidade, lote], aguardarRecibo: [recibo], ...duas };
      expect(await anotado('nfe', c)).toMatchObject({ tem: '204' });
    }
  });

  test('nfe: o abort durante a consulta não perde o 204', async () => {
    const abortado = new AbortController();
    const consultar = async () => {
      abortado.abort();
      return naoConsta;
    };
    const o = { signal: abortado.signal, muda: { consultar } };
    expect(await anotado('nfe', { autorizar: [duplicidade] }, o)).toMatchObject({ tem: '204' });
  });

  test('nfse: E0014 diz que a Sefin tem a DPS; outra rejeição libera', async () => {
    const e = (cStat: string) => ({ ...recusa(cStat), erros: [], statusHttp: 400 });
    expect(await anotado('nfse', { autorizar: [e('E0014')], consultarDps: [undefined] })).toMatchObject({
      tem: 'E0014',
    });
    const depois = (cStat: string) => ({ autorizar: [timeout(), e(cStat)], consultarDps: [undefined, undefined] });
    expect(await anotado('nfse', depois('E0312'))).toEqual(rejeitado);
    // A lista de certificados revogados fora do ar não julga a DPS.
    expect(await anotado('nfse', depois('E1206'))).toEqual(semResposta);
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
