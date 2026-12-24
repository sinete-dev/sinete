#!/usr/bin/env bun
/**
 * Builder reprodutível do catálogo de rejeições do CT-e (`packages/cte/src/data/rejeicoes-cte.json`).
 *
 * Entrada: os PDFs oficiais de `sources-cte.json` (conferidos pelo sha256), extraídos com `pdftotext -layout`, mais a
 * curadoria de `curadoria-cte.json`. Como o MDF-e, o CT-e não tem tabela consolidada de rejeições: o catálogo é a união
 * das regras de validação do Anexo I (modelos 57, 67 e 64), da Visão Geral (grupos gerais, serviços, eventos e consumo
 * indevido) e das NT posteriores ao MOC 4.00. A
 * numeração das regras recomeça a cada item na Visão Geral e em parte das NT, então o id leva o item (`6.2.1.O06`,
 * `5.002`).
 *
 * A saída fica no `@sinete/cte`, que é privado (ADR 0017). Na publicação ela vai para o `@sinete/rejeicoes/cte`.
 *
 * Uso:
 *   bun tools/rejeicoes-data/cte.ts --pdf-dir <dir com os PDFs> [--check]
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { $ } from 'bun';
import type { RejeicaoCte } from '../../packages/cte/src/rejeicoes/index.ts';
import type { CategoriaRejeicao, DescricaoTabelaRejeicoes } from '../../packages/rejeicoes/src/index.ts';

import type { LinhaDeRegra } from './regras-moc.ts';
import { categorizar, lerRegras, sinaisDeCorte } from './regras-moc.ts';

type Doc = {
  id: string;
  title: string;
  versao: string;
  citation: string;
  url: string;
  file: string;
  sha256: string;
  /** Os trechos com regras: expressões do início e do fim (`null`, até o fim do arquivo). */
  trechos: { from: string; to: string | null }[];
  /** A numeração das regras recomeça a cada item: o id leva o item, nas só com número (`5.002`) ou em todas. */
  regraPorItem?: 'numerica' | 'todas';
};
type Curated = {
  category?: CategoriaRejeicao;
  causaProvavel?: string;
  comoCorrigir?: string;
  referencia?: string;
  orientacao?: string;
};
type Entry = {
  code: string;
  message: string;
  messages?: string[];
  source: string;
  rules: { doc: string; id: string }[];
  category: CategoriaRejeicao;
  causaProvavel?: string;
  comoCorrigir?: string;
  referencia?: string;
  orientacao?: string;
};

const here = import.meta.dir;
const root = path.resolve(here, '../..');
const out = path.join(root, 'packages/cte/src/data/rejeicoes-cte.json');
const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const pdfDir = arg('--pdf-dir') ?? process.env.SINETE_PDF_DIR;
if (!pdfDir) {
  console.error('rejeicoes-data: informe --pdf-dir (ou SINETE_PDF_DIR) com os PDFs de sources-cte.json');
  process.exit(1);
}
if (!Bun.which('pdftotext')) {
  console.error('rejeicoes-data: pdftotext não encontrado (poppler: brew install poppler, apt install poppler-utils)');
  process.exit(1);
}

const sources = (await Bun.file(path.join(here, 'sources-cte.json')).json()) as {
  retrievedAt: string;
  documents: Doc[];
};
const curadoria = (await Bun.file(path.join(here, 'curadoria-cte.json')).json()) as {
  entries: Record<string, Curated>;
  /** Mensagem que o PDF parte no meio (quebra de página, marcador em várias linhas), refeita à mão, com o motivo. */
  correcoes: Record<string, { mensagem: string; motivo: string }>;
  /** Mensagens que a checagem de corte aponta mas estão assim no PDF oficial, com a justificativa. */
  sanityAllow?: Record<string, string>;
  /**
   * Códigos citados nas regras sem a mensagem na mesma célula (a regra de consumo indevido só dá o código 678): a
   * mensagem vem do texto do mesmo documento, citado em `fonte`.
   */
  mensagens?: Record<string, { message: string; source: string; rule: string; doc: string }>;
};

/**
 * As regras H029 a H035 (BP-e do excesso de bagagem) trazem as colunas trocadas, `Rej. 891 Obrig.` no lugar de
 * `Obrig. 891 Rej.`. Volta à ordem das outras, na mesma largura, porque a mensagem se lê pela coluna.
 */
const naOrdem = (l: string): string =>
  l.replace(/\bRej\.(\s+)(\d{3,4})(\s+)Obrig[.,]/, (_, a: string, codigo: string, b: string) => {
    return `Obrig.${a.slice(1)}${codigo}${b.slice(1)}Rej.  `;
  });

