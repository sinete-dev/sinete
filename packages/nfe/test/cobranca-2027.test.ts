/** Fatura e duplicatas quando IBS e CBS somam no total: o valor informado fica, e a nota avisa se não for o `vNFTot`. */
import { expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { Cobranca, DadosNfe, NfeMontada } from '../src/index.ts';
import { montarNfe } from '../src/index.ts';
import { DEST_CONTRIBUINTE, item, nota, opcoes } from './helpers/nota.ts';

/** Um item de 1.000,00 com 105,00 de IBS e CBS: `vNF` 1000.00 e `vNFTot` 1105.00 em março de 2027. */
async function montar(
  cobranca: Cobranca | undefined,
  quando = '2027-03-15',
  ibsCbs = true,
  vIS?: string,
): Promise<NfeMontada> {
  const b = item();
  const relogio = relogioFixo(`${quando}T10:00:00-03:00`);
  const r = await montarNfe(
    {
      ...nota({ destinatario: DEST_CONTRIBUINTE }),
      itens: [
        {
          ...b,
          produto: { ...b.produto, qCom: '1', vUnCom: '1000' },
          impostos: {
            ...b.impostos,
            ...(ibsCbs ? { ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '1000.00' } } } : {}),
            ...(vIS ? { is: { CSTIS: '000', cClassTribIS: '000001', vBCIS: '1000.00', pIS: '10.0000', vIS } } : {}),
          },
        },
      ],
      ...(cobranca ? { cobranca } : {}),
    } as DadosNfe,
    opcoes({
      ambiente: 'producao',
      tempo: contextoDeTempo({ emissao: relogio, fatoGerador: relogio }),
      ibsCbsNaBaseDoIcms: false,
    }),
  );
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

const fatura = (vOrig: string, vDesc = '0.00'): Cobranca => ({ fatura: { nFat: '1', vOrig, vDesc } });
const duplicatas = (...v: string[]): Cobranca => ({
  duplicatas: v.map((vDup, i) => ({ dVenc: `2027-0${i + 4}-15`, vDup })),
});

test('cobrança pelo vNF: a nota sai com o valor informado e avisa', async () => {
  const n = await montar(fatura('1000.00'));
  expect(n.infNFe.total.vNFTot).toBe('1105.00');
  expect(n.infNFe.cobr?.fat).toMatchObject({ vOrig: '1000.00', vLiq: '1000.00' });
  expect(n.avisos).toEqual([
    { code: 'cobranca_difere_do_total', mensagem: expect.stringMatching(/1000\.00.*1105\.00/), itens: [] },
  ]);
  expect((await montar(duplicatas('500.00', '500.00'))).avisos?.map((a) => a.code)).toEqual([
    'cobranca_difere_do_total',
  ]);
});

test('sem aviso: cobrança pelo vNFTot, com desconto na fatura, sem cobrança, sem IBS e CBS ou antes da cobrança', async () => {
  const certas = [
    fatura('1105.00'),
    fatura('1105.00', '55.00'),
    // Preço cheio com o desconto que a nota já tem: o líquido é o vNFTot.
    { ...fatura('1155.00', '50.00'), ...duplicatas('552.50', '552.50') },
    // Só o líquido, com o desconto dado sobre o total.
    { fatura: { nFat: '1', vDesc: '55.00', vLiq: '1050.00' }, ...duplicatas('1050.00') },
    duplicatas('552.50', '552.50'),
    undefined,
  ];
  for (const c of certas) expect((await montar(c)).avisos).toBeUndefined();
  expect((await montar(fatura('1000.00'), '2027-03-15', false)).avisos).toBeUndefined();
  expect((await montar(fatura('1000.00'), '2026-12-15')).avisos).toBeUndefined();
});

test('fatura pelo vNFTot e parcelas pelo vNF: o aviso traz a soma das parcelas', async () => {
  const n = await montar({ ...fatura('1105.00'), ...duplicatas('500.00', '500.00') });
  expect(n.avisos?.map((a) => a.mensagem)).toEqual([expect.stringMatching(/1000\.00.*1105\.00/)]);
});

test('em janeiro, com IBS e CBS fora do total, o IS sozinho também muda o vNFTot e avisa', async () => {
  const n = await montar(fatura('1000.00'), '2027-01-15', true, '100.00');
  expect(n.infNFe.total.vNFTot).toBe('1100.00');
  expect(n.avisos?.map((a) => a.code)).toEqual(['cobranca_difere_do_total']);
  expect((await montar(fatura('1100.00'), '2027-01-15', true, '100.00')).avisos).toBeUndefined();
});
