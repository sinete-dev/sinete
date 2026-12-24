#!/usr/bin/env bun
/**
 * Extrator reprodutível do `@sinete/ibs-cbs-dados` e do `@sinete/ibs-cbs/aliquotas` (ADR 0007).
 *
 * Fluxo:
 *   1. obtém o `calculadora.zip` oficial (URL de `sources.json`, cache local ou `--calculadora-zip`) e confere o sha256
 *      do zip, do `calculadora.tar.gz`, do `codigo-fonte-backend.zip` e do SQLite embarcado; com `--verify-layer`,
 *      também o `diff_id` da camada (o sha256 do tar descomprimido, que amarra o dataset ao contêiner do oráculo);
 *   2. extrai as tabelas do SQLite embarcado e, pelo segundo caminho, de um SQLite reconstruído das migrações Flyway
 *      do mesmo zip; os dois precisam dar as mesmas tabelas, byte a byte (`--skip-flyway` pula, só para desenvolvimento).
 *      Quando o código-fonte não traz as migrações (V0058 em diante, `segundoCaminho` do pin), o segundo caminho é o
 *      `.db` que o código-fonte publica, conferido contra o do rootfs. Quando o `.db` distribuído tem vigências
 *      antecipadas para teste (V0074), as tabelas saem das migrações sem o script que antecipa, e as migrações com ele
 *      têm de dar as mesmas tabelas do distribuído;
 *   3. lê as planilhas oficiais do IT 2025.002 (cClassTrib e cCredPres) e do IT 2026.002 (alíquotas da CBS), também
 *      por hash, junta com a Calculadora e confronta as divergências com `conflicts.json`;
 *   4. grava `packages/ibs-cbs-dados/src/data/*.json` + `manifest.json` e `packages/ibs-cbs/src/aliquotas/data/rates.json`, em JSON
 *      canônico, com as tabelas curadas (`rates.json` e `redutor.json`) pelo mesmo código do `curadoria.ts`; com `--check`, não grava e falha se o resultado diferir do versionado.
 *
 * Requer `unzip`, `tar`, `gunzip`, `shasum` e `sqlite3` no PATH.
 *
 * Uso:
 *   bun tools/ibs-cbs-dados/extract.ts [--check] [--verify-layer] [--skip-flyway] [--cache dir]
 *     [--calculadora-zip calculadora.zip] [--it-classtrib x.xlsx] [--it-credpres x.xlsx] [--it-aliquotas-cbs x.xlsx]
 */
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { TabelasDoDataset } from '../../packages/ibs-cbs-dados/src/types.ts';
import {
  bancoComVigenciasLegais,
  dbFromSourceZip,
  layerDiffId,
  rebuildFromFlyway,
  unpackCalculadora,
} from './src/artifact.ts';
import type { CalcTables } from './src/calculadora.ts';
import { extractCalculadora } from './src/calculadora.ts';
import type { AliquotasCuradas, ItPin, RedutorCurado, Sources } from './src/curadoria.ts';
import {
  diferentes,
  fonteDaCalculadora,
  fonteDoIt,
  saidas,
  sha256DoDataset,
  tabelaDoRedutor,
} from './src/curadoria.ts';
import { defaultCacheDir, ensureFile } from './src/fetch.ts';
import { readItClassTrib, readItCredPres } from './src/it.ts';
import { tabelaCanonica } from './src/lib.ts';
import type { SoNoIt } from './src/ligacoes.ts';
import { ligar } from './src/ligacoes.ts';
import type { LedgerEntry } from './src/merge.ts';
import { merge, reconcile } from './src/merge.ts';
import { readXlsx } from './src/xlsx.ts';

const here = import.meta.dir;

const { values: args } = parseArgs({
  options: {
    check: { type: 'boolean', default: false },
    'verify-layer': { type: 'boolean', default: false },
    'skip-flyway': { type: 'boolean', default: false },
    cache: { type: 'string' },
    'calculadora-zip': { type: 'string' },
    'it-classtrib': { type: 'string' },
    'it-credpres': { type: 'string' },
    'it-aliquotas-cbs': { type: 'string' },
  },
});

const log = (msg: string): void => console.error(`ibs-cbs-dados: ${msg}`);
const fail = (msg: string): never => {
  console.error(`ibs-cbs-dados: FALHOU: ${msg}`);
  process.exit(1);
};

const sources = (await Bun.file(path.join(here, 'sources.json')).json()) as Sources;
const ledger = ((await Bun.file(path.join(here, 'conflicts.json')).json()) as { entries: LedgerEntry[] }).entries;
const soNoIt = (await Bun.file(path.join(here, 'so-no-it.json')).json()) as SoNoIt;
const curatedRates = (await Bun.file(path.join(here, 'rates.json')).json()) as AliquotasCuradas;
const cacheDir = args.cache ?? defaultCacheDir();
const pin = sources.calculadora;

