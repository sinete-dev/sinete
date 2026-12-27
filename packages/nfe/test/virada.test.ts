/**
 * O regime de 01/01 a 28/02/2027 (`regimeDaVirada`) na nota inteira: alíquotas, vItem, vNFTot, pagamento, troco, compra
 * governamental e regras da NT viram juntos, e só no período. Quatro regimes, NF-e e NFC-e, nas bordas do período.
 */
import { describe, expect, test } from 'bun:test';
import type { RegimeDaVirada } from '@sinete/core';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { aliquotasOficiais, comAliquotasInformadas } from '../src/ibs-cbs.ts';
import type { DadosNfe, NfeMontada } from '../src/index.ts';
import { calculadoraIbsCbs, montarNfe } from '../src/index.ts';
import { DEST_CONTRIBUINTE, item, nota, opcoes } from './helpers/nota.ts';
import { LOCAIS, notaRtc, opcoesRtc } from './rtc/helpers.ts';

type Regime = RegimeDaVirada | undefined;
const CHAVE_REF = '35261211222333000181550010000001231123456780';
/** A mesma chave, emitida em outro mês (`AAMM`), com o dígito verificador refeito. */
const chaveDe = (aamm: string): string => {
  const c = `35${aamm}${CHAVE_REF.slice(6, 43)}`;
  const resto = [...c].reduce((s, d, i) => s + Number(d) * (2 + ((42 - i) % 8)), 0) % 11;
  return c + (resto < 2 ? 0 : 11 - resto);
};
const PADRAO = '2027-sem-soma';
const REGIMES: readonly Regime[] = [undefined, '2026', '2027', '2027-sem-soma', 'misto'];
const CLASSIFICACAO = { classificacao: { CST: '000', cClassTrib: '000001', vBC: '1000.00' } };

function comIbsCbs(modelo: '55' | '65', extra: Partial<DadosNfe> = {}): DadosNfe {
  const b = item();
  const { destinatario, ...base } = nota();
  return {
    ...base,
    ...(modelo === '65' ? { modelo } : { destinatario }),
    itens: [
      {
        ...b,
        produto: { ...b.produto, qCom: '1', vUnCom: '1000' },
        impostos: { ...b.impostos, ibsCbs: CLASSIFICACAO },
      },
    ],
    pagamento: { detPag: [{ tPag: '01', vPag: '1200' }] },
    ...extra,
  } as DadosNfe;
}

