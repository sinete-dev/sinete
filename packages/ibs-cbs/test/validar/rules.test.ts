import { describe, expect, test } from 'bun:test';
import type { ContextoDeTempo } from '@sinete/core';
import { contextoDeTempo, ErroDeConfiguracao, relogioFixo } from '@sinete/core';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import { REJEICOES } from '@sinete/rejeicoes';
import { aliquotasOficiais, comAliquotasInformadas } from '../../src/aliquotas/index.ts';
import type { IBSCBS, ItemClassificado } from '../../src/calcular/index.ts';
import { calcularEm } from '../../src/calcular/index.ts';
import type { DocumentoDasRegras, ItemDasRegras } from '../../src/validar/index.ts';
import {
  ativa,
  documentoDoRoc,
  misturaObrigatoria,
  NAO_IMPLEMENTADAS,
  REGRAS,
  TABELAS_NT,
  validar,
} from '../../src/validar/index.ts';

// Redutor hipotético em 2029, ainda sem resolução do Senado: sem ele, o cálculo da compra governamental é recusado.
const dataset = carregarDataset({
  ...DATASET_EMBARCADO,
  tabelas: {
    ...DATASET_EMBARCADO.tabelas,
    redutorCompraGov: [
      ...DATASET_EMBARCADO.tabelas.redutorCompraGov,
      { chave: '2029-01-01', pRedutor: '0', vigencia: { inicio: '2029-01-01', fim: null } },
    ],
  },
});
const rates = aliquotasOficiais();
const place = { uf: 'RS', cMun: '4314902' };

function time(emission: string, fact = emission): ContextoDeTempo {
  return contextoDeTempo({
    emissao: relogioFixo(`${emission}T12:00:00-03:00`),
    fatoGerador: relogioFixo(`${fact}T12:00:00-03:00`),
  });
}

/** Documento válido a partir do motor. */
function docOf(
  items: ItemClassificado[],
  opts: { date?: string; modelo?: 55 | 65; gov?: 1 | 2 | 4; ident?: Partial<DocumentoDasRegras> } = {},
): DocumentoDasRegras {
  const date = opts.date ?? '2026-10-10';
  const roc = calcularEm(
    {
      modelo: opts.modelo ?? 55,
      local: place,
      itens: items,
      ...(opts.gov ? { compraGovernamental: { tpEnteGov: opts.gov } } : {}),
    },
    { dataset, aliquotas: rates, data: date },
  );
  return documentoDoRoc(roc, { modelo: opts.modelo ?? 55, crt: 3, finNFe: 1, ...opts.ident });
}

function run(
  doc: DocumentoDasRegras,
  date = '2026-10-10',
  extra: Partial<Parameters<typeof validar>[1]> = {},
): string[] {
  const report = validar(doc, { dataset, tempo: time(date), ambiente: 'producao', ignorarAtivacao: true, ...extra });
  return [...new Set(report.violacoes.map((v) => v.regra))].sort();
}

/** Troca o IBSCBS do item 1. */
function patch(doc: DocumentoDasRegras, fn: (ib: IBSCBS) => IBSCBS, item = 0): DocumentoDasRegras {
  return {
    ...doc,
    itens: doc.itens.map((it, i) => (i === item && it.IBSCBS ? { ...it, IBSCBS: fn(it.IBSCBS) } : it)),
  };
}

const full: ItemClassificado = { n: 1, cst: '000', cClassTrib: '000001', base: '1000.00' };