// 1. artefato da Calculadora
const zip = await ensureFile({
  url: pin.url,
  sha256: pin.zipSha256,
  name: 'calculadora.zip',
  cacheDir,
  local: args['calculadora-zip'],
  log,
});
const unpacked = await unpackCalculadora(zip, pin, cacheDir);
if (args['verify-layer']) {
  const diffId = await layerDiffId(unpacked.tarGz);
  if (diffId !== pin.dockerLayerDiffId) fail(`diff_id da camada ${diffId} difere do fixado ${pin.dockerLayerDiffId}`);
  log(`diff_id da camada confere (${diffId.slice(0, 19)}...)`);
}

// 2. dois caminhos
const distribuido = extractCalculadora(unpacked.db);
let shipped = distribuido;
if (shipped.versao.versaoDb !== pin.versao.versaoDb) {
  fail(`SQLite embarcado é ${shipped.versao.versaoDb}, sources.json fixa ${pin.versao.versaoDb}`);
}
const tableBytes = (t: CalcTables): Record<string, string> =>
  Object.fromEntries(
    Object.entries(t)
      .filter(([k]) => k !== 'versao')
      .map(([k, v]) => [k, tabelaCanonica(v as unknown[])]),
  );
const segundo = pin.segundoCaminho ?? { tipo: 'flyway' };
if (args['skip-flyway'] && segundo.tipo === 'migracoes-com-antecipacao') {
  fail('o .db distribuído tem vigências antecipadas para teste: --skip-flyway não vale para esta versão');
} else if (args['skip-flyway']) {
  log('AVISO: segundo caminho pulado (--skip-flyway); não use para gerar o dataset versionado');
} else if (segundo.tipo === 'migracoes-com-antecipacao') {
  // Em sequência: as duas reconstruções descompactam as migrações na mesma pasta do cache.
  const legal = await bancoComVigenciasLegais(unpacked, pin, cacheDir);
  const antecipado = await rebuildFromFlyway(unpacked.sourceZip, pin.versao.versaoDb, cacheDir, {
    comAfterMigrate: true,
  });
  const a = tableBytes(distribuido);
  const b = tableBytes(extractCalculadora(antecipado));
  const differ = Object.keys(a).filter((k) => a[k] !== b[k]);
  if (differ.length)
    fail(`SQLite embarcado e migrações com o afterMigrate.sql divergem em: ${differ.join(', ')}; o que mais mudou?`);
  shipped = extractCalculadora(legal);
  log(`migrações com o afterMigrate.sql dão o .db distribuído; o dataset sai delas sem ele (${pin.versao.versaoDb})`);
} else if (segundo.tipo === 'db-do-codigo-fonte') {
  // Sem migrações no código-fonte (V0058 em diante): o segundo caminho é o .db que o código-fonte publica, que precisa
  // ser o mesmo arquivo do rootfs e dar as mesmas tabelas. Não é uma reconstrução independente (ver a nota do pin).
  const fromSource = await dbFromSourceZip(unpacked.sourceZip, segundo.pathInSourceZip, pin.db.sha256, cacheDir);
  const a = tableBytes(shipped);
  const b = tableBytes(extractCalculadora(fromSource));
  const differ = Object.keys(a).filter((k) => a[k] !== b[k]);
  if (differ.length) fail(`SQLite do rootfs e do código-fonte divergem em: ${differ.join(', ')}`);
  log(
    `AVISO: código-fonte sem migrações Flyway; o .db publicado no código-fonte é o mesmo do rootfs (${pin.versao.versaoDb}), sem reconstrução independente`,
  );
} else {
  const rebuiltDb = await rebuildFromFlyway(unpacked.sourceZip, pin.versao.versaoDb, cacheDir);
  const rebuilt = extractCalculadora(rebuiltDb);
  const a = tableBytes(shipped);
  const b = tableBytes(rebuilt);
  const differ = Object.keys(a).filter((k) => a[k] !== b[k]);
  if (differ.length) fail(`SQLite embarcado e reconstruído das migrações divergem em: ${differ.join(', ')}`);
  log(`SQLite embarcado e reconstruído das migrações (${pin.versao.versaoDb}) dão as mesmas tabelas`);
}

if (shipped.aliquotasPadrao.length > 0) {
  // Falhar aqui é melhor do que ignorar dado oficial em silêncio: ela teria de ir para o `@sinete/ibs-cbs/aliquotas`.
  fail(`ALIQUOTA_PADRAO tem ${shipped.aliquotasPadrao.length} linha(s): o extrator ainda não leva alíquota por ente`);
}

