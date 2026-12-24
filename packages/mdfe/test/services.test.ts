/**
 * Serviços do `@sinete/mdfe` contra o `@sinete/sefaz-sim` em processo (`transporteSim`): o cliente resolve os
 * endpoints pelos dados do transporte e o `redirecionarParaSim` troca só a URL. A suíte por HTTPS com mTLS está em
 * `e2e/sefaz-sim.test.ts`.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import {
  contextoDeTempo,
  ErroDeConfiguracao,
  ErroDeTempoEsgotado,
  ErroDeValidacao,
  loggerEmMemoria,
  relogioManual,
} from '@sinete/core';
import type { CertificadoSintetico, SefazSim, SefazSimOpcoes } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  redirecionarParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';
import { ErroPolitica } from '@sinete/transport';
import type {
  ClienteMdfe,
  DadosMdfe,
  DadosMdfeRodoviario,
  MontarMdfeOpcoes,
  RecuperacaoEvento,
  RecuperarEventoOpcoes,
  ResultadoEvento,
} from '../src/index.ts';
import {
  assinarMdfe,
  criarClienteMdfe,
  MDFE_NS,
  mdfeAssinadoDoProc,
  montarMdfe,
  recuperarEventoRegistrado,
  resolverEnvioSemResposta,
} from '../src/index.ts';
import {
  CNPJ_EMIT,
  CNPJ_TERCEIRO,
  CPF_CONDUTOR,
  CPF_EMIT,
  cargaPropria,
  chaveDoc,
  EMISSAO,
  opcoes,
  prestador,
} from './helpers/mdfe.ts';

interface Certs {
  readonly produtor: CertificadoSintetico;
  readonly transportadora: CertificadoSintetico;
  readonly terceiro: CertificadoSintetico;
}

let c: Certs;

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const [produtor, transportadora, terceiro] = await Promise.all([
    certificadoSintetico({ relogio: clock, papel: 'titular', cpf: CPF_EMIT, emissor: ac }),
    certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac }),
    certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_TERCEIRO, emissor: ac }),
  ]);
  c = { produtor, transportadora, terceiro };
}, 60_000);

interface Cenario {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  readonly client: ClienteMdfe;
  cliente(canal: CertificadoSintetico, timeoutMs?: number): ClienteMdfe;
  emitir(
    input?: DadosMdfe,
    o?: Partial<MontarMdfeOpcoes>,
    assinante?: CertificadoSintetico,
  ): Promise<{ chave: string; xml: string }>;
  /** Emite e autoriza; devolve a chave e o nProt. */
  autorizado(input?: DadosMdfe, o?: Partial<MontarMdfeOpcoes>): Promise<{ chave: string; nProt: string; xml: string }>;
}

