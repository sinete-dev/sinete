/** Todo campo da entrada com valor inválido é apontado na entrada, com o nome dele, e nunca como erro do schema. */
import { describe, expect, test } from 'bun:test';
import type { Ocorrencia } from '@sinete/core';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../src/index.ts';
import { montarCte, montarCteOs, montarCteSimplificado, rotuloDoCaminho } from '../src/index.ts';
import { opcoes } from './helpers/cte.ts';
import type { Entrada } from './helpers/entradas.ts';
import { ENTRADAS } from './helpers/entradas.ts';

async function montar(e: Entrada, original: Entrada = e): Promise<readonly Ocorrencia[]> {
  const o = opcoes();
  if ('prestacoes' in original) {
    const r = await montarCteSimplificado(e as DadosCteSimplificado, o);
    return r.ok ? [] : r.ocorrencias;
  }
  const r = await ('servico' in original ? montarCteOs(e as DadosCteOs, o) : montarCte(e as DadosCte, o));
  return r.ok ? [] : r.ocorrencias;
}

/** O caminho de cada texto da entrada. */
function textos(v: unknown, caminho: readonly string[] = []): (readonly string[])[] {
  if (typeof v === 'string') return [caminho];
  if (v === null || typeof v !== 'object' || v instanceof Date) return [];
  return Object.entries(v).flatMap(([k, x]) => textos(x, [...caminho, k]));
}

function trocar<T>(v: T, [k, ...resto]: readonly string[], novo: string | undefined): T {
  if (k === undefined) return novo as T;
  const copia = (Array.isArray(v) ? [...v] : { ...v }) as Record<string, unknown>;
  copia[k] = trocar(copia[k], resto, novo);
  return copia as T;
}

describe('campo inválido', () => {
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const doSchema: string[] = [];
      expect(await montar(entrada)).toEqual([]);
      for (const caminho of textos(entrada)) {
        for (const valor of ['#', '', ' x', '1'.repeat(5000)]) {
          for (const o of await montar(trocar(entrada, caminho, valor))) {
            if (o.code === 'schema')
              doSchema.push(`${caminho.join('.')} ${JSON.stringify(valor.slice(0, 3))}: ${o.caminho}`);
            else if (rotuloDoCaminho(o.caminho) === 'Dados do CT-e') doSchema.push(`${o.caminho} sem rótulo`);
          }
        }
      }
      expect([...new Set(doSchema)]).toEqual([]);
    }, 60_000);
  }
});

/** O caminho de cada campo da entrada, inclusive os grupos. */
function campos(v: unknown, caminho: readonly string[] = []): (readonly string[])[] {
  if (v === null || typeof v !== 'object' || v instanceof Date || 'epochMs' in v) return [];
  return Object.entries(v).flatMap(([k, x]) => [
    ...(Array.isArray(v) ? [] : [[...caminho, k]]),
    ...campos(x, [...caminho, k]),
  ]);
}

describe('campo que falta', () => {
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const errados: string[] = [];
      for (const caminho of campos(entrada)) {
        try {
          for (const o of await montar(trocar(entrada, caminho, undefined), entrada)) {
            if (o.code === 'schema') errados.push(`${caminho.join('.')}: ${o.caminho}`);
          }
        } catch (e) {
          errados.push(`${caminho.join('.')}: ${String(e)}`);
        }
      }
      expect([...new Set(errados)]).toEqual([]);
    }, 60_000);
  }
});

describe('campo nulo, de um JSON, vale o mesmo que o ausente', () => {
  const limpo = (o: readonly Ocorrencia[]): string[] => o.map((x) => `${x.caminho} ${x.code}`);
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const errados: string[] = [];
      for (const caminho of campos(entrada)) {
        const nulo = await montar(trocar(entrada, caminho, null as never), entrada);
        const esperado = limpo(await montar(trocar(entrada, caminho, undefined), entrada));
        if (JSON.stringify(limpo(nulo)) !== JSON.stringify(esperado)) errados.push(caminho.join('.'));
      }
      expect(errados).toEqual([]);
    }, 60_000);
  }
});

test('entrada congelada com campo nulo', async () => {
  const original = ENTRADAS.rodoviario as Entrada;
  const remetente = Object.freeze({ ...(original as DadosCte).remetente, fone: null });
  const e = Object.freeze({ ...original, remetente, substituicao: null }) as unknown as Entrada;
  expect(await montar(e, original)).toEqual([]);
});

test('item vazio de uma lista é apontado', async () => {
  const original = ENTRADAS.rodoviario as Entrada;
  for (const vazio of [null, undefined]) {
    const e = trocar(original, ['documentos', 'nfe', '0'], vazio as undefined);
    expect((await montar(e, original)).map((o) => `${o.caminho} ${o.code}`)).toEqual([
      'documentos.nfe[0] campo_obrigatorio',
    ]);
  }
});

