import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { aliquotasOficiais, comAliquotasInformadas } from '@sinete/ibs-cbs/aliquotas';
import { calcularEm } from '@sinete/ibs-cbs/calcular';
import { datasetEmbarcado } from '@sinete/ibs-cbs-dados/embarcado';
import { completarIe } from '@sinete/validators';
import tabela from '../src/data/ibs-cbs.json' with { type: 'json' };
import type { DadosCte, Emitente, IbsCbs, MontarCteOpcoes } from '../src/index.ts';
import { montarCte, rotuloDoCaminho } from '../src/index.ts';
import type { ExtraCte } from './helpers/cte.ts';
import { CNPJ_EMIT, CPF_2, cte, destinatario, EXTERIOR, opcoes } from './helpers/cte.ts';
import { osMontado, pessoas } from './helpers/os.ts';
import { montado } from './helpers/sim.ts';

const INTEGRAL: IbsCbs = { CST: '000', cClassTrib: '000001', vBC: '1000.00' };
const IBS = { pIBSSN: '1.5' };
const CBS = { pCBSSN: '0.123', vCBSSN: '5.23' };

type Regime = Pick<Emitente, 'CRT' | 'tpRegimeIBSCBS'>;
function com(ibsCbs: IbsCbs | undefined, regime: Regime = { CRT: '3' }, extra: ExtraCte = {}): DadosCte {
  const b = cte();
  return cte({
    emitente: { ...b.emitente, ...regime } as Emitente,
    impostos: { ...b.impostos, ...(ibsCbs === undefined ? {} : { ibsCbs }) },
    ...extra,
  });
}

/** Caminho e rejeição, ou o código, de cada ocorrência. */
async function achados(e: DadosCte, o: MontarCteOpcoes = opcoes()): Promise<string[]> {
  const r = await montarCte(e, o);
  if (r.ok) return [];
  for (const i of r.ocorrencias) expect(rotuloDoCaminho(i.caminho)).not.toBe('Dados do CT-e');
  return r.ocorrencias.map((i) => `${i.caminho} ${/rejeição (\d{3,4})\)$/.exec(i.mensagem)?.[1] ?? i.code}`);
}

const imp = async (e: DadosCte, o: Partial<MontarCteOpcoes> = {}): Promise<unknown> => (await montado(e, o)).infCte.imp;

