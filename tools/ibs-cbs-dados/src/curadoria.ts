/**
 * Saída do extrator e tabelas curadas à mão a partir de ato oficial: as alíquotas (`rates.json`) e o redutor de compras
 * governamentais (`redutor.json`). Fica separado do `extract.ts` porque estas duas mudam por resolução do Senado, sem
 * Calculadora nova: o `curadoria.ts` refaz só elas, sobre as tabelas já versionadas, sem precisar do zip fixado.
 */
import path from 'node:path';
import { $ } from 'bun';
import type {
  FonteDoDataset,
  ManifestoDoDataset,
  NomeDaTabela,
  RegistroRedutorCompraGov,
  TabelasDoDataset,
  Vigencia,
} from '../../../packages/ibs-cbs-dados/src/types.ts';
import type { CalculadoraPin } from './artifact.ts';
import { canonicalPretty, sha256, tabelaCanonica } from './lib.ts';

const root = path.resolve(import.meta.dir, '../../..');
export const DIRETORIO_DOS_DADOS = path.join(root, 'packages/ibs-cbs-dados/src/data');
export const ARQUIVO_DAS_ALIQUOTAS = path.join(root, 'packages/ibs-cbs/src/aliquotas/data/rates.json');
const ARQUIVO_DO_MANIFESTO = path.join(DIRETORIO_DOS_DADOS, 'manifest.json');

export interface ItPin {
  readonly id: string;
  readonly title: string;
  readonly version: string;
  readonly date: string;
  readonly url: string;
  readonly filename: string;
  readonly sha256: string;
}
export interface Sources {
  readonly calculadora: CalculadoraPin;
  readonly it: { readonly classTrib: ItPin; readonly credPres: ItPin; readonly aliquotasCbs: ItPin };
}
export interface AliquotaCurada {
  readonly tributo: string;
  readonly vigencia: Vigencia;
  readonly situacao: 'oficial' | 'desconhecida';
  readonly aliquota: string | null;
  readonly legal: string;
  readonly nota?: string;
  readonly fontes: readonly string[];
}
export interface AliquotasCuradas {
  readonly fontesLegais: readonly { id: string; titulo: string; url: string }[];
  readonly referencia: readonly AliquotaCurada[];
}
export interface RedutorCurado {
  readonly fonte: FonteDoDataset;
  readonly redutor: readonly { readonly vigencia: Vigencia; readonly pRedutor: string; readonly legal: string }[];
}

export const fonteDaCalculadora = (pin: CalculadoraPin): FonteDoDataset => ({
  id: pin.id,
  tipo: 'CALCULADORA_OFFLINE',
  titulo: pin.title,
  versao: pin.versao.versaoDb,
  data: pin.versao.dataVersaoDb,
  url: pin.url,
  sha256: pin.zipSha256,
  pins: {
    'calculadora.tar.gz': pin.entries['calculadora.tar.gz'] ?? '',
    'codigo-fonte-backend.zip': pin.entries['codigo-fonte-backend.zip'] ?? '',
    dockerLayerDiffId: pin.dockerLayerDiffId,
    [pin.db.pathInTar]: pin.db.sha256,
    versaoApp: pin.versao.versaoApp,
  },
  notas: pin.versao.descricaoVersaoDb,
});

export const fonteDoIt = (p: ItPin): FonteDoDataset => ({
  id: p.id,
  tipo: 'IT',
  titulo: p.title,
  versao: p.version,
  data: p.date,
  url: p.url,
  sha256: p.sha256,
});

/**
 * A tabela do redutor a partir da curadoria. `daCalculadora` é a tabela que ela traz: o 0 dela quer dizer "sem redutor
 * carregado" e é ignorado, mas um valor diferente de 0 que contrarie a curadoria falha, para alguém olhar o ato.
 */
export function tabelaDoRedutor(
  curado: RedutorCurado,
  daCalculadora: readonly RegistroRedutorCompraGov[],
): RegistroRedutorCompraGov[] {
  let anterior = '';
  for (const r of curado.redutor) {
    const { inicio, fim } = r.vigencia;
    if (inicio <= anterior || (fim !== null && fim < inicio))
      throw new Error(`redutor.json: vigência fora de ordem em ${inicio}`);
    anterior = fim ?? '9999-12-31';
  }
  for (const c of daCalculadora) {
    if (Number(c.pRedutor) === 0) continue;
    const r = curado.redutor.find(
      (x) => x.vigencia.inicio <= c.vigencia.inicio && c.vigencia.inicio <= (x.vigencia.fim ?? '9999-12-31'),
    );
    if (!r || Number(r.pRedutor) !== Number(c.pRedutor)) {
      throw new Error(
        `redutor da Calculadora em ${c.vigencia.inicio} é ${c.pRedutor}, redutor.json tem ${r?.pRedutor ?? 'nada'}`,
      );
    }
  }
  return curado.redutor.map((r) => ({ chave: r.vigencia.inicio, pRedutor: r.pRedutor, vigencia: r.vigencia }));
}

