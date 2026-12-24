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

/**
 * As regras sem número que o montador cita pela NT, `['NT 2026.005, item 10', '909']`. No catálogo elas somem quando dividem
 * o cStat com uma regra numerada de outro documento.
 */
async function citadasPelaNt(): Promise<string[]> {
  const textos = [...new Glob('{build,services}/*.ts').scanSync(SRC)].map((a) => Bun.file(SRC + a).text());
  return (await Promise.all(textos)).flatMap((t) =>
    [...t.matchAll(/\[\s*'NT (\d{4})\.(\d{3})[^']*',\s*'(\d{3,4})',?\s*\]/g)].map(
      (m) => `cte-nt${m[1]}${m[2]} ${m[3]}`,
    ),
  );
}

/** Os cStat escritos entre aspas nos arquivos. */
async function citados(padroes: readonly string[]): Promise<Set<string>> {
  const arquivos = padroes.flatMap((p) => [...new Glob(p).scanSync(SRC)]);
  expect(arquivos.length).toBeGreaterThanOrEqual(padroes.length);
  const textos = await Promise.all(arquivos.map((a) => Bun.file(SRC + a).text()));
  return new Set(textos.flatMap((t) => [...t.matchAll(/(['"])(\d{3,4})\1/g)].map((m) => m[2] as string)));
}

test('nenhuma regra do catálogo fica sem classificação, e nenhuma sobra', async () => {
  const documentoECodigo = new Set(doCatalogo.map((c) => c.replace(/ .*\//, ' ')));
  const citadas = await citadasPelaNt();
  expect(citadas.length).toBeGreaterThan(5);
  const semNumero = new Set(citadas.filter((c) => !documentoECodigo.has(c)));
  expect(daMatriz.map((r) => r.chave).sort()).toEqual([...doCatalogo, ...semNumero].sort());
  expect([...new Set(daMatriz.map((r) => r.situacao))].sort()).toEqual(Object.keys(matriz.situacoes).sort());
});

test('o que a matriz diz que se confere está no código, e o que está no código está na matriz', async () => {
  const fontes = {
    montador: ['build/*.ts', 'services/eventos*.ts', 'data/regras*.json', 'data/ibs-cbs.json'],
    simulador: ['sefaz-sim/*.ts', 'sefaz-sim/motivos.json'],
  };
  // Regra de documento que o pacote não emite pode ter o cStat de uma que ele confere.
  const deFora = ['gtve', 'epec', 'vinculacao-do-pagamento', 'parcial', 'paa'];
  for (const [quem, padroes] of Object.entries(fontes)) {
    const codigos = await citados(padroes);
    const divergentes = daMatriz.filter(
      ({ cStat = '', situacao }) =>
        !deFora.includes(situacao) && situacao.split('+').includes(quem) !== codigos.has(cStat),
    );
    expect(divergentes.map((r) => `${quem}: ${r.chave} ${r.situacao}`)).toEqual([]);
  }
  // Ao contrário: regra citada no montador com um cStat que o catálogo não tem é código errado ou buraco no catálogo.
  const conhecidos = new Set(catalogo.rejeicoes.map((r) => r.codigo));
  const textos = [...new Glob('{build,services,data}/*.{ts,json}').scanSync(SRC)].map((a) => Bun.file(SRC + a).text());
  const pares = (await Promise.all(textos)).flatMap((t) => [
    ...t.matchAll(/\[\s*['"]([A-Z][\w.]*)['"],\s*['"](\d{3,4})['"]\s*\]/g),
  ]);
  expect(pares.length).toBeGreaterThan(100);
  expect(pares.filter((m) => !conhecidos.has(m[2] as string)).map((m) => `${m[1]}/${m[2]}`)).toEqual([]);
});
