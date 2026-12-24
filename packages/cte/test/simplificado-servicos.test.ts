/** Assinatura, autorização, consulta, eventos e substituição do CT-e Simplificado, contra o simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { conferirAssinatura } from '@sinete/core/xml';
import { descomprimirGzipBase64 } from '@sinete/mdfe';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { ClienteCte, CteSimplificadoMontado, DadosCte } from '../src/index.ts';
import { criarClienteCte, montarCteSimplificado, resolverEnvioSemResposta } from '../src/index.ts';
import { CTeSimpElement, cteSimpProcElement } from '../src/schemas/simplificado/4.00.ts';
import { redirecionarCteParaSim } from '../src/sefaz-sim/index.ts';
import { CNPJ_TERCEIRO, chaveDoc, cte, opcoes } from './helpers/cte.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, cenario, certificado, codigo, comIde, montado } from './helpers/sim.ts';
import type { ExtraSimplificado } from './helpers/simplificado.ts';
import { simplificado, simplificadoMontado } from './helpers/simplificado.ts';

let c: CertificadoSintetico;
let doTomador: CertificadoSintetico;
beforeAll(async () => {
  [c, doTomador] = await Promise.all([certificado(), certificado({ cnpj: CNPJ_TERCEIRO })]);
});

const base = simplificado();
const [primeira, segunda] = base.prestacoes;

/** Troca no XML montado, antes da assinatura, o que o `montarCteSimplificado` não deixa sair. */
const com = (m: CteSimplificadoMontado, de: string | RegExp, para: string): CteSimplificadoMontado => {
  const xml = m.xml.replace(de, para);
  if (xml === m.xml) throw new Error(`nada trocado: ${String(de)}`);
  return { ...m, xml };
};

interface Base extends Cenario {
  readonly chave: string;
  readonly tomador: ClienteCte;
  enviar(extra: ExtraSimplificado, troca?: (m: CteSimplificadoMontado) => CteSimplificadoMontado): Promise<string>;
}

/** Um Simplificado autorizado, e o cliente do tomador no mesmo simulador. */
async function autorizado(extra: ExtraSimplificado = {}): Promise<Base> {
  const cen = cenario(c);
  const m = await simplificadoMontado(extra);
  expect(codigo(await cen.cliente.autorizar(await assinar(m, c)))).toBe('autorizado 100');
  const tomador = criarClienteCte({
    transporte: redirecionarCteParaSim(transporteSim(cen.sim, { certificadoDoCliente: doTomador.der }), URL_BASE_SIM),
    relogio: cen.relogio,
    assinador: doTomador.assinador,
    ambiente: 'homologacao',
    uf: 'MT',
  });
  return {
    ...cen,
    chave: m.chave,
    tomador,
    enviar: async (e, troca = (x) => x): Promise<string> =>
      codigo(await cen.cliente.autorizar(await assinar(troca(await simplificadoMontado(e)), c))),
  };
}

const desacordo = async (b: Base, chave = b.chave): Promise<string> =>
  codigo(
    await b.tomador.prestacaoDesacordo({
      chave,
      nSeqEvento: 1,
      tomador: { CNPJ: CNPJ_TERCEIRO },
      xObs: 'Valor da prestacao diferente do combinado',
    }),
  );

