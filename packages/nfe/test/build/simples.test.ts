/**
 * Grupos do IBS e da CBS por regime do emitente (NT 2026.005 v1.01, itens 2.1 a 2.4), com os casos numéricos da issue
 * #256. Os valores do `gTribSN` são alíquota efetiva x receita, com alíquotas inventadas. O IBS de 0,05% e 0,05% e a CBS
 * de 10,40% são os de 2027 (NT 2025.002 v1.61, UB18-10, UB37-10 e UB56-20).
 */
import { describe, expect, test } from 'bun:test';
import type { DadosNfe, IbsCbsItem, Item, NfeMontada, ResultadoMontagemNfe } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { item, nota, opcoes } from '../helpers/nota.ts';

type Grupo = NonNullable<Extract<IbsCbsItem, { readonly grupo: unknown }>['grupo']>;
type Emitente = Pick<DadosNfe['emitente'], 'CRT' | 'tpRegimeIBSCBS'>;

const FEV = '2027-02-28T10:00:00-03:00';
const MARCO = '2027-03-01T10:00:00-03:00';
const CHAVE_REF = '35261211222333000181550010000001231123456780';
const CHAVE_FORNECEDOR = '35260111444777000161550010000001231123456784';
const c = { CST: '000', cClassTrib: '000001' } as const;
const SN = { CSOSN: '102', orig: '0' } as const;
const ICMS18 = { CST: '00', orig: '0', pICMS: '18' } as const;