function cenario(simOptions: Partial<SefazSimOpcoes> = {}, canal: CertificadoSintetico = c.produtor): Cenario {
  const clock = relogioManual(EMISSAO);
  const sim = criarSefazSim({ relogio: clock, uf: 'MT', ...simOptions });
  const cliente = (ch: CertificadoSintetico, timeoutMs?: number): ClienteMdfe =>
    criarClienteMdfe({
      transporte: redirecionarParaSim(
        transporteSim(sim, { certificadoDoCliente: ch.der, ...(timeoutMs === undefined ? {} : { timeoutMs }) }),
        URL_BASE_SIM,
      ),
      assinador: ch.assinador,
      ambiente: 'homologacao',
      relogio: clock,
      autor: ch === c.produtor ? { CPF: CPF_EMIT } : { CNPJ: CNPJ_EMIT },
    });
  const emitir: Cenario['emitir'] = async (input = cargaPropria(), o = {}, assinante = canal) => {
    const b = await montarMdfe(input, { ...opcoes(), tempo: contextoDeTempo({ emissao: clock }), ...o });
    if (!b.ok) throw new Error(b.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
    return { chave: b.valor.chave, xml: await assinarMdfe(b.valor, assinante.assinador) };
  };
  const client = cliente(canal);
  return {
    clock,
    sim,
    client,
    cliente,
    emitir,
    async autorizado(input, o) {
      const e = await emitir(input, o);
      const r = await client.autorizar(e.xml);
      if (r.tipo !== 'autorizado') throw new Error(`não autorizou: ${JSON.stringify(r)}`);
      return { ...e, nProt: r.valor.nProt ?? '' };
    },
  };
}

const HORA = 3_600_000;

describe('status e autorização', () => {
  test('status 107 e paralisação 108', async () => {
    const s = cenario();
    const r = await s.client.statusServico();
    expect(r.tipo === 'autorizado' && r.cStat).toBe('107');
    s.sim.definirParalisacaoMdfe('108');
    const p = await s.client.statusServico();
    expect(p.tipo === 'recusado' && p.cStat).toBe('108');
  });

  test('autoriza e monta o mdfeProc com o MDF-e assinado byte a byte', async () => {
    const s = cenario();
    const e = await s.emitir();
    const r = await s.client.autorizar(e.xml);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.cStat).toBe('100');
    expect(r.valor.nProt).toMatch(/^95126\d{10}$/);
    expect(r.valor.mdfeProc).toStartWith(
      `<mdfeProc xmlns="http://www.portalfiscal.inf.br/mdfe" versao="3.00">${e.xml}<protMDFe`,
    );
    expect(s.sim.inspecao.mdfe(e.chave)?.situacao).toBe('autorizado');
  });

  test('MDF-e de outro ambiente é recusado com ErroPolitica antes do envio', async () => {
    const s = cenario();
    const producao = await s.emitir(cargaPropria(), { ambiente: 'producao' });
    const erro = await s.client.autorizar(producao.xml).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroPolitica);
    expect(erro).toMatchObject({ code: 'politica_recusou', detalhes: { tpAmb: '1', esperado: '2' } });
    expect(s.sim.inspecao.mdfes()).toHaveLength(0);

    // Um cliente de produção também recusa o MDF-e de homologação.
    const homologacao = await s.emitir(cargaPropria({ nMDF: 2 }));
    const clienteProducao = criarClienteMdfe({ ...s.client.opcoes, ambiente: 'producao' });
    await expect(clienteProducao.autorizar(homologacao.xml)).rejects.toMatchObject({
      code: 'politica_recusou',
      detalhes: { tpAmb: '2', esperado: '1' },
    });
    // Sem tpAmb no ide, também recusa: o schema exige o campo.
    const semTpAmb = homologacao.xml.replace('<tpAmb>2</tpAmb>', '');
    await expect(s.client.autorizar(semTpAmb)).rejects.toMatchObject({ detalhes: { tpAmb: '', esperado: '2' } });
    expect(s.sim.inspecao.mdfes()).toHaveLength(0);
  });

  test('mdfeAssinadoDoProc: os bytes assinados de dentro do mdfeProc servem na retomada', async () => {
    const s = cenario();
    const e = await s.emitir(cargaPropria({ nMDF: 40 }));
    const r = await s.client.autorizar(e.xml);
    if (r.tipo !== 'autorizado' || r.valor.mdfeProc === undefined) throw new Error('não autorizou');
    expect(mdfeAssinadoDoProc(r.valor.mdfeProc)).toBe(e.xml);
    expect(mdfeAssinadoDoProc(e.xml)).toBe(e.xml);
    // Proc de outro emissor, com o xmlns só no envelope: a fatia volta a declarar o namespace na raiz.
    const semXmlns = r.valor.mdfeProc.replace(`<MDFe xmlns="${MDFE_NS}">`, '<MDFe>');
    expect(semXmlns).not.toBe(r.valor.mdfeProc);
    const recortado = mdfeAssinadoDoProc(semXmlns);
    expect(recortado).toBe(e.xml);
    const res = await resolverEnvioSemResposta(s.client, recortado);
    expect(res.acao).toBe('concluida');
    expect(() => mdfeAssinadoDoProc(`<mdfeProc xmlns="${MDFE_NS}" versao="3.00"/>`)).toThrow('esperado');
    expect(() => mdfeAssinadoDoProc('<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"/>')).toThrow('esperado');
  });

  test('reenvio dos mesmos bytes: 204, e o resolvedor conclui com o protocolo existente', async () => {
    const s = cenario();
    const e = await s.emitir();
    await s.client.autorizar(e.xml);
    const dup = await s.client.autorizar(e.xml);
    expect(dup.tipo === 'recusado' && dup.cStat).toBe('204');
    expect(dup.tipo === 'recusado' && dup.dica?.fonte).toContain('F82');
    const res = await resolverEnvioSemResposta(s.client, e.xml, dup);
    expect(res.acao).toBe('concluida');
    if (res.acao === 'concluida')
      expect(res.resultado.tipo === 'autorizado' && res.resultado.valor.mdfeProc).toContain(e.xml);
  });

  test('o mesmo número com outro cMDF: 539 com a chave autorizada, e o resolvedor manda descartar', async () => {
    const s = cenario();
    const a = await s.autorizado(cargaPropria({ cMDF: '12345678' }));
    const b = await s.emitir(cargaPropria({ cMDF: '87654321' }));
    const r = await s.client.autorizar(b.xml);
    expect(r.tipo === 'recusado' && r.cStat).toBe('539');
    const res = await resolverEnvioSemResposta(s.client, b.xml, r);
    expect(res).toMatchObject({ acao: 'divergente', chMDFe: a.chave });
  });

  test('o número já tem outro MDF-e e o envio ficou sem resposta: 216 e 600 na consulta são divergentes', async () => {
    const s = cenario();
    await s.autorizado(cargaPropria({ nMDF: 70, cMDF: '12345678' }));
    // Outro cMDF (G05, 216): os bytes gravados nunca serão autorizados.
    const outroCodigo = await s.emitir(cargaPropria({ nMDF: 70, cMDF: '87654321' }));
    const r216 = await resolverEnvioSemResposta(s.client, outroCodigo.xml);
    expect(r216).toMatchObject({ acao: 'divergente', motivo: { tipo: 'recusado', cStat: '216' } });
    expect(r216.acao === 'divergente' && r216.chMDFe).toBeUndefined();
    // O mesmo cMDF com a chave diferente em outra parte (tpEmis, G06): 600.
    const outraChave = await s.emitir(cargaPropria({ nMDF: 70, cMDF: '12345678' }), { tpEmis: '2' });
    const r600 = await resolverEnvioSemResposta(s.client, outraChave.xml);
    expect(r600).toMatchObject({ acao: 'divergente', motivo: { tipo: 'recusado', cStat: '600' } });
    // Nada foi reenviado: a SEFAZ só tem o primeiro.
    expect(s.sim.inspecao.mdfes()).toHaveLength(1);
  });

  test('autorizado, cancelado ou encerrado sem o protMDFe não é rejeição: ErroRespostaInvalida', async () => {
    const s = cenario();
    const e = await s.emitir();
    for (const cStat of ['100', '101', '104', '132']) {
      const real = redirecionarParaSim(transporteSim(s.sim, { certificadoDoCliente: c.produtor.der }), URL_BASE_SIM);
      const semProtocolo: Transporte = {
        capacidades: real.capacidades,
        fechar: () => real.fechar(),
        async enviar(pedido) {
          const r = await real.enviar(pedido);
          const texto = r
            .texto()
            .replace(/<protMDFe[\s\S]*<\/protMDFe>/, '')
            .replace(/<cStat>\d+<\/cStat>/, `<cStat>${cStat}</cStat>`);
          return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
        },
      };
      const cliente = criarClienteMdfe({
        transporte: semProtocolo,
        assinador: c.produtor.assinador,
        ambiente: 'homologacao',
        relogio: s.clock,
        autor: { CPF: CPF_EMIT },
      });
      await expect(cliente.autorizar(e.xml)).rejects.toMatchObject({ code: 'resposta_invalida', detalhes: { cStat } });
    }
  });

  test('sem resposta depois de processar: o resolvedor recupera o mdfeProc; antes de processar, manda reenviar', async () => {
    const s = cenario();
    const lento = s.cliente(c.produtor, 200);
    const e = await s.emitir();
    s.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoSinc' });
    await expect(lento.autorizar(e.xml)).rejects.toBeInstanceOf(ErroDeTempoEsgotado);
    const res = await resolverEnvioSemResposta(s.client, e.xml);
    expect(res.acao === 'concluida' && res.situacao).toBe('autorizado');

    const outro = await s.emitir(
      cargaPropria({
        nMDF: 2,
        rodoviario: { ...cargaPropria().rodoviario, tracao: { ...cargaPropria().rodoviario.tracao, placa: 'DEF2G34' } },
      }),
    );
    s.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'MDFeRecepcaoSinc' });
    await expect(s.client.autorizar(outro.xml)).rejects.toThrow();
    const r2 = await resolverEnvioSemResposta(s.client, outro.xml);
    expect(r2.acao).toBe('reenviar');
    if (r2.acao === 'reenviar') expect((await s.client.autorizar(r2.mdfeAssinado)).tipo).toBe('autorizado');
  });

  test('protocolo sem digVal na resposta e na consulta: sem mdfeProc, e o resolvedor devolve sem-prova', async () => {
    const s = cenario();
    const e = await s.emitir();
    s.sim.definirProtocoloSemDigVal('todos');
    const r = await s.client.autorizar(e.xml);
    expect(r.tipo === 'autorizado' && r.valor.digVal).toBeUndefined();
    expect(r.tipo === 'autorizado' && r.valor.mdfeProc).toBeUndefined();
    const res = await resolverEnvioSemResposta(s.client, e.xml);
    expect(res).toMatchObject({ acao: 'sem-prova', situacao: 'autorizado' });
    // Só a resposta da autorização sem digVal: a consulta prova o conteúdo e conclui.
    s.sim.definirProtocoloSemDigVal('todos', 'autorizacao');
    const res2 = await resolverEnvioSemResposta(s.client, e.xml);
    expect(
      res2.acao === 'concluida' && res2.resultado.tipo === 'autorizado' && res2.resultado.valor.mdfeProc,
    ).toContain(e.xml);
    // `denegacao` não alcança o MDF-e, que não tem denegação.
    s.sim.definirProtocoloSemDigVal('denegacao');
    expect((await resolverEnvioSemResposta(s.client, e.xml)).acao).toBe('concluida');
  });

  test('assinatura de outro titular (213) e emissão normal atrasada (228); a contingência tem 168 horas', async () => {
    const s = cenario();
    const alheio = await s.emitir(cargaPropria(), {}, c.terceiro);
    const r = await s.client.autorizar(alheio.xml);
    expect(r.tipo === 'recusado' && r.cStat).toBe('213');
    const atrasado = await s.emitir(cargaPropria({ nMDF: 5 }));
    s.clock.avancar(25 * HORA);
    const r2 = await s.client.autorizar(atrasado.xml);
    expect(r2.tipo === 'recusado' && r2.cStat).toBe('228');
    s.clock.avancar(-25 * HORA);
    const cont = await s.emitir(cargaPropria({ nMDF: 6 }), { tpEmis: '2' });
    s.clock.avancar(100 * HORA);
    const r3 = await s.client.autorizar(cont.xml);
    expect(r3.tipo).toBe('autorizado');
  });
});