// 3. IT
const it = sources.it;
const itFile = (p: ItPin, local: string | undefined): Promise<string> =>
  ensureFile({ url: p.url, sha256: p.sha256, name: p.filename.replace(/\s+/g, '_'), cacheDir, local, log });
const itClass = await readItClassTrib(await itFile(it.classTrib, args['it-classtrib']));
const credPres = await readItCredPres(await itFile(it.credPres, args['it-credpres']), it.credPres.id);
const merged = merge(shipped, itClass, { calculadora: pin.id, it: it.classTrib.id }, it.classTrib.date, {
  ledger,
  soNoIt: soNoIt.entries,
  restritos: soNoIt.restritos,
  siglas: new Map(shipped.tiposDfe.map((t) => [t.modelo, t.sigla])),
});
const { unexpected, stale } = reconcile(merged.conflicts, ledger);
if (unexpected.length || stale.length) {
  for (const c of unexpected) {
    console.error(`  novo conflito ${c.id}: calculadora=${JSON.stringify(c.calculadora)} it=${JSON.stringify(c.it)}`);
  }
  for (const l of stale) console.error(`  entrada do ledger que não aconteceu mais: ${l.id}`);
  fail(`${unexpected.length} conflito(s) IT x Calculadora fora do ledger, ${stale.length} entrada(s) velha(s)`);
}
log(`IT x Calculadora: ${merged.conflicts.length} divergência(s), todas revisadas em conflicts.json`);

// Alíquotas: as de 2026 da Calculadora precisam bater com as curadas; a da CBS também com a planilha do IT 2026.002.
const cbsSheet = (await readXlsx(await itFile(it.aliquotasCbs, args['it-aliquotas-cbs'])))[0];
const cbs2026 = cbsSheet?.rows.find((r) => r.A === '2026')?.B;
if (cbs2026 === undefined || Math.abs(Number(cbs2026) * 100 - 0.9) > 1e-9) {
  fail(`IT 2026.002: CBS 2026 = ${cbs2026}, esperado 0,9% (fração 0,009)`);
}
for (const r of shipped.aliquotasDeReferencia) {
  const c = curatedRates.referencia.find(
    (x) => x.tributo === r.tributo && x.vigencia.inicio === r.vigencia.inicio && x.vigencia.fim === r.vigencia.fim,
  );
  if (c?.situacao !== 'oficial' || Number(c.aliquota) !== Number(r.aliquota)) {
    fail(
      `alíquota de referência da Calculadora ${r.tributo} ${r.vigencia.inicio} = ${r.aliquota} sem par igual em rates.json`,
    );
  }
}
for (const c of curatedRates.referencia.filter((x) => x.fontes.includes('calculadora'))) {
  if (!shipped.aliquotasDeReferencia.some((r) => r.tributo === c.tributo && r.vigencia.inicio === c.vigencia.inicio)) {
    fail(`rates.json cita a Calculadora para ${c.tributo} ${c.vigencia.inicio}, mas ela não tem a linha`);
  }
}

// 4. saída
const redutorCurado = (await Bun.file(path.join(here, 'redutor.json')).json()) as RedutorCurado;
const ligacoes = ligar({ ...shipped, classTrib: merged.classTrib }, soNoIt);
const tables: TabelasDoDataset = {
  cst: merged.cst,
  classTrib: merged.classTrib,
  tratamentos: shipped.tratamentos,
  credPres: credPres,
  aplicabilidadeNcm: ligacoes.aplicabilidadeNcm,
  aplicabilidadeNbs: shipped.aplicabilidadeNbs,
  anexos: shipped.anexos,
  nfseNbs: shipped.nfseNbs,
  gruposDeAtores: shipped.gruposDeAtores,
  atores: shipped.atores,
  atorClassTrib: ligacoes.atorClassTrib,
  tiposDfe: shipped.tiposDfe,
  redutorCompraGov: tabelaDoRedutor(redutorCurado, shipped.redutorCompraGov),
  transferenciaCbs: shipped.transferenciaCbs,
};
const outputs = await saidas({
  tabelas: tables,
  fontes: [fonteDaCalculadora(pin), fonteDoIt(it.classTrib), fonteDoIt(it.credPres), redutorCurado.fonte],
  aliquotas: curatedRates,
  pins: sources,
});
const datasetSha = sha256DoDataset(outputs);
if (args.check) {
  const differ = await diferentes(outputs);
  if (differ.length) fail(`dados versionados diferem do gerado: ${differ.join(', ')}`);
  log(`--check ok: ${outputs.length} arquivos idênticos (sha256DoDataset ${datasetSha.slice(0, 12)})`);
} else {
  for (const [file, body] of outputs) await Bun.write(file, body);
  log(`gravados ${outputs.length} arquivos; sha256DoDataset ${datasetSha}`);
}
