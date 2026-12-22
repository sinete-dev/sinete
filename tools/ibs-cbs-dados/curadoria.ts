#!/usr/bin/env bun
/**
 * Refaz só as tabelas curadas à mão (`rates.json` e `redutor.json`) e o manifesto, sobre as demais tabelas já
 * versionadas. Serve a uma mudança por ato oficial (resolução do Senado) quando o zip da Calculadora fixada não está no
 * cache e saiu da URL oficial, que só guarda a versão corrente. Não lê a Calculadora nem o IT: quem confere as outras
 * tabelas contra a fonte é o `extract.ts --check`, que dá os mesmos arquivos.
 *
 *   bun tools/ibs-cbs-dados/curadoria.ts [--check]
 */
import path from 'node:path';
import type { ManifestoDoDataset, NomeDaTabela, TabelasDoDataset } from '../../packages/ibs-cbs-dados/src/types.ts';
import type { AliquotasCuradas, RedutorCurado, Sources } from './src/curadoria.ts';
import {
  DIRETORIO_DOS_DADOS,
  diferentes,
  fonteDaCalculadora,
  fonteDoIt,
  saidas,
  sha256DoDataset,
  tabelaDoRedutor,
} from './src/curadoria.ts';
import { sha256, tabelaCanonica } from './src/lib.ts';

const ler = async <T>(...p: string[]): Promise<T> => (await Bun.file(path.join(...p)).json()) as T;
const here = import.meta.dir;
const manifesto = await ler<ManifestoDoDataset>(DIRETORIO_DOS_DADOS, 'manifest.json');
const tabelas: Partial<Record<NomeDaTabela, unknown>> = {};
for (const t of manifesto.tabelas) {
  const registros = await ler<{ chave: string }[]>(DIRETORIO_DOS_DADOS, `${t.nome}.json`);
  // Tabela extraída que não bate com o manifesto foi editada à mão: refazer o manifesto esconderia a edição.
  if (t.nome !== 'redutorCompraGov' && sha256(tabelaCanonica(registros)) !== t.sha256) {
    throw new Error(`${t.nome}.json não confere com o manifest.json: refaça com o extract.ts`);
  }
  tabelas[t.nome] = registros;
}
const redutor = await ler<RedutorCurado>(here, 'redutor.json');
tabelas.redutorCompraGov = tabelaDoRedutor(redutor, []);
const pins = await ler<Sources>(here, 'sources.json');
const fontesExtraidas = [
  fonteDaCalculadora(pins.calculadora),
  fonteDoIt(pins.it.classTrib),
  fonteDoIt(pins.it.credPres),
];
// Pin trocado sem reextrair daria um manifesto que cita uma fonte de onde as tabelas não saíram.
for (const f of fontesExtraidas) {
  if (!manifesto.fontes.some((m) => Bun.deepEquals(m, f)))
    throw new Error(`o pin de "${f.titulo}" mudou desde a extração: refaça com o extract.ts`);
}
const outputs = await saidas({
  tabelas: tabelas as unknown as TabelasDoDataset,
  fontes: [...fontesExtraidas, redutor.fonte],
  aliquotas: await ler<AliquotasCuradas>(here, 'rates.json'),
  pins,
});
const differ = await diferentes(outputs);
if (process.argv.includes('--check')) {
  if (differ.length) {
    console.error(`curadoria: FALHOU: diferem do gerado: ${differ.join(', ')}`);
    process.exit(1);
  }
  console.error(`curadoria: --check ok (sha256DoDataset ${sha256DoDataset(outputs).slice(0, 12)})`);
} else {
  for (const [file, body] of outputs) await Bun.write(file, body);
  console.error(`curadoria: gravados: ${differ.join(', ') || 'nenhuma mudança'}`);
}
