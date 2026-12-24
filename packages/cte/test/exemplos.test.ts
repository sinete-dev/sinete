/**
 * O guia do CT-e (`packages/cte/docs/`) e os exemplos dele (`packages/cte/exemplos/`): cada exemplo roda do começo ao fim
 * contra o simulador, importando os pacotes pelo nome, e escreve exatamente o que a página mostra. O código das páginas é
 * o dos arquivos, inteiro e na ordem.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { contextoDeTempo, relogioDoSistema, relogioFixo } from '@sinete/core';
import { montarCte } from '@sinete/cte';
import { criarEmissorCte } from '@sinete/cte/emissor';
import { gerarHtml } from '@sinete/da';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { certificadoSintetico, pfxSintetico } from '@sinete/sefaz-sim';
import { chaveDaNfe, dados } from '../exemplos/dados.ts';
import { abrirEmissor, primeirasEtapas } from '../exemplos/homologacao.ts';
import { prepararSimulador } from '../exemplos/simulador.ts';
import { dacte } from '../src/da/index.ts';
import { CNPJ_EMIT, chaveDoc, cte } from './helpers/cte.ts';

const PACOTE = path.resolve(import.meta.dir, '..');
const DOCS = path.join(PACOTE, 'docs');
const EXEMPLOS = path.join(PACOTE, 'exemplos');

/** Os programas, com o caminho literal para o tsc conferir os tipos. */
const PROGRAMAS: Readonly<Record<string, () => Promise<unknown>>> = {
  aereo: () => import('../exemplos/aereo.ts'),
  cancelamento: () => import('../exemplos/cancelamento.ts'),
  'carta-de-correcao': () => import('../exemplos/carta-de-correcao.ts'),
  complementar: () => import('../exemplos/complementar.ts'),
  'comprovante-entrega': () => import('../exemplos/comprovante-entrega.ts'),
  'contingencia-automatica': () => import('../exemplos/contingencia-automatica.ts'),
  'contingencia-offline-emissor': () => import('../exemplos/contingencia-offline-emissor.ts'),
  'contingencia-offline': () => import('../exemplos/contingencia-offline.ts'),
  'contingencia-svc': () => import('../exemplos/contingencia-svc.ts'),
  'cte-os': () => import('../exemplos/cte-os.ts'),
  emissor: () => import('../exemplos/emissor.ts'),
  emitir: () => import('../exemplos/emitir.ts'),
  migracao: () => import('../exemplos/migracao.ts'),
  icms: () => import('../exemplos/icms.ts'),
  'insucesso-entrega': () => import('../exemplos/insucesso-entrega.ts'),
  'ibs-cbs': () => import('../exemplos/ibs-cbs.ts'),
  recusas: () => import('../exemplos/recusas.ts'),
  'retomar-pendentes': () => import('../exemplos/retomar-pendentes.ts'),
  'sem-resposta': () => import('../exemplos/sem-resposta.ts'),
  simplificado: () => import('../exemplos/simplificado.ts'),
  substituicao: () => import('../exemplos/substituicao.ts'),
};
/** Módulos que os programas importam, e o do roteiro de homologação, que falaria com a SEFAZ. */
const MODULOS = ['dados', 'homologacao', 'simulador'];

const paginas = new Map<string, string>();
/** O código e a saída que as páginas mostram, por exemplo. */
const codigo = new Map<string, string[]>();
const saida = new Map<string, string>();
let trabalho = '';

beforeAll(async () => {
  for (const f of (await readdir(DOCS)).sort()) paginas.set(f, await readFile(path.join(DOCS, f), 'utf8'));
  for (const texto of paginas.values()) {
    for (const [, tipo, nome = '', corpo = ''] of texto.matchAll(
      /^```(ts exemplos\/|text saída de )([\w-]+)\.ts\n([\s\S]*?)\n```$/gm,
    )) {
      if (tipo === 'ts exemplos/') codigo.set(nome, [...(codigo.get(nome) ?? []), corpo]);
      else saida.set(nome, corpo);
    }
  }
  const work = path.resolve(PACOTE, '../../.work');
  await mkdir(work, { recursive: true });
  trabalho = await mkdtemp(path.join(work, 'exemplos-cte-'));
});
afterAll(() => rm(trabalho, { recursive: true, force: true }));

/** Roda o programa na pasta de trabalho e devolve o que ele escreveu no console. */
async function rodar(programa: () => Promise<unknown>): Promise<string> {
  const linhas: string[] = [];
  const { log } = console;
  const cwd = process.cwd();
  console.log = (...partes: unknown[]): void => {
    linhas.push(partes.map(String).join(' '));
  };
  process.chdir(trabalho);
  try {
    await programa();
  } finally {
    process.chdir(cwd);
    console.log = log;
  }
  return linhas.join('\n');
}

