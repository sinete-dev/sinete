import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { baixarPublicado, mensagemDeColisao, situacaoNoRegistro } from './registro.ts';

/** Registry falso: um caso por nome de pacote. */
let servidor: ReturnType<typeof Bun.serve>;
let registry: string;
const VERSOES = new Map([['@sinete/core', '0.3.1']]);

const pacote = (arquivos: Record<string, string>, manifesto: object = {}): Promise<Uint8Array<ArrayBuffer>> =>
  new Bun.Archive(
    Object.fromEntries(
      Object.entries({ 'package.json': JSON.stringify({ name: 'x', ...manifesto }), ...arquivos }).map(([k, v]) => [
        `package/${k}`,
        v,
      ]),
    ),
    { compress: 'gzip' },
  ).bytes();
const sha512 = (b: Uint8Array): string => `sha512-${new Bun.CryptoHasher('sha512').update(b).digest('base64')}`;

let publicado: Uint8Array<ArrayBuffer>;
const documento = (nome: string, dist: object = {}): object => ({
  name: nome,
  versions: { '1.0.0': { dist: { tarball: `${registry}tgz`, integrity: sha512(publicado), ...dist } } },
});

beforeEach(async () => {
  publicado = await pacote({ 'dist/index.js': 'a' }, { dependencies: { '@sinete/core': '^0.3.0' } });
});
beforeAll(() => {
  servidor = Bun.serve({
    port: 0,
    fetch(req): Response {
      const caminho = decodeURIComponent(new URL(req.url).pathname.slice(1));
      switch (caminho) {
        case 'tgz':
          return new Response(publicado);
        case '@sinete/publicado':
          return Response.json(documento(caminho));
        case '@sinete/500':
          return new Response('erro', { status: 500 });
        case '@sinete/html':
          return new Response('<html>manutenção</html>');
        case '@sinete/sem-versoes':
          return Response.json({ name: caminho });
        case '@sinete/outro-nome':
          return Response.json(documento('@sinete/publicado'));
        case '@sinete/sem-hash':
          return Response.json(documento(caminho, { integrity: undefined }));
        case '@sinete/hash-errado':
          return Response.json(documento(caminho, { integrity: sha512(new Uint8Array([1])) }));
        case '@sinete/sem-tarball':
          return Response.json(documento(caminho, { tarball: `${registry}sumiu` }));
        default:
          return Response.json({ error: 'Not found' }, { status: 404 });
      }
    },
  });
  registry = `http://127.0.0.1:${servidor.port}/`;
});
afterAll(() => servidor.stop(true));

const situacao = async (nome: string, versao: string, local: Uint8Array) =>
  situacaoNoRegistro(registry, nome, versao, local, VERSOES);

describe('situacaoNoRegistro', () => {
  test('mesmo conteúdo em outro .tgz: igual, para repetir um release interrompido', async () => {
    const local = await pacote({ 'dist/index.js': 'a' }, { dependencies: { '@sinete/core': '^0.3.0' } });
    const recomprimido = Bun.gzipSync(Bun.gunzipSync(local), { level: 1 });
    expect(sha512(recomprimido)).not.toBe(sha512(publicado));
    expect(await situacao('@sinete/publicado', '1.0.0', recomprimido)).toEqual({ tipo: 'igual' });
  });

  test('a faixa do irmão que ainda aceita a versão atual não é diferença', async () => {
    const local = await pacote({ 'dist/index.js': 'a' }, { dependencies: { '@sinete/core': '^0.3.1' } });
    expect(await situacao('@sinete/publicado', '1.0.0', local)).toEqual({ tipo: 'igual' });
    const velho = situacaoNoRegistro(
      registry,
      '@sinete/publicado',
      '1.0.0',
      local,
      new Map([['@sinete/core', '0.4.0']]),
    );
    expect(await velho).toEqual({ tipo: 'diferente', arquivos: ['package.json'] });
  });

  test('a faixa escrita à mão conta como está, mesmo aceitando a versão atual', async () => {
    publicado = await pacote({}, { dependencies: { '@sinete/core': '>=0.3.0' } });
    for (const [faixa, tipo] of [
      ['>=0.3.0', 'igual'],
      ['>=0.3.1', 'diferente'],
      ['^0.3.1', 'diferente'],
    ] as const) {
      const local = await pacote({}, { dependencies: { '@sinete/core': faixa } });
      expect((await situacao('@sinete/publicado', '1.0.0', local)).tipo).toBe(tipo);
    }
  });

  test('devDependencies não contam: não chegam a quem instala', async () => {
    const manifesto = { dependencies: { '@sinete/core': '^0.3.0' }, devDependencies: { typescript: '^6.0.0' } };
    const local = await pacote({ 'dist/index.js': 'a' }, manifesto);
    expect(await situacao('@sinete/publicado', '1.0.0', local)).toEqual({ tipo: 'igual' });
  });

  test('conteúdo mudado, arquivo a mais e arquivo a menos: diferente, com os nomes', async () => {
    const local = await pacote({ 'dist/index.js': 'b', 'dist/novo.js': '' }, { license: 'Apache-2.0' });
    expect(await situacao('@sinete/publicado', '1.0.0', local)).toEqual({
      tipo: 'diferente',
      arquivos: ['dist/index.js', 'dist/novo.js', 'package.json'],
    });
    const menor = await pacote({}, { dependencies: { '@sinete/core': '^0.3.0' } });
    expect(await situacao('@sinete/publicado', '1.0.0', menor)).toEqual({
      tipo: 'diferente',
      arquivos: ['dist/index.js'],
    });
  });

  test('pacote ou versão que o registry não tem: inexistente', async () => {
    expect(await situacao('@sinete/nunca', '1.0.0', publicado)).toEqual({ tipo: 'inexistente' });
    expect(await situacao('@sinete/publicado', '1.0.1', publicado)).toEqual({ tipo: 'inexistente' });
  });
});

describe('resposta que não decide para o release, e nunca vira "não existe"', () => {
  test.each([
    ['@sinete/500', 'o registry respondeu 500'],
    ['@sinete/html', 'fora do formato'],
    ['@sinete/sem-versoes', 'fora do formato'],
    ['@sinete/outro-nome', 'fora do formato'],
    ['@sinete/sem-hash', 'não trouxe o endereço e o sha512'],
    ['@sinete/hash-errado', 'não confere com o sha512'],
    ['@sinete/sem-tarball', 'o tarball respondeu 404'],
  ])('%s', async (nome, mensagem) => {
    await expect(baixarPublicado(registry, nome, '1.0.0')).rejects.toThrow(mensagem);
  });

  test('conexão recusada', async () => {
    const morto = Bun.serve({ port: 0, fetch: () => new Response() });
    const url = `http://127.0.0.1:${morto.port}/`;
    await morto.stop(true);
    await expect(baixarPublicado(url, '@sinete/x', '1.0.0')).rejects.toThrow('o registry não respondeu');
  });
});

test('a mensagem traz o pacote, a versão, os arquivos e o que fazer', () => {
  const texto = mensagemDeColisao([{ id: '@sinete/x@1.0.0', arquivos: ['1', '2', '3', '4', '5', '6', '7'] }]);
  expect(texto).toContain('@sinete/x@1.0.0: 1, 2, 3, 4, 5 e mais 2');
  expect(texto).toContain('Crie um changeset');
});
