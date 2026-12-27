/** A calculadora padrão sobre o motor: pedido da porta para a operação do motor, grupo do motor para o leiaute, erros e regras como ocorrências. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import type { ProvedorDeAliquotas } from '@sinete/ibs-cbs/aliquotas';
import { aliquotasOficiais, comAliquotasInformadas } from '@sinete/ibs-cbs/aliquotas';
import { calcularEm } from '@sinete/ibs-cbs/calcular';
import type { Regra } from '@sinete/ibs-cbs/validar';
import { datasetEmbarcado } from '@sinete/ibs-cbs-dados/embarcado';
import type { Item, MontarNfeOpcoes, PedidoIbsCbsItem, PedidoIbsCbsNota } from '../../src/index.ts';
import { calculadoraIbsCbs, carregarDatasetEmbarcado, Decimal, localDaOperacao, montarNfe } from '../../src/index.ts';
import type { Local } from './helpers.ts';
import { LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const dataset = datasetEmbarcado();
const rates = aliquotasOficiais();
const QUANDO = relogioFixo('2026-10-10T12:00:00-03:00').agora();

function nota(extra: Partial<PedidoIbsCbsNota> = {}): PedidoIbsCbsNota {
  return {
    fatoGerador: QUANDO,
    emissao: QUANDO,
    ambiente: 'homologacao',
    mod: '55',
    tpNF: '1',
    finNFe: '1',
    indFinal: '1',
    indPres: '1',
    emitente: { UF: 'SP', cMun: '3550308', CRT: '3' },
    ...extra,
  };
}

const zero = Decimal.of('0');

function item(extra: Partial<PedidoIbsCbsItem> = {}): PedidoIbsCbsItem {
  return {
    nItem: 1,
    CST: '000',
    cClassTrib: '000001',
    vBC: Decimal.of('1000.00'),
    NCM: '73181500',
    CFOP: '5102',
    uTrib: 'UN',
    qTrib: Decimal.of('1'),
    vProd: Decimal.of('1000.00'),
    vDesc: zero,
    vFrete: zero,
    vSeg: zero,
    vOutro: zero,
    vICMS: zero,
    vICMSST: zero,
    vFCP: zero,
    vFCPST: zero,
    vIPI: zero,
    vPIS: zero,
    vCOFINS: zero,
    vII: zero,
    vISSQN: zero,
    vICMSUFDest: zero,
    vFCPUFDest: zero,
    ...extra,
  };
}

describe('calculadoraIbsCbs', () => {
  test('tributação integral: o grupo do leiaute é o do motor, na data do fato gerador', async () => {
    const r = await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({ nota: nota(), itens: [item()] });
    expect(r.ocorrencias).toBeUndefined();
    const motor = calcularEm(
      {
        modelo: 55,
        local: { uf: 'SP', cMun: '3550308' },
        itens: [{ n: 1, cst: '000', cClassTrib: '000001', base: '1000.00' }],
      },
      { dataset, aliquotas: rates, data: '2026-10-10' },
    );
    expect(r.itens).toEqual([{ nItem: 1, IBSCBS: motor.itens[0]?.IBSCBS as never }]);
    expect(r.itens[0]?.IBSCBS.gIBSCBS).toMatchObject({
      gIBSUF: { pIBSUF: '0.10', vIBSUF: '1.00' },
      gCBS: { vCBS: '9.00' },
    });
  });

  test('indDoacao passa para o grupo; compra governamental chega ao motor', async () => {
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates });
    const r = await calc.calcular({
      nota: nota({ compraGov: { tpEnteGov: '1', pRedutor: Decimal.of('0'), tpOperGov: '1' } }),
      itens: [item({ indDoacao: '1' })],
    });
    expect(r.ocorrencias).toBeUndefined();
    expect(r.itens[0]?.IBSCBS.indDoacao).toBe('1');
    expect(r.itens[0]?.IBSCBS.gIBSCBS?.gTribCompraGov).toBeDefined();
  });

  test('compra governamental com pRedutor diferente do vigente: ocorrência, sem valores inconsistentes', async () => {
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates });
    const r = await calc.calcular({
      nota: nota({ compraGov: { tpEnteGov: '1', pRedutor: Decimal.of('50.00'), tpOperGov: '1' } }),
      itens: [item()],
    });
    expect(r.ocorrencias?.map((i) => [i.caminho, i.code])).toEqual([
      ['gCompraGov.pRedutor', 'ibscbs_redutor_divergente'],
    ]);
    const igual = await calc.calcular({
      nota: nota({ compraGov: { tpEnteGov: '1', pRedutor: Decimal.of('0.0000'), tpOperGov: '1' } }),
      itens: [item()],
    });
    expect(igual.ocorrencias).toBeUndefined();
  });

  test('nas viradas de ano, a nota sai com a CBS oficial e sem alíquota informada', async () => {
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates });
    const semRegras = calculadoraIbsCbs({ dataset, aliquotas: rates, regras: false });
    const em = async (dia: string, compraGov?: { tpEnteGov: string; pRedutor: Decimal; tpOperGov: string }) => {
      const quando = relogioFixo(`${dia}T12:00:00-03:00`).agora();
      // Sem as regras da NT só na compra governamental: a fórmula de pAliqEfet delas não tem o art. 473 (README).
      const r = await (compraGov ? semRegras : calc).calcular({
        nota: nota({ fatoGerador: quando, emissao: quando, ...(compraGov ? { compraGov } : {}) }),
        itens: [item()],
      });
      expect(r.aliquotasInformadas).toBeUndefined();
      return r.ocorrencias?.map((o) => o.code) ?? r.itens[0]?.IBSCBS.gIBSCBS?.gCBS.pCBS;
    };
    expect(await em('2026-12-31')).toBe('0.90');
    expect(await em('2027-01-01')).toBe('10.40');
    expect(await em('2027-03-01')).toBe('10.40');
    expect(await em('2027-12-31')).toBe('10.40');
    expect(await em('2028-01-01')).toEqual(['ibscbs_aliquota_desconhecida']);
    // A nota da compra governamental de 2027 informa o redutor de 39,7% (Resolução do Senado 61/2026).
    const gov = (pRedutor: string) => ({ tpEnteGov: '1', pRedutor: Decimal.of(pRedutor), tpOperGov: '1' });
    // União: a nominal da CBS leva a soma do IBS (NT 2025.002 v1.61).
    expect(await em('2027-03-04', gov('39.70'))).toBe('10.50');
    expect(await em('2027-03-04', gov('0'))).toEqual(['ibscbs_redutor_divergente']);
  });

  test('base: vBC do item, senão a função das opções; sem as duas, ocorrência em vez de base presumida', async () => {
    const semVbc = item({ nItem: 2 });
    const { vBC: _, ...sem } = semVbc;
    const semBase = await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({ nota: nota(), itens: [sem] });
    expect(semBase.ocorrencias).toEqual([
      expect.objectContaining({ caminho: 'itens[1].impostos.ibsCbs.classificacao.vBC', code: 'ibscbs_base_ausente' }),
    ]);
    const vistos: number[] = [];
    const comFuncao = await calculadoraIbsCbs({
      dataset,
      aliquotas: rates,
      base: (it) => {
        vistos.push(it.nItem);
        return it.vProd.minus(it.vDesc).toFixed(2);
      },
    }).calcular({ nota: nota(), itens: [sem] });
    expect(vistos).toEqual([2]);
    expect(comFuncao.itens[0]?.IBSCBS.gIBSCBS?.vBC).toBe('1000.00');
    const invalida = await calculadoraIbsCbs({ dataset, aliquotas: rates, base: () => '1,5' }).calcular({
      nota: nota(),
      itens: [sem],
    });
    expect(invalida.ocorrencias?.map((i) => [i.code, i.origem])).toEqual([['decimal_invalido', 'montagem']]);
    // vBC do próprio item fora da forma é da entrada (ADR 0011).
    const negativa = await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({
      nota: nota(),
      itens: [item({ vBC: Decimal.of('-1') })],
    });
    expect(negativa.ocorrencias?.map((i) => [i.code, i.origem])).toEqual([['decimal_invalido', 'entrada']]);
  });

  test('gTribRegular da classificação chega ao motor; o cClassTrib que o exige, sem ele, vira ocorrência', async () => {
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates });
    const exportacao = item({ CST: '550', cClassTrib: '550001', CFOP: '7101' });
    const sem = await calc.calcular({ nota: nota(), itens: [exportacao] });
    expect(sem.ocorrencias?.map((i) => [i.caminho, i.code])).toEqual([
      ['itens[0].impostos.ibsCbs', 'ibscbs_classificacao_invalida'],
    ]);
    const com = await calc.calcular({
      nota: nota(),
      itens: [{ ...exportacao, gTribRegular: { CSTReg: '000', cClassTribReg: '000001' } }],
    });
    expect(com.ocorrencias).toBeUndefined();
    expect(com.itens[0]?.IBSCBS.gIBSCBS?.gTribRegular).toMatchObject({
      CSTReg: '000',
      cClassTribReg: '000001',
      vTribRegIBSUF: '1.00',
      vTribRegCBS: '9.00',
    });
  });

  test('no montarNfe: ICMS e FCP de partilha chegam à base; gTribRegular vai da entrada ao XML', async () => {
    const clock = relogioFixo('2026-10-10T12:00:00-03:00');
    const entrada = notaRtc(LOCAIS.SP, [
      { CST: '000', cClassTrib: '000001', base: '1000.00' },
      { CST: '550', cClassTrib: '550001', base: '100.00' },
    ]);
    const [difal, exportacao] = entrada.itens as [Item, Item];
    const itens: Item[] = [
      {
        ...difal,
        impostos: {
          ...difal.impostos,
          ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001' } },
          icmsUfDest: {
            vBCUFDest: '1000',
            pFCPUFDest: '2',
            pICMSUFDest: '18',
            pICMSInter: '12.00',
            vFCPUFDest: '20.00',
            vICMSUFDest: '60.00',
          },
        },
      },
      {
        ...exportacao,
        impostos: {
          ...exportacao.impostos,
          ibsCbs: {
            classificacao: {
              CST: '550',
              cClassTrib: '550001',
              gTribRegular: { CSTReg: '000', cClassTribReg: '000001' },
            },
          },
        },
      },
    ];
    const vistos: [number, string, string][] = [];
    const calc = calculadoraIbsCbs({
      dataset,
      aliquotas: rates,
      regras: false,
      // A base de quem emite: valor do item menos o ICMS próprio e o de partilha.
      base: (it) => {
        vistos.push([it.nItem, it.vICMSUFDest.toFixed(2), it.vFCPUFDest.toFixed(2)]);
        return it.vProd.minus(it.vICMS).minus(it.vICMSUFDest).minus(it.vFCPUFDest).toFixed(2);
      },
    });
    const r = await montarNfe({ ...entrada, itens }, opcoesRtc(clock, calc));
    if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
    expect(vistos).toEqual([
      [1, '60.00', '20.00'],
      [2, '0.00', '0.00'],
    ]);
    // 1000 - 180 de ICMS - 60 - 20 de partilha.
    expect(r.valor.xml).toContain('<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>740.00</vBC>');
    expect(r.valor.xml).toContain('<gTribRegular><CSTReg>000</CSTReg><cClassTribReg>000001</cClassTribReg>');
  });

  test('crédito presumido sem os percentuais: ocorrência de não suportado', async () => {
    const r = await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({
      nota: nota(),
      itens: [item({ cCredPres: '01' })],
    });
    expect(r.ocorrencias?.map((i) => [i.caminho, i.code])).toEqual([
      ['itens[0].impostos.ibsCbs', 'ibscbs_nao_suportado'],
    ]);
  });

  test('erros do motor e das alíquotas viram ocorrências; outro erro propaga', async () => {
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates });
    const inexistente = await calc.calcular({ nota: nota(), itens: [item({ nItem: 3, cClassTrib: '000999' })] });
    expect(inexistente.ocorrencias).toEqual([
      expect.objectContaining({ caminho: 'itens[2].impostos.ibsCbs', code: 'ibscbs_classificacao_invalida' }),
    ]);
    // Monofasia (CST 620) sem o grupo: o motor recusa em vez de zerar.
    const mono = await calc.calcular({ nota: nota(), itens: [item({ CST: '620', cClassTrib: '620001' })] });
    expect(mono.ocorrencias?.map((i) => i.code)).toEqual([expect.stringMatching(/^ibscbs_/)]);
    // 2029: nenhuma alíquota publicada. Uma ocorrência, no item que pediu a alíquota: o 410999 não tem gIBSCBS e não
    // pede alíquota, então ela cai no segundo item, não no primeiro nem na nota.
    const em2029 = relogioFixo('2029-03-10T12:00:00-03:00').agora();
    const futuro = await calc.calcular({
      nota: nota({ fatoGerador: em2029, emissao: em2029 }),
      itens: [item({ CST: '410', cClassTrib: '410999' }), item({ nItem: 2 }), item({ nItem: 3 })],
    });
    expect(futuro.itens).toEqual([]);
    expect(futuro.ocorrencias?.map((i) => [i.caminho, i.code, i.origem])).toEqual([
      ['itens[1].impostos.ibsCbs', 'ibscbs_aliquota_desconhecida', 'montagem'],
    ]);
    const quebrado: ProvedorDeAliquotas = {
      id: 'quebrado',
      nominal: () => {
        throw new Error('provedor quebrado');
      },
      referencia: () => {
        throw new Error('provedor quebrado');
      },
    };
    expect(() =>
      calculadoraIbsCbs({ dataset, aliquotas: quebrado }).calcular({ nota: nota(), itens: [item()] }),
    ).toThrow('provedor quebrado');
  });

  test('alíquota informada por quem integra volta marcada por item; a oficial não', async () => {
    const oficial = await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({ nota: nota(), itens: [item()] });
    expect(oficial.aliquotasInformadas).toBeUndefined();
    const em2029 = relogioFixo('2029-03-10T12:00:00-03:00').agora();
    const informadas = comAliquotasInformadas(rates, [
      { tributo: 'CBS', valor: '8.8', motivo: 'resolução publicada, pacote sem ela' },
      { tributo: 'IBSUF', valor: '17.7', motivo: 'lei estadual' },
      { tributo: 'IBSMun', valor: '2.5', motivo: 'lei municipal' },
    ]);
    const r = await calculadoraIbsCbs({ dataset, aliquotas: informadas }).calcular({
      nota: nota({ fatoGerador: em2029, emissao: em2029 }),
      itens: [item({ CST: '410', cClassTrib: '410999' }), item({ nItem: 2 })],
    });
    expect(r.ocorrencias).toBeUndefined();
    expect(r.aliquotasInformadas).toEqual([
      { nItem: 2, tributo: 'CBS', valor: '8.8', motivo: 'resolução publicada, pacote sem ela' },
      { nItem: 2, tributo: 'IBSUF', valor: '17.7', motivo: 'lei estadual' },
      { nItem: 2, tributo: 'IBSMun', valor: '2.5', motivo: 'lei municipal' },
    ]);
  });

  test('regras da NT: violação vira ocorrência com a regra, a rejeição e a fonte; `false` desliga', async () => {
    const sempre: Regra = {
      id: 'TESTE-10',
      cStat: '9999',
      titulo: 'regra de teste',
      modelos: [55],
      ativacao: [{ homologacao: '2020-01-01', producao: '2020-01-01' }],
      fonte: 'teste',
      conferir: (_ctx, report) => {
        report(1, 'item reprovado');
        report(undefined, 'total reprovado');
      },
    };
    const r = await calculadoraIbsCbs({ dataset, aliquotas: rates, regras: { regras: [sempre] } }).calcular({
      nota: nota(),
      itens: [item()],
    });
    expect(r.ocorrencias).toEqual([
      {
        caminho: 'itens[0].impostos.ibsCbs',
        code: 'ibscbs_regra_nt',
        mensagem: 'TESTE-10 (rejeição 9999): item reprovado [teste]',
        origem: 'montagem',
      },
      {
        caminho: 'total.IBSCBSTot',
        code: 'ibscbs_regra_nt',
        mensagem: 'TESTE-10 (rejeição 9999): total reprovado [teste]',
        origem: 'montagem',
      },
    ]);
    const desligadas = await calculadoraIbsCbs({ dataset, aliquotas: rates, regras: false }).calcular({
      nota: nota(),
      itens: [item()],
    });
    expect(desligadas.ocorrencias).toBeUndefined();
    const todas = await calculadoraIbsCbs({
      dataset,
      aliquotas: rates,
      regras: { ignorarAtivacao: true },
      deslocamentoMin: -180,
    }).calcular({
      nota: nota({ destino: { UF: 'SP', cMun: '3550308' }, tpNFDebito: '01' }),
      itens: [item()],
    });
    expect(todas.itens).toHaveLength(1);
  });

  test('tipo de nota de débito bloqueado: a ocorrência aponta o campo da entrada', async () => {
    const em = relogioFixo('2026-12-20T12:00:00-03:00').agora();
    const r = await calculadoraIbsCbs({ dataset }).calcular({
      nota: nota({ fatoGerador: em, emissao: em, finNFe: '6', tpNFDebito: '03' }),
      itens: [item()],
    });
    const o = r.ocorrencias?.find((x) => x.mensagem.startsWith('B25.1-30'));
    expect([o?.caminho, o?.origem]).toEqual(['tpNFDebito', 'entrada']);
  });

  test('perda em estoque (07): o estorno e a data da perda chegam ao grupo', async () => {
    const em = relogioFixo('2027-05-03T12:00:00-03:00').agora();
    const debito = nota({ fatoGerador: em, emissao: em, ambiente: 'producao', finNFe: '6', tpNFDebito: '07' });
    const perda = (dPerda?: string) =>
      item({
        CST: '410',
        cClassTrib: '410030',
        gEstornoCred: {
          vIBSEstCred: Decimal.of('1'),
          vCBSEstCred: Decimal.of('104'),
          ...(dPerda === undefined ? {} : { dPerda }),
        },
      });
    const calc = calculadoraIbsCbs({ dataset });
    const r = await calc.calcular({ nota: debito, itens: [perda('2027-04-30')] });
    expect(r.ocorrencias).toBeUndefined();
    expect(r.itens[0]?.IBSCBS.gEstornoCred).toEqual({
      vIBSEstCred: '1.00',
      vCBSEstCred: '104.00',
      dPerda: '2027-04-30',
    });
    const sem = await calc.calcular({ nota: debito, itens: [perda()] });
    expect(sem.ocorrencias?.map((o) => o.mensagem.split(' ')[0])).toEqual(['UB118a-10']);
    // A UB118a-30 só vale em produção a partir de 22/03/2027: em janeiro, a perda de dezembro ainda passa.
    const de2026 = async (quando: string) => {
      const dia = relogioFixo(quando).agora();
      const r = await calc.calcular({
        nota: { ...debito, fatoGerador: dia, emissao: dia },
        itens: [perda('2026-12-30')],
      });
      return (r.ocorrencias ?? []).map((o) => o.mensagem.split(' ')[0]);
    };
    expect(await de2026('2027-01-15T12:00:00-03:00')).toEqual([]);
    expect(await de2026('2027-03-22T12:00:00-03:00')).toEqual(['UB118a-30']);
  });

  test('perda em estoque só de ICMS (410029): a nota sai sem o estorno de IBS e CBS', async () => {
    const montar = async (quando: string, comEstorno: boolean) => {
      const base = notaRtc(LOCAIS.SP, [{ CST: '410', cClassTrib: '410029', base: '1000.00' }]);
      const itens = base.itens.map((it) => ({
        ...it,
        impostos: {
          ...it.impostos,
          ibsCbs: {
            classificacao: {
              CST: '410',
              cClassTrib: '410029',
              vBC: '0',
              ...(comEstorno ? { gEstornoCred: { vIBSEstCred: '0.00', vCBSEstCred: '0.00' } } : {}),
            },
          },
        },
      }));
      const r = await montarNfe(
        { ...base, finNFe: '6', tpNFDebito: '07', itens },
        { ...opcoesRtc(relogioFixo(quando)), ambiente: 'producao' },
      );
      return r.ok
        ? /<IBSCBS>.*?<\/IBSCBS>/.exec(r.valor.xml)?.[0]
        : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1]}`);
    };
    const grupo = '<IBSCBS><CST>410</CST><cClassTrib>410029</cClassTrib></IBSCBS>';
    for (const dia of ['2026-12-15', '2027-01-05', '2027-03-23'])
      expect([dia, await montar(`${dia}T12:00:00-03:00`, false)]).toEqual([dia, grupo]);
    expect(await montar('2027-01-05T12:00:00-03:00', true)).toContain('<gEstornoCred>');
    expect(await montar('2027-03-23T12:00:00-03:00', true)).toEqual(['itens[0].impostos.ibsCbs 1172']);
  });

  test('a data do cálculo é a do dhEmi, no fuso da UF: 23h30 no Amazonas ainda é o dia anterior', async () => {
    const montar = async (local: Local, quando: string, opcoes: Partial<MontarNfeOpcoes> = {}) => {
      const r = await montarNfe(notaRtc(local, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]), {
        ...opcoesRtc(relogioFixo(quando)),
        ambiente: 'producao',
        regimeDaVirada: '2027',
        ...opcoes,
      });
      if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
      const campo = (t: string) => new RegExp(`<${t}>([^<]*)`).exec(r.valor.xml)?.[1];
      return [campo('dhEmi'), campo('pCBS'), campo('vNFTot')];
    };
    const am = LOCAIS.AM;
    expect(await montar(am, '2026-12-31T23:30:00-04:00')).toEqual(['2026-12-31T23:30:00-04:00', '0.90', '1000.00']);
    expect(await montar(am, '2027-01-01T00:00:00-04:00')).toEqual(['2027-01-01T00:00:00-04:00', '10.40', '1105.00']);
    // O mesmo instante em São Paulo já é janeiro.
    expect(await montar(LOCAIS.SP, '2026-12-31T23:30:00-04:00')).toEqual([
      '2027-01-01T00:30:00-03:00',
      '10.40',
      '1105.00',
    ]);
    // O fuso informado no montarNfe vale para o dhEmi e para o cálculo.
    expect(await montar(am, '2026-12-31T23:30:00-04:00', { deslocamentoMin: -180 })).toEqual([
      '2027-01-01T00:30:00-03:00',
      '10.40',
      '1105.00',
    ]);
  });

  test('o fuso do pedido prevalece sobre o da calculadora, para a alíquota não divergir do total', async () => {
    const quando = relogioFixo('2026-12-31T23:30:00-04:00');
    const brasilia = calculadoraIbsCbs({ dataset, deslocamentoMin: -180 });
    const r = await montarNfe(notaRtc(LOCAIS.AM, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]), {
      ...opcoesRtc(quando, brasilia),
      ambiente: 'producao',
      regimeDaVirada: '2027',
    });
    expect(r.ok && [/<pCBS>([^<]*)/.exec(r.valor.xml)?.[1], /<vNFTot>([^<]*)/.exec(r.valor.xml)?.[1]]).toEqual([
      '0.90',
      '1000.00',
    ]);
    // Pedido sem fuso, de quem chama a calculadora direto: vale a opção, e Brasília sem ela.
    const em = quando.agora();
    const direto = async (deslocamentoMin?: number) => {
      const calc = calculadoraIbsCbs({ dataset, ...(deslocamentoMin === undefined ? {} : { deslocamentoMin }) });
      const pedido = nota({ fatoGerador: em, emissao: em, ambiente: 'producao', regimeDaVirada: '2027' });
      return (await calc.calcular({ nota: pedido, itens: [item()] })).itens[0]?.IBSCBS.gIBSCBS?.gCBS.pCBS;
    };
    expect([await direto(), await direto(-180), await direto(-240)]).toEqual(['10.40', '10.40', '0.90']);
  });

  test('regime do IBS e da CBS e inscrição na Suframa do emitente chegam às regras', async () => {
    const vistos: unknown[] = [];
    const espia: Regra = {
      id: 'TESTE-20',
      cStat: '9999',
      titulo: 'regra de teste',
      modelos: [55],
      ativacao: [{ homologacao: '2020-01-01', producao: '2020-01-01' }],
      fonte: 'teste',
      conferir: (ctx) => {
        vistos.push([ctx.documento.tpRegimeIBSCBS, ctx.documento.ISUFEmit]);
      },
    };
    const calc = calculadoraIbsCbs({ dataset, aliquotas: rates, regras: { regras: [espia] } });
    const emitente = { UF: 'AM', cMun: '1302603', CRT: '2' } as const;
    await calc.calcular({ nota: nota({ emitente }), itens: [item()] });
    await calc.calcular({
      nota: nota({ emitente: { ...emitente, tpRegimeIBSCBS: '1', ISUFEmit: '200000000' } }),
      itens: [item()],
    });
    expect(vistos).toEqual([
      [undefined, undefined],
      ['1', '200000000'],
    ]);
  });

  test('sem opções: dataset embarcado importado sob demanda e alíquotas oficiais, mesmo resultado', async () => {
    const semOpcoes = calculadoraIbsCbs().calcular({ nota: nota(), itens: [item()] });
    expect(semOpcoes).toBeInstanceOf(Promise);
    expect(await semOpcoes).toEqual(
      await calculadoraIbsCbs({ dataset, aliquotas: rates }).calcular({ nota: nota(), itens: [item()] }),
    );
    // O import dinâmico e o estático chegam à mesma instância, carregada uma vez por processo.
    expect(await carregarDatasetEmbarcado()).toBe(dataset);
    expect(carregarDatasetEmbarcado()).toBe(carregarDatasetEmbarcado());
  });

  test('local da operação: cMunFGIBS, depois o destino, depois o emitente (destino no exterior cai nele)', () => {
    expect(localDaOperacao(nota({ cMunFGIBS: '4314902', destino: { UF: 'AM', cMun: '1302603' } }))).toEqual({
      uf: 'RS',
      cMun: '4314902',
    });
    expect(localDaOperacao(nota({ destino: { UF: 'AM', cMun: '1302603' } }))).toEqual({ uf: 'AM', cMun: '1302603' });
    expect(localDaOperacao(nota({ destino: { UF: 'EX', cMun: '9999999' } }))).toEqual({ uf: 'SP', cMun: '3550308' });
    expect(localDaOperacao(nota({ cMunFGIBS: '0000000' }))).toEqual({ uf: 'SP', cMun: '3550308' });
  });

  test('no montarNfe: grupos do motor no XML e IBSCBSTot somado pelo builder', async () => {
    const clock = relogioFixo('2026-10-10T12:00:00-03:00');
    const r = await montarNfe(
      notaRtc(LOCAIS.SP, [
        { CST: '000', cClassTrib: '000001', base: '1000.00' },
        { CST: '200', cClassTrib: '200036', base: '7.56' },
      ]),
      opcoesRtc(clock, calculadoraIbsCbs({ dataset, aliquotas: rates })),
    );
    if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
    expect(r.valor.xml).toContain('<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>1000.00</vBC>');
    expect(r.valor.infNFe.total.IBSCBSTot).toMatchObject({ vBCIBSCBS: '1007.56', gCBS: { vCBS: '9.03' } });
  });
});
