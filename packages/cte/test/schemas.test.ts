/**
 * Módulos gerados do CT-e: proveniência, ida e volta do XML, ligação do infModal e do detEvento, e o veredito
 * comparado com o `xmllint` (libxml2) sobre os XSD oficiais, quando ele está instalado. A igualdade da saída com a do
 * gerador é conferida pelo teste do `@sinete/schemas`, que roda o `--check` de todos os módulos.
 */
import { describe, expect, test } from 'bun:test';
import path from 'node:path';
import type { DescricaoModuloSchema, ElementoRaiz } from '@sinete/schemas';
import { decodificarXml, serializarRaiz, validarRaiz } from '@sinete/schemas';
import * as cte from '../src/schemas/4.00.ts';
import * as eventos from '../src/schemas/eventos/4.00.ts';
import * as os from '../src/schemas/os/4.00.ts';
import * as servicos from '../src/schemas/servicos/4.00.ts';
import * as simplificado from '../src/schemas/simplificado/4.00.ts';
import { CHAVE, CTE, cteOsXml, cteSimpXml, cteXml, eventoXml, modalOs, RODO, RODO_OS } from './helpers/xml.ts';

const pl = path.resolve(import.meta.dir, '../../../tools/xsd-codegen/xsd/cte/PL_CTe_400_NT2026.005_RTC_SN_1.01');
const temXmllint = Bun.which('xmllint') !== null;

function xmllint(xsd: string, xml: string): boolean {
  const r = Bun.spawnSync(['xmllint', '--noout', '--nonet', '--schema', path.join(pl, xsd), '-'], {
    stdin: new TextEncoder().encode(xml),
  });
  // 0 é válido, 3 e 4 são documento inválido; qualquer outro código é problema do schema ou do comando.
  if (![0, 3, 4].includes(r.exitCode)) throw new Error(`xmllint saiu com ${r.exitCode}: ${r.stderr.toString()}`);
  return r.exitCode === 0;
}

const codigos = (raiz: ElementoRaiz<unknown>, xml: string): string[] => validarRaiz(raiz, xml).map((o) => o.code);
const noNs = (xml: string): string => xml.replace(/^<(\w+)/, `<$1 xmlns="${CTE}"`);

const MODAIS: readonly { modal: string; arquivo: string; xml: string }[] = [
  { modal: '01', arquivo: 'cteModalRodoviario_v4.00.xsd', xml: RODO },
  {
    modal: '02',
    arquivo: 'cteModalAereo_v4.00.xsd',
    xml: '<aereo><dPrevAereo>2026-12-24</dPrevAereo><natCarga><xDime>0010X0010X0010</xDime></natCarga><tarifa><CL>M</CL><vTar>10.00</vTar></tarifa></aereo>',
  },
  {
    modal: '03',
    arquivo: 'cteModalAquaviario_v4.00.xsd',
    xml: '<aquav><vPrest>100.00</vPrest><vAFRMM>8.00</vAFRMM><xNavio>NAVIO SINTETICO</xNavio><direc>S</direc><irin>PPAB</irin></aquav>',
  },
  {
    modal: '05',
    arquivo: 'cteModalDutoviario_v4.00.xsd',
    xml: '<duto><dIni>2026-12-01</dIni><dFim>2026-12-31</dFim></duto>',
  },
  {
    modal: '06',
    arquivo: 'cteMultiModal_v4.00.xsd',
    xml: '<multimodal><COTM>1</COTM><indNegociavel>0</indNegociavel></multimodal>',
  },
];

