/** Crédito presumido do IBS e da CBS pela classificação do item (`gCredPresOper`), do `montarNfe` ao XML. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import type { ClassificacaoIbsCbs, DadosNfe, Item, MontarNfeOpcoes, NfeMontada } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const EM = '2027-05-03T12:00:00-03:00';
const ITEM = 'itens[0].impostos.ibsCbs';
const CREDITO = `${ITEM}.classificacao.gCredPresOper`;
type Credito = NonNullable<ClassificacaoIbsCbs['gCredPresOper']>;
type Grupo = { gIBSCBS?: { vIBS: string; gCBS: { vCBS: string } }; gCredPresOper: Record<string, unknown> };

function nota(
  c: Partial<ClassificacaoIbsCbs>,
  extra: Partial<DadosNfe> = {},
  produto: Partial<Item['produto']> = {},
): DadosNfe {
  const base = notaRtc(LOCAIS.AM, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]);
  const it = base.itens[0] as Item;
  const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001', vBC: '1000.00', ...c } };
  return {
    ...base,
    itens: [{ produto: { ...it.produto, ...produto } as Item['produto'], impostos: { ...it.impostos, ibsCbs } }],
    ...extra,
  };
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

async function recusas(n: DadosNfe, em = EM): Promise<[string, string][]> {
  const r = await montarNfe(n, opcoes({}, em));
  return r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, /UB\w+-\d+/.exec(o.mensagem)?.[0] ?? o.code]);
}

const imposto = (n: NfeMontada): Record<string, unknown> =>
  (n.infNFe.det[0] as unknown as { imposto: Record<string, unknown> }).imposto;
const grupo = (n: NfeMontada): Grupo => imposto(n).IBSCBS as Grupo;
const vBCdoIcms = (n: NfeMontada): string | undefined =>
  (imposto(n).ICMS as { ICMS00: Record<string, string> }).ICMS00.vBC;
const codigos = (n: NfeMontada): string[] | undefined => n.avisos?.map((a) => a.code);

/** Automotivo (art. 311): só CBS, não deduz. */
const AUTO: Credito = { cCredPres: '05', vBCCredPres: '1000.00', gCBSCredPres: { pCredPres: '11.60' } };
const automotivo = (g: Partial<Credito> = {}, extra: Partial<DadosNfe> = {}): DadosNfe =>
  nota({ cClassTrib: '000003', gCredPresOper: { ...AUTO, ...g } }, extra);
/** Bem móvel usado (art. 171): os dois tributos, com declaração de pagamento, e o do IBS é deduzido. */
const USADO: Credito = {
  cCredPres: '04',
  vBCCredPres: '600.00',
  gIBSCredPres: { pCredPres: '0.10' },
  gCBSCredPres: { pCredPres: '10.40' },
  declaracaoDePagamento: true,
};
const revenda = (g: Partial<Credito> = {}, extra: Partial<DadosNfe> = {}): DadosNfe =>
  nota({ gCredPresOper: { ...USADO, ...g } }, extra, { indBemMovelUsado: '1' });
const compra = (g: Partial<Credito>): DadosNfe =>
  nota({ CST: '410', cClassTrib: '410017', gCredPresOper: { ...USADO, ...g } }, { tpNF: '0' }, {
    indBemMovelUsado: '1',
    CFOP: '1102',
  } as Partial<Item['produto']>);
const semIcms = { ibsCbsNaBaseDoIcms: false };