describe('catálogo de regras', () => {
  test('ids únicos, cStat conferido no @sinete/rejeicoes e fonte citada', () => {
    const ids = REGRAS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(90);
    const byCode = new Map(REJEICOES.map((r) => [r.codigo, r]));
    for (const r of REGRAS) {
      const rej = byCode.get(r.cStat);
      expect(rej, `${r.id} cStat ${r.cStat}`).toBeDefined();
      expect(
        rej?.regras.some((x) => x.id === r.id),
        `${r.id} não está na regra do cStat ${r.cStat}`,
      ).toBe(true);
      expect(r.fonte).toBe(`NT 2025.002 v1.62, ${r.id}`);
      for (const a of r.ativacao) expect(a.homologacao <= a.producao).toBe(true);
      for (const m of r.modelos) expect(rej?.modelos).toContain(String(m) as '55');
    }
    expect(NAO_IMPLEMENTADAS.length).toBeGreaterThan(5);
    for (const n of NAO_IMPLEMENTADAS) expect(ids).not.toContain(n.id);
    expect(TABELAS_NT.fonte.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  test('implantação por ambiente, data de emissão, modelo e CRT', () => {
    const doc = docOf([full]);
    const ub12 = REGRAS.find((r) => r.id === 'UB12-10');
    const ub62 = REGRAS.find((r) => r.id === 'UB62-10');
    const ub18 = REGRAS.find((r) => r.id === 'UB18-10');
    if (!ub12 || !ub62 || !ub18) throw new Error('regras ausentes');
    expect(ativa(ub12, doc, 'producao', '2026-08-02')).toBe(false);
    expect(ativa(ub12, doc, 'producao', '2026-08-03')).toBe(true);
    expect(ativa(ub12, doc, 'homologacao', '2026-07-01')).toBe(true);
    expect(ativa(ub12, { ...doc, crt: 1 }, 'producao', '2026-12-31')).toBe(false);
    const optante = { ...doc, crt: 1, tpRegimeIBSCBS: '1' } as const;
    expect(ativa(ub12, optante, 'producao', '2026-12-31')).toBe(false);
    expect(ativa(ub12, optante, 'producao', '2027-01-01')).toBe(true);
    // Sem a opção pelo regime regular, a regra ainda não está em vigor, e o relatório não a lista como avaliada.
    expect(ativa(ub12, { ...doc, crt: 1 }, 'producao', '2027-02-28')).toBe(false);
    expect(ativa(ub12, { ...doc, crt: 1 }, 'producao', '2027-03-01')).toBe(true);
    expect(ativa(ub12, { ...doc, crt: 4 }, 'producao', '2027-01-04')).toBe(false);
    expect(ativa(ub62, doc, 'producao', '2026-08-02')).toBe(false);
    expect(ativa(ub18, doc, 'producao', '2026-10-04')).toBe(false);
    expect(ativa(ub18, doc, 'producao', '2026-10-05')).toBe(true);
    const r = validar(doc, { dataset, tempo: time('2026-09-01'), ambiente: 'producao' });
    expect(r.inativas).toContain('UB18-10');
    expect(r.avaliadas).toContain('UB35-10');
    expect(r.dataDaEmissao).toBe('2026-09-01');
    expect(r.dataDoFato).toBe('2026-09-01');
  });

  test('entrada inválida é ErroDeConfiguracao', () => {
    expect(() =>
      validar(null as unknown as DocumentoDasRegras, { dataset, tempo: time('2026-10-10'), ambiente: 'producao' }),
    ).toThrow(ErroDeConfiguracao);
    expect(() => validar(docOf([full]), { dataset, tempo: time('2026-10-10'), ambiente: 'x' as 'producao' })).toThrow(
      ErroDeConfiguracao,
    );
  });
});

describe('documentos válidos passam', () => {
  test('saída do motor para casos variados em 2026', () => {
    const doc = docOf([
      full,
      { n: 2, cst: '200', cClassTrib: '200034', base: '333.33' },
      { n: 3, cst: '515', cClassTrib: '515001', base: '100.05' },
      { n: 4, cst: '550', cClassTrib: '550001', base: '10.00', regular: { cst: '000', cClassTrib: '000001' } },
      { n: 5, cst: '410', cClassTrib: '410001', base: '5.00' },
      { n: 6, cst: '000', cClassTrib: '000001', base: '100.00', devolucaoDeTributo: { pDevTrib: '20' } },
    ]);
    const r = validar(doc, { dataset, tempo: time('2026-10-10'), ambiente: 'producao' });
    expect(r.violacoes).toEqual([]);
    expect(r.avaliadas.length).toBeGreaterThan(80);
  });

  test('compra governamental em 2026 e a UB56-20 com alíquota informada em 2027', () => {
    expect(run(docOf([full], { gov: 2 }))).toEqual([]);
    const provider = comAliquotasInformadas(rates, [{ tributo: 'CBS', valor: '8.8', motivo: 'teste' }]);
    const doc2027 = docOf(
      [{ ...full, aliquotasInformadas: { CBS: '8.8', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' } }],
      {
        date: '2027-03-02',
      },
    );
    expect(run(doc2027, '2027-03-02', { aliquotas: provider })).toEqual([]);
    expect(
      run(doc2027, '2027-03-02', {
        aliquotas: comAliquotasInformadas(rates, [{ tributo: 'CBS', valor: '9', motivo: 'x' }]),
      }),
    ).toEqual(['UB56-20']);
    expect(run(doc2027, '2027-03-02')).toEqual([]);
    // A UB56-20 é regra do ano de emissão: fato gerador em 2026 e emissão em 2027 confere a alíquota de 2027.
    const nine = comAliquotasInformadas(rates, [
      { tributo: 'CBS', valor: '9', motivo: 'x', vigencia: { inicio: '2027-03-01', fim: null } },
    ]);
    const crossing = (d: DocumentoDasRegras): string[] =>
      [
        ...new Set(
          validar(d, {
            dataset,
            tempo: time('2027-03-04', '2027-02-28'),
            regimeDaVirada: '2027',
            ambiente: 'producao',
            ignorarAtivacao: true,
            aliquotas: nine,
          }).violacoes.map((v) => v.regra),
        ),
      ].filter((r) => r === 'UB56-20');
    expect(crossing(doc2027)).toEqual(['UB56-20']);
    const doc9 = docOf(
      [{ ...full, aliquotasInformadas: { CBS: '9', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' } }],
      {
        date: '2027-03-02',
      },
    );
    expect(crossing(doc9)).toEqual([]);
  });

  test('crédito presumido, estorno, transferência, ajuste e ZFM na nota certa', () => {
    const allowed = dataset.tabelas.classTrib.find(
      (c) => c.familia === 'CBS_IBS' && c.grupos.gCredPresOper === 'permitido',
    );
    if (!allowed) throw new Error('dataset sem crédito presumido');
    const rates2027 = { CBS: '8.8', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' };
    const cred = docOf(
      [
        {
          n: 1,
          cst: allowed.cst,
          cClassTrib: allowed.codigo,
          base: '10000.00',
          aliquotasInformadas: rates2027,
          creditoPresumido: { cCredPres: 11, vBCCredPres: '1000.00', ibs: { pCredPres: '0.1' } },
        },
      ],
      { date: '2027-03-03' },
    );
    expect(run(cred, '2027-03-03')).toEqual([]);
    const reversal = docOf([
      {
        n: 1,
        cst: '410',
        cClassTrib: '410026',
        base: '1.00',
        estornoDeCredito: { vIBSEstCred: '1', vCBSEstCred: '2' },
      },
    ]);
    expect(run(reversal)).toEqual([]);
    const transfer = docOf(
      [{ n: 1, cst: '800', cClassTrib: '800001', base: '0', transferenciaDeCredito: { vIBS: '1', vCBS: '2' } }],
      {
        ident: { finNFe: 6, tpNFDebito: '05' },
      },
    );
    expect(run(transfer)).toEqual([]);
    const zfm = docOf(
      [
        {
          n: 1,
          cst: '810',
          cClassTrib: '810001',
          base: '0',
          creditoZfm: { competApur: '2026-09', tpCredPresIBSZFM: 1, vCredPresIBSZFM: '10' },
        },
      ],
      { ident: { finNFe: 5, tpNFCredito: '02' } },
    );
    expect(run(zfm)).toEqual([]);
  });
});

describe('violações', () => {
  const doc = docOf([full]);

  test('UB12-10 e exceções', () => {
    const missing: DocumentoDasRegras = { ...doc, itens: [...doc.itens, { nItem: 2 }] };
    expect(run(missing)).toEqual(['UB12-10']);
    expect(run({ ...missing, itens: [...doc.itens, { nItem: 2, combustivelMonofasico: true }] })).toEqual([]);
    expect(run({ ...missing, finNFe: 4, emissaoReferenciada: '2026-12-01' })).toEqual([]);
    expect(run({ ...missing, finNFe: 4, emissaoReferenciada: '2027-01-01' })).toContain('UB12-10');
    // O MEI não informa o grupo (NT 2026.005 v1.01, 2.3), nem adiantando o cronograma com ignorarAtivacao.
    expect(run({ ...missing, crt: 4 })).not.toContain('UB12-10');
    expect(run({ ...missing, crt: 1 })).toContain('UB12-10');
  });

  test.each([1, 2] as const)(
    'UB12-10 no Simples (CRT %d): 01/03/2027 sem o regime regular, 01/01/2027 com ele',
    (crt) => {
      const semGrupo: DocumentoDasRegras = { ...doc, crt, itens: [{ nItem: 1 }] };
      for (const ambiente of ['homologacao', 'producao'] as const) {
        const em = (d: DocumentoDasRegras, dia: string) =>
          validar(d, { dataset, tempo: time(dia), ambiente }).violacoes.some((v) => v.regra === 'UB12-10');
        expect(['2026-12-31', '2027-01-04', '2027-02-28', '2027-03-01'].map((dia) => em(semGrupo, dia))).toEqual([
          false,
          false,
          false,
          true,
        ]);
        const optante = { ...semGrupo, tpRegimeIBSCBS: '1' };
        expect(['2026-12-31', '2027-01-01'].map((dia) => em(optante, dia))).toEqual([false, true]);
      }
    },
  );

  test('misturaObrigatoria: índices e vigências da IT 2025.004 v1.20', () => {
    const comum = ['2015-03-15', '2015-03-16', '2025-07-31', '2025-08-01', '2026-07-31', '2026-08-01', '2027-03-22'];
    expect(comum.map((d) => misturaObrigatoria('320102001', d))).toEqual([
      undefined,
      '27',
      '27',
      '30',
      '30',
      '32',
      '32',
    ]);
    expect(comum.map((d) => misturaObrigatoria('320102003', d))).toEqual([
      undefined,
      '25',
      '25',
      '25',
      '25',
      '25',
      '25',
    ]);
    expect(misturaObrigatoria('820101034', '2027-03-22')).toBeUndefined();
  });

  test('mistura de biocombustível: sentido pelo cClassTrib e quantidade nas quatro formas', () => {
    const FORMAS = [
      ['gIBSMonoAdRem', 'UB89a-10'],
      ['gIBSMonoAdValorem', 'UB94a-10'],
      ['gCBSMonoAdRem', 'UB99a-10'],
      ['gCBSMonoAdValorem', 'UB104a-10'],
    ] as const;
    const DA_MISTURA = ['UB14-30', 'UB14-50', ...FORMAS.map(([, id]) => id)] as string[];
    const caso = (cClassTrib: string, pBio: string | undefined, q: string, extra: object = {}): string[] => {
      const grupo = Object.fromEntries(FORMAS.map(([f]) => [f, { gpBioDiferenca: { qBCBioComb: q } }]));
      const item = {
        nItem: 1,
        qTrib: '1000',
        combustivel: { cProdANP: '320102001', ...(pBio === undefined ? {} : { pBio }) },
        IBSCBS: { CST: '620', cClassTrib, gIBSCBSMono: grupo } as unknown as IBSCBS,
      };
      return run({ ...doc, itens: [item], ...extra }, '2026-10-10').filter((id) => DA_MISTURA.includes(id));
    };
    const quantidades = FORMAS.map(([, id]) => id) as string[];
    // 1000 x 2% / (1 - 32%) = 29,4118.
    expect(caso('620004', '34', '29.4118')).toEqual([]);
    expect(caso('620005', '30', '29.4118')).toEqual([]);
    expect(caso('620004', '34', '29.4200')).toEqual([]);
    expect(caso('620004', '34', '29.4300').sort()).toEqual([...quantidades].sort());
    // Igual ao obrigatório não é acima nem abaixo.
    expect(caso('620004', '32', '0.0000')).toEqual(['UB14-30']);
    expect(caso('620005', '32', '0.0000')).toEqual(['UB14-50']);
    // A UB14-30 e a UB14-50 são só do modelo 55.
    expect(caso('620004', '32', '0.0000', { modelo: 65 })).toEqual([]);
    expect(caso('620004', undefined, '1.0000')).toEqual([]);
  });

  test('CST, cClassTrib e modelo', () => {
    expect(run(patch(doc, (ib) => ({ ...ib, CST: '999' })))).toContain('UB13-10');
    expect(run(patch(doc, (ib) => ({ ...ib, cClassTrib: '999999' })))).toContain('UB14-10');
    expect(run(patch(doc, (ib) => ({ ...ib, CST: '200' })))).toContain('UB14-20');
    const nfce = docOf([full], { modelo: 65 });
    expect(run(patch(nfce, (ib) => ({ ...ib, CST: '200', cClassTrib: '200045' })))).toContain('UB14-25');
    // A UB14-40 (620005 só em nota de crédito, rejeição 1057) saiu da NT 2025.002 na v1.52: não recusa mais.
    expect(run(patch(doc, (ib) => ({ ...ib, CST: '620', cClassTrib: '620005' })))).not.toContain('UB14-40');
  });

  test('presença de grupos pela CST', () => {
    const noMain = patch(doc, ({ gIBSCBS: _g, ...rest }) => rest);
    expect(run(noMain)).toContain('UB13-30');
    expect(run({ ...noMain, tpNFDebito: '07' })).not.toContain('UB13-30');
    const immune = docOf([{ n: 1, cst: '410', cClassTrib: '410001', base: '1' }]);
    const main = doc.itens[0]?.IBSCBS?.gIBSCBS;
    if (!main) throw new Error('sem gIBSCBS');
    expect(run(patch(immune, (ib) => ({ ...ib, gIBSCBS: main })))).toContain('UB13-20');
    expect(run(patch(doc, (ib) => ({ ...ib, gTransfCred: { vIBS: '1.00', vCBS: '1.00' } })))).toContain('UB13-44');
    const transfer = docOf([
      { n: 1, cst: '800', cClassTrib: '800001', base: '0', transferenciaDeCredito: { vIBS: '0', vCBS: '0' } },
    ]);
    expect(run(patch(transfer, ({ gTransfCred: _t, ...rest }) => rest))).toContain('UB13-45');
    expect(run(transfer)).toEqual(expect.arrayContaining(['UB106-30', 'UB106-31', 'UB106-40', 'UB14-60']));
  });

  test('tipo de nota de débito e crédito', () => {
    expect(run({ ...doc, tpNFDebito: '07' })).toContain('UB14-70');
    expect(run({ ...doc, tpNFCredito: '05' })).toContain('UB14-80');
    expect(run({ ...doc, tpNFDebito: '04' })).toEqual([]);
  });

  test('alíquotas por ano de emissão (UB18-10, UB37-10, UB56-10) e exceções', () => {
    const wrong = patch(doc, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, pIBSUF: '0.05', vIBSUF: '0.50' },
          gIBSMun: { ...g.gIBSMun, pIBSMun: '0.05', vIBSMun: '0.50' },
          gCBS: { ...g.gCBS, pCBS: '1.00', vCBS: '10.00' },
        },
      };
    });
    const ub = (d: DocumentoDasRegras, date?: string): string[] => run(d, date).filter((x) => x.startsWith('UB'));
    expect(ub(wrong)).toEqual(['UB18-10', 'UB37-10', 'UB56-10']);
    expect(ub({ ...wrong, finNFe: 4 })).toEqual([]);
    expect(ub({ ...wrong, tpNFCredito: '04' })).toEqual([]);
    expect(ub(wrong, '2029-05-05')).toEqual([]);
    // tributação regular: alíquota do grupo principal tem de ser zero
    const regular = docOf([
      { n: 1, cst: '550', cClassTrib: '550001', base: '1', regular: { cst: '000', cClassTrib: '000001' } },
    ]);
    const regularWrong = patch(regular, (ib) =>
      ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, gCBS: { ...ib.gIBSCBS.gCBS, pCBS: '0.90' } } } : ib,
    );
    expect(run(regularWrong)).toContain('UB56-10');
  });

  test('CBS zero em área incentivada (UB56-10, exceção 3)', () => {
    const zero = patch(doc, (ib) =>
      ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, gCBS: { pCBS: '0.00', vCBS: '0.00' } } } : ib,
    );
    const zfm = { ...zero, munEmitente: '1302603', munDestinatario: '1303569' };
    const withNcm = (ncm: string): DocumentoDasRegras => ({ ...zfm, itens: zfm.itens.map((i) => ({ ...i, ncm })) });
    expect(run(withNcm('84713012'))).not.toContain('UB56-10');
    expect(run(withNcm('93011000'))).toContain('UB56-10');
    expect(run(withNcm('33030010'))).not.toContain('UB56-10');
    expect(run({ ...withNcm('84713012'), munDestinatario: '4314902' })).toContain('UB56-10');
    expect(run(zero)).toContain('UB56-10');
  });

  test('diferimento: presença e valor', () => {
    const def = docOf([{ n: 1, cst: '510', cClassTrib: '510001', base: '1000.00' }]);
    const noDif = patch(def, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const { gDif: _a, ...uf } = g.gIBSUF;
      const { gDif: _b, ...mun } = g.gIBSMun;
      const { gDif: _c, ...cbs } = g.gCBS;
      return { ...ib, gIBSCBS: { ...g, gIBSUF: uf, gIBSMun: mun, gCBS: cbs } };
    });
    expect(run(noDif)).toEqual(expect.arrayContaining(['UB22-20', 'UB40-10', 'UB59-10']));
    const badDif = patch(def, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, gDif: { pDif: '100.00', vDif: '9.99' } },
          gIBSMun: { ...g.gIBSMun, gDif: { pDif: '100.00', vDif: '9.99' } },
          gCBS: { ...g.gCBS, gDif: { pDif: '100.00', vDif: '1.00' } },
        },
      };
    });
    expect(run(badDif)).toEqual(expect.arrayContaining(['UB23-10', 'UB42-10', 'UB61-10']));
    const forbidden = patch(doc, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const dif = { pDif: '0.00', vDif: '0.00' };
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, gDif: dif },
          gIBSMun: { ...g.gIBSMun, gDif: dif },
          gCBS: { ...g.gCBS, gDif: dif },
        },
      };
    });
    expect(run(forbidden)).toEqual(expect.arrayContaining(['UB22-10', 'UB40-20', 'UB59-20']));
  });

  test('redução: presença, pRedAliq, pAliqEfet e valores', () => {
    const red = docOf([{ n: 1, cst: '200', cClassTrib: '200034', base: '1000.00' }]);
    const noRed = patch(red, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const { gRed: _a, ...uf } = g.gIBSUF;
      const { gRed: _b, ...mun } = g.gIBSMun;
      const { gRed: _c, ...cbs } = g.gCBS;
      return { ...ib, gIBSCBS: { ...g, gIBSUF: uf, gIBSMun: mun, gCBS: cbs } };
    });
    expect(run(noRed)).toEqual(expect.arrayContaining(['UB26-20', 'UB45-20', 'UB64-20', 'UB35-10', 'UB67-10']));
    const badRed = patch(red, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const r = { pRedAliq: '50.00', pAliqEfet: '0.40' };
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, gRed: r },
          gIBSMun: { ...g.gIBSMun, gRed: r },
          gCBS: { ...g.gCBS, gRed: r },
        },
      };
    });
    expect(run(badRed)).toEqual(
      expect.arrayContaining(['UB27-10', 'UB28-10', 'UB46-10', 'UB47-10', 'UB65-10', 'UB66-10', 'UB54-10']),
    );
    const forbidden = patch(doc, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const r = { pRedAliq: '10.00', pAliqEfet: '0.81' };
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, gRed: r },
          gIBSMun: { ...g.gIBSMun, gRed: r },
          gCBS: { ...g.gCBS, gRed: r },
        },
      };
    });
    expect(run(forbidden)).toEqual(expect.arrayContaining(['UB26-10', 'UB45-10', 'UB64-10']));
    // compra governamental: gRed com pRedAliq zero é aceito mesmo com CST que veda
    const gov = docOf([full], { gov: 4 });
    const govNoRed = patch(gov, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const { gRed: _c, ...cbs } = g.gCBS;
      return { ...ib, gIBSCBS: { ...g, gCBS: cbs } };
    });
    expect(run(govNoRed)).toContain('UB64-20');
    const govBad = patch(gov, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      return { ...ib, gIBSCBS: { ...g, gCBS: { ...g.gCBS, gRed: { pRedAliq: '5.00', pAliqEfet: '0.8550' } } } };
    });
    expect(run(govBad)).toEqual(expect.arrayContaining(['UB65-10']));
  });

  test('compra governamental: a fórmula da NT fecha em 2027 e não tem a redistribuição do art. 473 em 2029', () => {
    const em = (date: string) =>
      docOf([{ ...full, aliquotasInformadas: { CBS: '8.8', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' } }], {
        date,
        gov: 1,
      });
    expect(run(em('2027-03-02'), '2027-03-02')).toEqual([]);
    expect(run(em('2029-02-02'), '2029-02-02')).toEqual(['UB28-10', 'UB47-10', 'UB66-10']);
  });

  test('devolução de tributos', () => {
    const dev = docOf([{ ...full, devolucaoDeTributo: { pDevTrib: '20' } }]);
    const badDev = patch(dev, (ib) =>
      ib.gIBSCBS
        ? {
            ...ib,
            gIBSCBS: { ...ib.gIBSCBS, gCBS: { ...ib.gIBSCBS.gCBS, gDevTrib: { pDevTrib: '', vDevTrib: '5.00' } } },
          }
        : ib,
    );
    // A v1.61 removeu a UB62a-10 e a UB63-10 e passou a vedar o grupo também na NF-e.
    const em = (date: string): string[] => run(badDev, date, { ignorarAtivacao: false });
    expect(em('2026-12-08')).toEqual(expect.arrayContaining(['UB62a-10', 'UB63-10']));
    expect(em('2026-12-08')).not.toContain('UB62-10');
    expect(em('2026-12-09')).toContain('UB62-10');
    expect(em('2026-12-09')).not.toContain('UB63-10');
    expect(run(badDev)).toContain('UB62-10');
    expect(run(badDev)).not.toContain('UB62a-10');
    const ibsDev = patch(doc, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const dev0 = { gDevTrib: { vDevTrib: '0.00' } };
      return { ...ib, gIBSCBS: { ...g, gIBSUF: { ...g.gIBSUF, ...dev0 }, gIBSMun: { ...g.gIBSMun, ...dev0 } } };
    });
    expect(run(ibsDev)).toEqual(['UB24-10', 'UB43-10']);
    const nfce = docOf([{ ...full, devolucaoDeTributo: { pDevTrib: '20' } }], { modelo: 65 });
    expect(run(nfce)).toContain('UB62-10');
  });

  test('vIBS do item e tributação regular', () => {
    expect(run(patch(doc, (ib) => (ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, vIBS: '0.99' } } : ib)))).toEqual([
      'UB54a-10',
      'W47-10',
    ]);
    const regular = docOf([
      { n: 1, cst: '550', cClassTrib: '550001', base: '100', regular: { cst: '000', cClassTrib: '000001' } },
    ]);
    const noReg = patch(regular, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const { gTribRegular: _r, ...rest } = g;
      return { ...ib, gIBSCBS: rest };
    });
    expect(run(noReg)).toContain('UB68-10');
    const reg = regular.itens[0]?.IBSCBS?.gIBSCBS?.gTribRegular;
    if (!reg) throw new Error('sem gTribRegular');
    const withReg = patch(doc, (ib) => (ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, gTribRegular: reg } } : ib));
    expect(run(withReg)).toContain('UB68-11');
    const badReg = patch(regular, (ib) =>
      ib.gIBSCBS
        ? {
            ...ib,
            gIBSCBS: {
              ...ib.gIBSCBS,
              gTribRegular: {
                ...reg,
                CSTReg: '999',
                cClassTribReg: '999999',
                vTribRegIBSUF: '9.99',
                vTribRegIBSMun: '9.99',
                vTribRegCBS: '9.99',
              },
            },
          }
        : ib,
    );
    expect(run(badReg)).toEqual(expect.arrayContaining(['UB69-10', 'UB70-10', 'UB72-10', 'UB72b-10', 'UB72d-10']));
  });

  test('gTribCompraGov', () => {
    const gov = docOf([full], { gov: 2 });
    const noCg = patch(gov, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      const { gTribCompraGov: _c, ...rest } = g;
      return { ...ib, gIBSCBS: rest };
    });
    expect(run(noCg)).toContain('UB82a-10');
    const cg = gov.itens[0]?.IBSCBS?.gIBSCBS?.gTribCompraGov;
    if (!cg) throw new Error('sem gTribCompraGov');
    expect(
      run(
        patch(gov, (ib) =>
          ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, gTribCompraGov: { ...cg, vTribCBS: '1.00' } } } : ib,
        ),
      ),
    ).toContain('UB82a-20');
    const { gCompraGov: _g, ...noGov } = gov;
    expect(run(noGov)).toContain('UB82a-30');
  });

  test('ajuste de competência e estorno de crédito', () => {
    const adj = docOf([
      {
        n: 1,
        cst: '811',
        cClassTrib: '811001',
        base: '0',
        ajusteDeCompetencia: { competApur: '2026-01', vIBS: '0', vCBS: '0' },
      },
    ]);
    expect(run(adj)).toContain('UB112-30');
    expect(run(patch(adj, ({ gAjusteCompet: _a, ...rest }) => rest))).toContain('UB112-20');
    const aj = adj.itens[0]?.IBSCBS?.gAjusteCompet;
    expect(run(patch(doc, (ib) => ({ ...ib, ...(aj ? { gAjusteCompet: aj } : {}) })))).toContain('UB112-10');
    const rev = docOf([
      { n: 1, cst: '410', cClassTrib: '410026', base: '1', estornoDeCredito: { vIBSEstCred: '0', vCBSEstCred: '0' } },
    ]);
    expect(run(rev)).toContain('UB116-30');
    expect(run({ ...rev, tpNFDebito: '07' })).not.toContain('UB116-30');
    expect(run(patch(rev, ({ gEstornoCred: _e, ...rest }) => rest))).toContain('UB116-20');
    expect(run({ ...doc, tpNFDebito: '07' })).not.toContain('UB116-20');
    const e = { vIBSEstCred: '1.00', vCBSEstCred: '1.00' };
    expect(run(patch(doc, (ib) => ({ ...ib, gEstornoCred: e })))).toContain('UB116-10');
    expect(run({ ...patch(doc, (ib) => ({ ...ib, gEstornoCred: e })), tpNFDebito: '07' })).toContain('UB116-10');
  });

  test('crédito presumido', () => {
    const withCred = (
      cp: NonNullable<IBSCBS['gCredPresOper']>,
      it: Partial<ItemDasRegras> = {},
      d = doc,
    ): DocumentoDasRegras => ({
      ...d,
      itens: d.itens.map((i) => (i.IBSCBS ? { ...i, ...it, IBSCBS: { ...i.IBSCBS, gCredPresOper: cp } } : i)),
    });
    const cp = { vBCCredPres: '100.00', cCredPres: 4, gIBSCredPres: { pCredPres: '1.00', vCredPres: '1.00' } };
    expect(run(withCred(cp), '2027-03-02')).toEqual(expect.arrayContaining(['UB120-20', 'UB127-20']));
    expect(run(withCred(cp, { bemMovelUsado: true }), '2027-03-02')).not.toContain('UB120-20');
    expect(run(withCred({ ...cp, cCredPres: 99 }))).toContain('UB122-10');
    expect(
      run(withCred({ vBCCredPres: '1', cCredPres: 5, gIBSCredPres: { pCredPres: '1', vCredPres: '1' } }), '2027-03-02'),
    ).toEqual(expect.arrayContaining(['UB123-10', 'UB127-20']));
    expect(
      run(withCred({ vBCCredPres: '1', cCredPres: 7, gCBSCredPres: { pCredPres: '1', vCredPres: '1' } }), '2027-03-02'),
    ).toEqual(expect.arrayContaining(['UB123-20', 'UB127-10']));
    const big = {
      vBCCredPres: '100.00',
      cCredPres: 4,
      gIBSCredPres: { pCredPres: '1.00', vCredPres: '500.00' },
      gCBSCredPres: { pCredPres: '1.00', vCredPres: '500.00' },
    };
    expect(run(withCred(big, { vProd: '100.00' }), '2027-03-02')).toEqual(
      expect.arrayContaining(['UB125-10', 'UB129-10']),
    );
    const condSus = {
      vBCCredPres: '100.00',
      cCredPres: 1,
      gIBSCredPres: { pCredPres: '1.00', vCredPresCondSus: '1.00' },
      gCBSCredPres: { pCredPres: '1.00', vCredPresCondSus: '1.00' },
    };
    expect(run(withCred(condSus), '2027-03-02')).toEqual(expect.arrayContaining(['UB126-10', 'UB130-10']));
    expect(run(withCred({ ...condSus, cCredPres: 4 }), '2027-03-02')).not.toContain('UB130-10');
    expect(run(withCred(cp, {}, docOf([full], { modelo: 65 })), '2027-03-02')).toContain('UB120-10');
    // crédito abatido do vIBS (indDeduzCredPres)
    const deduct = withCred({
      vBCCredPres: '100.00',
      cCredPres: 11,
      gIBSCredPres: { pCredPres: '1.00', vCredPres: '0.50' },
    });
    expect(run(deduct, '2027-03-02')).toContain('UB54a-10');
  });

  test('crédito presumido da ZFM', () => {
    const zfm = docOf(
      [
        {
          n: 1,
          cst: '810',
          cClassTrib: '810001',
          base: '0',
          creditoZfm: { competApur: '2026-12', tpCredPresIBSZFM: 1, vCredPresIBSZFM: '1' },
        },
        {
          n: 2,
          cst: '810',
          cClassTrib: '810001',
          base: '0',
          creditoZfm: { competApur: '2026-01', tpCredPresIBSZFM: 1, vCredPresIBSZFM: '1' },
        },
      ],
      { ident: { finNFe: 5 } },
    );
    expect(run(zfm)).toEqual(expect.arrayContaining(['UB131-40', 'UB132-10', 'UB133-10']));
    expect(run(patch({ ...zfm, tpNFCredito: '02' }, ({ gCredPresIBSZFM: _z, ...rest }) => rest))).toEqual(
      expect.arrayContaining(['UB131-30', 'UB131-50']),
    );
    const z = zfm.itens[0]?.IBSCBS?.gCredPresIBSZFM;
    expect(run(patch(doc, (ib) => ({ ...ib, ...(z ? { gCredPresIBSZFM: z } : {}) })))).toContain('UB131-20');
    const nfce = docOf([full], { modelo: 65 });
    expect(run(patch(nfce, (ib) => ({ ...ib, ...(z ? { gCredPresIBSZFM: z } : {}) })))).toContain('UB131-10');
  });

  test('totais', () => {
    const tot = doc.IBSCBSTot;
    if (!tot) throw new Error('sem total');
    expect(run({ ...doc, IBSCBSTot: undefined } as unknown as DocumentoDasRegras)).toContain('W34-20');
    expect(run({ ...doc, itens: [{ nItem: 1 }] })).toEqual(expect.arrayContaining(['W34-10', 'UB12-10']));
    const wrong: DocumentoDasRegras = {
      ...doc,
      IBSCBSTot: {
        vBCIBSCBS: '1.00',
        gIBS: {
          gIBSUF: { vDif: '1.00', vDevTrib: '1.00', vIBSUF: '9.99' },
          gIBSMun: { vDif: '1.00', vDevTrib: '1.00', vIBSMun: '9.99' },
          vIBS: '9.99',
          vCredPres: '1.00',
          vCredPresCondSus: '0.00',
        },
        gCBS: { vDif: '1.00', vDevTrib: '1.00', vCBS: '1.00', vCredPres: '1.00', vCredPresCondSus: '0.00' },
        gEstornoCred: { vIBSEstCred: '1.00', vCBSEstCred: '1.00' },
      },
    };
    expect(run(wrong, '2026-12-13', { ignorarAtivacao: false })).toContain('W35-10');
    expect(run(wrong, '2026-12-14', { ignorarAtivacao: false })).not.toContain('W35-10');
    expect(run(wrong)).toEqual([
      'W38-10',
      'W39-10',
      'W41-10',
      'W43-10',
      'W44-10',
      'W46-10',
      'W47-10',
      'W48-10',
      'W53-10',
      'W54-10',
      'W56-10',
      'W56a-10',
      'W59f-10',
      'W59g-10',
    ]);
  });
});

