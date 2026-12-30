/** DACTE sobre CT-e sintéticos autorizados pelo simulador: nada do XML some, e a situação sempre aparece. */
import { beforeAll, describe, expect, test } from 'bun:test';
import * as f from '../src/da/formato.ts';
import type { Documento } from '../src/da/index.ts';
import { dacte, ErroDa, gerarHtml, gerarPdf, gerarSvg } from '../src/da/index.ts';
import { quebrar } from '../src/da/tela.ts';
import type { Destinatario, EnderecoParticipante, Remetente } from '../src/index.ts';
import { CNPJ_TERCEIRO, CPF_2, chaveDoc, cte, outraPessoa, SAO_PAULO, subcontratacao } from './helpers/cte.ts';
import { casosDacte, cteProc, deProducao, LONGO, OFFLINE, semProtocolo } from './helpers/dacte.ts';
import { autorizado, certificado } from './helpers/sim.ts';

const textosDe = (d: Documento): string[] =>
  d.paginas.flatMap((p) => p.ops.flatMap((op) => (op.t === 'texto' ? [op.s] : [])));
const marcasDe = (d: Documento): string[] =>
  (d.paginas[0]?.ops ?? []).flatMap((op) => (op.t === 'texto' && op.rotacao !== undefined ? [op.s] : []));
const erroDe = (fn: () => unknown): string => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErroDa) return e.code;
    throw e;
  }
  return 'sem erro';
};
/** Troca um pedaço do XML e exige que ele exista. */
const trocar = (xml: string, de: string | RegExp, para: string): string => {
  const novo = xml.replace(de, para);
  if (novo === xml) throw new Error(`não achei ${de}`);
  return novo;
};

let simples: string;
let casos: Record<string, Documento>;
beforeAll(async () => {
  simples = deProducao(await cteProc());
  casos = await casosDacte();
}, 60_000);

