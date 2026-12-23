/** EPEC (evento 110140, NT 2014.001): os dados saem da NF-e assinada, e o que a NT recusa volta antes de assinar. */
import { describe, expect, test } from 'bun:test';
import { ErroDeConfiguracao, relogioFixo } from '@sinete/core';
import { conferirAssinatura } from '@sinete/core/xml';
import { decodificarXml, validarRaiz } from '@sinete/schemas';
import { procEventoNFeElement } from '@sinete/schemas/nfe/evento-epec/PL_010d';
import type { DadosNfe, EpecMontado } from '../../src/index.ts';
import { assinarEpec, assinarNfe, montarEpec, montarNfe } from '../../src/index.ts';
import { DEST_CONTRIBUINTE, EMISSAO, IE_SP, nota, opcoes } from '../helpers/nota.ts';
import { CPF_EMIT, chave, nfeAssinada, testSigner } from '../services/helpers.ts';

const contingencia = {
  tpEmis: '4' as const,
  dhCont: relogioFixo('2026-09-26T09:30:00-03:00').agora(),
  xJust: 'SEFAZ da UF sem resposta e sem SVC ativada',
};

async function assinada(extra: Partial<DadosNfe> = {}): Promise<string> {
  const r = await montarNfe(nota({ contingencia, destinatario: DEST_CONTRIBUINTE, ...extra }), opcoes());
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return assinarNfe(r.valor, await testSigner());
}

const montar = (xml: string, quando = '2026-09-26T10:05:00-03:00') =>
  montarEpec(xml, { relogio: relogioFixo(quando), verAplic: 'teste 1' });

function ok(xml: string, quando?: string): EpecMontado {
  const r = montar(xml, quando);
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

function recusas(xml: string, quando?: string): unknown[] {
  const r = montar(xml, quando);
  // Os caminhos são do XML da nota, não de `DadosNfe` (ADR 0011).
  if (!r.ok) expect(r.ocorrencias.every((o) => o.origem === 'montagem')).toBe(true);
  return r.ok ? [] : r.ocorrencias.map((o) => [o.caminho, o.code, /rejeição (\d+)/.exec(o.mensagem)?.[1]]);
}

const campo = (xml: string, tag: string): string | undefined => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1];
/** Troca texto na nota assinada: a assinatura deixa de conferir, e o EPEC só lê os campos. */
const trocar = (xml: string, de: string | RegExp, para: string): string => {
  const r = xml.replace(de, para);
  if (r === xml) throw new Error(`nada trocado: ${String(de)}`);
  return r;
};

describe('montarEpec', () => {
  test('repete os dados da nota, com a chave dela, ao Ambiente Nacional', async () => {
    const nfe = await assinada();
    const e = ok(nfe);
    const chave = /Id="NFe(\d{44})"/.exec(nfe)?.[1] as string;
    expect(chave[34]).toBe('4');
    expect(e).toMatchObject({ chave, id: `ID110140${chave}01`, tpAmb: '2', dhEvento: '2026-09-26T10:05:00-03:00' });
    expect(e.xml).toBe(
      `<evento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00"><infEvento Id="${e.id}"><cOrgao>91</cOrgao><tpAmb>2</tpAmb><CNPJ>11222333000181</CNPJ><chNFe>${chave}</chNFe><dhEvento>2026-09-26T10:05:00-03:00</dhEvento><tpEvento>110140</tpEvento><nSeqEvento>1</nSeqEvento><verEvento>1.00</verEvento><detEvento versao="1.00"><descEvento>EPEC</descEvento><cOrgaoAutor>35</cOrgaoAutor><tpAutor>1</tpAutor><verAplic>teste 1</verAplic><dhEmi>${EMISSAO}</dhEmi><tpNF>1</tpNF><IE>${IE_SP}</IE><dest><UF>SP</UF><CNPJ>11444777000161</CNPJ><IE>${IE_SP}</IE><vNF>${campo(nfe, 'vNF')}</vNF><vICMS>${campo(nfe, 'vICMS')}</vICMS><vST>${campo(nfe, 'vST')}</vST></dest></detEvento></infEvento></evento>`,
    );
  });

  test('assinado, a assinatura confere e o evento passa no schema oficial', async () => {
    const e = ok(await assinada());
    const xml = await assinarEpec(e, await testSigner());
    expect(xml.startsWith(e.xml.slice(0, -'</evento>'.length))).toBe(true);
    expect((await conferirAssinatura(xml, { id: e.id, elemento: 'infEvento' })).ok).toBe(true);
    const ret =
      '<retEvento versao="1.00"><infEvento><tpAmb>2</tpAmb><verAplic>AN</verAplic><cOrgao>91</cOrgao><cStat>136</cStat><xMotivo>Evento registrado</xMotivo><dhRegEvento>2026-09-26T10:05:10-03:00</dhRegEvento></infEvento></retEvento>';
    const proc = `<procEventoNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.00">${xml}${ret}</procEventoNFe>`;
    expect(validarRaiz(procEventoNFeElement, proc)).toEqual([]);
    expect(decodificarXml(procEventoNFeElement, proc).valor.evento.infEvento.detEvento).toEqual(e.detEvento);
  });

  test('dhEvento no fuso da nota', async () => {
    const nfe = trocar(await assinada(), `<dhEmi>${EMISSAO}</dhEmi>`, '<dhEmi>2026-09-26T09:00:00-04:00</dhEmi>');
    expect(ok(nfe).dhEvento).toBe('2026-09-26T09:05:00-04:00');
  });

  test('destinatário no exterior leva idEstrangeiro, mesmo vazio', async () => {
    const nfe = trocar(
      trocar(await assinada(), '<CNPJ>11444777000161</CNPJ>', '<idEstrangeiro></idEstrangeiro>'),
      /(<enderDest>.*?)<UF>SP<\/UF>/,
      '$1<UF>EX</UF>',
    );
    expect(ok(trocar(nfe, /(<\/enderDest>.*?)<IE>\d+<\/IE>/, '$1')).xml).toContain(
      '<dest><UF>EX</UF><idEstrangeiro></idEstrangeiro><vNF>',
    );
  });
});

