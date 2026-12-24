/**
 * Bases em que a norma soma tributo da própria nota: IPI da importação com o II (Decreto 7.212/2010, art. 190, I, "a"),
 * ICMS da importação com II e IPI (LC 87/1996, art. 13, V) e ICMS com IPI na venda a consumidor final (art. 13, § 2º).
 */
import { describe, expect, test } from 'bun:test';
import type { DadosNfe, IcmsPartilha, Item, NfeMontada, ResultadoMontagemNfe } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

type Impostos = Item['impostos'];
const IPI = { CST: '00', cEnq: '999', pIPI: '10' } as const;
const II = { vBC: '15', vDespAdu: '0', vII: '3', vIOF: '0' };
const ICMS = { CST: '00', orig: '1', pICMS: '18' } as const;

function montar(
  impostos: Partial<Impostos>,
  CFOP: string,
  extra: Partial<DadosNfe> = {},
  doItem: Partial<Item> = {},
): Promise<ResultadoMontagemNfe> {
  const it = item();
  return montarNfe(
    nota({
      ...extra,
      itens: [{ ...it, ...doItem, produto: { ...it.produto, CFOP }, impostos: { ...it.impostos, ...impostos } }],
    }),
    opcoes(),
  );
}

const importar = (impostos: Partial<Impostos>): Promise<ResultadoMontagemNfe> =>
  montar(impostos, '3102', {
    tpNF: '0',
    destinatario: {
      idEstrangeiro: 'X12345',
      xNome: 'EXTERIOR',
      indIEDest: '9',
      endereco: {
        exterior: true,
        xLgr: 'RUA A',
        nro: '1',
        xBairro: 'BAIRRO',
        cPais: '1600',
        xPais: 'CHINA',
      },
    },
  });

/** Só as ocorrências das bases: a nota sintética de importação não leva DI. */
const bases = (r: ResultadoMontagemNfe): string[][] =>
  r.ok ? [] : r.ocorrencias.filter((o) => /\.vBC(ST)?$/.test(o.caminho)).map((o) => [o.caminho, o.code]);

function icms(r: ResultadoMontagemNfe): Record<string, string> {
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  const n: NfeMontada = r.valor;
  const det = n.infNFe.det[0] as unknown as { imposto: { ICMS: Record<string, Record<string, string>> } };
  return Object.values(det.imposto.ICMS)[0] as Record<string, string>;
}

describe('importação', () => {
  const vBCIpi = ['itens[0].impostos.ipi.vBC', 'campo_obrigatorio'];
  const vBCIcms = ['itens[0].impostos.icms.vBC', 'campo_obrigatorio'];

  test('com II, o IPI e o ICMS por alíquota pedem a base', async () => {
    expect(bases(await importar({ ii: II, ipi: IPI, icms: ICMS }))).toEqual([vBCIpi, vBCIcms]);
    expect(bases(await importar({ ii: II, icms: { ...ICMS, CST: '20', pRedBC: '10' } }))).toEqual([vBCIcms]);
  });

  test('sem II, o IPI usa o valor da operação, e o ICMS pede a base', async () => {
    expect(bases(await importar({ ipi: IPI, icms: ICMS }))).toEqual([vBCIcms]);
    expect(bases(await importar({ ii: { ...II, vII: '0' }, ipi: IPI, icms: ICMS }))).toEqual([vBCIcms]);
  });

  test('sem II nem IPI, o ICMS por alíquota pede a base mesmo assim: o imposto integra a própria base', async () => {
    const semII = { ...II, vII: '0' };
    for (const ii of [undefined, semII, { ...semII, vDespAdu: '1' }]) {
      const impostos = ii === undefined ? { icms: ICMS } : { ii, icms: ICMS };
      expect(bases(await importar(impostos))).toEqual([vBCIcms]);
    }
    expect(bases(await importar({ icms: { CST: '51', orig: '1', pICMS: '18', pDif: '100' } }))).toEqual([vBCIcms]);
  });

  test('IOF sem II: a base do IPI também soma os encargos cambiais', async () => {
    const ii = { ...II, vII: '0', vIOF: '1' };
    expect(bases(await importar({ ii, ipi: IPI, icms: { ...ICMS, vBC: '25' } }))).toEqual([vBCIpi]);
  });

  test('a ST por MVA também pede a base', async () => {
    const vBCST = ['itens[0].impostos.icms.st.vBCST', 'campo_obrigatorio'];
    const st = { modBCST: '4', pMVAST: '40', pICMSST: '18' } as const;
    const cst10 = { ...ICMS, CST: '10', vBC: '25', st } as const;
    const ipi = { ...IPI, vBC: '18' };
    expect(bases(await importar({ ii: II, ipi, icms: cst10 }))).toEqual([vBCST]);
    expect(bases(await importar({ ipi, icms: { CST: '30', orig: '1', st } }))).toEqual([vBCST]);
    expect(bases(await importar({ ii: II, ipi, icms: { ...cst10, st: { ...st, vBCST: '35' } } }))).toEqual([]);
    expect(bases(await importar({ icms: cst10 }))).toEqual([vBCST]);
  });

  test('base informada, IPI por unidade, IPI e ICMS sem alíquota não pedem nada', async () => {
    const comBase = { ii: II, ipi: { ...IPI, vBC: '18' }, icms: { ...ICMS, vBC: '25' } };
    expect(bases(await importar(comBase))).toEqual([]);
    const semBase: Partial<Impostos>[] = [
      { ii: II, ipi: { CST: '00', cEnq: '999', qUnid: '10', vUnid: '0.1' }, icms: { ...ICMS, vBC: '25' } },
      { ii: II, ipi: { CST: '03', cEnq: '999' }, icms: { CST: '41', orig: '1' } },
      { ii: II, ipi: { ...IPI, pIPI: '0' }, icms: { ...ICMS, pICMS: '0' } },
    ];
    for (const i of semBase) expect(bases(await importar(i))).toEqual([]);
  });
});

