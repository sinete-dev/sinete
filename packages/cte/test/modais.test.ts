/** Os seis modais e o serviço vinculado a multimodal, na montagem e no simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type {
  Aereo,
  Aquaviario,
  DadosCte,
  DadosCteNormal,
  Dutoviario,
  Ferroviario,
  Modal,
  Multimodal,
} from '../src/index.ts';
import { montarCte, rotuloDoCaminho } from '../src/index.ts';
import { CTeElement } from '../src/schemas/4.00.ts';
import type { ExtraCte } from './helpers/cte.ts';
import {
  CNPJ_EMIT,
  CNPJ_TERCEIRO,
  CPF_1,
  CUIABA,
  chaveDoc,
  cte,
  destinatario,
  IE_MT,
  opcoes,
  outraPessoa,
  remetente,
} from './helpers/cte.ts';
import { assinar, cenario, certificado, codigo, montado } from './helpers/sim.ts';

let cert: CertificadoSintetico;
beforeAll(async () => {
  cert = await certificado();
}, 60_000);

const AEREO: Aereo = {
  nMinu: '123456789',
  nOCA: '95712345675',
  dPrevAereo: '2026-12-24',
  xDime: '0100X0080X0060',
  cInfManu: ['03', '06'],
  tarifa: { CL: 'G', cTar: '100', vTar: '12.5' },
  perigosos: [{ nONU: '1845', qTotEmb: '4', qTotProd: '20', uniAP: '1' }],
};
const FLUXO = { complemento: { fluxo: { xOrig: 'CGB', passagens: ['BSB'], xDest: 'GRU' } } } as const;
const AQUAVIARIO: Aquaviario = {
  vPrest: '4000',
  vAFRMM: '320.00',
  xNavio: 'NAVIO SINTETICO',
  balsas: ['BALSA 1', 'BALSA 2'],
  nViag: '12',
  direc: 'S',
  irin: 'PPAB',
  tpNav: '1',
};
const FERROVIARIO: Ferroviario = {
  tpTraf: '1',
  trafegoMutuo: {
    respFat: '2',
    ferrEmi: '2',
    vFrete: '1500.00',
    chCTeFerroOrigem: chaveDoc(5, '57', { emitente: CNPJ_TERCEIRO }),
    ferrovias: [
      {
        CNPJ: CNPJ_TERCEIRO,
        cInt: 'F1',
        IE: IE_MT,
        xNome: 'FERROVIA SINTETICA',
        endereco: { ...CUIABA, CEP: '78000-000' },
      },
      { CNPJ: '00000000000000', xNome: 'FERROVIA SEM CNPJ', endereco: { ...CUIABA, CEP: '78000000' } },
    ],
  },
  fluxo: 'CONTRATO1',
};
const DUTOVIARIO: Dutoviario = {
  vTar: '0.123456',
  dIni: '2026-12-01',
  dFim: '2026-12-31',
  dRefPgto: '2027-01-10',
  classDuto: '1',
  tpContratacao: '0',
  codPontoEntrada: 'PE-01',
  codPontoSaida: 'PS-01',
  nContrato: 'CT-99',
};
const MULTIMODAL: Multimodal = {
  COTM: 'COTM-001',
  indNegociavel: '0',
  seguro: { xSeg: 'SEGURADORA SINTETICA', CNPJ: CNPJ_TERCEIRO, nApol: '10', nAver: '20' },
};

/** Vinculado a multimodal ou redespacho intermediário: sem remetente, destinatário nem documentos. */
function entrePontos(tpServ: '3' | '4', extra: ExtraCte = {}): DadosCteNormal {
  const {
    remetente: _r,
    destinatario: _d,
    documentos: _n,
    ...resto
  } = cte({
    tpServ,
    expedidor: outraPessoa(),
    recebedor: outraPessoa({ CPF: CPF_1 } as never),
    tomador: {
      indIEToma: '1',
      outro: outraPessoa({ CPF: undefined, CNPJ: CNPJ_TERCEIRO, IE: IE_MT, xNome: 'OPERADOR MULTIMODAL' } as never),
    },
    ...extra,
  });
  return resto as DadosCteNormal;
}
const OTM = chaveDoc(8, '57', { emitente: CNPJ_TERCEIRO });
const vinculado = (extra: ExtraCte = {}): DadosCteNormal => entrePontos('4', { multimodais: [OTM], ...extra });

