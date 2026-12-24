/** Grupos que a NT 2025.002 v1.60 e v1.61 criaram: o motor calcula, o validador aceita, e cada regra acusa o desvio dela. */
import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';
import { aliquotasOficiais } from '../../src/aliquotas/index.ts';
import type { GIBSCBS, IBSCBS, ItemClassificado, OperacaoClassificada } from '../../src/calcular/index.ts';
import { calcularEm, DECLARACAO_DE_PAGAMENTO, ErroClassificacao } from '../../src/calcular/index.ts';
import type { DocumentoDasRegras, ItemDasRegras } from '../../src/validar/index.ts';
import { documentoDoRoc, validar } from '../../src/validar/index.ts';

const dataset = carregarDataset(DATASET_EMBARCADO);
const rates = aliquotasOficiais();
const EM = '2027-05-03';
const MANAUS = '1302603';

type Extra = {
  item?: Partial<ItemDasRegras>;
  doc?: Partial<DocumentoDasRegras>;
  op?: Partial<OperacaoClassificada>;
};

function doc(item: Partial<ItemClassificado>, { item: it, doc: d, op }: Extra = {}): DocumentoDasRegras {
  const roc = calcularEm(
    {
      modelo: 55,
      local: { uf: 'AM', cMun: MANAUS },
      itens: [{ n: 1, cst: '000', cClassTrib: '000001', base: '1000.00', ...item }],
      ...op,
    },
    { dataset, aliquotas: rates, data: EM },
  );
  return documentoDoRoc(roc, {
    modelo: 55,
    crt: 3,
    finNFe: 1,
    itens: [{ nItem: 1, ncm: '73181500', vProd: '1000.00', bemMovelUsado: false, bemDeCapital: false, ...it }],
    ...d,
  });
}

function regras(d: DocumentoDasRegras, em = EM): string[] {
  const tempo = contextoDeTempo({ emissao: relogioFixo(`${em}T12:00:00-03:00`) });
  return validar(d, { dataset, tempo, ambiente: 'producao', aliquotas: rates }).violacoes.map((v) => v.regra);
}

const grupo = (d: DocumentoDasRegras): GIBSCBS => d.itens[0]?.IBSCBS?.gIBSCBS as GIBSCBS;
const troca = (d: DocumentoDasRegras, fn: (ib: IBSCBS) => IBSCBS): DocumentoDasRegras => ({
  ...d,
  itens: d.itens.map((it) => ({ ...it, IBSCBS: fn(it.IBSCBS as IBSCBS) })),
});
const trocaCbs = (d: DocumentoDasRegras, cbs: Partial<GIBSCBS['gCBS']>): DocumentoDasRegras =>
  troca(d, (ib) => ({
    ...ib,
    gIBSCBS: { ...(ib.gIBSCBS as GIBSCBS), gCBS: { ...(ib.gIBSCBS as GIBSCBS).gCBS, ...cbs } },
  }));

function motivo(item: Partial<ItemClassificado>, op: Partial<OperacaoClassificada> = {}): string {
  try {
    doc(item, { op });
  } catch (e) {
    if (e instanceof ErroClassificacao) return e.motivo;
    throw e;
  }
  return 'calculou';
}