describe('IPI na base do ICMS', () => {
  const fora: Partial<DadosNfe> = { destinatario: DEST_CONTRIBUINTE };

  test('consumidor final: o IPI entra, antes da redução', async () => {
    expect(icms(await montar({ ipi: IPI, icms: ICMS }, '5102'))).toMatchObject({ vBC: '16.50', vICMS: '2.97' });
    const reduzida = await montar({ ipi: IPI, icms: { CST: '20', orig: '1', pICMS: '18', pRedBC: '10' } }, '5102');
    expect(icms(reduzida)).toMatchObject({ vBC: '14.85', vICMS: '2.67' });
    const usoEConsumo = await montar({ ipi: IPI, icms: ICMS }, '5102', { ...fora, indFinal: '1' });
    expect(icms(usoEConsumo)).toMatchObject({ vBC: '16.50' });
  });

  test('consumidor final: vale também na partilha e no CSOSN 900', async () => {
    const partilha = {
      grupo: 'Part',
      CST: '10',
      orig: '1',
      modBC: '3',
      pICMS: '18',
      pBCOp: '100',
      UFST: 'MG',
      st: { modBCST: '0', vBCST: '20', pICMSST: '18' },
    } as const;
    const esperado = { vBC: '16.50', vICMS: '2.97' };
    expect(icms(await montar({ ipi: IPI, icms: partilha }, '5102'))).toMatchObject(esperado);
    const { emitente } = nota();
    const simples = { emitente: { ...emitente, CRT: '1' as const } };
    const csosn = { CSOSN: '900', orig: '1', pICMS: '18' } as const;
    expect(icms(await montar({ ipi: IPI, icms: csosn }, '5102', simples))).toMatchObject(esperado);
  });

  test('consumidor final: vICMS informado sem vBC, calculado sem o IPI, é recusado', async () => {
    const r = await montar({ ipi: IPI, icms: { ...ICMS, vICMS: '2.70' } }, '5102');
    expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([
      ['itens[0].impostos.icms.vICMS', 'valor_divergente'],
    ]);
    const comBase = await montar({ ipi: IPI, icms: { ...ICMS, vBC: '16.50', vICMS: '2.97' } }, '5102');
    expect(comBase.ok).toBe(true);
  });

  test('devolução: o IPI devolvido entra como o da venda', async () => {
    const chNFe = '35261211222333000181550010000001221000001222';
    const devolucao: Partial<DadosNfe> = { finNFe: '4', tpNF: '0', referenciadas: [{ refNFe: chNFe }] };
    const doItem = { impostoDevol: { pDevol: '100', vIPIDevol: '1.50' } };
    const consumidor = await montar({ icms: ICMS }, '1202', devolucao, doItem);
    expect(icms(consumidor)).toMatchObject({ vBC: '16.50', vICMS: '2.97' });
    const revenda = await montar({ icms: ICMS }, '1202', { ...devolucao, ...fora }, doItem);
    expect(icms(revenda)).toMatchObject({ vBC: '15.00', vICMS: '2.70' });
  });

  test('devolução com ST por MVA: o IPI devolvido entra no vBCST como o da venda', async () => {
    const chNFe = '35261211222333000181550010000001221000001222';
    const st = { modBCST: '4', pMVAST: '40', pICMSST: '18' } as const;
    const cst10 = { ...ICMS, CST: '10', st } as const;
    // (15,00 + 1,50) × 1,40 = 23,10. Retenção: 23,10 × 18% = 4,16, menos o ICMS próprio de 2,70.
    const esperado = { vBCST: '23.10', vICMSST: '1.46' };
    expect(icms(await montar({ ipi: IPI, icms: cst10 }, '5401', fora))).toMatchObject(esperado);
    const devolucao: Partial<DadosNfe> = { ...fora, finNFe: '4', tpNF: '0', referenciadas: [{ refNFe: chNFe }] };
    const doItem = { impostoDevol: { pDevol: '100', vIPIDevol: '1.50' } };
    expect(icms(await montar({ icms: cst10 }, '1410', devolucao, doItem))).toMatchObject(esperado);
  });

  test('contribuinte que revende ou industrializa: o IPI fica fora', async () => {
    expect(icms(await montar({ ipi: IPI, icms: ICMS }, '5102', fora))).toMatchObject({ vBC: '15.00', vICMS: '2.70' });
  });

  test('base informada prevalece', async () => {
    const r = await montar({ ipi: IPI, icms: { ...ICMS, vBC: '15' } }, '5102');
    expect(icms(r)).toMatchObject({ vBC: '15.00', vICMS: '2.70' });
  });
});