describe('assinatura e autorização', () => {
  test('autoriza pelo serviço próprio, com o cteSimpProc byte a byte, e consulta', async () => {
    const { cliente, pedidos, sim } = cenario(c);
    const m = await simplificadoMontado();
    const xml = await assinar(m, c);
    expect(validarRaiz(CTeSimpElement, xml)).toEqual([]);
    expect((await conferirAssinatura(xml, { id: m.id, elemento: 'infCte' })).ok).toBe(true);
    expect(xml).toMatch(/<\/infCte><infCTeSupl><qrCodCTe>[^<]+<\/qrCodCTe><\/infCTeSupl><Signature[\s\S]+<\/CTeSimp>$/);

    const r = await cliente.autorizar(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    const proc = r.valor.cteProc ?? '';
    expect(proc).toStartWith('<cteSimpProc ');
    expect(proc).toContain(xml);
    expect(validarRaiz(cteSimpProcElement, proc)).toEqual([]);
    expect(sim.cte(m.chave)).toMatchObject({ tpCTe: '5', tomador: { CNPJ: CNPJ_TERCEIRO }, relacionaNfe: true, xml });
    const [p] = pedidos;
    expect(p?.url).toBe('https://homologacao.sefaz.mt.gov.br/cte-ws/services/CTeRecepcaoSimpV4');
    expect(p?.cabecalhos?.['content-type']).toContain('/wsdl/CTeRecepcaoSimpV4/cteRecepcaoSimp');
    const dados = /<cteDadosMsg xmlns="[^"]+">([^<]+)<\/cteDadosMsg>/.exec(String(p?.corpo))?.[1] ?? '';
    expect(await descomprimirGzipBase64(dados)).toBe(xml);

    const q = await cliente.consultar(m.chave, xml);
    if (q.tipo !== 'autorizado') throw new Error(JSON.stringify(q));
    expect(q.valor.digValConfere).toBe(true);
    const daConsulta = q.valor.protocolo?.cteProc ?? '';
    expect(daConsulta).toContain(xml);
    expect(validarRaiz(cteSimpProcElement, daConsulta)).toEqual([]);
  });

  test('envio sem resposta é resolvido pela chave, e o normal com o mesmo número é duplicidade', async () => {
    const { cliente, sim } = cenario(c);
    const xml = await assinar(await simplificadoMontado(), c);
    sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoSimpV4' });
    await expect(cliente.autorizar(xml)).rejects.toThrow();
    const r = await resolverEnvioSemResposta(cliente, xml);
    expect(r.acao).toBe('concluida');
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 204');
    expect(
      codigo(await cliente.autorizar(await assinar(comIde(await montado(cte({ nCT: 20 })), { cCT: '87654321' }), c))),
    ).toBe('recusado 539');
  });

  test('SVC e contingência off-line', async () => {
    const { cliente, sim } = cenario(c);
    sim.definirSvc('MT', true);
    const m = await simplificadoMontado({ contingencia: { tpEmis: '7' } });
    expect(codigo(await cliente.autorizar(await assinar(m, c)))).toBe('autorizado 100');
    expect(sim.cte(m.chave)?.autorizador).toBe('SVC-RS');
    const offline = { tpEmis: '2', dhCont: new Date('2026-12-23T13:00:00Z'), xJust: 'SEFAZ FORA DO AR NA EMISSAO' };
    const o = await simplificadoMontado({ nCT: 21, contingencia: offline });
    const xml = await assinar(o, c);
    expect(xml).toContain('&amp;sign=');
    expect(codigo(await cliente.autorizar(xml))).toBe('autorizado 100');
  });

  test('as recusas próprias do Simplificado', async () => {
    const { cliente, sim } = cenario(c);
    const enviar = async (m: CteSimplificadoMontado): Promise<string> =>
      codigo(await cliente.autorizar(await assinar(m, c)));
    const m = await simplificadoMontado();
    expect(await enviar(com(m, /(<toma>.*?<xNome>)[^<]+/, '$1INDUSTRIA SINTETICA'))).toBe('recusado 938');
    const justificada = com(
      m,
      '</ide>',
      '<dhCont>2026-12-23T09:00:00-04:00</dhCont><xJust>SEFAZ FORA DO AR NA EMISSAO</xJust></ide>',
    );
    expect(await enviar(justificada)).toBe('recusado 939');
    sim.definirSvc('MT', true);
    const substituto = await simplificadoMontado({ substituicao: { chave: chaveDoc(9, '57') } });
    expect(await enviar(comIde(substituto, { tpEmis: '7' }))).toBe('recusado 940');
    expect(await enviar(com(m, /<RNTRC>[^<]+/, '<RNTRC>X'))).toBe('recusado 580');
  });
});