// 1. Confere os PDFs e extrai o texto
const texts = new Map<string, string[]>();
const work = await mkdtemp(path.join(tmpdir(), 'sinete-rejeicoes-cte-'));
try {
  for (const d of sources.documents) {
    const file = path.join(pdfDir, d.file);
    const bytes = new Uint8Array(await Bun.file(file).arrayBuffer());
    const sha = new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
    if (sha !== d.sha256) {
      console.error(`rejeicoes-data: ${d.file} com sha256 ${sha}, esperado ${d.sha256}`);
      process.exit(1);
    }
    const txt = path.join(work, `${d.id}.txt`);
    await $`pdftotext -layout ${file} ${txt}`.quiet();
    texts.set(d.id, (await Bun.file(txt).text()).split('\n').map(naOrdem));
  }
} finally {
  await rm(work, { recursive: true, force: true });
}

/** Cabeçalho e rodapé de página e cabeçalho das tabelas de regras, que não encerram a mensagem. */
const isChrome = (l: string): boolean =>
  /^\s*$/.test(l) ||
  /Página \d+ (\/|de) \d+/.test(l) ||
  /^\s*\d{1,3}\s*$/.test(l) ||
  /^\s*Conhecimento de Transporte Eletrônico\s*$/.test(l) ||
  /^\s*Projeto\s*$/.test(l) ||
  /^\s*MOC 4\.00[a-z]?\s*$/.test(l) ||
  /^\s*NT 20\d\d\.\d{3}\b.{0,40}$/.test(l) ||
  /^\s*#?\s*Regra de Validação\s+Aplic/.test(l);

/** Regra das NT: a letra e o número do MOC (`H045a`) ou só o número (`002`). */
const REGRA_DE_NT = /^\s*((?:[A-Z]{1,3})?\d{2,3}[a-z]?)\s/;

// 2. União
const entries = new Map<string, Entry>();
const allRows: LinhaDeRegra[] = [];
for (const doc of sources.documents) {
  const linhas = texts.get(doc.id) ?? [];
  const lidas = doc.trechos.flatMap((t) =>
    lerRegras(
      {
        id: doc.id,
        ...t,
        ...(doc.regraPorItem ? { porItem: doc.regraPorItem } : {}),
        ...(doc.regraPorItem === 'numerica' ? { idDaRegra: REGRA_DE_NT } : {}),
      },
      linhas,
      isChrome,
    ),
  );
  for (const r of lidas) {
    allRows.push(r);
    let e = entries.get(r.code);
    if (!e) {
      e = {
        code: r.code,
        message: r.message,
        source: r.rule ? `${doc.citation}, regra ${r.rule}` : r.item ? `${doc.citation}, item ${r.item}` : doc.citation,
        rules: [],
        category: 'regra-negocio',
      };
      entries.set(r.code, e);
    } else if (r.message !== e.message && !(e.messages ?? []).includes(r.message)) {
      e.messages = [...(e.messages ?? [e.message]), r.message];
    }
    if (r.rule && !e.rules.some((x) => x.doc === doc.id && x.id === r.rule)) e.rules.push({ doc: doc.id, id: r.rule });
  }
}
for (const [code, c] of Object.entries(curadoria.mensagens ?? {})) {
  const e = entries.get(code);
  if (e && e.message !== '') continue;
  const rules = [...(e?.rules ?? [])];
  if (!rules.some((x) => x.doc === c.doc && x.id === c.rule)) rules.push({ doc: c.doc, id: c.rule });
  entries.set(code, { code, message: c.message, source: c.source, rules, category: 'regra-negocio' });
}

// Nenhum código pode sumir em silêncio: toda linha com código e efeito tem que ter virado entrada.
const perdidos = new Set<string>();
for (const linhas of texts.values()) {
  for (const l of linhas) {
    const code = /\b(\d{3,4})\.?\s+Rej\b/.exec(l)?.[1];
    if (code !== undefined && !entries.has(code)) perdidos.add(code);
  }
}
if (perdidos.size > 0) {
  console.error(`rejeicoes-data: códigos com regra e sem mensagem lida: ${[...perdidos].join(', ')}`);
  process.exit(1);
}

for (const [code, c] of Object.entries(curadoria.correcoes)) {
  const e = entries.get(code);
  if (!e) throw new Error(`rejeicoes-data: correção do código ${code}, que não está no catálogo`);
  e.message = c.mensagem;
  delete e.messages;
}