const regular = (pCBS: string, vCBS: string): NonNullable<Grupo['gIBSCBS']> => ({
  vBC: '820.00',
  gIBSUF: { pIBSUF: '0.05', vIBSUF: '0.41' },
  gIBSMun: { pIBSMun: '0.05', vIBSMun: '0.41' },
  vIBS: '0.82',
  gCBS: { pCBS, vCBS },
});
const CHEIO = regular('10.40', '85.28');
const CBS_ZERO = regular('0.00', '0.00');
const IBS_SN = { gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' } };
const CBS_SN = { gCBSSN: { pCBSSN: '0.80', vCBSSN: '8.00' } };
const classificacao: IbsCbsItem = { classificacao: { ...c, vBC: '820.00' } };

function it1000(emitente: Emitente, ibsCbs: IbsCbsItem | undefined, atividade = true): Item {
  const doSimples = emitente.CRT === '1' || emitente.CRT === '4';
  const base = item({}, doSimples ? SN : ICMS18);
  return {
    produto: { ...base.produto, qCom: '1', vUnCom: '1000', ...(atividade ? { cAtivSN: '01' as const } : {}) },
    impostos: {
      icms: base.impostos.icms,
      pis: { CST: '08' },
      cofins: { CST: '08' },
      ...(ibsCbs === undefined ? {} : { ibsCbs }),
    } as Item['impostos'],
  };
}

function dados(emitente: Emitente, itens: readonly Item[], extra: Partial<DadosNfe> = {}): DadosNfe {
  const n = nota();
  return { ...n, emitente: { ...n.emitente, ...emitente }, itens, ...extra };
}

const montar = (
  emitente: Emitente,
  ibsCbs: IbsCbsItem | undefined,
  dia = MARCO,
  extra: Partial<DadosNfe> = {},
): Promise<ResultadoMontagemNfe> =>
  montarNfe(dados(emitente, [it1000(emitente, ibsCbs)], extra), opcoes({ ambiente: 'producao' }, dia));

function montada(r: ResultadoMontagemNfe): NfeMontada {
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}
const campo = (xml: string, nome: string): string | undefined => new RegExp(`<${nome}>([^<]*)`).exec(xml)?.[1];
const recusas = (r: ResultadoMontagemNfe): string[] => (r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${o.code}`));
const avisos = (r: ResultadoMontagemNfe): string[] =>
  (montada(r).avisos ?? []).map((a) => a.code).filter((code) => /^(regime_|simples_|devolucao_a_)/.test(code));

const ITEM = 'itens[0].impostos.ibsCbs';

describe('a linha certa da tabela 2.3 passa, com o total dela', () => {
  const casos: readonly [string, Emitente, IbsCbsItem | undefined, string | undefined][] = [
    ['S1 CRT 1', { CRT: '1' }, { grupo: { ...c, gTribSN: { ...IBS_SN, ...CBS_SN } } }, '1000.00'],
    ['S3 CRT 2', { CRT: '2' }, { grupo: { ...c, gIBSCBS: CBS_ZERO, gTribSN: CBS_SN } }, '1000.82'],
    [
      'S4 CRT 3 com 2',
      { CRT: '3', tpRegimeIBSCBS: '2' },
      { grupo: { ...c, gIBSCBS: CHEIO, gTribSN: { ...IBS_SN, ...CBS_SN } } },
      '1086.10',
    ],
    [
      'S5 CRT 3 com 3',
      { CRT: '3', tpRegimeIBSCBS: '3' },
      { grupo: { ...c, gIBSCBS: CHEIO, gTribSN: CBS_SN } },
      '1086.10',
    ],
    ['S6 CRT 1 com 1', { CRT: '1', tpRegimeIBSCBS: '1' }, classificacao, '1086.10'],
    ['S7 CRT 2 com 1', { CRT: '2', tpRegimeIBSCBS: '1' }, classificacao, '1086.10'],
    ['S8 CRT 3 com 4', { CRT: '3', tpRegimeIBSCBS: '4' }, classificacao, '1086.10'],
    ['S9 MEI', { CRT: '4' }, undefined, undefined],
    ['CRT 3 comum', { CRT: '3' }, classificacao, '1086.10'],
  ];
  for (const [nome, emitente, ibsCbs, total] of casos)
    test(nome, async () => {
      const r = await montar(emitente, ibsCbs);
      expect(campo(montada(r).xml, 'vNFTot')).toBe(total);
      expect(avisos(r)).toEqual([]);
    });

  test('S2: o total do gTribSN é a soma dos itens', async () => {
    const e = { CRT: '1' } as const;
    const sn = (i: string, b: string): IbsCbsItem => ({
      grupo: {
        ...c,
        gTribSN: { gIBSSN: { pIBSSN: '1.50', vIBSSN: i }, gCBSSN: { pCBSSN: '0.123', vCBSSN: b } },
      },
    });
    const valor = (it: Item, v: string): Item => ({ ...it, produto: { ...it.produto, vUnCom: v } });
    const itens = [valor(it1000(e, sn('5.00', '0.41')), '333.33'), valor(it1000(e, sn('1.00', '0.08')), '66.67')];
    const { xml } = montada(await montarNfe(dados(e, itens), opcoes({ ambiente: 'producao' }, MARCO)));
    const tot = /<IBSCBSTot>.*<\/IBSCBSTot>/.exec(xml)?.[0] ?? '';
    expect([campo(tot, 'vIBSSN'), campo(tot, 'vCBSSN'), campo(xml, 'vNFTot')]).toEqual(['6.00', '0.49', '400.00']);
  });
});

describe('o que a tabela não aceita: aviso até 28/02/2027, recusa a partir de 01/03/2027', () => {
  const grupo = (g: Pick<Grupo, 'gIBSCBS' | 'gTribSN'>): IbsCbsItem => ({ grupo: { ...c, ...g } as Grupo });
  /** Em fevereiro, o grupo pronto usa as alíquotas do regime `'2027'`. */
  const casos: readonly [string, Emitente, IbsCbsItem | undefined, string[]][] = [
    [
      'R1 e R2: CRT 1 com a tributação regular',
      { CRT: '1' },
      classificacao,
      [`${ITEM}.classificacao.gTribSN campo_obrigatorio`],
    ],
    ['CRT 2 com a CBS cheia', { CRT: '2' }, classificacao, [`${ITEM}.classificacao.gTribSN campo_obrigatorio`]],
    [
      'CRT 3 com 2 sem gTribSN',
      { CRT: '3', tpRegimeIBSCBS: '2' },
      classificacao,
      [`${ITEM}.classificacao.gTribSN campo_obrigatorio`],
    ],
    [
      'CRT 3 com 3 sem gTribSN',
      { CRT: '3', tpRegimeIBSCBS: '3' },
      classificacao,
      [`${ITEM}.classificacao.gTribSN campo_obrigatorio`],
    ],
    [
      'R3: CRT 1 com o gIBSCBS pronto',
      { CRT: '1' },
      grupo({ gIBSCBS: CHEIO }),
      [`${ITEM}.grupo.gTribSN campo_obrigatorio`, `${ITEM}.grupo.gIBSCBS combinacao_invalida`],
    ],
    [
      'CRT 1 com os dois grupos',
      { CRT: '1' },
      grupo({ gIBSCBS: CHEIO, gTribSN: { ...IBS_SN, ...CBS_SN } }),
      [`${ITEM}.grupo.gIBSCBS combinacao_invalida`],
    ],
    [
      'CRT 1 sem o gIBSSN',
      { CRT: '1' },
      grupo({ gTribSN: CBS_SN }),
      [`${ITEM}.grupo.gTribSN.gIBSSN campo_obrigatorio`],
    ],
    [
      'CRT 2 com a CBS cheia e o gTribSN',
      { CRT: '2' },
      grupo({ gIBSCBS: CHEIO, gTribSN: CBS_SN }),
      [`${ITEM}.grupo.gIBSCBS.gCBS combinacao_invalida`],
    ],
    [
      'R5: CRT 2 com gIBSSN',
      { CRT: '2' },
      grupo({ gIBSCBS: CBS_ZERO, gTribSN: { ...IBS_SN, ...CBS_SN } }),
      [`${ITEM}.grupo.gTribSN.gIBSSN combinacao_invalida`],
    ],
    ['CRT 2 só com o gTribSN', { CRT: '2' }, grupo({ gTribSN: CBS_SN }), [`${ITEM}.grupo.gIBSCBS campo_obrigatorio`]],
    [
      'CRT 3 com 2 só com o gTribSN',
      { CRT: '3', tpRegimeIBSCBS: '2' },
      grupo({ gTribSN: { ...IBS_SN, ...CBS_SN } }),
      [`${ITEM}.grupo.gIBSCBS campo_obrigatorio`],
    ],
    ['CRT 1 sem grupo nenhum na CST 000', { CRT: '1' }, grupo({}), [`${ITEM}.grupo.gTribSN campo_obrigatorio`]],
    [
      'CRT 1 com o regime regular e gTribSN',
      { CRT: '1', tpRegimeIBSCBS: '1' },
      grupo({ gIBSCBS: CHEIO, gTribSN: { ...IBS_SN, ...CBS_SN } }),
      [`${ITEM}.grupo.gTribSN combinacao_invalida`],
    ],
    ['R6: CRT 1 com 2', { CRT: '1', tpRegimeIBSCBS: '2' }, undefined, ['emitente.tpRegimeIBSCBS combinacao_invalida']],
    [
      'R6: CRT 3 com 1',
      { CRT: '3', tpRegimeIBSCBS: '1' },
      classificacao,
      ['emitente.tpRegimeIBSCBS combinacao_invalida'],
    ],
    ['R6: MEI com 1', { CRT: '4', tpRegimeIBSCBS: '1' }, undefined, ['emitente.tpRegimeIBSCBS combinacao_invalida']],
    ['R7: MEI com IBSCBS', { CRT: '4' }, classificacao, [`${ITEM} combinacao_invalida`]],
  ];
  for (const [nome, emitente, ibsCbs, esperadas] of casos) {
    test(`${nome}: recusa em março`, async () => {
      expect(recusas(await montar(emitente, ibsCbs))).toEqual(esperadas);
    });
    test(`${nome}: avisa em fevereiro, e a nota sai`, async () => {
      const r = await montarNfe(
        dados(emitente, [it1000(emitente, ibsCbs)]),
        opcoes({ ambiente: 'producao', regimeDaVirada: '2027' }, FEV),
      );
      expect(new Set(avisos(r))).toEqual(new Set(['regime_ibs_cbs_divergente']));
    });
  }

  test('a mensagem cita a NT e a data', async () => {
    const r = await montar({ CRT: '1' }, classificacao, FEV);
    const aviso = montada(r).avisos?.find((a) => a.code === 'regime_ibs_cbs_divergente');
    expect(aviso?.mensagem).toContain('NT 2026.005');
    expect(aviso?.mensagem).toContain('01/03/2027');
    expect(aviso?.itens).toEqual([1]);
  });

  test('o aviso não muda o XML de fevereiro', async () => {
    const sem = montada(await montar({ CRT: '3' }, classificacao, FEV));
    const com = montada(await montar({ CRT: '3', tpRegimeIBSCBS: '2' }, classificacao, FEV));
    expect(campo(com.xml, 'vNFTot')).toBe(campo(sem.xml, 'vNFTot'));
  });

  test('operação de fevereiro emitida em março só avisa', async () => {
    const { tempo } = opcoes({}, FEV);
    const emMarco = opcoes({ ambiente: 'producao' }, MARCO);
    const r = await montarNfe(dados({ CRT: '1' }, [it1000({ CRT: '1' }, classificacao)]), {
      ...emMarco,
      tempo: { emissao: emMarco.tempo.emissao, fatoGerador: tempo.fatoGerador },
    });
    expect(avisos(r)).toEqual(['regime_ibs_cbs_divergente']);
  });

  test('nota de fevereiro para entrega em março é recusada: o fato gerador decide, como no total', async () => {
    const { tempo } = opcoes({}, MARCO);
    const emFevereiro = opcoes({ ambiente: 'producao' }, FEV);
    const r = await montarNfe(dados({ CRT: '1' }, [it1000({ CRT: '1' }, classificacao)]), {
      ...emFevereiro,
      tempo: { emissao: emFevereiro.tempo.emissao, fatoGerador: tempo.fatoGerador },
    });
    expect(recusas(r)).toEqual([`${ITEM}.classificacao.gTribSN campo_obrigatorio`]);
  });

  test('antes do PL_010i não há aviso: o gTribSN ainda não existe', async () => {
    const e = { CRT: '1' } as const;
    const antes = opcoes({ ambiente: 'producao' }, '2026-12-10T10:00:00-03:00');
    expect(avisos(await montarNfe(dados(e, [it1000(e, classificacao, false)]), antes))).toEqual([]);
  });

  test('NFC-e: a mesma recusa', async () => {
    const e = { CRT: '1' } as const;
    const { destinatario: _, ...n } = dados(e, [it1000(e, classificacao)], { modelo: '65' });
    const r = await montarNfe(
      { ...n, pagamento: { detPag: [{ tPag: '01', vPag: '1086.10' }] } } as DadosNfe,
      opcoes({ ambiente: 'producao' }, MARCO),
    );
    expect(recusas(r)).toContain(`${ITEM}.classificacao.gTribSN campo_obrigatorio`);
  });
});

describe('avisos de março', () => {
  test('R8: item do optante sem cAtivSN', async () => {
    const e = { CRT: '1', tpRegimeIBSCBS: '1' } as const;
    const monta = (dia: string): Promise<ResultadoMontagemNfe> =>
      montarNfe(dados(e, [it1000(e, classificacao, false)]), opcoes({ ambiente: 'producao' }, dia));
    expect(avisos(await monta(MARCO))).toEqual(['simples_sem_atividade']);
    expect(avisos(await monta(FEV))).toEqual([]);
  });

  test('regime normal comum e MEI não informam cAtivSN', async () => {
    for (const [e, g] of [
      [{ CRT: '3' }, classificacao],
      [{ CRT: '4' }, undefined],
    ] as const)
      expect(avisos(await montarNfe(dados(e, [it1000(e, g, false)]), opcoes({ ambiente: 'producao' }, MARCO)))).toEqual(
        [],
      );
  });

  test('CST sem tributação e sem gTribSN: a tabela pede o grupo, e a nota só avisa', async () => {
    const imune: IbsCbsItem = { classificacao: { CST: '410', cClassTrib: '410001', vBC: '0' } };
    expect(avisos(await montar({ CRT: '1' }, imune))).toEqual(['simples_sem_grupo']);
    expect(avisos(await montar({ CRT: '1' }, imune, FEV))).toEqual([]);
  });
});

describe('fora da tabela 2.3', () => {
  const devolucao = {
    finNFe: '4',
    tpNF: '0',
    referenciadas: [{ refNFe: CHAVE_REF }],
    origemIbsCbs: { fatoGerador: '2027-03-01' },
    pagamento: { detPag: [{ tPag: '90', vPag: '0' }] },
  } as unknown as Partial<DadosNfe>;

  test('S12: CRT 1 que devolve a fornecedor do regime normal repete o gIBSCBS', async () => {
    const aoFornecedor = { ...devolucao, tpNF: '1', referenciadas: [{ refNFe: CHAVE_FORNECEDOR }] } as const;
    const { xml } = montada(await montar({ CRT: '1' }, classificacao, MARCO, aoFornecedor));
    expect([campo(xml, 'vNFTot'), xml.includes('<gTribSN>')]).toEqual(['1086.10', false]);
  });

  describe('a nota que desfaz a venda do próprio emitente', () => {
    const recusa: Partial<DadosNfe> = {
      ...devolucao,
      finNFe: '5',
      tpNFCredito: '03',
    } as Partial<DadosNfe>;
    const daVenda = (dia: string): Partial<DadosNfe> => ({
      ...recusa,
      origemIbsCbs: { fatoGerador: dia, regime: '2027' },
    });

    test('CRT 1 com o gIBSCBS cheio que a venda não levou: avisa, e a nota sai', async () => {
      for (const extra of [devolucao, recusa]) {
        const r = await montar({ CRT: '1' }, classificacao, MARCO, extra);
        expect(avisos(r)).toEqual(['simples_origem_divergente']);
        expect(montada(r).avisos?.find((a) => a.code === 'simples_origem_divergente')?.itens).toEqual([1]);
      }
    });

    test('a referência no item também mostra que a venda é própria', async () => {
      const it = { ...it1000({ CRT: '1' }, classificacao), DFeReferenciado: { chaveAcesso: CHAVE_REF } };
      const { referenciadas: _, ...semCabecalho } = devolucao;
      const r = await montarNfe(dados({ CRT: '1' }, [it], semCabecalho), opcoes({ ambiente: 'producao' }, MARCO));
      expect(avisos(r)).toEqual(['simples_origem_divergente']);
    });

    test('com os grupos da venda, ou com a venda de antes de março, não avisa', async () => {
      const sn: IbsCbsItem = { grupo: { ...c, gTribSN: { ...IBS_SN, ...CBS_SN } } };
      expect(avisos(await montar({ CRT: '1' }, sn, MARCO, recusa))).toEqual([]);
      expect(avisos(await montar({ CRT: '1' }, classificacao, MARCO, daVenda('2027-02-10')))).toEqual([]);
      expect(avisos(await montar({ CRT: '3' }, classificacao, MARCO, recusa))).toEqual([]);
    });
  });

  describe('devolução a outro emitente: o regime dele não está na nota', () => {
    const deFora = { ...devolucao, tpNF: '1', referenciadas: [{ refNFe: CHAVE_FORNECEDOR }] } as Partial<DadosNfe>;

    test('com a classificação, avisa para conferir o XML da origem, e a nota sai', async () => {
      for (const e of [{ CRT: '1' }, { CRT: '3' }] as const) {
        const r = await montar(e, classificacao, MARCO, deFora);
        expect(avisos(r)).toEqual(['devolucao_a_conferir']);
        expect(montada(r).avisos?.find((a) => a.code === 'devolucao_a_conferir')?.itens).toEqual([1]);
      }
    });

    test('com o gTribSN da origem na classificação, só avisa sem o vBC', async () => {
      const gTribSN = {
        gIBSSN: { pIBSSN: '1.50', vIBSSN: '15.00' },
        gCBSSN: { pCBSSN: '0.80', vCBSSN: '8.00' },
      };
      for (const vBC of [undefined, '820.00']) {
        const ibsCbs: IbsCbsItem = { classificacao: { ...c, gTribSN, ...(vBC === undefined ? {} : { vBC }) } };
        const r = await montar({ CRT: '3' }, ibsCbs, MARCO, deFora);
        // Sem o vBC, nada nesta nota diz se a origem tinha também o gIBSCBS.
        expect(avisos(r)).toEqual(vBC === undefined ? ['devolucao_a_conferir'] : []);
        expect(campo(montada(r).xml, 'vNFTot')).toBe(vBC === undefined ? '1000.00' : '1086.10');
      }
    });

    test('com o grupo pronto, ou com a origem de antes de março, não avisa', async () => {
      const fevereiro = { ...deFora, origemIbsCbs: { fatoGerador: '2027-02-10', regime: '2027' } } as Partial<DadosNfe>;
      expect(avisos(await montar({ CRT: '3' }, { grupo: { ...c, gIBSCBS: CHEIO } }, MARCO, deFora))).toEqual([]);
      expect(avisos(await montar({ CRT: '3' }, classificacao, MARCO, fevereiro))).toEqual([]);
    });
  });

  describe('a entrada não é fornecimento de quem a emite', () => {
    const entrada = (
      CFOP: string,
      emitente: Emitente,
      ibsCbs: IbsCbsItem = classificacao,
    ): Promise<ResultadoMontagemNfe> => {
      const it = it1000(emitente, ibsCbs);
      const itens = [{ ...it, produto: { ...it.produto, CFOP } }];
      return montarNfe(dados(emitente, itens, { tpNF: '0' }), opcoes({ ambiente: 'producao' }, MARCO));
    };
    /** O que a conferência do regime diz: a nota de importação sem a DI tem outras ocorrências, que não são dela. */
    const doRegime = (r: ResultadoMontagemNfe): string[] =>
      r.ok ? avisos(r) : recusas(r).filter((x) => x.includes('ibsCbs') || x.includes('tpRegime'));

    test('importação do optante com a tributação regular: o IBS e a CBS dela não estão no Simples', async () => {
      expect(avisos(await entrada('3102', { CRT: '1' }))).toEqual([]);
      expect(avisos(await entrada('3102', { CRT: '2' }))).toEqual([]);
    });

    test('outra entrada: a NT não diz, e a nota sai com aviso', async () => {
      for (const CFOP of ['1102', '2102'])
        expect(doRegime(await entrada(CFOP, { CRT: '1' }))).toEqual(['simples_entrada_a_conferir']);
    });

    test('importação com os grupos do Simples: avisa que falta a tributação regular', async () => {
      const soSimples: IbsCbsItem = { grupo: { ...c, gTribSN: { ...IBS_SN, ...CBS_SN } } };
      const cbsZerada: IbsCbsItem = { grupo: { ...c, gIBSCBS: CBS_ZERO, gTribSN: CBS_SN } };
      const r = await entrada('3102', { CRT: '1' }, soSimples);
      expect(avisos(r)).toEqual(['simples_entrada_a_conferir', 'simples_entrada_a_conferir']);
      expect(avisos(await entrada('3102', { CRT: '2' }, cbsZerada))).toEqual([
        'simples_entrada_a_conferir',
        'simples_entrada_a_conferir',
      ]);
    });

    test('importação do CRT 2 com a CBS zero que a suspensão explica: não avisa', async () => {
      const suspensa: IbsCbsItem = {
        grupo: {
          CST: '550',
          cClassTrib: '550003',
          gIBSCBS: {
            ...CBS_ZERO,
            gTribRegular: {
              CSTReg: '000',
              cClassTribReg: '000001',
              pAliqEfetRegIBSUF: '0.05',
              vTribRegIBSUF: '0.41',
              pAliqEfetRegIBSMun: '0.05',
              vTribRegIBSMun: '0.41',
              pAliqEfetRegCBS: '10.40',
              vTribRegCBS: '85.28',
            },
          },
        } as Grupo,
      };
      expect(avisos(await entrada('3102', { CRT: '2' }, suspensa))).toEqual([]);
      expect(avisos(await entrada('3102', { CRT: '2' }, { grupo: { ...c, gIBSCBS: CBS_ZERO } }))).toEqual([
        'simples_entrada_a_conferir',
      ]);
    });

    test('devolução da própria importação não é a de uma venda própria', async () => {
      const it = it1000({ CRT: '1' }, classificacao);
      const itens = [{ ...it, produto: { ...it.produto, CFOP: '7202' } }];
      const saida = { ...devolucao, tpNF: '1' } as Partial<DadosNfe>;
      const r = await montarNfe(dados({ CRT: '1' }, itens, saida), opcoes({ ambiente: 'producao' }, MARCO));
      const codigos = r.ok ? avisos(r) : recusas(r);
      expect(codigos).not.toContain('simples_origem_divergente');
      expect(codigos).toContain('devolucao_a_conferir');
    });

    test('importação não pede a atividade do Simples', async () => {
      const it = it1000({ CRT: '1' }, classificacao, false);
      const itens = [{ ...it, produto: { ...it.produto, CFOP: '3102' } }];
      const r = await montarNfe(dados({ CRT: '1' }, itens, { tpNF: '0' }), opcoes({ ambiente: 'producao' }, MARCO));
      expect(avisos(r)).toEqual([]);
    });

    test('quem não informa o gTribSN segue recusado com ele, também na entrada', async () => {
      const comSn: IbsCbsItem = { grupo: { ...c, gIBSCBS: CHEIO, gTribSN: CBS_SN } };
      for (const e of [{ CRT: '3' }, { CRT: '1', tpRegimeIBSCBS: '1' }] as const)
        for (const CFOP of ['1102', '3102'])
          expect(doRegime(await entrada(CFOP, e, comSn))).toEqual([`${ITEM}.grupo.gTribSN combinacao_invalida`]);
    });

    test('CST 620 com gTribSN segue recusada na entrada', async () => {
      const mono = { grupo: { CST: '620', cClassTrib: '620007', gTribSN: { ...IBS_SN, ...CBS_SN } } } as IbsCbsItem;
      for (const CFOP of ['1102', '3102'])
        expect(doRegime(await entrada(CFOP, { CRT: '1' }, mono))).toEqual([
          `${ITEM}.grupo.gTribSN combinacao_invalida`,
        ]);
    });

    test('nota de crédito de redução da própria venda não é entrada de terceiro: segue recusada', async () => {
      const credito = {
        tpNF: '0',
        finNFe: '5',
        tpNFCredito: '04',
        referenciadas: [{ refNFe: CHAVE_REF }],
      } as unknown as Partial<DadosNfe>;
      expect(recusas(await montar({ CRT: '1' }, classificacao, MARCO, credito))).toContain(
        `${ITEM}.classificacao.gTribSN campo_obrigatorio`,
      );
    });

    test('devolução da própria exportação não é importação', async () => {
      const it = it1000({ CRT: '1' }, classificacao);
      const itens = [{ ...it, produto: { ...it.produto, CFOP: '3201' } }];
      const r = await montarNfe(dados({ CRT: '1' }, itens, devolucao), opcoes({ ambiente: 'producao' }, MARCO));
      expect(avisos(r)).toEqual(['simples_origem_divergente']);
    });

    test('o MEI e a combinação que não existe seguem recusados', async () => {
      expect(doRegime(await entrada('1102', { CRT: '4' }))).toEqual([`${ITEM} combinacao_invalida`]);
      expect(doRegime(await entrada('1102', { CRT: '3', tpRegimeIBSCBS: '1' }))).toEqual([
        'emitente.tpRegimeIBSCBS combinacao_invalida',
      ]);
    });

    test('CFOP de importação na saída não dispensa', async () => {
      const it = it1000({ CRT: '1' }, classificacao);
      const itens = [{ ...it, produto: { ...it.produto, CFOP: '3102' } }];
      const r = await montarNfe(dados({ CRT: '1' }, itens), opcoes({ ambiente: 'producao' }, MARCO));
      expect(recusas(r)).toContain(`${ITEM}.classificacao.gTribSN campo_obrigatorio`);
    });
  });

  test('S13: CRT 3 que devolve a fornecedor do Simples repete o gTribSN', async () => {
    const sn: IbsCbsItem = { grupo: { ...c, gTribSN: { ...IBS_SN, ...CBS_SN } } };
    const { xml } = montada(await montar({ CRT: '3' }, sn, MARCO, devolucao));
    expect([campo(xml, 'vNFTot'), xml.includes('<gIBSCBS>')]).toEqual(['1000.00', false]);
  });

  test('CST 620: sai sem gTribSN, e com ele é recusada', async () => {
    const mono = { CST: '620', cClassTrib: '620007', gIBSCBSMono: {} } as const;
    expect(avisos(await montar({ CRT: '1' }, { classificacao: mono }))).toEqual([]);
    const vazio = { vTotIBSMonoItem: '0.00', vTotCBSMonoItem: '0.00' };
    const pronto = { ...mono, gIBSCBSMono: vazio, gTribSN: { ...IBS_SN, ...CBS_SN } } as Grupo;
    const { gIBSCBSMono: _, ...semMono } = pronto;
    for (const grupo of [pronto, semMono as Grupo])
      expect(recusas(await montar({ CRT: '1' }, { grupo }))).toEqual([`${ITEM}.grupo.gTribSN combinacao_invalida`]);
  });
});