/** Convênio ICMS 51/00, cláusula segunda, § 1º, e NT 2009/005, p. 48: `pBCOp` sobre o valor da operação com o IPI. */
describe('partilha (ICMSPart): pBCOp na base própria', () => {
  const IPI_8 = { ...IPI, pIPI: '8' };
  const partilha = (vBCST: string, extra: Partial<IcmsPartilha> = {}): IcmsPartilha => ({
    grupo: 'Part',
    CST: '10',
    orig: '0',
    modBC: '3',
    pICMS: '12',
    st: { modBCST: '5', vBCST, pICMSST: '12' },
    pBCOp: '76.39',
    UFST: 'MG',
    ...extra,
  });

  test('exemplo da NT 2009/005', async () => {
    // O valor da operação do exemplo, 38.391,60, sai aqui de um produto de 35.547,78 com IPI de 8% (2.843,82).
    const it = item();
    const produto = { ...it.produto, qCom: '1', vUnCom: '35547.78' };
    const impostos = { ...it.impostos, ipi: IPI_8, icms: partilha('38391.60') };
    const r = await montarNfe(nota({ itens: [{ ...it, produto, impostos }] }), opcoes());
    expect(icms(r)).toMatchObject({
      vBC: '29327.34',
      vICMS: '3519.28',
      vBCST: '38391.60',
      vICMSST: '1087.71',
      pBCOp: '76.39',
    });
  });

  test('o IPI entra também com o destinatário contribuinte', async () => {
    // (15,00 + 1,20) × 76,39% = 12,38. × 12% = 1,49. ST: 16,20 × 12% = 1,94, menos 1,49.
    const esperado = { vBC: '12.38', vICMS: '1.49', vICMSST: '0.45' };
    const impostos = { ipi: IPI_8, icms: partilha('16.20') };
    expect(icms(await montar(impostos, '5102'))).toMatchObject(esperado);
    const contribuinte: Partial<DadosNfe> = { destinatario: DEST_CONTRIBUINTE, indFinal: '0' };
    expect(icms(await montar(impostos, '5102', contribuinte))).toMatchObject(esperado);
  });

  test('vBC informado prevalece, e o vICMS da base cheia é recusado', async () => {
    const informado = partilha('16.20', { vBC: '10', pRedBC: '10' });
    expect(icms(await montar({ ipi: IPI_8, icms: informado }, '5102'))).toMatchObject({ vBC: '10.00', vICMS: '1.20' });
    const r = await montar({ ipi: IPI_8, icms: partilha('16.20', { vICMS: '1.94' }) }, '5102');
    expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code])).toContainEqual([
      'itens[0].impostos.icms.vICMS',
      'valor_divergente',
    ]);
  });

  test('sem conta segura, pede o vBC', async () => {
    const pedido = [['itens[0].impostos.icms.vBC', 'campo_obrigatorio']];
    // O percentual do convênio já considera a redução: com o pRedBC, a base seria reduzida duas vezes.
    const casos: Partial<IcmsPartilha>[] = [{ pRedBC: '23.61' }, { pBCOp: '0' }, { pBCOp: '100.01' }];
    for (const c of casos) expect(bases(await montar({ icms: partilha('15', c) }, '5102'))).toEqual(pedido);
    // Sem alíquota, a base ainda vai para o XML e para o total. Só com o percentual zero ela é zero, e nada se pede.
    for (const c of [{ pRedBC: '23.61' }, { pBCOp: '100.01' }]) {
      expect(bases(await montar({ icms: partilha('15', { ...c, pICMS: '0' }) }, '5102'))).toEqual(pedido);
    }
    const semAliquota = partilha('15', { pBCOp: '0', pICMS: '0' });
    expect(bases(await montar({ icms: semAliquota }, '5102'))).toEqual([]);
    // Percentual malformado: só o formato é acusado.
    const malformado = await montar({ icms: partilha('15', { pBCOp: '76,39' }) }, '5102');
    expect(malformado.ok ? [] : malformado.ocorrencias.map((o) => [o.caminho, o.code])).toEqual([
      ['itens[0].impostos.icms.pBCOp', 'decimal_invalido'],
    ]);
  });

  test('pBCOp 100 segue a conta do pRedBC', async () => {
    // 15,00 × 90% = 13,50.
    const r = await montar({ icms: partilha('15', { pBCOp: '100', pRedBC: '10' }) }, '5102');
    expect(icms(r)).toMatchObject({ vBC: '13.50', vICMS: '1.62' });
  });
});
