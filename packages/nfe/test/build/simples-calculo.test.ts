/**
 * Cálculo do `gTribSN` a partir da classificação (NT 2026.005 v1.01, itens 2.3, 2.4 e 3), com os casos numéricos da issue
 * #256. As alíquotas efetivas são inventadas. O IBS de 0,05% e 0,05% e a CBS de 10,40% são os de 2027.
 */
import { describe, expect, test } from 'bun:test';
import type { ClassificacaoIbsCbs, DadosNfe, Item, MontarNfeOpcoes, ResultadoMontagemNfe } from '../../src/index.ts';
import { calculadoraIbsCbs, montarNfe } from '../../src/index.ts';
import { item, nota, opcoes } from '../helpers/nota.ts';

type Emitente = Pick<DadosNfe['emitente'], 'CRT' | 'tpRegimeIBSCBS'>;
type Simples = NonNullable<ClassificacaoIbsCbs['gTribSN']>;

const FEV = '2027-02-28T10:00:00-03:00';
const MARCO = '2027-03-01T10:00:00-03:00';
const c = { CST: '000', cClassTrib: '000001' } as const;
const CL = 'itens[0].impostos.ibsCbs.classificacao';
const AMBOS: Simples = { receitaBruta: '1000.00', gIBSSN: { pIBSSN: '1.50' }, gCBSSN: { pCBSSN: '0.123' } };
const SO_CBS: Simples = { receitaBruta: '1000.00', gCBSSN: { pCBSSN: '0.80' } };

const devolucao = {
  finNFe: '4',
  tpNF: '0',
  referenciadas: [{ refNFe: '35261211222333000181550010000001231123456780' }],
  origemIbsCbs: { fatoGerador: '2027-03-01' },
  pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
} as unknown as Partial<DadosNfe>;

const CHAVE_FORNECEDOR = '35260111444777000161550010000001231123456784';
/** Compra devolvida: a nota de origem é do CNPJ do fornecedor. */
const deFora = {
  ...devolucao,
  tpNF: '1',
  referenciadas: [{ refNFe: CHAVE_FORNECEDOR }],
} as unknown as Partial<DadosNfe>;

const compra = (tpEnteGov: string, pRedutor = '39.70'): Partial<DadosNfe> =>
  ({ gCompraGov: { tpEnteGov, pRedutor, tpOperGov: '1' } }) as unknown as Partial<DadosNfe>;

function itemDe(emitente: Emitente, classificacao: Partial<ClassificacaoIbsCbs>, vUnCom = '1000'): Item {
  const base = item({}, emitente.CRT === '1' ? { CSOSN: '102', orig: '0' } : { CST: '00', orig: '0', pICMS: '18' });
  return {
    produto: { ...base.produto, qCom: '1', vUnCom, cAtivSN: '01' },
    impostos: {
      icms: base.impostos.icms,
      pis: { CST: '08' },
      cofins: { CST: '08' },
      ibsCbs: { classificacao: { ...c, ...classificacao } },
    } as Item['impostos'],
  };
}

interface Extras {
  readonly dia?: string;
  readonly dados?: Partial<DadosNfe>;
  readonly opcoes?: Partial<MontarNfeOpcoes>;
}

function montarItens(emitente: Emitente, itens: readonly Item[], x: Extras = {}): Promise<ResultadoMontagemNfe> {
  const n = nota();
  return montarNfe(
    { ...n, emitente: { ...n.emitente, ...emitente }, itens, ...x.dados },
    opcoes({ ambiente: 'producao', ...x.opcoes }, x.dia ?? MARCO),
  );
}

const montar = (
  emitente: Emitente,
  classificacao: Partial<ClassificacaoIbsCbs>,
  x: Extras = {},
): Promise<ResultadoMontagemNfe> => montarItens(emitente, [itemDe(emitente, classificacao)], x);

