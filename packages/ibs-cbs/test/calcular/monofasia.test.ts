/** Monofasia de combustíveis (CST 620): contas da NT 2025.002, grupos pelo cClassTrib, e cada regra acusa o desvio dela. */
import { describe, expect, test } from 'bun:test';
import type { RegimeDaVirada } from '@sinete/core';
import { contextoDeTempo, REGIMES_DA_VIRADA, relogioFixo } from '@sinete/core';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import { aliquotasOficiais } from '../../src/aliquotas/index.ts';
import type { CombustivelMonofasico, GIBSCBSMono, ItemClassificado, Monofasia, Roc } from '../../src/calcular/index.ts';
import { aliquotaDaCbsMonofasica, calcularEm, ErroClassificacao, formasDaMonofasia } from '../../src/calcular/index.ts';
import type { DocumentoDasRegras, RelatorioDeValidacao } from '../../src/validar/index.ts';
import { documentoDoRoc, REGRAS, validar } from '../../src/validar/index.ts';

const dataset = carregarDataset(DATASET_EMBARCADO);
const EM = '2027-05-03';

/** Ano da CBS no regime misto. */
const DO_MISTO = String(REGIMES_DA_VIRADA.misto.CBS);

const IBS_PADRAO = { gMonoPadrao: { vBCMono: '6000.00', pAliqMonoUF: '0.05', pAliqMonoMun: '0.05' } };
const CBS_PADRAO = { gMonoPadrao: { adRemCBS: '0.6531' } };
const PADRAO: Monofasia = { gIBSMonoAdValorem: IBS_PADRAO, gCBSMonoAdRem: CBS_PADRAO };

function calcular(cClassTrib: string, monofasia: Monofasia | undefined, extra: Partial<ItemClassificado> = {}): Roc {
  return calcularEm(
    {
      modelo: 55,
      local: { uf: 'SP', cMun: '3550308' },
      itens: [
        { n: 1, cst: '620', cClassTrib, base: '0.00', quantidade: '1000', ...(monofasia && { monofasia }), ...extra },
      ],
    },
    { dataset, aliquotas: aliquotasOficiais(), data: EM },
  );
}
const mono = (r: Roc): GIBSCBSMono | undefined => r.itens[0]?.IBSCBS.gIBSCBSMono;

function motivo(cClassTrib: string, m: Monofasia | undefined, extra: Partial<ItemClassificado> = {}): string {
  try {
    calcular(cClassTrib, m, extra);
  } catch (e) {
    if (e instanceof ErroClassificacao) return `${e.motivo}: ${e.message}`;
    throw e;
  }
  return 'não lançou';
}

function doc(r: Roc, extra: Partial<DocumentoDasRegras> = {}): DocumentoDasRegras {
  return documentoDoRoc(r, { modelo: 55, crt: 3, finNFe: 1, itens: [{ nItem: 1, ncm: '27101259' }], ...extra });
}
function relatorio(
  d: DocumentoDasRegras,
  em: string,
  regimeDaVirada: RegimeDaVirada,
  ambiente: 'producao' | 'homologacao',
): RelatorioDeValidacao {
  const tempo = contextoDeTempo({ emissao: relogioFixo(`${em}T12:00:00-03:00`) });
  return validar(d, { dataset, tempo, ambiente, regimeDaVirada });
}
function regras(d: DocumentoDasRegras, em = EM, ambiente: 'producao' | 'homologacao' = 'producao'): string[] {
  const tempo = contextoDeTempo({ emissao: relogioFixo(`${em}T12:00:00-03:00`) });
  return validar(d, { dataset, tempo, ambiente }).violacoes.map((v) => v.regra);
}
const comMono = (d: DocumentoDasRegras, gIBSCBSMono: GIBSCBSMono | undefined): DocumentoDasRegras =>
  ({
    ...d,
    itens: d.itens.map((it) => ({ ...it, IBSCBS: { CST: '620', cClassTrib: '620001', ...it.IBSCBS, gIBSCBSMono } })),
  }) as DocumentoDasRegras;