test('CT-e OS sem o nome do município de início ou de fim', async () => {
  const original = ENTRADAS['os de pessoas'] as Entrada;
  for (const local of ['inicio', 'fim']) {
    const e = trocar(original, [local, 'xMun'], undefined);
    expect((await montar(e, original)).map((o) => o.caminho)).toEqual([`${local}.xMun`]);
  }
});

describe('o que a montagem aceita não vira campo inválido', () => {
  const montado = async (e: Entrada, original: Entrada = e): Promise<string[]> =>
    (await montar(e, original)).map((o) => `${o.caminho} ${o.code}`);

  test('chave da ferrovia de origem em grupos de quatro', async () => {
    const ferroviario = ENTRADAS.ferroviario as DadosCte;
    const caminho = ['ferroviario', 'trafegoMutuo', 'chCTeFerroOrigem'];
    const chave = String(ferroviario.ferroviario?.trafegoMutuo?.chCTeFerroOrigem).replace(/(.{4})(?=.)/g, '$1 ');
    expect(await montado(trocar<Entrada>(ferroviario, caminho, chave))).toEqual([]);
  });

  /** A entrada com cada grupo na forma que uma biblioteca de validação ou de GraphQL entrega. */
  const comoGrupo = (v: unknown, fazer: (g: object) => object): unknown => {
    if (Array.isArray(v)) return v.map((x) => comoGrupo(x, fazer));
    if (v === null || typeof v !== 'object' || Object.getPrototypeOf(v) !== Object.prototype || 'epochMs' in v)
      return v;
    return fazer(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, comoGrupo(x, fazer)])));
  };
  class Dto {}
  const FORMAS: Readonly<Record<string, (g: object) => object>> = {
    'instância de classe': (g) => Object.assign(new Dto(), g),
    'objeto sem protótipo': (g) => Object.assign(Object.create(null), g),
  };
  for (const [forma, fazer] of Object.entries(FORMAS)) {
    test(`telefone e CEP com máscara em ${forma}`, async () => {
      const original = ENTRADAS.rodoviario as Entrada;
      const comFone = trocar(original, ['emitente', 'endereco', 'fone'], '(65) 3000-0000');
      const comMascara = trocar(comFone as Entrada, ['emitente', 'endereco', 'CEP'], '78000-000');
      expect(await montado(comoGrupo(comMascara, fazer) as Entrada, original)).toEqual([]);
    });
  }

  test('contêiner com nota sem a chave no Simplificado, que não o aceita', async () => {
    const original = ENTRADAS.simplificado as Entrada;
    const { aquaviario } = ENTRADAS.conteineres as DadosCte;
    const semChave = JSON.parse(
      JSON.stringify({ ...aquaviario, conteineres: [{ nCont: 'C1', lacres: [], nfe: [{}] }] }),
    );
    const e = { ...original, rodoviario: undefined, aquaviario: semChave } as unknown as Entrada;
    expect((await montar(e, original)).map((o) => o.caminho)).toContain('aquaviario.conteineres[0].nfe[0].chave');
  });

  /** O formulário deixa preenchido o campo da opção que não foi escolhida, e ele não chega ao XML. */
  const SOBRAS: readonly (readonly [string, readonly string[], unknown])[] = [
    ['sem hora', ['complemento', 'entrega', 'hora'], { tpHor: '0', hProg: '', hIni: 'x', hFim: '' }],
    ['hora certa', ['complemento', 'entrega', 'hora'], { tpHor: '1', hProg: '08:00:00', hIni: '', hFim: 'x' }],
    ['hora nula, de um JSON', ['complemento', 'entrega', 'hora'], null],
    ['intervalo', ['complemento', 'entrega', 'hora'], { tpHor: '4', hIni: '08:00:00', hFim: '09:00:00', hProg: '' }],
    ['CST 00', ['impostos', 'icms'], { CST: '00', vBC: '100.00', pICMS: '12', cBenef: '' }],
    ['Simples Nacional', ['impostos', 'icms'], { CST: '90', indSN: true, cBenef: '' }],
  ];
  for (const [nome, caminho, valor] of SOBRAS) {
    test(`campo da opção não escolhida: ${nome}`, async () => {
      const original = ENTRADAS.rodoviario as Entrada;
      const e = trocar(original, caminho, valor as string);
      expect((await montado(e, original)).filter((x) => /hora\.|cBenef/.test(x))).toEqual([]);
    });
  }
});

test('indDoacao fora da lista é apontado na entrada', async () => {
  const original = ENTRADAS['ibs, cbs e pagamento antecipado'] as Entrada;
  const e = trocar(original, ['impostos', 'ibsCbs', 'indDoacao'], '0');
  expect((await montar(e, original)).map((o) => `${o.caminho} ${o.code}`)).toEqual([
    'impostos.ibsCbs.indDoacao campo_invalido',
  ]);
});
