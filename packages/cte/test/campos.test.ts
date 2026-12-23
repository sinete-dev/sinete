/** Todo campo da entrada com valor inválido é apontado na entrada, com o nome dele, e nunca como erro do schema. */
import { describe, expect, test } from 'bun:test';
import type { Ocorrencia } from '@sinete/core';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../src/index.ts';
import { montarCte, montarCteOs, montarCteSimplificado, rotuloDoCaminho } from '../src/index.ts';
import {
  CNPJ_EMIT,
  CNPJ_TERCEIRO,
  CPF_1,
  CPF_2,
  chaveDoc,
  cte,
  destinatario,
  EXTERIOR,
  IE_MT,
  opcoes,
  outraPessoa,
  remetente,
  SAO_PAULO,
  subcontratacao,
} from './helpers/cte.ts';
import { AEREO, AQUAVIARIO, DUTOVIARIO, FERROVIARIO, FLUXO, MULTIMODAL, vinculado } from './helpers/modais.ts';
import { chaveOs, pessoas, valores } from './helpers/os.ts';
import { simplificado } from './helpers/simplificado.ts';

type Entrada = DadosCte | DadosCteOs | DadosCteSimplificado;

const RESP_TEC = { CNPJ: CNPJ_TERCEIRO, xContato: 'CONTATO', email: 'contato@example.com', fone: '6530000000' };
const COBRANCA = {
  fatura: { nFat: '1', vOrig: '10.00', vDesc: '1.00', vLiq: '9.00' },
  duplicatas: [{ nDup: '1', dVenc: '2027-01-10', vDup: '9.00' }],
};
const BENEFICIO = { vICMSDeson: '10.00', cBenef: 'MT123456' };
const UNIDADES = {
  infUnidTransp: [
    {
      tpUnidTransp: '1',
      idUnidTransp: 'AAA0A00',
      lacUnidTransp: [{ nLacre: 'L1' }],
      infUnidCarga: [{ tpUnidCarga: '1', idUnidCarga: 'CONT1', lacUnidCarga: [{ nLacre: 'L2' }], qtdRat: '1.00' }],
      qtdRat: '1.00',
    },
  ],
};
const COMPLEMENTO = {
  xCaracAd: 'CARAC',
  xCaracSer: 'SERVICO',
  xEmi: 'FULANO',
  origCalc: 'CUIABA',
  destCalc: 'SAO PAULO',
  xObs: 'OBS',
  obsCont: [{ xCampo: 'Campo', xTexto: 'Texto' }],
  obsFisco: [{ xCampo: 'Campo', xTexto: 'Texto' }],
};
const completa = (p: object): object => ({ ...p, fone: '6530000000', email: 'a@example.com' });
const endereco = { ...SAO_PAULO, xCpl: 'SALA 1', CEP: '01000000', cPais: '1058', xPais: 'BRASIL' };

function complementar(): DadosCte {
  const { carga: _c, documentos: _d, rodoviario: _r, ...comuns } = cte();
  return { ...comuns, complementados: [chaveDoc(5, '57', { emitente: CNPJ_EMIT })], modal: 'rodoviario' } as DadosCte;
}

