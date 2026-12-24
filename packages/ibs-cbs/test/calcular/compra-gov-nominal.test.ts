/**
 * Compra governamental de 2027 e 2028: a redistribuição do art. 473 da LC 214/2025 vai na alíquota nominal (NT
 * 2025.002-RTC v1.61, UB18-20, UB37-20 e UB56-20, exceção 6), e o documento passa pelas regras da NT sem exceção.
 */
import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import { aliquotasOficiais, comAliquotasInformadas } from '../../src/aliquotas/index.ts';
import type { ItemClassificado, OperacaoClassificada, TpEnteGov } from '../../src/calcular/index.ts';
import { calcularEm, ErroClassificacao } from '../../src/calcular/index.ts';
import type { RelatorioDeValidacao } from '../../src/validar/index.ts';
import { documentoDoRoc, validar } from '../../src/validar/index.ts';

// Os valores da Resolução do Senado 61/2026, mantidos depois de 2027: sem eles, 2028 e 2029 são recusados.
const dataset = carregarDataset({
  ...DATASET_EMBARCADO,
  tabelas: {
    ...DATASET_EMBARCADO.tabelas,
    redutorCompraGov: [
      { chave: '2026-01-01', pRedutor: '0', vigencia: { inicio: '2026-01-01', fim: '2027-02-28' } },
      { chave: '2027-03-01', pRedutor: '39.7', vigencia: { inicio: '2027-03-01', fim: null } },
    ],
  },
});
const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [{ tributo: 'CBS', valor: '10.4', motivo: 'teste' }]);

const item = (cClassTrib: string, base: string, extra: Partial<ItemClassificado> = {}): ItemClassificado => ({
  n: 1,
  cst: cClassTrib.slice(0, 3),
  cClassTrib,
  base,
  ...extra,
});

function calcular(tpEnteGov: TpEnteGov, it: ItemClassificado, data = '2027-06-01') {
  const op: OperacaoClassificada = {
    modelo: 55,
    local: { uf: 'DF', cMun: '5300108' },
    compraGovernamental: { tpEnteGov },
    itens: [it],
  };
  return calcularEm(op, { dataset, aliquotas, data });
}

function conferir(
  roc: ReturnType<typeof calcular>,
  data = '2027-06-01',
  ignorarAtivacao = false,
): RelatorioDeValidacao {
  return validar(documentoDoRoc(roc, { modelo: 55, crt: 3, finNFe: 1 }), {
    dataset,
    aliquotas,
    tempo: contextoDeTempo({ emissao: relogioFixo(`${data}T12:00:00-03:00`) }),
    ambiente: 'producao',
    ignorarAtivacao,
  });
}