describe('gCredPresOper na classificação', () => {
  test('crédito que não é deduzido: vai no grupo e no total, e o comprador paga o mesmo', async () => {
    const m = await montar(automotivo(), semIcms);
    expect(grupo(m).gCredPresOper).toEqual({
      vBCCredPres: '1000.00',
      cCredPres: '05',
      gCBSCredPres: { pCredPres: '11.60', vCredPres: '116.00' },
    });
    expect(m.infNFe.total.IBSCBSTot).toMatchObject({ gCBS: { vCBS: '104.00', vCredPres: '116.00' } });
    expect(m.infNFe.total.vNFTot).toBe('1105.00');
    expect(m.avisos).toBeUndefined();
  });

  test('revenda de bem usado: só o IBS é deduzido, no item, no vItem e no vNFTot', async () => {
    const m = await montar(revenda(), semIcms);
    // vIBS = 0,50 + 0,50 - 0,60 (UB54a-10). A CBS não tem dedução na fórmula dela (UB67-10).
    expect(grupo(m)).toMatchObject({ gIBSCBS: { vIBS: '0.40', gCBS: { vCBS: '104.00' } } });
    expect(m.xml).toContain('<xDecPag>Declaro, para fins de apropriação do crédito presumido solicitado');
    expect(m.infNFe.total.IBSCBSTot).toMatchObject({
      gIBS: { vIBS: '0.40', vCredPres: '0.60' },
      gCBS: { vCredPres: '62.40' },
    });
    expect((m.infNFe.det[0] as { vItem?: string }).vItem).toBe('1104.40');
    expect(m.infNFe.total.vNFTot).toBe('1104.40');
    expect(await recusas(revenda({ vBCCredPres: '1000.01', gIBSCredPres: { pCredPres: '1' } }))).toEqual([
      [ITEM, 'UB54a-10'],
    ]);
  });

  test('a declaração de pagamento nunca é presumida: sem ela, a regra recusa a partir da data dela', async () => {
    const { declaracaoDePagamento: _, ...sem } = USADO;
    const n = nota({ gCredPresOper: sem }, {}, { indBemMovelUsado: '1' });
    expect(await recusas(n)).toEqual([[ITEM, 'UB122a-20']]);
    expect((await montar(n, semIcms, '2027-03-10T12:00:00-03:00')).xml).not.toContain('xDecPag');
    expect(await recusas(automotivo({ declaracaoDePagamento: true }))).toEqual([
      [ITEM, 'ibscbs_classificacao_invalida'],
    ]);
  });

  test('compra de bem usado: a condição suspensiva da CBS vale em 2027, a do IBS só em 2033', async () => {
    const cbs = { pCredPres: '10.40', condicional: true } as const;
    const m = await montar(compra({ gIBSCredPres: { pCredPres: 0 }, gCBSCredPres: cbs }));
    expect(grupo(m).gCredPresOper).toMatchObject({
      gIBSCredPres: { pCredPres: '0.00', vCredPres: '0.00' },
      gCBSCredPres: { vCredPresCondSus: '62.40' },
    });
    expect(m.infNFe.total.IBSCBSTot).toMatchObject({ gCBS: { vCredPres: '0.00', vCredPresCondSus: '62.40' } });
    expect(m.infNFe.total.vNFTot).toBe('1000.00');
    expect(m.avisos).toBeUndefined();
    expect(
      await recusas(compra({ gIBSCredPres: { pCredPres: '0.10', condicional: true }, gCBSCredPres: cbs })),
    ).toEqual([[ITEM, 'UB126-10']]);
    expect(codigos(await montar(compra({})))).toEqual(['credito_presumido_a_conferir']);
  });

  test('condição suspensiva na saída é recusada no campo', async () => {
    expect(await recusas(revenda({ gCBSCredPres: { pCredPres: '10.40', condicional: true } }))).toContainEqual([
      `${CREDITO}.gCBSCredPres.condicional`,
      'campo_invalido',
    ]);
  });

  test('códigos da ZFM: valem com a inscrição do emitente na Suframa', async () => {
    const c: Credito = { cCredPres: '7', vBCCredPres: 1000, gIBSCredPres: { pCredPres: '0.05' } };
    const n = nota({ gCredPresOper: c });
    expect(await recusas(n)).toEqual([[ITEM, 'ibscbs_classificacao_invalida']]);
    const m = await montar({ ...n, emitente: { ...n.emitente, ISUFEmit: '200000008' } }, semIcms);
    expect(grupo(m)).toMatchObject({ gCredPresOper: { cCredPres: '07' }, gIBSCBS: { vIBS: '0.50' } });
    expect(m.infNFe.total.vNFTot).toBe('1104.50');
  });

  test('recusa código só por evento, inexistente, fora de vigência e tributo que o código não tem', async () => {
    const residuo = { CST: '410', cClassTrib: '410016' };
    const so = {
      cCredPres: '03',
      vBCCredPres: 100,
      gCBSCredPres: { pCredPres: 7 },
      declaracaoDePagamento: true,
    } as const;
    expect(await recusas(nota({ ...residuo, gCredPresOper: so }))).toContainEqual([ITEM, 'UB122-12']);
    for (const g of [{ cCredPres: '99' }, { gIBSCredPres: { pCredPres: 1 } }])
      expect(await recusas(automotivo(g))).toEqual([[ITEM, 'ibscbs_classificacao_invalida']]);
    expect(await recusas(automotivo(), '2026-12-18T12:00:00-03:00')).toEqual([[ITEM, 'ibscbs_classificacao_invalida']]);
    expect(await recusas(nota({ gCredPresOper: AUTO }))).toEqual([[ITEM, 'ibscbs_classificacao_invalida']]);
  });

  test('erros da entrada no campo; o código sozinho segue recusado', async () => {
    const semBase = { cCredPres: '5x', gCBSCredPres: { pCredPres: '1.23456' } } as unknown as Credito;
    const r = await recusas(nota({ cClassTrib: '000003', gCredPresOper: semBase }));
    expect(r).toContainEqual([`${CREDITO}.cCredPres`, 'campo_invalido']);
    expect(r).toContainEqual([`${CREDITO}.vBCCredPres`, 'campo_obrigatorio']);
    expect(r).toContainEqual([`${CREDITO}.gCBSCredPres.pCredPres`, 'decimal_invalido']);
    expect(await recusas(nota({ cClassTrib: '000003', cCredPres: '05' }))).toEqual([[ITEM, 'ibscbs_nao_suportado']]);
    const dois = nota({ cClassTrib: '000003', cCredPres: '06', gCredPresOper: AUTO });
    expect(await recusas(dois)).toContainEqual([`${ITEM}.classificacao.cCredPres`, 'campo_invalido']);
  });
});

