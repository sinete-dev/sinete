/** Distribuição do ADN de ponta a ponta contra o simulador, em HTTPS com mTLS. Nenhum pedido sai da máquina. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import { exigirAutorizado } from '@sinete/core';
import type { SincronizacaoNfse } from '../src/index.ts';
import { sincronizarDistribuicao } from '../src/index.ts';
import type { Cenario, Certs } from './helpers.ts';
import { cenario, dps, gerarCerts, PRESTADOR, TOMADOR } from './helpers.ts';

let c: Certs;
const abertos: Cenario[] = [];

beforeAll(async () => {
  c = await gerarCerts();
}, 60_000);

afterEach(async () => {
  for (const s of abertos.splice(0)) await s.close();
});

async function novo(o?: Parameters<typeof cenario>[1]): Promise<Cenario> {
  const s = await cenario(c, o);
  abertos.push(s);
  return s;
}

const interessado = { CNPJ: TOMADOR };

describe('distribuição do ADN', () => {
  test('sincroniza a fila do tomador por procuração, com um documento ilegível no meio, e retoma do cursor', async () => {
    const procuracoes = [{ de: interessado, para: { CNPJ: PRESTADOR } }];
    const s = await novo({ sim: { distribuicao: { tamanhoDoLote: 2, procuracoes } } });
    const { chaveAcesso: chave } = exigirAutorizado(await s.client.autorizar(await s.assinar(dps())));
    s.sim.distribuir({ interessado, arquivoXml: 'H4sIAAAA' });
    const autor = { CNPJ: PRESTADOR };
    exigirAutorizado(await s.client.cancelar({ chave, autor, cMotivo: '1', xMotivo: 'Erro na emissão da nota' }));

    // O banco de quem integra: documentos e cursor gravados juntos.
    const banco = { ultNSU: '0', tipos: [] as string[] };
    const rodar = (): Promise<SincronizacaoNfse> =>
      sincronizarDistribuicao(s.client, {
        ultNSU: banco.ultNSU,
        interessado,
        aoReceber: (lote) => {
          expect(lote.tipoConsulta).toBe('Procuracao');
          banco.tipos.push(...lote.documentos.map((d) => d.tipo));
          banco.ultNSU = lote.ultNSU;
        },
      });
    s.sim.injetarFalha({ tipo: 'http', status: 429 }, { rota: 'distribuicaoDFe' });
    await expect(rodar()).rejects.toMatchObject({ code: 'resposta_invalida' });
    expect(await rodar()).toEqual({ motivo: 'fim', ultNSU: '3', lotes: 2 });
    expect(banco.tipos).toEqual(['nfse', 'outro', 'evento']);
    expect(await rodar()).toEqual({ motivo: 'fim', ultNSU: '3', lotes: 0 });

    const unico = exigirAutorizado(await s.client.distribuicaoDFe({ NSU: 3 }, { interessado }));
    expect(unico.documentos).toMatchObject([{ NSU: '3', tipo: 'evento', tipoEvento: 'CANCELAMENTO' }]);
    expect(exigirAutorizado(await s.client.distribuicaoEventos(chave)).documentos).toHaveLength(1);
  });

  test('a substituição chega como evento da nota substituída', async () => {
    const s = await novo();
    const { chaveAcesso } = exigirAutorizado(await s.client.autorizar(await s.assinar(dps())));
    const subst = { chSubstda: chaveAcesso, cMotivo: '99', xMotivo: 'Outros motivos de teste' } as const;
    exigirAutorizado(await s.client.substituir(await s.assinar(dps({ nDPS: '2', substituicao: subst }))));
    const r = exigirAutorizado(await s.client.distribuicaoDFe({ ultNSU: 1 }, { interessado: { CNPJ: PRESTADOR } }));
    expect(r.documentos).toMatchObject([
      { tipo: 'nfse' },
      { tipo: 'evento', chaveAcesso, tipoEvento: 'CANCELAMENTO_POR_SUBSTITUICAO', evento: { tpEvento: '105102' } },
    ]);
  });

  test('sem procuração é recusa, e a consulta sem interessado diz o que falta', async () => {
    const s = await novo({ sim: { distribuicao: { exigirInteressado: true } } });
    const r = await s.client.distribuicaoDFe({ ultNSU: 0 }, { interessado });
    expect(r).toMatchObject({ tipo: 'recusado', cStat: 'E2245' });
    await expect(s.client.distribuicaoDFe({ ultNSU: 0 })).rejects.toThrow('informe o CNPJ ou o CPF');
  });
});
