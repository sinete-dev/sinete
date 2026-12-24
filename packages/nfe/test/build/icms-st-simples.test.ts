/**
 * ICMS-ST do optante do Simples: base × (1 + MVA) × alíquota interna - dedução, em que a dedução é a alíquota interna ou
 * interestadual sobre a operação própria (Resolução CGSN 140/2018, art. 28, §§ 2º e 3º; Convênio ICMS 142/2018, cláusula
 * décima terceira, § 1º). Item de 10 × 1,50 = 15,00: a operação própria interna a 18% é 2,70, e a interestadual a 12%, 1,80.
 */
import { describe, expect, test } from 'bun:test';
import type { DadosNfe, Icms, IcmsSt, NfeMontada, ResultadoMontagemNfe } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CNPJ_DEST, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const MVA: IcmsSt = { modBCST: '4', pMVAST: '40', pICMSST: '18' };
const REF = '35261211222333000181550010000001221000001222';
const DEDUCAO = 'itens[0].impostos.icms.st.vICMSDeducaoST';

const INTERNA: Partial<DadosNfe> = { destinatario: DEST_CONTRIBUINTE };
const INTERESTADUAL: Partial<DadosNfe> = {
  idDest: '2',
  destinatario: {
    CNPJ: CNPJ_DEST,
    xNome: 'CLIENTE SINTETICO',
    indIEDest: '1',
    IE: '12345674',
    endereco: { xLgr: 'RUA', nro: '1', xBairro: 'BAIRRO', cMun: '3304557', xMun: 'RIO DE JANEIRO', UF: 'RJ' },
  },
};

function montar(icms: Icms, extra: Partial<DadosNfe> = INTERNA, CRT: '1' | '3' = '1'): Promise<ResultadoMontagemNfe> {
  const base = nota({ ...extra, itens: [item({}, icms)] });
  return montarNfe({ ...base, emitente: { ...base.emitente, CRT } }, opcoes());
}

async function ok(icms: Icms, extra?: Partial<DadosNfe>, crt?: '1' | '3'): Promise<NfeMontada> {
  const r = await montar(icms, extra, crt);
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  return r.valor;
}

/** Grupo do ICMS do item, com o vST e o vNF da nota. */
function lido(n: NfeMontada): Record<string, string> {
  const det = n.infNFe.det[0] as unknown as { imposto: { ICMS: Record<string, Record<string, string>> } };
  const { vST, vNF } = n.infNFe.total.ICMSTot;
  return { ...Object.values(det.imposto.ICMS)[0], vST, vNF };
}

describe('ICMS-ST do Simples', () => {
  const casos: readonly [string, IcmsSt, Partial<DadosNfe>, Record<string, string>][] = [
    ['interna com MVA', { ...MVA, vICMSDeducaoST: '2.70' }, INTERNA, { vICMSST: '1.08', vST: '1.08', vNF: '16.08' }],
    ['interestadual', { ...MVA, vICMSDeducaoST: '1.80' }, INTERESTADUAL, { vICMSST: '1.98', vNF: '16.98' }],
    [
      'pauta',
      { modBCST: '5', vBCST: '25', pICMSST: '18', vICMSDeducaoST: '2.70' },
      INTERNA,
      { vBCST: '25.00', vICMSST: '1.80', vNF: '16.80' },
    ],
    [
      'redução da base',
      { ...MVA, pRedBCST: '10', vICMSDeducaoST: '2.70' },
      INTERNA,
      { vBCST: '18.90', vICMSST: '0.70', vNF: '15.70' },
    ],
    [
      'FCP-ST, que não entra na dedução do ICMS',
      { ...MVA, pFCPST: '2', vICMSDeducaoST: '2.70' },
      INTERNA,
      { vICMSST: '1.08', vFCPST: '0.42', vNF: '16.50' },
    ],
    ['dedução maior que a retenção', { ...MVA, vICMSDeducaoST: '5.00' }, INTERNA, { vICMSST: '0.00', vNF: '15.00' }],
  ];
  for (const [nome, st, extra, esperado] of casos) {
    test(`${nome}: abate a dedução, e sem ela recusa`, async () => {
      expect(lido(await ok({ CSOSN: '202', orig: '0', st }, extra))).toMatchObject(esperado);
      const { vICMSDeducaoST: _, ...semDeducao } = st;
      const r = await montar({ CSOSN: '202', orig: '0', st: semDeducao }, extra);
      expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([[DEDUCAO, 'campo_obrigatorio']]);
    });
  }

  test('a mensagem ensina a conta', async () => {
    const r = await montar({ CSOSN: '202', orig: '0', st: MVA });
    if (r.ok) throw new Error('esperava ocorrência');
    expect(r.ocorrencias[0]?.mensagem).toContain('alíquota interna ou interestadual × valor da operação própria');
  });

  test('finalidades 1 a 4: recusa sem a dedução, abate com ela e aceita a retenção informada', async () => {
    for (const finNFe of ['1', '2', '3', '4'] as const) {
      const extra: Partial<DadosNfe> = {
        ...INTERNA,
        finNFe,
        ...(finNFe === '1' ? {} : { referenciadas: [{ refNFe: REF }] }),
      };
      const r = await montar({ CSOSN: '202', orig: '0', st: MVA }, extra);
      expect(r.ok ? [] : r.ocorrencias.map((o) => o.caminho)).toEqual([DEDUCAO]);
      for (const st of [
        { ...MVA, vICMSDeducaoST: '2.70' },
        { ...MVA, vICMSST: '1.08' },
      ]) {
        expect(lido(await ok({ CSOSN: '202', orig: '0', st }, extra))).toMatchObject({ vST: '1.08', vNF: '16.08' });
      }
    }
  });

  test('900 com pICMS malformado acusa só o formato', async () => {
    for (const pICMS of ['18,0', '18.12345']) {
      const r = await montar({ CSOSN: '900', orig: '0', pICMS, st: MVA });
      expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([
        ['itens[0].impostos.icms.pICMS', 'decimal_invalido'],
      ]);
    }
  });

  test('900 com ICMS próprio malformado: nem a ST informada nem o vICMS trazem uma segunda ocorrência', async () => {
    const casos = [
      { entrada: { pICMS: '18,0', st: { ...MVA, vICMSST: '1.08' } }, campo: 'pICMS' },
      { entrada: { pICMS: '18', vICMS: '2,70', vBC: '0', st: MVA }, campo: 'vICMS' },
    ];
    for (const { entrada, campo } of casos) {
      const r = await montar({ CSOSN: '900', orig: '0', ...entrada });
      expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([
        [`itens[0].impostos.icms.${campo}`, 'decimal_invalido'],
      ]);
    }
  });

  test('o crédito do 201 não é a dedução', async () => {
    const icms: Icms = { CSOSN: '201', orig: '0', pCredSN: '1', st: { ...MVA, vICMSDeducaoST: '2.70' } };
    expect(lido(await ok(icms))).toMatchObject({ vCredICMSSN: '0.15', vICMSST: '1.08' });
    const r = await montar({ ...icms, st: MVA });
    expect(r.ok ? [] : r.ocorrencias.map((o) => o.caminho)).toEqual([DEDUCAO]);
  });

  test('CST 30 e CST 90 sem ICMS próprio continuam sem abatimento por padrão', async () => {
    for (const icms of [
      { CST: '30', orig: '0', st: MVA },
      { CST: '90', orig: '0', st: MVA },
    ] satisfies Icms[]) {
      expect(lido(await ok(icms, INTERNA, '3'))).toMatchObject({ vICMSST: '3.78', vNF: '18.78' });
    }
  });
});