async function erros(e: DadosCte): Promise<string[]> {
  const r = await montarCte(e, opcoes());
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1] ?? o.code}`);
}

describe('cada modal', () => {
  const casos: readonly (readonly [Modal, string, string, DadosCte])[] = [
    ['aereo', '02', 'aereo', cte({ aereo: AEREO, ...FLUXO })],
    ['aquaviario', '03', 'aquav', cte({ aquaviario: AQUAVIARIO })],
    ['ferroviario', '04', 'ferrov', cte({ ferroviario: FERROVIARIO })],
    ['dutoviario', '05', 'duto', cte({ dutoviario: DUTOVIARIO })],
    ['multimodal', '06', 'multimodal', cte({ multimodal: MULTIMODAL })],
  ];
  for (const [nome, codigoDoModal, elemento, dados] of casos) {
    test(`${nome}: válido no schema e autorizado no simulador`, async () => {
      const m = await montado(dados);
      expect(m.xml).toContain(`<modal>${codigoDoModal}</modal>`);
      expect(m.xml).toContain(`<infModal versaoModal="4.00"><${elemento}>`);
      const xml = await assinar(m, cert);
      expect(validarRaiz(CTeElement, xml)).toEqual([]);
      expect(codigo(await cenario(cert).cliente.autorizar(xml))).toBe('autorizado 100');
    });
  }

  test('os grupos saem na ordem e no formato do leiaute', async () => {
    const [aereo, aquav, ferrov, duto, multi] = await Promise.all(
      casos.map(async ([, , , d]) => (await montado(d)).xml),
    );
    expect(aereo).toContain('<natCarga><xDime>0100X0080X0060</xDime><cInfManu>03</cInfManu><cInfManu>06</cInfManu>');
    expect(aereo).toContain('<vTar>12.50</vTar></tarifa><peri><nONU>1845</nONU>');
    expect(aereo).toContain('<infTotAP><qTotProd>20.0000</qTotProd><uniAP>1</uniAP></infTotAP>');
    expect(aquav).toContain('<balsa><xBalsa>BALSA 1</xBalsa></balsa><balsa>');
    expect(ferrov).toContain('<CNPJ>00000000000000</CNPJ><xNome>FERROVIA SEM CNPJ</xNome>');
    expect(duto).toContain('<vTar>0.123456</vTar>');
    expect(multi).toContain('<seg><infSeg><xSeg>SEGURADORA SINTETICA</xSeg>');
  });

  test('o mínimo de cada um também passa no schema', async () => {
    const minimos: readonly ExtraCte[] = [
      { aereo: { dPrevAereo: '2026-12-24', tarifa: { CL: 'M', vTar: '0' } }, ...FLUXO },
      { aquaviario: { vPrest: '0', vAFRMM: '0', xNavio: 'N', direc: 'O', irin: 'X' } },
      { ferroviario: { tpTraf: '0', fluxo: '1' } },
      { dutoviario: { dIni: '2026-12-01', dFim: '2026-12-31' } },
      { multimodal: { COTM: '1', indNegociavel: '1', seguro: { xSeg: 'S', nApol: '1', nAver: '2' } } },
    ];
    for (const extra of minimos) expect(await erros(cte(extra)), Object.keys(extra)[0]).toEqual([]);
  });

  test('um modal só, e sempre um', async () => {
    const { rodoviario: _r, ...sem } = cte();
    expect(await erros(sem as DadosCte)).toEqual(['rodoviario campo_obrigatorio']);
    const dois = { ...cte(), multimodal: MULTIMODAL } as unknown as DadosCte;
    expect(await erros(dois)).toEqual(['multimodal combinacao_invalida']);
  });

  test('só o dutoviário dispensa o valor da carga (G027)', async () => {
    const { vCarga: _v, ...carga } = cte().carga;
    expect(await erros(cte({ carga }))).toEqual(['carga.vCarga 581']);
    expect(await erros(cte({ carga, dutoviario: DUTOVIARIO }))).toEqual([]);
  });

  test('rótulos', () => {
    expect(rotuloDoCaminho('aquaviario.conteineres[1].nCont')).toContain('Contêiner 2');
    expect(rotuloDoCaminho('multimodais[0]')).toBe('CT-e multimodal 1');
    expect(rotuloDoCaminho('dutoviario.dIni')).toContain('Transporte dutoviário');
  });
});

describe('regras do modal', () => {
  test('aéreo: origem, destino e data da entrega', async () => {
    expect(await erros(cte({ aereo: AEREO }))).toEqual([
      'complemento.fluxo.xOrig campo_obrigatorio',
      'complemento.fluxo.xDest campo_obrigatorio',
    ]);
    const semData = { complemento: { ...FLUXO.complemento, entrega: {} } };
    expect(await erros(cte({ aereo: AEREO, ...semData }))).toEqual(['complemento.entrega combinacao_invalida']);
    const comData = {
      complemento: { ...FLUXO.complemento, entrega: { data: { tpPer: '1', dProg: '2026-12-24' } } },
    } as const;
    expect(await erros(cte({ aereo: AEREO, ...comData }))).toEqual([]);
    const curta = { aereo: { ...AEREO, nMinu: '12', xDime: '1' }, ...FLUXO };
    expect(await erros(cte(curta))).toEqual(['aereo.nMinu campo_invalido', 'aereo.xDime campo_invalido']);
  });

  test('ferroviário: tráfego mútuo (G029 a G032)', async () => {
    const mutuo = FERROVIARIO.trafegoMutuo as NonNullable<Ferroviario['trafegoMutuo']>;
    const de = (extra: Partial<typeof mutuo>): Promise<string[]> =>
      erros(cte({ ferroviario: { ...FERROVIARIO, trafegoMutuo: { ...mutuo, ...extra } } }));
    const onde = 'ferroviario.trafegoMutuo';
    expect(await erros(cte({ ferroviario: { tpTraf: '1', fluxo: '1' } }))).toEqual([`${onde} 582`]);
    expect(await de({ respFat: '1' })).toEqual([`${onde}.ferrEmi 583`]);
    const { chCTeFerroOrigem: _c, ...semOrigem } = mutuo;
    const ferroviario = { ...FERROVIARIO, trafegoMutuo: semOrigem };
    expect(await erros(cte({ ferroviario }))).toEqual([`${onde}.chCTeFerroOrigem 584`]);
    expect(await de({ chCTeFerroOrigem: chaveDoc(5) })).toEqual([`${onde}.chCTeFerroOrigem 842`]);
    const [ferrovia] = mutuo.ferrovias ?? [];
    if (ferrovia === undefined) throw new Error('fixture sem ferrovia');
    expect(await de({ ferrovias: [{ ...ferrovia, CNPJ: '1' }] })).toEqual([
      `${onde}.ferrovias[0].CNPJ cnpj_tamanho_invalido`,
    ]);
  });

  test('dutoviário: contratação e pontos (NT 2025.001)', async () => {
    const base = { dIni: '2026-12-01', dFim: '2026-12-31' };
    const de = (extra: Partial<Dutoviario>): Promise<string[]> => erros(cte({ dutoviario: { ...base, ...extra } }));
    expect(await de({ classDuto: '1' })).toEqual(['dutoviario.tpContratacao 371']);
    expect(await de({ tpContratacao: '0' })).toEqual([
      'dutoviario.codPontoEntrada 372',
      'dutoviario.codPontoSaida 372',
    ]);
    expect(await de({ tpContratacao: '1' })).toEqual(['dutoviario.codPontoEntrada 373']);
    expect(await de({ tpContratacao: '2' })).toEqual(['dutoviario.codPontoSaida 374']);
    expect(await de({ vTar: '0' })).toEqual(['dutoviario.vTar decimal_invalido']);
    expect(await de({ dFim: '2026-02-30' })).toEqual(['dutoviario.dFim campo_invalido']);
  });

  test('multimodal: o CNPJ da seguradora é conferido', async () => {
    const seguro = { xSeg: 'S', nApol: '1', nAver: '2', CNPJ: '1' };
    expect(await erros(cte({ multimodal: { ...MULTIMODAL, seguro } }))).toEqual([
      'multimodal.seguro.CNPJ cnpj_tamanho_invalido',
    ]);
  });

  test('aquaviário: contêineres só entre pontos, que os exigem (G028)', async () => {
    const conteineres = [
      { nCont: 'ABCU1234567', lacres: ['L1', 'L2'], nfe: [{ chave: chaveDoc(1), unidRat: '50' }] },
      { nCont: 'ABCU7654321', nf: [{ serie: '1', nDoc: '10' }] },
    ];
    const aquaviario = { ...AQUAVIARIO, conteineres };
    const m = await montado(vinculado({ aquaviario }));
    expect(m.xml).toContain('<lacre><nLacre>L1</nLacre></lacre><lacre><nLacre>L2</nLacre></lacre><infDoc><infNFe>');
    expect(m.xml).toContain('<unidRat>50.000</unidRat>');
    expect(m.xml).toContain('<infDoc><infNF><serie>1</serie><nDoc>10</nDoc></infNF></infDoc>');
    expect(await erros(vinculado({ aquaviario: AQUAVIARIO }))).toEqual(['aquaviario.conteineres 526']);
    expect(await erros(cte({ aquaviario }))).toEqual(['aquaviario.conteineres combinacao_invalida']);
    const misto = {
      nCont: 'A1',
      nfe: [{ chave: chaveDoc(1) }, { chave: chaveDoc(1) }],
      nf: [{ serie: '1', nDoc: '1' }],
    };
    expect(await erros(vinculado({ aquaviario: { ...AQUAVIARIO, conteineres: [misto] } }))).toEqual([
      'aquaviario.conteineres[0] combinacao_invalida',
      'aquaviario.conteineres[0].nfe[1].chave 527',
    ]);
  });

  test('aquaviário: cabotagem para o próprio destinatário exige a CST 00 (759)', async () => {
    const icms = { CST: '40' } as const;
    // O destinatário é o tomador no CT-e de teste.
    const e = (extra: ExtraCte): DadosCte => cte({ aquaviario: AQUAVIARIO, impostos: { icms }, ...extra });
    expect(await erros(e({}))).toEqual(['impostos.icms.CST 759']);
    expect(await erros(cte({ aquaviario: AQUAVIARIO }))).toEqual([]);
    expect(await erros(e({ aquaviario: { ...AQUAVIARIO, tpNav: '0' } }))).toEqual([]);
    expect(await erros(e({ CFOP: '6353' }))).toEqual([]);
    expect(await erros(e({ tomador: { papel: 'remetente', indIEToma: '1' } }))).toEqual([]);
    const doEmitente = destinatario({ CNPJ: CNPJ_EMIT, xNome: 'FILIAL' } as never);
    const tomador = { papel: 'remetente', indIEToma: '1' } as const;
    expect(await erros(e({ destinatario: doEmitente, remetente: remetente(), tomador }))).toEqual([
      'impostos.icms.CST 759',
    ]);
  });
});

describe('serviço vinculado a multimodal', () => {
  test('relaciona os CT-e do operador e sai sem documentos, em qualquer modal', async () => {
    const m = await montado(vinculado());
    expect(m.xml).toContain('<tpServ>4</tpServ>');
    expect(m.xml).toContain(
      `<infServVinc><infCTeMultimodal><chCTeMultimodal>${OTM}</chCTeMultimodal></infCTeMultimodal></infServVinc>`,
    );
    expect(m.xml).not.toContain('<infDoc>');
    const xml = await assinar(m, cert);
    expect(codigo(await cenario(cert).cliente.autorizar(xml))).toBe('autorizado 100');
    expect(await erros(vinculado({ ferroviario: { tpTraf: '0', fluxo: '1' } }))).toEqual([]);
  });

  test('regras G055 a G058 e G070 a G075', async () => {
    expect(await erros(vinculado({ multimodais: [] }))).toEqual(['multimodais 651']);
    expect(await erros(cte({ multimodais: [OTM] }))).toEqual(['multimodais 814']);
    expect(await erros(vinculado({ multimodais: [OTM, OTM] }))).toEqual(['multimodais[1] 714']);
    expect(await erros(vinculado({ multimodais: [chaveDoc(1)] }))).toEqual(['multimodais[0] 845']);
    const antiga = chaveDoc(8, '57', { emitente: CNPJ_TERCEIRO, aamm: '2605' });
    expect(await erros(vinculado({ multimodais: [antiga] }))).toEqual(['multimodais[0] 932']);
    expect(await erros(vinculado({ multimodais: [chaveDoc(8, '57')] }))).toEqual(['multimodais[0] 667']);
    const { expedidor: _e, recebedor: _r, ...sem } = vinculado();
    expect(await erros(sem as DadosCte)).toEqual(['expedidor 474', 'recebedor 475']);
    const documentos = { nfe: [{ chave: chaveDoc(1) }] };
    expect(await erros({ ...vinculado(), documentos } as DadosCte)).toEqual(['documentos 694']);
  });

  test('outra filial do operador é o mesmo tomador; pessoa física nunca é', async () => {
    const filial = chaveDoc(8, '57', { emitente: '11444777000242' });
    expect(await erros(vinculado({ multimodais: [filial] }))).toEqual([]);
    const tomador = { papel: 'expedidor', indIEToma: '9' } as const;
    expect(await erros(vinculado({ tomador }))).toEqual(['multimodais[0] 667']);
  });
});

describe('complementar de outro modal', () => {
  const complementar = (modal: Modal | undefined, aamm: string): DadosCte => {
    const { carga: _c, documentos: _d, rodoviario: _r, ...comuns } = cte();
    const complementados = [chaveDoc(10, '57', { aamm })];
    return { ...comuns, complementados, ...(modal === undefined ? {} : { modal }) } as unknown as DadosCte;
  };

  test('leva o modal dos complementados, sem o grupo dele', async () => {
    const m = await montado(complementar('aereo', '2612'));
    expect(m.xml).toContain('<modal>02</modal>');
    expect(m.xml).not.toContain('infModal');
    expect((await montado(complementar(undefined, '2612'))).xml).toContain('<modal>01</modal>');
    expect(await erros(complementar('trem' as Modal, '2612'))).toEqual(['modal campo_invalido']);
  });

  test('ferroviário e multimodal aceitam a chave de até 24 meses (G161a)', async () => {
    expect(await erros(complementar('aquaviario', '2511'))).toEqual(['complementados[0] 933']);
    for (const m of ['ferroviario', 'multimodal'] as const) {
      expect(await erros(complementar(m, '2412'))).toEqual([]);
      expect(await erros(complementar(m, '2411'))).toEqual(['complementados[0] 933']);
    }
  });
});