const ENTRADAS: Readonly<Record<string, Entrada>> = {
  rodoviario: cte({
    envio: cte().inicio,
    cCT: '12345678',
    tpImp: '1',
    tpServ: '0',
    retira: true,
    xDetRetira: 'FILIAL',
    emitente: {
      ...cte().emitente,
      IEST: IE_MT,
      xFant: 'FANTASIA',
      endereco: { ...cte().emitente.endereco, xCpl: 'SALA', CEP: '78000000', fone: '6530000000' },
    },
    remetente: completa(remetente({ CPF: CPF_2, xFant: 'FANTASIA' })) as never,
    destinatario: completa(destinatario({ endereco })) as never,
    expedidor: completa(outraPessoa({ endereco })) as never,
    recebedor: completa(outraPessoa({ endereco })) as never,
    complemento: {
      ...COMPLEMENTO,
      entrega: {
        data: { tpPer: '4', dIni: '2026-12-24', dFim: '2026-12-26' },
        hora: { tpHor: '4', hIni: '08:00:00', hFim: '18:00:00' },
      },
    },
    documentos: { nfe: [{ chave: chaveDoc(1), PIN: '12', dPrev: '2026-12-26', ...(UNIDADES as object) }] },
    impostos: {
      icms: { CST: '20', pRedBC: '10.00', vBC: '100.00', pICMS: '12.00', vICMS: '12.00', ...BENEFICIO },
      icmsUfFim: {
        vBCUFFim: '100.00',
        pFCPUFFim: '2.00',
        pICMSUFFim: '18.00',
        pICMSInter: '12.00',
        vFCPUFFim: '2.00',
        vICMSUFFim: '6.00',
        vICMSUFIni: '0.00',
      },
      vTotTrib: '10.00',
      infAdFisco: 'FISCO',
    },
    carga: {
      vCarga: '1000.00',
      proPred: 'SOJA',
      xOutCat: 'GRANEL',
      quantidades: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: '1.0000' }],
      vCargaAverb: '900.00',
    },
    rodoviario: {
      RNTRC: '12345678',
      ordensDeColeta: [
        {
          serie: '1',
          nOcc: '10',
          dEmi: '2026-12-22',
          emitente: { CNPJ: CNPJ_TERCEIRO, cInt: 'I1', IE: IE_MT, UF: 'MT', fone: '6530000000' },
        },
      ],
    },
    veiculosNovos: [
      { chassi: '9BWZZZ377VT004251', cCor: 'PRT', xCor: 'PRETO', cMod: '123456', vUnit: '9.00', vFrete: '1.00' },
    ],
    cobranca: COBRANCA,
    autXML: [{ CPF: CPF_1 }],
    respTec: RESP_TEC,
  }),
  'data e hora de entrega certas': cte({
    complemento: {
      entrega: { data: { tpPer: '1', dProg: '2026-12-24' }, hora: { tpHor: '1', hProg: '08:00:00' } },
    },
    documentos: {
      nf: [
        {
          nRoma: '1',
          nPed: '2',
          mod: '01',
          serie: '1',
          nDoc: '10',
          dEmi: '2026-12-20',
          vBC: '1.00',
          vICMS: '1.00',
          vBCST: '0.00',
          vST: '0.00',
          vProd: '1.00',
          vNF: '1.00',
          nCFOP: '5102',
          nPeso: '1.000',
          PIN: '12',
          dPrev: '2026-12-26',
          infUnidCarga: UNIDADES.infUnidTransp[0]?.infUnidCarga as never,
        },
      ],
    },
    impostos: {
      icms: { CST: '60', vBCSTRet: '1.00', pICMSSTRet: '12.00', vICMSSTRet: '0.12', vCred: '0.10', ...BENEFICIO },
    },
  }),
  'outros documentos, e o tomador do exterior': cte({
    tomador: {
      indIEToma: '9',
      outro: {
        exterior: true,
        xNome: 'BUYER',
        xFant: 'BUYER',
        fone: '123456789',
        email: 'b@example.com',
        endereco: EXTERIOR,
      },
    } as never,
    documentos: {
      outros: [
        { tpDoc: '99', descOutros: 'RECIBO', nDoc: '1', dEmi: '2026-12-20', vDocFisc: '1.00', dPrev: '2026-12-26' },
      ],
    },
    impostos: { icms: { CST: '90', outraUF: true, pRedBC: '1.00', vBC: '1.00', pICMS: '12.00', vICMS: '0.12' } },
  }),
  'documentos anteriores': subcontratacao({
    transportesAnteriores: [
      {
        CNPJ: CNPJ_TERCEIRO,
        IE: IE_MT,
        UF: 'MT',
        xNome: 'ANTERIOR',
        papel: [{ tpDoc: '08', serie: '1', subser: '1', nDoc: '10', dEmi: '2026-12-20' }],
      },
    ],
  }),
  aereo: cte({ rodoviario: undefined, aereo: AEREO, ...FLUXO } as never),
  aquaviario: cte({ rodoviario: undefined, aquaviario: AQUAVIARIO } as never),
  conteineres: vinculado({
    rodoviario: undefined,
    aquaviario: {
      ...AQUAVIARIO,
      conteineres: [{ nCont: 'C1', lacres: ['L1'], nf: [{ serie: '1', nDoc: '1', unidRat: '1.00' }] }],
    },
  } as never),
  ferroviario: cte({ rodoviario: undefined, ferroviario: FERROVIARIO } as never),
  dutoviario: cte({ rodoviario: undefined, dutoviario: DUTOVIARIO } as never),
  multimodal: cte({ rodoviario: undefined, multimodal: MULTIMODAL } as never),
  'ibs, cbs e pagamento antecipado': cte({
    emitente: { ...cte().emitente, CRT: '3' },
    impostos: { icms: { vICMSPrevisto: '0' }, ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '1000.00' } },
    pagamentoAntecipado: { tpPagAnt: '1' },
  }),
  'prestação já paga': cte({
    pagamentoAntecipado: { tpPagAnt: '3', chaves: [chaveDoc(5, '57', { emitente: CNPJ_EMIT })] },
  }),
  'multa e juros': cte({
    multaJuros: { chave: chaveDoc(5, '57', { emitente: CNPJ_EMIT }) },
    impostos: { icms: { CST: '41' } },
  }),
  'simples nacional': cte({
    emitente: { ...cte().emitente, CRT: '1' },
    impostos: {
      icms: { CST: '90', indSN: true },
      ibsCbs: {
        CST: '000',
        cClassTrib: '000001',
        gTribSN: { gIBSSN: { pIBSSN: '1.5' }, gCBSSN: { pCBSSN: '0.123', vCBSSN: '5.23' } },
      },
    },
  }),
  complementar: complementar(),
  vinculado: vinculado(),
  substituicao: cte({ substituicao: { chave: chaveDoc(5, '57', { emitente: CNPJ_EMIT }) } }),
  offline: cte({
    contingencia: { tpEmis: '2', dhCont: opcoes().tempo.emissao.agora(), xJust: 'Sem acesso a internet' },
  }),
  simplificado: simplificado({
    complemento: { ...COMPLEMENTO, xEmi: undefined, origCalc: undefined, destCalc: undefined, ...FLUXO.complemento },
    tomador: { ...completa(destinatario({ endereco })), papel: 'destinatario', indIEToma: '1' },
    cobranca: COBRANCA,
    respTec: RESP_TEC,
  }),
  'os de pessoas': pessoas({
    complemento: { ...COMPLEMENTO, origCalc: undefined, destCalc: undefined },
    tomador: { ...completa(destinatario({ endereco })), xFant: 'FANTASIA', indIEToma: '1' },
    documentos: [{ nDoc: '1', serie: '1', subserie: '1', dEmi: '2026-12-20', vDoc: '1.00' }],
    seguros: [{ respSeg: '4', xSeg: 'SEGURADORA', nApol: '1' }],
    rodoviario: {
      TAF: '123456789012',
      veiculo: {
        placa: 'AAA0A00',
        RENAVAM: '123456789',
        UF: 'MT',
        proprietario: { CNPJ: CNPJ_TERCEIRO, TAF: '123456789012', xNome: 'DONO', IE: IE_MT, UF: 'MT', tpProp: '1' },
      },
      fretamento: { tpFretamento: '2' },
    },
    cobranca: COBRANCA,
    respTec: RESP_TEC,
  }),
  'os de valores': valores(),
  'os de pessoas com BP-e': pessoas({ documentos: [{ chave: chaveOs(1, '63') }] }),
};

