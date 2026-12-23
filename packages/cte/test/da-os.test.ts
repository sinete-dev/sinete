/** DACTE OS: pessoas, valores e excesso de bagagem, com o que o modelo do Anexo II (item 6) tem a mais. */
import { describe, expect, test } from 'bun:test';
import { relogioFixo } from '@sinete/core';
import type { Documento } from '../src/da/index.ts';
import { dacte, gerarPdf } from '../src/da/index.ts';
import type { DadosCteOs } from '../src/index.ts';
import { CNPJ_TERCEIRO, chaveDoc, cte } from './helpers/cte.ts';
import { campo, conferirFolhas, deProducao, procDe, textosDe } from './helpers/dacte.ts';
import { bagagem, chaveOs, osMontado, pessoas, valores } from './helpers/os.ts';
import { assinar, certificado } from './helpers/sim.ts';

const desenhar = async (dados: DadosCteOs): Promise<Documento> =>
  dacte(deProducao(await procDe(await osMontado(dados))));

describe('DACTE OS', () => {
  test('pessoas: uma folha, com o percurso, o serviço, o seguro e o veículo', async () => {
    const d = await desenhar(
      pessoas({
        percurso: ['GO', 'MS'],
        seguros: [{ respSeg: '4', xSeg: 'SEGURADORA SINTETICA', nApol: '10' }],
        rodoviario: {
          TAF: '123456789012',
          veiculo: {
            placa: 'AAA0A00',
            RENAVAM: '123456789',
            UF: 'MT',
            proprietario: {
              CNPJ: CNPJ_TERCEIRO,
              xNome: 'LOCADORA SINTETICA',
              TAF: '210987654321',
              IE: '110042490114',
              UF: 'SP',
              tpProp: '2',
            },
          },
          fretamento: { tpFretamento: '1', dhViagem: relogioFixo('2026-12-24T08:00:00-04:00').agora() },
        },
      }),
    );
    conferirFolhas(d);
    expect(d.paginas).toHaveLength(1);
    expect(d.titulo).toStartWith('DACTE OS ');
    expect(gerarPdf(d).length).toBeGreaterThan(1000);
    for (const [rotulo, conteudo] of [
      ['TIPO DO SERVIÇO', 'TRANSPORTE DE PESSOAS'],
      ['MODELO', '67'],
      ['INÍCIO DA PRESTAÇÃO', 'MT - CUIABA'],
      ['PERCURSO DO VEÍCULO', 'GO - MS'],
      ['TÉRMINO DA PRESTAÇÃO', 'SP - SAO PAULO'],
      ['QUANTIDADE', '40'],
      ['DESCRIÇÃO DO SERVIÇO PRESTADO', 'FRETAMENTO CONTINUO'],
      ['VALOR TOTAL DA PRESTAÇÃO DO SERVIÇO', '3.000,00'],
      ['RESPONSÁVEL', 'EMITENTE DO CT-e'],
      ['NÚMERO DA APÓLICE', '10'],
      ['TERMO DE AUTORIZAÇÃO DE FRETAMENTO', '123456789012'],
      ['PLACA DO VEÍCULO', 'AAA0A00 - MT'],
      ['RENAVAM DO VEÍCULO', '123456789'],
      ['TAF DO PROPRIETÁRIO', '210987654321'],
      ['FRETAMENTO', 'EVENTUAL'],
      ['DATA E HORA DA VIAGEM', '24/12/2026 08:00:00'],
    ] as const) {
      expect(campo(d, rotulo), rotulo).toBe(conteudo);
    }
    const t = textosDe(d);
    expect(t).toContain('DACTE OS');
    expect(t).toContain('Tributos federais: INSS 330,00.');
    // O que é do DACTE e o modelo do OS não tem.
    for (const s of ['REMETENTE:', 'PRODUTO PREDOMINANTE', 'DOCUMENTOS ORIGINÁRIOS', 'PREVISÃO DO FLUXO DA CARGA']) {
      expect(t).not.toContain(s);
    }
  });

  test('valores: as GTV-e nos documentos, e os componentes delas na folha seguinte', async () => {
    const gtve = Array.from({ length: 40 }, (_, i) => ({
      chave: chaveOs(i + 1, '64'),
      componentes: [
        { tpComp: '1', vComp: '50.00' },
        { tpComp: '6', vComp: '25.00', xComp: `AGENDA ${i + 1}` },
      ],
    }));
    const d = await desenhar(valores({ gtve }));
    conferirFolhas(d);
    const t = textosDe(d);
    expect(t.filter((s) => s === 'GTV-e')).toHaveLength(40);
    expect(t.filter((s) => s === 'CUSTÓDIA')).toHaveLength(40);
    expect(t).toContain('AGENDA 40');
  });

  test('bagagem sem tomador, com o BP-e e o documento em papel', async () => {
    const seguros = [1, 2].map((n) => ({ respSeg: '5', xSeg: `SEGURADORA ${n}`, nApol: String(n) }));
    const documentos = [{ chave: chaveOs(1, '63') }, { nDoc: '7', serie: 'A', dEmi: '2026-12-20', vDoc: '50.00' }];
    const d = await desenhar(bagagem({ documentos, seguros }));
    conferirFolhas(d);
    const t = textosDe(d);
    expect(t).toContain('BP-e');
    expect(t.join(' ')).toContain('DOC. DE 20/12/2026 VALOR 50,00');
    expect(t).toContain('A/7');
    expect(t).toContain('SEGURADORA 2');
  });

  test('outro modal não leva o quadro do rodoviário, e sem locais os campos ficam vazios', async () => {
    const aereo = await desenhar(pessoas({ modal: 'aereo', percurso: undefined, rodoviario: undefined }));
    expect(campo(aereo, 'MODAL')).toBe('AÉREO');
    expect(textosDe(aereo)).not.toContain('INFORMAÇÕES ESPECÍFICAS DO MODAL RODOVIÁRIO');
    expect(textosDe(aereo)).toContain('SEGURO DA VIAGEM');
    const semLocais = await desenhar(bagagem({ inicio: undefined, fim: undefined }));
    expect(textosDe(semLocais).filter((s) => s.trim() === '-')).toEqual([]);
    for (const d of [aereo, semLocais]) conferirFolhas(d);
  });

  test('o OS ainda sem protocolo, com o CT-e OS cancelado que ele repõe', async () => {
    const { emitente } = cte();
    const c = await certificado({ cnpj: 'CNPJ' in emitente ? emitente.CNPJ : '' });
    const xml = await assinar(await osMontado(valores({ cteCancelado: chaveDoc(9, '67' as never) })), c);
    const t = textosDe(dacte(deProducao(xml)));
    expect(t).toContain('CT-e OS CANCELADO');
    expect(t).toContain('SEM VALOR FISCAL');
  });
});
