/** Montagem do CT-e OS (modelo 67): leiaute dos três serviços e as regras do grupo H do Anexo I do MOC. */
import { describe, expect, test } from 'bun:test';
import path from 'node:path';
import { relogioFixo } from '@sinete/core';
import { comAliquotasInformadas } from '@sinete/ibs-cbs/aliquotas';
import { camposSemElemento } from '@sinete/schemas';
import { CAMPOS_DO_OS } from '../src/build/textos.ts';
import regrasDoOs from '../src/data/regras-os.json' with { type: 'json' };
import type { DadosCteOs, MontarCteOpcoes } from '../src/index.ts';
import { assinarCte, montarCteOs, rotuloDoCaminho } from '../src/index.ts';
import { TCTeOS_infCte } from '../src/schemas/os/4.00.ts';
import { CNPJ_EMIT, CNPJ_TERCEIRO, CPF_1, CUIABA, opcoes } from './helpers/cte.ts';
import type { ExtraOs } from './helpers/os.ts';
import { bagagem, chaveOs, osMontado, pessoas, valores } from './helpers/os.ts';
import { certificado } from './helpers/sim.ts';

const { inicio, fim, tomador, emitente, impostos } = pessoas();
const RODO = { TAF: '123456789012', fretamento: { tpFretamento: '2' } };
const ESTADUAL = { NroRegEstadual: '1'.repeat(25), fretamento: { tpFretamento: '2' } };
const instante = (iso: string): ReturnType<ReturnType<typeof relogioFixo>['agora']> => relogioFixo(iso).agora();

/** Caminho e regra com a rejeição, ou o código, de cada ocorrência. */
async function achados(e: DadosCteOs, o: MontarCteOpcoes = opcoes()): Promise<string[]> {
  const r = await montarCteOs(e, o);
  if (r.ok) return [];
  for (const i of r.ocorrencias) expect(rotuloDoCaminho(i.caminho)).not.toBe('Dados do CT-e');
  return r.ocorrencias.map((i) => {
    const m = /\((\S+), rejeição (\d{3,4})\)$/.exec(i.mensagem);
    return `${i.caminho} ${m === null ? i.code : `${m[1]}/${m[2]}`}`;
  });
}

function xmllint(xml: string): string[] {
  const pl = '../../../tools/xsd-codegen/xsd/cte/PL_CTe_400_NT2026.005_RTC_SN_1.01/cteOS_v4.00.xsd';
  const r = Bun.spawnSync(['xmllint', '--noout', '--nonet', '--schema', path.join(import.meta.dir, pl), '-'], {
    stdin: new TextEncoder().encode(xml),
  });
  return r.stderr
    .toString()
    .split('\n')
    .filter((l) => l.includes('error'));
}