describe('crédito presumido com o resto da nota', () => {
  test('base do ICMS: leva o IBS já deduzido, com aviso; crédito sem dedução não muda nada', async () => {
    const m = await montar(revenda(), { ibsCbsNaBaseDoIcms: true });
    expect(vBCdoIcms(m)).toBe('1104.40');
    expect(codigos(m)).toEqual(['icms_com_ibs_deduzido']);
    const auto = await montar(automotivo(), { ibsCbsNaBaseDoIcms: true });
    expect(vBCdoIcms(auto)).toBe('1105.00');
    expect(auto.avisos).toBeUndefined();
  });

  test('cobrança: confere com o total já deduzido', async () => {
    const cobranca = (v: string): Partial<DadosNfe> => ({
      cobranca: { duplicatas: [{ dVenc: '2027-06-03', vDup: v }] },
    });
    expect((await montar(revenda({}, cobranca('1104.40')), semIcms)).avisos).toBeUndefined();
    expect(codigos(await montar(revenda({}, cobranca('1105.00')), semIcms))).toEqual(['cobranca_difere_do_total']);
  });

  test('compra governamental: deduz do IBS que ficou no item, e recusa quando não sobra IBS', async () => {
    const gov = (tpEnteGov: '1' | '2'): Partial<DadosNfe> => ({
      gCompraGov: { tpEnteGov, pRedutor: '39.7', tpOperGov: '1' },
    });
    const n = await montar(revenda({}, gov('2')), semIcms);
    expect(grupo(n).gIBSCBS?.vIBS).toBe('0.00');
    expect(await recusas(revenda({}, gov('1')))).toEqual([[ITEM, 'UB54a-10']]);
  });

  test('devolução: a nota sai com aviso, pela classificação e pelo grupo pronto', async () => {
    const devolucao = {
      finNFe: '4',
      NFref: [{ refNFe: '35261011222333000181550010000000011000000010' }],
    } as unknown as Partial<DadosNfe>;
    const n = automotivo({}, devolucao);
    const it = { ...(n.itens[0] as Item), produto: { ...(n.itens[0] as Item).produto, CFOP: '5202' } } as Item;
    const m = await montar({ ...n, itens: [it] }, semIcms);
    expect(codigos(m)).toContain('credito_presumido_a_conferir');
    const pronta = { ...it, impostos: { ...it.impostos, ibsCbs: { grupo: imposto(m).IBSCBS } } } as Item;
    const p = await montar({ ...n, itens: [pronta] }, semIcms);
    expect(p.xml).toBe(m.xml);
    // Só o item calculado manda conferir os grupos da origem.
    expect(codigos(m)).toContain('devolucao_a_conferir');
    expect(p.avisos).toEqual(m.avisos?.filter((a) => a.code !== 'devolucao_a_conferir'));
  });
});