describe('regime normal', () => {
  test('alíquotas de 2026, com o total do documento sem o IBS e a CBS', async () => {
    const m = await montado(com(INTEGRAL));
    expect(m.infCte.imp.IBSCBS).toEqual({
      CST: '000',
      cClassTrib: '000001',
      gIBSCBS: {
        vBC: '1000.00',
        gIBSUF: { pIBSUF: '0.10', vIBSUF: '1.00' },
        gIBSMun: { pIBSMun: '0.00', vIBSMun: '0.00' },
        vIBS: '1.00',
        gCBS: { pCBS: '0.90', vCBS: '9.00' },
      },
    });
    expect(m.infCte.imp.vTotDFe).toBe('4250.50');
    expect(m.infCte.vPrest.vRec).toBe('4250.50');
  });

  test('até 28/02/2027 o total leva o IBS e a CBS, e o valor a receber fica no preço do serviço', async () => {
    const em = (iso: string): Partial<MontarCteOpcoes> => ({
      tempo: contextoDeTempo({ emissao: relogioFixo(iso) }),
    });
    const valores = async (iso: string, e: DadosCte): Promise<(string | undefined)[]> => {
      const { vPrest, imp } = (await montado(e, em(iso))).infCte;
      return [vPrest.vRec, imp.vTotDFe];
    };
    const e = com(INTEGRAL);
    expect(await valores('2026-12-31T10:00:00-04:00', e)).toEqual(['4250.50', '4250.50']);
    expect(await valores('2027-01-01T00:00:00-04:00', e)).toEqual(['4250.50', '4355.50']);
    expect(await valores('2027-02-28T23:59:59-04:00', e)).toEqual(['4250.50', '4355.50']);
    expect(await valores('2027-03-01T00:00:00-04:00', e)).toEqual(['4355.50', '4355.50']);
    expect((await montado(e, em('2027-01-15T10:00:00-04:00'))).infCte.imp.IBSCBS?.gIBSCBS).toMatchObject({
      gIBSUF: { pIBSUF: '0.05', vIBSUF: '0.50' },
      gIBSMun: { pIBSMun: '0.05', vIBSMun: '0.50' },
      gCBS: { pCBS: '10.40', vCBS: '104.00' },
    });
    const informado = { ...e, prestacao: { vTPrest: '4250.50', vRec: '4355.50' } };
    expect(await valores('2027-01-15T10:00:00-04:00', informado)).toEqual(['4355.50', '4355.50']);
  });

  test('a partir de 2027 o total e o valor a receber levam o IBS e a CBS', async () => {
    const em = '2029-03-10T10:00:00-04:00';
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [
      { tributo: 'IBSUF', valor: '0.05', motivo: 'teste' },
      { tributo: 'IBSMun', valor: '0.05', motivo: 'teste' },
      { tributo: 'CBS', valor: '8.5', motivo: 'teste' },
    ]);
    const e = com(INTEGRAL, { CRT: '3' }, { documentos: { outros: [{ tpDoc: '00', nDoc: '1' }] } });
    const o = { tempo: contextoDeTempo({ emissao: relogioFixo(em) }), ibsCbs: { aliquotas } };
    const m = await montado(e, o);
    expect(m.infCte.imp.vTotDFe).toBe('4336.50');
    expect(m.infCte.vPrest.vRec).toBe('4336.50');
    const vRec = (v: string): DadosCte => ({ ...e, prestacao: { vTPrest: '4250.50', vRec: v } });
    expect((await montado(vRec('4336.50'), o)).infCte.vPrest.vRec).toBe('4336.50');
    expect(await achados(vRec('4336.51'), opcoes(o))).toEqual(['prestacao.vRec 531']);
    // Com o IBS e a CBS errados o total é desconhecido, e o valor a receber não é acusado.
    for (const [troca, esperado] of [
      [{ ...INTEGRAL, cClassTrib: '999999' }, 'impostos.ibsCbs 312'],
      [{ CST: '000', cClassTrib: '000001' }, 'impostos.ibsCbs.vBC 315'],
    ] as const) {
      const errado = { ...vRec('4336.50'), impostos: { ...e.impostos, ibsCbs: troca } };
      expect(await achados(errado, opcoes(o))).toEqual([esperado]);
    }
    // A inscrição na Suframa não muda valor nenhum: o total segue conhecido.
    const inscricao = { ...vRec('4336.51'), emitente: { ...e.emitente, ISUFEmit: '123456788' } as Emitente };
    expect(await achados(inscricao, opcoes(o))).toEqual([
      'emitente.ISUFEmit 1016',
      'emitente.ISUFEmit 1015',
      'prestacao.vRec 531',
    ]);
  });

  test('redução, sem alíquota, estorno e doação', async () => {
    const reduzida = await imp(com({ CST: '200', cClassTrib: '200001', vBC: '1000' }));
    expect(reduzida).toMatchObject({
      IBSCBS: { gIBSCBS: { gCBS: { gRed: { pRedAliq: '100.00', pAliqEfet: '0.00' } } } },
    });
    const exportacao = await montado(com({ CST: '410', cClassTrib: '410004' }));
    expect(exportacao.infCte.imp.IBSCBS).toEqual({ CST: '410', cClassTrib: '410004' });
    const gEstornoCred = { vIBSEstCred: '1', vCBSEstCred: '2.5' };
    expect(await imp(com({ CST: '410', cClassTrib: '410026', indDoacao: '1', gEstornoCred }))).toMatchObject({
      IBSCBS: { indDoacao: '1', gEstornoCred: { vIBSEstCred: '1.00', vCBSEstCred: '2.50' } },
    });
  });

  test('o que a SEFAZ recusa sai como ocorrência', async () => {
    const casos: [IbsCbs, string[]][] = [
      [{ ...INTEGRAL, CST: '999' }, ['impostos.ibsCbs 311']],
      [{ ...INTEGRAL, cClassTrib: '999999' }, ['impostos.ibsCbs 312']],
      [{ ...INTEGRAL, CST: '200' }, ['impostos.ibsCbs 313']],
      [{ CST: '200', cClassTrib: '200003', vBC: '1' }, ['impostos.ibsCbs 388']],
      [{ CST: '410', cClassTrib: '410004', vBC: '1' }, ['impostos.ibsCbs.vBC 314']],
      [{ CST: '000', cClassTrib: '000001' }, ['impostos.ibsCbs.vBC 315']],
      [{ ...INTEGRAL, vBC: '1.234' }, ['impostos.ibsCbs.vBC decimal_invalido']],
      [{ CST: '410', cClassTrib: '410004', indDoacao: '1' }, ['impostos.ibsCbs.indDoacao 1056']],
      [{ CST: '410', cClassTrib: '410003' }, ['impostos.ibsCbs.indDoacao 1057']],
      [{ CST: '410', cClassTrib: '410026', indDoacao: '1' }, ['impostos.ibsCbs 304']],
      [{ ...INTEGRAL, gTribSN: { gCBSSN: CBS } }, ['impostos.ibsCbs.gTribSN.gCBSSN 1102']],
    ];
    for (const [ib, esperado] of casos) expect(await achados(com(ib))).toEqual(esperado);
    const proprio = destinatario({ CNPJ: CNPJ_EMIT } as never);
    expect(await achados(com({ ...INTEGRAL, indDoacao: '1' }, { CRT: '3' }, { destinatario: proprio }))).toContain(
      'impostos.ibsCbs.indDoacao 1055',
    );
  });

  test('alíquota que o sinete não conhece é falta de dado, e não zero', async () => {
    const tempo = contextoDeTempo({ emissao: relogioFixo('2033-03-10T10:00:00-04:00') });
    const r = await montarCte(com(INTEGRAL), opcoes({ tempo }));
    if (r.ok) throw new Error('montou sem alíquota');
    const o = r.ocorrencias.find((i) => i.caminho === 'impostos.ibsCbs');
    expect(o).toMatchObject({ code: 'aliquota_desconhecida', origem: 'montagem' });
    // O optante do Simples sem regime regular não leva alíquota oficial nenhuma.
    const gTribSN = { gIBSSN: { pIBSSN: '1.5' }, gCBSSN: { pCBSSN: '0.123' } };
    const documentos = { outros: [{ tpDoc: '00', nDoc: '1' }] } as const;
    const simples = com({ CST: '000', cClassTrib: '000001', gTribSN }, { CRT: '1' }, { documentos });
    expect((await montado(simples, { tempo })).infCte.imp.vTotDFe).toBe('4250.50');
  });

  test('o local da operação é o fim da prestação; no exterior, o início', async () => {
    const vistos: string[] = [];
    const oficiais = aliquotasOficiais();
    const aliquotas = {
      ...oficiais,
      nominal: (data: string, local: Parameters<typeof oficiais.nominal>[1]) => {
        vistos.push(`${local?.uf} ${local?.cMun}`);
        return oficiais.nominal(data, local);
      },
    };
    await montado(com(INTEGRAL), { ibsCbs: { aliquotas } });
    const fim = { cMun: '9999999', xMun: 'EXTERIOR', UF: 'EX' } as const;
    const dest = destinatario({ CNPJ: undefined, IE: undefined, exterior: true, endereco: EXTERIOR } as never);
    const paraFora = com(INTEGRAL, { CRT: '3' }, { fim, CFOP: '7358', destinatario: dest });
    await montarCte(paraFora, opcoes({ ibsCbs: { aliquotas } }));
    expect([...new Set(vistos)]).toEqual(['SP 3550308', 'MT 5103403']);
  });
});

