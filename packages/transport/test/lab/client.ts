/**
 * Cliente do laboratório para rodar o transporte fora do Bun: `node client.ts '<json>'` ou
 * `deno run -A client.ts '<json>'`, ou com `-` e o JSON pela entrada padrão. Imprime o resultado em JSON. Só fala com 127.0.0.1.
 */
import { readFileSync } from 'node:fs';
import type { LabClientInput } from './client-core.ts';
import { runLabClient } from './client-core.ts';

const arg = process.argv[2] ?? '{}';
const input = JSON.parse(arg === '-' ? readFileSync(0, 'utf8') : arg) as LabClientInput;
console.log(JSON.stringify(await runLabClient(input)));