describe('redução da base de bem de capital usado (gRedBC)', () => {
  const reducaoDaBase = { vRedBCIBS: '900', vRedBCCBS: '800.00' };
  const capital = { item: { bemDeCapital: true } };

  test('o vBC continua cheio, e cada tributo sai da base menos a redução dele', () => {
    const d = doc({ reducaoDaBase }, capital);
    expect(grupo(d)).toMatchObject({
      vBC: '1000.00',
      gRedBC: { vRedBCIBS: '900.00', vRedBCCBS: '800.00' },
      gIBSUF: { vIBSUF: '0.05' },
      gIBSMun: { vIBSMun: '0.05' },
      gCBS: { pCBS: '10.40', vCBS: '20.80' },
    });
    expect(regras(d)).toEqual([]);
  });

  test('soma com a redução de alíquota, e um dos valores basta', () => {
    const d = doc({ cst: '200', cClassTrib: '200034', reducaoDaBase: { vRedBCCBS: '500' } }, capital);
    const g = grupo(d);
    expect(g.gCBS.gRed).toEqual({ pRedAliq: '60.00', pAliqEfet: '4.16' });
    expect(g.gCBS.vCBS).toBe('20.80');
    expect(g.gRedBC).toEqual({ vRedBCCBS: '500.00' });
    expect(regras(d)).toEqual([]);
  });

  test('regras: presença, valor e limite', () => {
    const d = doc({ reducaoDaBase }, capital);
    expect(regras({ ...d, itens: d.itens.map((i) => ({ ...i, bemDeCapital: false })) })).toEqual(['UB16a-10']);
    expect(regras(doc({}, capital))).toEqual(['UB16a-20']);
    const com = (gRedBC: GIBSCBS['gRedBC']): string[] =>
      regras(troca(d, (ib) => ({ ...ib, gIBSCBS: { ...(ib.gIBSCBS as GIBSCBS), gRedBC: gRedBC as never } })));
    expect(com({})).toContain('UB16a-30');
    expect(com({ vRedBCIBS: '1000.01', vRedBCCBS: '800.00' })).toContain('UB16b-10');
    expect(com({ vRedBCIBS: '900.00', vRedBCCBS: '1000.01' })).toContain('UB16c-10');
    // Sem descontar a redução, o valor não fecha.
    expect(com({ vRedBCIBS: '900.00', vRedBCCBS: '700.00' })).toEqual(['UB67-10']);
    // As exigências só valem no lote de março e abril de 2027.
    expect(regras(doc({}, capital), '2027-03-21')).toEqual([]);
  });

  test('o motor recusa o que não tem conta publicada', () => {
    expect(motivo({ reducaoDaBase: {} })).toBe('entrada_invalida');
    expect(motivo({ reducaoDaBase: { vRedBCIBS: '1000.01' } })).toBe('entrada_invalida');
    expect(motivo({ reducaoDaBase }, { compraGovernamental: { tpEnteGov: 1 } })).toBe('entrada_invalida');
    expect(motivo({ reducaoDaBase, areaIncentivada: { tpALCZFMCBS: 1 } })).toBe('entrada_invalida');
    expect(motivo({ reducaoDaBase }, { modelo: 65 })).toBe('grupo_vedado');
    expect(motivo({ reducaoDaBase, cst: '410', cClassTrib: '410001' })).toBe('grupo_vedado');
  });
});