async function montar(
  dados: DadosNfe,
  quando: string,
  regime: Regime,
  extra: Parameters<typeof opcoes>[0] = {},
): Promise<NfeMontada> {
  const relogio = relogioFixo(`${quando}-03:00`);
  const r = await montarNfe(
    dados,
    opcoes({
      ambiente: 'producao',
      tempo: contextoDeTempo({ emissao: relogio, fatoGerador: relogio }),
      ...(regime === undefined ? {} : { regimeDaVirada: regime }),
      ...extra,
    }),
  );
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

/** Alíquotas, valores e totais da nota de um item de 1.000,00. */
function resumo({ infNFe, virada }: NfeMontada) {
  const { IBSCBS } = (
    infNFe.det[0] as unknown as { imposto: { IBSCBS: { gIBSCBS: Record<string, Record<string, string>> } } }
  ).imposto;
  const g = IBSCBS.gIBSCBS;
  return {
    p: [g.gCBS?.pCBS, g.gIBSUF?.pIBSUF, g.gIBSMun?.pIBSMun].map(Number),
    vItem: infNFe.det[0]?.vItem,
    vNF: infNFe.total.ICMSTot.vNF,
    vNFTot: infNFe.total.vNFTot,
    recusas: virada?.recusasPelaNt.map((r) => r.cStat),
  };
}

/** A nota de um item com o grupo pronto, calculado no regime. */
async function pronta(modelo: '55' | '65', regime: RegimeDaVirada, extra: Partial<DadosNfe> = {}): Promise<DadosNfe> {
  const r = await montar(comIbsCbs(modelo), '2027-01-15T10:00:00', regime);
  const grupo = (r.infNFe.det[0] as unknown as { imposto: { IBSCBS: never } }).imposto.IBSCBS;
  const d = comIbsCbs(modelo, extra);
  return { ...d, itens: d.itens.map((i) => ({ ...i, impostos: { ...i.impostos, ibsCbs: { grupo } } })) };
}

const DE_2026 = { p: [0.9, 0.1, 0], vItem: '1000.00', vNF: '1000.00', vNFTot: '1000.00' };
const DE_2027 = { p: [10.4, 0.05, 0.05], vItem: '1105.00', vNF: '1000.00', vNFTot: '1105.00' };
const NO_PERIODO = {
  '2026': { ...DE_2026, recusas: [] as string[] },
  '2027': { ...DE_2027, recusas: [] as string[] },
  '2027-sem-soma': { ...DE_2026, p: DE_2027.p, recusas: [] as string[] },
  misto: { ...DE_2026, p: [0.9, 0.05, 0.05], recusas: [] as string[] },
};
/** Emitida a partir de 01/03/2027, a NT só aceita as alíquotas de 2027 (v1.62). */
const RECUSAS_EM_MARCO = { '2026': ['1026', '1036', '1037'], '2027': [], '2027-sem-soma': [], misto: ['1037'] };
const QUANDO = [
  ['2026-12-31T23:59:59', 'antes'],
  ['2027-01-01T00:00:00', 'dentro'],
  ['2027-02-28T23:59:59', 'dentro'],
  ['2027-03-01T00:00:00', 'depois'],
] as const;

describe.each(['55', '65'] as const)('modelo %s', (modelo) => {
  for (const [quando, onde] of QUANDO)
    for (const regime of REGIMES)
      test(`${quando}, regime ${regime ?? 'padrão'}`, async () => {
        const r = await montar(comIbsCbs(modelo), quando, regime);
        const esperado =
          onde === 'dentro'
            ? NO_PERIODO[regime ?? PADRAO]
            : { ...(onde === 'antes' ? DE_2026 : DE_2027), recusas: undefined };
        expect(resumo(r)).toEqual(esperado);
        expect(r.virada?.regime).toBe(onde === 'dentro' ? (regime ?? PADRAO) : (undefined as never));
        // Só a NFC-e calcula o troco, contra o mesmo total.
        const troco = (1200 - Number(esperado.vNFTot)).toFixed(2);
        expect(r.infNFe.pag.vTroco).toBe(modelo === '65' ? troco : (undefined as never));
        // Com pagamentoIgualTotal, o pagamento é o vNFTot do regime.
        const igual = await montar(comIbsCbs(modelo), quando, regime, { pagamentoIgualTotal: true });
        expect(igual.infNFe.pag.detPag[0]?.vPag).toBe(esperado.vNFTot as string);
      });
});

describe('compra governamental da União', () => {
  const compra = (pRedutor: string): DadosNfe =>
    comIbsCbs('55', {
      destinatario: DEST_CONTRIBUINTE,
      gCompraGov: { tpEnteGov: '1', pRedutor, tpOperGov: '1' },
    } as Partial<DadosNfe>);

  test.each([
    [undefined, '39.7', [10.4, 0.05, 0.05], '1000.00'],
    ['2026', '0', [0.9, 0.1, 0], '1000.00'],
    ['misto', '0', [0.9, 0.05, 0.05], '1000.00'],
    ['2027', '39.7', [10.4, 0.05, 0.05], '1063.31'],
    ['2027-sem-soma', '39.7', [10.4, 0.05, 0.05], '1000.00'],
  ] as const)('em janeiro, regime %s: redutor %s', async (regime, redutor, p, vNFTot) => {
    const r = await montar(compra(redutor), '2027-01-15T10:00:00', regime);
    expect(resumo(r).p).toEqual([...p]);
    expect(resumo(r).vNFTot).toBe(vNFTot);
  });

  test('o redutor de um regime não passa no outro', async () => {
    await expect(montar(compra('39.7'), '2027-01-15T10:00:00', '2026')).rejects.toThrow(/ibscbs_redutor_divergente/);
    for (const regime of [undefined, '2027', '2027-sem-soma'] as const)
      await expect(montar(compra('0'), '2027-01-15T10:00:00', regime)).rejects.toThrow(/ibscbs_redutor_divergente/);
  });

  // NT 2025.002 v1.62, UB56-20, exceção 6: a soma na CBS da compra da União é da emissão a partir de 01/03/2027.
  test.each([
    ['2027-02-28T23:59:59', [10.4, 0.05, 0.05]],
    ['2027-03-01T00:00:00', [10.5, 0, 0]],
  ] as const)('a soma na CBS começa pela emissão: %s', async (quando, p) => {
    expect(resumo(await montar(compra('39.7'), quando, undefined)).p).toEqual([...p]);
  });

  test.each([
    ['fato de fevereiro emitido em março', '2027-03-10', '2027-02-20', [10.5, 0, 0]],
    ['fato de março emitido em fevereiro', '2027-02-25', '2027-03-05', [10.4, 0.05, 0.05]],
  ] as const)('%s: vale a emissão, como na NT', async (_, emissao, fato, p) => {
    const tempo = contextoDeTempo({
      emissao: relogioFixo(`${emissao}T10:00:00-03:00`),
      fatoGerador: relogioFixo(`${fato}T10:00:00-03:00`),
    });
    const r = await montar(compra('39.7'), `${emissao}T10:00:00`, undefined, { tempo });
    expect(resumo(r).p).toEqual([...p]);
    expect(resumo(r).recusas).toEqual([]);
  });

  test('devolução em março repete as alíquotas da venda, somadas ou não', async () => {
    const base = compra('39.7');
    const devolucao = (mes: string, fatoGerador: string, regime?: RegimeDaVirada): DadosNfe =>
      ({
        ...base,
        finNFe: '4',
        natOp: 'DEVOLUCAO',
        referenciadas: [{ refNFe: chaveDe(mes) }],
        pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
        origemIbsCbs: { fatoGerador, ...(regime === undefined ? {} : { regime }) },
        itens: base.itens.map((i) => ({ ...i, produto: { ...i.produto, CFOP: '5202' } })),
      }) as DadosNfe;
    const p = async (d: DadosNfe) => resumo(await montar(d, '2027-03-20T10:00:00', undefined)).p;
    expect(await p(devolucao('2701', '2027-01-10', PADRAO))).toEqual([10.4, 0.05, 0.05]);
    expect(await p(devolucao('2703', '2027-03-10'))).toEqual([10.5, 0, 0]);
    // Vale a emissão da venda, que a chave traz, e não o fato gerador dela.
    expect(await p(devolucao('2702', '2027-03-05'))).toEqual([10.4, 0.05, 0.05]);
    expect(await p(devolucao('2703', '2027-02-20', PADRAO))).toEqual([10.5, 0, 0]);

    // Vendas dos dois lados da data, uma por item, não cabem na mesma nota.
    const porItem = (...meses: string[]): DadosNfe => {
      const { referenciadas: _, ...d } = devolucao('2702', '2027-03-05');
      const [i] = d.itens;
      if (!i) throw new Error('sem item');
      return { ...d, itens: meses.map((m) => ({ ...i, DFeReferenciado: { chaveAcesso: chaveDe(m) } })) } as DadosNfe;
    };
    await expect(p(porItem('2702', '2703'))).rejects.toThrow(/combinacao_invalida.*uma nota para cada período/);
    expect(await p(porItem('2701', '2702'))).toEqual([10.4, 0.05, 0.05]);
    expect(await p(porItem('2703', '2704'))).toEqual([10.5, 0, 0]);
    // A outro ente a data não muda a alíquota, e a mistura passa.
    const mista = porItem('2702', '2703');
    await p({ ...mista, gCompraGov: { ...mista.gCompraGov, tpEnteGov: '2' } } as DadosNfe);
  });

  test('a partir de 01/03, os quatro regimes dão a redistribuição de 2027', async () => {
    for (const regime of REGIMES)
      expect(resumo(await montar(compra('39.7'), '2027-03-01T00:00:00', regime)).p).toEqual([10.5, 0, 0]);
  });
});

test('devolução em janeiro de nota de 2026: segue o regime, e a NT não recusa por alíquota', async () => {
  const devolucao = comIbsCbs('55', {
    finNFe: '4',
    natOp: 'DEVOLUCAO',
    destinatario: DEST_CONTRIBUINTE,
    referenciadas: [{ refNFe: CHAVE_REF }],
    pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
  } as Partial<DadosNfe>);
  const itens = devolucao.itens.map((i) => ({ ...i, produto: { ...i.produto, CFOP: '5202' } }));
  for (const [regime, esperado] of Object.entries(NO_PERIODO)) {
    const r = await montar({ ...devolucao, itens }, '2027-01-15T10:00:00', regime as RegimeDaVirada);
    expect(resumo(r)).toEqual({ ...esperado, recusas: [] });
  }
});

describe('nota off-line que atravessa a virada', () => {
  const offline = (dhCont: string): DadosNfe =>
    comIbsCbs('65', {
      contingencia: { tpEmis: '9', dhCont: relogioFixo(dhCont).agora(), xJust: 'SEM CONEXAO COM A INTERNET' },
    } as Partial<DadosNfe>);

  test('emitida em 31/12/2026 às 23h59, vale o regime de dezembro, sem aviso', async () => {
    for (const regime of REGIMES) {
      const r = await montar(offline('2026-12-31T23:50:00-03:00'), '2026-12-31T23:59:00', regime);
      expect(resumo(r)).toEqual({ ...DE_2026, recusas: undefined });
    }
  });

  test('emitida em 28/02/2027 às 23h59, guarda o regime escolhido', async () => {
    const r = await montar(offline('2027-02-28T23:50:00-03:00'), '2027-02-28T23:59:00', 'misto');
    expect(resumo(r)).toEqual(NO_PERIODO.misto);
  });
});

describe('grupo pronto e Imposto Seletivo', () => {
  /** Grupo IBSCBS que outro sistema calcularia, tirado de uma nota no regime dado. */
  test('com as alíquotas do regime escolhido, passa e sai como não conferido', async () => {
    for (const [regime, esperado] of Object.entries(NO_PERIODO)) {
      const r = await montar(
        await pronta('65', regime as RegimeDaVirada),
        '2027-01-15T10:00:00',
        regime as RegimeDaVirada,
      );
      expect(resumo(r)).toEqual({ ...esperado, recusas: [] });
      expect(r.virada?.itensNaoConferidos).toEqual([1]);
    }
  });

  test('com as de outro regime, a montagem recusa e diz qual opção trocar', async () => {
    const erro = async (grupo: RegimeDaVirada, regime: Regime): Promise<string> =>
      montar(await pronta('65', grupo), '2027-01-15T10:00:00', regime).then(
        () => 'montou',
        (e: Error) => e.message,
      );
    expect(await erro('2027', '2026')).toMatch(
      /ibscbs_regime_divergente.*pCBS 10\.40?0*, pIBSUF 0\.050?0*, pIBSMun 0\.05/,
    );
    expect(await erro('2026', undefined)).toMatch(/pCBS 0\.90?0*, pIBSUF 0\.1.*regime '2027-sem-soma'/);
    // As alíquotas dos dois regimes de 2027 são as mesmas. Só o total difere, e ele segue a opção.
    expect(await erro('2027', undefined)).toBe('montou');
    expect(await erro('2026', '2027')).toMatch(/pCBS 0\.90?0*, pIBSUF 0\.1/);
    expect(await erro('2027', 'misto')).toMatch(/grupo com pCBS 10\.40?0* numa nota/);
    expect(await erro('misto', '2026')).toMatch(/grupo com pIBSUF 0\.050?0*, pIBSMun 0\.050?0* numa nota/);
  });

  test('calculadora de fora que ignora o regime, ou alíquota informada, também é comparada', async () => {
    const grupo = (
      (await montar(comIbsCbs('65'), '2027-01-15T10:00:00', '2027')).infNFe.det[0] as unknown as {
        imposto: { IBSCBS: never };
      }
    ).imposto.IBSCBS;
    const antiga = { calcular: () => ({ itens: [{ nItem: 1, IBSCBS: grupo }] }) };
    const janeiro = (ibsCbs: never, regime?: RegimeDaVirada): Promise<NfeMontada> =>
      montar(comIbsCbs('65'), '2027-01-15T10:00:00', regime, { ibsCbs });
    await expect(janeiro(antiga as never, '2026')).rejects.toThrow(/ibscbs_regime_divergente.*nota\.regimeDaVirada/);
    expect((await janeiro(antiga as never)).infNFe.total.vNFTot).toBe('1000.00');
    const certa = await janeiro(antiga as never, '2027');
    expect(certa.infNFe.total.vNFTot).toBe('1105.00');
    expect(certa.virada).toEqual({ regime: '2027', recusasPelaNt: [], itensNaoConferidos: [1] });
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [{ tributo: 'CBS', valor: '10.4', motivo: 'teste' }]);
    const informada = calculadoraIbsCbs({ aliquotas, regras: false }) as never;
    await expect(janeiro(informada, '2026')).rejects.toThrow(/ibscbs_regime_divergente/);
  });

  test('fora do período e na devolução, o grupo pronto não é comparado com o regime', async () => {
    expect(resumo(await montar(await pronta('55', '2026'), '2027-03-01T10:00:00', '2027')).p).toEqual(DE_2026.p);
    const devolucao = await pronta('55', '2026', {
      finNFe: '4',
      natOp: 'DEVOLUCAO',
      destinatario: DEST_CONTRIBUINTE,
      referenciadas: [{ refNFe: CHAVE_REF }],
      pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
    } as Partial<DadosNfe>);
    const itens = devolucao.itens.map((i) => ({ ...i, produto: { ...i.produto, CFOP: '5202' } }));
    expect(resumo(await montar({ ...devolucao, itens }, '2027-01-15T10:00:00', '2027')).p).toEqual(DE_2026.p);

    // Sem a origem, o total soma tributos que a compra não cobrou: a nota avisa. Com ela, repete o total da compra.
    for (const [quando, regime] of [
      ['2027-01-15T10:00:00', '2027'],
      ['2027-03-15T10:00:00', undefined],
    ] as const)
      for (const finNFe of ['4', '2'] as const) {
        const d = { ...devolucao, finNFe, itens };
        const sem = await montar(d, quando, regime, { ibsCbsNaBaseDoIcms: false });
        expect(sem.infNFe.total.vNFTot).toBe('1010.00');
        expect(sem.avisos?.map((a) => [a.code, a.itens])).toEqual([['devolucao_sem_origem', [1]]]);
        const origemIbsCbs = { fatoGerador: '2027-01-10', regime: '2026' } as const;
        const com = await montar({ ...d, origemIbsCbs }, quando, regime);
        expect(com.infNFe.total.vNFTot).toBe('1000.00');
        expect(com.avisos).toBeUndefined();
      }
  });

  test('no padrão, a devolução em janeiro da compra de dezembro com o grupo pronto passa e avisa da origem', async () => {
    const devolucao = await pronta('55', '2026', {
      finNFe: '4',
      destinatario: DEST_CONTRIBUINTE,
      referenciadas: [{ refNFe: CHAVE_REF }],
      pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
    } as Partial<DadosNfe>);
    const r = await montar(devolucao, '2027-01-15T10:00:00', undefined);
    expect(resumo(r)).toEqual({ ...DE_2026, recusas: [] });
    expect(r.avisos?.map((a) => a.code)).toEqual(['devolucao_sem_origem']);
  });

  test('a recusa do grupo de outro regime só manda informar a origem na nota que a aceita', async () => {
    const recusa = async (extra: Partial<DadosNfe>, erro: RegExp): Promise<void> => {
      const d = await pronta('55', '2027', { destinatario: DEST_CONTRIBUINTE, ...extra });
      await expect(montar(d, '2027-01-15T10:00:00', '2026')).rejects.toThrow(erro);
    };
    await recusa({ finNFe: '2', referenciadas: [{ refNFe: CHAVE_REF }] }, /ibscbs_regime_divergente.*origemIbsCbs/);
    await recusa({ finNFe: '3' }, /ibscbs_regime_divergente.*escolha em regimeDaVirada/);
    // No regime que soma, a nota que não repete origem também é comparada: o total sairia fora dos dois regimes.
    const ajuste = await pronta('55', '2026', { destinatario: DEST_CONTRIBUINTE, finNFe: '3' });
    await expect(montar(ajuste, '2027-01-15T10:00:00', '2027')).rejects.toThrow(/ibscbs_regime_divergente/);
  });

  test('na monofasia, a forma da CBS do grupo pronto ou da calculadora de fora tem de ser a do regime', async () => {
    const ibs = {
      gMonoPadrao: {
        vBCMono: '6000.00',
        pAliqMonoUF: '0.05',
        vIBSMonoUF: '3.00',
        pAliqMonoMun: '0.05',
        vIBSMonoMun: '3.00',
        vIBSMono: '6.00',
      },
    };
    const adRem = { gMonoPadrao: { qBCMono: '1000.0000', adRemCBS: '0.6531', vCBSMono: '653.10' } };
    const adValorem = { gMonoPadrao: { vBCMono: '6000.00', pAliqMonoCBS: '0.90', vCBSMono: '54.00' } };
    const grupo = (cbs: object, vTotCBSMonoItem: string): never =>
      ({
        CST: '620',
        cClassTrib: '620001',
        gIBSCBSMono: { gIBSMonoAdValorem: ibs, ...cbs, vTotIBSMonoItem: '6.00', vTotCBSMonoItem },
      }) as never;
    const de2027 = grupo({ gCBSMonoAdRem: adRem }, '653.10');
    const de2026 = grupo({ gCBSMonoAdValorem: adValorem }, '54.00');
    const d = comIbsCbs('55');
    const comGrupo = (g: never): DadosNfe => ({
      ...d,
      itens: d.itens.map((i) => ({ ...i, impostos: { ...i.impostos, ibsCbs: { grupo: g } } })),
    });
    const quando = '2027-01-15T10:00:00';
    await expect(montar(comGrupo(de2026), quando, undefined)).rejects.toThrow(/grupo com gCBSMonoAdValorem numa nota/);
    expect((await montar(comGrupo(de2027), quando, undefined)).infNFe.total.vNFTot).toBe('1000.00');
    for (const regime of ['2026', 'misto'] as const) {
      await expect(montar(comGrupo(de2027), quando, regime)).rejects.toThrow(
        /ibscbs_regime_divergente.*grupo com gCBSMonoAdRem numa nota/,
      );
      expect((await montar(comGrupo(de2026), quando, regime)).infNFe.total.vNFTot).toBe('1000.00');
    }
    await expect(montar(comGrupo(de2026), quando, '2027')).rejects.toThrow(/grupo com gCBSMonoAdValorem numa nota/);
    expect((await montar(comGrupo(de2027), quando, '2027')).infNFe.total.vNFTot).toBe('1659.10');
    const deFora = { calcular: () => ({ itens: [{ nItem: 1, IBSCBS: de2027 }] }) } as never;
    await expect(montar(d, quando, '2026', { ibsCbs: deFora })).rejects.toThrow(/itens\[0\]\.impostos\.ibsCbs".*AdRem/);
    // Fora do período, o regime não conta.
    expect((await montar(comGrupo(de2027), '2027-03-01T10:00:00', '2026')).infNFe.total.vNFTot).toBe('1659.10');
  });

  test('na compra do estado com o regime de 2027, o IBS de 0,1% da UF é da redistribuição', async () => {
    const d = await pronta('55', '2027', {
      destinatario: DEST_CONTRIBUINTE,
      gCompraGov: { tpEnteGov: '2', pRedutor: '39.7', tpOperGov: '1' },
    } as Partial<DadosNfe>);
    const itens = d.itens.map((i) => {
      const grupo = structuredClone(i.impostos.ibsCbs?.grupo) as unknown as {
        gIBSCBS: { gIBSUF: { pIBSUF: string }; gIBSMun: { pIBSMun: string } };
      };
      grupo.gIBSCBS.gIBSUF.pIBSUF = '0.1000';
      grupo.gIBSCBS.gIBSMun.pIBSMun = '0.0000';
      return { ...i, impostos: { ...i.impostos, ibsCbs: { grupo } } };
    });
    const r = await montar({ ...d, itens } as unknown as DadosNfe, '2027-01-15T10:00:00', '2027');
    expect(resumo(r).p).toEqual([10.4, 0.1, 0]);
  });

  test('complementar, débito e devolução com o grupo de 2027 num regime que não soma: a montagem recusa', async () => {
    for (const extra of [
      { finNFe: '2' },
      { finNFe: '6', tpNFDebito: '04' },
      { finNFe: '4', pagamento: { detPag: [{ tPag: '90', vPag: '0' }] } },
    ]) {
      const d = await pronta('55', '2027', {
        ...extra,
        destinatario: DEST_CONTRIBUINTE,
        referenciadas: [{ refNFe: CHAVE_REF }],
      } as Partial<DadosNfe>);
      for (const regime of ['2026', 'misto'] as const)
        await expect(montar(d, '2027-01-15T10:00:00', regime)).rejects.toThrow(/ibscbs_regime_divergente/);
    }
  });

  test('devolução e complemento repetem o IBS da origem, de 2026 ou do misto, nos regimes que não somam', async () => {
    for (const origem of ['2026', 'misto'] as const)
      for (const extra of [{ finNFe: '2' }, { finNFe: '4', pagamento: { detPag: [{ tPag: '90', vPag: '0' }] } }]) {
        const d = await pronta('55', origem, {
          ...extra,
          destinatario: DEST_CONTRIBUINTE,
          referenciadas: [{ refNFe: CHAVE_REF }],
        } as Partial<DadosNfe>);
        for (const regime of ['2026', 'misto'] as const)
          expect((await montar(d, '2027-01-15T10:00:00', regime)).infNFe.total.vNFTot).toBe('1000.00');
      }
  });

  test('o vIS informado soma no total nos quatro regimes', async () => {
    const is = { CSTIS: '000', cClassTribIS: '000001', vBCIS: '1000.00', pIS: '10.0000', vIS: '100.00' } as const;
    const d = comIbsCbs('55');
    const itens = d.itens.map((i) => ({ ...i, impostos: { ...i.impostos, is } }));
    for (const [regime, esperado] of Object.entries(NO_PERIODO)) {
      const r = await montar({ ...d, itens } as DadosNfe, '2027-01-15T10:00:00', regime as RegimeDaVirada);
      expect(r.infNFe.total.vNFTot).toBe((Number(esperado.vNFTot) + 100).toFixed(2));
    }
  });
});

test('operação de fevereiro emitida em março: vale o regime, e a recusa da NT sai como aviso', async () => {
  const tempo = contextoDeTempo({
    emissao: relogioFixo('2027-03-01T08:00:00-03:00'),
    fatoGerador: relogioFixo('2027-02-28T22:00:00-03:00'),
  });
  for (const [regime, esperado] of Object.entries(NO_PERIODO)) {
    const r = await montar(comIbsCbs('55'), '2027-03-01T08:00:00', regime as RegimeDaVirada, { tempo });
    expect(resumo(r)).toEqual({ ...esperado, recusas: RECUSAS_EM_MARCO[regime as RegimeDaVirada] });
  }
});

test('nota de fevereiro para operação de março: alíquotas de 2027 nos quatro regimes, sem recusa', async () => {
  const tempo = contextoDeTempo({
    emissao: relogioFixo('2027-02-26T10:00:00-03:00'),
    fatoGerador: relogioFixo('2027-03-01T10:00:00-03:00'),
  });
  for (const regime of REGIMES) {
    expect(resumo(await montar(comIbsCbs('55'), '2027-02-26T10:00:00', regime, { tempo }))).toEqual({
      ...DE_2027,
      recusas: [],
    });
  }
});

test('nota de janeiro ou fevereiro para operação de dezembro: valem as alíquotas de 2026, que a NT aceita até 28/02', async () => {
  const emitida = (dia: string, regime: Regime) => {
    const tempo = contextoDeTempo({
      emissao: relogioFixo(`${dia}T10:00:00-03:00`),
      fatoGerador: relogioFixo('2026-12-31T10:00:00-03:00'),
    });
    return montar(comIbsCbs('55'), `${dia}T10:00:00`, regime, { tempo });
  };
  for (const regime of REGIMES)
    for (const dia of ['2027-01-02', '2027-02-28'])
      expect(resumo(await emitida(dia, regime))).toEqual({ ...DE_2026, recusas: [] });
  // Em março, a NT só aceita as de 2027.
  await expect(emitida('2027-03-01', undefined)).rejects.toThrow(/UB18-10/);
});

test('regime que mantém a CBS de 2026: a nota de janeiro avisa que o comunicado pede as alíquotas de 2027', async () => {
  const codigos = async (quando: string, regime: Regime, extra: Partial<DadosNfe> = {}) =>
    (await montar(comIbsCbs('55', extra), quando, regime, { ibsCbsNaBaseDoIcms: false })).avisos?.map((a) => a.code);
  for (const quando of ['2027-01-01T00:00:00', '2027-02-28T23:59:59']) {
    for (const regime of ['2026', 'misto'] as const)
      expect(await codigos(quando, regime)).toEqual(['regime_fora_do_comunicado']);
    for (const regime of [undefined, '2027', '2027-sem-soma'] as const)
      expect(await codigos(quando, regime)).toBeUndefined();
  }
  for (const quando of ['2026-12-31T23:59:59', '2027-03-01T00:00:00'])
    expect(await codigos(quando, '2026')).toBeUndefined();
  // A devolução repete a origem, em que a alíquota de 2026 pode ser a certa.
  const devolucao = {
    finNFe: '4',
    destinatario: DEST_CONTRIBUINTE,
    referenciadas: [{ refNFe: CHAVE_REF }],
    pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
    origemIbsCbs: { fatoGerador: '2027-01-02', regime: '2026' },
  } as Partial<DadosNfe>;
  expect(await codigos('2027-01-15T10:00:00', '2026', devolucao)).toBeUndefined();
  const r = await montar(comIbsCbs('65'), '2027-01-15T10:00:00', 'misto');
  expect(r.avisos?.[0]?.mensagem).toMatch(/^regimeDaVirada 'misto' .*10,4%.*'2027-sem-soma'/);
  // O item sem CBS destacada (não tributado) sai igual em qualquer regime: não entra na lista, e sozinho não avisa.
  const [tributado] = comIbsCbs('55').itens;
  if (!tributado) throw new Error('sem item');
  const semTributo = { classificacao: { CST: '410', cClassTrib: '410001', vBC: '1000.00' } };
  const naoTributado = { ...tributado, impostos: { ...tributado.impostos, ibsCbs: semTributo } };
  const pagamento = { detPag: [{ tPag: '01', vPag: '2000' }] };
  const mista = await montar(
    comIbsCbs('55', { itens: [naoTributado, tributado], pagamento } as Partial<DadosNfe>),
    '2027-01-15T10:00:00',
    '2026',
  );
  expect(mista.avisos?.map((a) => [a.code, a.itens])).toEqual([['regime_fora_do_comunicado', [2]]]);
  expect(await codigos('2027-01-15T10:00:00', '2026', { itens: [naoTributado] })).toBeUndefined();
});

describe('devolução e retorno seguem a nota de origem (origemIbsCbs)', () => {
  const SEM_PAGAMENTO = { detPag: [{ tPag: '90', vPag: '0' }] };
  const DEVOLUCAO = { finNFe: '4', pagamento: SEM_PAGAMENTO };
  const RETORNO_TOTAL = { finNFe: '5', tpNFCredito: '03', pagamento: SEM_PAGAMENTO };
  const RETORNO_PARCIAL = { finNFe: '5', tpNFCredito: '06', pagamento: SEM_PAGAMENTO };
  const TODOS = ['2026', '2027', '2027-sem-soma', 'misto'] as const;
  const devolver = (de: object, origemIbsCbs?: DadosNfe['origemIbsCbs']): DadosNfe =>
    comIbsCbs('55', {
      ...de,
      destinatario: DEST_CONTRIBUINTE,
      referenciadas: [{ refNFe: CHAVE_REF }],
      ...(origemIbsCbs ? { origemIbsCbs } : {}),
    } as Partial<DadosNfe>);
  const semRecusa = (r: RegimeDaVirada): object => ({ ...NO_PERIODO[r], recusas: [] });

  for (const [nome, tipo] of Object.entries({ DEVOLUCAO, RETORNO_TOTAL, RETORNO_PARCIAL }))
    test(`${nome}: origem em cada regime, emitida em cada regime, em janeiro e em março`, async () => {
      for (const origem of TODOS)
        for (const emitente of TODOS) {
          const d = devolver(tipo, { fatoGerador: '2027-01-10', regime: origem });
          const janeiro = await montar(d, '2027-01-20T10:00:00', emitente);
          expect(resumo(janeiro)).toEqual(semRecusa(origem) as never);
          expect(janeiro.virada?.regime).toBe(origem);
          expect(resumo(await montar(d, '2027-03-15T10:00:00', emitente))).toEqual(semRecusa(origem) as never);
        }
    });

  test('devolução parcial: as alíquotas da origem sobre a parte devolvida', async () => {
    const d = devolver(DEVOLUCAO, { fatoGerador: '2027-01-10', regime: '2027' });
    const itens = d.itens.map((i) => ({
      ...i,
      produto: { ...i.produto, qCom: '0.4' },
      impostos: { ...i.impostos, ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '400.00' } } },
    }));
    const r = await montar({ ...d, itens } as DadosNfe, '2027-01-20T10:00:00', '2026');
    expect(resumo(r)).toEqual({ p: [10.4, 0.05, 0.05], vItem: '442.00', vNF: '400.00', vNFTot: '442.00', recusas: [] });
  });

  test('grupo pronto da origem: passa com as alíquotas dela e é recusado com outras', async () => {
    for (const regime of TODOS) {
      const base = await pronta('55', regime, {
        ...DEVOLUCAO,
        destinatario: DEST_CONTRIBUINTE,
        referenciadas: [{ refNFe: CHAVE_REF }],
      } as Partial<DadosNfe>);
      for (const outro of TODOS) {
        const d = { ...base, origemIbsCbs: { fatoGerador: '2027-01-10', regime: outro } } as DadosNfe;
        const r = montar(d, '2027-01-20T10:00:00', '2026');
        // Os dois regimes de 2027 têm as mesmas alíquotas, e o total é o do regime informado na origem.
        if (`${NO_PERIODO[outro].p}` === `${NO_PERIODO[regime].p}`)
          expect((await r).infNFe.total.vNFTot).toBe(NO_PERIODO[outro].vNFTot);
        else await expect(r).rejects.toThrow(/ibscbs_regime_divergente/);
      }
    }
  });

  test('origem de dezembro ou de março: a data basta, e o regime de quem emite não conta', async () => {
    for (const emitente of TODOS) {
      const dezembro = devolver(DEVOLUCAO, { fatoGerador: '2026-12-10' });
      expect(resumo(await montar(dezembro, '2027-01-20T10:00:00', emitente))).toEqual({ ...DE_2026, recusas: [] });
      const marco = await montar(devolver(DEVOLUCAO, { fatoGerador: '2027-03-02' }), '2027-03-15T10:00:00', emitente);
      // Complemento de 27/02 da nota emitida em 26/02 para entrega em 01/03: a origem é posterior à emissão.
      const complemento = devolver({ finNFe: '2' }, { fatoGerador: '2027-03-01' });
      expect((await montar(complemento, '2027-02-27T10:00:00', emitente)).xml).toContain('<pCBS>10.4');
      expect(resumo(marco)).toEqual({ ...DE_2027, recusas: undefined });
    }
  });

  test('sem a origem, a devolução calculada avisa; com ela, em venda ou antes de 2027, não', async () => {
    const codigos = async (d: DadosNfe, quando: string): Promise<unknown> =>
      (await montar(d, quando, '2026', { ibsCbsNaBaseDoIcms: false })).avisos?.map((a) => [a.code, a.itens]);
    const avisa = [['devolucao_sem_origem', [1]]];
    for (const tipo of [DEVOLUCAO, RETORNO_TOTAL, RETORNO_PARCIAL])
      for (const quando of ['2027-01-20T10:00:00', '2027-03-15T10:00:00'])
        expect(await codigos(devolver(tipo), quando)).toEqual(avisa);
    expect(await codigos(devolver(DEVOLUCAO, { fatoGerador: '2026-12-10' }), '2027-03-15T10:00:00')).toBeUndefined();
    expect(await codigos(comIbsCbs('55'), '2027-03-20T10:00:00')).toBeUndefined();
    expect(await codigos(devolver(DEVOLUCAO), '2026-12-20T10:00:00')).toBeUndefined();
  });

  test('sem a origem, complemento, multa e juros e redução calculados avisam, cada um com o seu texto', async () => {
    const de = (extra: object, origem?: DadosNfe['origemIbsCbs']): DadosNfe =>
      devolver({ ...extra, pagamento: SEM_PAGAMENTO }, origem);
    for (const [extra, texto] of [
      [{ finNFe: '2' }, /^complemento sem .*2027-03-15, e podem não ser as dela; .*origemIbsCbs$/],
      [{ finNFe: '5', tpNFCredito: '01' }, /^nota de multa e juros sem /],
      [{ finNFe: '5', tpNFCredito: '04' }, /^redução de valores sem /],
      [{ finNFe: '6', tpNFDebito: '04' }, /^nota de multa e juros sem /],
    ] as const) {
      const opcoes = { ibsCbsNaBaseDoIcms: false };
      const r = await montar(de(extra), '2027-03-15T10:00:00', undefined, opcoes);
      expect(r.avisos?.map((a) => [a.code, a.itens])).toEqual([['devolucao_sem_origem', [1]]]);
      expect(r.avisos?.[0]?.mensagem).toMatch(texto);
      // O erro que o aviso evita: a venda de janeiro saiu com 0,9% fora do total, e esta nota sai com 10,4% somados.
      expect(resumo(r).p).toEqual(DE_2027.p);
      const origem = { fatoGerador: '2027-01-10', regime: '2026' } as const;
      const com = await montar(de(extra, origem), '2027-03-15T10:00:00', undefined, opcoes);
      expect(com.avisos).toBeUndefined();
      expect(resumo(com).p).toEqual(DE_2026.p);
      expect((await montar(de(extra), '2026-12-20T10:00:00', undefined, opcoes)).avisos).toBeUndefined();
    }
  });

  test('item não tributado não avisa: não há alíquota da origem a repetir', async () => {
    for (const tipo of [DEVOLUCAO, { finNFe: '2' }]) {
      const d = devolver(tipo);
      const ibsCbs = { classificacao: { CST: '410', cClassTrib: '410001', vBC: '1000.00' } };
      const itens = d.itens.map((i) => ({ ...i, impostos: { ...i.impostos, ibsCbs } }));
      const r = await montar({ ...d, itens } as DadosNfe, '2027-03-15T10:00:00', undefined);
      expect(r.avisos).toBeUndefined();
    }
  });

  test('origem incompleta, inválida ou em nota que não a usa: ocorrência no campo', async () => {
    const recusa = async (d: DadosNfe, erro: RegExp): Promise<void> =>
      expect(montar(d, '2027-01-20T10:00:00', '2026')).rejects.toThrow(erro);
    await recusa(devolver(DEVOLUCAO, { fatoGerador: '2027-01-10' }), /origemIbsCbs\.regime.*campo_obrigatorio/);
    await recusa(devolver(DEVOLUCAO, { fatoGerador: '2027-02-30', regime: '2026' }), /origemIbsCbs\.fatoGerador/);
    await recusa(devolver(DEVOLUCAO, { fatoGerador: '10/01/2027', regime: '2026' }), /origemIbsCbs\.fatoGerador/);
    await recusa(devolver(DEVOLUCAO, { fatoGerador: '2027-01-10', regime: '2025' as never }), /origemIbsCbs\.regime/);
    await recusa(
      comIbsCbs('55', { origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2026' } }),
      /origemIbsCbs".*combinacao_invalida/,
    );
  });
});

test('nota sem IBS e CBS não ganha o campo virada, e regime inválido é erro de configuração', async () => {
  const r = await montar(nota(), '2027-01-15T10:00:00', '2026');
  expect(r.virada).toBeUndefined();
  await expect(montar(nota(), '2027-01-15T10:00:00', '2025' as never)).rejects.toThrow(/regimeDaVirada inválido/);
});

describe('as noites da virada no Amazonas (-04:00): vale o dia do dhEmi', () => {
  // [instante, regime vigente no dia do dhEmi]
  const NOITES = [
    ['2026-12-31T23:30:00-04:00', 'antes'],
    ['2027-01-01T00:00:00-04:00', 'dentro'],
    ['2027-02-28T23:30:00-04:00', 'dentro'],
    ['2027-03-01T00:00:00-04:00', 'depois'],
  ] as const;
  for (const [quando, onde] of NOITES)
    for (const regime of ['2026', '2027', '2027-sem-soma', 'misto'] as const)
      test(`${quando}, regime ${regime}`, async () => {
        const relogio = relogioFixo(quando);
        const r = await montarNfe(notaRtc(LOCAIS.AM, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]), {
          ...opcoesRtc(relogio),
          ambiente: 'producao',
          regimeDaVirada: regime,
        });
        if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
        expect(r.valor.dhEmi).toBe(quando);
        // Alíquotas, vItem e vNFTot saem do mesmo dia, e as recusas pela NT só existem de 01/01 a 28/02.
        expect(resumo(r.valor)).toMatchObject(
          onde === 'dentro'
            ? NO_PERIODO[regime]
            : { ...(onde === 'antes' ? DE_2026 : DE_2027), recusas: undefined as never },
        );
      });
});