describe('NT 2025.002 v1.60 e v1.61', () => {
  const doc = docOf([full]);
  const em = (d: DocumentoDasRegras, date: string, ambiente: 'producao' | 'homologacao' = 'producao'): string[] =>
    run(d, date, { ignorarAtivacao: false, ambiente });
  const semGrupo = patch(doc, ({ gIBSCBS: _g, ...rest }) => rest);

  test('UB13-30: as exceções novas só valem a partir da v1.60', () => {
    for (const ident of [
      { finNFe: 4 },
      { finNFe: 5, tpNFCredito: '03' },
      { finNFe: 5, tpNFCredito: '06' },
      { finNFe: 6, tpNFDebito: '09' },
      { crt: 1 },
    ] as const) {
      expect(em({ ...semGrupo, ...ident }, '2026-12-13')).toContain('UB13-30');
      expect(em({ ...semGrupo, ...ident }, '2026-12-14')).not.toContain('UB13-30');
    }
    expect(em(semGrupo, '2026-12-14')).toContain('UB13-30');
    expect(em({ ...semGrupo, crt: 1, tpRegimeIBSCBS: '1' }, '2026-12-14')).toContain('UB13-30');
  });

  test('UB14-70: perda em estoque aceita 410029', () => {
    const perda = {
      ...patch(doc, (ib) => ({ ...ib, CST: '410', cClassTrib: '410029' })),
      finNFe: 6,
      tpNFDebito: '07',
    } as const;
    expect(em(perda, '2026-12-13')).toContain('UB14-70');
    expect(em(perda, '2026-12-14')).not.toContain('UB14-70');
    // A v1.60 riscou "ou tpNFDebito=07-Perda em estoque" da UB116-20 (14/12/2026) e a exceção da UB116-10 (22/03/2027).
    const comGrupo = patch(perda, (ib) => ({ ...ib, gEstornoCred: { vIBSEstCred: '0.00', vCBSEstCred: '0.00' } }));
    const grupo = (d: DocumentoDasRegras, dia: string) => em(d, dia).filter((id) => id.startsWith('UB116-'));
    expect(grupo(perda, '2026-12-13')).toEqual(['UB116-20']);
    for (const dia of ['2026-12-14', '2026-12-15', '2027-01-05', '2027-03-21', '2027-03-22', '2027-03-23'])
      expect([dia, grupo(perda, dia)]).toEqual([dia, []]);
    expect(grupo(comGrupo, '2027-03-21')).toEqual([]);
    expect(grupo(comGrupo, '2027-03-22')).toEqual(['UB116-10']);
    // O 410030 exige o grupo pela tabela, em qualquer data.
    const deIbsCbs = patch(perda, (ib) => ({ ...ib, cClassTrib: '410030' }));
    for (const dia of ['2026-12-15', '2027-01-05', '2027-03-23']) expect(grupo(deIbsCbs, dia)).toEqual(['UB116-20']);
    const item = { n: 1, cst: '410', cClassTrib: '410029', base: '100.00' };
    const estornoDeCredito = { vIBSEstCred: '0.00', vCBSEstCred: '0.00' };
    const calculado = (tpNFDebito?: string, comEstorno = true) =>
      calcularEm(
        {
          modelo: 55,
          local: place,
          ...(tpNFDebito ? { tpNFDebito } : {}),
          itens: [{ ...item, ...(comEstorno ? { estornoDeCredito } : {}) }],
        },
        { dataset, aliquotas: rates, data: '2026-12-14' },
      );
    const roc = calculado('07');
    expect(roc.itens[0]?.IBSCBS.gEstornoCred).toEqual(estornoDeCredito);
    expect(em(documentoDoRoc(roc, { modelo: 55, crt: 3, finNFe: 6, tpNFDebito: '07' }), '2026-12-14')).toEqual([]);
    const semEstorno = calculado('07', false);
    expect(semEstorno.itens[0]?.IBSCBS.gEstornoCred).toBeUndefined();
    expect(em(documentoDoRoc(semEstorno, { modelo: 55, crt: 3, finNFe: 6, tpNFDebito: '07' }), '2026-12-14')).toEqual(
      [],
    );
    expect(calculado(undefined, false).itens[0]?.IBSCBS.gEstornoCred).toBeUndefined();
    expect(() => calculado()).toThrow('410029 não permite o grupo gEstornoCred');
    expect(() => calculado('06')).toThrow('410029 não permite o grupo gEstornoCred');
  });

  test('B25.1-30: tipos de nota de débito bloqueados', () => {
    const nota = { ...doc, finNFe: 6, tpNFDebito: '03' } as const;
    expect(em(nota, '2026-12-13')).not.toContain('B25.1-30');
    expect(em(nota, '2026-12-14')).toContain('B25.1-30');
    expect(em({ ...nota, tpNFDebito: '04' }, '2026-12-14')).not.toContain('B25.1-30');
  });

  test('homologação de 2026 aceita as alíquotas de 2027, produção não', () => {
    const de2027 = patch(doc, (ib) => {
      const g = ib.gIBSCBS;
      if (!g) return ib;
      return {
        ...ib,
        gIBSCBS: {
          ...g,
          gIBSUF: { ...g.gIBSUF, pIBSUF: '0.05', vIBSUF: '0.50' },
          gIBSMun: { ...g.gIBSMun, pIBSMun: '0.05', vIBSMun: '0.50' },
          gCBS: { ...g.gCBS, pCBS: '10.4', vCBS: '104.00' },
        },
      };
    });
    const aliquota = (r: string[]): string[] => r.filter((id) => ['UB18-10', 'UB37-10', 'UB56-10'].includes(id));
    const homologacao = { ignorarAtivacao: false, ambiente: 'homologacao', aliquotas: rates } as const;
    expect(aliquota(run(de2027, '2026-12-07', homologacao))).toEqual([]);
    expect(aliquota(run(de2027, '2026-12-06', homologacao))).toEqual(['UB18-10', 'UB37-10', 'UB56-10']);
    expect(aliquota(em(de2027, '2026-12-22'))).toEqual(['UB18-10', 'UB37-10', 'UB56-10']);
    expect(aliquota(run(doc, '2026-12-07', homologacao))).toEqual([]);
  });

  test('CRT 2 fora do regime regular não tem a alíquota da CBS conferida', () => {
    const zerada = patch(doc, (ib) =>
      ib.gIBSCBS ? { ...ib, gIBSCBS: { ...ib.gIBSCBS, gCBS: { ...ib.gIBSCBS.gCBS, pCBS: '0', vCBS: '0.00' } } } : ib,
    );
    expect(em({ ...zerada, crt: 2 }, '2026-12-14')).not.toContain('UB56-10');
    expect(em({ ...zerada, crt: 2, tpRegimeIBSCBS: '1' }, '2026-12-14')).toContain('UB56-10');
    expect(run({ ...zerada, crt: 2 }, '2027-03-02', { aliquotas: rates })).not.toContain('UB56-20');
    expect(run({ ...zerada, crt: 3 }, '2027-03-02', { aliquotas: rates })).toContain('UB56-20');
  });

  test('UB18-20 e UB37-20: o IBS da compra governamental vai para o contratante', () => {
    for (const gov of [1, 2, 4] as const) {
      const certo = docOf([full], { date: '2027-05-03', gov });
      expect(run(certo, '2027-05-03')).toEqual([]);
      const repartido = patch(certo, (ib) => {
        const g = ib.gIBSCBS;
        if (!g) return ib;
        return {
          ...ib,
          gIBSCBS: { ...g, gIBSUF: { ...g.gIBSUF, pIBSUF: '0.05' }, gIBSMun: { ...g.gIBSMun, pIBSMun: '0.05' } },
        };
      });
      expect(em(repartido, '2027-05-03')).toEqual(expect.arrayContaining(['UB18-20', 'UB37-20']));
      expect(em(repartido, '2027-04-25')).not.toContain('UB18-20');
      expect(em({ ...repartido, finNFe: 4 }, '2027-05-03')).not.toContain('UB18-20');
    }
  });

  test('transferência de crédito em nota de crédito 05', () => {
    const nota = {
      ...docOf([
        { n: 1, cst: '800', cClassTrib: '800001', base: '0', transferenciaDeCredito: { vIBS: '1.00', vCBS: '1.00' } },
      ]),
      finNFe: 5,
      tpNFCredito: '05',
    } as const;
    expect(em(nota, '2026-12-13')).toEqual(expect.arrayContaining(['UB106-30', 'UB106-31']));
    expect(em(nota, '2026-12-14')).toEqual([]);
  });

  test('crédito presumido: Suframa, apropriação pela nota, resíduos e bem usado', () => {
    const com = (cCredPres: number, cClassTrib = '000001', it: Partial<ItemDasRegras> = {}): DocumentoDasRegras => ({
      ...doc,
      itens: doc.itens.map((i) =>
        i.IBSCBS
          ? { ...i, ...it, IBSCBS: { ...i.IBSCBS, cClassTrib, gCredPresOper: { vBCCredPres: '1.00', cCredPres } } }
          : i,
      ),
    });
    expect(run(com(7))).toContain('UB120-20');
    expect(run({ ...com(7), ISUFEmit: '123456789' })).not.toContain('UB120-20');
    expect(run({ ...com(5), ISUFEmit: '123456789' })).toContain('UB120-20');
    expect(run(com(2))).toContain('UB122-12');
    expect(run(com(7))).not.toContain('UB122-12');
    expect(run(com(3))).toContain('UB122-20');
    expect(run(com(3, '410016'))).not.toContain('UB122-20');
    expect(run(com(7, '410016'))).toContain('UB122-30');
    expect(run(com(4, '000001', { bemMovelUsado: false }))).toContain('UB122-40');
    expect(run(com(4, '000001', { bemMovelUsado: true }))).not.toContain('UB122-40');
    expect(run(com(4))).not.toContain('UB122-40');
  });
});

