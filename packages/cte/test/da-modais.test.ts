/** DACTE dos outros modais: cada dado do grupo aparece, e a tabela que não cabe continua nas folhas seguintes. */
import { beforeAll, describe, expect, test } from 'bun:test';
import * as f from '../src/da/formato.ts';
import type { Documento } from '../src/da/index.ts';
import { dacte, gerarPdf } from '../src/da/index.ts';
import type { DadosCte } from '../src/index.ts';
import { CNPJ_TERCEIRO, chaveDoc, cte, IE_MT, outraPessoa } from './helpers/cte.ts';
import { campo, conferirFolhas, cteProc, deProducao, textosDe } from './helpers/dacte.ts';
import { AEREO, AQUAVIARIO, DUTOVIARIO, FERROVIARIO, FLUXO, MULTIMODAL, vinculado } from './helpers/modais.ts';

const desenhar = async (dados: DadosCte): Promise<Documento> => dacte(deProducao(await cteProc(dados)));
const CONTEINER = { nCont: 'ABCU1234567', lacres: ['L1', 'L2'], nfe: [{ chave: chaveDoc(1), unidRat: '50' }] };
let docs: Record<'aereo' | 'aquaviario' | 'ferroviario' | 'dutoviario' | 'multimodal', Documento>;
beforeAll(async () => {
  const complemento = { ...FLUXO.complemento, xCaracSer: 'URGENTE' };
  const nf = [{ serie: '1', nDoc: '77' }];
  docs = {
    aereo: await desenhar(cte({ aereo: AEREO, complemento, retira: true, xDetRetira: 'BALCAO 3' })),
    aquaviario: await desenhar(
      vinculado({ aquaviario: { ...AQUAVIARIO, conteineres: [CONTEINER, { nCont: 'ABCU7654321', nf }] } }),
    ),
    ferroviario: await desenhar(cte({ ferroviario: FERROVIARIO })),
    dutoviario: await desenhar(cte({ dutoviario: DUTOVIARIO })),
    multimodal: await desenhar(cte({ multimodal: MULTIMODAL })),
  };
}, 60_000);

