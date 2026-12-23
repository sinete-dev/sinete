import { beforeAll, describe, expect, test } from 'bun:test';
import { ErroDeValidacao } from '@sinete/core';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type { ComprovanteEntregaCte, InsucessoEntregaCte, ResultadoEventoCte } from '../src/index.ts';
import { criarClienteCte, hashDaEntrega, recuperarEventoRegistrado } from '../src/index.ts';
import { procEventoCTeElement } from '../src/schemas/eventos/4.00.ts';
import { CNPJ_EMIT, CNPJ_TERCEIRO, chaveDoc, subcontratacao } from './helpers/cte.ts';
import { autorizado, cenario, certificado, codigo, ocorrencias } from './helpers/sim.ts';

let c: CertificadoSintetico;
let terceiro: CertificadoSintetico;
beforeAll(async () => {
  [c, terceiro] = await Promise.all([certificado(), certificado({ cnpj: CNPJ_TERCEIRO })]);
}, 60_000);

const AGORA = '2026-12-23T10:00:00-04:00';
const AMANHA = '2026-12-24T10:00:00-04:00';
const HASH = 'qZk+NkcGgWq6PiVxeFDCbJzQ2J0=';

const comprovante = (
  chave: string,
  nProt: string,
  extra: Partial<ComprovanteEntregaCte> = {},
): ComprovanteEntregaCte => ({
  chave,
  nProt,
  nSeqEvento: 1,
  dhEntrega: AGORA,
  nDoc: '12345',
  xNome: 'RECEBEDOR SINTETICO',
  latitude: '-15.601411',
  longitude: '-56.097892',
  hashEntrega: HASH,
  dhHashEntrega: AGORA,
  chNFe: [chaveDoc(1)],
  ...extra,
});

const insucesso = (chave: string, nProt: string, extra: Partial<InsucessoEntregaCte> = {}): InsucessoEntregaCte => ({
  chave,
  nProt,
  nSeqEvento: 1,
  dhTentativaEntrega: AGORA,
  nTentativa: 1,
  tpMotivo: '2',
  chNFe: [chaveDoc(1)],
  ...extra,
});

/** Protocolo do evento registrado, com o `procEventoCTe` conferido contra o schema. */
function protocolo(r: ResultadoEventoCte): string {
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
  return r.valor.nProt ?? '';
}

describe('comprovante de entrega', () => {
  test('só um em vigor, e com ele o CT-e não se cancela', async () => {
    const { cliente, chave, nProt } = await autorizado(c);
    const enviar = (nSeqEvento: number): Promise<ResultadoEventoCte> =>
      cliente.comprovanteEntrega(comprovante(chave, nProt, { nSeqEvento }));
    const cancelar = (nProtCE: string): Promise<ResultadoEventoCte> =>
      cliente.cancelarComprovanteEntrega({ chave, nProt, nProtCE, nSeqEvento: 1 });
    const cancelarCte = (): Promise<ResultadoEventoCte> =>
      cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });

    const nProtCE = protocolo(await enviar(1));
    expect(codigo(await enviar(2))).toBe('recusado 870');
    expect(codigo(await cancelarCte())).toBe('recusado 862');
    expect(codigo(await cancelar('1'.repeat(15)))).toBe('recusado 866');
    protocolo(await cancelar(nProtCE));
    expect(codigo(await cancelarCte())).toBe('autorizado 135');
    expect(codigo(await enviar(2))).toBe('recusado 218');
  });

  test('NF-e obrigatória no serviço normal e vedada na subcontratação', async () => {
    const normal = await autorizado(c);
    const semNfe = { chNFe: [] };
    const { chave, nProt } = normal;
    const emGrupos = {
      chNFe: [
        chaveDoc(1)
          .replace(/(\d{4})/g, '$1 ')
          .trim(),
      ],
    };
    expect(codigo(await normal.cliente.comprovanteEntrega(comprovante(chave, nProt, semNfe)))).toBe('recusado 865');
    protocolo(await normal.cliente.comprovanteEntrega(comprovante(chave, nProt, emGrupos)));
    const sub = await autorizado(terceiro, subcontratacao());
    const pedido = comprovante(sub.chave, sub.nProt);
    expect(codigo(await sub.cliente.comprovanteEntrega(pedido))).toBe('recusado 871');
    expect(codigo(await sub.cliente.comprovanteEntrega({ ...pedido, ...semNfe }))).toBe('autorizado 135');
  });

  test('data futura e protocolo de outro CT-e', async () => {
    const { cliente, chave, nProt } = await autorizado(c);
    const casos: [Partial<ComprovanteEntregaCte>, string][] = [
      [{ dhEntrega: AMANHA }, '872'],
      [{ dhHashEntrega: AMANHA }, '873'],
      [{ nProt: '1'.repeat(15) }, '222'],
    ];
    for (const [extra, cStat] of casos) {
      expect(codigo(await cliente.comprovanteEntrega(comprovante(chave, nProt, extra)))).toBe(`recusado ${cStat}`);
    }
  });

  test('a entrada errada volta por campo, antes de qualquer envio', async () => {
    const { cliente, pedidos } = cenario(c);
    const errado = comprovante(chaveDoc(1, '57'), '1'.repeat(15), {
      nSeqEvento: 1000,
      dhEntrega: '2026-12-23 10:00',
      xNome: 'A',
      latitude: '-15.6',
      hashEntrega: 'curto',
      chNFe: [chaveDoc(1), chaveDoc(2, '57'), '123'],
    });
    const campos = (await ocorrencias(cliente.comprovanteEntrega(errado))).map((o) => o.split(' ')[0]);
    expect(campos).toEqual(['nSeqEvento', 'dhEntrega', 'xNome', 'latitude', 'hashEntrega', 'chNFe[1]', 'chNFe[2]']);
    expect(pedidos).toHaveLength(0);
  });

  test('hashDaEntrega é o SHA-1 da chave com a imagem em Base64', async () => {
    const chave = chaveDoc(1, '57');
    const esperado = new Bun.CryptoHasher('sha1').update(`${chave}AQID`).digest('base64');
    expect(await hashDaEntrega(chave, new Uint8Array([1, 2, 3]))).toBe(esperado);
    const emGrupos = chave.replace(/(\d{4})/g, '$1 ').trim();
    expect(await hashDaEntrega(emGrupos, new Uint8Array([1, 2, 3]))).toBe(esperado);
    await expect(hashDaEntrega('123', new Uint8Array())).rejects.toBeInstanceOf(ErroDeValidacao);
  });
});

