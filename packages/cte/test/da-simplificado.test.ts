/** DACTE do CT-e Simplificado: as prestações, os documentos de cada uma e os totais. */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { Documento } from '../src/da/index.ts';
import { dacte, ErroDa, gerarPdf } from '../src/da/index.ts';
import type { IbsCbs } from '../src/index.ts';
import { CNPJ_TERCEIRO, chaveDoc } from './helpers/cte.ts';
import { campo, conferirFolhas, deProducao, procDe, textosDe } from './helpers/dacte.ts';
import { AEREO, FLUXO } from './helpers/modais.ts';
import { assinar, certificado } from './helpers/sim.ts';
import type { ExtraSimplificado } from './helpers/simplificado.ts';
import { simplificado, simplificadoMontado } from './helpers/simplificado.ts';

const { prestacoes, tomador, impostos } = simplificado();
const [primeira, segunda] = prestacoes;
const desenhar = async (extra: ExtraSimplificado = {}): Promise<Documento> =>
  dacte(deProducao(await procDe(await simplificadoMontado(extra))));
const ibsCbs: IbsCbs = { CST: '000', cClassTrib: '000001', vBC: '1000.00' };

let simples: Documento;
beforeAll(async () => {
  simples = await desenhar();
});

describe('DACTE do Simplificado', () => {
  test('cabe em uma folha, com a tabela das prestações e sem os participantes que ele não tem', () => {
    conferirFolhas(simples);
    expect(simples.paginas).toHaveLength(1);
    expect(gerarPdf(simples).length).toBeGreaterThan(1000);
    const t = textosDe(simples);
    expect(campo(simples, 'TIPO DO CT-E')).toBe('SIMPLIFICADO');
    expect(campo(simples, 'INÍCIO DA PRESTAÇÃO')).toBe('MT - CUIABA');
    expect(campo(simples, 'TÉRMINO DA PRESTAÇÃO')).toBe('SP - VER AS PRESTAÇÕES');
    expect(campo(simples, 'TOMADOR DO SERVIÇO (DESTINATÁRIO):')).toStartWith('CTE EMITIDO EM AMBIENTE');
    expect(t).not.toContain('REMETENTE:');
    expect(t).toContain('PRESTAÇÕES');
    expect(t).toContain('SP - SAO PAULO');
    expect(t).toContain('SP - CAMPINAS');
    expect(t).toContain('4.000,00');
  });

  test('os totais, os componentes somados, a carga e os documentos com o número da prestação', async () => {
    expect(campo(simples, 'VALOR TOTAL DA PRESTAÇÃO DO SERVIÇO')).toBe('5.050,50');
    expect(campo(simples, 'VALOR A RECEBER')).toBe('5.050,50');
    // O código 03 é o peso bruto aferido.
    expect(campo(simples, 'PESO AFERIDO (KG)')).toBe('30.000');
    const t = textosDe(simples);
    expect(t.filter((s) => s.startsWith('NF-e PREST.'))).toEqual(['NF-e PREST. 1', 'NF-e PREST. 2', 'NF-e PREST. 2']);

    const frete = (vComp: string) => [{ xNome: 'FRETE PESO', vComp }];
    const d = await desenhar({
      prestacoes: [
        { ...primeira, vPrest: undefined, componentes: frete('100.10') },
        { ...segunda, componentes: frete('200.20') },
      ],
    });
    expect(campo(d, 'FRETE PESO')).toBe('300,30');
  });

  test('medida sem campo no Anexo II vai para as observações com o nome dela', async () => {
    const d = await desenhar({
      carga: {
        vCarga: '10.00',
        proPred: 'SOJA',
        quantidades: [
          { cUnid: '01', tpMed: '04', qCarga: '500' },
          { cUnid: '03', tpMed: '08', qCarga: '12' },
        ],
      },
    });
    expect(textosDe(d).join(' ')).toContain('Outras medidas da carga: PESO CUBADO 500 KG.');
    expect(campo(d, 'QTDE. DE VOLUMES (UN)')).toBe('12');
  });

  test('IBS e CBS na tabela e no total', async () => {
    const d = await desenhar({ prestacoes: prestacoes.map((p) => ({ ...p, ibsCbs })) });
    const t = textosDe(d);
    expect(t.filter((s) => s === '9,00')).toHaveLength(2);
    expect(t.join(' ')).toContain('IBS/CBS BC 2.000,00 | IBS 2,00 | CBS 18,00 | Valor total do CT-e 5.050,50.');
    const { emitente } = simplificado();
    const gTribSN = { gIBSSN: { pIBSSN: '1' }, gCBSSN: { pCBSSN: '2' } };
    const sn = await desenhar({
      emitente: { ...emitente, CRT: '1' },
      impostos: { icms: { CST: '90', indSN: true } },
      prestacoes: [{ ...primeira, ibsCbs: { CST: '000', cClassTrib: '000001', gTribSN } }],
    });
    expect(textosDe(sn).join(' ')).toContain('IBS SN 40,00 | CBS SN 80,00 | Valor total do CT-e 4.000,00.');
    expect(textosDe(sn)).toContain('CBS SN');
    expect(textosDe(sn)).not.toContain('CBS');
    expect(textosDe(d)).not.toContain('CBS SN');
  });

  test('regime que leva o IBS e a CBS regulares e os do Simples mostra os dois', async () => {
    const { emitente } = simplificado();
    const d = await desenhar({
      emitente: { ...emitente, CRT: '2' },
      prestacoes: prestacoes.map((p) => ({
        ...p,
        ibsCbs: { ...ibsCbs, gTribSN: { gCBSSN: { pCBSSN: '2', vCBSSN: '7.31' } } },
      })),
    });
    conferirFolhas(d);
    const t = textosDe(d);
    for (const coluna of ['IBS', 'CBS', 'IBS SN', 'CBS SN']) expect(t).toContain(coluna);
    expect(t.filter((s) => s === '7,31')).toHaveLength(2);
    expect(t.join(' ')).toContain(
      'IBS/CBS BC 2.000,00 | IBS 2,00 | CBS 0,00 | IBS SN 0,00 | CBS SN 14,62 | Valor total',
    );
  });

  test('município que não cabe na tabela vai inteiro para as observações', async () => {
    const xMun = 'MUNICIPIO SINTETICO DE NOME MUITO COMPRIDO PARA A TABELA';
    const { emitente } = simplificado();
    const d = await desenhar({
      emitente: { ...emitente, CRT: '3', tpRegimeIBSCBS: '3' },
      prestacoes: [primeira, segunda].map((p) => ({
        ...p,
        fim: { cMun: '3550308', xMun },
        ibsCbs: { ...ibsCbs, gTribSN: { gCBSSN: { pCBSSN: '2', vCBSSN: '7.31' } } },
      })),
    });
    const t = textosDe(d).join(' ');
    for (const n of [1, 2]) expect(t).toContain(`PRESTAÇÃO ${n}, TÉRMINO: SP - ${xMun}`);
    expect(d.estatisticas.cortados).toBe(0);
  });

  test('subcontratação aérea, com a prestação parcial, de um tomador terceiro', async () => {
    const chave = chaveDoc(1, '57', { emitente: CNPJ_TERCEIRO });
    const d = await desenhar({
      aereo: AEREO,
      ...FLUXO,
      tpServ: '1',
      tomador: { ...tomador, papel: 'terceiro' },
      prestacoes: [{ ...primeira, nfe: undefined, cteAnteriores: [{ chave, nfeParciais: [chaveDoc(7)] }] }],
    });
    conferirFolhas(d);
    const t = textosDe(d);
    expect(t).toContain('CT-e ANT. PREST. 1');
    expect(t).toContain('NF-e PARC. PREST. 1');
    expect(t).toContain('TOMADOR DO SERVIÇO (TERCEIRO):');
    expect(campo(d, 'TÉRMINO DA PRESTAÇÃO')).toBe('SP - SAO PAULO');
    expect(t).toContain('INFORMAÇÕES ESPECÍFICAS DO MODAL AÉREO');
  });

  test('muitas prestações continuam nas folhas seguintes, sem perder nenhuma', async () => {
    const n = 200;
    const muitas = Array.from({ length: n }, (_, i) => ({
      ...primeira,
      vPrest: '10',
      nfe: [{ chave: chaveDoc(i + 1) }],
    }));
    const d = await desenhar({ prestacoes: muitas, impostos: { ...impostos, icms: { CST: '40' } } });
    conferirFolhas(d);
    const t = textosDe(d);
    expect(t.filter((s) => s === 'SP - SAO PAULO').length).toBe(n + 1);
    expect(t.filter((s) => /^NF-e PREST\. \d+$/.test(s))).toHaveLength(n);
  });

  test('sem protocolo, e documento que não é CT-e', async () => {
    const xml = await assinar(
      await simplificadoMontado({ substituicao: { chave: chaveDoc(9, '57') } }),
      await certificado(),
    );
    const d = dacte(deProducao(xml));
    expect(textosDe(d)).toContain('SEM VALOR FISCAL');
    expect(campo(d, 'TIPO DO CT-E')).toBe('SUBSTITUIÇÃO DO SIMPLIFICADO');
    expect(textosDe(d)).toContain('CT-e SUBSTITUÍDO');
    expect(() => dacte('<NFe/>')).toThrow(ErroDa);
  });
});