describe('consultas', () => {
  test('consulta: 217 fora da base, 100 com digVal conferido', async () => {
    const s = cenario();
    const e = await s.emitir();
    const nao = await s.client.consultar(e.chave);
    expect(nao.tipo === 'recusado' && nao.cStat).toBe('217');
    await s.client.autorizar(e.xml);
    const r = await s.client.consultar(e.chave, e.xml);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor).toMatchObject({ situacao: 'autorizado', digValConfere: true, eventos: [] });
    expect(r.valor.protocolo?.mdfeProc).toContain(e.xml);
    await expect(s.client.consultar(chaveDoc(1))).rejects.toBeInstanceOf(ErroDeValidacao);
  });

  test('não encerrados: 111 com a lista, 112 depois de encerrar; H04 pelo certificado do canal', async () => {
    const s = cenario();
    const a = await s.autorizado();
    const r = await s.client.consultarNaoEncerrados();
    expect(r.tipo === 'autorizado' && r.valor).toEqual([{ chMDFe: a.chave, nProt: a.nProt }]);
    await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' });
    const vazio = await s.client.consultarNaoEncerrados();
    expect(vazio.tipo === 'autorizado' && vazio.cStat).toBe('112');
    const outroCanal = s.cliente(c.terceiro);
    const h04 = await outroCanal.consultarNaoEncerrados({ CNPJ: CNPJ_EMIT });
    expect(h04.tipo === 'recusado' && h04.cStat).toBe('213');
  });
});