describe('CBS zero em área incentivada (NT 2026.002)', () => {
  const lugar = (UF: 'AM' | 'RR' | 'AC', cMun: string, xMun: string) => ({ UF, cMun, xMun });
  const MANAUS = lugar('AM', '1302603', 'MANAUS');
  const ITACOATIARA = lugar('AM', '1301902', 'ITACOATIARA');
  const TABATINGA = lugar('AM', '1304062', 'TABATINGA');
  const AREA: IbsCbs = { ...INTEGRAL, areaIncentivada: true };
  type Lugar = ReturnType<typeof lugar>;
  /** Prestação entre `inicio` e `fim`, com o emitente e o tomador, o destinatário, onde se disser. */
  function naArea(inicio: Lugar, fim: Lugar, emit: Lugar = inicio, toma: Lugar = fim, extra: ExtraCte = {}): DadosCte {
    const { emitente } = cte();
    const IE = completarIe('049999990', emit.UF);
    const d = destinatario();
    return com(AREA, { CRT: '3' }, {
      CFOP: inicio.UF === fim.UF ? '5352' : '6352',
      inicio,
      fim,
      emitente: { ...emitente, CRT: '3', IE, ISUFEmit: '12345679', endereco: { ...emitente.endereco, ...emit } },
      destinatario: { ...d, IE: completarIe('048888880', toma.UF), endereco: { ...d.endereco, ...toma } },
      ...extra,
    } as ExtraCte);
  }

  test('zera a CBS e informa a que valeria fora da área', async () => {
    const m = await montado(naArea(MANAUS, ITACOATIARA));
    expect(m.infCte.emit.ISUFEmit).toBe('12345679');
    expect(m.infCte.imp.IBSCBS?.gIBSCBS?.gCBS).toEqual({
      pCBS: '0.00',
      gALCZFMCBS: { pAliqEfetRegCBS: '0.90', vTribRegCBS: '9.00' },
      vCBS: '0.00',
    });
  });

  test('todos na mesma área, com a inscrição do emitente', async () => {
    const area = 'impostos.ibsCbs.areaIncentivada 1022';
    expect(await achados(naArea(MANAUS, TABATINGA))).toEqual([area]);
    expect(await achados(naArea(MANAUS, MANAUS, TABATINGA))).toEqual([area]);
    expect(await achados(naArea(MANAUS, MANAUS, MANAUS, TABATINGA))).toEqual([area]);
    const { emitente } = naArea(MANAUS, MANAUS);
    const semInscricao = { ...emitente, ISUFEmit: undefined } as unknown as Emitente;
    expect(await achados(naArea(MANAUS, MANAUS, MANAUS, MANAUS, { emitente: semInscricao }))).toEqual([
      'emitente.ISUFEmit 1021',
    ]);
  });

  test('o tomador pessoa física pode ser de fora', async () => {
    const { CNPJ: _, IE: __, ...pessoa } = destinatario() as unknown as Record<string, unknown>;
    const extra = { destinatario: { ...pessoa, CPF: CPF_2 }, tomador: { papel: 'destinatario', indIEToma: '9' } };
    expect(await achados(naArea(MANAUS, MANAUS, MANAUS, MANAUS, extra as never))).toEqual([]);
  });

  test('o dígito da inscrição do emitente, com 8 ou 9 posições', async () => {
    const com = (ISUFEmit: string) => {
      const { emitente } = naArea(MANAUS, MANAUS);
      return achados(naArea(MANAUS, MANAUS, MANAUS, MANAUS, { emitente: { ...emitente, ISUFEmit } as Emitente }));
    };
    // O exemplo do MOC da NF-e (8.4.3), as 8 posições sem o zero à esquerda, e os restos 0 e 1, que dão dígito 0.
    for (const boa of ['123456789', '012345679', '12345679', '200001000', '200001060']) {
      expect([boa, await com(boa)]).toEqual([boa, []]);
    }
    for (const ruim of ['123456788', '12345678', '200001001', '1234567AB']) {
      expect([ruim, await com(ruim)]).toEqual([ruim, ['emitente.ISUFEmit 1016']]);
    }
    expect(await com('1234567')).toEqual(['emitente.ISUFEmit campo_invalido']);
  });

  test('a inscrição de emitente de fora da área e o regime sem CBS', async () => {
    const { emitente } = cte();
    const fora = { ...emitente, ISUFEmit: '12345679' } as Emitente;
    expect(await achados(cte({ emitente: fora }))).toEqual(['emitente.ISUFEmit 1015']);
    const simples = { ...naArea(MANAUS, MANAUS).emitente, CRT: '1' } as Emitente;
    const e = naArea(MANAUS, MANAUS, MANAUS, MANAUS, { emitente: simples });
    const ibsCbs = { CST: '000', cClassTrib: '000001', areaIncentivada: true, gTribSN: { gIBSSN: IBS, gCBSSN: CBS } };
    expect(await achados({ ...e, impostos: { ...e.impostos, ibsCbs } } as DadosCte)).toEqual([
      'impostos.ibsCbs.areaIncentivada combinacao_invalida',
    ]);
  });

  test('no CT-e OS só o emitente e o tomador contam', async () => {
    const { emitente, destinatario: d } = naArea(MANAUS, MANAUS, MANAUS, ITACOATIARA);
    const impostos = { icms: { CST: '41' }, federais: { vINSS: '0' }, ibsCbs: AREA };
    const m = await osMontado(pessoas({ emitente, impostos, tomador: { ...d, indIEToma: '1' } }));
    expect(m.xml).toContain('<vTribRegCBS>9.00</vTribRegCBS>');
  });
});

