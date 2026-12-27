/**
 * Diferimento e crédito presumido nos quatro regimes de 01/01 a 28/02/2027, na venda e na devolução que segue a origem.
 *
 * Os valores esperados saem das regras da NT 2025.002 v1.61, com a base de 1.000,00, e não do que o pacote devolve:
 * - alíquotas: UB18-10, UB37-10 e UB56-20 (de 2026: IBS da UF 0,1%, do município 0%, CBS 0,9%; de 2027: 0,05%, 0,05% e
 *   10,4%). O `'misto'` combina as duas colunas e não soma: é a leitura do pacote (`RegimeDaVirada`), sem norma própria.
 *   O `'2027-sem-soma'` tem as de 2027, do comunicado de 23/12/2026, e não somar também é leitura do pacote;
 * - diferimento: UB23-10, UB42-10 e UB61-10 (`vDif` = base x alíquota x percentual) e UB35-10, UB54-10 e UB67-10 (o
 *   tributo é o que sobra);
 * - soma no total: VB01-10 e W60-10 (em 2025 e 2026 não somam);
 * - vigência do crédito presumido: tabela cCredPres da IT 2025.002, desde 01/01/2027, e UB122-10;
 * - devolução: alíquota da operação original (LC 214/2025, art. 17).
 *
 * O que as fontes não dizem fica sem valor fixado aqui: a base do ICMS com o tributo diferido e se a devolução repete o
 * crédito presumido da origem. Nos dois casos se confere só o aviso.
 */
import { describe, expect, test } from 'bun:test';
import type { RegimeDaVirada } from '@sinete/core';
import { relogioFixo } from '@sinete/core';
import type { ClassificacaoIbsCbs, DadosNfe, Item, ResultadoMontagemNfe } from '../../src/index.ts';
import { montarNfe } from '../../src/index.ts';
import { LOCAIS, notaRtc, opcoesRtc } from './helpers.ts';

const CHAVE_REF = '35261211222333000181550010000001231123456780';
const REGIMES = ['2026', 'misto', '2027', '2027-sem-soma'] as const;
const NA_VIRADA = ['2027-01-15', '2027-02-28'] as const;
const DEPOIS = '2027-03-02';

const DIFERIDA: ClassificacaoIbsCbs = {
  CST: '510',
  cClassTrib: '510001',
  vBC: '1000.00',
  gDif: { pDifUF: '100', pDifMun: '0', pDifCBS: '50' },
};
/** Revenda de bem usado (LC 214/2025, art. 171): crédito do IBS e da CBS. */
const REVENDA: ClassificacaoIbsCbs = {
  CST: '000',
  cClassTrib: '000001',
  vBC: '1000.00',
  gCredPresOper: {
    cCredPres: '04',
    vBCCredPres: '600.00',
    gIBSCredPres: { pCredPres: '0.10' },
    gCBSCredPres: { pCredPres: '10.40' },
    declaracaoDePagamento: true,
  },
};

function nota(c: ClassificacaoIbsCbs, origem?: RegimeDaVirada): DadosNfe {
  const base = notaRtc(LOCAIS.SP, [{ CST: '000', cClassTrib: '000001', base: '1000.00' }]);
  const it = base.itens[0] as Item;
  const produto = { ...it.produto, ...(c.gCredPresOper === undefined ? {} : { indBemMovelUsado: '1' }) };
  return {
    ...base,
    itens: [{ produto: produto as Item['produto'], impostos: { ...it.impostos, ibsCbs: { classificacao: c } } }],
    ...(origem === undefined
      ? {}
      : {
          finNFe: '4',
          tpNF: '0',
          referenciadas: [{ refNFe: CHAVE_REF }],
          origemIbsCbs: { fatoGerador: '2027-01-15', regime: origem },
        }),
  } as DadosNfe;
}

const montar = (n: DadosNfe, dia: string, regimeDaVirada: RegimeDaVirada): Promise<ResultadoMontagemNfe> =>
  montarNfe(n, {
    ...opcoesRtc(relogioFixo(`${dia}T12:00:00-03:00`)),
    ambiente: 'producao',
    regimeDaVirada,
    ibsCbsNaBaseDoIcms: true,
  });

/** A devolução da nota de 15/01 nas três datas, por emitente em cada regime. */
async function devolver(c: ClassificacaoIbsCbs, origem: RegimeDaVirada): Promise<ResultadoMontagemNfe[]> {
  const datas = [...NA_VIRADA, DEPOIS];
  const notas = await Promise.all(
    datas.flatMap((dia) => REGIMES.map((emitente) => montar(nota(c, origem), dia, emitente))),
  );
  for (const r of notas) expect(r.ok && r.valor.xml).toContain(`<NFref><refNFe>${CHAVE_REF}</refNFe></NFref>`);
  return notas;
}

function lida(r: ResultadoMontagemNfe): { grupo: Record<string, unknown>; vNFTot: unknown; avisos: string[] } {
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias, null, 1));
  const { imposto } = r.valor.infNFe.det[0] as unknown as { imposto: { IBSCBS: Record<string, unknown> } };
  return {
    grupo: imposto.IBSCBS,
    vNFTot: r.valor.infNFe.total.vNFTot,
    avisos: r.valor.avisos?.map((a) => a.code) ?? [],
  };
}