describe('documento', () => {
  test('fretamento de pessoas, com o percurso e o INSS', async () => {
    const m = await osMontado();
    const { ide, toma, vPrest, imp, infCTeNorm } = m.infCte;
    expect(m.xml.startsWith('<CTeOS xmlns="http://www.portalfiscal.inf.br/cte" versao="4.00"><infCte ')).toBe(true);
    expect([m.id, m.chave.slice(20, 22)]).toEqual([`CTe${m.chave}`, '67']);
    expect(m.schema.subpath).toBe('cte/os/4.00');
    expect([ide.mod, ide.tpCTe, ide.modal, ide.tpServ, ide.indIEToma]).toEqual(['67', '0', '01', '6', '1']);
    expect([ide.UFIni, ide.infPercurso?.map((p) => p.UFPer), ide.UFFim]).toEqual(['MT', ['MS'], 'SP']);
    expect('retira' in ide).toBe(false);
    // O MOC não pede o nome literal em homologação no modelo 67.
    expect(toma?.xNome).toBe(tomador?.xNome as string);
    expect([vPrest.vTPrest, vPrest.vRec, imp.ICMS.ICMS00?.vICMS]).toEqual(['3000.00', '3000.00', '360.00']);
    expect(imp.infTribFed).toEqual({ vINSS: '330.00' });
    expect(infCTeNorm?.infServico).toEqual({ xDescServ: 'FRETAMENTO CONTINUO', infQ: { qCarga: '40.0000' } });
    expect(infCTeNorm?.infModal).toEqual({
      versaoModal: '4.00',
      rodoOS: { TAF: '123456789012', veic: { placa: 'AAA0A00', UF: 'MT' }, infFretamento: { tpFretamento: '2' } },
    });
  });

  test('valores, com as GTV-e e sem o grupo do modal', async () => {
    const { infCTeNorm } = (await osMontado(valores({ cteCancelado: chaveOs(9) }))).infCte;
    expect(infCTeNorm?.infModal).toBeUndefined();
    expect(infCTeNorm?.refCTeCanc).toBe(chaveOs(9));
    expect(infCTeNorm?.infGTVe).toEqual([
      {
        chCTe: chaveOs(1, '64'),
        Comp: [
          { tpComp: '1', vComp: '2000.00' },
          { tpComp: '6', vComp: '1000.00', xComp: 'AGENDAMENTO' },
        ],
      },
    ]);
  });

  test('excesso de bagagem sem tomador, com BP-e e documento em papel', async () => {
    const papel = { nDoc: '10', serie: '1', dEmi: '2026-12-20', vDoc: '50' };
    const m = await osMontado(
      bagagem({ inicio: undefined, fim: undefined, documentos: [{ chave: chaveOs(1, '63') }, papel] }),
    );
    const { ide, toma, infCTeNorm } = m.infCte;
    expect([ide.indIEToma, ide.UFIni, toma]).toEqual(['9', undefined, undefined]);
    expect(infCTeNorm?.infDocRef).toEqual([{ chBPe: chaveOs(1, '63') }, { ...papel, vDoc: '50.00' }]);
  });

  test('todos os grupos opcionais', async () => {
    const prop = {
      CNPJ: CNPJ_TERCEIRO,
      xNome: 'LOCADORA SINTETICA',
      TAF: '123456789012',
      IE: '110042490114',
      UF: 'SP',
      tpProp: '2',
    };
    const m = await osMontado(
      pessoas({
        complemento: { xCaracSer: 'EXECUTIVO', xObs: 'VIAGEM SINTETICA' },
        seguros: [{ respSeg: '4', xSeg: 'SEGURADORA SINTETICA', nApol: '10' }],
        rodoviario: {
          TAF: '123456789012',
          veiculo: { placa: 'AAA0A00', RENAVAM: '123456789', proprietario: prop },
          fretamento: { tpFretamento: '1', dhViagem: instante('2026-12-24T08:00:00-04:00') },
        },
        impostos: {
          ...impostos,
          icmsUfFim: {
            vBCUFFim: '1',
            pFCPUFFim: '1',
            pICMSUFFim: '1',
            pICMSInter: '1',
            vFCPUFFim: '1',
            vICMSUFFim: '1',
            vICMSUFIni: '0',
          },
          federais: { vPIS: '1', vCOFINS: '2', vIR: '3', vINSS: '4', vCSLL: '5' },
          ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '3000.00' },
        },
        cobranca: { fatura: { nFat: '1', vLiq: '3000' } },
        autXML: [{ CPF: CPF_1 }],
        respTec: { CNPJ: CNPJ_TERCEIRO, xContato: 'FULANO', email: 'a@example.com', fone: '6533334444' },
      }),
    );
    const { imp, infCTeNorm } = m.infCte;
    expect(infCTeNorm?.infModal?.rodoOS.infFretamento?.dhViagem).toBe('2026-12-24T08:00:00-04:00');
    expect(infCTeNorm?.infModal?.rodoOS.veic?.prop).toMatchObject({ CNPJ: CNPJ_TERCEIRO, tpProp: '2' });
    expect([imp.infTribFed?.vCSLL, imp.vTotDFe]).toEqual(['5.00', '3000.00']);
    if (Bun.which('xmllint') !== null) expect(xmllint(m.xml).join('\n')).toMatch(/^[^\n]*Signature[^\n]*$/);
  });

  test('até 28/02/2027 o valor a receber fica no preço do serviço, e o total leva o IBS e a CBS', async () => {
    const valores = async (em: string): Promise<(string | undefined)[]> => {
      const ibsCbs = { CST: '000', cClassTrib: '000001', vBC: '3000.00' };
      const { vPrest, imp } = (await osMontado(pessoas({ impostos: { ...impostos, ibsCbs } }), {}, em)).infCte;
      return [vPrest.vRec, imp.vTotDFe];
    };
    expect(await valores('2027-02-28T23:59:59-04:00')).toEqual(['3000.00', '3315.00']);
    expect(await valores('2027-03-01T00:00:00-04:00')).toEqual(['3315.00', '3315.00']);
  });

  test.skipIf(Bun.which('xmllint') === null)(
    'o xmllint aceita os três serviços assinados',
    async () => {
      const { assinador } = await certificado();
      for (const e of [pessoas(), valores(), bagagem()]) {
        expect(xmllint(await assinarCte(await osMontado(e), assinador))).toEqual([]);
      }
    },
    60_000,
  );

  test('complementar e substituição', async () => {
    const { servico: _s, rodoviario: _r, ...comuns } = pessoas();
    const complementar = { ...comuns, complementados: [chaveOs(5)] } as DadosCteOs;
    const m = await osMontado(complementar);
    expect([m.infCte.ide.tpCTe, m.infCte.infCteComp]).toEqual(['1', [{ chCTe: chaveOs(5) }]]);
    const s = await osMontado(pessoas({ substituicao: { chave: chaveOs(6) } }));
    expect([s.infCte.ide.tpCTe, s.infCte.infCTeNorm?.infCteSub]).toEqual(['3', { chCte: chaveOs(6) }]);
    expect(await achados({ ...complementar, complementados: [] } as never)).toEqual(['complementados H014/459']);
    const cinco = chaveOs(5);
    const alheia = chaveOs(7, '67', { emitente: CNPJ_TERCEIRO });
    expect(
      await achados({
        ...complementar,
        complementados: [cinco, cinco, alheia, chaveOs(8, '67', { aamm: '2511' }), chaveOs(1, '63')],
        gtve: [],
      } as never),
    ).toEqual([
      'gtve combinacao_invalida',
      'complementados[1] H114/907',
      'complementados[2] H101/269',
      'complementados[3] H102a/933',
      'complementados[4] H102/859',
    ]);
    expect(await achados(pessoas({ substituicao: { chave: alheia } }))).toEqual(['substituicao.chave H069/510']);
    expect(await achados(pessoas({ substituicao: { chave: chaveOs(1, '63') } }))).toEqual([
      'substituicao.chave H061/858',
    ]);
  });
});