describe('conteúdo', () => {
  test('o CT-e autorizado em produção cabe numa folha, com protocolo e sem marca', () => {
    const d = casos.producao as Documento;
    expect(d.paginas).toHaveLength(1);
    const chave = d.titulo.slice('DACTE '.length);
    expect(textosDe(d)).toEqual(
      expect.arrayContaining([
        'DACTE',
        'RODOVIÁRIO',
        '1/1',
        f.chave(chave),
        '151260000000001 23/12/2026 10:00:00',
        'Consulta em http://www.cte.fazenda.gov.br/portal',
        '6352 - PRESTACAO DE SERVICO DE TRANSPORTE',
        'MT - CUIABA',
        'SP - SAO PAULO',
        '00 - TRIBUTAÇÃO NORMAL ICMS',
        '4.250,50',
        '510,06',
        'FRETE PESO',
        '30.000',
        '12345678',
      ]),
    );
    expect(marcasDe(d)).toEqual([]);
    expect(d.estatisticas.cortados).toBe(0);
  });

  test('o código de barras e o QR Code têm as medidas do Anexo II', () => {
    const ops = (casos.producao as Documento).paginas[0]?.ops ?? [];
    const barras = ops.find((op) => op.t === 'barras');
    const qr = ops.find((op) => op.t === 'qr');
    if (barras?.t !== 'barras' || qr?.t !== 'qr') throw new Error('sem códigos');
    const largura = barras.larguras.reduce((a, b) => a + b, 0) * barras.modulo;
    expect(barras.h).toBeGreaterThanOrEqual(15);
    expect(barras.h).toBeLessThanOrEqual(25);
    expect(barras.modulo).toBeLessThanOrEqual(0.3);
    // As margens claras de dez módulos ficam dentro da coluna de 98 mm.
    expect(largura + 20 * barras.modulo).toBeLessThanOrEqual(98);
    expect(qr.tamanho).toBeGreaterThanOrEqual(22);
  });

  test('o que não cabe na primeira folha continua, e nada some', () => {
    const d = casos.longo as Documento;
    const textos = textosDe(d);
    const n = d.paginas.length;
    expect(n).toBeGreaterThan(2);
    for (let i = 1; i <= n; i++) expect(textos).toContain(`${i}/${n}`);
    for (let i = 1; i <= 131; i++) expect(textos).toContain(f.chave(chaveDoc(i)));
    for (let i = 1; i <= 21; i++) expect(textos).toContain(`COMPONENTE ${i}`);
    expect(textos).toContain('9BWZZZ377VT004251');
    const corrido = textos.join(' ');
    for (let i = 1; i <= 10; i++) expect(corrido).toContain(`Campo ${i}: Informacao ${i} do emissor`);
    const obs = LONGO.complemento?.xObs ?? '';
    expect(corrido.split('Texto livre').length).toBe(obs.split('Texto livre').length);
    expect(d.estatisticas.cortados).toBe(0);
    // Tudo dentro da folha, e o cabeçalho com a chave em todas.
    for (const p of d.paginas) {
      expect(p.ops.filter((op) => op.t === 'barras')).toHaveLength(1);
      for (const op of p.ops) if (op.t === 'texto') expect(op.y).toBeLessThanOrEqual(291);
    }
  });

  test('o texto que não cabe no campo sai inteiro nas observações, e os quadros não se sobrepõem', async () => {
    const longo = (n: string): string => `${n} ${'QUILOMETRO CEM DA MARGEM DIREITA '.repeat(7)}`.trim().slice(0, 250);
    const endereco = (n: string, base: EnderecoParticipante): EnderecoParticipante => ({
      ...base,
      xLgr: longo(`RODOVIA ${n}`),
      xCpl: 'GALPAO SETE, DOCA DOZE, FUNDOS',
    });
    const nome = 'WMWMWM ARMAZENS GERAIS E MOVIMENTACAO DE MERCADORIAS WMWMWM SA';
    const c = cte();
    const dados = cte({
      emitente: {
        ...c.emitente,
        endereco: {
          ...c.emitente.endereco,
          xLgr: longo('RODOVIA EMITENTE').slice(0, 60).trim(),
          xCpl: longo('GALPAO').slice(0, 60).trim(),
          xBairro: longo('DISTRITO').slice(0, 60).trim(),
        },
      },
      remetente: { ...(c.remetente as Remetente), endereco: endereco('REM', c.emitente.endereco) },
      destinatario: { ...(c.destinatario as Destinatario), endereco: endereco('DEST', SAO_PAULO) },
      expedidor: outraPessoa({ xNome: nome, endereco: endereco('EXPED', SAO_PAULO) }),
      recebedor: outraPessoa({ xNome: nome, endereco: endereco('RECEB', SAO_PAULO) }),
      complemento: { fluxo: { passagens: Array.from({ length: 30 }, (_, i) => `PATIO ${i + 1}`) } },
      documentos: {
        outros: Array.from({ length: 3 }, (_, i) => ({
          tpDoc: '99' as const,
          descOutros: `DECLARACAO ${i + 1} ${'DE TRANSPORTE DE BENS '.repeat(4)}`.trim(),
          nDoc: String(i + 1),
        })),
      },
    });
    const xml = deProducao(await cteProc(dados));
    const d = dacte(trocar(xml, /(<exped>.*?<xNome>)[^<]*/, `$1${nome}`));
    expect(d.estatisticas.cortados).toBe(0);
    const corrido = textosDe(d).join(' ');
    // As observações são o único texto em 6,5 pt fora dos títulos, e passam para a folha seguinte.
    const observacoes = d.paginas
      .flatMap((p) =>
        p.ops.flatMap((op) => (op.t === 'texto' && op.tamanho === 6.5 && op.fonte === 'Helvetica' ? [op.s] : [])),
      )
      .join(' ');
    expect(observacoes).toContain(longo('DISTRITO').slice(0, 60).trim());
    for (const n of ['REM', 'DEST', 'EXPED', 'RECEB']) expect(observacoes).toContain(longo(`RODOVIA ${n}`));
    expect(observacoes).toContain(`EXPEDIDOR: ${nome}`);
    expect(observacoes).toMatch(/PASSAGENS DO FLUXO: PATIO 1, .*PATIO 30/);
    expect(corrido.split('DE TRANSPORTE DE BENS').length).toBe(1 + 12);
    // As faixas de título ficam em ordem e separadas, e nenhuma caixa tem altura negativa.
    for (const p of d.paginas) {
      const caixas = p.ops.flatMap((op) => (op.t === 'retangulo' ? [op] : []));
      for (const op of caixas) expect(op.h).toBeGreaterThan(0);
      const faixas = caixas.filter((op) => op.preenchimento !== undefined && op.w > 190).map((op) => op.y);
      const ordenadas = [...faixas].sort((x, y) => x - y);
      for (const [i, y] of ordenadas.entries()) if (i > 0) expect(y - (ordenadas[i - 1] as number)).toBeGreaterThan(6);
    }
  });

  test('cor de veículo e nome de componente no tamanho máximo não são cortados', async () => {
    const xNome = 'GERENC. MWMWMWM';
    const xCor = 'VERMELHO METALICO PEROLADO E TETO PRETO1';
    const veiculo = { chassi: '9BWZZZ377VT004251', cCor: '1234', xCor, cMod: '123456', vUnit: '1.00', vFrete: '1.00' };
    const dados = cte({ prestacao: { componentes: [{ xNome, vComp: '4250.50' }] }, veiculosNovos: [veiculo] });
    const d = dacte(deProducao(await cteProc(dados)));
    expect(textosDe(d)).toEqual(expect.arrayContaining([xNome, `1234 - ${xCor}`]));
    expect(d.estatisticas.cortados).toBe(0);
  });

  test('expedidor e recebedor só aparecem quando existem', () => {
    expect(textosDe(casos.producao as Documento)).not.toContain('EXPEDIDOR:');
    expect(textosDe(casos.longo as Documento)).toEqual(expect.arrayContaining(['EXPEDIDOR:', 'RECEBEDOR:']));
  });

  test('subcontratação: tomador do toma4 e o CT-e anterior nos documentos', async () => {
    const textos = textosDe(dacte(deProducao(await semProtocolo(subcontratacao(), CNPJ_TERCEIRO))));
    expect(textos).toEqual(
      expect.arrayContaining(['SUBCONTRATAÇÃO', 'CT-e ANTERIOR', f.chave(chaveDoc(5, '57')), '11.222.333/0001-81']),
    );
  });

  test('as medidas da carga vão para o campo delas, em kg, e o resto para as observações', () => {
    const q = (cUnid: string, tpMed: string, qCarga: string): string =>
      `<infQ><cUnid>${cUnid}</cUnid><tpMed>${tpMed}</tpMed><qCarga>${qCarga}</qCarga></infQ>`;
    const medidas = [
      q('02', 'PESO BRUTO', '30.5000'),
      q('01', 'PESO BASE DE CALCULO', '31000.2500'),
      q('01', 'PESO AFERIDO', '30499.0000'),
      q('00', 'CUBAGEM', '12.3456'),
      q('03', 'CAIXAS', '40.0000'),
      q('03', 'PALETES', '2.0000'),
      q('04', 'LITRAGEM', '1000.0000'),
      q('01', 'PESO DECLARADO', '30000.0000'),
    ];
    const textos = textosDe(dacte(trocar(simples, /<infQ>.*<\/infQ>/, medidas.join(''))));
    expect(textos).toEqual(expect.arrayContaining(['30.500', '31.000,25', '30.499', '12,3456', '40']));
    expect(textos).toContain('Outras medidas da carga: PALETES 2 UN, LITRAGEM 1.000 L, PESO DECLARADO 30.000 KG.');
  });

  test('cada grupo do ICMS com a classificação e os valores dele', () => {
    const com = (icms: string): string[] =>
      textosDe(dacte(trocar(simples, /<ICMS>.*<\/ICMS>/, `<ICMS>${icms}</ICMS>`)));
    expect(com('<ICMS45><CST>40</CST></ICMS45>')).toContain('40 - ICMS ISENÇÃO');
    expect(com('<ICMSSN><CST>90</CST><indSN>1</indSN></ICMSSN>')).toContain('90 - SIMPLES NACIONAL');
    const st = '<vBCSTRet>1000.00</vBCSTRet><vICMSSTRet>71.23</vICMSSTRet><pICMSSTRet>7.12</pICMSSTRet>';
    expect(com(`<ICMS60><CST>60</CST>${st}</ICMS60>`)).toEqual(
      expect.arrayContaining(['60 - ICMS COBRADO POR SUBSTITUIÇÃO TRIBUTÁRIA', '1.000,00', '71,23', '7,12']),
    );
    const outra =
      '<pRedBCOutraUF>20.00</pRedBCOutraUF><vBCOutraUF>800.00</vBCOutraUF><pICMSOutraUF>12.00</pICMSOutraUF><vICMSOutraUF>96.00</vICMSOutraUF>';
    expect(com(`<ICMSOutraUF><CST>90</CST>${outra}</ICMSOutraUF>`)).toEqual(
      expect.arrayContaining(['20,00', '800,00', '96,00']),
    );
  });

  test('documentos em papel, outros, anteriores, complementado e substituído', () => {
    const doc = (interno: string, resto = ''): string[] =>
      textosDe(
        dacte(trocar(simples, /<infDoc>.*<\/infDoc>/, interno).replace('</infCTeNorm>', `${resto}</infCTeNorm>`)),
      );
    const nf = '<infDoc><infNF><mod>04</mod><serie>2</serie><nDoc>345</nDoc><dEmi>2026-12-20</dEmi></infNF></infDoc>';
    expect(doc(nf)).toEqual(expect.arrayContaining(['NF MOD. 04', '2/345', '111.444.777-35']));
    expect(doc('<infDoc><infOutros><tpDoc>00</tpDoc><nDoc>77</nDoc></infOutros></infDoc>')).toEqual(
      expect.arrayContaining(['DECLARAÇÃO', '77']),
    );
    const papel = '<idDocAntPap><tpDoc>07</tpDoc><serie>1</serie><subser>A</subser><nDoc>88</nDoc></idDocAntPap>';
    const anterior = `<docAnt><emiDocAnt><CNPJ>${CNPJ_TERCEIRO}</CNPJ><xNome>X</xNome><idDocAnt>${papel}</idDocAnt></emiDocAnt></docAnt>`;
    expect(doc(anterior)).toEqual(expect.arrayContaining(['ATRE', '1-A/88', '11.444.777/0001-61']));
    const sub = `<infCteSub><chCte>${chaveDoc(9, '57')}</chCte></infCteSub>`;
    expect(doc('<infDoc/>', sub)).toEqual(expect.arrayContaining(['CT-e SUBSTITUÍDO', f.chave(chaveDoc(9, '57'))]));
    const comp = `<infCteComp><chCTe>${chaveDoc(8, '57')}</chCTe></infCteComp>`;
    const complementar = trocar(simples, /<infCTeNorm>.*<\/infCTeNorm>/, comp);
    // Sem o infCTeNorm não há modal, só o do ide.
    expect(textosDe(dacte(complementar))).toContain('CT-e COMPLEMENTADO');
  });

  test('a chave de emitente pessoa física mostra o CPF', () => {
    const cteDele = chaveDoc(4, '57', { emitente: '00011144477735', serie: 920 });
    const sub = `<infCteSub><chCte>${cteDele}</chCte></infCteSub></infCTeNorm>`;
    expect(textosDe(dacte(trocar(simples, '</infCTeNorm>', sub)))).toEqual(
      expect.arrayContaining(['CT-e SUBSTITUÍDO', '111.444.777-35', '920/4']),
    );
    const chave = chaveDoc(3, '55', { emitente: '00011144477735', serie: 920 });
    const xml = trocar(simples, /<infDoc>.*<\/infDoc>/, `<infDoc><infNFe><chave>${chave}</chave></infNFe></infDoc>`);
    expect(textosDe(dacte(xml))).toEqual(expect.arrayContaining(['111.444.777-35', '920/3']));
    // Na Nota Fiscal Fácil, o CPF vem em qualquer série (NT 2021.002).
    const nff = chaveDoc(200120001, '55', { emitente: `000${CPF_2}`, serie: 26, tpEmis: '3' });
    const comNff = trocar(simples, /<infDoc>.*<\/infDoc>/, `<infDoc><infNFe><chave>${nff}</chave></infNFe></infDoc>`);
    expect(textosDe(dacte(comNff))).toEqual(expect.arrayContaining(['529.982.247-25', '26/200120001']));
  });

  test('IBS, CBS e total do CT-e nas observações', () => {
    const ibscbs =
      '<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>3740.44</vBC><vIBS>3.74</vIBS><gCBS><pCBS>0.9000</pCBS><vCBS>33.66</vCBS></gCBS></gIBSCBS></IBSCBS><vTotDFe>4250.50</vTotDFe></imp>';
    const xml = trocar(
      simples.replace(/<IBSCBS>.*<\/IBSCBS>/, '').replace(/<vTotDFe>.*<\/vTotDFe>/, ''),
      '</imp>',
      ibscbs,
    );
    expect(textosDe(dacte(xml))).toContain(
      'IBS/CBS CST 000 | cClassTrib 000001 | BC 3.740,44 | IBS 3,74 | CBS 33,66 | Valor total do CT-e 4.250,50.',
    );
    const comSimples = trocar(
      trocar(xml, '<vCBS>33.66</vCBS>', '<vCBS>0.00</vCBS>'),
      '</gIBSCBS></IBSCBS>',
      '</gIBSCBS><gTribSN><gCBSSN><pCBSSN>2.0000</pCBSSN><vCBSSN>85.01</vCBSSN></gCBSSN></gTribSN></IBSCBS>',
    );
    expect(textosDe(dacte(comSimples))).toContain(
      'IBS/CBS CST 000 | cClassTrib 000001 | BC 3.740,44 | IBS 3,74 | CBS 0,00 | CBS SN 85,01 | Valor total do CT-e 4.250,50.',
    );
  });

  test('CT-e globalizado, e o canhoto que sai quando não se quer', () => {
    const global = trocar(
      trocar(simples, '<cMunEnv>', '<indGlobalizado>1</indGlobalizado><cMunEnv>'),
      '</infCTeNorm>',
      '<infGlobalizado><xObs>Procedimento da resolucao</xObs></infGlobalizado></infCTeNorm>',
    );
    expect(textosDe(dacte(global))).toEqual(expect.arrayContaining(['SIM', 'Procedimento da resolucao']));
    expect(textosDe(casos.producao as Documento)).toContain('ASSINATURA / CARIMBO');
    expect(textosDe(casos.homologacao as Documento)).not.toContain('ASSINATURA / CARIMBO');
  });
});