describe('recusas antes de assinar', () => {
  test('emissão que não é por EPEC, e NFC-e', async () => {
    const svc = await assinada({ contingencia: { ...contingencia, tpEmis: '6' } });
    expect(recusas(svc)).toEqual([['infNFe.ide.tpEmis', 'contingencia_invalida', '484']]);
    expect(recusas(await nfeAssinada(chave({ mod: '65', tpEmis: '4' })))).toEqual([
      ['infNFe.ide.mod', 'modelo_nao_suportado', undefined],
    ]);
  });

  test('PR e PB, a partir da data de cada ambiente', async () => {
    const vedada = ['infNFe.ide.cUF', 'contingencia_invalida', '121'];
    for (const cUF of ['41', '25']) {
      const hom = trocar(await nfeAssinada(chave({ cUF, tpEmis: '4' })), '<cUF>', '<tpAmb>2</tpAmb><cUF>');
      const prod = trocar(hom, '<tpAmb>2', '<tpAmb>1');
      expect(recusas(hom, '2026-09-08T23:59:59-03:00')).not.toContainEqual(vedada);
      expect(recusas(hom, '2026-09-09T00:00:00-03:00')).toContainEqual(vedada);
      expect(recusas(prod, '2026-10-04T23:59:59-03:00')).not.toContainEqual(vedada);
      expect(recusas(prod, '2026-10-05T00:00:00-03:00')).toContainEqual(vedada);
    }
    expect(recusas(await nfeAssinada(chave({ tpEmis: '4' })), '2026-12-01T10:00:00-03:00')).not.toContainEqual(vedada);
  });

  test('série fora das faixas do EPEC', async () => {
    const daSerie = async (serie: number, emitente?: string): Promise<unknown[]> =>
      recusas(await nfeAssinada(chave({ serie, tpEmis: '4', ...(emitente && { emitente }) }))).filter((o) =>
        ['serie_invalida', 'chave_invalida'].includes((o as string[])[1] as string),
      );
    const cpf = `000${CPF_EMIT}`;
    expect(await daSerie(889)).toEqual([]);
    expect(await daSerie(890)).toEqual([['infNFe.ide.serie', 'serie_invalida', '266']]);
    expect(await daSerie(970)).toEqual([['infNFe.ide.serie', 'serie_invalida', '266']]);
    expect(await daSerie(920, cpf)).toEqual([]);
    expect(await daSerie(1, cpf)).toEqual([['infNFe.Id', 'chave_invalida', undefined]]);
  });

  test('data: posterior ao evento e há mais de um dia', async () => {
    const nfe = await assinada();
    expect(recusas(nfe, '2026-09-26T09:59:59-03:00')).toEqual([['infNFe.ide.dhEmi', 'campo_invalido', '577']]);
    expect(recusas(nfe, '2026-09-27T23:59:59-03:00')).toEqual([]);
    expect(recusas(nfe, '2026-09-28T00:00:00-03:00')).toEqual([['infNFe.ide.dhEmi', 'campo_invalido', '228']]);
  });

  test('operação interestadual com idEstrangeiro', async () => {
    const nfe = trocar(
      trocar(await assinada(), '<CNPJ>11444777000161</CNPJ>', '<idEstrangeiro>AB12345</idEstrangeiro>'),
      /(<enderDest>.*?)<UF>SP<\/UF>/,
      '$1<UF>RJ</UF>',
    );
    expect(recusas(nfe)).toEqual([['infNFe.dest.idEstrangeiro', 'combinacao_invalida', '721']]);
  });

  test('sem o que o leiaute do evento exige, todas as faltas voltam juntas', async () => {
    const semIe = trocar(await assinada(), /<IE>\d+<\/IE><CRT>/, '<CRT>');
    expect(recusas(trocar(semIe, /<dest>.*<\/dest>/, ''))).toEqual([
      ['infNFe.emit.IE', 'campo_obrigatorio', undefined],
      ['infNFe.dest', 'campo_obrigatorio', undefined],
    ]);
  });

  test('texto que não é NF-e assinada é erro de configuração', () => {
    expect(() => montar('<NFe xmlns="http://www.portalfiscal.inf.br/nfe"/>')).toThrow(ErroDeConfiguracao);
  });
});