describe('CBS zero em área incentivada (gALCZFMCBS)', () => {
  const zfm = { doc: { ISUFEmit: '123456789', munEmitente: MANAUS, munDestinatario: MANAUS } };

  test('a CBS sai zero, e o grupo leva a que valeria fora da área', () => {
    const d = doc({ areaIncentivada: { tpALCZFMCBS: 1 } }, zfm);
    expect(grupo(d).gCBS).toEqual({
      pCBS: '0.00',
      gALCZFMCBS: { tpALCZFMCBS: 1, pAliqEfetRegCBS: '10.40', vTribRegCBS: '104.00' },
      vCBS: '0.00',
    });
    expect(grupo(d).vIBS).toBe('1.00');
    expect(d.IBSCBSTot?.gCBS?.vCBS).toBe('0.00');
    expect(regras(d)).toEqual([]);
  });

  test('com redução de alíquota, o grupo leva a efetiva, e o gRed fica com alíquota zero', () => {
    const d = doc({ cst: '200', cClassTrib: '200034', areaIncentivada: { tpALCZFMCBS: 1 } }, zfm);
    expect(grupo(d).gCBS).toMatchObject({
      gRed: { pRedAliq: '60.00', pAliqEfet: '0.00' },
      gALCZFMCBS: { pAliqEfetRegCBS: '4.16', vTribRegCBS: '41.60' },
    });
    expect(regras(d)).toEqual([]);
  });

  test('regras: Suframa, área, NCM, processo e valor', () => {
    const d = doc({ areaIncentivada: { tpALCZFMCBS: 2, nProcSuframa: '00012345/26' } }, zfm);
    expect(regras(d)).toEqual([]);
    const { ISUFEmit: _, ...sem } = d;
    expect(regras(sem)).toEqual(['UB66a-10']);
    expect(regras({ ...d, munDestinatario: '1200104' })).toEqual(['UB66a-20']);
    expect(regras({ ...d, itens: d.itens.map((i) => ({ ...i, ncm: '87032100' })) })).toEqual(['UB66a-20']);
    const g = grupo(d).gCBS.gALCZFMCBS as NonNullable<GIBSCBS['gCBS']['gALCZFMCBS']>;
    expect(regras(trocaCbs(d, { gALCZFMCBS: { ...g, nProcSuframa: '00000000' } }))).toEqual(['UB66c-10']);
    expect(regras(trocaCbs(d, { gALCZFMCBS: { ...g, vTribRegCBS: '104.02' } }))).toEqual(['UB66e-10']);
    // Com o grupo, a alíquota tem de ser zero (UB56-20, exceção 3).
    expect(regras(trocaCbs(d, { pCBS: '10.40', vCBS: '104.00' }))).toContain('UB56-20');
  });

  test('o motor recusa tipo 2 sem processo e tipo desconhecido', () => {
    expect(motivo({ areaIncentivada: { tpALCZFMCBS: 2 } })).toBe('entrada_invalida');
    expect(motivo({ areaIncentivada: { tpALCZFMCBS: 3 as never } })).toBe('entrada_invalida');
  });
});

describe('transição do art. 408 (indTransicao408)', () => {
  test('a CBS sai zero e o IBS continua; a alíquota informada prevalece', () => {
    const d = doc({ transicaoArt408: true });
    expect(grupo(d).gCBS).toEqual({ pCBS: '0.00', indTransicao408: '1', vCBS: '0.00' });
    expect(grupo(d).vIBS).toBe('1.00');
    expect(regras(d)).toEqual([]);
    const cheia = doc({
      transicaoArt408: true,
      aliquotasInformadas: { CBS: '10.4', IBSUF: '0.05', IBSMun: '0.05', motivo: 'teste' },
    });
    expect(grupo(cheia).gCBS).toEqual({ pCBS: '10.40', indTransicao408: '1', vCBS: '104.00' });
    expect(regras(cheia)).toEqual([]);
  });

  test('regras: só na NF-e normal ou complementar, e zero sem o indicador é recusado', () => {
    const d = doc({ transicaoArt408: true });
    expect(regras({ ...d, modelo: 65 })).toEqual(['UB56a-10']);
    expect(regras({ ...d, finNFe: 4 })).toEqual(['UB56a-20']);
    const { indTransicao408: _, ...cbs } = grupo(d).gCBS;
    const sem = troca(d, (ib) => ({ ...ib, gIBSCBS: { ...(ib.gIBSCBS as GIBSCBS), gCBS: cbs } }));
    expect(regras(sem)).toEqual(['UB56-20']);
    expect(motivo({ transicaoArt408: true }, { modelo: 65 })).toBe('grupo_vedado');
  });
});

