/** Manifestação de quem não emitiu a NFS-e, contra o simulador. Nenhum pedido sai da máquina. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { contextoDeTempo, exigirAutorizado, relogioManual } from '@sinete/core';
import type { CertificadoSintetico, NfseSim } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarNfseSim,
  redirecionarNfseParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import type { ClienteNfse, DadosDps, ManifestacaoPedido, PapelNaNfse } from '../src/index.ts';
import {
  assinarDps,
  assinarPedidoEvento,
  criarClienteNfse,
  montarDps,
  montarPedidoManifestacao,
} from '../src/index.ts';
import type { Certs } from './helpers.ts';
import { dps, EMISSAO, gerarCerts, MUNICIPIOS, OUTRO, PRESTADOR, TOMADOR } from './helpers.ts';

const relogio = relogioManual(EMISSAO);
let c: Certs;
let doTomador: CertificadoSintetico;

beforeAll(async () => {
  c = await gerarCerts();
  doTomador = await certificadoSintetico({ relogio, papel: 'titular', cnpj: TOMADOR, emissor: c.ac });
}, 60_000);

const novoSim = (): NfseSim => criarNfseSim({ relogio, assinador: c.servidor.assinador, municipios: MUNICIPIOS });

function cliente(sim: NfseSim, cert: CertificadoSintetico): ClienteNfse {
  return criarClienteNfse({
    transporte: redirecionarNfseParaSim(transporteSim(sim, { certificadoDoCliente: cert.der }), URL_BASE_SIM),
    ambiente: 'homologacao',
    relogio,
    assinador: cert.assinador,
  });
}

async function emitir(sim: NfseSim, dados: DadosDps, cert: CertificadoSintetico): Promise<string> {
  const r = await montarDps(dados, { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogio }) });
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return exigirAutorizado(await cliente(sim, cert).autorizar(await assinarDps(r.valor, cert.assinador))).chaveAcesso;
}

const confirmar = (chave: string, CNPJ: string, papel: PapelNaNfse): ManifestacaoPedido => ({
  chave,
  autor: { CNPJ },
  papel,
  manifestacao: 'confirmacao',
});
const rejeitar = (chave: string, CNPJ: string, papel: PapelNaNfse): ManifestacaoPedido => ({
  chave,
  autor: { CNPJ },
  papel,
  manifestacao: 'rejeicao',
  cMotivo: '3',
});

describe('manifestação', () => {
  test('o tomador confirma: o prestador recebe o evento e não cancela mais a nota', async () => {
    const sim = novoSim();
    const [prestador, tomador] = [cliente(sim, c.prestador), cliente(sim, doTomador)];
    const chave = await emitir(sim, dps(), c.prestador);
    const r = exigirAutorizado(await tomador.manifestar(confirmar(chave, TOMADOR, 'tomador')));
    expect(r.xml).toContain('<xDesc>Manifestação de NFS-e - Confirmação do Tomador</xDesc>');
    const fila = exigirAutorizado(await prestador.distribuicaoDFe({ ultNSU: 1 }, { interessado: { CNPJ: PRESTADOR } }));
    expect(fila.documentos).toMatchObject([
      { tipo: 'evento', tipoEvento: 'CONFIRMACAO_TOMADOR', evento: { tpEvento: '203202', chaveAcesso: chave } },
    ]);
    expect((await tomador.manifestar(confirmar(chave, TOMADOR, 'tomador'))).cStat).toBe('E1833');
    const pedido = { chave, autor: { CNPJ: PRESTADOR }, cMotivo: '1', xMotivo: 'Erro na emissão da nota' } as const;
    const cancelamento = await prestador.cancelar(pedido);
    expect(cancelamento).toMatchObject({ tipo: 'recusado', cStat: 'E0840' });
    expect(cancelamento.xMotivo).toContain('Confirmação do Tomador');
    expect((await prestador.solicitarAnaliseFiscal(pedido)).cStat).toBe('E0848');
    const substituta = dps({
      nDPS: '2',
      substituicao: { chSubstda: chave, cMotivo: '99', xMotivo: 'Erro no serviço' },
    });
    await expect(emitir(sim, substituta, c.prestador)).rejects.toThrow('E0070');
    expect(sim.inspecao.nfses()).toHaveLength(1);
  });

  test('a rejeição não cancela a nota nem impede o cancelamento, que encerra as manifestações', async () => {
    const sim = novoSim();
    const [prestador, tomador] = [cliente(sim, c.prestador), cliente(sim, doTomador)];
    const chave = await emitir(sim, dps(), c.prestador);
    exigirAutorizado(await tomador.manifestar(rejeitar(chave, TOMADOR, 'tomador')));
    expect(sim.inspecao.nfses().find((n) => n.chave === chave)?.situacao).toBe('normal');
    exigirAutorizado(
      await prestador.cancelar({ chave, autor: { CNPJ: PRESTADOR }, cMotivo: '1', xMotivo: 'Erro na emissão da nota' }),
    );
    const outra = await emitir(sim, dps({ nDPS: '2' }), c.prestador);
    exigirAutorizado(
      await prestador.cancelar({
        chave: outra,
        autor: { CNPJ: PRESTADOR },
        cMotivo: '1',
        xMotivo: 'Erro na emissão da nota',
      }),
    );
    expect((await tomador.manifestar(confirmar(outra, TOMADOR, 'tomador'))).cStat).toBe('E0861');
    expect((await tomador.manifestar(rejeitar(outra, TOMADOR, 'tomador'))).cStat).toBe('E0866');
  });

  test('só se manifesta quem está na nota, no papel informado, e não a emitiu', async () => {
    const sim = novoSim();
    const [prestador, tomador, outro] = [cliente(sim, c.prestador), cliente(sim, doTomador), cliente(sim, c.outro)];
    const chave = await emitir(sim, dps(), c.prestador);
    expect((await prestador.manifestar(confirmar(chave, PRESTADOR, 'prestador'))).cStat).toBe('E0813');
    expect((await outro.manifestar(confirmar(chave, OUTRO, 'tomador'))).cStat).toBe('E0813');
    expect((await outro.manifestar(confirmar(chave, OUTRO, 'intermediario'))).cStat).toBe('E0813');
    // Nota emitida pelo tomador: quem se manifesta é o prestador.
    const doTom = await emitir(sim, dps({ tpEmit: '2', cMotivoEmisTI: '1' }), doTomador);
    expect((await tomador.manifestar(rejeitar(doTom, TOMADOR, 'tomador'))).cStat).toBe('E0813');
    exigirAutorizado(await prestador.manifestar(rejeitar(doTom, PRESTADOR, 'prestador')));
    exigirAutorizado(await prestador.manifestar(confirmar(doTom, PRESTADOR, 'prestador')));
    const comInterm = await emitir(
      sim,
      dps({ nDPS: '3', intermediario: { CNPJ: OUTRO, xNome: 'INTERMEDIARIO SINTETICO LTDA' } }),
      c.prestador,
    );
    exigirAutorizado(await outro.manifestar(confirmar(comInterm, OUTRO, 'intermediario')));
  });

  test('motivo 9 sem descrição: exceção antes do envio, e E1949 no simulador', async () => {
    const sim = novoSim();
    const tomador = cliente(sim, doTomador);
    const chave = await emitir(sim, dps(), c.prestador);
    const base = { chave, autor: { CNPJ: TOMADOR }, papel: 'tomador', manifestacao: 'rejeicao', cMotivo: '9' } as const;
    await expect(tomador.manifestar(base)).rejects.toThrow('pedido de manifestação inválido');
    const m = montarPedidoManifestacao(
      { ...base, xMotivo: 'Descrição retirada depois' },
      { ambiente: 'homologacao', relogio },
    );
    if (!m.ok) throw new Error('pedido inválido');
    const semDescricao = { ...m.valor, xml: m.valor.xml.replace(/<xMotivo>.*<\/xMotivo>/, '') };
    const r = await tomador.registrarEvento(await assinarPedidoEvento(semDescricao, doTomador.assinador));
    expect(r.cStat).toBe('E1949');
  });
});
