/** Montagem do CT-e Simplificado: leiaute, totais e as regras da NT 2024.002, com a numeração dela. */
import { describe, expect, test } from 'bun:test';
import path from 'node:path';
import { aliquotasOficiais, comAliquotasInformadas } from '@sinete/ibs-cbs/aliquotas';
import { camposSemElemento } from '@sinete/schemas';
import { CAMPOS_DO_SIMPLIFICADO } from '../src/build/textos.ts';
import regrasDoSimplificado from '../src/data/regras-simplificado.json' with { type: 'json' };
import type { CteSimplificadoMontado, DadosCteSimplificado, IbsCbs, MontarCteOpcoes } from '../src/index.ts';
import { montarCteSimplificado, rotuloDoCaminho, XNOME_HOMOLOGACAO } from '../src/index.ts';
import { TCTeSimp_infCte } from '../src/schemas/simplificado/4.00.ts';
import { CNPJ_EMIT, CNPJ_TERCEIRO, CPF_1, CPF_2, CUIABA, chaveDoc, IE_MT, opcoes } from './helpers/cte.ts';
import { AEREO, AQUAVIARIO, FLUXO } from './helpers/modais.ts';
import type { ExtraSimplificado } from './helpers/simplificado.ts';
import { CAMPINAS_MUN, CUIABA_MUN, SAO_PAULO_MUN, simplificado } from './helpers/simplificado.ts';

const { prestacoes, tomador, emitente, impostos, carga } = simplificado();
const [primeira, segunda] = prestacoes;
const anterior = (n: number, emitenteDoAnterior: string = CNPJ_TERCEIRO, aamm?: string): string =>
  chaveDoc(n, '57', { emitente: emitenteDoAnterior, ...(aamm === undefined ? {} : { aamm }) });

async function montado(e: ExtraSimplificado = {}, o: Partial<MontarCteOpcoes> = {}, em?: string) {
  const r = await montarCteSimplificado(simplificado(e), opcoes(o, em));
  if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
  return r.valor satisfies CteSimplificadoMontado;
}

/** Caminho e regra da NT com a rejeição, ou o código, de cada ocorrência. */
async function achados(e: ExtraSimplificado, o: MontarCteOpcoes = opcoes()): Promise<string[]> {
  const r = await montarCteSimplificado(simplificado(e), o);
  if (r.ok) return [];
  for (const i of r.ocorrencias) expect(rotuloDoCaminho(i.caminho)).not.toBe('Dados do CT-e');
  return r.ocorrencias.map((i) => {
    const m = /\((?:NT 2024\.002, )?(\S+), rejeição (\d{3,4})\)$/.exec(i.mensagem);
    return `${i.caminho} ${m === null ? i.code : `${m[1]}/${m[2]}`}`;
  });
}

const daPrimeira = (extra: object): ExtraSimplificado => ({ prestacoes: [{ ...primeira, ...extra }] });

