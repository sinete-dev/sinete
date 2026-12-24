/**
 * Bases em que a norma soma tributo da própria nota: IPI da importação com o II (Decreto 7.212/2010, art. 190, I, "a"),
 * ICMS da importação com II e IPI (LC 87/1996, art. 13, V) e ICMS com IPI na venda a consumidor final (art. 13, § 2º).
 */
import { describe, expect, test } from 'bun:test';
import type { DadosNfe, Item, NfeMontada, ResultadoMontagemNfe } from '../../src/index.ts';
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