describe('Simples Nacional (NT 2026.005)', () => {
  const gTribSN = { gIBSSN: IBS, gCBSSN: CBS };
  const sem: IbsCbs = { CST: '000', cClassTrib: '000001' };

  test('o que cada regime leva', async () => {
    const casos: [Regime, IbsCbs, string][] = [
      [{ CRT: '1' }, { ...sem, gTribSN }, 'gIBSSN gCBSSN'],
      [{ CRT: '1', tpRegimeIBSCBS: '1' }, INTEGRAL, 'gIBSCBS 0.90'],
      [{ CRT: '2' }, { ...INTEGRAL, gTribSN: { gCBSSN: CBS } }, 'gIBSCBS 0.00 gCBSSN'],
      [{ CRT: '2', tpRegimeIBSCBS: '1' }, INTEGRAL, 'gIBSCBS 0.90'],
      [{ CRT: '3', tpRegimeIBSCBS: '2' }, { ...INTEGRAL, gTribSN }, 'gIBSCBS 0.90 gIBSSN gCBSSN'],
      [{ CRT: '3', tpRegimeIBSCBS: '3' }, { ...INTEGRAL, gTribSN: { gCBSSN: CBS } }, 'gIBSCBS 0.90 gCBSSN'],
      [{ CRT: '3', tpRegimeIBSCBS: '4' }, INTEGRAL, 'gIBSCBS 0.90'],
    ];
    expect(casos.length).toBe(Object.keys(tabela.regimes).length - 1);
    for (const [regime, ib, esperado] of casos) {
      const { infCte } = await montado(com(ib, regime));
      const g = infCte.imp.IBSCBS;
      const partes = [
        ...(g?.gIBSCBS === undefined ? [] : ['gIBSCBS', g.gIBSCBS.gCBS.pCBS]),
        ...Object.keys(g?.gTribSN ?? {}),
      ];
      expect(partes.join(' ')).toBe(esperado);
      expect(infCte.emit.tpRegimeIBSCBS).toBe(regime.tpRegimeIBSCBS as never);
      expect(infCte.imp.vTotDFe).toBe('4250.50');
    }
  });

  test('valor pela alíquota efetiva sobre o total da prestação, ou o informado', async () => {
    expect((await montado(com({ ...sem, gTribSN }, { CRT: '1' }))).infCte.imp.IBSCBS?.gTribSN).toEqual({
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '63.76' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '5.23' },
    });
  });

  test('as combinações que a SEFAZ recusa', async () => {
    const [ibs, cbs] = ['impostos.ibsCbs.gTribSN.gIBSSN', 'impostos.ibsCbs.gTribSN.gCBSSN'];
    const casos: [Regime, IbsCbs | undefined, string[]][] = [
      [{ CRT: '1', tpRegimeIBSCBS: '2' }, undefined, ['emitente.tpRegimeIBSCBS 1090']],
      [{ CRT: '3', tpRegimeIBSCBS: '1' }, INTEGRAL, ['emitente.tpRegimeIBSCBS 1091']],
      [{ CRT: '4', tpRegimeIBSCBS: '1' }, undefined, ['emitente.tpRegimeIBSCBS 1092']],
      [{ CRT: '4' }, sem, ['impostos.ibsCbs 1107']],
      [{ CRT: '1' }, { ...INTEGRAL, gTribSN }, ['impostos.ibsCbs.vBC 1100']],
      [{ CRT: '1' }, sem, [`${ibs} 1101`, `${cbs} 1101`]],
      [{ CRT: '1', tpRegimeIBSCBS: '1' }, { ...INTEGRAL, gTribSN }, [`${ibs} 1102`, `${cbs} 1102`]],
      [{ CRT: '2' }, INTEGRAL, [`${cbs} 1103`]],
      [{ CRT: '2' }, { ...INTEGRAL, gTribSN }, [`${ibs} 1104`]],
      [{ CRT: '3', tpRegimeIBSCBS: '2' }, { ...INTEGRAL, gTribSN: { gCBSSN: CBS } }, [`${ibs} 1105`]],
      [{ CRT: '3', tpRegimeIBSCBS: '3' }, { ...INTEGRAL, gTribSN }, [`${ibs} 1106`]],
      [{ CRT: '3', tpRegimeIBSCBS: '3' }, INTEGRAL, [`${cbs} 1106`]],
    ];
    for (const [regime, ib, esperado] of casos) expect(await achados(com(ib, regime))).toEqual(esperado);
  });
});