describe('não encerrados bloqueiam a emissão (F85 a F88)', () => {
  const mesmaPlaca = (extra: Partial<DadosMdfeRodoviario>): DadosMdfe => cargaPropria({ nMDF: 2, ...extra });

  test('611: mesma placa e UF de descarga; libera depois do encerramento', async () => {
    const s = cenario();
    const a = await s.autorizado();
    const b = await s.emitir(mesmaPlaca({}));
    const r = await s.client.autorizar(b.xml);
    expect(r.tipo === 'recusado' && r.cStat).toBe('611');
    expect(r.tipo === 'recusado' && r.xMotivo).toContain(a.chave);
    await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' });
    expect((await s.client.autorizar(b.xml)).tipo).toBe('autorizado');
  });

  test('662: a volta sem encerrar a ida', async () => {
    const s = cenario();
    await s.autorizado();
    const volta = mesmaPlaca({
      ufIni: 'SP',
      ufFim: 'MT',
      carregamento: [{ cMun: '3550308', xMun: 'SAO PAULO' }],
      descarregamentos: [{ cMun: '5103403', xMun: 'CUIABA', nfe: [{ chave: chaveDoc(9) }] }],
    });
    const r = await s.client.autorizar((await s.emitir(volta)).xml);
    expect(r.tipo === 'recusado' && r.cStat).toBe('662');
  });

  test('686: MDF-e aberto há mais de 30 dias bloqueia o emitente', async () => {
    const s = cenario({ regrasMdfeDesligadas: ['F85', 'F87'] });
    await s.autorizado();
    s.clock.avancar(31 * 24 * HORA);
    const r = await s.client.autorizar(
      (
        await s.emitir(
          mesmaPlaca({
            ufFim: 'GO',
            percurso: [],
            descarregamentos: [{ cMun: '5208707', xMun: 'GOIANIA', nfe: [{ chave: chaveDoc(9) }] }],
          }),
        )
      ).xml,
    );
    expect(r.tipo === 'recusado' && r.cStat).toBe('686');
  });
});

