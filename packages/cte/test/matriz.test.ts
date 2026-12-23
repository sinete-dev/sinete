/** Toda regra do catálogo tem quem a confira, ou o motivo de ninguém conferir, e o que a matriz diz bate com o código. */
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import matriz from '../src/data/matriz-regras.json' with { type: 'json' };
import catalogo from '../src/data/rejeicoes-cte.json' with { type: 'json' };

const SRC = new URL('../src/', import.meta.url).pathname;
const regras: Readonly<Record<string, Readonly<Record<string, string>>>> = matriz.regras;

/** `[documento, regra, cStat]` de cada regra. A regra sem número fica só com o documento da fonte e o cStat. */
const doCatalogo: string[] = catalogo.rejeicoes.flatMap((r) => {
  if (r.regras.length > 0) return r.regras.map((x) => `${x.documento} ${x.id}/${r.codigo}`);
  const nt = /NT (\d{4})\.(\d{3})/.exec(r.fonte);
  return [`cte-nt${nt?.[1]}${nt?.[2]} ${r.codigo}`];
});
const daMatriz = Object.entries(regras).flatMap(([doc, rs]) =>
  Object.entries(rs).map(([chave, situacao]) => ({
    chave: `${doc} ${chave}`,
    cStat: chave.split('/').at(-1),
    situacao,
  })),
);

/** Os cStat escritos entre aspas nos arquivos. */
async function citados(padroes: readonly string[]): Promise<Set<string>> {
  const arquivos = padroes.flatMap((p) => [...new Glob(p).scanSync(SRC)]);
  expect(arquivos.length).toBeGreaterThanOrEqual(padroes.length);
  const textos = await Promise.all(arquivos.map((a) => Bun.file(SRC + a).text()));
  return new Set(textos.flatMap((t) => [...t.matchAll(/(['"])(\d{3,4})\1/g)].map((m) => m[2] as string)));
}

test('nenhuma regra do catálogo fica sem classificação, e nenhuma sobra', () => {
  expect(daMatriz.map((r) => r.chave).sort()).toEqual(doCatalogo.sort());
  expect([...new Set(daMatriz.map((r) => r.situacao))].sort()).toEqual(Object.keys(matriz.situacoes).sort());
});

test('o que a matriz diz que se confere está no código, e o que está no código está na matriz', async () => {
  const fontes = {
    montador: ['build/*.ts', 'services/eventos*.ts', 'data/regras*.json', 'data/ibs-cbs.json'],
    simulador: ['sefaz-sim/*.ts', 'sefaz-sim/motivos.json'],
  };
  // Regra de documento que o pacote não emite pode ter o cStat de uma que ele confere.
  const deFora = ['gtve', 'epec', 'vinculacao-do-pagamento', 'parcial'];
  for (const [quem, padroes] of Object.entries(fontes)) {
    const codigos = await citados(padroes);
    const divergentes = daMatriz.filter(
      ({ cStat = '', situacao }) =>
        !deFora.includes(situacao) && situacao.split('+').includes(quem) !== codigos.has(cStat),
    );
    expect(divergentes.map((r) => `${quem}: ${r.chave} ${r.situacao}`)).toEqual([]);
  }
});
