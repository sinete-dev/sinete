/** Autorização, consulta, eventos, substituição e complementar do CT-e OS, contra o simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { conferirAssinatura } from '@sinete/core/xml';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { ClienteCte, CteOsMontado, DadosCteOs } from '../src/index.ts';
import { campoVedadoNaCartaCorrecao, criarClienteCte } from '../src/index.ts';
import { CTeOSElement, cteOSProcElement } from '../src/schemas/os/4.00.ts';
import { redirecionarCteParaSim } from '../src/sefaz-sim/index.ts';
import { CNPJ_TERCEIRO, CPF_1, destinatario } from './helpers/cte.ts';
import type { ExtraOs } from './helpers/os.ts';
import { bagagem, chaveOs, osMontado, pessoas, valores } from './helpers/os.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, cenario, certificado, codigo, comIde, montado, ocorrencias } from './helpers/sim.ts';

const XJUST = 'Cancelamento sintetico para teste';
let c: CertificadoSintetico;
let doTomador: CertificadoSintetico;
beforeAll(async () => {
  [c, doTomador] = await Promise.all([certificado(), certificado({ cnpj: CNPJ_TERCEIRO })]);
});

/** Troca no XML montado, antes da assinatura, o que o `montarCteOs` não deixa sair. */
const com = (m: CteOsMontado, de: string | RegExp, para: string): CteOsMontado => {
  const xml = m.xml.replace(de, para);
  if (xml === m.xml) throw new Error(`nada trocado: ${String(de)}`);
  return { ...m, xml };
};

interface Base extends Cenario {
  readonly chave: string;
  readonly nProt: string;
  readonly doTomador: ClienteCte;
  enviar(e: DadosCteOs, troca?: (m: CteOsMontado) => CteOsMontado): Promise<string>;
}

/** Um CT-e OS autorizado, com o cliente do tomador no mesmo simulador. */
async function autorizado(e: DadosCteOs = pessoas({ tomador: TOMADOR })): Promise<Base> {
  const cen = cenario(c);
  const m = await osMontado(e);
  const r = await cen.cliente.autorizar(await assinar(m, c));
  if (r.tipo !== 'autorizado') throw new Error(codigo(r));
  const cliente = criarClienteCte({
    transporte: redirecionarCteParaSim(transporteSim(cen.sim, { certificadoDoCliente: doTomador.der }), URL_BASE_SIM),
    relogio: cen.relogio,
    assinador: doTomador.assinador,
    ambiente: 'homologacao',
    uf: 'MT',
  });
  return {
    ...cen,
    chave: m.chave,
    nProt: r.valor.nProt ?? '',
    doTomador: cliente,
    enviar: async (x, troca = (y) => y): Promise<string> =>
      codigo(await cen.cliente.autorizar(await assinar(troca(await osMontado(x)), c))),
  };
}

const TOMADOR = { ...destinatario(), indIEToma: '1' };
const OUTRO = { ...destinatario(), CNPJ: undefined, CPF: CPF_1, IE: undefined, indIEToma: '9' };
const dados = (extra: ExtraOs = {}): DadosCteOs => pessoas({ tomador: TOMADOR, ...extra });
const desacordo = async (b: Base): Promise<string> =>
  codigo(
    await b.doTomador.prestacaoDesacordo({
      chave: b.chave,
      nSeqEvento: 1,
      tomador: { CNPJ: CNPJ_TERCEIRO },
      xObs: 'Valor da prestacao diferente do combinado',
    }),
  );
const complementar = (chave: string, extra: ExtraOs = {}): DadosCteOs => {
  const { servico: _s, rodoviario: _r, ...resto } = dados({ nCT: 40, ...extra });
  return { ...resto, complementados: [chave] } as unknown as DadosCteOs;
};

