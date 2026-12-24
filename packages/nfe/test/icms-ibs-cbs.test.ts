/** IBS e CBS na base do ICMS (`MontarNfeOpcoes.ibsCbsNaBaseDoIcms`). */
import { describe, expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { DadosNfe, Item, MontarNfeOpcoes, NfeMontada, PedidoIbsCbsItem } from '../src/index.ts';
import { calculadoraIbsCbs, Decimal, montarNfe } from '../src/index.ts';
import { DEST_CONTRIBUINTE, item, nota, opcoes } from './helpers/nota.ts';

type Icms = NonNullable<Item['impostos']['icms']>;
const COBRANCA = '2027-03-15T10:00:00-03:00';
const ANTES = '2026-12-15T10:00:00-03:00';

/** Um item: 100,00 de mercadoria, com IBS e CBS sobre 100,00 (10,50 em março de 2027), salvo o que `extra` trocar. */
function dados(icms: Icms, extra: { vUnCom?: string; vBC?: string | undefined; ibsCbs?: false } = {}): DadosNfe {
  const b = item();
  const vBC = 'vBC' in extra ? extra.vBC : '100.00';
  return {
    ...nota({ destinatario: DEST_CONTRIBUINTE }),
    itens: [
      {
        ...b,
        produto: { ...b.produto, qCom: '1', vUnCom: extra.vUnCom ?? '100' },
        impostos: {
          icms,
          pis: b.impostos.pis,
          cofins: b.impostos.cofins,
          ...(extra.ibsCbs === false
            ? {}
            : { ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', ...(vBC ? { vBC } : {}) } } }),
        } as Item['impostos'],
      },
    ],
  } as DadosNfe;
}

async function montar(d: DadosNfe, extra: Partial<MontarNfeOpcoes> = {}, em = COBRANCA): Promise<NfeMontada> {
  const r = await montarNfe(d, opcoes({ tempo: contextoDeTempo({ emissao: relogioFixo(em) }), ...extra }));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

const icmsDe = (n: NfeMontada): Record<string, string> =>
  Object.values((n.infNFe.det[0] as unknown as { imposto: { ICMS: object } }).imposto.ICMS)[0] as Record<
    string,
    string
  >;
const INCLUI = { ibsCbsNaBaseDoIcms: true } as const;
const NAO = { ibsCbsNaBaseDoIcms: false } as const;
const CST00: Icms = { CST: '00', orig: '0', pICMS: '18' };

describe('na data em que IBS e CBS somam no total', () => {
  test('três estados: inclui, não inclui e não informada, com aviso só na última', async () => {
    const inclui = await montar(dados(CST00), INCLUI);
    expect(icmsDe(inclui)).toMatchObject({ vBC: '110.50', vICMS: '19.89' });
    expect(inclui.infNFe.total.ICMSTot).toMatchObject({ vBC: '110.50', vICMS: '19.89', vNF: '100.00' });
    expect(inclui.infNFe.total.vNFTot).toBe('110.50');
    expect(inclui.avisos).toBeUndefined();
    const nao = await montar(dados(CST00), NAO);
    expect(icmsDe(nao)).toMatchObject({ vBC: '100.00', vICMS: '18.00' });
    expect(nao.avisos).toBeUndefined();
    const calada = await montar(dados(CST00));
    expect(icmsDe(calada)).toMatchObject({ vBC: '100.00', vICMS: '18.00' });
    expect(calada.avisos).toEqual([
      { code: 'icms_sem_ibs_cbs', mensagem: expect.stringContaining('ibsCbsNaBaseDoIcms'), itens: [1] },
    ]);
    expect(calada.xml).toBe(nao.xml);
  });

  test('o exemplo do Paraná (Consulta 48/2026): mercadoria de 100,00 e ICMS de 12%', async () => {
    // CBS de 8,7% e IBS de 0,1% sobre 100,00 no grupo pronto; o vProd leva o ICMS de 14,84.
    const grupo = {
      CST: '000',
      cClassTrib: '000001',
      gIBSCBS: {
        vBC: '100.00',
        gIBSUF: { pIBSUF: '0.0500', vIBSUF: '0.05' },
        gIBSMun: { pIBSMun: '0.0500', vIBSMun: '0.05' },
        vIBS: '0.10',
        gCBS: { pCBS: '8.7000', vCBS: '8.70' },
      },
    };
    const d = dados({ CST: '00', orig: '0', pICMS: '12' }, { vUnCom: '114.84' });
    const [i] = d.itens as [Item];
    const pronta = { ...d, itens: [{ ...i, impostos: { ...i.impostos, ibsCbs: { grupo } } }] } as DadosNfe;
    expect(icmsDe(await montar(pronta, INCLUI))).toMatchObject({ vBC: '123.64', vICMS: '14.84' });
  });

  test('base de IBS e CBS calculada sem o ICMS: os dois fecham entre si', async () => {
    let chamadas = 0;
    const base = (it: PedidoIbsCbsItem): string => {
      chamadas++;
      return it.vProd.minus(it.vICMS).toFixed(2);
    };
    const n = await montar(dados(CST00, { vUnCom: '13.82', vBC: undefined }), {
      ...INCLUI,
      ibsCbs: calculadoraIbsCbs({ base }),
    });
    const { IBSCBS } = (n.infNFe.det[0] as unknown as { imposto: { IBSCBS: { gIBSCBS: Record<string, unknown> } } })
      .imposto;
    // O item de 15,00 do guia, agora sem informar nenhum dos dois `vBC`.
    expect(IBSCBS.gIBSCBS.vBC).toBe('11.12');
    expect(icmsDe(n)).toMatchObject({ vBC: '15.00', vICMS: '2.70' });
    expect(n.infNFe.total.vNFTot).toBe('15.00');
    expect(chamadas).toBeGreaterThan(1);
    expect(chamadas).toBeLessThan(5);
  });

  test('redução, FCP e diferimento partem da base com IBS e CBS', async () => {
    const vinte = await montar(dados({ CST: '20', orig: '0', pICMS: '18', pRedBC: '50', pFCP: '2' } as Icms), INCLUI);
    expect(icmsDe(vinte)).toMatchObject({ vBC: '55.25', vICMS: '9.95', vBCFCP: '55.25', vFCP: '1.11' });
    const cinquentaEUm = await montar(dados({ CST: '51', orig: '0', pICMS: '18', pDif: '50' } as Icms), INCLUI);
    expect(icmsDe(cinquentaEUm)).toMatchObject({ vBC: '110.50', vICMSOp: '19.89', vICMS: '9.94' });
  });

  test('a base da substituição tributária fica fora, e a dedução usa o ICMS próprio', async () => {
    const st = { modBCST: '4', pMVAST: '40', pICMSST: '18' } as const;
    const n = await montar(dados({ CST: '10', orig: '0', pICMS: '18', st } as Icms), INCLUI);
    expect(icmsDe(n)).toMatchObject({ vBC: '110.50', vICMS: '19.89', vBCST: '140.00', vICMSST: '5.31' });
  });

  test('a retenção da ST que o sinete calcula diminui, e a nota avisa; com o valor informado, não', async () => {
    const st = { modBCST: '4', pMVAST: '40', pICMSST: '18' } as const;
    const com = (mais: object, icms: object = {}): DadosNfe =>
      dados({ CST: '10', orig: '0', pICMS: '18', ...icms, st: { ...st, ...mais } } as Icms);
    const codigos = async (d: DadosNfe, o: Parameters<typeof montar>[1] = INCLUI): Promise<unknown> =>
      (await montar(d, o)).avisos?.map((a) => [a.code, a.itens]);
    const avisa = [['icms_st_menor_com_ibs_cbs', [1]]];
    expect(await codigos(com({}))).toEqual(avisa);
    // O valor próprio informado já é o da base com IBS e CBS: a retenção caiu do mesmo jeito.
    expect(await codigos(com({}, { vICMS: '19.89' }))).toEqual(avisa);
    expect(await codigos(com({ vICMSST: '5.31', pFCPST: '2' }, { pFCP: '2', vFCP: '2.21' }))).toEqual(avisa);
    // A base da ST informada igual à de antes não muda a conta. Com IBS e CBS nela, a retenção aumenta.
    expect(await codigos(com({ vBCST: '140.00' }))).toEqual(avisa);
    expect(await codigos(com({ vBCST: '154.70' }))).toBeUndefined();
    // Na pauta, a base é sempre informada e não acompanha a opção.
    expect(await codigos(com({ modBCST: '5', pMVAST: undefined, vBCST: '140.00' }))).toEqual(avisa);
    // O FCP da ST também é por diferença.
    expect(await codigos(com({ vICMSST: '5.31', pFCPST: '2' }, { pFCP: '2' }))).toEqual(avisa);
    expect(await codigos(com({ vICMSST: '5.31' }))).toBeUndefined();
    expect(await codigos(com({ vICMSDeducaoST: '18.00' }))).toBeUndefined();
    expect(await codigos(com({}, { vBC: '100.00' }))).toBeUndefined();
    // Item que a opção não alcança: a base da ST informada abaixo da calculada não é efeito dela.
    expect(await codigos(com({ vBCST: '130.00' }, { vBC: '100.00' }))).toBeUndefined();
    const cst30 = dados({ CST: '30', orig: '0', st: { ...st, vBCST: '130.00' } } as unknown as Icms);
    expect(await codigos(cst30)).toBeUndefined();
    // O ICMS da ST subiu e o FCP da ST caiu: um não esconde o outro.
    const fcp = com({ vBCST: '154.70', pFCPST: '2', vBCFCPST: '140.00' }, { pFCP: '2' });
    expect(await codigos(fcp)).toEqual(avisa);
    // A dedução não mudou: a queda vem da base que quem emite informou.
    expect(await codigos(com({ vICMSDeducaoST: '18.00', vBCST: '130.00' }))).toBeUndefined();
    expect(await codigos(com({ vBCST: '154.70', pFCPST: '2', vBCFCPST: '130.00' }))).toBeUndefined();
    // Na pauta, o vBCST ajustado precisa do vICMSST para encerrar o aviso.
    const pauta = { modBCST: '5', pMVAST: undefined, vBCST: '154.70' };
    expect(await codigos(com(pauta))).toEqual(avisa);
    expect(await codigos(com({ ...pauta, vICMSST: '7.96' }))).toBeUndefined();
    // A retenção que já era zero não diminui, e a do valor próprio informado na nota complementar também não.
    expect(await codigos(com({ modBCST: '5', pMVAST: undefined, vBCST: '90.00' }))).toBeUndefined();
    const complementar = {
      ...com({}, { vICMS: '18.00' }),
      finNFe: '2',
      referenciadas: [{ refNFe: '35260911222333000181550010000001231000000013' }],
    } as DadosNfe;
    expect(await codigos(complementar)).toBeUndefined();
    expect(await codigos(com({}), NAO)).toBeUndefined();
    expect(await codigos(com({}), {})).toEqual([['icms_sem_ibs_cbs', [1]]]);
  });

  test('o arredondamento que alterna entre dois centavos para no estado repetido', async () => {
    let chamadas = 0;
    const base = (it: PedidoIbsCbsItem): string => {
      chamadas++;
      return it.vProd.minus(it.vICMS).toFixed(2);
    };
    const n = await montar(dados(CST00, { vUnCom: '9.97', vBC: undefined }), {
      ...INCLUI,
      ibsCbs: calculadoraIbsCbs({ base }),
    });
    expect(chamadas).toBeLessThan(6);
    expect(['1.94', '1.95']).toContain((icmsDe(n) as { vICMS: string }).vICMS);
  });

  test('vBC informado, sem ICMS próprio e Simples Nacional: a opção não muda nada e não há aviso', async () => {
    const casos: Icms[] = [
      { CST: '00', orig: '0', pICMS: '18', vBC: '105.00' },
      { CST: '40', orig: '0' } as Icms,
      { CSOSN: '900', orig: '0', pICMS: '18' } as Icms,
    ];
    for (const icms of casos) {
      const d = dados(icms);
      // O optante pelo regime regular é o CRT 1 que leva IBS e CBS no total.
      const optante = (): DadosNfe => ({
        ...d,
        emitente: { ...d.emitente, CRT: '1', tpRegimeIBSCBS: '1' },
        itens: d.itens.map((it) => ({ ...it, produto: { ...it.produto, cAtivSN: '01' } })),
      });
      const nota1 = 'CSOSN' in icms ? optante() : d;
      const calada = await montar(nota1);
      expect(calada.avisos, JSON.stringify(icms)).toBeUndefined();
      expect((await montar(nota1, INCLUI)).xml, JSON.stringify(icms)).toBe(calada.xml);
    }
    expect((await montar(dados(CST00, { ibsCbs: false }))).avisos).toBeUndefined();
  });

  test('vICMS informado é conferido contra a base da opção, uma vez só', async () => {
    const com = (vICMS: string): DadosNfe => dados({ CST: '00', orig: '0', pICMS: '18', vICMS });
    expect(icmsDe(await montar(com('19.89'), INCLUI)).vICMS).toBe('19.89');
    const r = await montarNfe(
      com('18.00'),
      opcoes({ tempo: contextoDeTempo({ emissao: relogioFixo(COBRANCA) }), ...INCLUI }),
    );
    expect(r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code, o.origem])).toEqual([
      ['itens[0].impostos.icms.vICMS', 'valor_divergente', 'entrada'],
    ]);
  });

  test('calculadora que recusa: a ocorrência do ICMS mal informado volta junto, sem divergência por consequência', async () => {
    const recusa = {
      calcular: () => ({ itens: [], ocorrencias: [{ caminho: 'x', code: 'ibscbs_calculo', mensagem: 'fora do ar' }] }),
    };
    const r = await montarNfe(
      dados({ CST: '00', orig: '0', pICMS: 'dezoito', vICMS: '19.89' }),
      opcoes({ tempo: contextoDeTempo({ emissao: relogioFixo(COBRANCA) }), ...INCLUI, ibsCbs: recusa }),
    );
    expect(r.ok ? [] : r.ocorrencias.map((o) => o.code)).toEqual(['ibscbs_calculo', 'decimal_invalido']);
  });
});

test('antes de somarem no total, a opção não muda nada e não há aviso', async () => {
  const calada = await montar(dados(CST00), {}, ANTES);
  expect(calada.avisos).toBeUndefined();
  for (const o of [INCLUI, NAO]) expect((await montar(dados(CST00), o, ANTES)).xml).toBe(calada.xml);
  expect(Decimal.of(icmsDe(calada).vBC ?? '0').toFixed(2)).toBe('100.00');
});
