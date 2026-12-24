/** Grupos da NT 2025.002 v1.61 pela classificação do item: do `montarNfe` ao XML, com o schema do PL_010i. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import type { ClassificacaoIbsCbs, DadosNfe, Item, NfeMontada } from '../../src/index.ts';
import { montarNfe, rotuloDoCaminho } from '../../src/index.ts';
import type { Local } from './helpers.ts';
import { CNPJ_DEST, LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const EM = '2027-05-03T12:00:00-03:00';

function nota(classificacao: Partial<ClassificacaoIbsCbs>, produto: Partial<Item['produto']> = {}): DadosNfe {
  const base = notaRtc(LOCAIS.AM, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]);
  const it = base.itens[0] as Item;
  const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001', vBC: '1000.00', ...classificacao } };
  return {
    ...base,
    itens: [{ produto: { ...it.produto, ...produto } as Item['produto'], impostos: { ...it.impostos, ibsCbs } }],
  };
}

async function montar(n: DadosNfe, em = EM): Promise<NfeMontada> {
  const r = await montarNfe(n, { ...opcoesRtc(relogioFixo(em)), ambiente: 'producao' });
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  return r.valor;
}

async function recusas(n: DadosNfe): Promise<[string, string][]> {
  const r = await montarNfe(n, { ...opcoesRtc(relogioFixo(EM)), ambiente: 'producao' });
  return r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, /UB\w+-\d+/.exec(o.mensagem)?.[0] ?? o.code]);
}

describe('campos da NT 2025.002 v1.61 na classificação', () => {
  test('venda de bem de capital usado: a redução sai da base, e o vNFTot leva só o tributo devido', async () => {
    const gRedBC = { vRedBCIBS: '900.00', vRedBCCBS: 800 };
    const m = await montar(nota({ gRedBC }, { indBemMovelUsado: '2' }));
    expect(m.xml).toContain('<vBC>1000.00</vBC><gRedBC><vRedBCIBS>900.00</vRedBCIBS><vRedBCCBS>800.00</vRedBCCBS>');
    expect(m.infNFe.total.vNFTot).toBe('1020.90');
    expect(await recusas(nota({ gRedBC }))).toEqual([['itens[0].impostos.ibsCbs', 'UB16a-10']]);
    expect(await recusas(nota({}, { indBemMovelUsado: '3' }))).toEqual([['itens[0].impostos.ibsCbs', 'UB16a-20']]);
    expect(await recusas(nota({ gRedBC: { vRedBCIBS: 'x' } }))).toContainEqual([
      'itens[0].impostos.ibsCbs.classificacao.gRedBC.vRedBCIBS',
      'decimal_invalido',
    ]);
  });

  test('CBS zero na ZFM: exige a inscrição na Suframa e informa a CBS de fora da área', async () => {
    const n = nota({ gALCZFMCBS: { tpALCZFMCBS: '2', nProcSuframa: '12345/2026' } });
    expect(await recusas(n)).toEqual([['itens[0].impostos.ibsCbs', 'UB66a-10']]);
    const m = await montar({ ...n, emitente: { ...n.emitente, ISUFEmit: '200000008' } });
    expect(m.xml).toContain(
      '<gCBS><pCBS>0.00</pCBS><gALCZFMCBS><tpALCZFMCBS>2</tpALCZFMCBS><nProcSuframa>12345/2026</nProcSuframa><pAliqEfetRegCBS>10.40</pAliqEfetRegCBS><vTribRegCBS>104.00</vTribRegCBS></gALCZFMCBS><vCBS>0.00</vCBS></gCBS>',
    );
    expect(m.infNFe.total.vNFTot).toBe('1001.00');
  });

  test('CBS zero na ZFM: processo na Suframa fora do tamanho é erro da entrada', async () => {
    const n = nota({ gALCZFMCBS: { tpALCZFMCBS: '2', nProcSuframa: '12345' } });
    const am = { ...n, emitente: { ...n.emitente, ISUFEmit: '200000008' } } as DadosNfe;
    const r = await montarNfe(am, { ...opcoesRtc(relogioFixo(EM)), ambiente: 'producao' });
    expect(r.ok ? [] : r.ocorrencias).toContainEqual(
      expect.objectContaining({
        caminho: 'itens[0].impostos.ibsCbs.classificacao.gALCZFMCBS.nProcSuframa',
        code: 'campo_invalido',
        origem: 'entrada',
      }),
    );
  });

  test('CBS zero na ZFM: conta o município do destinatário, e não o da entrega', async () => {
    const n = nota({ gALCZFMCBS: { tpALCZFMCBS: '1' } });
    const am = { ...n, emitente: { ...n.emitente, ISUFEmit: '200000008' } } as DadosNfe;
    const local = (l: Local) => ({
      CNPJ: CNPJ_DEST,
      xLgr: 'RUA DOS TESTES',
      nro: '100',
      xBairro: 'CENTRO',
      cMun: l.cMun,
      xMun: l.xMun,
      UF: l.UF,
    });
    const { CNPJ: _, ...enderecoSp } = local(LOCAIS.SP);
    const deSp = { ...am, destinatario: { ...am.destinatario, endereco: enderecoSp } } as DadosNfe;
    expect(await recusas({ ...deSp, entrega: local(LOCAIS.AM) })).toContainEqual([
      'itens[0].impostos.ibsCbs',
      'UB66a-20',
    ]);
    await montar({ ...am, entrega: local(LOCAIS.SP) });
    const { endereco: _e, ...semEndereco } = am.destinatario as NonNullable<DadosNfe['destinatario']>;
    expect(await recusas({ ...am, destinatario: semEndereco } as DadosNfe)).toContainEqual([
      'itens[0].impostos.ibsCbs.classificacao.gALCZFMCBS',
      'campo_obrigatorio',
    ]);
  });

  test('estorno sem um dos valores é recusado, e não vira zero', async () => {
    const gEstornoCred = { vIBSEstCred: '1.00' } as never;
    expect(await recusas(nota({ CST: '410', cClassTrib: '410026', gEstornoCred }))).toContainEqual([
      'itens[0].impostos.ibsCbs.classificacao.gEstornoCred.vCBSEstCred',
      'campo_obrigatorio',
    ]);
  });

  test('transição do art. 408: a CBS sai zero com o indicador', async () => {
    const m = await montar(nota({ indTransicao408: '1' }));
    expect(m.xml).toContain('<pCBS>0.00</pCBS><indTransicao408>1</indTransicao408><vCBS>0.00</vCBS>');
  });

  const periodo = { competApur: '2027-04', vIBS: '1', vCBS: '9.5' };
  const apurada = (c: Partial<ClassificacaoIbsCbs>, ide: Partial<DadosNfe>): DadosNfe => {
    const n = nota(c);
    const item = n.itens[0] as Item;
    const { vBC: _, ...classificacao } = (item.impostos.ibsCbs as { classificacao: ClassificacaoIbsCbs }).classificacao;
    return { ...n, ...ide, itens: [{ ...item, impostos: { ...item.impostos, ibsCbs: { classificacao } } }] };
  };

  test('transferência de crédito: só o que foi apurado, sem base, na nota de débito 01', async () => {
    const c = { CST: '800', cClassTrib: '800002', gTransfCred: periodo };
    const m = await montar(apurada(c, { finNFe: '6', tpNFDebito: '01' }));
    expect(m.xml).toContain(
      '<IBSCBS><CST>800</CST><cClassTrib>800002</cClassTrib><gTransfCred><competApur>2027-04</competApur>' +
        '<vIBS>1.00</vIBS><vCBS>9.50</vCBS></gTransfCred></IBSCBS>',
    );
    // Fora da nota que transfere crédito, e sem o grupo.
    expect(await recusas(apurada(c, {}))).toContainEqual(['itens[0].impostos.ibsCbs', 'UB106-30']);
    expect(
      await recusas(
        apurada({ ...c, gTransfCred: { ...periodo, vIBS: 0, vCBS: 0 } }, { finNFe: '6', tpNFDebito: '01' }),
      ),
    ).toEqual([['itens[0].impostos.ibsCbs', 'UB106-40']]);
  });

  test('nota de débito sem o tipo: o campo que falta aparece junto com a recusa da calculadora', async () => {
    const c = { CST: '800', cClassTrib: '800002', gTransfCred: periodo };
    const r = await recusas(apurada(c, { finNFe: '6' }));
    expect(r).toContainEqual(['tpNFDebito', 'campo_obrigatorio']);
    expect(rotuloDoCaminho('tpNFDebito')).toBe('Tipo da nota de débito');
  });

  test('ajuste de competência na CST 811', async () => {
    const m = await montar(
      apurada({ CST: '811', cClassTrib: '811001', gAjusteCompet: periodo }, { finNFe: '6', tpNFDebito: '02' }),
    );
    expect(m.xml).toContain(
      '<gAjusteCompet><competApur>2027-04</competApur><vIBS>1.00</vIBS><vCBS>9.50</vCBS></gAjusteCompet></IBSCBS>',
    );
  });

  test('crédito presumido da Zona Franca na nota de crédito 02', async () => {
    const zfm = { competApur: '2027-04', tpCredPresIBSZFM: '2', vCredPresIBSZFM: '123.4' } as const;
    const c = { CST: '810', cClassTrib: '810001', gCredPresIBSZFM: zfm };
    // A nota de crédito 02 só existe a partir de 2029 (B25.2-30).
    const m = await montar(apurada(c, { finNFe: '5', tpNFCredito: '02', tpNF: '0' }), '2029-05-03T12:00:00-03:00');
    expect(m.xml).toContain(
      '<cClassTrib>810001</cClassTrib><gCredPresIBSZFM><competApur>2027-04</competApur>' +
        '<tpCredPresIBSZFM>2</tpCredPresIBSZFM><vCredPresIBSZFM>123.40</vCredPresIBSZFM></gCredPresIBSZFM></IBSCBS>',
    );
    const invalido = {
      ...c,
      gCredPresIBSZFM: { competApur: '04/2027', tpCredPresIBSZFM: '5' as '4', vCredPresIBSZFM: 'x' },
    };
    const p = 'itens[0].impostos.ibsCbs.classificacao.gCredPresIBSZFM';
    const r = await recusas(apurada(invalido, { finNFe: '5', tpNFCredito: '02', tpNF: '0' }));
    for (const [campo, code] of [
      ['competApur', 'campo_invalido'],
      ['tpCredPresIBSZFM', 'campo_invalido'],
      ['vCredPresIBSZFM', 'decimal_invalido'],
    ] as const)
      expect(r).toContainEqual([`${p}.${campo}`, code]);
  });

  test('grupo apurado em CST que não o admite é recusado', async () => {
    expect(await recusas(nota({ gTransfCred: periodo }))).toEqual([
      ['itens[0].impostos.ibsCbs', 'ibscbs_classificacao_invalida'],
    ]);
  });
});
