import { describe, expect, test } from 'bun:test';
import { ErroSinete, formatarVerProc } from '@sinete/core';
import { camposSemElemento, decodificarXml } from '@sinete/schemas';
import { lerChaveAcesso } from '@sinete/validators';
import { CAMPOS } from '../src/build/textos.ts';
import type { CteMontado, DadosCte, Icms, ResultadoMontagemCte } from '../src/index.ts';
import { CODIGOS_OCORRENCIA_CTE, montarCte, rotuloDoCaminho, XNOME_HOMOLOGACAO } from '../src/index.ts';
import { TCTe_infCte } from '../src/schemas/4.00.ts';
import { VERSAO_PACOTE } from '../src/versao-gerada.ts';
import {
  CNPJ_EMIT,
  CNPJ_TERCEIRO,
  CPF_1,
  CPF_2,
  CUIABA,
  chaveDce,
  chaveDoc,
  cte,
  destinatario,
  EXTERIOR,
  IE_MT,
  IE_SP,
  opcoes,
  outraPessoa,
  remetente,
  SAO_PAULO,
  subcontratacao,
} from './helpers/cte.ts';

function ok(r: ResultadoMontagemCte): CteMontado {
  if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho} ${i.code}: ${i.mensagem}`).join('\n'));
  return r.valor;
}

/** Caminho e rejeição de cada ocorrência (`CFOP 676`); sem rejeição, o código (`serie serie_invalida`). */
async function achados(e: DadosCte, o = opcoes()): Promise<string[]> {
  const r = await montarCte(e, o);
  if (r.ok) return [];
  for (const i of r.ocorrencias) {
    expect(CODIGOS_OCORRENCIA_CTE as readonly string[]).toContain(
      i.code.replace(/^(cnpj|cpf|ie)_.*/, 'documento_invalido'),
    );
    expect(i.origem).toBe('entrada');
    expect(rotuloDoCaminho(i.caminho)).not.toBe('Dados do CT-e');
  }
  return r.ocorrencias.map((i) => `${i.caminho} ${/rejeição (\d{3,4})\)$/.exec(i.mensagem)?.[1] ?? i.code}`);
}

const com = (icms: Icms): DadosCte => cte({ impostos: { icms } });
const icmsDe = async (icms: Icms): Promise<unknown> => ok(await montarCte(com(icms), opcoes())).infCte.imp.ICMS;

describe('montarCte: normal rodoviário', () => {
  test('chave, identificação, valores e padrões', async () => {
    const v = ok(await montarCte(cte(), opcoes()));
    const c = lerChaveAcesso(v.chave);
    expect(c.ok && [c.valor.mod, c.valor.aamm, c.valor.cnpj, c.valor.serie, c.valor.nNF, c.valor.tpEmis]).toEqual([
      '57',
      '2612',
      CNPJ_EMIT,
      '001',
      '000000010',
      '1',
    ]);
    expect(v.id).toBe(`CTe${v.chave}`);
    expect(v.dhEmi).toBe('2026-12-23T10:00:00-04:00');
    const { ide, vPrest, imp, infCTeNorm } = v.infCte as never as Record<string, Record<string, unknown>>;
    expect(ide).toMatchObject({
      cUF: '51',
      cCT: v.cCT,
      cDV: v.cDV,
      mod: '57',
      tpAmb: '2',
      tpCTe: '0',
      modal: '01',
      tpServ: '0',
      tpImp: '1',
      procEmi: '0',
      verProc: formatarVerProc('sinete', VERSAO_PACOTE),
      cMunEnv: '5103403',
      UFEnv: 'MT',
      retira: '1',
      toma3: { toma: '3' },
    });
    expect(vPrest).toMatchObject({ vTPrest: '4250.50', vRec: '4250.50' });
    expect(imp?.ICMS).toEqual({ ICMS00: { CST: '00', vBC: '4250.50', pICMS: '12.00', vICMS: '510.06' } });
    expect(infCTeNorm?.infModal).toEqual({ versaoModal: '4.00', rodo: { RNTRC: '12345678' } });
  });

  test('o XML volta igual pelo descritor do schema, com o namespace do CT-e', async () => {
    const v = ok(await montarCte(cte(), opcoes()));
    expect(v.xml.startsWith('<CTe xmlns="http://www.portalfiscal.inf.br/cte"><infCte Id="CTe')).toBe(true);
    const infCte = v.xml
      .slice(v.xml.indexOf('<infCte'), -'</CTe>'.length)
      .replace('<infCte', '<infCte xmlns="http://www.portalfiscal.inf.br/cte"');
    const lido = decodificarXml(
      { nome: 'infCte', ns: 'http://www.portalfiscal.inf.br/cte', tipo: TCTe_infCte } as never,
      infCte,
    );
    expect(lido).toMatchObject({ valor: v.infCte } as never);
  });

  test('em homologação os quatro participantes levam a literal; em produção, o nome', async () => {
    const e = cte({ expedidor: outraPessoa(), recebedor: outraPessoa({ endereco: SAO_PAULO }) });
    const nomes = (v: CteMontado): unknown[] =>
      (['rem', 'exped', 'receb', 'dest', 'emit'] as const).map((g) => v.infCte[g]?.xNome);
    expect(nomes(ok(await montarCte(e, opcoes())))).toEqual([
      ...Array(4).fill(XNOME_HOMOLOGACAO),
      'TRANSPORTADORA SINTETICA LTDA',
    ]);
    // O nome trocado pela literal não é conferido; em produção, é.
    const longo = cte({ remetente: remetente({ xNome: 'X'.repeat(61) }) });
    expect(await achados(longo)).toEqual([]);
    expect(await achados(longo, opcoes({ ambiente: 'producao' }))).toEqual(['remetente.xNome campo_invalido']);
    const producao = ok(await montarCte(e, opcoes({ ambiente: 'producao' })));
    expect(nomes(producao)[0]).toBe('PRODUTOR RURAL SINTETICO');
    expect(producao.tpAmb).toBe('1');
  });

  test('cCT sorteado nunca repete o número, e o informado é respeitado', async () => {
    let vez = 0;
    const aleatorio = (b: Uint8Array): Uint8Array => b.fill(0).fill(vez++ === 0 ? 10 : 77, 3);
    expect(ok(await montarCte(cte(), opcoes({ aleatorio }))).cCT).toBe('00000077');
    expect(ok(await montarCte(cte({ cCT: '12345678' }), opcoes())).chave.slice(35, 43)).toBe('12345678');
    expect(await achados(cte({ cCT: '123' }))).toEqual(['cCT campo_invalido']);
  });

  test('tomador de fora do CT-e vira toma4 e mantém o nome em homologação', async () => {
    const outro = outraPessoa({ fone: '(65) 3000-0000', email: 'tomador@exemplo.invalid' });
    const v = ok(await montarCte(cte({ tomador: { outro, indIEToma: '9' } }), opcoes()));
    expect((v.infCte.ide as never as Record<string, unknown>).toma4).toMatchObject({
      toma: '4',
      CPF: CPF_2,
      xNome: 'PESSOA SINTETICA',
      fone: '6530000000',
    });
  });

  test('participante do exterior sai com o CNPJ zerado', async () => {
    const e = cte({
      CFOP: '7358',
      fim: { cMun: '9999999', xMun: 'EXTERIOR', UF: 'EX' },
      destinatario: { exterior: true, xNome: 'COMPRADOR SINTETICO', endereco: EXTERIOR },
      tomador: { papel: 'remetente', indIEToma: '1' },
    });
    expect(ok(await montarCte(e, opcoes())).infCte.dest).toMatchObject({ CNPJ: '00000000000000' });
    const noBrasil = cte({ destinatario: { exterior: true, xNome: 'X SINTETICO', endereco: SAO_PAULO } });
    expect(await achados(noBrasil)).toContain('destinatario.exterior combinacao_invalida');
  });

  test('grupos opcionais: complemento, veículos, cobrança, coleta, autorizados e responsável técnico', async () => {
    const e = cte({
      envio: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
      retira: true,
      xDetRetira: 'PATIO 2',
      complemento: {
        xCaracAd: 'REENTREGA',
        fluxo: { xOrig: 'CGB', passagens: ['CGR', 'UDI'], xDest: 'GRU' },
        entrega: { data: { tpPer: '4', dIni: '2026-12-26', dFim: '2026-12-28' } },
        xObs: 'CARGA SINTETICA',
        obsCont: [{ xCampo: 'PEDIDO', xTexto: '42' }],
      },
      veiculosNovos: [
        { chassi: '9BWZZZ377VT004251', cCor: '1', xCor: 'BRANCA', cMod: '123456', vUnit: '90000', vFrete: '1500' },
      ],
      cobranca: {
        fatura: { nFat: '1', vOrig: '4250.50' },
        duplicatas: [{ nDup: '1', dVenc: '2027-01-23', vDup: 100 }],
      },
      rodoviario: {
        RNTRC: '12345678',
        ordensDeColeta: [{ nOcc: '7', dEmi: '2026-12-22', emitente: { CNPJ: CNPJ_TERCEIRO, IE: IE_SP, UF: 'SP' } }],
      },
      autXML: [{ CPF: CPF_2 }],
      respTec: { CNPJ: CNPJ_TERCEIRO, xContato: 'CONTATO', email: 'contato@exemplo.invalid', fone: '6530000000' },
    });
    const v = ok(await montarCte(e, opcoes()));
    expect(v.infCte.ide).toMatchObject({ retira: '0', UFEnv: 'SP' });
    expect(v.infCte.compl?.Entrega as unknown).toEqual({
      noPeriodo: { tpPer: '4', dIni: '2026-12-26', dFim: '2026-12-28' },
      semHora: { tpHor: '0' },
    });
    expect(v.infCte.autXML as unknown).toEqual([{ CPF: CPF_2 }]);
  });

  test('respTec das opções vale quando o CT-e não traz o próprio', async () => {
    const respTec = { CNPJ: CNPJ_TERCEIRO, xContato: 'CONTATO', email: 'contato@exemplo.invalid', fone: '6530000000' };
    expect(ok(await montarCte(cte(), opcoes({ respTec }))).infCte.infRespTec).toEqual(respTec);
  });
});

describe('montarCte: ICMS', () => {
  const deson = { vICMSDeson: '10', cBenef: 'MT123456' };
  test('cada situação vai para o grupo dela', async () => {
    expect(await icmsDe({ CST: '20', pRedBC: '20', vBC: '100', pICMS: '12', ...deson })).toEqual({
      ICMS20: {
        CST: '20',
        pRedBC: '20.00',
        vBC: '100.00',
        pICMS: '12.00',
        vICMS: '12.00',
        vICMSDeson: '10.00',
        cBenef: 'MT123456',
      },
    } as never);
    expect(await icmsDe({ CST: '41' })).toEqual({ ICMS45: { CST: '41' } } as never);
    expect(await icmsDe({ CST: '60', vBCSTRet: '100', pICMSSTRet: '12', vCred: '2.4' })).toEqual({
      ICMS60: { CST: '60', vBCSTRet: '100.00', vICMSSTRet: '12.00', pICMSSTRet: '12.00', vCred: '2.40' },
    } as never);
    expect(await icmsDe({ CST: '90', vBC: '100', pICMS: '7' })).toEqual({
      ICMS90: { CST: '90', vBC: '100.00', pICMS: '7.00', vICMS: '7.00' },
    } as never);
    expect(await icmsDe({ CST: '90', outraUF: true, vBC: '100', pICMS: '7' })).toEqual({
      ICMSOutraUF: { CST: '90', vBCOutraUF: '100.00', pICMSOutraUF: '7.00', vICMSOutraUF: '7.00' },
    } as never);
    expect(await icmsDe({ CST: '90', indSN: true })).toEqual({ ICMSSN: { CST: '90', indSN: '1' } } as never);
  });

  test('imposto calculado com arredondamento comercial; o informado tem um centavo de tolerância', async () => {
    // 10,50 × 5% = 0,525: metade para cima
    expect(await icmsDe({ CST: '00', vBC: '10.50', pICMS: '5' })).toMatchObject({ ICMS00: { vICMS: '0.53' } });
    expect(await icmsDe({ CST: '00', vBC: '10.50', pICMS: '5', vICMS: '0.52' })).toMatchObject({
      ICMS00: { vICMS: '0.52' },
    });
    expect(await achados(com({ CST: '00', vBC: '10.50', pICMS: '5', vICMS: '0.51' }))).toEqual([
      'impostos.icms.vICMS 675',
    ]);
    expect(await achados(com({ CST: '60', vBCSTRet: '100', pICMSSTRet: '12', vICMSSTRet: '13' }))).toEqual([
      'impostos.icms.vICMSSTRet 675',
    ]);
  });

  test('entrada fora da união é ocorrência', async () => {
    expect(await achados(com({ CST: '10' } as never))).toEqual(['impostos.icms.CST campo_invalido']);
    expect(await achados(com({ CST: '40', vICMSDeson: '1' } as never))).toEqual(['impostos.icms combinacao_invalida']);
    expect(await achados(com({ CST: '90', indSN: true, outraUF: true } as never))).toEqual([
      'impostos.icms combinacao_invalida',
    ]);
    expect(await achados(com({ CST: '00', pICMS: '12' } as never))).toEqual(['impostos.icms.vBC campo_obrigatorio']);
  });

  test('diferencial de alíquota na UF de fim', async () => {
    const icmsUfFim = {
      vBCUFFim: '100',
      pFCPUFFim: '0',
      pICMSUFFim: '18',
      pICMSInter: '12',
      vFCPUFFim: '0',
      vICMSUFFim: '6',
      vICMSUFIni: '0',
    };
    const v = ok(await montarCte(cte({ impostos: { icms: { CST: '41' }, icmsUfFim, vTotTrib: '1' } }), opcoes()));
    expect(v.infCte.imp).toMatchObject({ vTotTrib: '1.00', ICMSUFFim: { vICMSUFFim: '6.00', vICMSUFIni: '0.00' } });
  });
});

describe('montarCte: regras do MOC', () => {
  const sem = (...campos: (keyof DadosCte)[]): DadosCte => {
    const c = { ...cte() };
    for (const k of campos) delete (c as Partial<DadosCte>)[k];
    return c;
  };
  const emitente = (extra: object): DadosCte => cte({ emitente: { ...cte().emitente, ...extra } as never });
  const emUf = (UF: string, cMun: string): object => ({ ...CUIABA, UF, cMun });

  const casos: readonly (readonly [nome: string, entrada: DadosCte, esperado: readonly string[]])[] = [
    ['CFOP fora da relação (G049)', cte({ CFOP: '6102' }), ['CFOP 676']],
    ['CFOP interno em prestação interestadual (G050)', cte({ CFOP: '5352' }), ['CFOP 519']],
    [
      'início fora da UF do emitente sem 6932 (G051)',
      cte({ inicio: { cMun: '5002704', xMun: 'CAMPO GRANDE', UF: 'MS' } }),
      ['CFOP 524'],
    ],
    ['6932 com início na UF do emitente (G052)', cte({ CFOP: '6932' }), ['CFOP 908']],
    ['série reservada (G006)', cte({ serie: 895 }), ['serie 670']],
    ['série fora da faixa', cte({ serie: 1000 }), ['serie serie_invalida']],
    ['número zero', cte({ nCT: 0 }), ['nCT campo_invalido']],
    ['emitente CPF fora da série própria', emitente({ CNPJ: undefined, CPF: CPF_2 }), ['serie serie_invalida']],
    ['CNPJ do emitente (G104)', emitente({ CNPJ: '11222333000182' }), ['emitente.CNPJ 207']],
    ['IE do emitente vazia (G105)', emitente({ IE: '' }), ['emitente.IE 229']],
    ['IE do emitente (G106)', emitente({ IE: '00130000018' }), ['emitente.IE 209']],
    ['município do emitente (G112)', emitente({ endereco: emUf('MT', '3550308') }), ['emitente.endereco.cMun 712']],
    ['remetente ausente (G053)', sem('remetente'), ['remetente 469']],
    [
      'destinatário ausente, e ele é o tomador (G054, G021)',
      sem('destinatario'),
      ['destinatario 470', 'tomador.papel 463'],
    ],
    [
      'tomador expedidor ausente (G019)',
      cte({ tomador: { papel: 'expedidor', indIEToma: '9' } }),
      ['tomador.papel 461'],
    ],
    [
      'tomador recebedor ausente (G020)',
      cte({ tomador: { papel: 'recebedor', indIEToma: '9' } }),
      ['tomador.papel 462'],
    ],
    [
      'tomador contribuinte sem IE (G022)',
      cte({ expedidor: outraPessoa(), tomador: { papel: 'expedidor', indIEToma: '1' } }),
      ['expedidor.IE 481'],
    ],
    [
      'tomador isento com IE, em UF que recusa (G023, G024)',
      cte({ tomador: { papel: 'destinatario', indIEToma: '2' } }),
      ['destinatario.IE 482', 'tomador.indIEToma 617'],
    ],
    ['CPF do remetente (G115)', cte({ remetente: remetente({ CPF: '11144477734' }) }), ['remetente.CPF 416']],
    ['IE do remetente (G118)', cte({ remetente: remetente({ IE: '00130000018' }) }), ['remetente.IE 419']],
    [
      'município do destinatário (G124)',
      cte({ destinatario: destinatario({ endereco: { ...SAO_PAULO, cMun: '5103403' } }) }),
      ['destinatario.endereco.cMun 424'],
    ],
    ['CPF do expedidor (G133)', cte({ expedidor: outraPessoa({ CPF: '52998224724' }) }), ['expedidor.CPF 429']],
    [
      'município do recebedor (G142)',
      cte({ recebedor: outraPessoa({ endereco: { ...CUIABA, cMun: '3550308' } }) }),
      ['recebedor.endereco.cMun 439'],
    ],
    [
      'Suframa fora da área (G131)',
      cte({ destinatario: destinatario({ ISUF: '123456789' }) }),
      ['destinatario.ISUF 251'],
    ],
    [
      'dígito da inscrição na Suframa (G130)',
      cte({ destinatario: destinatario({ ISUF: '123456788' }) }),
      ['destinatario.ISUF 235', 'destinatario.ISUF 251'],
    ],
    [
      'tomador de fora que já está no CT-e (G156)',
      cte({ tomador: { outro: destinatario(), indIEToma: '1' } }),
      ['tomador.outro 799'],
    ],
    [
      'município de início (G180)',
      cte({ inicio: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'MT' } }),
      ['inicio.cMun 456'],
    ],
    ['município de fim (G182)', cte({ fim: { cMun: '5103403', xMun: 'CUIABA', UF: 'SP' } }), ['fim.cMun 414']],
    ['município de envio (G178)', cte({ envio: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'MT' } }), ['envio.cMun 493']],
    [
      'valor a receber maior que o da prestação (G048)',
      cte({ prestacao: { vTPrest: '100', vRec: '100.01' } }),
      ['prestacao.vRec 531'],
    ],
    ['prestação sem valor', cte({ prestacao: {} }), ['prestacao.vTPrest campo_obrigatorio']],
    [
      'valor da carga ausente (G027)',
      cte({ carga: { ...cte().carga, vCarga: undefined as never } }),
      ['carga.vCarga 581'],
    ],
    [
      'carga sem quantidade',
      cte({ carga: { ...cte().carga, quantidades: [] } }),
      ['carga.quantidades campo_obrigatorio'],
    ],
    ['sem documentos (G036)', sem('documentos'), ['documentos 693']],
    [
      'NF-e repetida (G039)',
      cte({ documentos: { nfe: [{ chave: chaveDoc(1) }, { chave: chaveDoc(1) }] } }),
      ['documentos.nfe[1].chave 527'],
    ],
    [
      'chave que não é de NF-e (G040)',
      cte({ documentos: { nfe: [{ chave: chaveDoc(1, '57') }] } }),
      ['documentos.nfe[0].chave 843'],
    ],
    [
      'NF-e de sete meses antes (G040a)',
      cte({ documentos: { nfe: [{ chave: chaveDoc(1, '55', { aamm: '2605' }) }] } }),
      ['documentos.nfe[0].chave 930'],
    ],
    [
      'NFC-e em prestação interestadual (G045)',
      cte({ documentos: { outros: [{ tpDoc: '65', nDoc: '1' }] } }),
      ['documentos.outros[0].tpDoc 813'],
    ],
    [
      'mais de 2000 documentos (G045a)',
      cte({ documentos: { outros: Array.from({ length: 2001 }, () => ({ tpDoc: '00' as const })) } }),
      ['documentos.outros 601'],
    ],
    [
      'DC-e repetida (G045b)',
      cte({ documentos: { dce: [{ chave: chaveDce(1) }, { chave: chaveDce(1) }] } }),
      ['documentos.dce[1].chave 375'],
    ],
    ...(
      [
        ['de outro modelo', chaveDoc(1)],
        ['de antes de 2025', chaveDce(1, { aamm: '2412' })],
        ['de mês inválido', chaveDce(1, { aamm: '2613' })],
        ['com o número zerado', chaveDce(0)],
        ['de emissão que não existe', chaveDce(1, { tpEmis: '9' })],
        ['de tipo de emitente que não existe', chaveDce(1, { tpEmit: '5' })],
        ['de CNPJ inválido', chaveDce(1, { emitente: '11222333000180' })],
        ['de CPF em série de CNPJ', chaveDce(1, { emitente: CPF_1 })],
        ['com o dígito errado', `${chaveDce(1).slice(0, 43)}${(Number(chaveDce(1).at(-1)) + 1) % 10}`],
      ] as const
    ).map(([nome, chave]): [string, DadosCte, string[]] => [
      `chave de DC-e ${nome} (G045c)`,
      cte({ documentos: { dce: [{ chave }] } }),
      ['documentos.dce[0].chave 376'],
    ]),
    [
      'mais de 2000 DC-e (G045a)',
      cte({ documentos: { dce: Array.from({ length: 2001 }, (_, n) => ({ chave: chaveDce(n + 1) })) } }),
      ['documentos.dce 601'],
    ],
    [
      'DC-e com NF-e',
      cte({ documentos: { nfe: [{ chave: chaveDoc(1) }], dce: [{ chave: chaveDce(1) }] } as never }),
      ['documentos.dce combinacao_invalida'],
    ],
    [
      'dois tipos de documento',
      cte({ documentos: { nfe: [{ chave: chaveDoc(1) }], outros: [{ tpDoc: '00' }] } as never }),
      ['documentos.outros combinacao_invalida'],
    ],
    ['documento anterior em serviço normal (G060)', subcontratacao({ tpServ: '0' }), ['transportesAnteriores 747']],
    [
      'subcontratação sem documento anterior (G059)',
      subcontratacao({ transportesAnteriores: [] }),
      ['transportesAnteriores 521'],
    ],
    ['autorizado repetido (G195)', cte({ autXML: [{ CPF: CPF_2 }, { CPF: CPF_2 }] }), ['autXML[1] 715']],
    ['autorizado que já é participante (G196)', cte({ autXML: [{ CPF: CPF_1 }] }), ['autXML[0] 828']],
    ['CPF do autorizado (G194)', cte({ autXML: [{ CPF: '11111111111' }] }), ['autXML[0].CPF 700']],
    ['CNPJ do autorizado (G193)', cte({ autXML: [{ CNPJ: '00000000000000' }] }), ['autXML[0].CNPJ 699']],
    ['serviço que não existe', cte({ tpServ: '5' as never }), ['tpServ campo_invalido']],
  ];
  test.each(casos)('%s', async (_nome, entrada, esperado) => {
    expect(await achados(entrada)).toEqual([...esperado]);
  });

  test('a NF-e do mês limite ainda passa, e o início fora da UF aceita 6932', async () => {
    ok(await montarCte(cte({ documentos: { nfe: [{ chave: chaveDoc(1, '55', { aamm: '2606' }) }] } }), opcoes()));
    ok(await montarCte(cte({ CFOP: '6932', inicio: { cMun: '5002704', xMun: 'CAMPO GRANDE', UF: 'MS' } }), opcoes()));
  });

  test('tomador isento em UF que aceita', async () => {
    const endereco = { ...CUIABA, cMun: '4106902', xMun: 'CURITIBA', UF: 'PR' as const };
    const e = cte({
      expedidor: outraPessoa({ IE: 'isento', endereco }),
      tomador: { papel: 'expedidor', indIEToma: '2' },
    });
    expect(ok(await montarCte(e, opcoes())).infCte.exped?.IE).toBe('ISENTO');
  });

  test('nota em papel e outros documentos, com as unidades de transporte e de carga', async () => {
    const valores = { vBC: '0', vICMS: '0', vBCST: '0', vST: '0', vProd: '100', vNF: '100' };
    const nota = {
      mod: '04' as const,
      serie: '1',
      nDoc: '7',
      dEmi: '2026-12-20',
      nCFOP: '6101',
      nPeso: '1.5',
      ...valores,
    };
    const carga = { tpUnidCarga: '1' as const, idUnidCarga: 'CONT1' };
    const transporte = { tpUnidTransp: '1' as const, idUnidTransp: 'ABC1D23', infUnidCarga: [carga] };
    const nf = { ...nota, dPrev: '2026-12-30', infUnidTransp: [transporte] };
    const v = ok(await montarCte(cte({ documentos: { nf: [nf] } }), opcoes()));
    expect(v.infCte.infCTeNorm?.infDoc as unknown).toEqual({
      infNF: [
        {
          ...nf,
          nPeso: '1.500',
          vBC: '0.00',
          vICMS: '0.00',
          vBCST: '0.00',
          vST: '0.00',
          vProd: '100.00',
          vNF: '100.00',
        },
      ],
    });
    const outros = [
      { tpDoc: '99' as const, descOutros: 'ROMANEIO', dEmi: '2026-12-20', vDocFisc: '5', infUnidCarga: [carga] },
    ];
    ok(await montarCte(cte({ documentos: { outros } }), opcoes()));
    expect(await achados(cte({ documentos: { nf: [{ ...nf, infUnidCarga: [carga] } as never] } }))).toEqual([
      'documentos.nf[0] combinacao_invalida',
    ]);
    // Correios, contingência, 14 meses antes e CPF na série da pessoa física: a NT 2025.001 não limita a idade da DC-e.
    const dce = [
      chaveDce(1, { tpEmit: '4' }),
      chaveDce(2, { tpEmis: '2', aamm: '2510' }),
      chaveDce(3, { emitente: CPF_1, serie: 920 }),
    ];
    const m = ok(await montarCte(cte({ documentos: { dce: dce.map((chave) => ({ chave })) } }), opcoes()));
    expect(m.infCte.infCTeNorm?.infDoc?.infDCe).toEqual(dce.map((chave) => ({ chave })));
    const longa = { ...nf, infUnidTransp: [{ ...transporte, idUnidTransp: 'X'.repeat(21) }] };
    expect(await achados(cte({ documentos: { nf: [longa] } }))).toEqual([
      'documentos.nf[0].infUnidTransp[0].idUnidTransp campo_invalido',
    ]);
  });

  test('subcontratação, com CT-e e papel; emitente e tomador conferidos (G061 a G065a)', async () => {
    const anterior = subcontratacao().transportesAnteriores?.[0];
    const papel = [{ tpDoc: '10' as const, serie: '1', nDoc: '9', dEmi: '2026-12-01' }];
    const v = ok(
      await montarCte(subcontratacao({ transportesAnteriores: [{ ...anterior, papel } as never] }), opcoes()),
    );
    expect(v.infCte.infCTeNorm?.docAnt?.emiDocAnt[0]?.idDocAnt).toHaveLength(2);
    const de = async (cteAnterior: string[], extra: object = {}): Promise<string[]> =>
      await achados(subcontratacao({ transportesAnteriores: [{ ...anterior, ...extra, cte: cteAnterior } as never] }));
    const chave = chaveDoc(5, '57');
    expect(await de([chave, chave])).toEqual(['transportesAnteriores[0].cte[1] 543']);
    expect(await de([chaveDoc(5)])).toEqual(['transportesAnteriores[0].cte[0] 844']);
    expect(await de([chaveDoc(5, '57', { aamm: '2605' })])).toEqual(['transportesAnteriores[0].cte[0] 931']);
    expect(await de([chave], { CNPJ: CNPJ_TERCEIRO })).toEqual([
      'transportesAnteriores[0].cte[0] 733',
      'transportesAnteriores[0] 745',
    ]);
    // CT-e anterior autorizado na SVC-SP: a chave tem tpEmis 8.
    expect(await de([chaveDoc(5, '57', { tpEmis: '8' })])).toEqual([]);
    expect(await de([])).toEqual(['transportesAnteriores[0] campo_obrigatorio']);
    expect(await de([chave], { IE: IE_MT })).toEqual(['transportesAnteriores[0] combinacao_invalida']);
  });

  test('CT-e anterior de transportador pessoa física: a chave leva 000 e o CPF', async () => {
    // O segundo CPF, com 000 na frente, também é um CNPJ válido, e a chave de modelo 57 não diz qual dos dois é.
    for (const CPF of [CPF_1, '00123456797']) {
      const pessoa = outraPessoa({ CPF, IE: IE_MT, xNome: 'TRANSPORTADOR AUTONOMO' });
      const de = async (emitente: string): Promise<string[]> =>
        await achados(
          subcontratacao({
            tomador: { indIEToma: '1', outro: pessoa },
            transportesAnteriores: [
              { CPF, xNome: 'TRANSPORTADOR AUTONOMO', cte: [chaveDoc(5, '57', { emitente, serie: 920 })] },
            ],
          }),
        );
      expect(await de(CPF)).not.toContain('transportesAnteriores[0].cte[0] 733');
      expect(await de(CPF_2)).toContain('transportesAnteriores[0].cte[0] 733');
    }
  });

  test('redespacho intermediário: expedidor e recebedor, sem documentos (G037, G055, G056)', async () => {
    const base = subcontratacao({ tpServ: '3' });
    expect(await achados(base)).toEqual(['expedidor 474', 'recebedor 475', 'documentos 694']);
    const { remetente: _r, destinatario: _d, documentos: _doc, ...resto } = base;
    const pessoa = outraPessoa();
    const v = ok(await montarCte({ ...resto, expedidor: pessoa, recebedor: pessoa }, opcoes()));
    expect([v.infCte.rem, v.infCte.infCTeNorm?.infDoc]).toEqual([undefined, undefined]);
  });
});

describe('montarCte: textos, números e datas da entrada', () => {
  test('o CFOP que falta é campo obrigatório, e não um CFOP recusado', async () => {
    const r = await montarCte(cte({ CFOP: undefined as unknown as string }), opcoes());
    expect(r.ok ? [] : r.ocorrencias).toMatchObject([{ caminho: 'CFOP', code: 'campo_obrigatorio' }]);
  });

  test('a UF inválida do emitente não vira erro de CFOP', async () => {
    const { emitente: e } = cte();
    for (const UF of ['XX', 'EX']) {
      const comUf = cte({ emitente: { ...e, endereco: { ...e.endereco, UF: UF as never } } });
      expect(await achados(comUf)).toEqual(['emitente.endereco.UF campo_invalido']);
    }
  });

  test('todo campo da tabela de textos tem elemento no infCte', async () => {
    expect(camposSemElemento(TCTe_infCte as never, CAMPOS)).toEqual([]);
  });

  test('texto fora do tipo, número com casas a mais e data que não existe', async () => {
    expect(await achados(cte({ natOp: 'X'.repeat(61) }))).toEqual(['natOp campo_invalido']);
    expect(await achados(cte({ carga: { ...cte().carga, vCarga: '1.234' } }))).toEqual([
      'carga.vCarga decimal_invalido',
    ]);
    expect(await achados(cte({ carga: { ...cte().carga, vCarga: '1,5' } }))).toEqual(['carga.vCarga decimal_invalido']);
    expect(await achados(cte({ carga: { ...cte().carga, vCarga: Number.NaN } }))).toEqual([
      'carga.vCarga decimal_invalido',
    ]);
    expect(await achados(cte({ carga: { ...cte().carga, vCarga: -1 } }))).toEqual(['carga.vCarga decimal_invalido']);
    expect(await achados(cte({ carga: { ...cte().carga, vCarga: '1'.repeat(14) } }))).toEqual([
      'carga.vCarga decimal_invalido',
    ]);
    const entrega = (dProg: string): DadosCte => cte({ complemento: { entrega: { data: { tpPer: '1', dProg } } } });
    expect(await achados(entrega('2027-02-29'))).toEqual(['complemento.entrega.data.dProg campo_invalido']);
    ok(await montarCte(entrega('2028-02-29'), opcoes()));
  });

  test('várias ocorrências saem juntas', async () => {
    expect(await achados(cte({ CFOP: '1', serie: -1, natOp: '' }))).toEqual([
      'CFOP 676',
      'serie serie_invalida',
      'natOp campo_invalido',
    ]);
  });

  test('o que só o schema recusa sai como ocorrência da montagem, sem exceção', async () => {
    const obsCont = Array.from({ length: 11 }, () => ({ xCampo: 'Campo', xTexto: 'Texto' }));
    const r = await montarCte(cte({ complemento: { obsCont } }), opcoes());
    expect(r.ok ? [] : r.ocorrencias.map((i) => [i.code, i.origem])).toEqual([['schema', 'montagem']]);
    const semUf = await montarCte(
      cte({ emitente: { ...cte().emitente, endereco: { ...CUIABA, UF: 'XX' } } as never }),
      opcoes(),
    );
    expect(semUf.ok).toBe(false);
  });

  test('nenhuma entrada torta vira exceção não tipada', async () => {
    for (const torta of [cte({ serie: 'a' }), cte({ nCT: '1.5' }), cte({ tomador: { papel: 'emitente' } as never })]) {
      try {
        expect((await montarCte(torta, opcoes())).ok).toBe(false);
      } catch (err) {
        expect(err).toBeInstanceOf(ErroSinete);
      }
    }
  });
});