test('estorno de crédito que a classificação veda, com a rejeição', async () => {
  const gEstornoCred = { vIBSEstCred: '1', vCBSEstCred: '2.5' };
  expect(await achados(com({ ...INTEGRAL, gEstornoCred }))).toEqual(['impostos.ibsCbs 303']);
});

test('todo cClassTrib que o dataset libera para o modelo 57 é calculado', () => {
  const dataset = datasetEmbarcado();
  const c = dataset.em('2026-12-23');
  const doCte = c.classTribs().filter((x) => c.permitidoEm(x, 57));
  expect(doCte.length).toBeGreaterThan(5);
  for (const x of doCte) {
    // Nenhum exige grupo que a entrada do CT-e não tem.
    const estorno = x.grupos.gEstornoCred === 'obrigatorio';
    const item = { n: 1, cst: x.cst, cClassTrib: x.codigo, base: '0.00' };
    const itens = [estorno ? { ...item, estornoDeCredito: { vIBSEstCred: '0.00', vCBSEstCred: '0.00' } } : item];
    const op = { modelo: 57, local: { uf: 'SP', cMun: '3550308' }, itens };
    expect(calcularEm(op, { dataset, aliquotas: aliquotasOficiais(), data: '2026-12-23' }).itens).toHaveLength(1);
  }
});

