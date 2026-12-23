/** DANFSe Especial v1.0 (NT SE/CGNFS-e 008/2026 v1.03.01, seção 3 e Anexo II), das operações do item 99. */
import { expect, test } from 'bun:test';
import { validarRaiz } from '@sinete/schemas';
import { NFSeElement } from '@sinete/schemas/nfse/1.02-20261208';
import type { Documento, OpTexto } from '../src/model.ts';
import { danfse } from '../src/nfse.ts';
import type { EspecialFx } from './fixtures-nfse.ts';
import { NFSE_ESPECIAIS, NFSE_FIXTURES, nfseEspecialXml, nfseXml } from './fixtures-nfse.ts';

const textos = (d: Documento): OpTexto[] => (d.paginas[0]?.ops ?? []).filter((o): o is OpTexto => o.t === 'texto');
const tem = (d: Documento, s: string): boolean => textos(d).some((o) => o.s.includes(s));
const vezes = (d: Documento, s: string): number => textos(d).filter((o) => o.s === s).length;

function fx(nome: string, extra: Partial<EspecialFx> = {}): string {
  const f = NFSE_ESPECIAIS.find((x) => x.name === `danfse-especial-${nome}`);
  if (!f) throw new Error(nome);
  return nfseEspecialXml({ ...f, ...extra });
}

test('fixtures: os grupos do item 99 valem no esquema 1.02', () => {
  for (const f of NFSE_ESPECIAIS)
    expect(validarRaiz(NFSeElement, nfseEspecialXml(f)).filter((o) => o.caminho.includes('/infDPS/IBSCBS'))).toEqual(
      [],
    );
});

test('cabeçalho e blocos do modelo do Anexo II, sem o que é do Padrão', () => {
  const d = danfse(fx('locacao'));
  for (const s of [
    'DANFSe Especial v1.0',
    'Operação Não Sujeita ao ISSQN',
    'FORNECEDOR',
    'ADQUIRENTE',
    'OPERAÇÃO / FORNECIMENTO',
    '99.03.01',
    'Serviços de locação de imóveis (descrição fictícia).',
    'IMÓVEIS OBJETO DA OPERAÇÃO',
    'VALOR DA OPER. / FORNECIMENTO',
    'Total das Retenções Federais',
  ])
    expect([s, tem(d, s)]).toEqual([s, true]);
  for (const s of [
    'DANFSe v2.1',
    'PRESTADOR',
    'Município:',
    'Ambiente Gerador',
    'Indicador Municipal',
    'TRIBUTAÇÃO MUNICIPAL',
    'BENS MÓVEIS',
    'CONDOMÍNIOS',
    'Inf. Imóvel',
  ])
    expect([s, tem(d, s)]).toEqual([s, false]);
  // A operação dos outros itens continua no Padrão.
  const padrao = NFSE_FIXTURES.map((f) => danfse(nfseXml(f)));
  expect(padrao.some((p) => tem(p, 'DANFSe Especial'))).toBe(false);
});

test('imóveis: CIB ou endereço e inscrição na mesma linha, com traço no que falta', () => {
  const d = danfse(fx('locacao', { unidades: 3 }));
  for (const s of ['3550308 / São Paulo / SP', '50,00%', 'R$ 2.000,00', '20/12/2026', '12345671'])
    expect([s, tem(d, s)]).toEqual([s, true]);
  const y = (s: string): number | undefined => textos(d).find((o) => o.s === s)?.y;
  expect(y('RUA DO IMOVEL FICTICIO, 200, UNIDADE 2, CENTRO, CEP 01.001-000')).toBe(y('000.111.002-3') as number);
  // A terceira unidade não tem inscrição.
  expect(
    textos(d)
      .filter((o) => o.y === y('12345673'))
      .map((o) => o.s),
  ).toEqual(['12345673', '-']);
});

test('listas: 5 imóveis, 10 bens móveis, 5 cobranças e 5 descontos, e a indicação de que há mais', () => {
  const bens = danfse(fx('bens-moveis'));
  expect(tem(bens, 'MAQUINA FICTICIA DE TESTE NUMERO 10')).toBe(true);
  expect(tem(bens, 'MAQUINA FICTICIA DE TESTE NUMERO 11')).toBe(false);
  expect(tem(bens, '8429.00.01')).toBe(true);
  expect(vezes(bens, '(...)')).toBe(3);
  expect(vezes(danfse(fx('bens-moveis', { bensMoveis: 10 })), '(...)')).toBe(0);

  const cond = danfse(fx('condominio', { unidades: 6, cobrancas: 6, descontos: 6 }));
  expect(tem(cond, 'COBRANCA FICTICIA 5')).toBe(true);
  expect(tem(cond, 'COBRANCA FICTICIA 6')).toBe(false);
  expect(tem(cond, 'DESCONTO FICTICIO 5')).toBe(true);
  expect(tem(cond, 'Fundo de Promoção e Propaganda (FPP)')).toBe(true);
  // Duas colunas nos imóveis, três nas cobranças e três nos descontos.
  expect(vezes(cond, '(...)')).toBe(8);
  // Sem o gLocacao, a linha do percentual e dos valores não sai (exemplo b da nota 5).
  expect(tem(cond, 'Percentual de Copropriedade')).toBe(false);
});

test('o pior caso cabe numa página: saem os endereços e depois registros, nunca os totais dos tributos', () => {
  const d = danfse(fx('listas-no-limite'));
  expect(d.paginas).toHaveLength(1);
  expect(tem(d, 'Totais Aproximados dos Tributos')).toBe(true);
  expect(tem(d, 'Núm. Ped.: PED-9 | Item Ped.: 1, 2')).toBe(true);
  expect(tem(d, 'AVENIDA DAS FIXTURES')).toBe(false);
  expect(tem(d, 'COBRANCA FICTICIA 1')).toBe(true);
  // Nada passa do canhoto, e nenhum texto cai sobre outro na mesma coluna.
  const ops = textos(d);
  const canhoto = ops.find((o) => o.s === 'DATA CIENTIFICAÇÃO')?.y as number;
  const totais = ops.find((o) => o.s.startsWith('Totais Aproximados'))?.y as number;
  expect(totais).toBeLessThan(canhoto);
  const coluna = ops
    .filter((o) => o.x < 10)
    .map((o) => o.y)
    .sort((a, b) => a - b);
  coluna.slice(1).forEach((y, i) => {
    expect(y - (coluna[i] as number)).toBeGreaterThan(1.9);
  });
  // Uma nota comum, com as quatro partes, guarda os endereços.
  expect(tem(danfse(fx('locacao')), 'AVENIDA DAS FIXTURES')).toBe(true);
});

test('falta de espaço: o "(...)" não toma a linha de um registro só', () => {
  const n = { unidades: 5, bensMoveis: 7, cobrancas: 5, descontos: 5 };
  const d = danfse(fx('listas-no-limite', n));
  expect(d.paginas).toHaveLength(1);
  // Só os bens móveis perdem registros. O quinto imóvel caberia na linha do "(...)", então aparece.
  expect(tem(d, 'MAQUINA FICTICIA DE TESTE NUMERO 7')).toBe(false);
  expect(tem(d, '12345675')).toBe(true);
  expect(vezes(d, '(...)')).toBe(3);
});

test('produção restrita: a frase em vermelho também sai no Especial', () => {
  expect(tem(danfse(fx('bens-moveis')), 'NFS-e SEM VALIDADE JURÍDICA')).toBe(true);
});
