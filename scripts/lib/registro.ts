/**
 * Compara o que seria publicado com o que o registry já tem na mesma versão. Versão publicada não se troca, então
 * pular uma versão existente só é certo quando o conteúdo é o mesmo: com outro conteúdo, o release sairia sem a mudança
 * e sem erro. A comparação é arquivo a arquivo, porque o hash do `.tgz` muda com a data e a compressão.
 */
import type { Manifest } from './workspace.ts';

/** Caminho no tarball (sem `package/`) para o conteúdo. */
type Arquivos = ReadonlyMap<string, Uint8Array>;

export async function lerTarball(tgz: Uint8Array): Promise<Arquivos> {
  const arquivos = new Map<string, Uint8Array>();
  for (const [caminho, arquivo] of await new Bun.Archive(tgz).files())
    arquivos.set(caminho.replace(/^[^/]+\//, ''), await arquivo.bytes());
  if (!arquivos.has('package.json')) throw new Error('tarball sem package.json');
  return arquivos;
}

const CAMPOS_DE_DEPENDENCIA = ['dependencies', 'peerDependencies', 'optionalDependencies'] as const;

/**
 * O `package.json` sem a diferença que não é colisão: a faixa que sai de `workspace:^` acompanha a versão do irmão a cada
 * release, e o changesets não sobe quem depende enquanto a faixa publicada ainda aceita a versão atual. A faixa escrita
 * à mão (`workspace:>=`) é comparada como está: subir o piso sem versão nova é colisão. As `devDependencies` não chegam a
 * quem instala.
 */
function manifestoComparavel(texto: Uint8Array, versoes: ReadonlyMap<string, string>): string {
  const { devDependencies: _, ...m } = JSON.parse(new TextDecoder().decode(texto)) as Manifest & {
    devDependencies?: unknown;
  };
  for (const campo of CAMPOS_DE_DEPENDENCIA)
    for (const [dep, faixa] of Object.entries(m[campo] ?? {})) {
      const atual = versoes.get(dep);
      if (atual !== undefined && /^[\^~]/.test(faixa) && Bun.semver.satisfies(atual, faixa))
        (m[campo] as Record<string, string>)[dep] = `${faixa[0]}${atual}`;
    }
  return JSON.stringify(m);
}

/** Arquivos que mudaram, faltam ou sobram, em ordem. Vazio quando o conteúdo é o mesmo. */
export function arquivosDiferentes(
  local: Arquivos,
  publicado: Arquivos,
  versoes: ReadonlyMap<string, string>,
): readonly string[] {
  const iguais = (caminho: string): boolean => {
    const a = local.get(caminho);
    const b = publicado.get(caminho);
    if (a === undefined || b === undefined) return false;
    if (Buffer.compare(a, b) === 0) return true;
    return caminho === 'package.json' && manifestoComparavel(a, versoes) === manifestoComparavel(b, versoes);
  };
  return [...new Set([...local.keys(), ...publicado.keys()])].filter((c) => !iguais(c)).sort();
}

/**
 * O tarball publicado de `nome@versao`, ou `undefined` quando o registry diz que a versão não existe. Só o 404 do pacote
 * e a lista de versões sem esta contam como "não existe": falha de rede, outro status ou resposta fora do formato é
 * erro, para o release parar em vez de adivinhar.
 */
export async function baixarPublicado(
  registry: string,
  nome: string,
  versao: string,
  timeoutMs = 60_000,
): Promise<Uint8Array | undefined> {
  const id = `${nome}@${versao}`;
  const pedir = async (url: string, accept: string): Promise<Response> => {
    try {
      return await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(timeoutMs) });
    } catch (causa) {
      throw new Error(`${id}: o registry não respondeu, e não dá para saber se a versão existe (${url})`, {
        cause: causa,
      });
    }
  };
  const res = await pedir(`${registry}${nome.replace('/', '%2f')}`, 'application/vnd.npm.install-v1+json');
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`${id}: o registry respondeu ${res.status}, e não dá para saber se a versão existe`);
  const doc = (await res.json().catch(() => undefined)) as
    | { name?: unknown; versions?: Record<string, { dist?: { tarball?: unknown; integrity?: unknown } }> }
    | undefined;
  if (doc?.name !== nome || typeof doc.versions !== 'object' || doc.versions === null)
    throw new Error(`${id}: resposta do registry fora do formato, e não dá para saber se a versão existe`);
  const publicada = doc.versions[versao];
  if (publicada === undefined) return undefined;
  const { tarball, integrity } = publicada.dist ?? {};
  if (typeof tarball !== 'string' || typeof integrity !== 'string' || !integrity.startsWith('sha512-'))
    throw new Error(`${id}: publicado, mas o registry não trouxe o endereço e o sha512 do tarball`);
  const pacote = await pedir(tarball, '*/*');
  if (!pacote.ok) throw new Error(`${id}: publicado, mas o tarball respondeu ${pacote.status}`);
  const bytes = await pacote.bytes().catch((causa: unknown) => {
    throw new Error(`${id}: publicado, mas o tarball não veio inteiro`, { cause: causa });
  });
  const obtido = `sha512-${new Bun.CryptoHasher('sha512').update(bytes).digest('base64')}`;
  if (!integrity.split(/\s+/).includes(obtido)) throw new Error(`${id}: o tarball baixado não confere com o sha512`);
  return bytes;
}

export type Situacao =
  | { readonly tipo: 'inexistente' }
  | { readonly tipo: 'igual' }
  | { readonly tipo: 'diferente'; readonly arquivos: readonly string[] };

export async function situacaoNoRegistro(
  registry: string,
  nome: string,
  versao: string,
  tgz: Uint8Array,
  versoes: ReadonlyMap<string, string>,
): Promise<Situacao> {
  const publicado = await baixarPublicado(registry, nome, versao);
  if (publicado === undefined) return { tipo: 'inexistente' };
  const arquivos = arquivosDiferentes(await lerTarball(tgz), await lerTarball(publicado), versoes);
  return arquivos.length === 0 ? { tipo: 'igual' } : { tipo: 'diferente', arquivos };
}

/** Mensagem de uma ou mais colisões, com o que fazer. */
export function mensagemDeColisao(
  colisoes: readonly { readonly id: string; readonly arquivos: readonly string[] }[],
): string {
  const linhas = colisoes.map(({ id, arquivos }) => {
    const resto = arquivos.length > 5 ? ` e mais ${arquivos.length - 5}` : '';
    return `  ${id}: ${arquivos.slice(0, 5).join(', ')}${resto}`;
  });
  return `${colisoes.length} versão(ões) já existe(m) no registry com outro conteúdo:
${linhas.join('\n')}
Versão publicada não se troca. Crie um changeset para cada pacote da lista, rode \`bun run version\`, mergeie, crie as
tags do commit novo e publique de novo.`;
}
