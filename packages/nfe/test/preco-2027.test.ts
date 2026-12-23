/** O exemplo do guia (`docs/guia/como-fazer/ibs-cbs.md`): item vendido por 15,00, com IBS e CBS por fora do vProd. */
import { expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { DadosNfe } from '../src/index.ts';
import { montarNfe } from '../src/index.ts';
import { item, nota, opcoes } from './helpers/nota.ts';

const EM_2027 = relogioFixo('2027-03-15T10:00:00-03:00');

function venda(modelo: '55' | '65', vUnCom: string, vBC: string): Promise<Awaited<ReturnType<typeof montarNfe>>> {
  const b = item();
  const { destinatario, ...base } = nota();
  const dados = {
    ...base,
    ...(modelo === '65' ? { modelo } : { destinatario }),
    itens: [
      {
        ...b,
        produto: { ...b.produto, qCom: '1', vUnCom },
        impostos: {
          ...b.impostos,
          icms: { CST: '00', orig: '0', pICMS: '18', vBC: '15.00' },
          ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC } },
        },
      },
    ],
    pagamento: { detPag: [{ tPag: '01', vPag: '15.00' }] },
  } as DadosNfe;
  return montarNfe(
    dados,
    opcoes({ ambiente: 'producao', tempo: contextoDeTempo({ emissao: EM_2027, fatoGerador: EM_2027 }) }),
  );
}

test('preço sem IBS e CBS: o total é o que o cliente paga, na NF-e e na NFC-e', async () => {
  for (const modelo of ['55', '65'] as const) {
    const r = await venda(modelo, '13.82', '11.12');
    if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
    const { det, total } = r.valor.infNFe;
    const i = det[0] as unknown as { vItem: string; prod: { vProd: string }; imposto: { ICMS: unknown } };
    expect([i.prod.vProd, i.vItem, total.ICMSTot.vNF, total.vNFTot]).toEqual(['13.82', '15.00', '13.82', '15.00']);
    expect(i.imposto.ICMS).toMatchObject({ ICMS00: { vBC: '15.00', vICMS: '2.70' } });
  }
});

test('preço já com IBS e CBS: a NF-e soma de novo e a NFC-e recusa o pagamento', async () => {
  // A base acompanha o preço: 15,00 menos os 2,70 do ICMS.
  const nfe = await venda('55', '15.00', '12.30');
  if (!nfe.ok) throw new Error(JSON.stringify(nfe.ocorrencias));
  expect(nfe.valor.infNFe.total.vNFTot).toBe('16.30');
  const nfce = await venda('65', '15.00', '12.30');
  expect(nfce.ok ? [] : nfce.ocorrencias.map((o) => o.code)).toEqual(['pagamento_invalido']);
});