const EVENTOS: readonly { tp: string; arquivo: string; xml: string }[] = [
  {
    tp: '110111',
    arquivo: 'evCancCTe_v4.00.xsd',
    xml: '<evCancCTe><descEvento>Cancelamento</descEvento><nProt>135260000000001</nProt><xJust>JUSTIFICATIVA SINTETICA</xJust></evCancCTe>',
  },
  {
    tp: '110180',
    arquivo: 'evCECTe_v4.00.xsd',
    xml: '<evCECTe><descEvento>Comprovante de Entrega do CT-e</descEvento><nProt>135260000000001</nProt><dhEntrega>2026-12-23T10:00:00-03:00</dhEntrega><nDoc>00</nDoc><xNome>RECEBEDOR SINTETICO</xNome><hashEntrega>AQEBAQEBAQEBAQEBAQEBAQEBAQE=</hashEntrega><dhHashEntrega>2026-12-23T10:00:00-03:00</dhHashEntrega></evCECTe>',
  },
  {
    tp: '610110',
    arquivo: 'evPrestDesacordo_v4.00.xsd',
    xml: '<evPrestDesacordo><descEvento>Prestação do Serviço em Desacordo</descEvento><indDesacordoOper>1</indDesacordoOper><xObs>OBSERVACAO SINTETICA</xObs></evPrestDesacordo>',
  },
];