describe('autorização e consulta', () => {
  test('autoriza pelo serviço próprio, com o cteOSProc byte a byte, e consulta', async () => {
    const { cliente, pedidos, sim } = cenario(c);
    const m = await osMontado();
    const xml = await assinar(m, c);
    expect(validarRaiz(CTeOSElement, xml)).toEqual([]);
    expect((await conferirAssinatura(xml, { id: m.id, elemento: 'infCte' })).ok).toBe(true);
    const r = await cliente.autorizar(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`);
    if (r.tipo !== 'autorizado') throw new Error(codigo(r));
    const proc = r.valor.cteProc ?? '';
    expect(proc.startsWith(`<cteOSProc xmlns="http://www.portalfiscal.inf.br/cte" versao="4.00">${xml}<protCTe`)).toBe(
      true,
    );
    expect(validarRaiz(cteOSProcElement, proc)).toEqual([]);
    expect(pedidos[0]?.endpoint?.servico).toBe('CTeRecepcaoOSV4');
    expect(sim.cte(m.chave)?.tpServ).toBe('6');
    const s = await cliente.consultar(m.chave, xml);
    const daConsulta = s.tipo === 'autorizado' ? s.valor.protocolo?.cteProc : undefined;
    expect(daConsulta?.replace('<protCTe xmlns="http://www.portalfiscal.inf.br/cte"', '<protCTe')).toBe(proc);
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 204');
  });

  test('valores e bagagem, e a numeração separada da do modelo 57', async () => {
    const b = cenario(c);
    expect(codigo(await b.cliente.autorizar(await assinar(await montado(), c)))).toBe('autorizado 100');
    const numero = (await montado()).chave.slice(25, 34);
    for (const [n, e] of [valores({ nCT: Number(numero) }), bagagem({ nCT: 31 })].entries()) {
      expect([n, codigo(await b.cliente.autorizar(await assinar(await osMontado(e), c)))]).toEqual([
        n,
        'autorizado 100',
      ]);
    }
    expect(b.sim.ctes().map((x) => x.chave.slice(20, 22))).toEqual(['57', '67', '67']);
  });

  test('SVC só para o normal', async () => {
    const b = cenario(c);
    b.sim.definirSvc('MT', true);
    const svc = comIde(await osMontado(dados()), { tpEmis: '7' });
    expect(codigo(await b.cliente.autorizar(await assinar(svc, c)))).toBe('autorizado 100');
    const outro = comIde(await osMontado(complementar(svc.chave)), { tpEmis: '7' });
    expect(codigo(await b.cliente.autorizar(await assinar(outro, c)))).toBe('recusado 517');
  });

  test('CT-e cancelado que este repõe', async () => {
    const b = await autorizado(bagagem({ nCT: 50 }));
    const repoe = (extra: ExtraOs = {}): DadosCteOs => bagagem({ nCT: 51, cteCancelado: b.chave, ...extra });
    expect(await b.enviar(repoe())).toBe('recusado 826');
    expect(codigo(await b.cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust: XJUST }))).toBe('autorizado 135');
    expect(await b.enviar(valores({ nCT: 51, cteCancelado: b.chave }))).toBe('recusado 830');
    expect(await b.enviar(repoe({ cteCancelado: chaveOs(99) }))).toBe('recusado 824');
    expect(await b.enviar(repoe())).toBe('autorizado 100');
  });
});

describe('eventos', () => {
  test('cancelamento, carta de correção e desacordo', async () => {
    const b = await autorizado();
    const correcao = { grupoAlterado: 'infServico', campoAlterado: 'xDescServ', valorAlterado: 'TURISMO' };
    expect(codigo(await b.cliente.cartaCorrecao({ chave: b.chave, nSeqEvento: 1, correcoes: [correcao] }))).toBe(
      'autorizado 135',
    );
    expect(codigo(await b.cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust: XJUST }))).toBe('recusado 523');
    expect(await desacordo(b)).toBe('autorizado 135');
  });

  test('a carta de correção tem lista própria de campos vedados', async () => {
    expect(campoVedadoNaCartaCorrecao('ICMS20', 'vBC', '67')).toBe(true);
    expect([campoVedadoNaCartaCorrecao('toma', 'CNPJ', '67'), campoVedadoNaCartaCorrecao('toma', 'CNPJ')]).toEqual([
      true,
      false,
    ]);
    const b = await autorizado();
    const correcoes = [{ grupoAlterado: 'toma', campoAlterado: 'CNPJ', valorAlterado: CNPJ_TERCEIRO }];
    expect(await ocorrencias(b.cliente.cartaCorrecao({ chave: b.chave, nSeqEvento: 1, correcoes }))).toEqual([
      'correcoes[0].campoAlterado campo_invalido entrada',
    ]);
  });

  test('os eventos da carga não valem para o OS', async () => {
    const b = await autorizado();
    const pedido = { chave: b.chave, nProt: b.nProt, nSeqEvento: 1, xRegistro: 'REGISTRO SINTETICO' };
    expect(await ocorrencias(b.cliente.registroMultimodal(pedido as never))).toEqual(['chave chave_invalida']);
    expect(await ocorrencias(b.cliente.consultar(chaveOs(1, '63')))).toEqual(['chCTe chave_invalida']);
  });
});

describe('substituição e complementar', () => {
  const substituto = (chave: string, extra: ExtraOs = {}): DadosCteOs =>
    dados({ nCT: 60, substituicao: { chave }, ...extra });

  test('substitui depois do desacordo, e só uma vez', async () => {
    const b = await autorizado();
    expect(await b.enviar(substituto(b.chave))).toBe('recusado 739');
    expect(await desacordo(b)).toBe('autorizado 135');
    expect(await b.enviar(substituto(b.chave, { tomador: OUTRO }))).toBe('recusado 552');
    expect(await b.enviar(substituto(b.chave, { fim: dados().inicio, percurso: [], rodoviario: ESTADUAL }))).toBe(
      'recusado 560',
    );
    expect(await b.enviar(substituto(b.chave))).toBe('autorizado 100');
    expect(await b.enviar(substituto(b.chave, { nCT: 61 }))).toBe('recusado 570');
    expect(codigo(await b.cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust: XJUST }))).toBe('recusado 576');
  });

  const ESTADUAL = { NroRegEstadual: '1'.repeat(25), fretamento: { tpFretamento: '2' } };

  test('chave que não serve', async () => {
    const b = await autorizado();
    const troca =
      (campo: string, chave: string) =>
      (m: CteOsMontado): CteOsMontado =>
        com(m, new RegExp(`<${campo}>\\d+</${campo}>`), `<${campo}>${chave}</${campo}>`);
    const de57 = (await montado()).chave;
    expect(await b.enviar(substituto(b.chave), troca('chCte', de57))).toBe('recusado 858');
    expect(await b.enviar(substituto(chaveOs(99)))).toBe('recusado 568');
    expect(await b.enviar(complementar(b.chave), troca('chCTe', de57))).toBe('recusado 859');
    expect(await b.enviar(complementar(chaveOs(99)))).toBe('recusado 267');
  });

  test('complementar do mesmo tomador, que trava a substituição e o cancelamento', async () => {
    const b = await autorizado();
    expect(await b.enviar(complementar(b.chave, { tomador: OUTRO }))).toBe('recusado 804');
    expect(await b.enviar(complementar(b.chave))).toBe('autorizado 100');
    expect(await b.enviar(substituto(b.chave))).toBe('recusado 659');
    expect(codigo(await b.cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust: XJUST }))).toBe('recusado 660');
  });

  test('prazo da substituição e substituto cancelado', async () => {
    const b = await autorizado();
    expect(await desacordo(b)).toBe('autorizado 135');
    b.relogio.avancar(61 * 86_400_000);
    const tardio = await osMontado(substituto(b.chave), {}, '2027-02-22T10:00:00-04:00');
    expect(codigo(await b.cliente.autorizar(await assinar(tardio, c)))).toBe('recusado 563');
  });
});