describe('com o relógio já no dia seguinte em Brasília, vale o dia do dhEmi no fuso da nota (-04:00)', () => {
  const AM = { deslocamentoMin: -240, ibsCbsNaBaseDoIcms: false };

  // `montar` recebe a hora de Brasília: 00:30 lá são 23:30 do dia anterior no Amazonas.
  test.each([
    ['2027-01-01T00:30:00', '2026-12-31T23:30:00-04:00', undefined],
    ['2027-01-01T01:00:00', '2027-01-01T00:00:00-04:00', ['devolucao_sem_origem']],
  ] as const)('o aviso da devolução sem a origem, às %s', async (quando, dhEmi, codigos) => {
    const devolucao = comIbsCbs('55', {
      finNFe: '4',
      destinatario: DEST_CONTRIBUINTE,
      referenciadas: [{ refNFe: CHAVE_REF }],
      pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
    } as Partial<DadosNfe>);
    const r = await montar(devolucao, quando, '2026', AM);
    expect(r.dhEmi).toBe(dhEmi);
    expect(r.avisos?.map((a) => a.code)).toEqual(codigos as never);
  });

  test('a nota emitida na última noite do período para uma entrega em março diz o regime', async () => {
    const tempo = (emissao: string) =>
      contextoDeTempo({
        emissao: relogioFixo(`${emissao}-03:00`),
        fatoGerador: relogioFixo('2027-03-05T10:00:00-03:00'),
      });
    const [NOITE, MANHA] = ['2027-03-01T00:30:00', '2027-03-01T01:00:00'];
    const noite = await montar(comIbsCbs('55'), NOITE, '2026', { ...AM, tempo: tempo(NOITE) });
    expect(noite.dhEmi).toBe('2027-02-28T23:30:00-04:00');
    expect(resumo(noite)).toEqual({ ...DE_2027, recusas: [] });
    expect(noite.virada?.regime).toBe('2026');
    const manha = await montar(comIbsCbs('55'), MANHA, '2026', { ...AM, tempo: tempo(MANHA) });
    expect(resumo(manha)).toEqual({ ...DE_2027, recusas: undefined });
  });
});