describe('regras do serviço', () => {
  const casos: readonly (readonly [string, DadosCteOs, readonly string[]])[] = [
    ['pessoas sem locais', pessoas({ inicio: undefined, fim: undefined }), ['inicio H019/751', 'fim H019/751']],
    ['valores sem o fim', valores({ inicio: undefined, fim: undefined }), ['fim H020a/380']],
    ['pessoas sem tomador', pessoas({ tomador: undefined }), ['tomador H022/757']],
    ['valores sem tomador', valores({ tomador: undefined }), ['tomador H022/757']],
    ['percurso em branco', pessoas({ percurso: undefined }), ['percurso H021/753']],
    ['percurso fora da ordem', pessoas({ percurso: ['PR', 'MS'] }), ['percurso H021/753']],
    ['percurso errado na bagagem', bagagem({ percurso: ['BA'] }), ['percurso H021/753']],
    ['bagagem sem percurso', bagagem({ percurso: undefined }), []],
    ['UF do percurso', pessoas({ percurso: ['XX'] }), ['percurso[0] campo_invalido']],
    ['pessoas sem o modal', pessoas({ rodoviario: undefined }), ['rodoviario H015/798']],
    ['bagagem sem o modal', bagagem({ rodoviario: undefined }), ['rodoviario H015/798']],
    ['valores com o modal', valores({ rodoviario: RODO }), ['rodoviario H018/829']],
    ['aéreo com o modal', pessoas({ modal: 'aereo', percurso: undefined }), ['rodoviario H018/829']],
    ['aéreo', pessoas({ modal: 'aereo', percurso: undefined, rodoviario: undefined }), []],
    ['estadual entre UFs', pessoas({ rodoviario: ESTADUAL }), ['rodoviario.TAF H024/840']],
    ['TAF dentro da UF', pessoas({ fim: inicio, percurso: [] }), ['rodoviario.NroRegEstadual H023/839']],
    ['estadual dentro da UF', pessoas({ fim: inicio, percurso: [], rodoviario: ESTADUAL }), []],
    ['as duas', pessoas({ rodoviario: { ...ESTADUAL, ...RODO } }), ['rodoviario combinacao_invalida']],
    ['sem fretamento', pessoas({ rodoviario: { TAF: RODO.TAF } }), ['rodoviario.fretamento H025/841']],
    ['bagagem sem documentos', bagagem({ documentos: [] }), ['documentos H028/754']],
    ['pessoas com cancelado', pessoas({ cteCancelado: chaveOs(2) }), ['cteCancelado H037/815']],
    ['pessoas com GTV-e', pessoas({ gtve: valores().gtve }), ['gtve H045/881']],
    ['valores sem GTV-e', valores({ gtve: undefined }), ['gtve H045a/927']],
    ['sem INSS', pessoas({ impostos: { icms: impostos.icms } }), ['impostos.federais.vINSS H057/760']],
    [
      'INSS dispensado para pessoa física',
      pessoas({
        impostos: { icms: impostos.icms },
        tomador: { ...tomador, CNPJ: undefined, CPF: CPF_1, IE: undefined, indIEToma: '9' },
      }),
      [],
    ],
    [
      'CST 60',
      pessoas({ impostos: { ...impostos, icms: { CST: '60', vBCSTRet: '1', pICMSSTRet: '1' } } }),
      ['impostos.icms.CST campo_invalido'],
    ],
    ['CFOP', pessoas({ CFOP: '6101' }), ['CFOP H058/676']],
    ['série', pessoas({ serie: 890 }), ['serie H002/670']],
    ['município', pessoas({ inicio: { ...inicio, cMun: '3550308' } }), ['inicio.cMun H117/456']],
    ['tipo de serviço', pessoas({ tpServ: '0' }), ['tpServ campo_invalido']],
    ['modal', pessoas({ modal: 'dutoviario' }), ['modal campo_invalido']],
    [
      'UF do emitente',
      pessoas({ emitente: { ...emitente, endereco: { ...CUIABA, UF: 'XX' } } }),
      ['emitente.endereco.UF campo_invalido'],
    ],
    ['texto', pessoas({ servico: { xDescServ: 'X'.repeat(31) } }), ['servico.xDescServ campo_invalido']],
  ];
  test.each(casos)('%s', async (_nome, entrada, esperado) => {
    expect(await achados(entrada)).toEqual([...esperado]);
  });

  test('data da viagem', async () => {
    const com = (tpFretamento: string, dhViagem?: unknown, extra: ExtraOs = {}): DadosCteOs =>
      pessoas({ rodoviario: { TAF: RODO.TAF, fretamento: { tpFretamento, dhViagem } }, ...extra });
    const campo = 'rodoviario.fretamento.dhViagem';
    const passada = instante('2026-12-23T10:00:00-04:00');
    expect(await achados(com('1'))).toEqual([`${campo} H026/837`]);
    expect(await achados(com('1', passada))).toEqual([`${campo} H027/838`]);
    expect(await achados(com('2', new Date(Number.NaN)))).toEqual([`${campo} campo_invalido`]);
    // A regra é só do CT-e normal.
    expect(await achados(com('1', passada, { substituicao: { chave: chaveOs(6) } }))).toEqual([]);
  });

  test('chaves relacionadas', async () => {
    const chave = 'documentos[0].chave';
    const de = (c: string): DadosCteOs => bagagem({ documentos: [{ chave: c }] });
    expect(await achados(de(chaveOs(1)))).toEqual([`${chave} H029/891`]);
    expect(await achados(de(chaveOs(1, '63', { aamm: '2605' })))).toEqual([`${chave} H029a/934`]);
    expect(await achados(de(chaveOs(1, '63', { emitente: CNPJ_TERCEIRO })))).toEqual([`${chave} H035/897`]);
    const canc = (c: string): DadosCteOs => valores({ cteCancelado: c });
    expect(await achados(canc(chaveOs(1, '63')))).toEqual(['cteCancelado H038/856']);
    expect(await achados(canc(chaveOs(1, '67', { aamm: '2605' })))).toEqual(['cteCancelado H038a/935']);
    expect(await achados(canc(chaveOs(1, '67', { emitente: CNPJ_TERCEIRO })))).toEqual(['cteCancelado H042/827']);
  });

  test('GTV-e', async () => {
    const Comp = [{ tpComp: '1', vComp: '3000.00' }];
    const de = (...chaves: string[]): DadosCteOs =>
      valores({
        gtve: chaves.map((chave, n) => ({ chave, componentes: n === 0 ? Comp : [{ tpComp: '1', vComp: '0' }] })),
      });
    const [g, dv] = [chaveOs(1, '64'), (c: string): string => c.slice(0, 43) + ((Number(c[43]) + 1) % 10)];
    expect(await achados(de(`${g.slice(0, 4)} ${g.slice(4)}`))).toEqual([]);
    expect(await achados(de(g, g))).toEqual(['gtve[1].chave H051/887']);
    expect(await achados(de(dv(g)))).toEqual(['gtve[0].chave H046/882']);
    expect(await achados(de(chaveOs(0, '64')))).toEqual(['gtve[0].chave H046/882']);
    expect(await achados(de(chaveOs(1)))).toEqual(['gtve[0].chave H046/882']);
    expect(await achados(de(chaveOs(1, '64', { aamm: '2605' })))).toEqual(['gtve[0].chave H046a/936']);
    expect(await achados(de(chaveOs(1, '64', { emitente: CNPJ_TERCEIRO })))).toEqual(['gtve[0].chave H050/886']);
    const com = (componentes: readonly object[]): DadosCteOs => valores({ gtve: [{ chave: g, componentes }] });
    expect(await achados(com([]))).toEqual(['gtve[0].componentes campo_obrigatorio']);
    expect(await achados(com([{ tpComp: '6', vComp: '3000' }]))).toEqual(['gtve[0].componentes[0].xComp H052/898']);
    expect(await achados(com([{ tpComp: '1', vComp: '2999.90' }]))).toEqual([]);
    expect(await achados(com([{ tpComp: '1', vComp: '3000.11' }]))).toEqual(['gtve H053/899']);
  });
});