/** Os arquivos gerados (caminho e conteúdo já formatado): uma tabela por arquivo, o manifesto e as alíquotas. */
export async function saidas(entrada: {
  readonly tabelas: TabelasDoDataset;
  readonly fontes: readonly FonteDoDataset[];
  readonly aliquotas: AliquotasCuradas;
  readonly pins: Sources;
}): Promise<[string, string][]> {
  const { tabelas, fontes, aliquotas, pins } = entrada;
  for (const [name, records] of Object.entries(tabelas) as [NomeDaTabela, readonly { chave: string }[]][]) {
    const keys = new Set(records.map((r) => r.chave));
    if (keys.size !== records.length) throw new Error(`tabela ${name} com chave repetida`);
  }
  const files: [string, string][] = [];
  const tableManifest = (Object.keys(tabelas) as NomeDaTabela[]).map((name) => {
    const body = tabelaCanonica(tabelas[name]);
    files.push([path.join(DIRETORIO_DOS_DADOS, `${name}.json`), body]);
    return { nome: name, registros: tabelas[name].length, sha256: sha256(body) };
  });
  const knownAt =
    fontes
      .map((s) => s.data)
      .sort()
      .at(-1) ?? '';
  const manifest: ManifestoDoDataset = {
    versaoDoFormato: 2,
    versaoDosDados: knownAt.slice(0, 7).replace('-', '.'),
    conhecidoEm: knownAt,
    fontes,
    tabelas: tableManifest,
    sha256DoDataset: sha256(tableManifest.map((t) => `${t.sha256}  ${t.nome}`).join('\n')),
  };
  files.push([ARQUIVO_DO_MANIFESTO, canonicalPretty(manifest)]);

  const semTipo = ({ id, titulo, versao, data, url, sha256 }: FonteDoDataset) => ({
    id,
    titulo,
    versao,
    data,
    url,
    sha256,
  });
  const rateSources = new Map<string, { readonly id: string }>([
    ['calculadora', semTipo(fonteDaCalculadora(pins.calculadora))],
    ['it-aliquotas-cbs', semTipo(fonteDoIt(pins.it.aliquotasCbs))],
    ...aliquotas.fontesLegais.map((s) => [s.id, s] as const),
  ]);
  const usedSources = [...new Set(aliquotas.referencia.flatMap((r) => r.fontes))].sort();
  const fonte = (id: string): { readonly id: string } => {
    const s = rateSources.get(id);
    if (!s) throw new Error(`rates.json cita a fonte ${id}, que não existe`);
    return s;
  };
  files.push([
    ARQUIVO_DAS_ALIQUOTAS,
    canonicalPretty({
      versaoDoFormato: 2,
      versaoDosDados: manifest.versaoDosDados,
      conhecidoEm: knownAt,
      fontes: usedSources.map(fonte),
      referencia: aliquotas.referencia.map((r) => ({ ...r, fontes: r.fontes.map((s) => fonte(s).id) })),
      padrao: [],
    }),
  ]);

  // Formatado pelo Biome do repo (como o tools/rejeicoes-data), para o `bun run format` não reescrever o gerado. Os
  // hashes do manifest são do JSON canônico de cada tabela, não dos bytes do arquivo: a formatação não os altera.
  const biome = path.join(root, 'node_modules/.bin/biome');
  return Promise.all(
    files.map(
      async ([file, body]): Promise<[string, string]> => [
        file,
        await $`${biome} format --stdin-file-path=${file} < ${new Response(body)}`.cwd(root).quiet().text(),
      ],
    ),
  );
}

export function sha256DoDataset(outputs: readonly (readonly [string, string])[]): string {
  const manifesto = outputs.find(([f]) => f === ARQUIVO_DO_MANIFESTO)?.[1] ?? '{}';
  return (JSON.parse(manifesto) as ManifestoDoDataset).sha256DoDataset;
}

/** Os arquivos versionados que diferem do gerado, em caminho relativo à raiz do repo. */
export async function diferentes(outputs: readonly (readonly [string, string])[]): Promise<string[]> {
  const differ: string[] = [];
  for (const [file, body] of outputs) {
    const f = Bun.file(file);
    if (!(await f.exists()) || (await f.text()) !== body) differ.push(path.relative(root, file));
  }
  return differ;
}
