/**
 * O adaptador de PostgreSQL de `docs/guia/como-fazer/store-sql.md`, tirado do próprio texto do guia, sobre o driver do
 * Bun. O teste prova o que o integrador copia, não uma cópia que pode ficar para trás.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SQL } from 'bun';
import type { TransmissaoStore } from '../../src/index.ts';

const GUIA = new URL('../../../../docs/guia/como-fazer/store-sql.md', import.meta.url);
const INDEX = fileURLToPath(new URL('../../src/index.ts', import.meta.url));

const blocos = (lingua: string): string[] =>
  [...readFileSync(GUIA, 'utf8').matchAll(new RegExp(`^\`\`\`${lingua}\\b.*\\n([\\s\\S]*?)^\`\`\``, 'gm'))].map(
    (m) => m[1] as string,
  );

/** Os `CREATE TABLE` do guia. */
export const tabelasDoGuia = (): string[] => blocos('sql').filter((b) => b.startsWith('CREATE TABLE'));

/** Escreve em `dir` o módulo com o adaptador do guia e devolve o caminho. */
export function escreverStoreDoGuia(dir: string): string {
  const codigo = blocos('ts').filter((b) => b.includes('export function createPgStore'));
  if (codigo.length !== 3) throw new Error(`esperava 3 blocos do adaptador no guia, vieram ${codigo.length}`);
  const semImports = codigo.join('\n').replace(/^import [\s\S]*? from '[^']+';\n/gm, '');
  mkdirSync(dir, { recursive: true });
  const arquivo = join(dir, 'store-do-guia.ts');
  writeFileSync(
    arquivo,
    `import { ErroTransmissaoJaGravada, ErroTravaPerdida } from ${JSON.stringify(INDEX)};\n${semImports}`,
  );
  return arquivo;
}

export interface Conexao {
  readonly sql: SQL;
  readonly store: TransmissaoStore;
}

/** Uma conexão só (`max: 1`): um `BEGIN` vale para os comandos seguintes do store. */
export async function conectar(url: string, modulo: string): Promise<Conexao> {
  const sql = new SQL(url, { max: 1 });
  const { createPgStoreCompleto } = await import(modulo);
  return {
    sql,
    store: createPgStoreCompleto({
      query: async (texto: string, params: readonly unknown[]) => ({ rows: await sql.unsafe(texto, [...params]) }),
    }),
  };
}
