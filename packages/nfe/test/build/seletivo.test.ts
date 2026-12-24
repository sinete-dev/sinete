/** Imposto Seletivo (NT 2026.013 v1.00): aviso da falta do grupo, que a 1013 exige, e conferência do vIS informado. */
import { describe, expect, test } from 'bun:test';
import { montarChaveAcesso } from '@sinete/validators';
import { avisosDoValorSeletivo } from '../../src/build/seletivo.ts';
import tabela from '../../src/data/imposto-seletivo.json' with { type: 'json' };
import type { AvisoNfe, DadosNfe, Item } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { CNPJ_EMIT, CPF, calculadoraFixa, DEST_CONTRIBUINTE, item, nota, opcoes } from '../helpers/nota.ts';

const COBRANCA = '2027-03-01T10:00:00-03:00';
const RECUSA = '2027-03-15T00:00:00-03:00';
const base = item();
const ibsCbs = { classificacao: { CST: '000', cClassTrib: '000001' } } as const;
const cerveja = (is?: Item['impostos']['is'], NCM = '22030000', extra: Partial<Item> = {}): Item => ({
  ...base,
  produto: { ...base.produto, NCM },
  impostos: { ...base.impostos, ibsCbs, ...(is === undefined ? {} : { is }) },
  ...extra,
});
const chave = (aamm: string): string =>
  montarChaveAcesso({
    cUF: '35',
    aamm,
    emitente: CNPJ_EMIT,
    mod: '55',
    serie: 1,
    nNF: 7,
    tpEmis: 1,
    cNF: '12345678',
  });

async function avisos(
  extra: Partial<DadosNfe>,
  at = RECUSA,
  ambiente: 'producao' | 'homologacao' = 'producao',
): Promise<readonly AvisoNfe[]> {
  const entrada = nota({ destinatario: DEST_CONTRIBUINTE, itens: [cerveja()], ...extra });
  const r = await montarNfe(entrada, opcoes({ ambiente, ibsCbs: calculadoraFixa }, at));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return (r.valor.avisos ?? []).filter((a) => a.code.startsWith('is_'));
}
const itensSemGrupo = async (...p: Parameters<typeof avisos>) =>
  (await avisos(...p)).flatMap((a) => (a.code === 'is_exigido' ? a.itens : []));

test('a tabela embarcada tem os 117 NCM da NCMIS, sem repetição', () => {
  const codigos = tabela.ncm.flatMap((l) => l.codigos);
  expect(codigos).toHaveLength(117);
  expect(new Set(codigos).size).toBe(117);
  expect(codigos.every((c) => /^\d{8}$/.test(c))).toBe(true);
});

describe('falta do grupo IS (UB01-30, 1013)', () => {
  test('avisa desde a cobrança, com a data da recusa, e segue avisando depois dela', async () => {
    expect(await itensSemGrupo({}, '2027-02-28T23:59:00-03:00')).toEqual([]);
    const [antes] = await avisos({}, COBRANCA);
    expect(antes).toMatchObject({ code: 'is_exigido', itens: [1] });
    expect(antes?.mensagem).toContain('a partir de 15/03/2027');
    expect(antes?.mensagem).toContain('1013');
    expect(antes?.mensagem).toContain('410003');
    const [depois] = await avisos({}, RECUSA);
    expect(depois?.mensagem).toContain('desde 15/03/2027');
  });

  test('em homologação, desde 25/01/2027, mas só com a tabela vigente, em 02/02', async () => {
    expect(await itensSemGrupo({}, '2027-02-01T10:00:00-03:00', 'homologacao')).toEqual([]);
    expect(await itensSemGrupo({}, '2027-02-02T10:00:00-03:00', 'homologacao')).toEqual([1]);
  });

  test('só os itens com NCM da tabela, e sem o grupo', async () => {
    const itens = [cerveja(), cerveja(undefined, '73181500'), cerveja({ CSTIS: '410', cClassTribIS: '410003' })];
    expect(await itensSemGrupo({ itens })).toEqual([1]);
    // O NCM com pontos vai ao XML só com os dígitos, e é por eles que a SEFAZ confere.
    expect(await itensSemGrupo({ itens: [cerveja(undefined, '2203.00.00')] })).toEqual([1]);
  });

  test('tabaco e minério só até 31/12/2027', async () => {
    const itens = [cerveja(undefined, '24022000')];
    expect(await itensSemGrupo({ itens }, '2027-12-31T10:00:00-03:00')).toEqual([1]);
    expect(await itensSemGrupo({ itens }, '2028-01-01T10:00:00-03:00')).toEqual([]);
  });

  test('NFC-e, MEI, produtor rural com CPF e entrada de importação não precisam', async () => {
    const nfce = {
      modelo: '65',
      destinatario: { CPF, indIEDest: '9' },
      pagamento: { detPag: [{ tPag: '01', vPag: '100' }] },
    } as const;
    expect(await itensSemGrupo(nfce)).toEqual([]);
    const { emitente } = nota();
    expect(await itensSemGrupo({ emitente: { ...emitente, CRT: '4' } })).toEqual([]);
    const { CNPJ: _, ...semCnpj } = emitente as { CNPJ?: string };
    const produtor = { ...semCnpj, CPF } as DadosNfe['emitente'];
    expect(await itensSemGrupo({ emitente: produtor, serie: 920 })).toEqual([]);
    const importada = cerveja(undefined, '22030000', { produto: { ...base.produto, NCM: '22030000', CFOP: '3102' } });
    const { avisoFaltaSeletivo } = await import('../../src/build/seletivo.ts');
    const entrada = nota({ tpNF: '0', itens: [importada, cerveja()] });
    const contexto = { nfce: false, finNFe: '1', ambiente: 'producao', dia: '2027-03-15' } as const;
    // O CFOP decide por item: o outro item da mesma entrada continua exigido.
    expect(avisoFaltaSeletivo(entrada, contexto).flatMap((a) => a.itens)).toEqual([2]);
  });

  test('devolução de nota anterior a fevereiro de 2027 não precisa, pela chave do cabeçalho ou do item', async () => {
    const devolvida = { produto: { ...base.produto, NCM: '22030000', CFOP: '5202' } };
    const itens = [cerveja(undefined, '22030000', devolvida)];
    const de = (aamm: string) => itensSemGrupo({ finNFe: '4', itens, referenciadas: [{ refNFe: chave(aamm) }] });
    expect(await de('2701')).toEqual([]);
    expect(await de('2702')).toEqual([1]);
    const noItem = (aamm: string) =>
      itensSemGrupo({
        finNFe: '4',
        itens: [cerveja(undefined, '22030000', { ...devolvida, DFeReferenciado: { chaveAcesso: chave(aamm) } })],
      });
    expect(await noItem('2612')).toEqual([]);
    expect(await noItem('2703')).toEqual([1]);
    // A nota normal que referencia outra não tem essa dispensa.
    expect(await itensSemGrupo({ referenciadas: [{ refNFe: chave('2701') }] })).toEqual([1]);
  });

  test('notas de crédito e de débito sem o grupo', async () => {
    const { avisoFaltaSeletivo } = await import('../../src/build/seletivo.ts');
    const quais = (extra: Partial<DadosNfe>) =>
      avisoFaltaSeletivo(nota({ itens: [cerveja()], ...extra }), {
        nfce: false,
        finNFe: extra.finNFe ?? '1',
        ambiente: 'producao',
        dia: '2027-03-15',
      }).flatMap((a) => a.itens);
    expect(quais({ finNFe: '6', tpNFDebito: '07' })).toEqual([]);
    expect(quais({ finNFe: '5', tpNFCredito: '02' })).toEqual([]);
    expect(quais({ finNFe: '6', tpNFDebito: '04' })).toEqual([1]);
    expect(quais({ finNFe: '5', tpNFCredito: '03' })).toEqual([1]);
  });
});

