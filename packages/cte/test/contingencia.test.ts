import { beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeConfiguracao, relogioFixo } from '@sinete/core';
import { assinarXml } from '@sinete/core/xml';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type { Contingencia, DadosCte } from '../src/index.ts';
import { assinaturaQrCodeCte, comQrCode, cteTpEmisDaSvc, montarCte, qrCodeCte } from '../src/index.ts';
import { cte, EMISSAO, opcoes } from './helpers/cte.ts';
import { assinar, cenario, certificado, codigo, montado } from './helpers/sim.ts';

let c: CertificadoSintetico;
beforeAll(async () => {
  c = await certificado();
}, 60_000);

const OFFLINE: Contingencia = {
  tpEmis: '2',
  dhCont: relogioFixo(EMISSAO).agora(),
  xJust: 'Sem acesso à internet na filial',
};
const AMANHA = relogioFixo(Date.parse(EMISSAO) + 86_400_000).agora();
const INVALIDA = relogioFixo(EMISSAO).agora();
INVALIDA.setTime(Number.NaN);
const com = (contingencia: unknown): DadosCte => cte({ contingencia: contingencia as Contingencia });

async function achados(e: DadosCte): Promise<string[]> {
  const r = await montarCte(e, opcoes());
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)\)$/.exec(o.mensagem)?.[1] ?? o.code}`);
}

describe('montagem', () => {
  test('a off-line leva a entrada em contingência e o motivo; a SVC, só o tpEmis dela', async () => {
    const off = await montado(com(OFFLINE));
    expect(off.infCte.ide).toMatchObject({ tpEmis: '2', xJust: 'Sem acesso à internet na filial' });
    expect(off.infCte.ide.dhCont).toBe(off.dhEmi);
    expect(off.chave[34]).toBe('2');
    const svc = await montado(com({ tpEmis: cteTpEmisDaSvc('MT') }));
    expect(svc.chave[34]).toBe('7');
    expect(svc.infCte.ide.dhCont).toBeUndefined();
    expect((await montado()).infCte.ide.tpEmis).toBe('1');
    expect(cteTpEmisDaSvc('RS')).toBe('8');
  });

  test('o que está errado sai por campo', async () => {
    const casos: [unknown, string[]][] = [
      [{ tpEmis: '2' }, ['contingencia.dhCont 587', 'contingencia.xJust 587']],
      [{ ...OFFLINE, xJust: 'curta' }, ['contingencia.xJust campo_invalido']],
      [{ ...OFFLINE, xJust: ' Sem acesso à internet' }, ['contingencia.xJust campo_invalido']],
      [{ ...OFFLINE, dhCont: AMANHA }, ['contingencia.dhCont contingencia_invalida']],
      [{ ...OFFLINE, dhCont: INVALIDA }, ['contingencia.dhCont contingencia_invalida']],
      [{ tpEmis: '8' }, ['contingencia.tpEmis contingencia_invalida']],
      [{ tpEmis: '5' }, ['contingencia.tpEmis contingencia_invalida']],
      [{ ...OFFLINE, tpEmis: '7' }, ['contingencia.dhCont 586', 'contingencia.xJust 586']],
    ];
    for (const [entrada, esperado] of casos) expect(await achados(com(entrada))).toEqual(esperado);
  });
});

describe('QR Code', () => {
  test('o sign é da off-line, e só dela', async () => {
    const [off, normal] = [await montado(com(OFFLINE)), await montado()];
    expect(() => comQrCode(off)).toThrow(ErroDeConfiguracao);
    expect(() => comQrCode(normal, 'x')).toThrow(ErroDeConfiguracao);
    const sign = await assinaturaQrCodeCte(off.chave, c.assinador);
    expect(qrCodeCte(off.chave, '2', sign)).toBe(`${qrCodeCte(off.chave, '2')}&sign=${sign}`);
    expect(await assinar(off, c)).toContain(`&amp;sign=${sign}</qrCodCTe>`);
  });
});

describe('transmissão', () => {
  test('a off-line vai ao autorizador da UF, e fora das 168 horas é autorizada com 150', async () => {
    const { cliente, relogio, pedidos } = cenario(c);
    const [noPrazo, tarde] = [await montado(com(OFFLINE)), await montado(cte({ nCT: '2', contingencia: OFFLINE }))];
    expect(codigo(await cliente.autorizar(await assinar(noPrazo, c)))).toBe('autorizado 100');
    relogio.avancar(169 * 3_600_000);
    expect(codigo(await cliente.autorizar(await assinar(tarde, c)))).toBe('autorizado 150');
    expect(codigo(await cliente.autorizar(await assinar(await montado(cte({ nCT: '3' })), c)))).toBe('recusado 228');
    expect(new Set(pedidos.map((p) => new URL(p.url).host)).size).toBe(1);
  });

  test('sign de outra chave e sign ausente são recusados', async () => {
    const { cliente } = cenario(c);
    const [off, outro] = [await montado(com(OFFLINE)), await montado(cte({ nCT: '2', contingencia: OFFLINE }))];
    const alheio = await assinaturaQrCodeCte(outro.chave, c.assinador);
    const enviar = async (xml: string): Promise<string> =>
      codigo(await cliente.autorizar(await assinarXml(xml, { id: off.id }, c.assinador)));
    expect(await enviar(comQrCode(off, alheio))).toBe('recusado 855');
    expect(await enviar(comQrCode(off, 'x').replace('&amp;sign=x', ''))).toBe('recusado 853');
  });

  test('a SVC só autoriza enquanto a SEFAZ de origem a mantém ativa', async () => {
    const { cliente, sim } = cenario(c);
    const xml = await assinar(await montado(com({ tpEmis: '7' })), c);
    expect(codigo(await cliente.autorizar(xml))).toBe('recusado 114');
    sim.definirSvc('MT', true);
    expect(codigo(await cliente.autorizar(xml))).toBe('autorizado 100');
  });
});