describe('item com Imposto de Importação, nos quatro regimes', () => {
  const DPI = '202612345678907';
  const comII = (nDPI?: string): DadosNfe => {
    const dados = comIbsCbs('55', { destinatario: DEST_CONTRIBUINTE } as Partial<DadosNfe>);
    return {
      ...dados,
      itens: dados.itens.map((it) => ({
        ...it,
        ...(nDPI === undefined ? {} : { produto: { ...it.produto, nDPI } }),
        impostos: { ...it.impostos, ii: { vBC: '1000.00', vDespAdu: '0', vII: '30.00', vIOF: '0' } },
      })),
    };
  };
  test.each([
    ['2026', '1030.00'],
    ['misto', '1030.00'],
    ['2027', '1135.00'],
  ] as const)('regime %s: o vNFTot leva o II, e só o vNF muda com a DPI', async (regime, comImposto) => {
    const de = async (nDPI?: string) => {
      const { infNFe } = await montar(comII(nDPI), '2027-01-15T10:00:00', regime);
      const { vII, vNF } = infNFe.total.ICMSTot;
      return { vII, vNF, vItem: infNFe.det[0]?.vItem, vNFTot: infNFe.total.vNFTot };
    };
    expect(await de()).toEqual({ vII: '30.00', vNF: '1030.00', vItem: comImposto, vNFTot: comImposto });
    // Internação da Zona Franca (W11-10 e W16-10): o II fica no item, no vItem e no vNFTot, e sai do vII e do vNF.
    expect(await de(DPI)).toEqual({ vII: '0.00', vNF: '1000.00', vItem: comImposto, vNFTot: comImposto });
  });
});