describe('DACTE por modal', () => {
  test('todos cabem no papel e viram PDF', () => {
    for (const d of Object.values(docs)) {
      conferirFolhas(d);
      expect(gerarPdf(d).length).toBeGreaterThan(1000);
    }
    const folhas = Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, d.paginas.length]));
    // Os artigos perigosos vão na continuação (2.21.4).
    expect(folhas).toEqual({ aereo: 2, aquaviario: 1, ferroviario: 1, dutoviario: 1, multimodal: 1 });
  });

  test('aéreo', () => {
    const d = docs.aereo;
    expect(textosDe(d)).toContain('AÉREO');
    expect(textosDe(d)).toContain('INFORMAÇÕES ESPECÍFICAS DO MODAL AÉREO');
    expect(campo(d, 'NÚMERO OPERACIONAL DO CONHECIMENTO AÉREO')).toBe('95712345675');
    expect(campo(d, 'CLASSE')).toBe('G - GERAL');
    expect(campo(d, 'VALOR DA TARIFA')).toBe('12,50');
    expect(campo(d, 'NÚMERO DA MINUTA')).toBe('123456789');
    expect(campo(d, 'RETIRA')).toBe('SIM');
    expect(campo(d, 'DADOS RELATIVOS À RETIRADA DA CARGA')).toBe('BALCAO 3');
    expect(campo(d, 'CARACTERÍSTICA ADICIONAL DO SERVIÇO')).toBe('URGENTE');
    expect(campo(d, 'DATA PREVISTA DA ENTREGA')).toBe('24/12/2026');
    expect(campo(d, 'INFORMAÇÕES DE MANUSEIO')).toBe('03, 06');
    const segunda = textosDe(d, 1);
    const inicio = segunda.indexOf('UNIDADE DE MEDIDA');
    expect(segunda.slice(inicio + 1, inicio + 5)).toEqual(['1845', '4', '20,00', 'KG']);
  });

  test('aquaviário: navio, balsas, contêineres e os documentos deles', () => {
    const d = docs.aquaviario;
    expect(campo(d, 'IDENTIFICAÇÃO DO NAVIO/REBOCADOR')).toBe('NAVIO SINTETICO');
    expect(campo(d, 'IDENTIFICAÇÃO DA BALSA')).toBe('BALSA 1, BALSA 2');
    expect(campo(d, 'VLR. DO AFRMM')).toBe('320,00');
    expect(campo(d, 'BASE DO AFRMM')).toBe('4.000,00');
    expect(campo(d, 'VIAGEM')).toBe('12');
    expect(campo(d, 'DIREÇÃO')).toBe('SUL');
    expect(campo(d, 'IRIN')).toBe('PPAB');
    expect(campo(d, 'TIPO DE NAVEGAÇÃO')).toBe('CABOTAGEM');
    expect(campo(d, 'LACRES')).toBe('ABCU1234567');
    const textos = textosDe(d);
    expect(textos).toContain('L1, L2');
    expect(textos).toContain(f.chave(chaveDoc(1)));
    expect(textos).toContain('1/77');
    expect(textos.join(' ')).toContain('NF-e CONT. ABCU1234567 RATEIO 50,00');
  });

  test('ferroviário: tráfego mútuo e as ferrovias', () => {
    const d = docs.ferroviario;
    expect(campo(d, 'TIPO DE TRÁFEGO')).toBe('MÚTUO');
    expect(campo(d, 'FERROVIA RESPONSÁVEL PELO FATURAMENTO')).toBe('FERROVIA DE DESTINO');
    expect(campo(d, 'VALOR DO FRETE')).toBe('1.500,00');
    const textos = textosDe(d);
    const inicio = textos.indexOf('RAZÃO SOCIAL');
    expect(textos.slice(inicio + 1, inicio + 5)).toEqual([
      f.documento(CNPJ_TERCEIRO),
      IE_MT,
      'F1',
      'FERROVIA SINTETICA',
    ]);
    expect(textos).toContain('FERROVIA SEM CNPJ');
    expect(textos).toContain(f.chave(chaveDoc(5, '57', { emitente: CNPJ_TERCEIRO })));
  });

  test('dutoviário e multimodal', async () => {
    const d = docs.dutoviario;
    expect(campo(d, 'VALOR UNITÁRIO')).toBe('0,123456');
    expect(campo(d, 'CLASSIFICAÇÃO DO DUTO')).toBe('GASODUTO');
    expect(campo(d, 'TIPO DE CONTRATAÇÃO')).toBe('PONTO A PONTO');
    expect(campo(d, 'REFERÊNCIA DO PAGAMENTO')).toBe('10/01/2027');
    const m = docs.multimodal;
    expect(campo(m, 'INDICADOR NEGOCIÁVEL')).toBe('NÃO NEGOCIÁVEL');
    expect(campo(m, 'CNPJ DA SEGURADORA')).toBe(f.documento(CNPJ_TERCEIRO));
    const semSeguro = await desenhar(cte({ multimodal: { COTM: '1', indNegociavel: '1' } }));
    expect(textosDe(semSeguro)).not.toContain('INFORMAÇÕES DO SEGURO DO MULTIMODAL');
  });

  test('a tabela que não cabe na primeira folha continua, e nenhuma linha some', async () => {
    const conteineres = Array.from({ length: 90 }, (_, i) => ({ nCont: `CONT${1000 + i}`, lacres: [`LACRE${i}`] }));
    const d = await desenhar(vinculado({ aquaviario: { ...AQUAVIARIO, conteineres } }));
    conferirFolhas(d);
    expect(d.paginas.length).toBeGreaterThan(1);
    expect(textosDe(d, 0)).toContain('CONT1000');
    const todos = textosDe(d).filter((t) => /^CONT\d{4}$/.test(t));
    expect(todos).toEqual(conteineres.map((c) => c.nCont));
  });

  test('folha apertada: o texto que não cabe no quadro do modal vai para as observações', async () => {
    const xDetRetira = `PORTAO ${'NORTE DO AEROPORTO '.repeat(8)}`.trim();
    const pessoas = { expedidor: outraPessoa(), recebedor: outraPessoa({ xNome: 'RECEBEDOR SINTETICO' }) };
    const d = await desenhar(cte({ aereo: AEREO, ...FLUXO, ...pessoas, retira: true, xDetRetira }));
    conferirFolhas(d);
    expect(textosDe(d).join(' ')).toContain('DADOS RELATIVOS À RETIRADA DA CARGA: PORTAO NORTE');
  });
});