function xmlDe(r: ResultadoMontagemNfe): string {
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor.xml;
}
const campo = (xml: string, nome: string): string | undefined => new RegExp(`<${nome}>([^<]*)`).exec(xml)?.[1];
const campos = (xml: string, ...nomes: string[]): (string | undefined)[] => nomes.map((n) => campo(xml, n));
const recusas = (r: ResultadoMontagemNfe): string[] => (r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${o.code}`));
/** Os avisos do regime, sem os do ICMS. */
const codigos = (r: ResultadoMontagemNfe): string[] =>
  r.ok ? (r.valor.avisos ?? []).map((a) => a.code).filter((code) => !code.startsWith('icms_')) : ['recusada'];
const SN = ['pIBSSN', 'vIBSSN', 'pCBSSN', 'vCBSSN'] as const;

describe('os grupos de cada regime, pela classificação', () => {
  test('S1: CRT 1 leva só o gTribSN, fora do total', async () => {
    const xml = xmlDe(await montar({ CRT: '1' }, { gTribSN: AMBOS }));
    expect(xml).not.toContain('<gIBSCBS>');
    expect(campos(xml, ...SN, 'vBCIBSCBS', 'vNFTot')).toEqual(['1.50', '15.00', '0.123', '1.23', '0.00', '1000.00']);
  });

  test('S2: cada item arredonda o seu, e o total é a soma', async () => {
    const e = { CRT: '1' } as const;
    const it = (v: string): Item => itemDe(e, { gTribSN: { ...AMBOS, receitaBruta: v } }, v);
    const xml = xmlDe(await montarItens(e, [it('333.33'), it('66.67')]));
    expect([...xml.matchAll(/<vIBSSN>([^<]*)/g)].map((m) => m[1])).toEqual(['5.00', '1.00', '6.00']);
    expect([...xml.matchAll(/<vCBSSN>([^<]*)/g)].map((m) => m[1])).toEqual(['0.41', '0.08', '0.49']);
  });

  test('S3: CRT 2 leva o IBS regular, a CBS zerada e a CBS do Simples', async () => {
    const xml = xmlDe(await montar({ CRT: '2' }, { vBC: '820.00', gTribSN: SO_CBS }));
    expect(campos(xml, 'vBCIBSCBS', 'vIBS', 'pCBS', 'vCBS', 'vCBSSN', 'vNFTot')).toEqual([
      '820.00',
      '0.82',
      '0.00',
      '0.00',
      '8.00',
      '1000.82',
    ]);
    expect(xml).not.toContain('<gIBSSN>');
  });

  test('S4 e S5: CRT 3 com opção pendente leva o regular cheio e o gTribSN', async () => {
    const dois = xmlDe(
      await montar(
        { CRT: '3', tpRegimeIBSCBS: '2' },
        { vBC: '820.00', gTribSN: { ...AMBOS, gCBSSN: { pCBSSN: '0.80' } } },
      ),
    );
    expect(campos(dois, 'vIBS', 'vCBS', 'vIBSSN', 'vCBSSN', 'vNFTot')).toEqual([
      '0.82',
      '85.28',
      '15.00',
      '8.00',
      '1086.10',
    ]);
    const tres = xmlDe(await montar({ CRT: '3', tpRegimeIBSCBS: '3' }, { vBC: '820.00', gTribSN: SO_CBS }));
    expect(campos(tres, 'vCBS', 'pIBSSN', 'vCBSSN', 'vNFTot')).toEqual(['85.28', undefined, '8.00', '1086.10']);
  });

  test('S10: metade do centavo arredonda para o par', async () => {
    const gTribSN = { ...AMBOS, receitaBruta: '331.00' };
    const xml = xmlDe(await montar({ CRT: '1' }, { gTribSN }));
    expect(campos(xml, 'vIBSSN', 'vCBSSN')).toEqual(['4.96', '0.41']);
  });

  test('CST sem tributação leva o gTribSN sem avisar', async () => {
    const r = await montar({ CRT: '1' }, { CST: '410', cClassTrib: '410001', gTribSN: AMBOS });
    expect(campos(xmlDe(r), 'vIBSSN', 'vNFTot')).toEqual(['15.00', '1000.00']);
    expect(r.ok && r.valor.avisos).toBeFalsy();
  });

  test('CRT 1 com redução de alíquota: sem o gIBSCBS, o cClassTrib não pede mais nada', async () => {
    const xml = xmlDe(await montar({ CRT: '1' }, { CST: '200', cClassTrib: '200003', gTribSN: AMBOS }));
    expect(xml).toContain('<cClassTrib>200003</cClassTrib><gTribSN>');
  });

  test('CRT 2 com redução: a CBS segue zerada', async () => {
    const r = { CST: '200', cClassTrib: '200034', vBC: '820.00', gTribSN: SO_CBS };
    const xml = xmlDe(await montar({ CRT: '2' }, r));
    expect(campos(xml, 'pCBS', 'vCBS', 'vCBSSN')).toEqual(['0.00', '0.00', '8.00']);
  });

  test('em fevereiro também: quem já informa o gTribSN não recebe aviso', async () => {
    const r = await montar({ CRT: '1' }, { gTribSN: AMBOS }, { dia: FEV });
    expect(campos(xmlDe(r), 'vIBSSN', 'vNFTot')).toEqual(['15.00', '1000.00']);
    expect(r.ok && r.valor.avisos).toBeFalsy();
  });
});

describe('receita bruta e valores informados', () => {
  test('a opção receitaBruta da calculadora vale para o item que não a informa', async () => {
    const ibsCbs = calculadoraIbsCbs({ receitaBruta: (it) => it.vProd.toFixed(2) });
    const { receitaBruta: _, ...sem } = AMBOS;
    expect(
      campos(xmlDe(await montar({ CRT: '1' }, { gTribSN: sem }, { opcoes: { ibsCbs } })), 'vIBSSN', 'vCBSSN'),
    ).toEqual(['15.00', '1.23']);
    const dele = { ...AMBOS, receitaBruta: '500.00' };
    expect(campo(xmlDe(await montar({ CRT: '1' }, { gTribSN: dele }, { opcoes: { ibsCbs } })), 'vIBSSN')).toBe('7.50');
  });

  test('a opção não é consultada no item que já traz os dois valores', async () => {
    const ibsCbs = calculadoraIbsCbs({ receitaBruta: (it) => it.vProd.toFixed(2) });
    // O fornecedor usou outra base: a devolução repete o XML dele.
    const doXml: Simples = {
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '14.25' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.17' },
    };
    const xml = xmlDe(await montar({ CRT: '3' }, { gTribSN: doXml }, { dados: deFora, opcoes: { ibsCbs } }));
    expect(campos(xml, 'vIBSSN', 'vCBSSN')).toEqual(['14.25', '1.17']);
    // Com um valor só, a opção calcula o que falta.
    const { vCBSSN: _, ...gCBSSN } = doXml.gCBSSN;
    const falta = { gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' }, gCBSSN };
    expect(campo(xmlDe(await montar({ CRT: '1' }, { gTribSN: falta }, { opcoes: { ibsCbs } })), 'vCBSSN')).toBe('1.23');
  });

  test('receita bruta que depende do ICMS segue o ICMS que sai na nota', async () => {
    const ibsCbs = calculadoraIbsCbs({ receitaBruta: (it) => it.vProd.minus(it.vICMS).toFixed(2) });
    // Alíquota alta, para os centavos do ICMS da segunda volta aparecerem no valor.
    const gTribSN: Simples = { gCBSSN: { pCBSSN: '80.00' } };
    const x = { opcoes: { ibsCbs, ibsCbsNaBaseDoIcms: true } };
    const xml = xmlDe(await montar({ CRT: '2' }, { vBC: '820.00', gTribSN }, x));
    const vICMS = Number(campo(xml, 'vICMS'));
    expect(vICMS).toBeGreaterThan(180);
    expect(campo(xml, 'vCBSSN')).toBe(((1000 - vICMS) * 0.8).toFixed(2));
  });

  test('sem receita bruta, os dois valores vêm informados, ou é ocorrência', async () => {
    const valores: Simples = {
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' },
    };
    expect(campo(xmlDe(await montar({ CRT: '1' }, { gTribSN: valores })), 'vCBSSN')).toBe('1.23');
    const falta = { ...valores, gCBSSN: { pCBSSN: '0.123' } };
    expect(recusas(await montar({ CRT: '1' }, { gTribSN: falta }))).toEqual([
      `${CL}.gTribSN.receitaBruta campo_obrigatorio`,
    ]);
  });

  test('R4: valor informado que não fecha com a alíquota', async () => {
    const com = (vIBSSN: string): Partial<ClassificacaoIbsCbs> => ({
      gTribSN: { ...AMBOS, gIBSSN: { pIBSSN: '1.50', vIBSSN } },
    });
    expect(recusas(await montar({ CRT: '1' }, com('15.00')))).toEqual([]);
    expect(recusas(await montar({ CRT: '1' }, com('15.01')))).toEqual([`${CL}.gTribSN.gIBSSN.vIBSSN valor_divergente`]);
  });

  test('número malformado é apontado no campo', async () => {
    const gTribSN = { ...AMBOS, receitaBruta: 'mil', gIBSSN: { pIBSSN: '1.23456' } };
    expect(recusas(await montar({ CRT: '1' }, { gTribSN }))).toEqual([
      `${CL}.gTribSN.receitaBruta decimal_invalido`,
      `${CL}.gTribSN.gIBSSN.pIBSSN decimal_invalido`,
    ]);
  });
});

describe('o que não cabe no regime', () => {
  test('CRT 1 com vBC: não há tributação regular para a base', async () => {
    expect(recusas(await montar({ CRT: '1' }, { vBC: '820.00', gTribSN: AMBOS }))).toEqual([
      `${CL}.vBC combinacao_invalida`,
    ]);
  });

  test('CRT 1 com campo do gIBSCBS', async () => {
    const gDif = { pDifUF: '100', pDifMun: '100', pDifCBS: '100' };
    const r = await montar({ CRT: '1' }, { CST: '510', cClassTrib: '510001', gDif, gTribSN: AMBOS });
    expect(r.ok ? [] : r.ocorrencias.map((o) => o.code)).toEqual(['ibscbs_classificacao_invalida']);
  });

  test('subgrupo que falta ou sobra', async () => {
    expect(recusas(await montar({ CRT: '1' }, { gTribSN: SO_CBS }))).toEqual([
      `${CL}.gTribSN.gIBSSN campo_obrigatorio`,
    ]);
    expect(recusas(await montar({ CRT: '2' }, { vBC: '820.00', gTribSN: AMBOS }))).toEqual([
      `${CL}.gTribSN.gIBSSN combinacao_invalida`,
    ]);
  });

  test('sem o gTribSN, a mensagem manda informá-lo na classificação', async () => {
    const r = await montar({ CRT: '1' }, { vBC: '820.00' });
    expect(recusas(r)).toEqual([`${CL}.gTribSN campo_obrigatorio`]);
    expect(r.ok ? '' : r.ocorrencias[0]?.mensagem).toContain('classificacao.gTribSN');
  });
});

describe('compra governamental', () => {
  test('S11: na venda à União, o IBS do Simples passa para a CBS', async () => {
    const xml = xmlDe(await montar({ CRT: '1' }, { gTribSN: AMBOS }, { dados: compra('1') }));
    expect(campos(xml, ...SN, 'vNFTot')).toEqual(['0.00', '0.00', '1.623', '16.23', '1000.00']);
  });

  test('na venda à União, os valores informados passam junto com as alíquotas', async () => {
    const valores: Simples = {
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' },
    };
    for (const gTribSN of [valores, { ...valores, receitaBruta: '1000.00' }]) {
      const xml = xmlDe(await montar({ CRT: '1' }, { gTribSN }, { dados: compra('1') }));
      expect(campos(xml, ...SN)).toEqual(['0.00', '0.00', '1.623', '16.23']);
    }
    // 1,50 e 0,12 arredondados em separado somam 1,62, e a conta única dá 1,63.
    const centavo = (vCBSSN: string): Partial<ClassificacaoIbsCbs> => ({
      gTribSN: {
        receitaBruta: '100.30',
        gIBSSN: { pIBSSN: '1.50', vIBSSN: '1.50' },
        gCBSSN: { pCBSSN: '0.123', vCBSSN },
      },
    });
    expect(campo(xmlDe(await montar({ CRT: '1' }, centavo('0.12'), { dados: compra('1') })), 'vCBSSN')).toBe('1.63');
    expect(recusas(await montar({ CRT: '1' }, centavo('0.15'), { dados: compra('1') }))).toEqual([
      `${CL}.gTribSN.gCBSSN.vCBSSN valor_divergente`,
    ]);
    // Já somado por quem emite: nada a passar.
    const somado: Simples = { gIBSSN: { pIBSSN: '0' }, gCBSSN: { pCBSSN: '1.623', vCBSSN: '16.23' } };
    const r = await montar({ CRT: '1' }, { gTribSN: { ...somado, receitaBruta: '1000.00' } }, { dados: compra('1') });
    expect(campos(xmlDe(r), ...SN)).toEqual(['0.00', '0.00', '1.623', '16.23']);
  });

  test('na venda à União, um valor informado sem o outro não dá para somar', async () => {
    for (const gTribSN of [
      { ...AMBOS, gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' } },
      { ...AMBOS, gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' } },
    ])
      expect(recusas(await montar({ CRT: '1' }, { gTribSN }, { dados: compra('1') }))).toEqual([
        `${CL}.gTribSN combinacao_invalida`,
      ]);
  });

  test('na venda ao Estado, as alíquotas ficam como informadas', async () => {
    const xml = xmlDe(await montar({ CRT: '1' }, { gTribSN: AMBOS }, { dados: compra('2') }));
    expect(campos(xml, ...SN)).toEqual(['1.50', '15.00', '0.123', '1.23']);
  });

  test('a troca só vale em 2027 e 2028', async () => {
    const r = await montar(
      { CRT: '1' },
      { gTribSN: AMBOS },
      { dados: compra('1', '0'), dia: '2026-12-20T10:00:00-03:00' },
    );
    expect(campos(xmlDe(r), 'pIBSSN', 'pCBSSN')).toEqual(['1.50', '0.123']);
  });

  test('CRT 2 para a União: a NT não diz de onde sai o IBS da soma', async () => {
    const r = await montar({ CRT: '2' }, { vBC: '820.00', gTribSN: SO_CBS }, { dados: compra('1') });
    expect(recusas(r)).toEqual([`${CL}.gTribSN combinacao_invalida`]);
  });
});

test('na importação, o regime do optante não tira nem zera a tributação regular', async () => {
  for (const [CRT, gTribSN] of [
    ['1', AMBOS],
    ['2', SO_CBS],
  ] as const) {
    const it = itemDe({ CRT }, { vBC: '820.00', gTribSN });
    const itens = [{ ...it, produto: { ...it.produto, CFOP: '3102' } }];
    const r = await montarItens({ CRT }, itens, { dados: { tpNF: '0' } });
    expect(campos(xmlDe(r), 'vCBS')).toEqual(['85.28']);
    expect(codigos(r)).toEqual(['simples_entrada_a_conferir']);
  }
});

describe('devolução repete a nota de origem', () => {
  test('S13: CRT 3 devolve a fornecedor do Simples só com o gTribSN', async () => {
    const xml = xmlDe(await montar({ CRT: '3' }, { gTribSN: AMBOS }, { dados: devolucao }));
    expect(xml).not.toContain('<gIBSCBS>');
    expect(campos(xml, 'vIBSSN', 'vCBSSN', 'vNFTot')).toEqual(['15.00', '1.23', '1000.00']);
  });

  test('sem o vBC, o gIBSCBS que falta não passa calado, nem com a opção base', async () => {
    const x = { dados: deFora, opcoes: { ibsCbs: calculadoraIbsCbs({ base: () => '820.00' }) } };
    const r = await montar({ CRT: '3' }, { gTribSN: AMBOS }, x);
    expect(campo(xmlDe(r), 'vNFTot')).toBe('1000.00');
    const aviso = r.ok ? r.valor.avisos?.find((a) => a.code === 'devolucao_a_conferir') : undefined;
    expect([aviso?.itens, aviso?.mensagem.includes('vBC')]).toEqual([[1], true]);
    const comBase = await montar({ CRT: '3' }, { vBC: '820.00', gTribSN: AMBOS }, x);
    expect(campo(xmlDe(comBase), 'vNFTot')).toBe('1086.10');
    expect(codigos(comBase)).toEqual([]);
  });

  test('só o gCBSSN num item tributado, sem o vBC: nenhum regime sai assim', async () => {
    expect(recusas(await montar({ CRT: '3' }, { gTribSN: SO_CBS }, { dados: deFora }))).toEqual([
      `${CL}.gTribSN combinacao_invalida`,
    ]);
  });

  test('a devolução da própria venda à União passa o IBS para a CBS, como a venda', async () => {
    const daUniao = { ...devolucao, ...compra('1') };
    const somado = ['0.00', '0.00', '1.623', '16.23'];
    const valores: Simples = {
      gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' },
      gCBSSN: { pCBSSN: '0.123', vCBSSN: '1.23' },
    };
    // Repetindo a classificação da venda, ou o que saiu no XML dela.
    const doXml: Simples = {
      gIBSSN: { pIBSSN: '0.00', vIBSSN: '0.00' },
      gCBSSN: { pCBSSN: '1.623', vCBSSN: '16.23' },
    };
    for (const gTribSN of [AMBOS, valores, doXml])
      for (const [e, vBC] of [
        [{ CRT: '1' }, undefined],
        [{ CRT: '3', tpRegimeIBSCBS: '2' }, '820.00'],
        [{ CRT: '3' }, '820.00'],
      ] as const) {
        const xml = xmlDe(await montar(e, { gTribSN, ...(vBC && { vBC }) }, { dados: daUniao }));
        expect(campos(xml, ...SN)).toEqual(somado);
      }
    // A nota de outro emitente é repetida como veio.
    const outra = await montar({ CRT: '3' }, { gTribSN: AMBOS }, { dados: { ...deFora, ...compra('1') } });
    expect(campos(xmlDe(outra), ...SN)).toEqual(['1.50', '15.00', '0.123', '1.23']);
  });

  test('devolução da própria venda à União no CRT 2: recusada como a venda', async () => {
    const r = await montar(
      { CRT: '2' },
      { vBC: '820.00', gTribSN: SO_CBS },
      { dados: { ...devolucao, ...compra('1') } },
    );
    expect(recusas(r)).toEqual([`${CL}.gTribSN combinacao_invalida`]);
    expect(r.ok ? '' : r.ocorrencias[0]?.mensagem).toContain('ibsCbs.grupo');
  });

  test('na própria venda em outro regime, o aviso diz que faltou o vBC', async () => {
    const r = await montar({ CRT: '3' }, { gTribSN: AMBOS }, { dados: devolucao });
    const aviso = r.ok ? r.valor.avisos?.find((a) => a.code === 'devolucao_a_conferir') : undefined;
    expect(aviso?.mensagem).toContain('não traz o vBC');
  });

  test('a devolução da própria venda segue o regime do emitente', async () => {
    const venda = { vBC: '820.00', gTribSN: SO_CBS };
    const crt2 = await montar({ CRT: '2' }, venda, { dados: devolucao });
    expect(campos(xmlDe(crt2), 'vIBS', 'vCBS', 'vCBSSN')).toEqual(['0.82', '0.00', '8.00']);
    const pendente = await montar({ CRT: '3', tpRegimeIBSCBS: '3' }, venda, { dados: devolucao });
    expect(campos(xmlDe(pendente), 'vIBS', 'vCBS', 'vCBSSN')).toEqual(['0.82', '85.28', '8.00']);
    // Só o regime de hoje diz se a CBS da venda era zerada ou cheia, e ele pode ter mudado desde ela.
    expect([codigos(crt2), codigos(pendente)]).toEqual([['devolucao_a_conferir'], ['devolucao_a_conferir']]);
    // O mesmo no gIBSCBS que não sai: a venda pode ter sido no CRT 3 com opção pendente, com os dois grupos.
    const crt1 = await montar({ CRT: '1' }, { gTribSN: AMBOS }, { dados: devolucao });
    expect(codigos(crt1)).toEqual(['devolucao_a_conferir']);
    // Com o vBC e os dois subgrupos, a classificação já diz tudo.
    const dois = { vBC: '820.00', gTribSN: AMBOS };
    expect(codigos(await montar({ CRT: '3', tpRegimeIBSCBS: '2' }, dois, { dados: devolucao }))).toEqual([]);
    // A base do gIBSCBS falta, e o regime diz que ele sai.
    const semBase = await montar({ CRT: '2' }, { gTribSN: SO_CBS }, { dados: devolucao });
    expect(semBase.ok).toBe(false);
  });

  test('S12: CRT 1 devolve a fornecedor do regime normal só com o vBC', async () => {
    const xml = xmlDe(await montar({ CRT: '1' }, { vBC: '820.00' }, { dados: devolucao }));
    expect([campo(xml, 'vNFTot'), xml.includes('<gTribSN>')]).toEqual(['1086.10', false]);
  });

  test('origem com os dois grupos e os dois subgrupos: saem os dois', async () => {
    const xml = xmlDe(await montar({ CRT: '3' }, { vBC: '820.00', gTribSN: AMBOS }, { dados: devolucao }));
    expect(campos(xml, 'vCBS', 'vIBSSN', 'vNFTot')).toEqual(['85.28', '15.00', '1086.10']);
  });

  test('vBC só com o gCBSSN: a origem pode ter a CBS zerada ou cheia', async () => {
    const r = await montar({ CRT: '3' }, { vBC: '820.00', gTribSN: SO_CBS }, { dados: devolucao });
    expect(recusas(r)).toEqual([`${CL}.gTribSN combinacao_invalida`]);
    expect(r.ok ? '' : r.ocorrencias[0]?.mensagem).toContain('ibsCbs.grupo');
  });
});

test('sem gTribSN, a classificação sai como antes', async () => {
  const xml = xmlDe(await montar({ CRT: '3' }, { vBC: '820.00' }));
  expect(campos(xml, 'vIBS', 'vCBS', 'vNFTot')).toEqual(['0.82', '85.28', '1086.10']);
});

test('uma calculadora própria recebe o gTribSN e o que fazer com o gIBSCBS', async () => {
  const pedidos: unknown[] = [];
  const padrao = calculadoraIbsCbs();
  const ibsCbs: NonNullable<MontarNfeOpcoes['ibsCbs']> = {
    calcular: (p) => {
      pedidos.push(...p.itens.map((i) => [i.tributacaoRegular, i.gTribSN?.gCBSSN?.pCBSSN.toString()]));
      return padrao.calcular(p);
    },
  };
  await montar({ CRT: '1' }, { gTribSN: AMBOS }, { opcoes: { ibsCbs } });
  await montar({ CRT: '2' }, { vBC: '820.00', gTribSN: SO_CBS }, { opcoes: { ibsCbs } });
  await montar({ CRT: '3' }, { vBC: '820.00' }, { opcoes: { ibsCbs } });
  expect(pedidos).toEqual([
    ['sem_grupo', '0.123'],
    ['cbs_zerada', '0.8'],
    [undefined, undefined],
  ]);
});