describe('documento', () => {
  test('duas prestações, com os totais somados e o tomador com o nome literal', async () => {
    const m = await montado();
    const { ide, toma, det, total, imp } = m.infCte;
    expect(m.xml.startsWith('<CTeSimp xmlns="http://www.portalfiscal.inf.br/cte"><infCte ')).toBe(true);
    expect(m.id).toBe(`CTe${m.chave}`);
    expect(m.schema.subpath).toBe('cte/simplificado/4.00');
    expect([ide.tpCTe, ide.modal, ide.tpServ, ide.UFIni, ide.UFFim]).toEqual(['5', '01', '0', 'MT', 'SP']);
    expect([toma.toma, toma.indIEToma, toma.xNome]).toEqual(['3', '1', XNOME_HOMOLOGACAO]);
    expect(det.map((d) => [d.nItem, d.xMunFim, d.vPrest, d.vRec, d.Comp?.length])).toEqual([
      ['1', 'SAO PAULO', '4000.00', '4000.00', undefined],
      ['2', 'CAMPINAS', '1050.50', '1050.50', 2],
    ]);
    expect(det[1]?.infNFe?.map((n) => n.chNFe)).toEqual([chaveDoc(2), chaveDoc(3)]);
    expect(total).toEqual({ vTPrest: '5050.50', vTRec: '5050.50' });
    expect(imp.ICMS.ICMS00?.vICMS).toBe('606.06');
  });

  test.skipIf(Bun.which('xmllint') === null)('o xmllint só recusa o que falta: a assinatura', async () => {
    const pl = '../../../tools/xsd-codegen/xsd/cte/PL_CTe_400_NT2026.005_RTC_SN_1.01/cteSimp_v4.00.xsd';
    const { xml } = await montado({}, { ibsCbs: {} });
    const r = Bun.spawnSync(['xmllint', '--noout', '--nonet', '--schema', path.join(import.meta.dir, pl), '-'], {
      stdin: new TextEncoder().encode(xml),
    });
    const erros = r.stderr
      .toString()
      .split('\n')
      .filter((l) => l.includes('error'));
    expect(erros).toHaveLength(1);
    expect(erros[0]).toContain('Signature');
  });

  test('em produção o tomador sai com o próprio nome', async () => {
    expect((await montado({}, { ambiente: 'producao' })).infCte.toma.xNome).toBe('INDUSTRIA SINTETICA LTDA');
  });

  test('aéreo e aquaviário, e nenhum outro modal', async () => {
    const aereo = await montado({ aereo: AEREO, ...FLUXO });
    expect([aereo.infCte.ide.modal, aereo.infCte.infModal.aereo?.nOCA]).toEqual(['02', '95712345675']);
    const aquaviario = await montado({ aquaviario: AQUAVIARIO });
    expect(aquaviario.infCte.infModal.aquav?.irin).toBe('PPAB');
    expect(
      await achados({ rodoviario: undefined, dutoviario: { dIni: '2026-12-01', dFim: '2026-12-31' } } as never),
    ).toEqual(['dutoviario campo_invalido']);
    expect(await achados({ rodoviario: undefined })).toEqual(['rodoviario campo_obrigatorio']);
  });

  test('subcontratação, com prestação total e parcial', async () => {
    const m = await montado({
      tpServ: '1',
      prestacoes: [
        { ...primeira, nfe: undefined, cteAnteriores: [{ chave: anterior(1) }] },
        { ...segunda, nfe: undefined, cteAnteriores: [{ chave: anterior(2), nfeParciais: [chaveDoc(7)] }] },
      ],
    });
    expect(m.infCte.det.map((d) => d.infDocAnt)).toEqual([
      [{ chCTe: anterior(1), tpPrest: '1' }],
      [{ chCTe: anterior(2), tpPrest: '2', infNFeTranspParcial: [{ chNFe: chaveDoc(7) }] }],
    ]);
  });

  test('substituição é tpCTe 6, com o CT-e substituído', async () => {
    const chave = chaveDoc(9, '57');
    const m = await montado({ substituicao: { chave, alteraTomador: true } });
    expect(m.infCte.ide.tpCTe).toBe('6');
    expect(m.infCte.infCteSub).toEqual({ chCte: chave, indAlteraToma: '1' });
  });

  test('o que é opcional chega ao lugar dele', async () => {
    const m = await montado({
      complemento: { xCaracAd: 'REENTREGA', xObs: 'OBSERVACAO SINTETICA' },
      cobranca: { fatura: { nFat: '10', vLiq: '5050.50' } },
      autXML: [{ CPF: CPF_1 }],
      respTec: { CNPJ: CNPJ_EMIT, xContato: 'CONTATO', email: 'contato@example.com', fone: '1133334444' },
      impostos: { ...impostos, vTotTrib: '700.00', infAdFisco: 'INFORMACAO' },
      prestacoes: [
        { ...primeira, vPrestLiq: '3500.00' },
        { ...segunda, vPrestLiq: '900.00', vRec: '1000' },
      ],
    });
    const { compl, cobr, autXML, infRespTec, imp, total } = m.infCte;
    expect(compl?.xCaracAd).toBe('REENTREGA');
    expect([cobr?.fat?.nFat, autXML?.[0]?.CPF, infRespTec?.CNPJ, imp.vTotTrib]).toEqual([
      '10',
      CPF_1,
      CNPJ_EMIT,
      '700.00',
    ]);
    expect(total).toEqual({ vTPrest: '5050.50', vTPrestLiq: '4400.00', vTRec: '5000.00' });
  });
});