describe('uma ocorrência por erro', () => {
  test('valor da prestação inválido não acusa a soma das GTV-e', async () => {
    expect(await achados(valores({ prestacao: { vTPrest: 'abc' } }))).toEqual(['prestacao.vTPrest decimal_invalido']);
  });

  test('UF inválida não acusa o percurso nem a autorização', async () => {
    const semUf = { ...inicio, UF: 'XX' };
    expect(await achados(pessoas({ inicio: semUf }))).toEqual(['inicio.UF campo_invalido']);
    expect(await achados(pessoas({ inicio: semUf, rodoviario: ESTADUAL }))).toEqual(['inicio.UF campo_invalido']);
  });

  test('sem o município da alíquota, o total não é comparado', async () => {
    const e = pessoas({
      inicio: undefined,
      prestacao: { vTPrest: '3000.00', vRec: '3000.00' },
      impostos: { ...impostos, ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '3000.00' } },
    });
    expect(await achados(e, opcoes({}, '2027-06-01T10:00:00-04:00'))).toEqual(['inicio H019/751']);
  });

  test('IE do proprietário do veículo', async () => {
    const com = (IE: string): DadosCteOs => {
      const proprietario = { CNPJ: CNPJ_TERCEIRO, xNome: 'LOCADORA', TAF: RODO.TAF, IE, UF: 'SP', tpProp: '2' };
      return pessoas({ rodoviario: { ...RODO, veiculo: { placa: 'AAA0A00', proprietario } } });
    };
    const { infCTeNorm } = (await osMontado(com('110.042.490.114'))).infCte;
    expect(infCTeNorm?.infModal?.rodoOS.veic?.prop?.IE).toBe('110042490114');
    expect(await achados(com('110042490115'))).toEqual(['rodoviario.veiculo.proprietario.IE ie_dv_invalido']);
  });

  test('tributo federal zerado', async () => {
    const federais = { vPIS: '0', vCOFINS: '0', vIR: '0', vINSS: '0', vCSLL: '0.00' };
    const { imp } = (await osMontado(pessoas({ impostos: { ...impostos, federais } }))).infCte;
    expect(Object.values(imp.infTribFed ?? {})).toEqual(Array(5).fill('0.00'));
  });
});

