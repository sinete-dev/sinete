/** Regras que a SEFAZ passa a conferir em 22/03/2027 (NT 2025.002 v1.60, segundo lote): grupos novos do PL_010i. */
import { describe, expect, test } from 'bun:test';
import { calcularDvCnpj, montarChaveAcesso } from '@sinete/validators';
import type { DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CPF, calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const MARCO = '2027-03-22T10:00:00-03:00';
const CNPJ_DEST = DEST_CONTRIBUINTE.CNPJ as string;
const TERCEIRO = '99888777000100'.slice(0, 12) + calcularDvCnpj('998887770001');
const DPI = '20261234567890';

/** DV pelo mesmo módulo 11 da chave de acesso, calculado aqui à parte do pacote. */
function comDv(base: string): string {
  let soma = 0;
  for (let i = base.length - 1, peso = 2; i >= 0; i--, peso = peso === 9 ? 2 : peso + 1) soma += Number(base[i]) * peso;
  const resto = soma % 11;
  return base + (resto < 2 ? 0 : 11 - resto);
}

const chave = (extra: Partial<Parameters<typeof montarChaveAcesso>[0]> = {}): string =>
  montarChaveAcesso({
    cUF: '35',
    aamm: '2703',
    emitente: CNPJ_DEST,
    mod: '55',
    serie: 1,
    nNF: 7,
    tpEmis: 1,
    cNF: '12345678',
    ...extra,
  });

const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001' } } as const;
const base = item();
const devolvido = { ...base.produto, CFOP: '5202' };
const comum = (extra: Partial<Item> = {}, impostos: Partial<Item['impostos']> = {}): Item => ({
  ...base,
  impostos: { ...base.impostos, ibsCbs, ...impostos },
  ...extra,
});

async function recusas(
  extra: Partial<DadosNfe>,
  at = MARCO,
  ambiente: 'producao' | 'homologacao' = 'producao',
): Promise<string[]> {
  const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [comum()], ...extra });
  const r = await montarNfe(entrada, opcoes({ ambiente, ibsCbs: calculadoraFixa }, at));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)\)/.exec(o.mensagem)?.[1] ?? o.code}`);
}
const emitente = (extra: object): DadosNfe['emitente'] => ({ ...nota().emitente, ...extra }) as DadosNfe['emitente'];
const destinatario = (extra: object) => ({ ...DEST_CONTRIBUINTE, ...extra }) as NonNullable<DadosNfe['destinatario']>;
const nfce = {
  modelo: '65',
  destinatario: { CPF, indIEDest: '9' },
  pagamento: { detPag: [{ tPag: '01', vPag: '100' }] },
} as const;

describe('início das regras', () => {
  const repetido = { emitente: emitente({ gIdentificacaoAdicional: { CNPJAdicional: TERCEIRO } }) };
  test('22/03/2027 em produção e 22/02/2027 em homologação, em todas as leituras de fuso', async () => {
    const recusa = ['emitente.gIdentificacaoAdicional.CNPJAdicional 1293'];
    expect(await recusas(repetido, '2027-03-21T23:59:00-03:00')).toEqual([]);
    expect(await recusas(repetido, '2027-03-22T00:00:00-03:00')).toEqual(recusa);
    expect(await recusas(repetido, '2027-02-21T23:59:00-03:00', 'homologacao')).toEqual([]);
    expect(await recusas(repetido, '2027-02-22T00:00:00-03:00', 'homologacao')).toEqual(recusa);
  });
});

describe('segundo documento (C24, C25, E22 e E23)', () => {
  test('o outro documento da mesma pessoa passa; do mesmo tipo ou inválido, não', async () => {
    const e = (g: object) => recusas({ emitente: emitente({ gIdentificacaoAdicional: g }) });
    expect(await e({ CPFAdicional: CPF })).toEqual([]);
    expect(await e({ CPFAdicional: '11144477736' })).toEqual(['emitente.gIdentificacaoAdicional.CPFAdicional 1292']);
    expect(await e({ CNPJAdicional: TERCEIRO })).toEqual(['emitente.gIdentificacaoAdicional.CNPJAdicional 1293']);
    const d = (g: object) => recusas({ destinatario: destinatario({ gIdentificacaoAdicional: g }) });
    expect(await d({ CPFAdicional: CPF })).toEqual([]);
    expect(await d({ CPFAdicional: '11144477736' })).toEqual([
      'destinatario.gIdentificacaoAdicional.CPFAdicional 1300',
    ]);
    expect(await d({ CNPJAdicional: TERCEIRO })).toEqual(['destinatario.gIdentificacaoAdicional.CNPJAdicional 1301']);
  });

  test('quem se identifica por CPF', async () => {
    const { CNPJ: _, ...semCnpj } = DEST_CONTRIBUINTE as { CNPJ?: string };
    const d = (g: object) =>
      recusas({
        destinatario: { ...semCnpj, CPF, gIdentificacaoAdicional: g } as NonNullable<DadosNfe['destinatario']>,
      });
    expect(await d({ CNPJAdicional: TERCEIRO })).toEqual([]);
    expect(await d({ CPFAdicional: CPF })).toEqual(['destinatario.gIdentificacaoAdicional.CPFAdicional 1299']);
    expect(await d({ CNPJAdicional: '99888777000199' })).toEqual([
      'destinatario.gIdentificacaoAdicional.CNPJAdicional 1302',
    ]);
  });
});

describe('contranota de produtor rural (C26 e C27)', () => {
  const contranota = (cIndOpCN: '1' | '2' | '3' | '4' | '5', extra: Partial<DadosNfe> = {}) =>
    recusas({
      emitente: emitente({ gContranotaPR: { cIndOpCN } }),
      tpNF: '0',
      itens: [comum({ produto: { ...base.produto, CFOP: '1102' } })],
      ...extra,
    });
  const doProdutor = { referenciadas: [{ refNFe: chave() }] };

  test('é NF-e normal de entrada', async () => {
    expect(await contranota('1', doProdutor)).toEqual([]);
    expect(await contranota('4')).toEqual([]);
    expect(await contranota('4', { tpNF: '1', itens: [comum()] })).toEqual(['emitente.gContranotaPR 1296']);
    expect(await contranota('4', { finNFe: '3' })).toEqual(['emitente.gContranotaPR 1296']);
    expect(await recusas({ ...nfce, emitente: emitente({ gContranotaPR: { cIndOpCN: '4' } }) })).toContain(
      'emitente.gContranotaPR 1295',
    );
  });

  test('cIndOpCN de 1 a 3 referencia a nota do destinatário, pela raiz do CNPJ', async () => {
    expect(await contranota('3')).toEqual(['referenciadas 1297']);
    const refNFeSig = `${chave().slice(0, 35)}00000000${chave()[43]}`;
    expect(await contranota('3', { referenciadas: [{ refNFeSig }] })).toEqual([]);
    expect(await contranota('2', { referenciadas: [{ refNFe: chave({ emitente: TERCEIRO }) }] })).toEqual([
      'referenciadas[0].refNFe 1298',
    ]);
    const filial = `${CNPJ_DEST.slice(0, 8)}0099`;
    const daFilial = chave({ emitente: filial + calcularDvCnpj(filial) });
    expect(await contranota('2', { referenciadas: [{ refNFe: daFilial }] })).toEqual([]);
    expect(await contranota('2', { referenciadas: [{ refNFe: chave({ emitente: TERCEIRO, serie: 890 }) }] })).toEqual(
      [],
    );
  });
});

describe('DPI (I07)', () => {
  const ii = { vBC: '100.00', vDespAdu: '0', vII: '0', vIOF: '0' } as const;
  const comDpi = (nDPI: string, impostos: Partial<Item['impostos']> = { ii }) =>
    comum({ produto: { ...base.produto, nDPI } }, impostos);

  test('exige o II e confere o dígito verificador', async () => {
    expect(await recusas({ itens: [comDpi(comDv(DPI))] })).toEqual([]);
    expect(await recusas({ itens: [comDpi(comDv(DPI), {})] })).toEqual(['itens[0].impostos.ii 1305']);
    const errado = DPI + ((Number(comDv(DPI).slice(-1)) + 1) % 10);
    expect(await recusas({ itens: [comDpi(errado)] })).toEqual(['itens[0].produto.nDPI 1304']);
  });

  test('com DPI em qualquer item, o II fica no item e sai do vII e do vNF totais (W11-10 e W16-10)', async () => {
    const comII = { ii: { vBC: '1000.00', vDespAdu: '0', vII: '30.00', vIOF: '0' } } as const;
    const produto = { ...base.produto, qCom: '1', vUnCom: '1000.00' };
    const semReforma = (nDPI?: string): Item => ({
      ...base,
      produto: nDPI === undefined ? produto : { ...produto, nDPI },
      impostos: { ...base.impostos, ...comII },
    });
    const totais = async (itens: Item[]) => {
      const r = await montarNfe(
        nota({ destinatario: DEST_CONTRIBUINTE, itens }),
        opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, '2027-01-05T10:00:00-03:00'),
      );
      if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
      const [, total = ''] = r.valor.xml.split('<total>');
      const campo = (t: string) => new RegExp(`<${t}>([^<]*)`).exec(total)?.[1];
      const doItem = [...r.valor.xml.matchAll(/<II>.*?<vII>([^<]*)/g)].map((m) => m[1]);
      const vItem = [...r.valor.xml.matchAll(/<vItem>([^<]*)/g)].map((m) => m[1]);
      return { doItem, vII: campo('vII'), vNF: campo('vNF'), vItem, vNFTot: campo('vNFTot') };
    };
    const dpi = comDv(DPI);
    expect(await totais([semReforma(dpi)])).toEqual({
      doItem: ['30.00'],
      vII: '0.00',
      vNF: '1000.00',
      vItem: [],
      vNFTot: undefined,
    });
    expect(await totais([semReforma()])).toMatchObject({ vII: '30.00', vNF: '1030.00' });
    // Um item com DPI basta: o II do item sem DPI também sai do total.
    expect(await totais([semReforma(dpi), semReforma()])).toMatchObject({
      doItem: ['30.00', '30.00'],
      vII: '0.00',
      vNF: '2000.00',
    });
    // O vItem segue a VB01-10, que soma o vII do item sem exceção para o DPI.
    const comReforma = (nDPI?: string): Item => ({
      ...semReforma(nDPI),
      impostos: { ...semReforma().impostos, ibsCbs },
    });
    const com = await totais([comReforma(dpi)]);
    const sem = await totais([comReforma()]);
    expect(com).toEqual({ ...sem, vII: '0.00', vNF: '1000.00' });
    expect(sem.vNF).toBe('1030.00');
  });

  test('não vai na NFC-e', async () => {
    expect(await recusas({ ...nfce, itens: [comDpi(comDv(DPI), {})] })).toContain('itens[0].produto.nDPI 1303');
  });
});

describe('DFeReferenciado (VC01-60, VC02-60 e VC04)', () => {
  const outro = chave({ nNF: 8 });
  const perda = { finNFe: '6', tpNFDebito: '07' } as const;

  test('mais de um no item só na nota de débito 07', async () => {
    const DFeReferenciado = [{ chaveAcesso: chave() }, { chaveAcesso: outro }];
    expect(await recusas({ finNFe: '4', itens: [comum({ produto: devolvido, DFeReferenciado })] })).toEqual([
      'itens[0].DFeReferenciado 1326',
    ]);
    expect(await recusas({ ...perda, itens: [comum({ DFeReferenciado })] })).toEqual([]);
  });

  test('a nota sem IBS e CBS não passa por estas regras', async () => {
    const DFeReferenciado = [{ chaveAcesso: chave() }, { chaveAcesso: chave({ emitente: TERCEIRO }) }];
    expect(await recusas({ finNFe: '4', itens: [{ ...base, produto: devolvido, DFeReferenciado }] })).toEqual([]);
  });

  test('a nota de débito por perda só de ICMS passa pela regra do indRefPerda, e não pelas outras', async () => {
    const so = (indRefPerda: '1' | '2') =>
      recusas({
        ...perda,
        emitente: emitente({ gIdentificacaoAdicional: { CNPJAdicional: TERCEIRO } }),
        itens: [{ ...base, DFeReferenciado: { chaveAcesso: chave(), nItem: 1, indRefPerda } }],
      });
    expect(await so('2')).toEqual([]);
    expect(await so('1')).toEqual(['itens[0].impostos.ibsCbs 1333']);
  });

  test('as notas devolvidas são do mesmo emitente', async () => {
    const de = (chaveAcesso: string) => comum({ produto: devolvido, DFeReferenciado: { chaveAcesso } });
    expect(await recusas({ finNFe: '4', itens: [de(chave()), de(outro)] })).toEqual([]);
    expect(await recusas({ finNFe: '4', itens: [de(chave()), de(chave({ emitente: TERCEIRO }))] })).toEqual([
      'itens[1].DFeReferenciado 1193',
    ]);
  });

  test('indRefPerda só na nota de débito 07, com o tributo que ele estorna', async () => {
    const com = (indRefPerda: '1' | '2' | '3', impostos: Item['impostos'], extra: Partial<DadosNfe> = perda) =>
      recusas({
        ...extra,
        itens: [
          {
            ...base,
            produto: extra.finNFe === '4' ? devolvido : base.produto,
            impostos,
            DFeReferenciado: { chaveAcesso: chave(), nItem: 1, indRefPerda },
          },
        ],
      });
    const { icms } = base.impostos;
    if (icms === undefined) throw new Error('o item de teste tem ICMS');
    expect(await com('3', { icms, ibsCbs })).toEqual([]);
    expect(await com('1', { ibsCbs })).toEqual([]);
    expect(await com('2', { icms })).toEqual([]);
    expect(await com('1', { icms, ibsCbs }, { finNFe: '4' })).toEqual(['itens[0].DFeReferenciado 1331']);
    expect(await com('1', { icms })).toEqual(['itens[0].impostos.ibsCbs 1333']);
    const soIcms = { classificacao: { CST: '410', cClassTrib: '410029' } } as const;
    expect(await com('1', { icms, ibsCbs: soIcms })).toContain('itens[0].DFeReferenciado 1334');
    expect(await com('3', { ibsCbs })).toEqual(['itens[0].impostos.icms 1335']);
  });
});

describe('pagamento antecipado no item (VD01 e VD03)', () => {
  test('a chave do cabeçalho vai limpa, e a inválida é recusada no caminho dela', async () => {
    const c = chave({ nNF: 8 });
    const errada = c.slice(0, 43) + ((Number(c[43]) + 1) % 10);
    const cabecalho = (...gPagAntecipado: string[]) => recusas({ gPagAntecipado });
    expect(await cabecalho((c.match(/.{4}/g) as string[]).join(' '))).toEqual([]);
    expect(await cabecalho(c, errada)).toEqual(['gPagAntecipado[1] chave_dv_invalido']);
  });
  const com = (...gPagAntecipado: string[]) => ({ itens: [comum({ gPagAntecipado })] });
  test('uma vez só, modelo 55, no item ou no cabeçalho, e fora da NFC-e', async () => {
    expect(await recusas(com(chave(), chave({ nNF: 8 })))).toEqual([]);
    expect(await recusas(com(chave(), chave()))).toEqual(['itens[0].gPagAntecipado 1339']);
    expect(await recusas(com(chave({ mod: '65' })))).toEqual(['itens[0].gPagAntecipado[0] 1341']);
    expect(await recusas({ ...com(chave()), gPagAntecipado: [chave({ nNF: 8 })] })).toContain(
      'itens[0].gPagAntecipado 1338',
    );
    expect(await recusas({ ...nfce, ...com(chave()) })).toContain('itens[0].gPagAntecipado 1146');
  });
});

describe('terceiro lote, 26/04/2027 (BC01, I17c, VC01-70 e VC04)', () => {
  const ABRIL = '2027-04-26T10:00:00-03:00';
  const VESPERA = '2027-04-25T23:59:00-03:00';
  const perda = { finNFe: '6', tpNFDebito: '07' } as const;
  const { icms } = base.impostos;
  const estorno = {
    classificacao: {
      ...ibsCbs.classificacao,
      gEstornoCred: { vIBSEstCred: '1.00', vCBSEstCred: '9.00', dPerda: '2027-04-20' },
    },
  } as const;
  const nota07 = (indicadores: readonly ('1' | '2' | '3' | undefined)[], impostos: Item['impostos'], at = ABRIL) =>
    recusas(
      {
        ...perda,
        itens: [
          {
            ...base,
            impostos,
            DFeReferenciado: indicadores.map((indRefPerda, i) => ({
              chaveAcesso: chave({ nNF: 7 + i }),
              nItem: 1,
              ...(indRefPerda === undefined ? {} : { indRefPerda }),
            })),
          },
        ],
      },
      at,
    );
  const REF = 'itens[0].DFeReferenciado';

  test('pagamento antecipado no cabeçalho deixa de ser aceito (1290), e no item segue', async () => {
    const cabecalho = { gPagAntecipado: [chave()] };
    expect(await recusas(cabecalho, VESPERA)).toEqual([]);
    expect(await recusas(cabecalho, ABRIL)).toEqual(['gPagAntecipado 1290']);
    expect(await recusas(cabecalho, '2027-03-28T23:59:00-03:00', 'homologacao')).toEqual([]);
    expect(await recusas(cabecalho, '2027-03-29T00:00:00-03:00', 'homologacao')).toEqual(['gPagAntecipado 1290']);
    expect(await recusas({ itens: [comum({ gPagAntecipado: [chave()] })] }, ABRIL)).toEqual([]);
  });

  test('na NFC-e, a 1290 manda tirar o grupo, que o item também não aceita', async () => {
    const mensagem = async (extra: Partial<DadosNfe>): Promise<string | undefined> => {
      const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [comum()], ...extra, gPagAntecipado: [chave()] });
      const r = await montarNfe(entrada, opcoes({ ambiente: 'producao', ibsCbs: calculadoraFixa }, ABRIL));
      return r.ok ? undefined : r.ocorrencias.find((o) => o.caminho === 'gPagAntecipado')?.mensagem;
    };
    expect(await mensagem(nfce)).toBe('a NFC-e não referencia a nota de pagamento antecipado (BC01-10, rejeição 1290)');
    expect(await mensagem({})).toContain('vai no item');
  });

  test('bem móvel usado não vai na NFC-e (1306)', async () => {
    const itens = [comum({ produto: { ...base.produto, indBemMovelUsado: '1' } })];
    const recusa = 'itens[0].produto.indBemMovelUsado 1306';
    expect(await recusas({ ...nfce, itens }, ABRIL)).toContain(recusa);
    expect(await recusas({ ...nfce, itens }, VESPERA)).not.toContain(recusa);
    expect(await recusas({ itens }, ABRIL)).not.toContain(recusa);
  });

  test('a perda certa passa, com cada valor do indicador', async () => {
    if (icms === undefined) throw new Error('o item de teste tem ICMS');
    expect(await nota07(['1'], { ibsCbs: estorno })).toEqual([]);
    expect(await nota07(['2'], { icms })).toEqual([]);
    expect(await nota07(['3'], { icms, ibsCbs: estorno })).toEqual([]);
    expect(await nota07(['1', '2'], { icms, ibsCbs: estorno })).toEqual([]);
  });

  test('documento da perda sem o indicador (1332), uma ocorrência só', async () => {
    if (icms === undefined) throw new Error('o item de teste tem ICMS');
    expect(await nota07([undefined], { icms, ibsCbs: estorno })).toEqual([`${REF} 1332`]);
    expect(await nota07(['3', undefined], { icms, ibsCbs: estorno })).toEqual([`${REF} 1332`]);
    expect(await nota07([undefined], { icms })).toEqual([`${REF} 1332`]);
    expect(await nota07([undefined], { icms, ibsCbs: estorno }, VESPERA)).toEqual([]);
    // Fora da nota de débito 07 o indicador nem é aceito.
    const devolucao = {
      finNFe: '4',
      itens: [comum({ produto: devolvido, DFeReferenciado: { chaveAcesso: chave() } })],
    };
    expect(await recusas(devolucao as Partial<DadosNfe>, ABRIL)).toEqual([]);
  });

  test('tributo do item sem documento que o estorne (1327, 1336 e 1337)', async () => {
    if (icms === undefined) throw new Error('o item de teste tem ICMS');
    expect(await nota07([], { ibsCbs: estorno })).toEqual([`${REF} 1327`]);
    expect(await nota07(['2'], { icms, ibsCbs: estorno })).toEqual([`${REF} 1327`]);
    expect(await nota07(['2'], { icms, ibsCbs })).toEqual([`${REF} 1336`]);
    expect(await nota07(['1'], { icms, ibsCbs: estorno })).toEqual([`${REF} 1337`]);
    const soIcms = { classificacao: { CST: '410', cClassTrib: '410029' } } as const;
    expect(await nota07(['2'], { icms, ibsCbs: soIcms })).toEqual([]);
    expect(await nota07(['2'], { icms, ibsCbs: estorno }, VESPERA)).toEqual([]);
  });
});