describe('IBS e CBS por prestação', () => {
  const ib = (vBC: string): IbsCbs => ({ CST: '000', cClassTrib: '000001', vBC });

  test('cada prestação com a sua base, e o total com a soma', async () => {
    const m = await montado({
      prestacoes: [
        { ...primeira, ibsCbs: ib('1000.00') },
        { ...segunda, ibsCbs: ib('500.00') },
      ],
    });
    expect(m.infCte.det.map((d) => d.IBSCBS?.gIBSCBS?.gCBS.vCBS)).toEqual(['9.00', '4.50']);
    expect(m.infCte.total).toEqual({
      vTPrest: '5050.50',
      vTRec: '5050.50',
      IBSCBSTot: {
        vBCIBSCBS: '1500.00',
        gIBS: {
          gIBSUF: { vDif: '0.00', vDevTrib: '0.00', vIBSUF: '1.50' },
          gIBSMun: { vDif: '0.00', vDevTrib: '0.00', vIBSMun: '0.00' },
          vIBS: '1.50',
        },
        gCBS: { vDif: '0.00', vDevTrib: '0.00', vCBS: '13.50' },
      },
      vTotDFe: '5050.50',
    });
  });

  test('até 28/02/2027 o total leva o IBS e a CBS, e o valor a receber fica no preço do serviço', async () => {
    const totais = async (em: string, aamm: string): Promise<(string | undefined)[]> => {
      const nfe = [{ chave: chaveDoc(1, '55', { aamm }) }];
      const { det, total } = (await montado(daPrimeira({ nfe, ibsCbs: ib('1000.00') }), {}, em)).infCte;
      return [det[0]?.vRec, total.vTRec, total.vTotDFe];
    };
    expect(await totais('2027-02-28T23:59:59-04:00', '2702')).toEqual(['4000.00', '4000.00', '4105.00']);
    expect(await totais('2027-03-01T00:00:00-04:00', '2702')).toEqual(['4105.00', '4105.00', '4105.00']);
  });

  test('a partir de 2027 o total e o valor a receber levam o IBS e a CBS', async () => {
    const em = '2029-03-10T10:00:00-04:00';
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [
      { tributo: 'IBSUF', valor: '0.05', motivo: 'teste' },
      { tributo: 'IBSMun', valor: '0.05', motivo: 'teste' },
      { tributo: 'CBS', valor: '8.5', motivo: 'teste' },
    ]);
    const nfe = [{ chave: chaveDoc(1, '55', { aamm: '2903' }) }];
    const m = await montado(daPrimeira({ nfe, ibsCbs: ib('1000.00') }), { ibsCbs: { aliquotas } }, em);
    expect(m.infCte.det[0]?.vRec).toBe('4086.00');
    expect([m.infCte.total.vTPrest, m.infCte.total.vTRec, m.infCte.total.vTotDFe]).toEqual([
      '4000.00',
      '4086.00',
      '4086.00',
    ]);
    const acima = daPrimeira({ nfe, ibsCbs: ib('1000.00'), vRec: '4086.01' });
    expect(await achados(acima, opcoes({ ibsCbs: { aliquotas } }, em))).toEqual(['prestacoes G043/531']);
  });

  test('com IBS e CBS faltando numa prestação, o valor a receber não é comparado com o total', async () => {
    const aliquotas = comAliquotasInformadas(aliquotasOficiais(), [
      { tributo: 'IBSUF', valor: '0.05', motivo: 'teste' },
      { tributo: 'IBSMun', valor: '0.05', motivo: 'teste' },
      { tributo: 'CBS', valor: '8.5', motivo: 'teste' },
    ]);
    const nfe = (n: number) => [{ chave: chaveDoc(n, '55', { aamm: '2903' }) }];
    const e: ExtraSimplificado = {
      prestacoes: [
        { ...primeira, nfe: nfe(1), ibsCbs: ib('1000.00') },
        { ...segunda, nfe: nfe(2), vRec: '1141.00' },
      ],
    };
    const o = opcoes({ ibsCbs: { aliquotas } }, '2029-03-10T10:00:00-04:00');
    expect(await achados(e, o)).toEqual(['prestacoes[1].ibsCbs campo_obrigatorio']);
  });

  test('Simples Nacional e estorno também somam', async () => {
    const gTribSN = { gIBSSN: { pIBSSN: '1' }, gCBSSN: { pCBSSN: '2' } };
    const m = await montado({
      emitente: { ...emitente, CRT: '1' },
      impostos: { icms: { CST: '90', indSN: true } },
      prestacoes: prestacoes.map((p) => ({ ...p, ibsCbs: { CST: '000', cClassTrib: '000001', gTribSN } })),
    });
    expect(m.infCte.total.IBSCBSTot?.gTribSN).toEqual({ vIBSSN: '50.51', vCBSSN: '101.01' });
    expect(m.infCte.total.IBSCBSTot?.vBCIBSCBS).toBe('0.00');
  });

  test('o dígito da inscrição do tomador na Suframa é da G091', async () => {
    expect(await achados({ tomador: { ...tomador, ISUF: '123456788' } })).toEqual([
      'tomador.ISUF G091/235',
      'tomador.ISUF G092/251',
    ]);
    expect(await achados({ tomador: { ...tomador, ISUF: '123456789' } })).toEqual(['tomador.ISUF G092/251']);
  });

  test('a inscrição na Suframa falta uma vez só, e a área é de cada prestação', async () => {
    const naArea = { ...ib('1000.00'), areaIncentivada: true };
    const e = { prestacoes: prestacoes.map((p) => ({ ...p, ibsCbs: naArea })) };
    expect(await achados(e)).toEqual([
      'emitente.ISUFEmit campo_obrigatorio',
      'prestacoes[0].ibsCbs.areaIncentivada combinacao_invalida',
      'prestacoes[1].ibsCbs.areaIncentivada combinacao_invalida',
    ]);
  });

  test('no regime normal, IBS e CBS vão em todas as prestações ou em nenhuma', async () => {
    const so = (n: number): ExtraSimplificado => ({
      prestacoes: prestacoes.map((p, i) => (i === n ? { ...p, ibsCbs: ib('1000.00') } : p)),
    });
    expect(await achados(so(0))).toEqual(['prestacoes[1].ibsCbs campo_obrigatorio']);
    expect(await achados(so(1))).toEqual(['prestacoes[0].ibsCbs campo_obrigatorio']);
    const r = await montarCteSimplificado(simplificado(so(0)), opcoes());
    expect(r.ok ? '' : r.ocorrencias[0]?.mensagem).toEndWith('(NT 2026.002, rejeição 310)');
    // A NT 2026.002 só exige o grupo do CRT 3.
    const simples = {
      emitente: { ...emitente, CRT: '1' as const },
      impostos: { icms: { CST: '90' as const, indSN: true as const } },
    };
    const gTribSN = { gIBSSN: { pIBSSN: '1' }, gCBSSN: { pCBSSN: '2' } };
    const doSimples = { ...primeira, ibsCbs: { CST: '000', cClassTrib: '000001', gTribSN } };
    expect(await achados({ ...simples, prestacoes: [doSimples, segunda] })).toEqual([]);
  });

  test('o erro aponta a prestação', async () => {
    expect(await achados(daPrimeira({ ibsCbs: { CST: '999', cClassTrib: '000001' } }))).toEqual([
      'prestacoes[0].ibsCbs 002/311',
    ]);
    expect(rotuloDoCaminho('prestacoes[1].ibsCbs.vBC')).toBe('IBS e CBS da prestação 2, Base de cálculo');
    expect(rotuloDoCaminho('prestacoes[0].nfe[1].chave')).toBe('NF-e 2 da prestação 1, Chave de acesso');
  });
});