describe('cálculo', () => {
  test('padrão em 2027: IBS sobre a base, CBS por litro, totais do item e da nota', () => {
    const r = calcular('620001', PADRAO);
    expect(r.itens[0]?.IBSCBS).toEqual({
      CST: '620',
      cClassTrib: '620001',
      gIBSCBSMono: {
        gIBSMonoAdValorem: {
          gMonoPadrao: {
            vBCMono: '6000.00',
            pAliqMonoUF: '0.05',
            vIBSMonoUF: '3.00',
            pAliqMonoMun: '0.05',
            vIBSMonoMun: '3.00',
            vIBSMono: '6.00',
          },
        },
        gCBSMonoAdRem: { gMonoPadrao: { qBCMono: '1000.0000', adRemCBS: '0.6531', vCBSMono: '653.10' } },
        vTotIBSMonoItem: '6.00',
        vTotCBSMonoItem: '653.10',
      },
    });
    expect(r.total.IBSCBSTot.gMono).toEqual({
      vIBSMono: '6.00',
      vCBSMono: '653.10',
      vIBSMonoReten: '0.00',
      vCBSMonoReten: '0.00',
      vIBSMonoRet: '0.00',
      vCBSMonoRet: '0.00',
    });
    expect(r.total.IBSCBSTot.vBCIBSCBS).toBe('0.00');
    expect(r.simulado).toBe(true);
    expect(regras(doc(r))).toEqual([]);
  });

  test('retenção soma no total do item; o retido antes não soma', () => {
    const r = calcular('620002', {
      gIBSMonoAdValorem: { ...IBS_PADRAO, gMonoReten: { vBCMonoReten: '1000.00', pAliqMonoReten: '0.10' } },
      gCBSMonoAdRem: {
        gMonoPadrao: { qBCMono: '900.5', adRemCBS: '0.6531' },
        gMonoReten: { qBCMonoReten: '270', adRemCBSReten: '0.2418' },
      },
    });
    expect(mono(r)).toMatchObject({
      gIBSMonoAdValorem: { gMonoReten: { vIBSMonoReten: '1.00' } },
      gCBSMonoAdRem: { gMonoPadrao: { vCBSMono: '588.12' }, gMonoReten: { vCBSMonoReten: '65.29' } },
      vTotIBSMonoItem: '7.00',
      vTotCBSMonoItem: '653.41',
    });
    expect(regras(doc(r))).toEqual([]);

    const ret = calcular('620006', {
      gIBSMonoAdValorem: { gMonoRet: { vIBSMonoRet: '6.00' } },
      gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700.00' } },
    });
    expect(mono(ret)).toMatchObject({ vTotIBSMonoItem: '0.00', vTotCBSMonoItem: '0.00' });
    expect(ret.total.IBSCBSTot.gMono).toMatchObject({ vIBSMonoRet: '6.00', vCBSMonoRet: '700.00' });
    expect(ret.simulado).toBe(false);
    expect(regras(doc(ret))).toEqual([]);
  });

  test('diferença de mistura: a mais no 620004, a menos no 620005 (UB89a-10)', () => {
    const m = (pBio: string): Monofasia => ({
      gIBSMonoAdValorem: {
        gMonoRet: { vIBSMonoRet: '6.00' },
        gpBioDiferenca: { vRefBioComb: '3.50', pAliqIBSBioComb: '0.10' },
      },
      gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700.00' }, gpBioDiferenca: { adRemCBSBioComb: '0.2418' } },
      mistura: { pBio, pBioObrig: '30' },
    });
    // 1000 x (2 / 100) / (1 - 30 / 100) = 28,5714 litros.
    for (const [codigo, pBio] of [
      ['620004', '32'],
      ['620005', '28'],
    ] as const) {
      const r = calcular(codigo, m(pBio));
      expect(mono(r)).toMatchObject({
        gIBSMonoAdValorem: { gpBioDiferenca: { qBCBioComb: '28.5714', vIBSDiferenca: '0.10' } },
        gCBSMonoAdRem: { gpBioDiferenca: { qBCBioComb: '28.5714', vCBSDiferenca: '6.91' } },
        vTotCBSMonoItem: '0.00',
      });
      expect(regras(doc(r))).toEqual([]);
    }
    const { mistura: _, ...semMistura } = m('32');
    expect(motivo('620004', m('28'))).toContain('mistura acima da obrigatória');
    expect(motivo('620005', m('30'))).toContain('mistura abaixo da obrigatória');
    expect(motivo('620004', semMistura)).toContain('pede mistura');
  });

  test('cClassTrib sem grupo monofásico: só os totais zerados', () => {
    const r = calcular('620007', {});
    expect(mono(r)).toEqual({ vTotIBSMonoItem: '0.00', vTotCBSMonoItem: '0.00' });
    expect(regras(doc(r))).toEqual([]);
    expect(motivo('620007', PADRAO)).toStartWith('grupo_vedado');
  });

  test('recusas: grupo que falta ou sobra, as duas formas, número fora do leiaute, monofasia fora da CST 620', () => {
    expect(motivo('620001', undefined)).toStartWith('grupo_obrigatorio: CST 620 exige o grupo gIBSCBSMono');
    expect(motivo('620001', { gCBSMonoAdRem: CBS_PADRAO })).toContain('exige gIBSMonoAdRem ou gIBSMonoAdValorem');
    expect(motivo('620002', PADRAO)).toContain('exige o grupo gIBSMonoAdValorem/gMonoReten');
    const sobra = { ...PADRAO, gCBSMonoAdRem: { ...CBS_PADRAO, gMonoRet: { vCBSMonoRet: '1.00' } } };
    expect(motivo('620001', sobra)).toContain('não permite o grupo gCBSMonoAdRem/gMonoRet');
    const duas = { ...PADRAO, gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '1.00', pAliqMonoCBS: '1.00' } } };
    expect(motivo('620001', duas)).toStartWith('grupos_exclusivos');
    for (const gMonoPadrao of [
      { adRemCBS: '0.65311' },
      { adRemCBS: '-1' },
      { qBCMono: '1.00001', adRemCBS: '1' },
      { adRemCBS: undefined as unknown as string },
    ])
      expect(motivo('620001', { ...PADRAO, gCBSMonoAdRem: { gMonoPadrao } })).toStartWith('entrada_invalida');
    expect(motivo('620001', PADRAO, { quantidade: undefined } as never)).toContain('gCBSMonoAdRem.gMonoPadrao.qBCMono');
    expect(motivo('000001', PADRAO, { cst: '000', base: '10.00' })).toContain('não permite o grupo gIBSCBSMono');
  });
});