describe('situação', () => {
  test('homologação leva o aviso do Anexo II abaixo da chave e a marca, com o protocolo no campo dele', async () => {
    // Anexo II, 2.20: na área do conteúdo variável, abaixo da chave, centralizado.
    const aviso = 'EMITIDO EM AMBIENTE DE HOMOLOGAÇÃO - SEM VALOR FISCAL';
    const canceladoEmTeste = dacte(await cteProc(), { cancelado: true });
    const semProt = dacte(await semProtocolo());
    for (const d of [casos.homologacao as Documento, canceladoEmTeste, semProt]) {
      const textos = (d.paginas[0]?.ops ?? []).flatMap((o) => (o.t === 'texto' ? [o] : []));
      const [a, ...outros] = textos.filter((o) => o.s.includes(aviso));
      const chave = textos[textos.findIndex((o) => o.s === 'CHAVE DE ACESSO') + 1];
      if (a === undefined || chave === undefined) throw new Error('sem aviso ou sem chave');
      expect(outros).toEqual([]);
      expect(a.y - chave.y).toBeGreaterThan(0);
      expect(a.y - chave.y).toBeLessThan(18);
      expect(a.x + a.w / 2).toBeCloseTo(chave.x + chave.w / 2, 1);
    }
    expect(marcasDe(casos.homologacao as Documento)).toEqual(['SEM VALOR FISCAL']);
    expect(textosDe(casos.homologacao as Documento)).toContain('151260000000001 23/12/2026 10:00:00');
    expect(textosDe(casos.producao as Documento)).not.toContain(aviso);
  });

  test('off-line leva a expressão do Ajuste SINIEF e vale antes do protocolo', async () => {
    expect(marcasDe(casos.offline as Documento)).toEqual(['CONTINGÊNCIA OFF-LINE', 'PENDENTE DE AUTORIZAÇÃO']);
    expect(textosDe(casos.offline as Documento)).toContain('EMITIDO EM CONTINGÊNCIA OFF-LINE');
    // Em homologação o aviso toma o campo do protocolo, e a expressão continua no corpo.
    const teste = dacte(await semProtocolo(cte({ contingencia: OFFLINE })));
    expect(marcasDe(teste)).toEqual(['SEM VALOR FISCAL']);
    expect(textosDe(teste).join(' ')).toContain('EMITIDO EM CONTINGÊNCIA OFF-LINE.');
  });

  test('sem protocolo fora da off-line, ou com outro cStat, não tem valor fiscal', async () => {
    const semProt = dacte(deProducao(await semProtocolo()));
    const recusado = dacte(trocar(simples, '<cStat>100</cStat>', '<cStat>999</cStat>'));
    for (const d of [semProt, recusado]) {
      expect(marcasDe(d)).toEqual(['SEM VALOR FISCAL']);
      expect(textosDe(d)).toContain('SEM PROTOCOLO DE AUTORIZAÇÃO DE USO - SEM VALOR FISCAL');
    }
  });

  test('cancelado pelo evento registrado, por true ou pelo cStat 101', async () => {
    const c = await autorizado(await certificado());
    const xml = c.sim.cte(c.chave)?.xml as string;
    const r = await c.cliente.cancelar({ chave: c.chave, nProt: c.nProt, xJust: 'Carga recusada antes da coleta' });
    if (r.tipo !== 'autorizado') throw new Error(r.xMotivo);
    const evento = r.valor.procEventoCTe;
    const [primeira, segunda] = marcasDe(dacte(xml, { cancelado: evento }));
    expect([primeira, segunda]).toEqual([
      'CANCELADO',
      `PROTOCOLO ${r.valor.nProt} ${f.dataHora(r.valor.dhRegEvento ?? '')}`,
    ]);
    expect(marcasDe(casos.cancelado as Documento)).toEqual(['CANCELADO']);
    expect(marcasDe(dacte(trocar(simples, '<cStat>100</cStat>', '<cStat>101</cStat>')))).toEqual(['CANCELADO']);
    const deOutro = dacte.bind(undefined, trocar(xml, c.chave, chaveDoc(77, '57')));
    expect(erroDe(() => deOutro({ cancelado: evento }))).toBe('evento_incompativel');
    expect(erroDe(() => dacte(xml, { cancelado: '<a/>' }))).toBe('evento_incompativel');
  });
});

