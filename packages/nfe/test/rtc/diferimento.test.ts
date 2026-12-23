/** Diferimento do IBS e da CBS pela classificação do item (`gDif`), do `montarNfe` ao XML. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import type { ClassificacaoIbsCbs, DadosNfe, Item, MontarNfeOpcoes, NfeMontada } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const EM = '2027-05-03T12:00:00-03:00';
const ITEM = 'itens[0].impostos.ibsCbs';
type Grupo = Record<'gIBSUF' | 'gIBSMun' | 'gCBS', Record<string, unknown>> & { vIBS: string; gTribCompraGov?: object };

function nota(c: Partial<ClassificacaoIbsCbs>, extra: Partial<DadosNfe> = {}): DadosNfe {
  const base = notaRtc(LOCAIS.SP, [{ CST: '510', cClassTrib: '510001', base: '1000.00' }]);
  const it = base.itens[0] as Item;
  const ibsCbs = { classificacao: { CST: '510', cClassTrib: '510001', vBC: '1000.00', ...c } };
  return { ...base, itens: [{ ...it, impostos: { ...it.impostos, ibsCbs } }], ...extra };
}

const opcoes = (extra: Partial<MontarNfeOpcoes>, em: string): MontarNfeOpcoes => ({
  ...opcoesRtc(relogioFixo(em)),
  ambiente: 'producao',
  ...extra,
});

async function montar(n: DadosNfe, extra: Partial<MontarNfeOpcoes> = {}, em = EM): Promise<NfeMontada> {
  const r = await montarNfe(n, opcoes(extra, em));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  return r.valor;
}

async function recusas(n: DadosNfe): Promise<[string, string, string][]> {
  const r = await montarNfe(n, opcoes({}, EM));
  return r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code, o.mensagem]);
}

const imposto = (n: NfeMontada): Record<string, unknown> =>
  (n.infNFe.det[0] as unknown as { imposto: Record<string, unknown> }).imposto;
const grupo = (n: NfeMontada): Grupo => (imposto(n).IBSCBS as { gIBSCBS: Grupo }).gIBSCBS;
const icms = (n: NfeMontada): Record<string, string> => (imposto(n).ICMS as { ICMS00: Record<string, string> }).ICMS00;
const PARCIAL = { pDifUF: '100', pDifMun: 0, pDifCBS: '60.5' } as const;
const CEM = { pDifUF: '100', pDifMun: '100', pDifCBS: '100' } as const;

describe('gDif na classificação', () => {
  test('um percentual por tributo: valor diferido no item, nos totais e fora do vNFTot', async () => {
    const m = await montar(nota({ gDif: PARCIAL }));
    expect(grupo(m)).toMatchObject({
      gIBSUF: { gDif: { pDif: '100.00', vDif: '0.50' }, vIBSUF: '0.00' },
      gIBSMun: { gDif: { pDif: '0.00', vDif: '0.00' }, vIBSMun: '0.50' },
      vIBS: '0.50',
      gCBS: { gDif: { pDif: '60.50', vDif: '62.92' }, vCBS: '41.08' },
    });
    expect(m.infNFe.total.IBSCBSTot).toMatchObject({
      gIBS: { gIBSUF: { vDif: '0.50' }, gIBSMun: { vDif: '0.00' }, vIBS: '0.50' },
      gCBS: { vDif: '62.92', vCBS: '41.08' },
    });
    expect(m.infNFe.total.vNFTot).toBe('1041.58');
    expect((m.infNFe.det[0] as { vItem?: string }).vItem).toBe('1041.58');
  });

  test('sem o campo vale a tabela do governo, e informar os mesmos percentuais dá o mesmo XML', async () => {
    for (const c of [{}, { CST: '515', cClassTrib: '515001' }]) {
      const tabela = await montar(nota(c));
      expect(tabela.infNFe.total.vNFTot).toBe('1000.00');
      expect((await montar(nota({ ...c, gDif: CEM }))).xml).toBe(tabela.xml);
    }
  });

  test('antes de 2027 o tributo não soma no total, com ou sem diferimento', async () => {
    const m = await montar(nota({ gDif: PARCIAL }), { ibsCbsNaBaseDoIcms: true }, '2026-12-18T12:00:00-03:00');
    expect(m.infNFe.total.vNFTot).toBe('1000.00');
    expect(m.avisos).toBeUndefined();
  });

  test('CST 515: o diferimento é sobre a alíquota já reduzida', async () => {
    const m = await montar(nota({ CST: '515', cClassTrib: '515001', gDif: { ...CEM, pDifCBS: '50' } }));
    expect(grupo(m).gCBS).toMatchObject({ gRed: { pAliqEfet: '4.16' }, gDif: { vDif: '20.80' }, vCBS: '20.80' });
  });

  test('recusa percentual faltando, inválido ou acima de 100, e o grupo onde ele não cabe', async () => {
    const semCbs = { pDifUF: '1', pDifMun: '1' } as unknown as NonNullable<ClassificacaoIbsCbs['gDif']>;
    expect((await recusas(nota({ gDif: semCbs }))).map(([c, code]) => [c, code])).toContainEqual([
      `${ITEM}.classificacao.gDif.pDifCBS`,
      'campo_obrigatorio',
    ]);
    expect((await recusas(nota({ gDif: { ...CEM, pDifUF: '-1' } }))).map(([c]) => c)).toContain(
      `${ITEM}.classificacao.gDif.pDifUF`,
    );
    for (const c of [
      { gDif: { ...CEM, pDifCBS: '100.01' } },
      { CST: '000', cClassTrib: '000001', gDif: CEM },
      { gDif: CEM, gRedBC: { vRedBCIBS: '10' } },
    ]) {
      const r = await recusas(nota(c));
      expect(r.map(([caminho, code]) => [caminho, code])).toEqual([[ITEM, 'ibscbs_classificacao_invalida']]);
    }
  });

  test('compra governamental em 2027: na União tudo vai para a CBS, com percentuais iguais', async () => {
    const gCompraGov = { tpEnteGov: '1', pRedutor: '39.7', tpOperGov: '1' } as const;
    const m = await montar(nota({ gDif: { pDifUF: 50, pDifMun: 50, pDifCBS: 50 } }, { gCompraGov }));
    const g = grupo(m);
    expect(g.gIBSUF).toMatchObject({ gDif: { pDif: '50.00', vDif: '0.00' }, vIBSUF: '0.00' });
    // 1000,00 x (10,40% + 0,10%) x (1 - 39,7%) = 63,32, metade diferida.
    expect(g.gCBS).toMatchObject({ gDif: { pDif: '50.00', vDif: '31.66' }, vCBS: '31.66' });
    expect(m.infNFe.total.vNFTot).toBe('1031.66');
    const [r] = await recusas(nota({ gDif: PARCIAL }, { gCompraGov }));
    expect(r?.[2]).toContain('art. 473');
  });

  test('base do ICMS: entra só o que não foi diferido, com aviso, inclusive no diferimento integral', async () => {
    const m = await montar(nota({ gDif: PARCIAL }), { ibsCbsNaBaseDoIcms: true });
    expect(icms(m).vBC).toBe('1041.58');
    expect(m.avisos?.map((a) => [a.code, a.itens])).toEqual([['icms_com_ibs_cbs_diferido', [1]]]);
    const integral = await montar(nota({ gDif: CEM }), { ibsCbsNaBaseDoIcms: true });
    expect(icms(integral).vBC).toBe('1000.00');
    expect(integral.avisos?.map((a) => a.code)).toEqual(['icms_com_ibs_cbs_diferido']);
    expect((await montar(nota({ gDif: CEM }), { ibsCbsNaBaseDoIcms: false })).avisos).toBeUndefined();
    const zero = await montar(nota({ gDif: { pDifUF: 0, pDifMun: 0, pDifCBS: 0 } }), { ibsCbsNaBaseDoIcms: true });
    expect(zero.avisos).toBeUndefined();
  });

  test('vBC do ICMS informado encerra o aviso', async () => {
    const n = nota({ gDif: PARCIAL });
    const it = n.itens[0] as Item;
    const comBase = {
      ...n,
      itens: [{ ...it, impostos: { ...it.impostos, icms: { CST: '00', orig: '0', pICMS: '18', vBC: '1105.00' } } }],
    } as DadosNfe;
    expect((await montar(comBase, { ibsCbsNaBaseDoIcms: true })).avisos).toBeUndefined();
  });

  test('cobrança: confere com o total sem o diferido', async () => {
    const cobranca = (v: string): Partial<DadosNfe> => ({
      cobranca: { duplicatas: [{ dVenc: '2027-06-03', vDup: v }] },
    });
    const op = { ibsCbsNaBaseDoIcms: false };
    expect((await montar(nota({ gDif: PARCIAL }, cobranca('1041.58')), op)).avisos).toBeUndefined();
    const cheia = await montar(nota({ gDif: PARCIAL }, cobranca('1105.00')), op);
    expect(cheia.avisos?.map((a) => a.code)).toEqual(['cobranca_difere_do_total']);
  });
});
