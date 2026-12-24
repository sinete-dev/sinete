/** Monofasia de combustíveis (CST 620) pela classificação do item: do `montarNfe` ao XML, com o schema do PL_010i. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import { montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, Item, MonofasiaIbsCbs, NfeMontada } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CNPJ_EMIT, LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const EM = '2027-05-03T12:00:00-03:00';

function nota(cClassTrib: string, gIBSCBSMono?: MonofasiaIbsCbs, vBC?: string): DadosNfe {
  const base = notaRtc(LOCAIS.SP, [{ CST: '620', cClassTrib, base: '6000.00' }]);
  const it = base.itens[0] as Item;
  return {
    ...base,
    itens: [
      {
        produto: {
          ...it.produto,
          NCM: '27101259',
          uCom: 'L',
          qCom: '1000',
          vUnCom: '6.00',
          comb: { cProdANP: '320102001', descANP: 'GASOLINA C COMUM', UFCons: 'SP' },
        } as Item['produto'],
        impostos: {
          ...it.impostos,
          ibsCbs: {
            classificacao: { CST: '620', cClassTrib, ...(gIBSCBSMono && { gIBSCBSMono }), ...(vBC && { vBC }) },
          },
        },
      },
    ],
  };
}

const montarEm = (n: DadosNfe, em = EM) => montarNfe(n, { ...opcoesRtc(relogioFixo(em)), ambiente: 'producao' });
async function montar(n: DadosNfe, em = EM): Promise<NfeMontada> {
  const r = await montarEm(n, em);
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  return r.valor;
}
async function recusas(n: DadosNfe, em = EM): Promise<[string, string][]> {
  const r = await montarEm(n, em);
  return r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, /UB\w+-\d+/.exec(o.mensagem)?.[0] ?? o.code]);
}

const PADRAO: MonofasiaIbsCbs = {
  gIBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000', pAliqMonoUF: 0.05, pAliqMonoMun: '0.05' } },
  gCBSMonoAdRem: { gMonoPadrao: { adRemCBS: '0.6531' } },
};

describe('monofasia na classificação', () => {
  test('sem vBC, com a quantidade do item: grupo, totais e vNFTot', async () => {
    const m = await montar(nota('620001', PADRAO));
    expect(m.xml).toContain(
      '<IBSCBS><CST>620</CST><cClassTrib>620001</cClassTrib><gIBSCBSMono><gIBSMonoAdValorem><gMonoPadrao><vBCMono>6000.00</vBCMono><pAliqMonoUF>0.05</pAliqMonoUF><vIBSMonoUF>3.00</vIBSMonoUF><pAliqMonoMun>0.05</pAliqMonoMun><vIBSMonoMun>3.00</vIBSMonoMun><vIBSMono>6.00</vIBSMono></gMonoPadrao></gIBSMonoAdValorem><gCBSMonoAdRem><gMonoPadrao><qBCMono>1000.0000</qBCMono><adRemCBS>0.6531</adRemCBS><vCBSMono>653.10</vCBSMono></gMonoPadrao></gCBSMonoAdRem><vTotIBSMonoItem>6.00</vTotIBSMonoItem><vTotCBSMonoItem>653.10</vTotCBSMonoItem></gIBSCBSMono></IBSCBS>',
    );
    expect(m.xml).toContain('<gMono><vIBSMono>6.00</vIBSMono><vCBSMono>653.10</vCBSMono>');
    expect(m.infNFe.total.vNFTot).toBe('6659.10');
    // A alíquota é sempre de quem emite, e a nota montada diz isso.
    expect(m.aliquotasInformadas?.map((a) => [a.nItem, a.tributo, a.campo, Number(a.valor)])).toEqual([
      [1, 'IBSUF', 'gIBSMonoAdValorem.gMonoPadrao.pAliqMonoUF', 0.05],
      [1, 'IBSMun', 'gIBSMonoAdValorem.gMonoPadrao.pAliqMonoMun', 0.05],
      [1, 'CBS', 'gCBSMonoAdRem.gMonoPadrao.adRemCBS', 0.6531],
    ]);
  });

  test('em 2026 a CBS vai por percentual, e não muda o total; a forma de 2027 é recusada', async () => {
    const m = await montar(
      nota('620001', {
        gIBSMonoAdValorem: PADRAO.gIBSMonoAdValorem as never,
        gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000', pAliqMonoCBS: '0.90' } },
      }),
      '2026-12-10T12:00:00-03:00',
    );
    expect(m.xml).toContain('<vCBSMono>54.00</vCBSMono>');
    expect(m.infNFe.total.vNFTot ?? m.infNFe.total.ICMSTot.vNF).toBe('6000.00');
    expect((await recusas(nota('620001', PADRAO), '2026-12-10T12:00:00-03:00')).map((r) => r[1])).toEqual([
      'UB95a-10',
      'UB100-20',
    ]);
  });

  test('janeiro de 2027: a CBS vai por percentual no regime de 2026 e por unidade no de 2027', async () => {
    const percentual = nota('620001', {
      gIBSMonoAdValorem: PADRAO.gIBSMonoAdValorem as never,
      gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000', pAliqMonoCBS: '0.90' } },
    });
    const em = '2027-01-15T12:00:00-03:00';
    const emRegime = async (
      n: DadosNfe,
      regimeDaVirada: '2026' | '2027',
      ambiente: 'homologacao' | 'producao' = 'homologacao',
    ) => {
      const r = await montarNfe(n, { ...opcoesRtc(relogioFixo(em)), ambiente, regimeDaVirada });
      return r.ok
        ? {
            total: r.valor.infNFe.total.vNFTot,
            nt: r.valor.virada?.recusasPelaNt.map((v) => v.regra),
            avisos: r.valor.avisos?.filter((a) => a.code === 'regime_fora_do_comunicado').map((a) => a.itens) ?? [],
          }
        : r.ocorrencias.map((o) => /UB\w+-\d+/.exec(o.mensagem)?.[0] ?? o.code);
    };
    const recusasNt = ['UB95a-20', 'UB100-10'];
    expect(await emRegime(percentual, '2026')).toEqual({ total: '6000.00', nt: recusasNt, avisos: [[1]] });
    expect(await emRegime(nota('620001', PADRAO), '2027')).toEqual({ total: '6659.10', nt: [], avisos: [] });
    expect(await emRegime(percentual, '2027')).toEqual(['UB95a-20', 'UB100-10']);
    // Em produção, a UB95a-20 e a UB100-10 só começam em 01/03/2027 (v1.62). Na homologação, as outras duas não valem.
    expect(await emRegime(percentual, '2026', 'producao')).toEqual({ total: '6000.00', nt: [], avisos: [[1]] });
    expect(await emRegime(nota('620001', PADRAO), '2026', 'producao')).toEqual(['UB95a-10', 'UB100-20']);
  });

  test('diferença de mistura e cClassTrib sem grupo monofásico passam no schema', async () => {
    const m = await montar(
      nota('620004', {
        gIBSMonoAdValorem: {
          gMonoRet: { vIBSMonoRet: '6' },
          gpBioDiferenca: { vRefBioComb: '3.5', pAliqIBSBioComb: '0.1' },
        },
        gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700' }, gpBioDiferenca: { adRemCBSBioComb: '0.2418' } },
        mistura: { pBio: 32, pBioObrig: 30 },
      }),
    );
    expect(m.xml).toContain('<qBCBioComb>28.5714</qBCBioComb>');
    expect(m.infNFe.total.vNFTot).toBe('6000.00');
    expect(m.aliquotasInformadas?.map((a) => a.tributo)).toEqual(['IBS', 'CBS']);
    const semAliquota = await montar(nota('620007', {}));
    expect(semAliquota.aliquotasInformadas).toBeUndefined();
    expect(semAliquota.xml).toContain(
      '<gIBSCBSMono><vTotIBSMonoItem>0.00</vTotIBSMonoItem><vTotCBSMonoItem>0.00</vTotCBSMonoItem></gIBSCBSMono>',
    );
  });

  test('complemento sem a origem: avisa com alíquota calculada, não no combustível já recolhido', async () => {
    const complemento = async (cClassTrib: string, mono: MonofasiaIbsCbs): Promise<unknown> =>
      (
        await montar({
          ...nota(cClassTrib, mono),
          finNFe: '2',
          referenciadas: [{ refNFe: '35260911222333000181550010000001231000000013' }],
        })
      ).avisos
        ?.map((a) => a.code)
        .filter((c) => c === 'devolucao_sem_origem') ?? [];
    expect(await complemento('620001', PADRAO)).toEqual(['devolucao_sem_origem']);
    const retido: MonofasiaIbsCbs = {
      gIBSMonoAdValorem: { gMonoRet: { vIBSMonoRet: '6' } },
      gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700' } },
    };
    expect(await complemento('620006', retido)).toEqual([]);
    expect(await complemento('620007', {})).toEqual([]);
  });

  test('mistura de etanol: o pBio do item contra a tabela oficial, pelo dia do fato gerador', async () => {
    const mistura = (cClassTrib: string, pBio: string, pBioObrig: string, comb: object = { pBio }): DadosNfe => {
      const d = nota(cClassTrib, {
        gIBSMonoAdValorem: {
          gMonoRet: { vIBSMonoRet: '6' },
          gpBioDiferenca: { vRefBioComb: '3.5', pAliqIBSBioComb: '0.1' },
        },
        gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700' }, gpBioDiferenca: { adRemCBSBioComb: '0.2418' } },
        mistura: { pBio, pBioObrig },
      });
      const especifico = { comb: { cProdANP: '320102001', descANP: 'GASOLINA C COMUM', UFCons: 'SP', ...comb } };
      const itens = d.itens.map((i) => ({ ...i, produto: { ...i.produto, especifico } as Item['produto'] }));
      return { ...d, itens };
    };
    const ids = async (n: DadosNfe, em: string): Promise<string[]> => (await recusas(n, em)).map((r) => r[1]);
    const marco = '2027-03-22T12:00:00-03:00';
    expect(await ids(mistura('620004', '34', '32'), marco)).toEqual([]);
    expect(await ids(mistura('620005', '30', '32'), marco)).toEqual([]);
    // Obrigatório de antes de 01/08/2026: a mistura não passa da obrigatória de hoje, e a quantidade também difere.
    const velha = mistura('620004', '32', '30');
    expect(await ids(velha, marco)).toEqual(['UB14-30', 'UB94a-10', 'UB99a-10']);
    // As regras da quantidade só valem em produção em 22/03/2027.
    expect(await ids(velha, '2027-03-21T12:00:00-03:00')).toEqual(['UB14-30']);
    // Sem o pBio no item, não há o que conferir.
    expect(await ids(mistura('620004', '32', '30', {}), marco)).toEqual([]);
  });

  test('devolução: a CBS por percentual só vale para nota de origem anterior a 2027, no cabeçalho ou no item', async () => {
    const chave = (aamm: string): string =>
      montarChaveAcesso({
        cUF: '35',
        aamm,
        emitente: CNPJ_EMIT,
        mod: '55',
        serie: 1,
        nNF: 10,
        tpEmis: 1,
        cNF: '12345670',
      });
    const base = nota('620001', {
      gIBSMonoAdValorem: PADRAO.gIBSMonoAdValorem as never,
      gCBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000', pAliqMonoCBS: '0.90' } },
    });
    const devolver = (aamm: string): DadosNfe => ({
      ...base,
      finNFe: '4',
      referenciadas: [{ refNFe: chave(aamm) }],
      itens: base.itens.map((it) => ({ ...it, produto: { ...it.produto, CFOP: '5202' } as Item['produto'] })),
    });
    const daForma = async (n: DadosNfe) => (await recusas(n)).map((r) => r[1]).filter((id) => /^UB(95a|100)-/.test(id));
    expect(await daForma(devolver('2612'))).toEqual([]);
    expect(await daForma(devolver('2702'))).toEqual(['UB95a-20', 'UB100-10']);
    const { referenciadas: _, ...semCabecalho } = devolver('2612');
    const noItem = (aamm: string): DadosNfe => ({
      ...semCabecalho,
      itens: semCabecalho.itens.map((it) => ({ ...it, DFeReferenciado: { chaveAcesso: chave(aamm), nItem: 1 } })),
    });
    expect(await daForma(noItem('2612'))).toEqual([]);
    expect(await daForma(noItem('2702'))).toEqual(['UB95a-20', 'UB100-10']);
    // Com a origem informada, a devolução repete a forma dela, e a leitura da NT sai à parte.
    const deJaneiro = { ...devolver('2701'), origemIbsCbs: { fatoGerador: '2027-01-15', regime: '2026' } } as DadosNfe;
    const m = await montar(deJaneiro);
    expect(m.infNFe.total.vNFTot).toBe('6000.00');
    expect(m.virada?.recusasPelaNt.map((v) => v.regra)).toEqual(['UB95a-20', 'UB100-10']);
    const deDezembro = await montar({ ...devolver('2612'), origemIbsCbs: { fatoGerador: '2026-12-10' } });
    expect(deDezembro.infNFe.total.vNFTot).toBe('6000.00');
  });

  test('número inválido aponta o campo; sem o grupo, a mensagem diz qual informar', async () => {
    const g = 'itens[0].impostos.ibsCbs.classificacao.gIBSCBSMono';
    const ruim = { ...PADRAO, gCBSMonoAdRem: { gMonoPadrao: { qBCMono: 'x', adRemCBS: '0.65312' } } };
    expect(await recusas(nota('620001', ruim))).toEqual(
      expect.arrayContaining([
        [`${g}.gCBSMonoAdRem.gMonoPadrao.qBCMono`, 'decimal_invalido'],
        [`${g}.gCBSMonoAdRem.gMonoPadrao.adRemCBS`, expect.stringMatching(/^decimal/)],
      ]),
    );
    const nulo = { gCBSMonoAdRem: { gMonoPadrao: { adRemCBS: null } } } as unknown as MonofasiaIbsCbs;
    expect((await recusas(nota('620001', nulo)))[0]?.[0]).toBe(`${g}.gCBSMonoAdRem.gMonoPadrao.adRemCBS`);
    const semGrupo = await montarEm(nota('620001'));
    expect(semGrupo.ok ? '' : semGrupo.ocorrencias[0]?.mensagem).toContain('620 gIBSCBSMono');
    expect(await recusas(nota('620001', undefined, '6000'))).toEqual([
      ['itens[0].impostos.ibsCbs', 'ibscbs_classificacao_invalida'],
    ]);
    // Diferimento da monofasia: o leiaute não tem o grupo.
    expect(await recusas(nota('620003', PADRAO))).toEqual([
      ['itens[0].impostos.ibsCbs', 'ibscbs_regime_nao_suportado'],
    ]);
  });
});
