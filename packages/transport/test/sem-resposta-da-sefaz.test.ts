/**
 * `semRespostaDaSefaz`: a página do balanceador conta como falta de resposta, e qualquer rastro do web service, não. O
 * emissor imprime o documento off-line com base nisso, então a dúvida é sempre `false`.
 */
import { describe, expect, test } from 'bun:test';
import { envelopeSoap12, semRespostaDaSefaz } from '../src/index.ts';

const PAGINAS = {
  vazio: '',
  'só espaços': ' \r\n ',
  'texto simples': 'no healthy upstream',
  haproxy:
    '<html><body><h1>503 Service Unavailable</h1>\nNo server is available to handle this request.\n</body></html>\n',
  nginx:
    '<html>\r\n<head><title>502 Bad Gateway</title></head>\r\n<body>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>',
  iis: '\uFEFF<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">\r\n<HTML><HEAD><TITLE>Service Unavailable</TITLE></HEAD></HTML>',
  xhtml:
    '<?xml version="1.0" encoding="iso-8859-1"?>\n<!-- erro -->\n<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "x"><html xmlns="http://www.w3.org/1999/xhtml"></html>',
  'html cortado': '<html><body><h1>Service Unav',
} as const;

const RETORNO =
  '<retEnviNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>2</tpAmb><cStat>781</cStat><xMotivo>Rejeicao</xMotivo></retEnviNFe>';
const ENVELOPE = envelopeSoap12(RETORNO);

describe('semRespostaDaSefaz', () => {
  test.each(Object.entries(PAGINAS))('502, 503 e 504 com %s: falta de resposta', (_nome, corpo) => {
    for (const status of [502, 503, 504]) expect([status, semRespostaDaSefaz(status, corpo)]).toEqual([status, true]);
  });

  test.each(Object.entries(PAGINAS))('outro status com %s: não', (_nome, corpo) => {
    for (const status of [200, 400, 403, 404, 408, 429, 500, 501, 505]) {
      expect([status, semRespostaDaSefaz(status, corpo)]).toEqual([status, false]);
    }
  });

  test('o envelope e o retorno da SEFAZ, cortados em qualquer ponto: não', () => {
    for (const inteiro of [
      ENVELOPE,
      ENVELOPE.replace(/^<\?xml[^>]*\?>/, ''),
      RETORNO,
      ENVELOPE.replaceAll('soap12:', 's:'),
    ]) {
      for (let corte = 1; corte <= inteiro.length; corte++) {
        const corpo = inteiro.slice(0, corte);
        expect([corpo, semRespostaDaSefaz(503, corpo)]).toEqual([corpo, false]);
      }
    }
  });

  test('o fim de uma resposta, sem o começo: não', () => {
    // A partir do meio do valor do cStat ainda sobra o fechamento.
    for (let corte = 0; corte <= ENVELOPE.lastIndexOf('</'); corte++) {
      const corpo = ENVELOPE.slice(corte);
      expect([corpo, semRespostaDaSefaz(503, corpo)]).toEqual([corpo, false]);
    }
  });

  test('cStat dentro da página, sem fechar, com prefixo ou escapado: não', () => {
    for (const dentro of ['<cStat>781</cStat>', '<cStat>78', '<ns2:cStat>781', '&lt;cStat&gt;781', 'CSTAT 781']) {
      const corpo = `<html><body>${dentro}`;
      expect([corpo, semRespostaDaSefaz(503, corpo)]).toEqual([corpo, false]);
    }
  });

  test('marcação que não é HTML, JSON com marcação e UTF-16 lido como UTF-8: não', () => {
    for (const corpo of [
      '<erro/>',
      '<h1>x</h1>',
      '<htmlx>',
      '{"erro":"<ret>"}',
      '<\0h\0t\0m\0l\0>\0',
      'c\0S\0t\0a\0t\0',
    ]) {
      expect([corpo, semRespostaDaSefaz(503, corpo)]).toEqual([corpo, false]);
    }
  });

  test('corpo grande e defeituoso não trava a leitura', () => {
    const inicio = performance.now();
    semRespostaDaSefaz(503, `<!--${'-'.repeat(200_000)}`);
    semRespostaDaSefaz(503, `<!-- x -->${' '.repeat(200_000)}x`);
    semRespostaDaSefaz(503, '<!---->'.repeat(30_000));
    expect(performance.now() - inicio).toBeLessThan(2_000);
  });
});