test('o município de fim inválido não vira erro do IBS e da CBS', async () => {
  const { fim } = cte();
  expect(await achados(com(INTEGRAL, { CRT: '3' }, { fim: { ...fim, UF: 'XX' as never } }))).toEqual([
    'fim.UF campo_invalido',
  ]);
  expect(await achados(com(INTEGRAL, { CRT: '3' }, { fim: { ...fim, cMun: '35' } }))).toEqual([
    'fim.cMun campo_invalido',
  ]);
});

test('com o município de fim inválido, o total de 2027 é desconhecido e não gera a 531', async () => {
  const o = opcoes({ tempo: contextoDeTempo({ emissao: relogioFixo('2027-03-10T15:00:00.000Z') }) });
  const base = com(INTEGRAL, { CRT: '3' });
  const e: DadosCte = { ...base, prestacao: { vTPrest: '4250.50', vRec: '9999.99' } };
  expect(await achados(e, o)).toEqual(['prestacao.vRec 531']);
  expect(await achados({ ...e, fim: { ...cte().fim, cMun: '35' } }, o)).toEqual(['fim.cMun campo_invalido']);
  // Código bem formado, de outra UF.
  expect(await achados({ ...e, fim: { ...cte().fim, cMun: '3304557' } }, o)).toEqual(['fim.cMun 414']);
});