describe('redistribuição na alíquota nominal', () => {
  // Efetiva: 10,5 x 0,603 = 6,3315; 10,4 x 0,603 = 6,2712; 0,1 x 0,603 = 0,0603; 0,05 x 0,603 = 0,03015.
  test.each([
    [1, ['10.50', '6.3315', '63.32'], ['0.00', '0.00', '0.00'], ['0.00', '0.00', '0.00']],
    [2, ['10.40', '6.2712', '62.71'], ['0.10', '0.0603', '0.60'], ['0.00', '0.00', '0.00']],
    [3, ['10.40', '6.2712', '62.71'], ['0.10', '0.0603', '0.60'], ['0.00', '0.00', '0.00']],
    [4, ['10.40', '6.2712', '62.71'], ['0.00', '0.00', '0.00'], ['0.10', '0.0603', '0.60']],
    // Consórcio público e Comitê Gestor: cada tributo fica com a própria alíquota, só com o redutor.
    [5, ['10.40', '6.2712', '62.71'], ['0.05', '0.0302', '0.30'], ['0.05', '0.0302', '0.30']],
    [6, ['10.40', '6.2712', '62.71'], ['0.05', '0.0302', '0.30'], ['0.05', '0.0302', '0.30']],
  ] as const)('tpEnteGov %p', (tp, cbs, uf, mun) => {
    const g = calcular(tp, item('000001', '1000.00')).itens[0]?.IBSCBS.gIBSCBS;
    expect([g?.gCBS.pCBS, g?.gCBS.gRed?.pAliqEfet, g?.gCBS.vCBS]).toEqual([...cbs]);
    expect([g?.gIBSUF.pIBSUF, g?.gIBSUF.gRed?.pAliqEfet, g?.gIBSUF.vIBSUF]).toEqual([...uf]);
    expect([g?.gIBSMun.pIBSMun, g?.gIBSMun.gRed?.pAliqEfet, g?.gIBSMun.vIBSMun]).toEqual([...mun]);
    // Antes do art. 473, cada tributo com a própria alíquota.
    expect(g?.gTribCompraGov).toMatchObject({ pAliqCBS: '6.2712', pAliqIBSUF: '0.0302', pAliqIBSMun: '0.0302' });
  });

  const itens: [string, ItemClassificado][] = [
    ['integral, base alta', item('000001', '98765432.10')],
    ['redução de 60%', item('200036', '98765432.10')],
    ['redução de 40%', item('200047', '98765432.10')],
    ['alíquota zero', item('200014', '98765432.10')],
    ['diferimento', item('510001', '98765432.10', { diferimento: { CBS: '50', IBSUF: '50', IBSMun: '50' } })],
    ['diferimento integral', item('515001', '98765432.10')],
    [
      'suspensão com tributação regular',
      item('550001', '98765432.10', { regular: { cst: '000', cClassTrib: '000001' } }),
    ],
  ];
  for (const [nome, it] of itens) {
    test.each([1, 2, 3, 4, 5, 6] as const)(`${nome}: a nota passa pelas regras da NT, tpEnteGov %p`, (tp) => {
      for (const data of ['2027-01-15', '2027-02-28', '2027-03-01', '2027-06-01', '2028-12-31']) {
        const report = conferir(calcular(tp, it, data), data);
        expect(report.avaliadas).toContain('UB56-20');
        expect(report.violacoes).toEqual([]);
        expect(conferir(calcular(tp, it, data), data, true).violacoes).toEqual([]);
      }
    });
  }

  test('em janeiro e fevereiro de 2027, só a compra da União fica sem a soma', () => {
    const nominais = (tp: 1 | 2 | 3 | 4) => {
      const g = calcular(tp, item('000001', '1000.00'), '2027-01-15').itens[0]?.IBSCBS.gIBSCBS;
      return [g?.gCBS.pCBS, g?.gIBSUF.pIBSUF, g?.gIBSMun.pIBSMun];
    };
    expect(nominais(1)).toEqual(['10.40', '0.05', '0.05']);
    expect(nominais(2)).toEqual(['10.40', '0.10', '0.00']);
    expect(nominais(3)).toEqual(['10.40', '0.10', '0.00']);
    expect(nominais(4)).toEqual(['10.40', '0.00', '0.10']);
  });

  test('a UB56-20 recusa a soma na compra da União emitida até 28/02/2027, e a falta dela depois', () => {
    const somada = calcular(1, item('000001', '1000.00'), '2027-03-01');
    const separada = calcular(1, item('000001', '1000.00'), '2027-02-28');
    const regras = (roc: ReturnType<typeof calcular>, data: string) =>
      conferir(roc, data).violacoes.map((v) => v.regra);
    expect(regras(separada, '2027-02-28')).toEqual([]);
    expect(regras(somada, '2027-02-28')).toEqual(['UB56-20']);
    expect(regras(somada, '2027-03-01')).toEqual([]);
    expect(regras(separada, '2027-03-01')).toEqual(['UB56-20']);
  });

  test('tributação regular: nominal zero e a redistribuição no gTribRegular', () => {
    const g = calcular(1, item('550001', '1000.00', { regular: { cst: '000', cClassTrib: '000001' } })).itens[0]?.IBSCBS
      .gIBSCBS;
    expect([g?.gCBS.pCBS, g?.gIBSUF.pIBSUF]).toEqual(['0.00', '0.00']);
    expect(g?.gTribRegular).toMatchObject({
      pAliqEfetRegCBS: '6.3315',
      vTribRegCBS: '63.32',
      pAliqEfetRegIBSUF: '0.00',
    });
  });

  test('2026 não redistribui; 2029 e outros modelos seguem com a redistribuição só na efetiva', () => {
    const informadas = { CBS: '10.4', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' };
    const op = (modelo: number): OperacaoClassificada => ({
      modelo,
      local: { uf: 'SP', cMun: '3550308' },
      compraGovernamental: { tpEnteGov: 1 },
      itens: [item('000001', '1000.00', { aliquotasInformadas: informadas })],
    });
    const em = (modelo: number, data: string) => {
      const g = calcularEm(op(modelo), { dataset, aliquotas, data }).itens[0]?.IBSCBS.gIBSCBS;
      return [g?.gCBS.pCBS, g?.gIBSUF.pIBSUF, g?.gIBSUF.vIBSUF];
    };
    expect(em(55, '2026-12-31')).toEqual(['10.40', '0.05', '0.50']);
    expect(em(57, '2026-12-31')).toEqual(['10.40', '0.05', '0.50']);
    // NT 2025.002 v1.62: na compra da União, a soma só vai na nominal a partir de 01/03/2027.
    expect(em(55, '2027-01-01')).toEqual(['10.40', '0.05', '0.50']);
    expect(em(55, '2027-02-28')).toEqual(em(55, '2027-01-01'));
    expect(em(55, '2027-03-01')).toEqual(['10.50', '0.00', '0.00']);
    expect(em(55, '2029-01-01')).toEqual(['10.40', '0.05', '0.00']);
  });
});

describe('regras da NT', () => {
  test('a UB56-20, a UB18-20 e a UB37-20 acusam a compra da União sem a soma do IBS na CBS', () => {
    const roc = calcular(5, item('000001', '1000.00'));
    const ids = (tp: TpEnteGov, extra: object = {}) => {
      const doc = documentoDoRoc(roc, { modelo: 55, crt: 3, finNFe: 1, ...extra });
      const report = validar(
        { ...doc, gCompraGov: { tpEnteGov: tp, pRedutor: '39.70' } },
        {
          dataset,
          aliquotas,
          tempo: contextoDeTempo({ emissao: relogioFixo('2027-06-01T12:00:00-03:00') }),
          ambiente: 'producao',
        },
      );
      return report.violacoes.map((v) => `${v.regra} ${v.cStat}`);
    };
    expect(ids(1)).toEqual(['UB18-20 1313', 'UB37-20 1314', 'UB56-20 1037']);
    expect(ids(5)).toEqual([]);
    // Exceção 2: nota complementar e nota de débito de multa e juros ficam fora.
    expect(ids(1, { finNFe: 2 })).toEqual([]);
    expect(ids(1, { tpNFDebito: '04' })).not.toContain('UB56-20 1037');
  });

  test('redução diferente por tributo: recusada só quando os tributos se somam', () => {
    // CBS com 100% e IBS com 60%, como no 200025: na União não há um pRedAliq para a soma das três alíquotas.
    const mexido = carregarDataset({
      ...DATASET_EMBARCADO,
      tabelas: {
        ...DATASET_EMBARCADO.tabelas,
        redutorCompraGov: dataset.tabelas.redutorCompraGov,
        classTrib: DATASET_EMBARCADO.tabelas.classTrib.map((c) =>
          c.codigo === '200036'
            ? { ...c, reducoes: c.reducoes.map((r) => (r.tributo === 'CBS' ? { ...r, pRed: '100' } : r)) }
            : c,
        ),
      },
    });
    const em = (tpEnteGov: TpEnteGov, base = '1000.00') =>
      calcularEm(
        {
          modelo: 55,
          local: { uf: 'SP', cMun: '3550308' },
          compraGovernamental: { tpEnteGov },
          itens: [item('200036', base)],
        },
        { dataset: mexido, aliquotas, data: '2027-06-01' },
      ).itens[0]?.IBSCBS.gIBSCBS;
    expect(() => em(1)).toThrow(ErroClassificacao);
    expect(() => em(1)).toThrow(/percentual de redução diferente/);
    expect(em(2)).toMatchObject({ gCBS: { vCBS: '0.00' }, gIBSUF: { pIBSUF: '0.10', gRed: { pAliqEfet: '0.0241' } } });
    // O resíduo do arredondamento fica no IBS, nunca na CBS zerada.
    expect(em(2, '98765432.10')?.gTribCompraGov).toMatchObject({ pAliqCBS: '0.00', vTribCBS: '0.00' });
  });
});