describe('eventos', () => {
  test('CPF cujo 000 + CPF também forma CNPJ válido: o autor dos eventos sai como CPF (série 920 a 969)', async () => {
    const ambiguo = '00123456797';
    const ac = await certificadoSintetico({ relogio: relogioManual(EMISSAO), papel: 'ac' });
    const cert = await certificadoSintetico({
      relogio: relogioManual(EMISSAO),
      papel: 'titular',
      cpf: ambiguo,
      emissor: ac,
    });
    const s = cenario({}, cert);
    const base = cargaPropria();
    const e = base.emitente;
    const a = await s.autorizado({
      ...base,
      emitente: { CPF: ambiguo, IE: e.IE, xNome: e.xNome, endereco: e.endereco },
    });
    const r = await s.client.cancelar({ chave: a.chave, nProt: a.nProt, xJust: 'VIAGEM NAO REALIZADA TESTE' });
    expect(r.tipo === 'autorizado' && r.cStat).toBe('135');
    expect(r.tipo === 'autorizado' && r.valor.procEventoMDFe).toContain(`<CPF>${ambiguo}</CPF>`);
  }, 30_000);

  test('encerramento pelo transportador terceiro: o proprietário do veículo assina e é o autor (NT 2024.001)', async () => {
    const s = cenario();
    const base = cargaPropria();
    const tracao = {
      ...base.rodoviario.tracao,
      proprietario: { CNPJ: CNPJ_TERCEIRO, RNTRC: '87654321', xNome: 'TRANSPORTADOR TERCEIRO', tpProp: '2' as const },
    };
    const contratantes = [{ xNome: 'PRODUTOR', CPF: CPF_EMIT }];
    const rodoviario = {
      ...base.rodoviario,
      tracao,
      contratantes,
      ciot: [{ CIOT: '123456789012', CNPJ: CNPJ_TERCEIRO }],
    };
    const a = await s.autorizado({ ...base, tpTransp: '1', rodoviario });
    const pedido = { chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' };
    // O emitente não pode se declarar terceiro (K11).
    await expect(s.client.encerrar({ ...pedido, terceiro: { CPF: CPF_EMIT } })).rejects.toThrow(/K11/);
    const r = await s.cliente(c.terceiro).encerrar({ ...pedido, terceiro: { CNPJ: CNPJ_TERCEIRO } });
    expect(r.tipo === 'autorizado' && r.cStat).toBe('135');
    expect(r.tipo === 'autorizado' && r.valor.procEventoMDFe).toContain('<indEncPorTerceiro>1</indEncPorTerceiro>');
    expect(s.sim.inspecao.mdfe(a.chave)?.situacao).toBe('encerrado');
  });

  test('cancelamento no prazo (101 na consulta); fora do prazo 220; protocolo errado 222', async () => {
    const s = cenario();
    const a = await s.autorizado();
    const errado = await s.client.cancelar({
      chave: a.chave,
      nProt: '951260000009999',
      xJust: 'JUSTIFICATIVA SINTETICA DE TESTE',
    });
    expect(errado.tipo === 'recusado' && errado.cStat).toBe('222');
    s.clock.avancar(HORA);
    const r = await s.client.cancelar({ chave: a.chave, nProt: a.nProt, xJust: 'JUSTIFICATIVA SINTETICA DE TESTE' });
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor.procEventoMDFe).toContain('<evCancMDFe><descEvento>Cancelamento</descEvento>');
    const q = await s.client.consultar(a.chave);
    expect(q.tipo === 'autorizado' && q.cStat).toBe('101');
    expect(q.tipo === 'autorizado' && q.valor.eventos.length).toBe(1);
    const enc = await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' });
    expect(enc.tipo === 'recusado' && enc.cStat).toBe('218');

    const b = await s.autorizado(cargaPropria({ nMDF: 3 }));
    s.clock.avancar(25 * HORA);
    const tarde = await s.client.cancelar({
      chave: b.chave,
      nProt: b.nProt,
      xJust: 'JUSTIFICATIVA SINTETICA DE TESTE',
    });
    expect(tarde.tipo === 'recusado' && tarde.cStat).toBe('220');
    expect(tarde.tipo === 'recusado' && tarde.dica?.comoCorrigir).toContain('encerre');
  });

  test('recuperarEventoRegistrado: cancelamento sem resposta confirmado pela consulta, nunca pelo cStat', async () => {
    const s = cenario();
    const a = await s.autorizado(cargaPropria({ nMDF: 41 }));
    const antes = await recuperarEventoRegistrado(s.client, a.chave, '110111');
    expect([antes.registrado, antes.consulta.cStat]).toEqual([false, '100']);
    s.clock.avancar(HORA);
    s.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'MDFeRecepcaoEvento' });
    const curto = s.cliente(c.produtor, 300);
    const pedido = { chave: a.chave, nProt: a.nProt, xJust: 'JUSTIFICATIVA SINTETICA DE TESTE' };
    expect(await curto.cancelar(pedido).catch((e: unknown) => e)).toBeInstanceOf(ErroDeTempoEsgotado);
    const rec = await recuperarEventoRegistrado(s.client, a.chave, '110111');
    if (!rec.registrado) throw new Error('evento não recuperado');
    expect([rec.evento.chMDFe, rec.evento.tpEvento, rec.evento.nSeqEvento]).toEqual([a.chave, '110111', '1']);
    expect(rec.evento.nProt).toMatch(/^[0-9]{15}$/);
    expect(rec.evento.procEventoMDFe).toContain('<evCancMDFe><descEvento>Cancelamento</descEvento>');
    expect(rec.evento.retEventoMDFe).toContain('<cStat>135</cStat>');
    expect(rec.consulta.tipo === 'autorizado' && rec.consulta.valor.situacao).toBe('cancelado');
    // O pedido de novo é recusado; a recuperação continua devolvendo o mesmo evento.
    expect((await s.client.cancelar(pedido)).tipo).toBe('recusado');
    const outra = await recuperarEventoRegistrado(s.client, a.chave, '110111');
    expect(outra.registrado && outra.evento.procEventoMDFe).toBe(rec.evento.procEventoMDFe);
    expect((await recuperarEventoRegistrado(s.client, a.chave, '110112')).registrado).toBe(false);
    const inedito = await s.emitir(cargaPropria({ nMDF: 42 }));
    const nada = await recuperarEventoRegistrado(s.client, inedito.chave, '110111');
    expect([nada.registrado, nada.consulta.tipo]).toEqual([false, 'recusado']);
  });

  test('encerramento: 132 na consulta, depois 631 e 609; município e UF conferidos antes de enviar', async () => {
    const s = cenario();
    const a = await s.autorizado();
    await expect(s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '5103403' })).rejects.toThrow(
      '614',
    );
    await expect(s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'EX', cMun: '3550308' })).rejects.toThrow(
      '689',
    );
    const antes = await s.client.encerrar({
      chave: a.chave,
      nProt: a.nProt,
      uf: 'SP',
      cMun: '3550308',
      dtEnc: '2026-09-25',
    });
    expect(antes.tipo === 'recusado' && antes.cStat).toBe('615');
    const r = await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' });
    expect(r.tipo === 'autorizado' && r.valor.xEvento).toBe('Encerramento');
    const q = await s.client.consultar(a.chave);
    expect(q.tipo === 'autorizado' && q.valor.situacao).toBe('encerrado');
    // O mesmo evento de novo cai na duplicidade (J08, 631), que o MOC confere antes das regras do tipo (K09, 609).
    const deNovo = await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' });
    expect(deNovo.tipo === 'recusado' && deNovo.cStat).toBe('631');
    const canc = await s.client.cancelar({ chave: a.chave, nProt: a.nProt, xJust: 'JUSTIFICATIVA SINTETICA DE TESTE' });
    expect(canc.tipo === 'recusado' && canc.cStat).toBe('609');
  });

  test('inclusão de condutor: sequencial, duplicidade (631) e CPF conferido antes de enviar', async () => {
    const s = cenario();
    const a = await s.autorizado();
    const condutor = { xNome: 'SEGUNDO CONDUTOR', CPF: CPF_EMIT };
    const r = await s.client.incluirCondutor({ chave: a.chave, nSeqEvento: 1, condutor });
    expect(r.tipo).toBe('autorizado');
    const dup = await s.client.incluirCondutor({ chave: a.chave, nSeqEvento: 1, condutor });
    expect(dup.tipo === 'recusado' && dup.cStat).toBe('631');
    expect((await s.client.incluirCondutor({ chave: a.chave, nSeqEvento: 2, condutor })).tipo).toBe('autorizado');
    await expect(
      s.client.incluirCondutor({ chave: a.chave, nSeqEvento: 3, condutor: { ...condutor, CPF: '1' } }),
    ).rejects.toThrow('645');
    await expect(s.client.incluirCondutor({ chave: a.chave, nSeqEvento: 100, condutor })).rejects.toThrow('K01');
  });

  test('inclusão de DF-e no carregamento posterior; encerrar sem inclusão é 715; MDF-e comum é 708', async () => {
    const s = cenario();
    const posterior = cargaPropria({
      indCarregaPosterior: true,
      ufFim: 'MT',
      percurso: [],
      descarregamentos: [{ cMun: '5103403', xMun: 'CUIABA' }],
    });
    const a = await s.autorizado(posterior);
    const enc = await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'MT', cMun: '5103403' });
    expect(enc.tipo === 'recusado' && enc.cStat).toBe('715');
    const pedido = {
      chave: a.chave,
      nProt: a.nProt,
      nSeqEvento: 1,
      carregamento: { cMun: '5103403', xMun: 'CUIABA' },
      documentos: [{ cMunDescarga: '5108402', xMunDescarga: 'VARZEA GRANDE', chNFe: chaveDoc(1) }],
    };
    expect((await s.client.incluirDFe(pedido)).tipo).toBe('autorizado');
    const repetida = await s.client.incluirDFe({ ...pedido, nSeqEvento: 2 });
    expect(repetida.tipo === 'recusado' && repetida.cStat).toBe('711');
    expect((await s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'MT', cMun: '5108402' })).tipo).toBe(
      'autorizado',
    );

    const comum = await s.autorizado(
      cargaPropria({
        nMDF: 7,
        rodoviario: { ...cargaPropria().rodoviario, tracao: { ...cargaPropria().rodoviario.tracao, placa: 'GHI3J45' } },
      }),
    );
    const r = await s.client.incluirDFe({ ...pedido, chave: comum.chave, nProt: comum.nProt });
    expect(r.tipo === 'recusado' && r.cStat).toBe('708');
  });

  test('pagamento da operação: TAC agregado (135) e sem proprietário TAC agregado (723)', async () => {
    const s = cenario({}, c.transportadora);
    const prop = { CPF: CPF_CONDUTOR, RNTRC: '87654321', xNome: 'TAC AGREGADO SINTETICO', tpProp: '0' as const };
    const base = prestador();
    const comTac: DadosMdfe = {
      ...base,
      tpTransp: '2',
      rodoviario: {
        ...base.rodoviario,
        tracao: { ...base.rodoviario.tracao, proprietario: prop },
        contratantes: [{ CNPJ: CNPJ_EMIT }],
      },
    };
    const a = await s.autorizado(comTac);
    const pagamentos = [
      {
        CPF: CPF_CONDUTOR,
        componentes: [{ tpComp: '04' as const, vComp: '1500.00' }],
        indPag: '0' as const,
        banco: { PIX: 'pix-tac@exemplo.invalid' },
      },
    ];
    const r = await s.client.pagamentoOperacao({
      chave: a.chave,
      nProt: a.nProt,
      qtdViagens: 1,
      nroViagem: 1,
      pagamentos,
    });
    expect(r.tipo === 'autorizado' && r.valor.tpEvento).toBe('110116');
    // O leiaute do evento não tem o indAltoDesemp: ele fica fora do XML, e o logger avisa.
    const logger = loggerEmMemoria();
    const comAviso = criarClienteMdfe({ ...s.client.opcoes, logger });
    const repetido = await comAviso.pagamentoOperacao({
      chave: a.chave,
      nProt: a.nProt,
      qtdViagens: 1,
      nroViagem: 1,
      pagamentos: [{ ...(pagamentos[0] as (typeof pagamentos)[number]), indAltoDesemp: true }],
    });
    expect(repetido.cStat).toBe('631');
    expect(logger.entradas.filter((e) => e.nivel === 'warn')).toMatchObject([
      { mensagem: 'mdfe.campo_fora_do_evento', campos: { caminho: 'pagamentos[0].indAltoDesemp', tpEvento: '110116' } },
    ]);
    const b = await s.autorizado({
      ...base,
      nMDF: 11,
      rodoviario: { ...base.rodoviario, tracao: { ...base.rodoviario.tracao, placa: 'JKL4M56' } },
    });
    const sem = await s.client.pagamentoOperacao({
      chave: b.chave,
      nProt: b.nProt,
      qtdViagens: 1,
      nroViagem: 1,
      pagamentos,
    });
    expect(sem.tipo === 'recusado' && sem.cStat).toBe('723');
    await expect(
      s.client.pagamentoOperacao({
        chave: b.chave,
        nProt: b.nProt,
        qtdViagens: 1,
        nroViagem: 1,
        pagamentos: [{ ...pagamentos[0], indPag: '1' as const }] as never,
      }),
    ).rejects.toBeInstanceOf(ErroDeValidacao);
  });

  test('pagamento da operação: a parcela não antecede a emissão do MDF-e, e não o dia do evento (K13, 736)', async () => {
    const s = cenario({}, c.transportadora);
    const base = prestador();
    const proprietario = { CPF: CPF_CONDUTOR, RNTRC: '87654321', xNome: 'TAC SINTETICO', tpProp: '0' as const };
    const tracao = { ...base.rodoviario.tracao, proprietario };
    const a = await s.autorizado({
      ...base,
      tpTransp: '2',
      rodoviario: { ...base.rodoviario, tracao, contratantes: [{ CNPJ: CNPJ_EMIT }] },
    });
    s.clock.avancar(20 * 24 * HORA);
    const pagar = (dVenc: string, dataEmissao?: string): Promise<ResultadoEvento> =>
      s.client.pagamentoOperacao({
        chave: a.chave,
        nProt: a.nProt,
        qtdViagens: 1,
        nroViagem: 1,
        ...(dataEmissao === undefined ? {} : { dataEmissao }),
        pagamentos: [
          {
            CPF: CPF_CONDUTOR,
            componentes: [{ tpComp: '04', vComp: '1500.00' }],
            indPag: '1',
            parcelas: [{ dVenc, vParcela: '1500.00' }],
            banco: { PIX: 'pix-tac@exemplo.invalid' },
          },
        ],
      });
    await expect(pagar('2026-08-31')).rejects.toBeInstanceOf(ErroDeValidacao);
    await expect(pagar('2026-09-25', '2026-09-26')).rejects.toBeInstanceOf(ErroDeValidacao);
    await expect(pagar('2026-09-30', '2026-10-01')).rejects.toBeInstanceOf(ErroDeConfiguracao);
    // Sem o dia da emissão, o cliente só conhece o mês da chave, e quem recusa é a SEFAZ.
    const cedo = await pagar('2026-09-25');
    expect(cedo.tipo === 'recusado' && cedo.cStat).toBe('736');
    // Vencida no dia do evento (16/10), e posterior à emissão: é aceita.
    expect((await pagar('2026-09-30', '2026-09-26')).tipo).toBe('autorizado');
  });

  test('confirmação do serviço (110117): cada contratante assina a sua; 631, 222, 748 e 218', async () => {
    const s = cenario({}, c.transportadora);
    const base = prestador();
    const contratantes = [
      { xNome: 'CONTRATANTE SINTETICO', CNPJ: CNPJ_TERCEIRO },
      { xNome: 'PRODUTOR SINTETICO', CPF: CPF_EMIT },
    ];
    const a = await s.autorizado({ ...base, rodoviario: { ...base.rodoviario, contratantes } });
    const pedido = { chave: a.chave, nProt: a.nProt, nSeqEvento: 1 };
    const empresa = { CNPJ: CNPJ_TERCEIRO };
    const pessoa = { CPF: CPF_EMIT };
    const daEmpresa = s.cliente(c.terceiro);
    const daPessoa = s.cliente(c.produtor);
    const cStat = (r: { tipo: string; cStat?: string }): string => `${r.tipo} ${r.cStat}`;

    expect(
      cStat(await daEmpresa.confirmarServicoTransporte({ ...pedido, nProt: '951260000009999', contratante: empresa })),
    ).toBe('recusado 222');
    // O emitente não é contratante, mesmo sendo o autor dos outros eventos.
    expect(cStat(await s.client.confirmarServicoTransporte({ ...pedido, contratante: { CNPJ: CNPJ_EMIT } }))).toBe(
      'recusado 748',
    );
    const r = await daEmpresa.confirmarServicoTransporte({ ...pedido, contratante: { CNPJ: '11.444.777/0001-61' } });
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor).toMatchObject({ tpEvento: '110117', nSeqEvento: '1', xEvento: 'Confirmacao Servico Transporte' });
    expect(r.valor.procEventoMDFe).toContain(`<CNPJ>${CNPJ_TERCEIRO}</CNPJ><chMDFe>${a.chave}</chMDFe>`);
    expect(r.valor.procEventoMDFe).toContain(
      `<detEvento versaoEvento="3.00"><evConfirmaServMDFe><descEvento>Confirmacao Servico Transporte</descEvento><nProt>${a.nProt}</nProt></evConfirmaServMDFe></detEvento>`,
    );

    // O sequencial é um só para todos: o segundo contratante recebe 631 e a consulta mostra que o evento não é dele.
    expect(cStat(await daPessoa.confirmarServicoTransporte({ ...pedido, contratante: pessoa }))).toBe('recusado 631');
    const deQuem = (o: RecuperarEventoOpcoes): Promise<RecuperacaoEvento> =>
      recuperarEventoRegistrado(daPessoa, a.chave, '110117', o);
    expect((await deQuem({ autor: pessoa })).registrado).toBe(false);
    expect((await deQuem({ autor: { CNPJ: '11.444.777/0001-61' } })).registrado).toBe(true);
    expect((await daPessoa.confirmarServicoTransporte({ ...pedido, nSeqEvento: 2, contratante: pessoa })).tipo).toBe(
      'autorizado',
    );
    const minha = await deQuem({ autor: pessoa });
    expect(minha.registrado && minha.evento.nSeqEvento).toBe('2');
    const primeira = await deQuem({ nSeqEvento: 1 });
    expect(primeira.registrado && primeira.evento.nSeqEvento).toBe('1');
    expect((await deQuem({ nSeqEvento: 1, autor: pessoa })).registrado).toBe(false);

    // O certificado tem de ser o do contratante que confirma.
    expect((await daPessoa.confirmarServicoTransporte({ ...pedido, nSeqEvento: 3, contratante: empresa })).tipo).toBe(
      'recusado',
    );
    await expect(
      daEmpresa.confirmarServicoTransporte({ ...pedido, nSeqEvento: 100, contratante: empresa }),
    ).rejects.toThrow('K01');
    await expect(
      daEmpresa.confirmarServicoTransporte({ ...pedido, nSeqEvento: 3, contratante: { CNPJ: '1' } }),
    ).rejects.toBeInstanceOf(ErroDeValidacao);

    // O MOC não recusa a confirmação depois do encerramento, só depois do cancelamento.
    const encerrar = { chave: a.chave, nProt: a.nProt, uf: 'GO', cMun: '5208707' };
    expect((await s.client.encerrar(encerrar)).tipo).toBe('autorizado');
    expect((await daEmpresa.confirmarServicoTransporte({ ...pedido, nSeqEvento: 3, contratante: empresa })).tipo).toBe(
      'autorizado',
    );
    const b = await s.autorizado({ ...base, nMDF: 11 });
    const xJust = 'JUSTIFICATIVA SINTETICA';
    expect((await s.client.cancelar({ chave: b.chave, nProt: b.nProt, xJust })).tipo).toBe('autorizado');
    expect(
      cStat(
        await daEmpresa.confirmarServicoTransporte({ ...pedido, chave: b.chave, nProt: b.nProt, contratante: empresa }),
      ),
    ).toBe('recusado 218');
  });

  test('alteração do pagamento (110118): o emitente troca as condições de um contratante', async () => {
    const s = cenario({}, c.transportadora);
    const b = await s.autorizado(prestador({ nMDF: 11 }));
    const xJust = 'JUSTIFICATIVA SINTETICA';
    expect((await s.client.cancelar({ chave: b.chave, nProt: b.nProt, xJust })).tipo).toBe('autorizado');
    const a = await s.autorizado(prestador());
    s.clock.avancar(20 * 24 * HORA);
    const pagamento = {
      CNPJ: CNPJ_TERCEIRO,
      xNome: 'CONTRATANTE SINTETICO',
      componentes: [{ tpComp: '04' as const, vComp: '4500.00' }],
      indPag: '1' as const,
      vAdiant: '1000.00',
      parcelas: [
        { dVenc: '2026-10-10', vParcela: '1500.00' },
        { dVenc: '2026-12-10', vParcela: '2000.00' },
      ],
      tpAntecip: '1' as const,
      banco: { codBanco: '001', codAgencia: '1234' },
    };
    const pedido = { chave: a.chave, nProt: a.nProt, nSeqEvento: 1, dataEmissao: '2026-09-26', pagamento };
    const r = await s.client.alterarPagamentoServico(pedido);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor).toMatchObject({ tpEvento: '110118', xEvento: 'Alteracao Pagamento Servico MDFe' });
    expect(r.valor.procEventoMDFe).toContain(
      `<evAlteracaoPagtoServMDFe><descEvento>Alteracao Pagamento Servico MDFe</descEvento><nProt>${a.nProt}</nProt>` +
        `<infPag><xNome>CONTRATANTE SINTETICO</xNome><CNPJ>${CNPJ_TERCEIRO}</CNPJ><Comp><tpComp>04</tpComp><vComp>4500.00</vComp></Comp>` +
        '<vContrato>4500.00</vContrato><indPag>1</indPag><vAdiant>1000.00</vAdiant>' +
        '<infPrazo><nParcela>001</nParcela><dVenc>2026-10-10</dVenc><vParcela>1500.00</vParcela></infPrazo>' +
        '<infPrazo><nParcela>002</nParcela><dVenc>2026-12-10</dVenc><vParcela>2000.00</vParcela></infPrazo>' +
        '<tpAntecip>1</tpAntecip><infBanc><codBanco>001</codBanco><codAgencia>1234</codAgencia></infBanc></infPag>',
    );
    const cStat = async (p: Partial<typeof pedido>): Promise<string> => {
      const x = await s.client.alterarPagamentoServico({ ...pedido, ...p });
      return `${x.tipo} ${x.tipo === 'recusado' ? x.cStat : ''}`;
    };
    expect(await cStat({})).toBe('recusado 631');
    expect(await cStat({ nSeqEvento: 2, nProt: '951260000009999' })).toBe('recusado 222');
    expect(await cStat({ nSeqEvento: 2 })).toBe('autorizado ');

    // As regras do grupo são conferidas antes do envio, no caminho do pedido.
    const caminhos = async (p: object): Promise<string[]> => {
      const e = await s.client.alterarPagamentoServico({ ...pedido, ...p }).catch((x: unknown) => x);
      if (!(e instanceof ErroDeValidacao)) throw new Error(`esperava ErroDeValidacao: ${String(e)}`);
      return e.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1] ?? o.code}`);
    };
    expect(await caminhos({ pagamento: { ...pagamento, vContrato: '4600.00' } })).toContain('pagamento.vContrato 746');
    expect(await caminhos({ pagamento: { ...pagamento, parcelas: [] } })).toContain('pagamento.parcelas 724');
    expect(
      await caminhos({
        dataEmissao: '2026-09-26',
        pagamento: { ...pagamento, parcelas: [{ dVenc: '2026-09-25', vParcela: '3500.00' }] },
      }),
    ).toEqual(['pagamento.parcelas[0].dVenc 736']);
    expect(await caminhos({ pagamento: { ...pagamento, indAltoDesemp: true } })).toEqual([
      'pagamento.indAltoDesemp campo_invalido',
    ]);
    await expect(s.client.alterarPagamentoServico({ ...pedido, nSeqEvento: 0 })).rejects.toThrow('K01');

    const { dataEmissao: _, ...semData } = pedido;
    const doB = await s.client.alterarPagamentoServico({ ...semData, chave: b.chave, nProt: b.nProt });
    expect(doB.tipo === 'recusado' && doB.cStat).toBe('218');
  });
});

describe('signal', () => {
  test('todo método que vai à rede repassa o signal: abortado, recusa sem chegar à SEFAZ', async () => {
    const s = cenario();
    const a = await s.autorizado();
    const ac = new AbortController();
    ac.abort(new Error('parou'));
    const signal = ac.signal;
    const pagamentos = [
      {
        CPF: CPF_CONDUTOR,
        componentes: [{ tpComp: '04' as const, vComp: '1500.00' }],
        indPag: '0' as const,
        banco: { PIX: 'pix-tac@exemplo.invalid' },
      },
    ];
    const chamadas: readonly (readonly [string, () => Promise<unknown>])[] = [
      ['statusServico', () => s.client.statusServico({ signal })],
      ['autorizar', async () => s.client.autorizar((await s.emitir(cargaPropria({ nMDF: 9 }))).xml, { signal })],
      ['consultar', () => s.client.consultar(a.chave, undefined, { signal })],
      ['consultarNaoEncerrados', () => s.client.consultarNaoEncerrados(undefined, { signal })],
      ['resolverEnvioSemResposta', () => resolverEnvioSemResposta(s.client, a.xml, undefined, { signal })],
      ['recuperarEventoRegistrado', () => recuperarEventoRegistrado(s.client, a.chave, '110111', { signal })],
      [
        'cancelar',
        () => s.client.cancelar({ chave: a.chave, nProt: a.nProt, xJust: 'JUSTIFICATIVA SINTETICA' }, { signal }),
      ],
      ['encerrar', () => s.client.encerrar({ chave: a.chave, nProt: a.nProt, uf: 'SP', cMun: '3550308' }, { signal })],
      [
        'incluirCondutor',
        () =>
          s.client.incluirCondutor(
            { chave: a.chave, nSeqEvento: 1, condutor: { xNome: 'SEGUNDO CONDUTOR', CPF: CPF_EMIT } },
            { signal },
          ),
      ],
      [
        'incluirDFe',
        () =>
          s.client.incluirDFe(
            {
              chave: a.chave,
              nProt: a.nProt,
              nSeqEvento: 1,
              carregamento: { cMun: '5103403', xMun: 'CUIABA' },
              documentos: [{ cMunDescarga: '5108402', xMunDescarga: 'VARZEA GRANDE', chNFe: chaveDoc(1) }],
            },
            { signal },
          ),
      ],
      [
        'pagamentoOperacao',
        () =>
          s.client.pagamentoOperacao(
            { chave: a.chave, nProt: a.nProt, qtdViagens: 1, nroViagem: 1, pagamentos },
            { signal },
          ),
      ],
      [
        'confirmarServicoTransporte',
        () =>
          s.client.confirmarServicoTransporte(
            { chave: a.chave, nProt: a.nProt, nSeqEvento: 1, contratante: { CPF: CPF_EMIT } },
            { signal },
          ),
      ],
      [
        'alterarPagamentoServico',
        () =>
          s.client.alterarPagamentoServico(
            { chave: a.chave, nProt: a.nProt, nSeqEvento: 1, pagamento: { ...pagamentos[0] } as never },
            { signal },
          ),
      ],
    ];
    for (const [nome, chamar] of chamadas) {
      const erro = await chamar().catch((e: unknown) => e);
      expect([nome, erro]).toMatchObject([nome, { code: 'cancelado', cause: signal.reason }]);
    }
    expect(s.sim.inspecao.mdfes()).toHaveLength(1);
    expect(s.sim.inspecao.mdfe(a.chave)?.situacao).toBe('autorizado');
  });
});