describe('insucesso na entrega', () => {
  test('só um em vigor, e outro depois de cancelado', async () => {
    const { cliente, chave, nProt } = await autorizado(c);
    const enviar = (nSeqEvento: number): Promise<ResultadoEventoCte> =>
      cliente.insucessoEntrega(insucesso(chave, nProt, { nSeqEvento }));
    const nProtIE = protocolo(await enviar(1));
    expect(codigo(await enviar(2))).toBe('recusado 920');
    protocolo(await cliente.cancelarInsucessoEntrega({ chave, nProt, nProtIE, nSeqEvento: 1 }));
    protocolo(await enviar(2));
    const r = await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110190', nSeqEvento: 2 });
    expect(r.registrado && r.evento.nSeqEvento).toBe('2');
  });

  test('rejeições próprias', async () => {
    const { cliente, chave, nProt } = await autorizado(c);
    const casos: [Partial<InsucessoEntregaCte>, string][] = [
      [{ dhTentativaEntrega: AMANHA }, '918'],
      [{ hashTentativaEntrega: HASH, dhHashTentativaEntrega: AMANHA }, '919'],
      [{ chNFe: [] }, '921'],
    ];
    for (const [extra, cStat] of casos) {
      expect(codigo(await cliente.insucessoEntrega(insucesso(chave, nProt, extra)))).toBe(`recusado ${cStat}`);
    }
    const sub = await autorizado(terceiro, subcontratacao());
    expect(codigo(await sub.cliente.insucessoEntrega(insucesso(sub.chave, sub.nProt)))).toBe('recusado 922');
  });

  test('o motivo 4 exige a justificativa', async () => {
    const { cliente } = cenario(c);
    const pedido = insucesso(chaveDoc(1, '57'), '1'.repeat(15), { tpMotivo: '4' });
    const zero = { ...pedido, xJustMotivo: 'Portaria fechada no feriado', nTentativa: 0 };
    expect(await ocorrencias(cliente.insucessoEntrega(zero))).toEqual(['nTentativa campo_invalido entrada']);
    expect(await ocorrencias(cliente.insucessoEntrega(pedido))).toEqual(['xJustMotivo campo_obrigatorio entrada']);
  });
});

describe('prestação em desacordo', () => {
  const xObs = 'Servico prestado em rota diferente da contratada';

  test('do tomador, com o certificado dele, em até 45 dias, e o cancelamento', async () => {
    const { sim, relogio, chave, cliente } = await autorizado(c);
    const tomador = { CNPJ: CNPJ_TERCEIRO };
    expect(sim.cte(chave)?.tomador).toEqual(tomador);
    const pedido = { chave, tomador, xObs, nSeqEvento: 1 };
    expect(codigo(await cliente.prestacaoDesacordo({ ...pedido, tomador: { CNPJ: CNPJ_EMIT } }))).toBe('recusado 755');
    const doTomador = criarClienteCte({ ...cliente.opcoes, assinador: terceiro.assinador });
    const nProtEvPrestDes = protocolo(await doTomador.prestacaoDesacordo(pedido));
    const cancelamento = { chave, tomador, nProtEvPrestDes, nSeqEvento: 1 };
    protocolo(await doTomador.cancelarPrestacaoDesacordo(cancelamento));
    expect(codigo(await doTomador.cancelarPrestacaoDesacordo({ ...cancelamento, nSeqEvento: 2 }))).toBe('recusado 866');
    relogio.avancar(46 * 86_400_000);
    expect(codigo(await doTomador.prestacaoDesacordo({ ...pedido, nSeqEvento: 2 }))).toBe('recusado 787');
  });

  test('documento do tomador e observação conferidos antes do envio', async () => {
    const { cliente } = cenario(c);
    const pedido = { chave: chaveDoc(1, '57'), tomador: { CPF: '11111111111' }, xObs: 'curta', nSeqEvento: 21 };
    const campos = (await ocorrencias(cliente.prestacaoDesacordo(pedido))).map((o) => o.split(' ')[0]);
    expect(campos).toEqual(['nSeqEvento', 'xObs', 'tomador.CPF']);
  });
});