describe('regras da NT', () => {
  test('forma de cada tributo pelo ano da emissão', () => {
    expect(formasDaMonofasia('2026-12-31')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_valorem' });
    expect(formasDaMonofasia('2027-01-01')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_rem' });
    expect(formasDaMonofasia('2027-01-01', '2026')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_valorem' });
    expect(formasDaMonofasia('2027-01-01', '2027')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_rem' });
    expect(formasDaMonofasia('2027-03-01')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_rem' });
    expect(formasDaMonofasia('2028-12-31')).toEqual({ IBS: 'ad_valorem', CBS: 'ad_rem' });
    expect(formasDaMonofasia('2029-01-01')).toEqual({ IBS: 'ad_rem', CBS: 'ad_rem' });

    const adRem = calcular('620001', {
      gIBSMonoAdRem: { gMonoPadrao: { adRemIBS: '0.01' } },
      gCBSMonoAdRem: CBS_PADRAO,
    });
    const adValorem = calcular('620001', {
      gIBSMonoAdValorem: IBS_PADRAO,
      gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000.00', pAliqMonoCBS: '0.90' } },
    });
    expect(regras(doc(adRem), '2029-02-01')).toEqual([]);
    expect(regras(doc(adRem))).toEqual(['UB85a-10', 'UB90-20']);
    expect(regras(doc(adValorem), '2026-12-20')).toEqual([]);
    expect(regras(doc(adValorem))).toEqual(['UB95a-20', 'UB100-10']);
    expect(regras(doc(adValorem), '2029-02-01')).toEqual(['UB85a-20', 'UB90-10', 'UB95a-20', 'UB100-10']);
    // Em homologação, a CBS de 2027 já vale em 2026.
    const de2027 = doc(calcular('620001', PADRAO));
    expect(regras(de2027, '2026-12-20')).toEqual(['UB95a-10', 'UB100-20']);
    expect(regras(de2027, '2026-12-20', 'homologacao')).toEqual([]);
    // Devolução de nota de 2026 repete a forma dela; sem saber a data da origem, a regra não acusa.
    for (const [emissaoReferenciada, esperado] of [
      ['2026-12-10', []],
      [undefined, []],
      ['2027-02-10', ['UB95a-20', 'UB100-10']],
    ] as const)
      expect(regras(doc(adValorem, { finNFe: 4, ...(emissaoReferenciada ? { emissaoReferenciada } : {}) }))).toEqual([
        ...esperado,
      ]);
  });

  test('de 01/01 a 28/02/2027 a forma da CBS segue o regime, e a recusa da NT sai à parte', () => {
    const ids = (v: readonly { readonly regra: string }[]): string[] => v.map((x) => x.regra);
    const de2027 = doc(calcular('620001', PADRAO));
    const de2026 = doc(
      calcular('620001', {
        gIBSMonoAdValorem: IBS_PADRAO,
        gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000.00', pAliqMonoCBS: '0.90' } },
      }),
    );
    for (const [regime, certa, errada] of [
      ['2026', de2026, de2027],
      ['2027', de2027, de2026],
      ['misto', DO_MISTO === '2026' ? de2026 : de2027, DO_MISTO === '2026' ? de2027 : de2026],
    ] as const) {
      const deCbs2026 = certa === de2026;
      const r = relatorio(certa, '2027-01-15', regime, 'homologacao');
      expect(ids(r.violacoes)).toEqual([]);
      expect(ids(r.recusasPelaNt)).toEqual(deCbs2026 ? ['UB95a-20', 'UB100-10'] : []);
      // Em produção, a UB95a-20 e a UB100-10 só começam em 01/03/2027 (v1.62).
      for (const dia of ['2027-01-15', '2027-02-28']) {
        const p = relatorio(certa, dia, regime, 'producao');
        expect([ids(p.violacoes), ids(p.recusasPelaNt)]).toEqual([[], []]);
      }
      const onde = deCbs2026 ? 'producao' : 'homologacao';
      expect(ids(relatorio(errada, '2027-01-15', regime, onde).violacoes)).toHaveLength(2);
    }
  });

  test('grupo que falta ou sobra no grupo pronto, e gIBSCBSMono fora da CST 620', () => {
    const r = doc(calcular('620001', PADRAO));
    const g = mono(calcular('620001', PADRAO)) as GIBSCBSMono;
    expect(regras(comMono(r, { ...g, gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '1.00' } } }))).toEqual([
      'UB96-10',
      'UB98-20',
      'W59-10',
      'W59d-10',
    ]);
    const fora = {
      ...r,
      itens: r.itens.map((it) => ({ ...it, IBSCBS: { ...it.IBSCBS, CST: '410', cClassTrib: '410999' } })),
    };
    expect(regras(fora as DocumentoDasRegras)).toContain('UB13-39');
  });

  test('nota só monofásica lida de um XML, sem gIBS e gCBS no total', () => {
    const r = calcular('620001', PADRAO);
    const { gIBS: _, gCBS: _c, ...IBSCBSTot } = r.total.IBSCBSTot;
    expect(regras({ ...doc(r), IBSCBSTot })).toEqual([]);
  });

  test('totais: só a partir do leiaute da v1.50, porque no anterior os valores do item ficavam em outro lugar', () => {
    const r = doc(calcular('620001', PADRAO));
    const antigo = comMono(r, { gMonoPadrao: { vIBSMono: '6.00' } } as unknown as GIBSCBSMono);
    expect(regras(antigo, '2026-10-20').filter((id) => id.startsWith('W'))).toEqual([]);
    expect(regras(antigo, '2026-11-20')).toEqual(expect.arrayContaining(['W58-10', 'W59-10']));
  });

  test('valor fora da conta por mais de um centavo e total diferente da soma', () => {
    const r = doc(calcular('620001', PADRAO));
    const g = mono(calcular('620001', PADRAO)) as GIBSCBSMono;
    const cbs = (vCBSMono: string): GIBSCBSMono => ({
      ...g,
      gCBSMonoAdRem: { gMonoPadrao: { qBCMono: '1000.0000', adRemCBS: '0.6531', vCBSMono } },
    });
    expect(regras(comMono(r, cbs('653.11')))).toEqual(['W59-10']);
    expect(regras(comMono(r, cbs('653.12')))).toEqual(['UB96c-10', 'W59-10']);
    const ibs = { ...g, gIBSMonoAdValorem: { gMonoPadrao: { ...g.gIBSMonoAdValorem?.gMonoPadrao, vIBSMono: '6.10' } } };
    expect(regras(comMono(r, ibs as GIBSCBSMono))).toEqual(['UB91f-10', 'W58-10']);
    const uf = {
      ...g,
      gIBSMonoAdValorem: { gMonoPadrao: { ...g.gIBSMonoAdValorem?.gMonoPadrao, vIBSMonoUF: '3.02' } },
    };
    expect(regras(comMono(r, uf as GIBSCBSMono))).toEqual(['UB91c-10', 'UB91f-10']);
  });

  test('ids e cStat das regras monofásicas não se repetem', () => {
    const ids = REGRAS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const daMono = REGRAS.filter((r) => /^UB(8[5-9]|9\d|10[0-4])/.test(r.id));
    expect(daMono.length).toBe(54);
    expect(new Set(daMono.map((r) => r.cStat)).size).toBe(54);
  });
});

describe('tabela da CBS (Portarias MF 3.074 e 3.543/2026)', () => {
  // Transcrito dos dois anexos no Normas da Receita Federal: até 28/02/2027 e a partir de 01/03/2027.
  const ANEXOS: readonly (readonly [CombustivelMonofasico, 'litro' | 'kg', string, string])[] = [
    ['gasolina', 'litro', '0.7925', '0.8404'],
    ['etanol_anidro', 'litro', '0.1922', '0.2097'],
    ['diesel', 'litro', '0.3515', '0.3771'],
    ['biodiesel', 'litro', '0.1480', '0.1480'],
    ['glp', 'kg', '0.1677', '0.1840'],
    ['etanol_hidratado', 'litro', '0.1922', '0.2097'],
    ['querosene_de_aviacao', 'litro', '0.0712', '0.0826'],
    ['oleo_combustivel', 'kg', '0.3403', '0.3590'],
  ];

  test.each(ANEXOS)('%s', (combustivel, unidade, antes, depois) => {
    expect(aliquotaDaCbsMonofasica(combustivel, '2027-01-07')).toBeUndefined();
    expect(aliquotaDaCbsMonofasica(combustivel, '2027-01-08')).toMatchObject({ unidade, adRemCBS: antes });
    expect(aliquotaDaCbsMonofasica(combustivel, '2027-02-28')).toMatchObject({ unidade, adRemCBS: antes });
    expect(aliquotaDaCbsMonofasica(combustivel, '2027-03-01')).toMatchObject({ unidade, adRemCBS: depois });
  });

  test('a tabela de janeiro e fevereiro avisa do adiamento, e as exceções do anexo só estão nela', () => {
    expect(aliquotaDaCbsMonofasica('gasolina', '2027-02-28')?.observacao).toContain('ADI 8.053');
    expect(aliquotaDaCbsMonofasica('gasolina', '2027-03-01')).not.toHaveProperty('observacao');
    for (const c of ['biodiesel', 'glp'] as const) {
      expect(aliquotaDaCbsMonofasica(c, '2027-02-28')?.descricao).toContain('exceto quando');
      expect(aliquotaDaCbsMonofasica(c, '2027-03-01')?.descricao).not.toContain('exceto');
    }
  });

  test('o valor serve direto no adRemCBS', () => {
    const adRemCBS = aliquotaDaCbsMonofasica('gasolina', EM)?.adRemCBS ?? '';
    const roc = calcular('620001', { gIBSMonoAdValorem: IBS_PADRAO, gCBSMonoAdRem: { gMonoPadrao: { adRemCBS } } });
    expect(roc.itens[0]?.IBSCBS.gIBSCBSMono?.gCBSMonoAdRem?.gMonoPadrao?.vCBSMono).toBe('840.40');
  });
});