async function montar(e: Entrada, original: Entrada = e): Promise<readonly Ocorrencia[]> {
  const o = opcoes();
  if ('prestacoes' in original) {
    const r = await montarCteSimplificado(e as DadosCteSimplificado, o);
    return r.ok ? [] : r.ocorrencias;
  }
  const r = await ('servico' in original ? montarCteOs(e as DadosCteOs, o) : montarCte(e as DadosCte, o));
  return r.ok ? [] : r.ocorrencias;
}

/** O caminho de cada texto da entrada. */
function textos(v: unknown, caminho: readonly string[] = []): (readonly string[])[] {
  if (typeof v === 'string') return [caminho];
  if (v === null || typeof v !== 'object' || v instanceof Date) return [];
  return Object.entries(v).flatMap(([k, x]) => textos(x, [...caminho, k]));
}

function trocar<T>(v: T, [k, ...resto]: readonly string[], novo: string | undefined): T {
  if (k === undefined) return novo as T;
  const copia = (Array.isArray(v) ? [...v] : { ...v }) as Record<string, unknown>;
  copia[k] = trocar(copia[k], resto, novo);
  return copia as T;
}

describe('campo inválido', () => {
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const doSchema: string[] = [];
      expect(await montar(entrada)).toEqual([]);
      for (const caminho of textos(entrada)) {
        for (const valor of ['#', '', ' x', '1'.repeat(5000)]) {
          for (const o of await montar(trocar(entrada, caminho, valor))) {
            if (o.code === 'schema')
              doSchema.push(`${caminho.join('.')} ${JSON.stringify(valor.slice(0, 3))}: ${o.caminho}`);
            else if (rotuloDoCaminho(o.caminho) === 'Dados do CT-e') doSchema.push(`${o.caminho} sem rótulo`);
          }
        }
      }
      expect([...new Set(doSchema)]).toEqual([]);
    }, 60_000);
  }
});