describe('regras da NT 2024.002', () => {
  const casos: readonly [nome: string, extra: ExtraSimplificado, esperado: string[]][] = [
    ['série reservada', { serie: 890 }, ['serie G003/670']],
    [
      'SVC só com o Simplificado',
      { substituicao: { chave: chaveDoc(9, '57') }, contingencia: { tpEmis: '7' } },
      ['contingencia G008/940'],
    ],
    ['emissão normal com motivo', { contingencia: { tpEmis: '7', xJust: 'x' } }, ['contingencia.xJust G005/939']],
    ['tomador contribuinte sem IE', { tomador: { ...tomador, IE: undefined } }, ['tomador.IE G012/481']],
    [
      'tomador isento com IE',
      { tomador: { ...tomador, indIEToma: '2' } },
      ['tomador.IE G013/482', 'tomador.indIEToma G014/617'],
    ],
    ['papel do tomador', { tomador: { ...tomador, papel: 'outro' } }, ['tomador.papel campo_invalido']],
    ['serviço normal sem NF-e', daPrimeira({ nfe: [] }), ['prestacoes[0].nfe G015/941']],
    [
      'subcontratação sem CT-e',
      { tpServ: '1' },
      ['prestacoes[0].cteAnteriores G016/942', 'prestacoes[1].cteAnteriores G016/942'],
    ],
    [
      'NF-e e CT-e juntos',
      daPrimeira({ cteAnteriores: [{ chave: anterior(1) }] }),
      ['prestacoes[0] combinacao_invalida'],
    ],
    [
      'NF-e repetida em outra prestação',
      { prestacoes: [primeira, { ...segunda, nfe: primeira?.nfe }] },
      ['prestacoes[1].nfe[0].chave G019/527'],
    ],
    ['NF-e inválida', daPrimeira({ nfe: [{ chave: anterior(1) }] }), ['prestacoes[0].nfe[0].chave G020/843']],
    [
      'NF-e antiga',
      daPrimeira({ nfe: [{ chave: chaveDoc(1, '55', { aamm: '2605' }) }] }),
      ['prestacoes[0].nfe[0].chave G021/943'],
    ],
    ['CFOP de fora', { CFOP: '1' }, ['CFOP G044/676']],
    ['CFOP da outra UF', { CFOP: '5352' }, ['CFOP G045/519']],
    [
      'início fora da UF do emitente',
      { ufInicio: 'GO', prestacoes: [{ ...primeira, inicio: { cMun: '5208707', xMun: 'GOIANIA' } }] },
      ['CFOP G046/524'],
    ],
    ['CFOP de fora da UF do emitente', { CFOP: '6932' }, ['CFOP G047/954']],
    ['teto da soma', daPrimeira({ vPrest: '9999999.99' }), []],
    ['valor a receber', daPrimeira({ vRec: '4000.01' }), ['prestacoes G043/531']],
    [
      'ICMS',
      { impostos: { icms: { CST: '00', vBC: '100', pICMS: '12', vICMS: '13' } } },
      ['impostos.icms.vICMS G042/675'],
    ],
    ['município de início', daPrimeira({ inicio: SAO_PAULO_MUN }), ['prestacoes[0].inicio.cMun G098/456']],
    ['município de fim', daPrimeira({ fim: CUIABA_MUN }), ['prestacoes[0].fim.cMun G100/414']],
    ['autorizado já no CT-e', { autXML: [{ CNPJ: CNPJ_TERCEIRO }] }, ['autXML[0] G114/828']],
    ['substituição de outro emitente', { substituicao: { chave: anterior(1) } }, ['substituicao.chave G058/510']],
    ['substituído inválido', { substituicao: { chave: chaveDoc(1) } }, ['substituicao.chave G050/847']],
    [
      'substituição fora da emissão normal',
      {
        substituicao: { chave: chaveDoc(9, '57') },
        contingencia: { tpEmis: '2', dhCont: new Date('2026-12-23T13:00:00Z'), xJust: 'SEFAZ FORA DO AR NA EMISSAO' },
      },
      ['contingencia G048/503'],
    ],
    ['sem prestação', { prestacoes: [] }, ['prestacoes campo_obrigatorio']],
    ['prestação sem valor', daPrimeira({ vPrest: undefined }), ['prestacoes[0].vPrest campo_obrigatorio']],
    ['carga sem valor', { carga: { ...carga, vCarga: undefined } }, ['carga.vCarga campo_obrigatorio']],
    ['tipo de serviço', { tpServ: '3' }, ['tpServ campo_invalido']],
    [
      'UF do emitente',
      { emitente: { ...emitente, endereco: { ...CUIABA, UF: 'XX' } } },
      ['emitente.endereco.UF campo_invalido'],
    ],
    [
      'texto',
      { natOp: '', prestacoes: [{ ...primeira, fim: { ...CAMPINAS_MUN, xMun: 'X' } }] },
      ['natOp campo_invalido', 'prestacoes[0].fim.xMun campo_invalido'],
    ],
  ];
  for (const [nome, extra, esperado] of casos) {
    test(nome, async () => {
      expect(await achados(extra)).toEqual(esperado);
    });
  }

  test('no máximo 990 prestações', async () => {
    const muitas = Array.from({ length: 991 }, (_, n) => ({
      ...primeira,
      vPrest: '1',
      nfe: [{ chave: chaveDoc(n + 1) }],
    }));
    expect(await achados({ prestacoes: muitas })).toEqual(['prestacoes campo_invalido']);
    expect((await montado({ prestacoes: muitas.slice(1) })).infCte.det.at(-1)?.nItem).toBe('990');
  });

  test('CT-e anteriores: do tomador, sem repetir, e a parcial com as NF-e', async () => {
    const com = (...cteAnteriores: unknown[]): ExtraSimplificado => ({
      tpServ: '2',
      ...daPrimeira({ nfe: undefined, cteAnteriores }),
    });
    const onde = 'prestacoes[0].cteAnteriores';
    expect(await achados(com({ chave: anterior(1, CNPJ_EMIT) }))).toEqual([`${onde}[0].chave G026/944`]);
    expect(await achados(com({ chave: anterior(1) }, { chave: anterior(1) }))).toEqual([`${onde}[1].chave G025/543`]);
    expect(await achados(com({ chave: chaveDoc(1) }))).toEqual([`${onde}[0].chave G027/844`]);
    expect(await achados(com({ chave: anterior(1, CNPJ_TERCEIRO, '2605') }))).toEqual([`${onde}[0].chave G028/945`]);
    expect(await achados(com({ chave: anterior(1), nfeParciais: [] }))).toEqual([`${onde}[0].nfeParciais G033/946`]);
    const parciais = [chaveDoc(1), chaveDoc(1), chaveDoc(2, '55', { aamm: '2605' }), anterior(3)];
    expect(await achados(com({ chave: anterior(1), nfeParciais: parciais }))).toEqual([
      `${onde}[0].nfeParciais[1] G035/948`,
      `${onde}[0].nfeParciais[2] G037/950`,
      `${onde}[0].nfeParciais[3] G036/949`,
    ]);
    // Tomador pessoa física: a chave dele leva o CPF inteiro.
    const pessoa = {
      ...tomador,
      CNPJ: undefined,
      CPF: CPF_2,
      IE: IE_MT,
      endereco: CUIABA,
    } as DadosCteSimplificado['tomador'];
    const doCpf = chaveDoc(1, '57', { emitente: CPF_2, serie: 920 });
    expect(await achados({ ...com({ chave: doCpf }), tomador: pessoa })).toEqual([]);
    expect(await achados({ ...com({ chave: anterior(1) }), tomador: pessoa })).toEqual([`${onde}[0].chave G026/944`]);
  });

  test('a UF inválida sai uma vez, no campo dela', async () => {
    expect(await achados({ ufInicio: 'XX' })).toEqual(['ufInicio campo_invalido']);
    const ibsCbs = { CST: '000', cClassTrib: '000001', vBC: '1000.00' };
    expect(await achados({ ufFim: undefined, ...daPrimeira({ ibsCbs }) })).toEqual(['ufFim campo_invalido']);
    // As regras que não dependem do local saem junto.
    const semBase = { CST: '000', cClassTrib: '000001' };
    expect(await achados({ ufFim: 'XX', ...daPrimeira({ ibsCbs: semBase }) })).toEqual([
      'ufFim campo_invalido',
      'prestacoes[0].ibsCbs.vBC 006/315',
    ]);
    expect(rotuloDoCaminho('ufInicio')).toBe('UF de início');
  });

  test('todo campo da tabela de textos tem elemento no infCte', () => {
    expect(camposSemElemento(TCTeSimp_infCte as never, CAMPOS_DO_SIMPLIFICADO)).toEqual([]);
  });

  test('o que só o schema pega aponta o grupo', async () => {
    const balsas = ['BALSA 1', 'BALSA 2', 'BALSA 3', 'BALSA 4'];
    const r = await montarCteSimplificado(simplificado({ aquaviario: { ...AQUAVIARIO, balsas } }), opcoes());
    expect(r.ok ? [] : r.ocorrencias.map((o) => rotuloDoCaminho(o.caminho).split(',')[0])).toEqual(['Modal']);
    expect(rotuloDoCaminho('/infCte/det[2]/vPrest')).toStartWith('Prestação 2');
    expect(rotuloDoCaminho('/infCte/det/vPrest')).toStartWith('Prestação 1');
  });

  test('a tabela só troca regra que o CT-e normal usa', async () => {
    const fontes = await Promise.all(
      ['comum', 'participantes', 'documentos', 'finalidade', 'icms', 'simplificado', 'build'].map((f) =>
        Bun.file(path.join(import.meta.dir, `../src/build/${f}.ts`)).text(),
      ),
    );
    const usados = new Set(fontes.join('\n').match(/'\d{3,4}'/g));
    for (const cStat of Object.keys(regrasDoSimplificado.regras))
      expect([cStat, usados.has(`'${cStat}'`)]).toEqual([cStat, true]);
  });
});