describe('entrada e saída', () => {
  test('erros com o código do @sinete/da', () => {
    expect(erroDe(() => dacte('<CTe'))).toBe('xml_invalido');
    expect(erroDe(() => dacte('<nfeProc/>'))).toBe('documento_inesperado');
    expect(erroDe(() => dacte('<CTe xmlns="http://www.portalfiscal.inf.br/cte"/>'))).toBe('campo_ausente');
    expect(erroDe(() => dacte(trocar(simples, /Id="CTe[^"]+"/, 'Id="x"')))).toBe('campo_ausente');
    expect(erroDe(() => dacte(simples, { logo: new Uint8Array([1, 2, 3]) }))).toBe('imagem_invalida');
  });

  test('o logotipo entra sem distorcer, e os três renderizadores desenham', () => {
    const logo = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAAAAADRSSBWAAAAC0lEQVR4nGNgaAAAAIMAgYUJ0gYAAAAASUVORK5CYII='),
      (c) => c.charCodeAt(0),
    );
    const d = dacte(simples, { logo });
    const imagem = d.paginas[0]?.ops.find((op) => op.t === 'imagem');
    expect(imagem?.t === 'imagem' && imagem.w / imagem.h).toBeCloseTo(2);
    expect(new TextDecoder('latin1').decode(gerarPdf(d))).toStartWith('%PDF-1.');
    expect(gerarHtml(d)).toContain('DACTE');
    expect(d.paginas.map((p) => gerarSvg(p, d)).join('')).toContain('<svg');
    // A mesma entrada gera os mesmos bytes.
    expect(gerarPdf(dacte(simples, { logo }))).toEqual(gerarPdf(d));
  });

  test('formatos', () => {
    expect([f.numero('1234567.5'), f.numero('0.0050'), f.numero('10', 0), f.numero('x')]).toEqual([
      '1.234.567,50',
      '0,005',
      '10',
      'x',
    ]);
    expect([f.emKg('30.5'), f.emKg('0.0010'), f.emKg('2'), f.emKg('1.2345')].map((v) => f.numero(v, 0))).toEqual([
      '30.500',
      '1',
      '2.000',
      '1.234,5',
    ]);
    expect([f.documento('12ABC34501DE35'), f.documento('123'), f.cep('78000000'), f.cep('1')]).toEqual([
      '12.ABC.345/01DE-35',
      '123',
      '78000-000',
      '1',
    ]);
    expect([
      f.fone('6533334444'),
      f.fone('65999998888'),
      f.fone('190'),
      f.dataHora('2026-12-23'),
      f.dataHora(''),
    ]).toEqual(['(65) 3333-4444', '(65) 99999-8888', '190', '23/12/2026', '']);
    expect(quebrar('a'.repeat(100), 20, 7).join('')).toBe('a'.repeat(100));
    expect(quebrar('', 20, 7)).toEqual([]);
  });
});

describe('pagamento antecipado e multa e juros (NT 2026.004)', () => {
  test('o ICMS previsto vai para as observações, e as chaves, para os documentos', async () => {
    const chave = chaveDoc(77, '57');
    const previsto = {
      pagamentoAntecipado: { tpPagAnt: '1' },
      impostos: { icms: { vICMSPrevisto: '12.50' } },
    } as const;
    const pagamento = dacte(await semProtocolo(cte(previsto as never)));
    expect(textosDe(pagamento).join(' ')).toContain('ICMS previsto no pagamento antecipado: 12,50.');
    const depois = dacte(await semProtocolo(cte({ pagamentoAntecipado: { tpPagAnt: '3', chaves: [chave] } } as never)));
    expect(textosDe(depois)).toContain('PAGTO. ANTECIPADO');
    const multa = { multaJuros: { chave }, impostos: { icms: { CST: '41' } } } as const;
    expect(textosDe(dacte(await semProtocolo(cte(multa as never))))).toContain('CT-e MULTA E JUROS');
  });
});