describe('exemplos', () => {
  for (const [nome, programa] of Object.entries(PROGRAMAS)) {
    test(`${nome} escreve o que a página mostra`, async () => {
      expect(await rodar(programa)).toBe(saida.get(nome) as string);
    }, 60_000);
  }

  test('os arquivos que eles gravam são o que as páginas dizem', async () => {
    const ler = (f: string): Promise<string> => readFile(path.join(trabalho, f), 'latin1');
    for (const f of ['10', '10-cancelado', '20', '21', '22', 'aereo', 'os', 'simplificado']) {
      expect(await ler(`dacte-${f}.pdf`)).toStartWith('%PDF');
    }
    const offline = await readFile(path.join(trabalho, 'cte-20.xml'), 'utf8');
    expect(gerarHtml(dacte(offline))).toContain('EMITIDO EM CONTINGÊNCIA OFF-LINE');
    const [proc, cancelado] = await Promise.all(
      ['cte-10-proc.xml', 'cte-10-cancelamento.xml'].map((f) => readFile(path.join(trabalho, f), 'utf8')),
    );
    expect(proc).toStartWith('<cteProc ');
    expect(cancelado).toStartWith('<procEventoCTe ');
  });

  test('os dados são os da fixture dos testes', () => {
    expect(dados as unknown).toEqual(cte());
    expect(chaveDaNfe(3)).toBe(chaveDoc(3));
  });

  test('o CT-e off-line refeito mantém a data e a chave inteira, montado à mão ou pelo emissor', async () => {
    const { gerarPfx, opcoes, relogio } = await prepararSimulador();
    const store = criarMemoriaStore({ relogio });
    const emissor = await criarEmissorCte({ ...(await gerarPfx()), relogio, uf: 'MT', ambiente: 'homologacao', store });
    relogio.avancar(500); // o XML não guarda os milissegundos
    const contingencia = { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso a internet na filial' } as const;
    const original = await emissor.assinar({ ...dados, contingencia });
    const data = /<dhEmi>[^<]+/.exec(original.xml)?.[0] as string;
    relogio.avancar(3 * 3_600_000);
    const doXml = (campo: string) => new Date(new RegExp(`<${campo}>([^<]+)`).exec(original.xml)?.[1] as string);
    const tempo = contextoDeTempo({ emissao: relogioFixo(doXml('dhEmi')) });
    const corrigido = {
      ...dados,
      cCT: original.id.slice(35, 43),
      contingencia: { ...contingencia, dhCont: doXml('dhCont') },
    };
    const refeito = await montarCte(corrigido, { ...opcoes, tempo });
    if (!refeito.ok) throw new Error(JSON.stringify(refeito.ocorrencias));
    const peloEmissor = await emissor.assinar({ cte: corrigido, montagem: { tempo } });
    for (const [chave, xml] of [
      [refeito.valor.chave, refeito.valor.xml],
      [peloEmissor.id, peloEmissor.xml],
    ] as const) {
      expect(xml).toContain(data);
      expect(chave).toBe(original.id);
    }
    await emissor.fechar();
  }, 60_000);

  test('envio sem resposta seguido de 217: o XML fica, e a correção não o troca', async () => {
    const { gerarPfx, relogio, sim } = await prepararSimulador();
    const store = criarMemoriaStore({ relogio });
    const aoDecidir = (): void => undefined;
    const base = { relogio, uf: 'MT', ambiente: 'homologacao', store, aoDecidir } as const;
    const emissor = await criarEmissorCte({ ...(await gerarPfx()), ...base });
    const contingencia = { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso a internet na filial' } as const;
    const entrada = { ...dados, contingencia };
    const gravado = () => store.ler('cte' as never, 'viagem-1');
    const cair = (vezes: number): void =>
      sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeRecepcaoSincV4', vezes });

    // O envio e o reenvio caem, com a consulta respondendo 217 entre os dois.
    cair(2);
    expect((await emissor.emitir('viagem-1', entrada)).tipo).toBe('pendente');
    const original = await gravado();
    expect(original?.xml).toStartWith('<CTe ');
    expect((await emissor.cliente.consultar(original?.id as string)).cStat).toBe('217');

    relogio.avancar(3_600_000);
    cair(2); // uma na retomada, outra no emitir com a correção
    expect((await emissor.retomar('viagem-1'))?.tipo).toBe('pendente');
    const corrigido = { ...entrada, complemento: { xObs: 'Corrigido' } };
    expect((await emissor.emitir('viagem-1', corrigido)).tipo).toBe('pendente');
    expect((await gravado())?.xml).toBe(original?.xml as string);

    expect(await emissor.retomar('viagem-1')).toMatchObject({ tipo: 'autorizado', id: original?.id });
    await emissor.fechar();
  }, 60_000);

  test('o emissor de homologação abre com o PFX da empresa, sem ir à rede', async () => {
    const relogio = relogioDoSistema;
    const ac = await certificadoSintetico({ relogio, papel: 'ac' });
    const titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
    const senha = 'senha-sintetica';
    const emissor = await abrirEmissor({
      pfx: pfxSintetico(titular, senha, { cadeia: [ac] }),
      senha,
      uf: 'MT',
      store: criarMemoriaStore(),
      aoDecidir: () => undefined,
    });
    expect(emissor.titular.cnpj).toBe(CNPJ_EMIT);
    await emissor.fechar();
  }, 60_000);

  test('as primeiras etapas da homologação dão o esperado, e param quando não dão', async () => {
    const { gerarPfx, relogio, sim } = await prepararSimulador();
    const emissor = await criarEmissorCte({
      ...(await gerarPfx()),
      relogio,
      uf: 'MT',
      ambiente: 'homologacao',
      store: criarMemoriaStore({ relogio }),
    });
    const linhas = (await rodar(() => primeirasEtapas(emissor, dados))).split('\n');
    expect(linhas.map((l) => l.split(' ').slice(0, 2).join(' '))).toEqual([
      '1 107',
      '2 217',
      '3 100',
      '4 100',
      'digValConfere: true',
      '5 204',
      'resolução: concluida',
    ]);
    const etapas = (cliente: Partial<typeof emissor.cliente>): Promise<string> =>
      rodar(() => primeirasEtapas({ ...emissor, cliente: { ...emissor.cliente, ...cliente } }, { ...dados, nCT: 11 }));
    const { consultar } = emissor.cliente;
    // A SEFAZ que não devolve o resumo do conteúdo: a etapa 4 não passa só pelo 100.
    await expect(etapas({ consultar: (chave) => consultar(chave) })).rejects.toThrow('etapa 4');
    sim.definirParalisacao('108', 'MT');
    await expect(rodar(() => primeirasEtapas(emissor, dados))).rejects.toThrow('etapa 1: esperado 107, veio 108');
    await emissor.fechar();
  }, 60_000);
});

describe('guia', () => {
  test('todo exemplo está inteiro numa página, e todo programa é testado', async () => {
    const arquivos = (await readdir(EXEMPLOS)).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3));
    expect(arquivos.sort()).toEqual([...Object.keys(PROGRAMAS), ...MODULOS].sort());
    expect([...codigo.keys()].sort()).toEqual(arquivos);
    const semVazias = (s: string): string => s.replace(/\n+/g, '\n').trim();
    for (const nome of arquivos) {
      const arquivo = await readFile(path.join(EXEMPLOS, `${nome}.ts`), 'utf8');
      expect(semVazias((codigo.get(nome) ?? []).join('\n')), nome).toBe(semVazias(arquivo));
    }
  });

  test('não há bloco de TypeScript fora dos exemplos', () => {
    for (const [f, texto] of paginas) expect(texto.match(/^```ts(?! exemplos\/[\w-]+\.ts$).*$/gm), f).toBeNull();
  });

  test('os links resolvem, e o índice chega a todas as páginas', async () => {
    const doIndice = new Set<string>();
    for (const [f, texto] of paginas) {
      for (const [, alvo = ''] of texto.replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s#]+)[^)]*\)/g)) {
        if (alvo.startsWith('https://')) continue; // site de fora: o teste não usa a rede
        const destino = path.resolve(DOCS, alvo);
        const existe = await readdir(path.dirname(destino)).then((nomes) => nomes.includes(path.basename(destino)));
        expect(existe, `${f}: ${alvo}`).toBe(true);
        if (f === 'index.md') doIndice.add(alvo);
      }
    }
    for (const f of paginas.keys()) if (f !== 'index.md') expect(doIndice.has(f), f).toBe(true);
  });

  test('sem travessão e sem parágrafo quebrado à mão', () => {
    const estrutural = /^(\s*$|#|\s*[-*+] |\s*\d+\. |\||```)/;
    for (const [f, texto] of paginas) {
      expect(texto, f).not.toMatch(/[—–]/);
      const linhas = texto.replace(/```[\s\S]*?```/g, '```').split('\n');
      for (const [i, l] of linhas.entries()) {
        const proxima = linhas[i + 1] ?? '';
        const quebrado = l.trim() !== '' && !/^(#|\||```)/.test(l) && !estrutural.test(proxima);
        expect(quebrado, `${f}: ${l}`).toBe(false);
      }
    }
  });
});
