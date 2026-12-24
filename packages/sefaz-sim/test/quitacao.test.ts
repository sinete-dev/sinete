/** Evento 112110 (quitação integral) na NFeRecepcaoEvento4: NT 2026.011 v1.00, seção 2.3.3. */
import { describe, expect, test } from 'bun:test';
import { relogioManual } from '@sinete/core';
import { certificadoSintetico } from '../src/index.ts';
import type { Harness } from './helpers.ts';
import { certs, DESTINATARIO, EMITENTE, envEvento, enviNFe, evento, harness, INICIO, nfe, tags } from './helpers.ts';

const quitacao = (tpAutor: string, indQuitacao = '1'): string =>
  '<descEvento>Informação de efetivo pagamento integral para liberar crédito presumido do adquirente</descEvento>' +
  `<cOrgaoAutor>35</cOrgaoAutor><tpAutor>${tpAutor}</tpAutor><verAplic>teste</verAplic>` +
  `<indQuitacao>${indQuitacao}</indQuitacao>`;

async function autorizada(h: Harness, extra: Parameters<typeof nfe>[0]): Promise<string> {
  const x = await nfe(extra);
  expect(tags(await h.send('NFeAutorizacao', enviNFe([x.xml])), 'cStat')[1]).toBe('100');
  return x.chave;
}

async function enviar(h: Harness, p: Omit<Parameters<typeof evento>[0], 'tpEvento'>): Promise<string> {
  const r = await h.send('RecepcaoEvento', envEvento([await evento({ ...p, tpEvento: '112110' })]));
  return tags(r, 'cStat')[1] as string;
}

describe('quitação integral (112110)', () => {
  test('na saída informa o emitente, na entrada o destinatário (1347), e o autor é conferido (574 e 575)', async () => {
    const h = await harness();
    const doDestinatario = { autor: DESTINATARIO, signer: (await certs()).destinatario };
    const saida = await autorizada(h, { nNF: 1 });
    expect(await enviar(h, { chave: saida, det: quitacao('2'), ...doDestinatario })).toBe('1347');
    expect(await enviar(h, { chave: saida, det: quitacao('1'), ...doDestinatario })).toBe('574');
    expect(await enviar(h, { chave: saida, det: quitacao('2') })).toBe('575');
    expect(await enviar(h, { chave: saida, det: quitacao('1') })).toBe('135');
    const entrada = await autorizada(h, {
      nNF: 2,
      itens: [{ CFOP: '1102' }],
      trocas: [['<tpNF>1</tpNF>', '<tpNF>0</tpNF>']],
    });
    expect(await enviar(h, { chave: entrada, det: quitacao('1') })).toBe('1347');
    expect(await enviar(h, { chave: entrada, det: quitacao('2'), ...doDestinatario })).toBe('135');
  });

  test('indQuitacao diferente de 1 falha no schema, e a NFC-e é recusada (491)', async () => {
    const h = await harness();
    const chave = await autorizada(h, { nNF: 1 });
    expect(await enviar(h, { chave, det: quitacao('1', '0') })).toBe('493');
    expect(await enviar(h, { chave: (await nfe({ nNF: 9, mod: '65' })).chave, det: quitacao('1') })).toBe('491');
  });

  test('em produção, 1354 até o fim de 2027', async () => {
    // O certificado dos outros testes vale um ano e venceria antes de 2028.
    const signer = await certificadoSintetico({
      relogio: relogioManual(INICIO),
      papel: 'titular',
      cnpj: EMITENTE,
      emissor: (await certs()).ac,
      diasDeValidade: 900,
    });
    const h = await harness({ ambiente: 'producao' }, signer);
    const { chave } = await nfe({ nNF: 1 });
    const p = { chave, tpAmb: '1', det: quitacao('1'), signer };
    expect(await enviar(h, p)).toBe('1354');
    h.clock.avancar(Date.parse('2027-12-31T23:59:00-03:00') - h.clock.agora().getTime());
    expect(await enviar(h, { ...p, dhEvento: '2027-12-31T23:59:00-03:00' })).toBe('1354');
    h.clock.avancar(60_000);
    // A regra deixa passar, e a nota não existe no banco deste simulador.
    expect(await enviar(h, { ...p, dhEvento: '2028-01-01T00:00:00-03:00' })).toBe('494');
  });
});
