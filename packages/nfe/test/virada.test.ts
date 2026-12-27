/**
 * O regime de 01/01 a 28/02/2027 (`regimeDaVirada`) na nota inteira: alíquotas, vItem, vNFTot, pagamento, troco, compra
 * governamental e regras da NT viram juntos, e só no período. Três regimes, NF-e e NFC-e, nas bordas do período.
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
const REGIMES: readonly Regime[] = [undefined, '2026', '2027', 'misto'];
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

const TOTAL = { '2026': '1000.00', '2027': '1105.00', misto: '1000.00' } as const;
const DE_2026 = { p: [0.9, 0.1, 0], vItem: '1000.00', vNF: '1000.00', vNFTot: '1000.00' };
const DE_2027 = { p: [10.4, 0.05, 0.05], vItem: '1105.00', vNF: '1000.00', vNFTot: '1105.00' };
const NO_PERIODO = {
  '2026': { ...DE_2026, recusas: ['1026', '1036', '1037'] },
  '2027': { ...DE_2027, recusas: [] as string[] },
  misto: { ...DE_2026, p: [0.9, 0.05, 0.05], recusas: ['1037'] },
};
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
            ? NO_PERIODO[regime ?? '2026']
            : { ...(onde === 'antes' ? DE_2026 : DE_2027), recusas: undefined };
        expect(resumo(r)).toEqual(esperado);
        expect(r.virada?.regime).toBe(onde === 'dentro' ? (regime ?? '2026') : (undefined as never));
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
    ['2026', '0', [0.9, 0.1, 0]],
    ['misto', '0', [0.9, 0.05, 0.05]],
    ['2027', '39.7', [10.5, 0, 0]],
  ] as const)('em janeiro, regime %s: redutor %s', async (regime, redutor, p) => {
    const r = await montar(compra(redutor), '2027-01-15T10:00:00', regime);
    expect(resumo(r).p).toEqual([...p]);
    expect(resumo(r).vNFTot).toBe(regime === '2027' ? '1063.32' : TOTAL[regime]);
  });

  test('o redutor de um regime não passa no outro', async () => {
    await expect(montar(compra('39.7'), '2027-01-15T10:00:00', '2026')).rejects.toThrow(/ibscbs_redutor_divergente/);
    await expect(montar(compra('0'), '2027-01-15T10:00:00', '2027')).rejects.toThrow(/ibscbs_redutor_divergente/);
  });

  test('a partir de 01/03, os três regimes dão a redistribuição de 2027', async () => {
    for (const regime of REGIMES)
      expect(resumo(await montar(compra('39.7'), '2027-03-01T00:00:00', regime)).p).toEqual([10.5, 0, 0]);
  });
});

test('devolução em janeiro de nota de 2026: segue o regime, e a NT não recusa por alíquota', async () => {
  const devolucao = comIbsCbs('55', {
    finNFe: '4',
    natOp: 'DEVOLUCAO',
    destinatario: DEST_CONTRIBUINTE,
    NFref: [{ refNFe: '35261211222333000181550010000001231123456784' }],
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
  async function pronta(modelo: '55' | '65', regime: RegimeDaVirada, extra: Partial<DadosNfe> = {}): Promise<DadosNfe> {
    const r = await montar(comIbsCbs(modelo), '2027-01-15T10:00:00', regime);
    const grupo = (r.infNFe.det[0] as unknown as { imposto: { IBSCBS: never } }).imposto.IBSCBS;
    const d = comIbsCbs(modelo, extra);
    return { ...d, itens: d.itens.map((i) => ({ ...i, impostos: { ...i.impostos, ibsCbs: { grupo } } })) };
  }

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
    expect(await erro('2027', undefined)).toMatch(
      /ibscbs_regime_divergente.*pCBS 10\.40?0*, pIBSUF 0\.050?0*, pIBSMun 0\.05/,
    );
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
    await expect(janeiro(antiga as never)).rejects.toThrow(/ibscbs_regime_divergente.*nota\.regimeDaVirada/);
    const certa = await janeiro(antiga as never, '2027');
    expect(certa.infNFe.total.vNFTot).toBe('1105.00');
    expect(certa.virada).toEqual({ regime: '2027', recusasPelaNt: [], itensNaoConferidos: [1] });
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [{ tributo: 'CBS', valor: '10.4', motivo: 'teste' }]);
    await expect(janeiro(calculadoraIbsCbs({ aliquotas, regras: false }) as never)).rejects.toThrow(
      /ibscbs_regime_divergente/,
    );
  });

  test('fora do período e na devolução, o grupo pronto não é comparado com o regime', async () => {
    expect(resumo(await montar(await pronta('55', '2026'), '2027-03-01T10:00:00', '2027')).p).toEqual(DE_2026.p);
    const devolucao = await pronta('55', '2026', {
      finNFe: '4',
      natOp: 'DEVOLUCAO',
      destinatario: DEST_CONTRIBUINTE,
      NFref: [{ refNFe: '35261211222333000181550010000001231123456784' }],
      pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
    } as Partial<DadosNfe>);
    const itens = devolucao.itens.map((i) => ({ ...i, produto: { ...i.produto, CFOP: '5202' } }));
    expect(resumo(await montar({ ...devolucao, itens }, '2027-01-15T10:00:00', '2027')).p).toEqual(DE_2026.p);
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

  test('o vIS informado soma no total nos três regimes', async () => {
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
    expect(resumo(r)).toEqual(esperado);
  }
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
    for (const regime of ['2026', '2027', 'misto'] as const)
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

describe('item com Imposto de Importação, nos três regimes', () => {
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