/** O caminho de cada campo da entrada, inclusive os grupos. */
function campos(v: unknown, caminho: readonly string[] = []): (readonly string[])[] {
  if (v === null || typeof v !== 'object' || v instanceof Date || 'epochMs' in v) return [];
  return Object.entries(v).flatMap(([k, x]) => [
    ...(Array.isArray(v) ? [] : [[...caminho, k]]),
    ...campos(x, [...caminho, k]),
  ]);
}

describe('campo que falta', () => {
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const errados: string[] = [];
      for (const caminho of campos(entrada)) {
        try {
          for (const o of await montar(trocar(entrada, caminho, undefined), entrada)) {
            if (o.code === 'schema') errados.push(`${caminho.join('.')}: ${o.caminho}`);
          }
        } catch (e) {
          errados.push(`${caminho.join('.')}: ${String(e)}`);
        }
      }
      expect([...new Set(errados)]).toEqual([]);
    }, 60_000);
  }
});

describe('campo nulo, de um JSON, vale o mesmo que o ausente', () => {
  const limpo = (o: readonly Ocorrencia[]): string[] => o.map((x) => `${x.caminho} ${x.code}`);
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const errados: string[] = [];
      for (const caminho of campos(entrada)) {
        const nulo = await montar(trocar(entrada, caminho, null as never), entrada);
        const esperado = limpo(await montar(trocar(entrada, caminho, undefined), entrada));
        if (JSON.stringify(limpo(nulo)) !== JSON.stringify(esperado)) errados.push(caminho.join('.'));
      }
      expect(errados).toEqual([]);
    }, 60_000);
  }
});

test('entrada congelada com campo nulo', async () => {
  const original = ENTRADAS.rodoviario as Entrada;
  const remetente = Object.freeze({ ...(original as DadosCte).remetente, fone: null });
  const e = Object.freeze({ ...original, remetente, substituicao: null }) as unknown as Entrada;
  expect(await montar(e, original)).toEqual([]);
});

test('item vazio de uma lista é apontado', async () => {
  const original = ENTRADAS.rodoviario as Entrada;
  for (const vazio of [null, undefined]) {
    const e = trocar(original, ['documentos', 'nfe', '0'], vazio as undefined);
    expect((await montar(e, original)).map((o) => `${o.caminho} ${o.code}`)).toEqual([
      'documentos.nfe[0] campo_obrigatorio',
    ]);
  }
});

test('CT-e OS sem o nome do município de início ou de fim', async () => {
  const original = ENTRADAS['os de pessoas'] as Entrada;
  for (const local of ['inicio', 'fim']) {
    const e = trocar(original, [local, 'xMun'], undefined);
    expect((await montar(e, original)).map((o) => o.caminho)).toEqual([`${local}.xMun`]);
  }
});