describe('vIS informado contra a base e a alíquota', () => {
  const conferir = async (is: Partial<NonNullable<Item['impostos']['is']>>) =>
    (
      await avisos({
        itens: [cerveja({ CSTIS: '000', cClassTribIS: '000001', vBCIS: '100.00', pIS: '4.20', vIS: '4.20', ...is })],
      })
    ).map((a) => `${a.code} ${a.itens} ${/dá (\d+\.\d\d)/.exec(a.mensagem)?.[1]}`);

  test('o valor certo passa, com um centavo de tolerância', async () => {
    expect(await conferir({})).toEqual([]);
    expect(await conferir({ vIS: '4.21' })).toEqual([]);
    expect(await conferir({ vIS: '4.22' })).toEqual(['is_valor_divergente 1 4.20']);
    expect(await conferir({ vIS: '0.00' })).toEqual(['is_valor_divergente 1 4.20']);
  });

  test('a alíquota por unidade soma com a da base', async () => {
    const cigarro = { vBCIS: '30.00', pIS: '66.70', adRemIS: '3.50', uTrib: '20UN', qTrib: '20.0000' };
    expect(await conferir({ ...cigarro, vIS: '90.01' })).toEqual([]);
    expect(await conferir({ ...cigarro, vIS: '20.01' })).toEqual(['is_valor_divergente 1 90.01']);
  });

  test('com redução ou suspensão, só o valor acima da conta cheia é apontado', async () => {
    const reduzido = { CSTIS: '200', cClassTribIS: '200013', pIS: '8.00' };
    expect(await conferir({ ...reduzido, vIS: '4.80' })).toEqual([]);
    expect(await conferir({ ...reduzido, vIS: '8.02' })).toEqual(['is_valor_divergente 1 8.00']);
    expect(await conferir({ CSTIS: '550', cClassTribIS: '550001', vIS: '0.00' })).toEqual([]);
  });

  test('alíquota por unidade sem a quantidade: o aviso aponta a falta, e não uma conta parcial', async () => {
    const semQtd = { vBCIS: '30.00', pIS: '66.70', adRemIS: '3.50' };
    for (const vIS of ['90.01', '20.01']) {
      const is = { CSTIS: '000', cClassTribIS: '000001', ...semQtd, vIS };
      const [aviso, ...resto] = await avisos({ itens: [cerveja(is)] });
      expect([aviso?.code, aviso?.itens, resto]).toEqual(['is_valor_divergente', [1], []]);
      expect(aviso?.mensagem).toContain('qTrib');
      expect(aviso?.mensagem).not.toContain('a conta dá');
    }
    expect(await conferir({ adRemIS: '0.0000' })).toEqual([]);
  });

  test('nota complementar e de ajuste ficam fora: o valor delas completa o de outra nota', () => {
    const IS = { CSTIS: '000', cClassTribIS: '000001', vBCIS: '0.00', pIS: '4.20', vIS: '1.60' };
    const quais = (finNFe: string) => avisosDoValorSeletivo([{ nItem: 1, IS }], finNFe).map((a) => a.code);
    expect([quais('1'), quais('2'), quais('3')]).toEqual([['is_valor_divergente'], [], []]);
  });

  test('sem os valores não há o que conferir', async () => {
    expect(await avisos({ itens: [cerveja({ CSTIS: '410', cClassTribIS: '410003' })] })).toEqual([]);
  });
});