/** 100% do IBS da UF e metade da CBS diferidos, nada do município. O total soma só o que sobra, e só em 2027. */
const DIFERIDO = {
  '2026': { pUF: '0.10', difUF: '1.00', pMun: '0.00', vMun: '0.00', pCBS: '0.90', CBS: '4.50', total: '1000.00' },
  misto: { pUF: '0.05', difUF: '0.50', pMun: '0.05', vMun: '0.50', pCBS: '0.90', CBS: '4.50', total: '1000.00' },
  '2027': { pUF: '0.05', difUF: '0.50', pMun: '0.05', vMun: '0.50', pCBS: '10.40', CBS: '52.00', total: '1052.50' },
  '2027-sem-soma': {
    pUF: '0.05',
    difUF: '0.50',
    pMun: '0.05',
    vMun: '0.50',
    pCBS: '10.40',
    CBS: '52.00',
    total: '1000.00',
  },
} as const;

function conferirDiferido(r: ResultadoMontagemNfe, regime: RegimeDaVirada): void {
  const e = DIFERIDO[regime];
  const { grupo, avisos } = lida(r);
  expect(grupo.gIBSCBS).toMatchObject({
    gIBSUF: { pIBSUF: e.pUF, gDif: { pDif: '100.00', vDif: e.difUF }, vIBSUF: '0.00' },
    gIBSMun: { pIBSMun: e.pMun, gDif: { pDif: '0.00', vDif: '0.00' }, vIBSMun: e.vMun },
    gCBS: { pCBS: e.pCBS, gDif: { pDif: '50.00', vDif: e.CBS }, vCBS: e.CBS },
  });
  expect(avisos.includes('icms_com_ibs_cbs_diferido')).toBe(regime === '2027');
}

describe('diferimento na virada', () => {
  for (const regime of REGIMES) {
    test(`venda em janeiro e fevereiro, regime '${regime}': alíquotas do regime, e soma no total só no '2027'`, async () => {
      for (const dia of NA_VIRADA) {
        const r = await montar(nota(DIFERIDA), dia, regime);
        conferirDiferido(r, regime);
        expect(lida(r).vNFTot).toBe(DIFERIDO[regime].total);
      }
    });

    test(`devolução em janeiro, fevereiro e março, origem '${regime}': alíquotas da origem, com emitente em qualquer regime`, async () => {
      for (const r of await devolver(DIFERIDA, regime)) conferirDiferido(r, regime);
    });
  }

  test('venda em março: os quatro regimes dão o resultado de 2027', async () => {
    for (const regime of REGIMES) {
      const r = await montar(nota(DIFERIDA), DEPOIS, regime);
      conferirDiferido(r, '2027');
      expect(lida(r).vNFTot).toBe(DIFERIDO['2027'].total);
    }
  });
});

describe('crédito presumido na virada', () => {
  /** 600,00 x 0,1% e x 10,4%. Só o do IBS sai do tributo (1,00 - 0,60). */
  const conferirCredito = (r: ResultadoMontagemNfe, soma = true): void => {
    const { grupo, vNFTot, avisos } = lida(r);
    expect(grupo).toMatchObject({
      gIBSCBS: { vIBS: '0.40', gCBS: { pCBS: '10.40', vCBS: '104.00' } },
      gCredPresOper: { gIBSCredPres: { vCredPres: '0.60' }, gCBSCredPres: { vCredPres: '62.40' } },
    });
    expect(vNFTot).toBe(soma ? '1104.40' : '1000.00');
    expect(avisos.includes('icms_com_ibs_deduzido')).toBe(soma);
  };

  test('venda em janeiro e fevereiro: só os regimes com a CBS de 2027 têm o crédito em vigor', async () => {
    for (const dia of NA_VIRADA) {
      conferirCredito(await montar(nota(REVENDA), dia, '2027'));
      conferirCredito(await montar(nota(REVENDA), dia, '2027-sem-soma'), false);
      for (const regime of ['2026', 'misto'] as const) {
        const r = await montar(nota(REVENDA), dia, regime);
        expect(r.ok ? [] : r.ocorrencias.map((o) => o.mensagem)).toEqual([
          expect.stringMatching(new RegExp(`^cCredPres 4 fora de vigência .*em ${dia}`)),
        ]);
      }
    }
  });

  test('venda em março: os quatro regimes dão o resultado de 2027', async () => {
    for (const regime of REGIMES) conferirCredito(await montar(nota(REVENDA), DEPOIS, regime));
  });

  test("devolução em janeiro, fevereiro e março, origem '2027': alíquotas da origem, e aviso para conferir o crédito", async () => {
    for (const r of await devolver(REVENDA, '2027')) {
      const { grupo, avisos } = lida(r);
      expect(grupo.gIBSCBS).toMatchObject({
        gIBSUF: { pIBSUF: '0.05' },
        gIBSMun: { pIBSMun: '0.05' },
        gCBS: { pCBS: '10.40', vCBS: '104.00' },
      });
      expect(avisos).toContain('credito_presumido_a_conferir');
    }
  });
});
