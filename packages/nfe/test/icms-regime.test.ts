/** A base do ICMS com IBS e CBS segue o regime da virada: só muda quando os dois somam no total. */
import { expect, test } from 'bun:test';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { DadosNfe, MontarNfeOpcoes, NfeMontada } from '../src/index.ts';
import { montarNfe } from '../src/index.ts';
import { DEST_CONTRIBUINTE, item, nota, opcoes } from './helpers/nota.ts';

async function montar(extra: Partial<MontarNfeOpcoes>, emissao: string, fato = emissao): Promise<NfeMontada> {
  const b = item();
  const dados = {
    ...nota({ destinatario: DEST_CONTRIBUINTE }),
    itens: [
      {
        ...b,
        produto: { ...b.produto, qCom: '1', vUnCom: '100' },
        impostos: {
          ...b.impostos,
          ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '100.00' } },
        },
      },
    ],
  } as DadosNfe;
  const tempo = contextoDeTempo({ emissao: relogioFixo(emissao), fatoGerador: relogioFixo(fato) });
  const r = await montarNfe(dados, opcoes({ ambiente: 'producao', tempo, ...extra }));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  return r.valor;
}

const JANEIRO = '2027-01-15T10:00:00-03:00';
const FEVEREIRO = '2027-02-26T10:00:00-03:00';
const MARCO = '2027-03-02T10:00:00-03:00';

test('janeiro e fevereiro: a opção e o aviso só valem no regime que soma no total', async () => {
  for (const regimeDaVirada of ['2026', 'misto', '2027', '2027-sem-soma'] as const) {
    const soma = regimeDaVirada === '2027';
    const antigo = ['2026', 'misto'].includes(regimeDaVirada) ? ['regime_fora_do_comunicado' as const] : undefined;
    const calada = await montar({ regimeDaVirada }, JANEIRO);
    const inclui = await montar({ regimeDaVirada, ibsCbsNaBaseDoIcms: true }, JANEIRO);
    expect(
      calada.avisos?.map((a) => a.code),
      regimeDaVirada,
    ).toEqual(soma ? ['icms_sem_ibs_cbs'] : antigo);
    expect(calada.infNFe.total.ICMSTot.vBC, regimeDaVirada).toBe('100.00');
    expect(inclui.infNFe.total.ICMSTot.vBC, regimeDaVirada).toBe(soma ? '110.50' : '100.00');
    expect(inclui.infNFe.total.vNFTot, regimeDaVirada).toBe(soma ? '110.50' : '100.00');
    expect(
      inclui.avisos?.map((a) => a.code),
      regimeDaVirada,
    ).toEqual(antigo);
  }
});

test('o fato gerador decide: fevereiro emitido em março fica fora, março entra', async () => {
  const opcao = { ibsCbsNaBaseDoIcms: true };
  expect((await montar(opcao, MARCO, FEVEREIRO)).infNFe.total.ICMSTot.vBC).toBe('100.00');
  expect((await montar(opcao, MARCO)).infNFe.total.ICMSTot.vBC).toBe('110.50');
  // Emitida em fevereiro para a operação de março.
  expect((await montar(opcao, FEVEREIRO, MARCO)).infNFe.total.ICMSTot.vBC).toBe('110.50');
});