describe('data da perda (dPerda)', () => {
  const perda = { cst: '410', cClassTrib: '410030', base: '1000.00' };
  const estorno = { vIBSEstCred: '1.00', vCBSEstCred: '104.00' };
  const de07 = { op: { tpNFDebito: '07' }, doc: { finNFe: 6 as const, tpNFDebito: '07' } };

  test('vai no estorno da perda em estoque, e as regras conferem presença e data', () => {
    const d = doc({ ...perda, estornoDeCredito: { ...estorno, dPerda: '2027-04-30' } }, de07);
    expect(d.itens[0]?.IBSCBS?.gEstornoCred).toEqual({ ...estorno, dPerda: '2027-04-30' });
    expect(regras(d)).toEqual([]);
    const com = (dPerda?: string): string[] =>
      regras(troca(d, (ib) => ({ ...ib, gEstornoCred: { ...estorno, ...(dPerda ? { dPerda } : {}) } })));
    expect(com()).toEqual(['UB118a-10']);
    expect(com('2026-12-31')).toEqual(['UB118a-30']);
    expect(com('2027-05-04')).toEqual(['UB118a-40']);
    expect(com(EM)).toEqual([]);
    expect(regras({ ...d, finNFe: 1, tpNFDebito: undefined as never })).toContain('UB118a-20');
  });

  test('o motor recusa data impossível ou fora da perda em estoque, e deixa o ano para a regra', () => {
    const op = { tpNFDebito: '07' };
    const com = (dPerda: string) => ({ ...perda, estornoDeCredito: { ...estorno, dPerda } });
    expect(motivo(com('2027-02-30'), op)).toBe('entrada_invalida');
    expect(regras(doc(com('2026-12-31'), de07))).toEqual(['UB118a-30']);
    expect(motivo({ cst: '410', cClassTrib: '410026', estornoDeCredito: { ...estorno, dPerda: '2027-04-30' } })).toBe(
      'grupo_vedado',
    );
  });
});

describe('crédito presumido', () => {
  const cred = { vBCCredPres: '100.00', ibs: { pCredPres: '1' }, cbs: { pCredPres: '1' } };
  const usado = { cCredPres: 4, ...cred, bemMovelUsado: true };

  test('declaração de pagamento ao fornecedor: o texto do leiaute, só quando quem emite declara', () => {
    const it = { item: { bemMovelUsado: true } };
    const d = doc({ creditoPresumido: { ...usado, declaracaoDePagamento: true } }, it);
    expect(d.itens[0]?.IBSCBS?.gCredPresOper?.xDecPag).toBe(DECLARACAO_DE_PAGAMENTO.comAcentos);
    expect(DECLARACAO_DE_PAGAMENTO.comAcentos.length).toBe(521);
    expect(regras(d)).toEqual([]);
    const sem = doc({ creditoPresumido: usado }, it);
    expect(regras(sem)).toEqual(['UB122a-20']);
    expect(regras(sem, '2027-04-25')).toEqual([]);
    const texto = (xDecPag: string): string[] =>
      regras(
        troca(d, (ib) => ({
          ...ib,
          gCredPresOper: { ...(ib.gCredPresOper as NonNullable<typeof ib.gCredPresOper>), xDecPag },
        })),
      );
    expect(texto(DECLARACAO_DE_PAGAMENTO.semAcentos)).toEqual([]);
    expect(texto('Declaro.')).toEqual(['UB122a-05']);
    // O 05 não é compra de fornecedor não contribuinte: a declaração sobra (UB122a-10, 1324).
    const com05 = troca(d, (ib) => ({
      ...ib,
      gCredPresOper: { ...(ib.gCredPresOper as NonNullable<typeof ib.gCredPresOper>), cCredPres: 5 },
    }));
    expect(regras(com05)).toContain('UB122a-10');
    expect(regras(d)).not.toContain('UB122a-10');
  });

  test('declaração em crédito que não a pede: recusada no motor e na regra', () => {
    const sufr = { cCredPres: 7, vBCCredPres: '100.00', ibs: { pCredPres: '1' }, emitenteNaSuframa: true };
    expect(motivo({ creditoPresumido: { ...sufr, declaracaoDePagamento: true } })).toBe('grupo_vedado');
  });

  test('emitente na Suframa usa os créditos 7, 10, 11 e 13 com classificação que veda o grupo', () => {
    const d = (emitenteNaSuframa: boolean) =>
      doc(
        { creditoPresumido: { cCredPres: 7, vBCCredPres: '100.00', ibs: { pCredPres: '1' }, emitenteNaSuframa } },
        { doc: { ISUFEmit: '123456789' } },
      );
    expect(regras(d(true))).toEqual([]);
    expect(() => d(false)).toThrow('não permite o grupo gCredPresOper');
    expect(motivo({ creditoPresumido: { ...cred, cCredPres: 1, emitenteNaSuframa: true } })).toBe('grupo_vedado');
  });
});