const unknownCurated = Object.keys(curadoria.entries).filter((c) => !entries.has(c));
if (unknownCurated.length > 0) {
  console.error(`rejeicoes-data: curadoria cita códigos fora do catálogo: ${unknownCurated.join(', ')}`);
  process.exit(1);
}
// `orientacao` é o texto para quem emite e só existe sobre uma curadoria completa (causa, correção e regra).
const orientacaoSolta = Object.entries(curadoria.entries)
  .filter(([, c]) => c.orientacao !== undefined && !(c.causaProvavel && c.comoCorrigir && c.referencia))
  .map(([code]) => code);
if (orientacaoSolta.length > 0) {
  console.error(
    `rejeicoes-data: orientacao sem causaProvavel, comoCorrigir e referencia: ${orientacaoSolta.join(', ')}`,
  );
  process.exit(1);
}

// A saída tem o tipo do pacote: um membro renomeado no `@sinete/rejeicoes` quebra a compilação aqui, e não o JSON.
const result: RejeicaoCte[] = [...entries.values()]
  .sort((a, b) => Number(a.code) - Number(b.code))
  .map((e): RejeicaoCte => {
    const c = curadoria.entries[e.code] ?? {};
    return {
      codigo: e.code,
      efeito: 'rejeicao',
      mensagem: e.message,
      ...(e.messages ? { mensagens: e.messages } : {}),
      fonte: e.source,
      regras: e.rules.map((r) => ({ documento: r.doc, id: r.id })),
      categoria: c.category ?? categorizar(e.message),
      ...(c.causaProvavel ? { causaProvavel: c.causaProvavel } : {}),
      ...(c.comoCorrigir ? { comoCorrigir: c.comoCorrigir } : {}),
      ...(c.referencia ? { referencia: c.referencia } : {}),
      ...(c.orientacao ? { orientacao: c.orientacao } : {}),
    };
  });

// 3. Checagem de corte, como no builder da NF-e
const allow = curadoria.sanityAllow ?? {};
const suspects: string[] = [];
for (const e of entries.values()) {
  const leftover = curadoria.correcoes[e.code]
    ? undefined
    : allRows.find((r) => r.code === e.code && r.leftover !== undefined)?.leftover;
  for (const m of e.messages ?? [e.message]) {
    const why = sinaisDeCorte(m, leftover);
    if (why.length > 0 && !allow[e.code]) suspects.push(`${e.code} (${why.join('; ')}): ${m}`);
  }
}
if (suspects.length > 0) {
  console.error(`rejeicoes-data: ${suspects.length} mensagem(ns) com sinal de corte:`);
  for (const x of suspects) console.error(`  ${x}`);
  process.exit(1);
}

const data: DescricaoTabelaRejeicoes & { geradoPor: string; notas: string; rejeicoes: readonly RejeicaoCte[] } = {
  versaoDoFormato: 1,
  versao: sources.retrievedAt.replaceAll('-', '.'),
  geradoPor: 'tools/rejeicoes-data/cte.ts',
  fontes: sources.documents.map((d) => ({
    id: d.id,
    titulo: d.title,
    versao: d.versao,
    citacao: d.citation,
    url: d.url,
    sha256: d.sha256,
    coletadoEm: sources.retrievedAt,
  })),
  notas:
    'CT-e (modelos 57, 64 e 67): união das regras de validação do MOC 4.00 (Anexo I e Visão Geral) e das NT posteriores. Não há tabela consolidada de rejeições, então código que aparece em regras com textos diferentes traz todos em `mensagens`, na ordem dos documentos, e uma regra do MOC que uma NT revogou continua aqui. Mensagem oficial sem ajuste. Os códigos colidem com os da NF-e e com os do MDF-e com outro significado: use este catálogo só para CT-e.',
  rejeicoes: result,
};
const biome = path.join(root, 'node_modules/.bin/biome');
const json = await $`${biome} format --stdin-file-path=${out} < ${new Response(`${JSON.stringify(data, null, 2)}\n`)}`
  .cwd(root)
  .quiet()
  .text();

const counts = new Map<string, number>();
for (const e of result) counts.set(e.categoria, (counts.get(e.categoria) ?? 0) + 1);
console.log(
  `${result.length} códigos do CT-e; categorias: ${[...counts].map(([k, v]) => `${k}=${v}`).join(' ')}; com curadoria: ${result.filter((e) => 'causaProvavel' in e).length}; com orientação: ${result.filter((e) => 'orientacao' in e).length}`,
);

if (process.argv.includes('--check')) {
  const current = await Bun.file(out)
    .text()
    .catch(() => '');
  if (current !== json) {
    console.error(`rejeicoes-data: ${path.relative(root, out)} difere do gerado; rode sem --check e confira o diff`);
    process.exit(1);
  }
  console.log('rejeicoes-data: JSON versionado do CT-e confere com o gerado');
} else {
  await Bun.write(out, json);
  console.log(`gravado ${path.relative(root, out)}`);
}