describe('substituição (G048 a G067)', () => {
  const sub = (chave: string, extra: ExtraSimplificado = {}): ExtraSimplificado => ({
    nCT: 60,
    substituicao: { chave },
    ...extra,
  });

  test('depois do desacordo do tomador, e só uma vez', async () => {
    const b = await autorizado();
    expect(await b.enviar(sub(chaveDoc(77, '57')))).toBe('recusado 568');
    expect(await b.enviar(sub(b.chave))).toBe('recusado 739');
    expect(await desacordo(b)).toBe('autorizado 135');
    const semGrupo = (m: CteSimplificadoMontado): CteSimplificadoMontado => com(m, /<infCteSub>.*<\/infCteSub>/, '');
    expect(await b.enviar(sub(b.chave), semGrupo)).toBe('recusado 505');
    expect(await b.enviar(sub(b.chave))).toBe('autorizado 100');
    expect(await b.enviar(sub(b.chave, { nCT: 61 }))).toBe('recusado 570');
    const [substituto] = b.sim.ctes().filter((x) => x.tpCTe === '6');
    expect(substituto?.relacionados).toEqual([b.chave]);
    const original = b.sim.cte(b.chave);
    const cancelar = { chave: b.chave, nProt: original?.nProt ?? '', xJust: 'Emitido com o valor errado' };
    expect(codigo(await b.cliente.cancelar(cancelar))).toBe('recusado 576');
    // O substituto também pode ser substituído.
    await desacordo(b, substituto?.chave);
    expect(await b.enviar(sub(substituto?.chave ?? '', { nCT: 62 }))).toBe('autorizado 100');
  });

  test('o que tem de ser igual ao substituído', async () => {
    const b = await autorizado();
    await desacordo(b);
    const casos: readonly (readonly [ExtraSimplificado, string])[] = [
      [{ emitente: { ...base.emitente, IE: '00130000027' } }, '553'],
      [
        {
          ufFim: 'RJ',
          prestacoes: base.prestacoes.map((p) => ({ ...p, fim: { cMun: '3304557', xMun: 'RIO DE JANEIRO' } })),
        },
        '560',
      ],
      [{ prestacoes: [primeira] }, '734'],
      [{ tomador: { ...base.tomador, papel: 'terceiro' } }, '738'],
      [{ substituicao: { chave: b.chave, alteraTomador: true } }, '742'],
    ];
    for (const [extra, cStat] of casos) expect(await b.enviar(sub(b.chave, extra))).toBe(`recusado ${cStat}`);
    // As mesmas NF-e em outra ordem são as mesmas.
    b.relogio.avancar(3_600_000);
    expect(await b.enviar(sub(b.chave, { prestacoes: [segunda, primeira] }))).toBe('autorizado 100');
  });

  test('CT-e anteriores e tipo de serviço', async () => {
    const anteriores = (n: number, tpServ = '1'): ExtraSimplificado => ({
      tpServ,
      prestacoes: [
        { ...primeira, nfe: undefined, cteAnteriores: [{ chave: chaveDoc(n, '57', { emitente: CNPJ_TERCEIRO }) }] },
      ],
    });
    const b = await autorizado(anteriores(1));
    await desacordo(b);
    expect(await b.enviar(sub(b.chave, anteriores(2)))).toBe('recusado 956');
    expect(await b.enviar(sub(b.chave, anteriores(1, '2')))).toBe('recusado 834');
    expect(await b.enviar(sub(b.chave, anteriores(1)))).toBe('autorizado 100');
  });

  test('o normal e o Simplificado não se substituem, e o Simplificado não é complementado', async () => {
    const b = await autorizado();
    await desacordo(b);
    const normal = async (e: DadosCte): Promise<string> =>
      codigo(await b.cliente.autorizar(await assinar(await montado(e), c)));
    expect(await normal(cte({ nCT: 70, substituicao: { chave: b.chave } }))).toBe('recusado 571');
    const { rodoviario: _r, carga: _c, documentos: _d, ...comuns } = cte({ nCT: 71 });
    const complementar = { ...comuns, complementados: [b.chave] } as DadosCte;
    expect(await normal(complementar)).toBe('recusado 491');
    expect(await normal(cte({ nCT: 72 }))).toBe('autorizado 100');
    const doNormal = b.sim.ctes().find((x) => x.nCT === '72')?.chave ?? '';
    await desacordo(b, doNormal);
    expect(await b.enviar(sub(doNormal))).toBe('recusado 955');
    const cancelado = await b.enviar({ nCT: 73 });
    expect(cancelado).toBe('autorizado 100');
    const outro = b.sim.ctes().find((x) => x.nCT === '73');
    const pedido = { chave: outro?.chave ?? '', nProt: outro?.nProt ?? '', xJust: 'Emitido com o valor errado' };
    expect(codigo(await b.cliente.cancelar(pedido))).toBe('autorizado 135');
    expect(await b.enviar(sub(outro?.chave ?? ''))).toBe('recusado 569');
  });

  test('em até 60 dias', async () => {
    const b = await autorizado();
    await desacordo(b);
    b.relogio.avancar(61 * 86_400_000);
    const m = await montarCteSimplificado(
      simplificado(sub(b.chave, { prestacoes: base.prestacoes })),
      opcoes({}, b.relogio.agora().toISOString()),
    );
    if (!m.ok) throw new Error(JSON.stringify(m.ocorrencias));
    expect(codigo(await b.cliente.autorizar(await assinar(m.valor, c)))).toBe('recusado 563');
  });
});