describe('o que a montagem aceita não vira campo inválido', () => {
  const montado = async (e: Entrada, original: Entrada = e): Promise<string[]> =>
    (await montar(e, original)).map((o) => `${o.caminho} ${o.code}`);

  test('chave da ferrovia de origem em grupos de quatro', async () => {
    const ferroviario = ENTRADAS.ferroviario as DadosCte;
    const caminho = ['ferroviario', 'trafegoMutuo', 'chCTeFerroOrigem'];
    const chave = String(ferroviario.ferroviario?.trafegoMutuo?.chCTeFerroOrigem).replace(/(.{4})(?=.)/g, '$1 ');
    expect(await montado(trocar<Entrada>(ferroviario, caminho, chave))).toEqual([]);
  });

  /** A entrada com cada grupo na forma que uma biblioteca de validação ou de GraphQL entrega. */
  const comoGrupo = (v: unknown, fazer: (g: object) => object): unknown => {
    if (Array.isArray(v)) return v.map((x) => comoGrupo(x, fazer));
    if (v === null || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype || 'epochMs' in v)
      return v;
    return fazer(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, comoGrupo(x, fazer)])));
  };
  class Dto {}
  const FORMAS: Readonly<Record<string, (g: object) => object>> = {
    'instância de classe': (g) => Object.assign(new Dto(), g),
    'objeto sem protótipo': (g) => Object.assign(Object.create(null), g),
  };
  for (const [forma, fazer] of Object.entries(FORMAS)) {
    test(`telefone e CEP com máscara em ${forma}`, async () => {
      const original = ENTRADAS.rodoviario as Entrada;
      const comFone = trocar(original, ['emitente', 'endereco', 'fone'], '(65) 3000-0000');
      const comMascara = trocar(comFone as Entrada, ['emitente', 'endereco', 'CEP'], '78000-000');
      expect(await montado(comoGrupo(comMascara, fazer) as Entrada, original)).toEqual([]);
    });
  }

  test('contêiner com nota sem a chave no Simplificado, que não o aceita', async () => {
    const original = ENTRADAS.simplificado as Entrada;
    const { aquaviario } = ENTRADAS.conteineres as DadosCte;
    const semChave = JSON.parse(
      JSON.stringify({ ...aquaviario, conteineres: [{ nCont: 'C1', lacres: [], nfe: [{}] }] }),
    );
    const e = { ...original, rodoviario: undefined, aquaviario: semChave } as unknown as Entrada;
    expect((await montar(e, original)).map((o) => o.caminho)).toContain('aquaviario.conteineres[0].nfe[0].chave');
  });

  /** O formulário deixa preenchido o campo da opção que não foi escolhida, e ele não chega ao XML. */
  const SOBRAS: readonly (readonly [string, readonly string[], unknown])[] = [
    ['sem hora', ['complemento', 'entrega', 'hora'], { tpHor: '0', hProg: '', hIni: 'x', hFim: '' }],
    ['hora certa', ['complemento', 'entrega', 'hora'], { tpHor: '1', hProg: '08:00:00', hIni: '', hFim: 'x' }],
    ['hora nula, de um JSON', ['complemento', 'entrega', 'hora'], null],
    ['intervalo', ['complemento', 'entrega', 'hora'], { tpHor: '4', hIni: '08:00:00', hFim: '09:00:00', hProg: '' }],
    ['CST 00', ['impostos', 'icms'], { CST: '00', vBC: '100.00', pICMS: '12', cBenef: '' }],
    ['Simples Nacional', ['impostos', 'icms'], { CST: '90', indSN: true, cBenef: '' }],
  ];
  for (const [nome, caminho, valor] of SOBRAS) {
    test(`campo da opção não escolhida: ${nome}`, async () => {
      const original = ENTRADAS.rodoviario as Entrada;
      const e = trocar(original, caminho, valor as string);
      expect((await montado(e, original)).filter((x) => /hora\.|cBenef/.test(x))).toEqual([]);
    });
  }
});

test('indDoacao fora da lista é apontado na entrada', async () => {
  const original = ENTRADAS['ibs, cbs e pagamento antecipado'] as Entrada;
  const e = trocar(original, ['impostos', 'ibsCbs', 'indDoacao'], '0');
  expect((await montar(e, original)).map((o) => `${o.caminho} ${o.code}`)).toEqual([
    'impostos.ibsCbs.indDoacao campo_invalido',
  ]);
});