describe('IBS e CBS', () => {
  const ibsCbs = { CST: '000', cClassTrib: '000001', vBC: '3000.00' };
  const imposto = { ...impostos, ibsCbs };

  test('o local é o início para pessoas e bagagem, e o fim para valores', async () => {
    const locais: string[] = [];
    const base = comAliquotasInformadas((await import('@sinete/ibs-cbs/aliquotas')).aliquotasOficiais(), []);
    const aliquotas = {
      ...base,
      nominal: (...a: Parameters<typeof base.nominal>) => {
        locais.push(JSON.stringify(a));
        return base.nominal(...a);
      },
    };
    const uf = async (e: DadosCteOs): Promise<readonly [boolean, boolean]> => {
      locais.length = 0;
      await osMontado(e, { ibsCbs: { aliquotas: aliquotas as never } });
      return [locais.some((l) => l.includes('5103403')), locais.some((l) => l.includes('3550308'))];
    };
    expect(await uf(pessoas({ impostos: imposto }))).toEqual([true, false]);
    expect(await uf(bagagem({ impostos: imposto }))).toEqual([true, false]);
    expect(await uf(valores({ impostos: imposto }))).toEqual([false, true]);
  });

  test('a bagagem com IBS e CBS precisa do início', async () => {
    expect(await achados(bagagem({ inicio: undefined, impostos: imposto }))).toEqual(['inicio campo_obrigatorio']);
    expect(fim?.UF).toBe('SP');
  });
});

describe('tabelas', () => {
  test('todo campo da tabela de textos tem elemento no infCte', () => {
    expect(camposSemElemento(TCTeOS_infCte as never, CAMPOS_DO_OS)).toEqual([]);
  });

  test('toda regra trocada existe na montagem', async () => {
    const usados = new Set<string>();
    const pasta = path.join(import.meta.dir, '../src/build');
    for (const f of new Bun.Glob('*.ts').scanSync(pasta)) {
      for (const [, c] of (await Bun.file(path.join(pasta, f)).text()).matchAll(/'(\d{3,4})'/g))
        usados.add(c as string);
    }
    for (const cStat of Object.keys(regrasDoOs.regras)) expect([cStat, usados.has(cStat)]).toEqual([cStat, true]);
  });

  test('o CNPJ do emitente entra na chave', async () => {
    expect((await osMontado()).chave.slice(6, 20)).toBe(CNPJ_EMIT);
  });
});
