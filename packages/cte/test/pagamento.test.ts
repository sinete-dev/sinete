/** Pagamento antecipado (NT 2026.002, item 7) e multa e juros (NT 2026.004, item 2): a montagem e o simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type { DadosCte } from '../src/index.ts';
import { montarCte, montarCteSimplificado, rotuloDoCaminho } from '../src/index.ts';
import { CTeElement } from '../src/schemas/4.00.ts';
import { chaveDoc, cte, opcoes } from './helpers/cte.ts';
import { chaveOs, osMontado, pessoas } from './helpers/os.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, cenario, certificado, codigo, montado } from './helpers/sim.ts';
import { simplificado } from './helpers/simplificado.ts';

let c: CertificadoSintetico;
beforeAll(async () => {
  c = await certificado();
}, 60_000);

const CTE = chaveDoc(10, '57');
const OUTRA_EMPRESA = chaveDoc(10, '57', { emitente: '11444777000161' } as never);
const PREVISTO = { impostos: { icms: { vICMSPrevisto: '12.5' } } };
const ISENTO = { impostos: { icms: { CST: '41' } } };
const pago = (chaves: readonly string[]): unknown => ({ pagamentoAntecipado: { tpPagAnt: '3', chaves } });
const multa = (chave: string): object => ({ multaJuros: { chave }, ...ISENTO });
const com = (extra: unknown): DadosCte => cte(extra as never);

async function erros(extra: unknown, em?: string): Promise<string[]> {
  const r = await montarCte(com(extra), opcoes({}, em));
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1] ?? o.code}`);
}

describe('montagem', () => {
  test('o CT-e do pagamento leva o ICMS previsto no lugar da CST, e o da prestação, as chaves', async () => {
    const pagamento = await montado(com({ pagamentoAntecipado: { tpPagAnt: '1' }, ...PREVISTO }));
    expect(pagamento.xml).toContain('<tpPagAnt>1</tpPagAnt>');
    const previsto = '<gICMSPrevistoPagtoAntecip><vICMSPrevisto>12.50</vICMSPrevisto></gICMSPrevistoPagtoAntecip>';
    expect(pagamento.xml).toContain(`<ICMS>${previsto}</ICMS>`);
    const prestacao = await montado(com(pago([CTE, chaveOs(11)])));
    expect(prestacao.xml).toContain(`<gPagAntecipado><chDFePagAnt>${CTE}</chDFePagAnt>`);
    for (const m of [pagamento, prestacao, await montado(com(multa(CTE)))]) {
      expect(validarRaiz(CTeElement, await assinar(m, c))).toEqual([]);
    }
  });

  test('o Simplificado e o OS levam os mesmos grupos', async () => {
    const r = await montarCteSimplificado(simplificado(pago([CTE]) as never), opcoes());
    expect(r.ok && r.valor.xml).toContain('<tpPagAnt>3</tpPagAnt>');
    const chave = chaveOs(10);
    const os = await osMontado(
      pessoas({ multaJuros: { chave }, impostos: { icms: { CST: '41' }, federais: { vINSS: '0' } } }),
    );
    expect(os.xml).toContain(`<gMultaJuros><chCTeRef>${chave}</chCTeRef></gMultaJuros>`);
  });

  test('pagamento antecipado fora da regra', async () => {
    const chaves = 'pagamentoAntecipado.chaves';
    for (const [extra, esperado] of [
      [pago([]), [`${chaves} 1027`]],
      [{ pagamentoAntecipado: { tpPagAnt: '1', chaves: [CTE] } }, [`${chaves} 1026`]],
      [{ pagamentoAntecipado: { tpPagAnt: '2' } }, ['pagamentoAntecipado.tpPagAnt campo_invalido']],
      [pago(['1'.repeat(44)]), [`${chaves}[0] 1030`]],
      [pago([chaveDoc(10, '55')]), [`${chaves}[0] 1030`]],
      [pago([CTE, CTE]), [`${chaves}[1] 1046`]],
      [pago([OUTRA_EMPRESA]), [`${chaves}[0] 1020`]],
      [pago(Array.from({ length: 100 }, (_, n) => chaveDoc(n + 1, '57'))), [`${chaves} campo_invalido`]],
      [PREVISTO, ['impostos.icms.vICMSPrevisto 1051']],
      [{ ...(pago([CTE]) as object), ...PREVISTO }, ['impostos.icms.vICMSPrevisto 1052']],
      [
        { pagamentoAntecipado: { tpPagAnt: '1' }, impostos: { icms: { CST: '41', vICMSPrevisto: '0' } } },
        ['impostos.icms combinacao_invalida'],
      ],
    ] as const) {
      expect(await erros(extra)).toEqual(esperado as unknown as string[]);
    }
    expect(rotuloDoCaminho(`${chaves}[0]`)).toBe('Chave do pagamento antecipado 1');
  });

  test('o ICMS previsto é exigido a partir da data da NT', async () => {
    const semPrevisto = { pagamentoAntecipado: { tpPagAnt: '1' } };
    expect(await erros(semPrevisto, '2027-01-31T10:00:00-04:00')).toEqual([]);
    expect(await erros(semPrevisto, '2027-02-01T10:00:00-04:00')).toEqual(['impostos.icms.vICMSPrevisto 1053']);
  });

  test('multa e juros fora da regra', async () => {
    const chave = 'multaJuros.chave';
    for (const [extra, esperado] of [
      [{ multaJuros: { chave: CTE } }, ['impostos.icms.CST 1072']],
      [multa(chaveOs(10)), [`${chave} 1073`]],
      [multa(OUTRA_EMPRESA), [`${chave} 1078`]],
      [{ ...multa(CTE), substituicao: { chave: CTE } }, ['multaJuros 1082']],
    ] as const) {
      expect(await erros(extra)).toEqual(esperado as unknown as string[]);
    }
    expect(rotuloDoCaminho(chave)).toBe('Multa e juros, Chave de acesso');
  });
});

describe('a multa e os juros repetem uma prestação antiga', () => {
  test('a idade das chaves, a viagem já feita e a CST da cabotagem não barram', async () => {
    const antiga = { documentos: { nfe: [{ chave: chaveDoc(1, '55', { aamm: '2601' }) }] } };
    expect(await erros(antiga)).toEqual(['documentos.nfe[0].chave 930']);
    expect(await erros({ ...antiga, ...multa(CTE) })).toEqual([]);

    const cabotagem = {
      CFOP: '6352',
      aquaviario: {
        vPrest: '4250.50',
        vAFRMM: '0',
        xNavio: 'NAVIO SINTETICO',
        direc: 'N',
        irin: 'SINT123',
        tpNav: '1',
      },
      ...ISENTO,
    };
    expect(await erros(cabotagem)).toEqual(['impostos.icms.CST 759']);
    expect(await erros({ ...cabotagem, multaJuros: { chave: CTE } })).toEqual([]);

    const viagem = {
      rodoviario: {
        ...(pessoas() as unknown as { rodoviario: object }).rodoviario,
        fretamento: { tpFretamento: '1', dhViagem: relogioFixo('2026-12-10T08:00:00-04:00').agora() },
      },
      impostos: { icms: { CST: '41' }, federais: { vINSS: '0' } },
    };
    await expect(osMontado(pessoas(viagem))).rejects.toThrow('838');
    const os = await osMontado(pessoas({ ...viagem, multaJuros: { chave: chaveOs(10) } }));
    expect(os.xml).toContain('<dhViagem>2026-12-10T08:00:00-04:00</dhViagem>');
  });
});

describe('simulador', () => {
  async function enviar(
    s: Cenario,
    nCT: number,
    extra: unknown,
  ): Promise<{ readonly r: string; readonly chave: string }> {
    const m = await montado(com({ nCT, ...(extra as object) }));
    return { r: codigo(await s.cliente.autorizar(await assinar(m, c))), chave: m.chave };
  }

  test('a prestação só abate o CT-e de pagamento antecipado autorizado', async () => {
    const s = cenario(c);
    const { chave: pagamento } = await enviar(s, 1, { pagamentoAntecipado: { tpPagAnt: '1' }, ...PREVISTO });
    const { chave: comum } = await enviar(s, 2, {});
    expect((await enviar(s, 3, pago([pagamento]))).r).toBe('autorizado 100');
    expect((await enviar(s, 4, pago([comum]))).r).toBe('recusado 1039');
    expect((await enviar(s, 5, pago([CTE]))).r).toBe('recusado 1031');
    const nProt = s.sim.cte(pagamento)?.nProt as string;
    expect(codigo(await s.cliente.cancelar({ chave: pagamento, nProt, xJust: 'Pagamento devolvido ao tomador' }))).toBe(
      'autorizado 135',
    );
    expect((await enviar(s, 6, pago([pagamento]))).r).toBe('recusado 1034');
  });

  test('a multa e os juros repetem os dados do CT-e referenciado', async () => {
    const s = cenario(c);
    const { chave } = await enviar(s, 1, {});
    expect((await enviar(s, 2, multa(chave))).r).toBe('autorizado 100');
    const inexistente = await montado(com({ nCT: 3, ...multa(CTE) }));
    const r = await s.cliente.autorizar(await assinar(inexistente, c));
    expect([codigo(r), r.xMotivo.endsWith(`[chCTe: ${CTE}]`)]).toEqual(['recusado 1074', true]);
    expect((await enviar(s, 4, { ...multa(chave), tomador: { papel: 'remetente', indIEToma: '1' } })).r).toBe(
      'recusado 1079',
    );
    // A NT v1.02 riscou a igualdade do tipo do CT-e e do serviço, e pôs no lugar a do modal. O registro muda à mão.
    const registro = s.sim.cte(chave) as { xml: string };
    const { xml } = registro;
    for (const [nCT, de, para, esperado] of [
      [5, '<tpServ>0<', '<tpServ>1<', 'autorizado 100'],
      [6, '<tpCTe>0<', '<tpCTe>3<', 'autorizado 100'],
      [7, '<modal>01<', '<modal>05<', 'recusado 1083'],
    ] as const) {
      expect(xml).toContain(de);
      registro.xml = xml.replace(de, para);
      expect([para, (await enviar(s, nCT, multa(chave))).r]).toEqual([para, esperado]);
    }
    // No Simplificado a classificação está em cada prestação, e a NT manda não a conferir (1081).
    const comIbs = {
      ...multa(chave),
      impostos: { icms: { CST: '41' }, ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '1' } },
    };
    registro.xml = xml;
    expect((await enviar(s, 8, comIbs)).r).toBe('recusado 1081');
    registro.xml = xml.replace('<tpCTe>0<', '<tpCTe>5<');
    expect((await enviar(s, 9, comIbs)).r).toBe('autorizado 100');
  });
});