describe('regime de 01/01 a 28/02/2027', () => {
  const REGIMES = ['2026', '2027', '2027-sem-soma', 'misto'] as const;
  const DIA = '2027-01-15';
  const nota = (regimeDaVirada: (typeof REGIMES)[number], gov?: 1): DocumentoDasRegras =>
    documentoDoRoc(
      calcularEm(
        {
          modelo: 55,
          local: place,
          itens: [full],
          ...(gov ? { compraGovernamental: { tpEnteGov: gov } } : {}),
        },
        { dataset, aliquotas: rates, data: DIA, regimeDaVirada },
      ),
      { modelo: 55, crt: 3, finNFe: 1 },
    );
  const relatorio = (
    doc: DocumentoDasRegras,
    regimeDaVirada: (typeof REGIMES)[number] | undefined,
    ambiente: 'producao' | 'homologacao' = 'producao',
    data = DIA,
    fato = data,
  ) => {
    const r = validar(doc, {
      dataset,
      aliquotas: rates,
      tempo: time(data, fato),
      ambiente,
      ...(regimeDaVirada === undefined ? {} : { regimeDaVirada }),
    });
    return { violacoes: r.violacoes.map((v) => v.regra), pelaNt: r.recusasPelaNt.map((v) => v.regra) };
  };

  test.each(['producao', 'homologacao'] as const)(
    'em %s, não acusa o regime escolhido: a NT aceita as alíquotas dos dois anos até 28/02, e só as de 2027 depois',
    (a) => {
      const pelaNt = {
        '2026': ['UB18-10', 'UB37-10', 'UB56-20'],
        '2027': [],
        '2027-sem-soma': [],
        misto: ['UB56-20'],
      };
      for (const r of REGIMES) {
        for (const dia of [DIA, '2027-02-28'])
          expect(relatorio(nota(r), r, a, dia)).toEqual({ violacoes: [], pelaNt: [] });
        expect(relatorio(nota(r), r, a, '2027-03-01', DIA)).toEqual({ violacoes: [], pelaNt: pelaNt[r] });
      }
      expect(relatorio(nota('2027'), undefined, a)).toEqual({ violacoes: [], pelaNt: [] });
    },
  );

  test('nota de um regime conferida em outro é violação, e não só aviso', () => {
    expect(relatorio(nota('2027'), '2026').violacoes).toEqual(['UB18-10', 'UB37-10', 'UB56-10']);
    expect(relatorio(nota('2026'), '2027')).toEqual({ violacoes: ['UB18-10', 'UB37-10', 'UB56-20'], pelaNt: [] });
    // A tolerância da homologação é só da emissão de 2026.
    expect(relatorio(nota('2027'), '2026', 'homologacao').violacoes).toEqual(['UB18-10', 'UB37-10', 'UB56-10']);
  });

  test('operação de dezembro emitida até 28/02 passa com as alíquotas de 2026, em qualquer regime', () => {
    const deDezembro = nota('2026');
    for (const r of REGIMES)
      for (const a of ['producao', 'homologacao'] as const) {
        expect(relatorio(deDezembro, r, a, '2027-02-28', '2026-12-30')).toEqual({ violacoes: [], pelaNt: [] });
        expect(relatorio(deDezembro, r, a, '2027-03-01', '2026-12-30').violacoes).toContain('UB56-20');
      }
  });

  test('compra da União: cada regime passa nas próprias regras e nas da NT até 28/02', () => {
    for (const r of REGIMES) expect(relatorio(nota(r, 1), r)).toEqual({ violacoes: [], pelaNt: [] });
  });

  test('fora do período, nenhum regime muda o relatório nem lista recusa', () => {
    const doc = docOf([full], { date: '2027-03-01' });
    for (const r of REGIMES) expect(relatorio(doc, r, 'producao', '2027-03-01')).toEqual({ violacoes: [], pelaNt: [] });
  });
});