describe('schemas do CT-e 4.00', () => {
  test('todo subpath de schema do package.json tem módulo com proveniência', async () => {
    const pkg = (await Bun.file(path.join(import.meta.dir, '../package.json')).json()) as {
      private?: boolean;
      exports: Record<string, unknown>;
    };
    // Publicar é decisão à parte (ADR 0017).
    expect(pkg.private).toBe(true);
    const modulos: Record<string, { schema: DescricaoModuloSchema }> = {
      './schemas/4.00': cte,
      './schemas/simplificado/4.00': simplificado,
      './schemas/os/4.00': os,
      './schemas/eventos/4.00': eventos,
      './schemas/servicos/4.00': servicos,
    };
    expect(Object.keys(pkg.exports).filter((k) => k.startsWith('./schemas/'))).toEqual(Object.keys(modulos));
    for (const [k, m] of Object.entries(modulos)) {
      expect(m.schema.subpath).toBe(k.replace('./schemas/', 'cte/'));
      expect(m.schema.documento).toBe('cte');
      expect(m.schema.fontes[0]?.sha256).toBe('e2a29a7123e4eaf45b0409a1b6b6a74463579e646a78665eaccf0443dfd3a21e');
    }
  });

  test('CT-e completo: válido, e volta byte a byte depois de decodificado', () => {
    const xml = cteXml();
    expect(validarRaiz(cte.CTeElement, xml)).toEqual([]);
    const d = decodificarXml(cte.CTeElement, xml);
    expect(d.ocorrencias).toEqual([]);
    expect(d.valor.infCte.infCTeNorm?.infModal.rodo?.RNTRC).toBe('12345678');
    expect(serializarRaiz(cte.CTeElement, d.valor)).toBe(xml);
  });

  for (const m of MODAIS) {
    test(`infModal ligado ao modal ${m.modal}`, () => {
      expect(validarRaiz(cte.CTeElement, cteXml(m.xml, m.modal))).toEqual([]);
      const vazio = `${/^<\w+/.exec(m.xml)?.[0]}/>`;
      expect(codigos(cte.CTeElement, cteXml(vazio, m.modal))).toContain('modelo_de_conteudo');
    });
  }

  test('infModal vazio, com dois modais ou desconhecido é recusado', () => {
    for (const x of ['', RODO + RODO]) expect(codigos(cte.CTeElement, cteXml(x))).toContain('modelo_de_conteudo');
    expect(codigos(cte.CTeElement, cteXml('<outro/>'))).toContain('elemento_desconhecido');
  });

  test('CNPJ e chave alfanuméricos passam', () => {
    const chave = '35261200AB12CD34EF00570010000000011000000010';
    const xml = cteXml().replaceAll(CHAVE, chave).replace('<emit><CNPJ>00000000000000', '<emit><CNPJ>00AB12CD34EF00');
    expect(validarRaiz(cte.CTeElement, xml)).toEqual([]);
  });

  test('CT-e Simplificado: válido, volta byte a byte, e só aceita três modais', () => {
    const raiz = simplificado.CTeSimpElement;
    for (const m of MODAIS.filter((x) => ['01', '02', '03'].includes(x.modal))) {
      const xml = cteSimpXml(m.xml, m.modal);
      expect(validarRaiz(raiz, xml)).toEqual([]);
      expect(serializarRaiz(raiz, decodificarXml(raiz, xml).valor)).toBe(xml);
    }
    expect(codigos(raiz, cteSimpXml(MODAIS.at(-1)?.xml, '01'))).toContain('elemento_desconhecido');
    expect(codigos(raiz, cteSimpXml(RODO, '06'))).toContain('enumeracao');
  });

  test('CT-e OS: válido, volta byte a byte, e só liga o rodoviário dele', () => {
    const raiz = os.CTeOSElement;
    for (const xml of [cteOsXml(), cteOsXml('')]) {
      expect(validarRaiz(raiz, xml)).toEqual([]);
      expect(serializarRaiz(raiz, decodificarXml(raiz, xml).valor)).toBe(xml);
    }
    expect(codigos(raiz, cteOsXml(modalOs(RODO)))).toContain('elemento_desconhecido');
    expect(codigos(raiz, cteOsXml().replace('<tpServ>6<', '<tpServ>0<'))).toContain('enumeracao');
  });

  for (const e of EVENTOS) {
    test(`detEvento ligado ao evento ${e.tp}`, () => {
      const xml = eventoXml(e.tp, e.xml);
      expect(validarRaiz(eventos.eventoCTeElement, xml)).toEqual([]);
      const d = decodificarXml(eventos.eventoCTeElement, xml);
      expect(serializarRaiz(eventos.eventoCTeElement, d.valor)).toBe(xml);
      const ruim = xml.replace(/<descEvento>[^<]*</, '<descEvento>Outro<');
      expect(codigos(eventos.eventoCTeElement, ruim)).toContain('enumeracao');
    });
  }

  test('procEventoCTe: a extensão sem acréscimos herda o TProcEvento', () => {
    const ev = eventoXml('110111', EVENTOS[0]?.xml ?? '').replace(` xmlns="${CTE}"`, '');
    const ret = `<retEventoCTe versao="4.00"><infEvento><tpAmb>2</tpAmb><verAplic>SVRS</verAplic><cOrgao>35</cOrgao><cStat>135</cStat><xMotivo>Evento registrado e vinculado a CT-e</xMotivo></infEvento></retEventoCTe>`;
    const xml = `<procEventoCTe xmlns="${CTE}" versao="4.00">${ev}${ret}</procEventoCTe>`;
    expect(validarRaiz(eventos.procEventoCTeElement, xml)).toEqual([]);
    expect(codigos(eventos.procEventoCTeElement, xml.replace(ret, ''))).toContain('modelo_de_conteudo');
    if (temXmllint) expect(xmllint('procEventoCTe_v4.00.xsd', xml)).toBe(true);
  });

  test('consultas de status e de situação, com o retorno bruto em $any', () => {
    const st = serializarRaiz(servicos.consStatServCTeElement, {
      versao: '4.00',
      tpAmb: '2',
      cUF: '35',
      xServ: 'STATUS',
    });
    expect(validarRaiz(servicos.consStatServCTeElement, st)).toEqual([]);
    const sit = serializarRaiz(servicos.consSitCTeElement, {
      versao: '4.00',
      tpAmb: '2',
      xServ: 'CONSULTAR',
      chCTe: CHAVE,
    });
    expect(validarRaiz(servicos.consSitCTeElement, sit)).toEqual([]);
    const prot = `<infProt><tpAmb>2</tpAmb><chCTe>${CHAVE}</chCTe></infProt>`;
    const ret = `<retConsSitCTe xmlns="${CTE}" versao="4.00"><tpAmb>2</tpAmb><verAplic>SP</verAplic><cStat>101</cStat><xMotivo>Cancelamento de CT-e homologado</xMotivo><cUF>35</cUF><protCTe versao="4.00">${prot}</protCTe><procEventoCTe versao="3.00"><eventoCTe versao="3.00"/></procEventoCTe></retConsSitCTe>`;
    const d = decodificarXml(servicos.retConsSitCTeElement, ret);
    expect(d.ocorrencias).toEqual([]);
    expect(d.valor.protCTe?.$any).toEqual([prot]);
    expect(d.valor.procEventoCTe?.[0]?.$any).toEqual(['<eventoCTe versao="3.00"/>']);
    if (temXmllint) {
      expect(xmllint('consStatServCTe_v4.00.xsd', st)).toBe(true);
      expect(xmllint('consSitCTe_v4.00.xsd', sit)).toBe(true);
    }
  });

  // Como a SEFAZ: o envelope contra o schema geral, e o modal ou o evento contra o dele.
  test.skipIf(!temXmllint)('mesmo veredito do xmllint no CT-e, nos modais e nos eventos', () => {
    const variantes = [
      cteXml(),
      cteXml().replace('<CFOP>5353</CFOP>', '<CFOP>4353</CFOP>'),
      cteXml().replace('<vTPrest>100.00</vTPrest>', '<vTPrest>100.0</vTPrest>'),
      cteXml().replace('<retira>1</retira>', ''),
      cteXml().replace('<CRT>3</CRT>', '<CRT>5</CRT>'),
      cteXml().replace('<toma3><toma>0</toma></toma3>', '<toma4><toma>4</toma></toma4>'),
      cteXml().replace('&amp;tpAmb=2', ''),
      cteXml().replace(/<ICMS>.*<\/ICMS>/, '<ICMS><ICMSSN><CST>90</CST><indSN>1</indSN></ICMSSN></ICMS>'),
    ];
    const vereditos = variantes.map((x) => xmllint('cte_v4.00.xsd', x));
    expect(variantes.map((x) => validarRaiz(cte.CTeElement, x).length === 0)).toEqual(vereditos);
    expect(vereditos).toEqual([true, false, false, false, false, false, false, true]);
    const simples = [
      cteSimpXml(),
      cteSimpXml().replace('<tpCTe>5</tpCTe>', '<tpCTe>0</tpCTe>'),
      cteSimpXml().replace(/<det nItem.*<\/det>/, ''),
      cteSimpXml().replace('<vTRec>100.00</vTRec>', ''),
    ];
    const doSimplificado = simples.map((x) => xmllint('cteSimp_v4.00.xsd', x));
    expect(simples.map((x) => validarRaiz(simplificado.CTeSimpElement, x).length === 0)).toEqual(doSimplificado);
    expect(doSimplificado).toEqual([true, false, false, false]);
    const servico = [
      cteOsXml(),
      cteOsXml(''),
      cteOsXml().replace('<mod>67<', '<mod>57<'),
      cteOsXml().replace(/<infServico>.*<\/infServico>/, ''),
      cteOsXml().replace(/<toma>.*<\/toma>/, ''),
      cteOsXml().replace(' versao="4.00"><infCte', '><infCte'),
    ];
    const doOs = servico.map((x) => xmllint('cteOS_v4.00.xsd', x));
    expect(servico.map((x) => validarRaiz(os.CTeOSElement, x).length === 0)).toEqual(doOs);
    expect(doOs).toEqual([true, true, false, false, true, false]);
    expect(xmllint('cteModalRodoviarioOS_v4.00.xsd', noNs(RODO_OS))).toBe(true);
    for (const m of MODAIS) expect([m.modal, xmllint(m.arquivo, noNs(m.xml))]).toEqual([m.modal, true]);
    for (const e of EVENTOS) {
      expect([e.tp, xmllint(e.arquivo, noNs(e.xml))]).toEqual([e.tp, true]);
      expect(xmllint('eventoCTe_v4.00.xsd', eventoXml(e.tp, e.xml))).toBe(true);
    }
  });
});
