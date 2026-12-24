/**
 * Os caminhos que apagam o XML guardado (`docs/adr/0010-caminhos-que-apagam.md`). Falha quando surge um código da SEFAZ,
 * uma chamada que apaga ou um jeito de produzir `recusado` que a tabela não conhece.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ErroDeTempoEsgotado } from '@sinete/core';
import nfseCatalogo from '../../rejeicoes/src/data/nfse-erros.json' with { type: 'json' };
import nfeCatalogo from '../../rejeicoes/src/data/rejeicoes.json' with { type: 'json' };
import mdfeCatalogo from '../../rejeicoes/src/data/rejeicoes-mdfe.json' with { type: 'json' };
import { manterReenviado, numeroPreso } from '../src/cstat.ts';
import cstat from '../src/data/cstat.json' with { type: 'json' };
import type { Desfecho } from '../src/index.ts';
import { destinoDosBytes } from '../src/index.ts';
import { perfilMdfe } from '../src/mdfe.ts';
import { perfilNfe } from '../src/nfe.ts';
import { perfilNfse } from '../src/nfse.ts';
import tabela from './caminhos.json' with { type: 'json' };

type Tipo = 'nfe' | 'mdfe' | 'nfse';
const codigos = (c: unknown): string[] => {
  const lista = Object.values(c as Record<string, unknown>).find((v) => Array.isArray(v) && v.length > 100) as
    | { codigo: string }[]
    | undefined;
  return [...new Set((lista ?? []).map((r) => r.codigo))];
};
const CATALOGO: Readonly<Record<Tipo, readonly string[]>> = {
  nfe: codigos(nfeCatalogo),
  mdfe: codigos(mdfeCatalogo),
  nfse: codigos(nfseCatalogo),
};

const DSIG = 'http://www.w3.org/2000/09/xmldsig#';
const assinatura = `<Signature xmlns="${DSIG}"><DigestValue>AAAA</DigestValue></Signature>`;
const chave = (mod: string, tpEmis: string): string => `3526091122233300018${'1'}${mod}001000000001${tpEmis}123456780`;
const xml = (tipo: Tipo, mod: string, tpEmis: string): string => {
  if (tipo === 'nfse') {
    const id = `DPS3550308211222333000181${'00001'}${'000000000000001'}`;
    return `<?xml version="1.0" encoding="UTF-8"?><DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01"><infDPS Id="${id}"><tpAmb>2</tpAmb></infDPS>${assinatura}</DPS>`;
  }
  const [raiz, ns] = tipo === 'nfe' ? ['NFe', 'nfe'] : ['MDFe', 'mdfe'];
  return `<${raiz} xmlns="http://www.portalfiscal.inf.br/${ns}"><inf${raiz} Id="${raiz}${chave(mod, tpEmis)}"/>${assinatura}</${raiz}>`;
};

const FASES = {
  /** A primeira resposta ao envio. Se o emissor consulta, a chave não consta. */
  envio: ['codigo'],
  /** A consulta do recibo, depois do 103. Só na NF-e. */
  recibo: ['recibo', 'codigo'],
  /** O envio fica sem resposta, a chave não consta, e o reenvio volta com o código. */
  reenvio: ['sem-resposta', 'codigo'],
  /** O reenvio recebe 103, e o recibo volta com o código. */
  'reenvio com recibo': ['sem-resposta', 'recibo', 'codigo'],
  /** O envio volta com a duplicidade, que a consulta não mostra, e o reenvio volta com o código. */
  'reenvio depois do grupo E': ['duplicidade', 'codigo'],
  /** A retomada reenvia, recebe 103, e o recibo volta com o código. */
  'retomada com recibo': ['recibo', 'codigo'],
  /** A retomada: a chave não consta, e o reenvio volta com o código. */
  retomada: ['codigo'],
} as const;
type Fase = keyof typeof FASES;

/** O que o emissor faz com os bytes quando a SEFAZ responde `codigo` nesta fase. */
async function destino(tipo: Tipo, mod: string, tpEmis: string, fase: Fase, codigo: string): Promise<string> {
  const recusa = { tipo: 'recusado', cStat: codigo, xMotivo: 'x', erros: [], statusHttp: 400 };
  const passos: string[] = [...FASES[fase]];
  const passo = (): unknown => {
    const p = passos.length > 1 ? passos.shift() : passos[0];
    if (p === 'sem-resposta') throw new ErroDeTempoEsgotado('sem resposta', 1);
    if (p === 'duplicidade') return { ...recusa, cStat: '204' };
    return p === 'recibo' ? { tipo: 'pendente', cStat: '103', xMotivo: 'x', referencia: '1' } : recusa;
  };
  const cliente = {
    ambiente: 'homologacao',
    autorizar: async () => passo(),
    aguardarRecibo: async () => passo(),
    consultar: async () => ({ tipo: 'recusado', cStat: '217', xMotivo: 'x' }),
    consultarDps: async () => undefined,
  };
  const perfil = { nfe: perfilNfe, mdfe: perfilMdfe, nfse: perfilNfse }[tipo]();
  const d = (await perfil.enviar(
    cliente as never,
    xml(tipo, mod, tpEmis),
    fase.startsWith('retomada') ? 'retomada' : 'primeiro',
  )) as Desfecho;
  const bytes = destinoDosBytes(d, perfil.indefinido);
  // O número só é livre no `recusado`: ele nunca vem com os bytes guardados.
  if (d.tipo === 'recusado' && bytes !== 'descartar') return `recusado, e os bytes ficam`;
  return bytes;
}

const RAIZ = join(import.meta.dir, '../../..');
const PAGINA = readFileSync(join(RAIZ, 'docs/adr/0010-caminhos-que-apagam.md'), 'utf8');
/** As linhas das tabelas da página, em células. */
const celulas = PAGINA.split('\n')
  .filter((l) => l.startsWith('| '))
  .map((l) =>
    l
      .slice(1, -1)
      .split(' | ')
      .map((c) => c.trim()),
  );
const ehTipo = (s: string | undefined): s is Tipo => s === 'nfe' || s === 'mdfe' || s === 'nfse';
const grupos = new Map(
  celulas.filter((c) => ehTipo(c[0]) && c.length === 3).map(([d, g, cs]) => [`${d} ${g}`, (cs ?? '').split(', ')]),
);

/** Um código que nenhum catálogo tem. */
const DESCONHECIDO: Readonly<Record<Tipo, string>> = { nfe: '7777', mdfe: '7777', nfse: 'E7777' };

function grupo(tipo: Tipo, g: string): string[] {
  const lista = grupos.get(`${tipo} ${g}`);
  if (lista === undefined) throw new Error(`grupo ${g} de ${tipo} fora da página`);
  return lista;
}

/** Os códigos do documento em `E + S`, ou em `tudo - C`. */
function ficam(tipo: Tipo, expressao: string): string[] {
  if (expressao === 'tudo - C') {
    const apagam = new Set(grupo(tipo, 'C'));
    const todos = ['E', 'S', 'M', ...(tipo === 'nfe' ? ['R'] : [])].flatMap((g) => grupo(tipo, g));
    return [...new Set([...CATALOGO[tipo], DESCONHECIDO[tipo], ...todos])].filter((c) => !apagam.has(c)).sort();
  }
  return [...new Set(expressao.split(' + ').flatMap((g) => grupo(tipo, g)))].sort();
}

const linhas = celulas
  .filter((c) => ehTipo(c[0]) && c.length === 6)
  .map(([tipo, modelo, tpEmis, fase, expressao]) => ({
    tipo: tipo as Tipo,
    modelo: modelo as string,
    tpEmis: (tpEmis as string).split(', '),
    fase: fase as Fase,
    ficam: ficam(tipo as Tipo, expressao as string),
  }));

describe('códigos que apagam', () => {
  test('a página cobre todo modelo, forma de emissão e fase, uma vez', () => {
    const tem = linhas.flatMap((l) => l.tpEmis.map((e) => `${l.tipo} ${l.modelo} ${e} ${l.fase}`)).sort();
    const TODAS = Object.keys(FASES) as Fase[];
    const formas: readonly [Tipo, string, readonly string[], readonly Fase[]][] = [
      ['nfe', '55', ['1', '2', '4', '5', '6', '7'], TODAS],
      ['nfe', '65', ['1', '9'], TODAS],
      ['mdfe', '58', ['1', '2'], ['envio', 'reenvio', 'reenvio depois do grupo E', 'retomada']],
      ['nfse', 'DPS', ['-'], ['envio', 'reenvio', 'retomada']],
    ];
    const deve = formas.flatMap(([t, m, es, fs]) => es.flatMap((e) => fs.map((f) => `${t} ${m} ${e} ${f}`))).sort();
    expect(tem).toEqual(deve);
  });

  test.each(linhas.map((l) => [`${l.tipo} ${l.modelo} tpEmis ${l.tpEmis.join(', ')}, ${l.fase}`, l] as const))(
    '%s: só ficam os da página',
    async (_nome, l) => {
      for (const tpEmis of l.tpEmis) {
        const mantidos: string[] = [];
        for (const c of new Set([...CATALOGO[l.tipo], DESCONHECIDO[l.tipo], ...l.ficam])) {
          const d = await destino(l.tipo, l.modelo, tpEmis, l.fase, c);
          if (d === 'manter') mantidos.push(c);
          else expect([c, d]).toEqual([c, 'descartar']);
        }
        expect(mantidos.sort()).toEqual(l.ficam);
      }
    },
  );

  test.each(['nfe', 'mdfe', 'nfse'] as const)('%s: todo código do catálogo foi classificado', (tipo) => {
    expect(CATALOGO[tipo].length).toBeGreaterThan(100);
    const avaliados = new Set<string>(tabela.avaliados[tipo]);
    expect(CATALOGO[tipo].filter((c) => !avaliados.has(c))).toEqual([]);
  });
});

describe('recusas do conteúdo', () => {
  /** Só a norma consolidada: regra de nota técnica pode entrar em produção entre um envio e o outro. */
  const CONSOLIDADAS = {
    nfe: ['moc70-anexo1'],
    mdfe: ['moc300b-anexo1', 'moc300b-visao-geral'],
    nfse: ['anexo-i'],
  } as const;
  type Regra = { documento: string; id?: string; aba?: string; linha?: string };
  const REGRAS = {
    nfe: nfeCatalogo.rejeicoes,
    mdfe: mdfeCatalogo.rejeicoes,
    nfse: nfseCatalogo.erros,
  } as unknown as Record<Tipo, { codigo: string; regras: Regra[] }[]>;

  test.each(['nfe', 'mdfe', 'nfse'] as const)(
    '%s: a página lista os mesmos, e cada um cita a regra oficial',
    (tipo) => {
      const citadas: Readonly<Record<string, string>> = cstat[tipo].doConteudo;
      expect(grupo(tipo, 'C')).toEqual(Object.keys(citadas).sort());
      for (const [codigo, regra] of Object.entries(citadas)) {
        const regras = REGRAS[tipo].find((r) => r.codigo === codigo)?.regras ?? [];
        expect([
          codigo,
          regras.filter((r) => !(CONSOLIDADAS[tipo] as readonly string[]).includes(r.documento)),
        ]).toEqual([codigo, []]);
        const oficiais = regras
          .filter((r) => r.documento !== 'moc300b-visao-geral')
          .map((r) => r.id ?? `${r.aba} ${r.linha}`);
        expect([codigo, regra]).toEqual([codigo, [...new Set(oficiais)].join(', ')]);
      }
    },
  );

  test('os descartados na classificação não voltam para a lista (o catálogo não traz a coluna Obrig./Facul.)', () => {
    for (const [motivo, porTipo] of Object.entries(tabela.foraDoConteudo))
      for (const [tipo, codigos] of Object.entries(porTipo as Record<Tipo, string[]>))
        expect([motivo, codigos.filter((c) => Object.hasOwn(cstat[tipo as Tipo].doConteudo, c))]).toEqual([motivo, []]);
  });

  test.each(['nfe', 'mdfe', 'nfse'] as const)('%s: nenhum está também entre os que seguram', (tipo) => {
    const c = cstat[tipo];
    const seguram = new Set<string>([
      ...c.duplicidade,
      ...c.loteEmProcessamento,
      ...c.semVeredito,
      ...c.mesmoXmlPodePassar,
      ...c.mudaComOMomento,
      ...('recusaDoRecibo' in c ? c.recusaDoRecibo : []),
    ]);
    expect(Object.keys(c.doConteudo).filter((x) => seguram.has(x))).toEqual([]);
  });

  test('NFS-e com mais de um erro: basta um fora da lista para o XML ficar', () => {
    const d: Desfecho = {
      documento: 'nfse',
      tipo: 'recusado',
      id: '1',
      cStat: 'E0096',
      xMotivo: 'x',
      bruto: undefined,
    };
    const erro = (codigo: string) => ({ codigo, descricao: codigo });
    expect(manterReenviado('nfse', d, [erro('E0096'), erro('E0431')]).tipo).toBe('recusado');
    expect(manterReenviado('nfse', d, [erro('E0096'), erro('E7777')])).toMatchObject({
      tipo: 'pendente',
      cStat: 'E7777',
    });
  });
});

describe('número preso', () => {
  test.each(['nfe', 'mdfe', 'nfse'] as const)(
    '%s: a recusa que esperar não resolve segura o reenvio e avisa',
    (tipo) => {
      const { mesmoXmlPodePassar, mudaComOMomento, naoPassaSozinha } = cstat[tipo];
      const seguram = new Set<string>([...mesmoXmlPodePassar, ...mudaComOMomento]);
      expect(seguram.size).toBe(mesmoXmlPodePassar.length + mudaComOMomento.length);
      for (const cStat of naoPassaSozinha) {
        expect([cStat, seguram.has(cStat)]).toEqual([cStat, true]);
        const d: Desfecho = {
          documento: tipo,
          tipo: 'recusado',
          id: '1',
          cStat,
          xMotivo: 'x',
          bruto: undefined,
        };
        expect([cStat, numeroPreso(tipo, manterReenviado(tipo, d))]).toEqual([cStat, 'reenvio-recusado']);
      }
    },
  );

  test.each([
    ['nfe', ['7777', '778', '305', '1041'], ['108', '656', '203', '164', '204']],
    ['mdfe', ['7777', '677'], ['108', '611', '682', '204']],
    ['nfse', ['E7777', 'E0204'], ['E0008', 'E0119', 'E0014']],
  ] as const)(
    '%s: a recusa que o pacote não classifica também avisa, e a que pode passar, não',
    (tipo, prendem, passam) => {
      const preso = (cStat: string) =>
        numeroPreso(tipo, {
          documento: tipo,
          tipo: 'pendente',
          id: '1',
          motivo: 'consulta-indefinida',
          podeImprimir: false,
          naoConsta: true,
          cStat,
          bruto: undefined,
        });
      expect(prendem.map(preso)).toEqual(prendem.map(() => 'reenvio-recusado'));
      expect(passam.map(preso)).toEqual(passam.map(() => undefined));
    },
  );

  test.each([
    [['E0119', 'E0240'], 'E0240', 'reenvio-recusado'],
    [['E1206', 'E7777', 'E0240'], 'E7777', 'reenvio-recusado'],
    [['E0431', 'E0119', 'E0240'], 'E0240', 'reenvio-recusado'],
    [['E0431', 'E0119'], 'E0119', undefined],
  ] as const)('nfse: na lista %j, o desfecho leva %s, o código que prende o número', (codigos, cStat, aviso) => {
    const lista = codigos.map((codigo) => ({ codigo, descricao: `texto de ${codigo}` }));
    const [primeiro] = lista;
    if (primeiro === undefined) throw new Error('lista vazia');
    const d = manterReenviado<unknown, unknown>(
      'nfse',
      {
        documento: 'nfse',
        tipo: 'recusado',
        id: '1',
        cStat: primeiro.codigo,
        xMotivo: primeiro.descricao,
        bruto: undefined,
      },
      lista,
    );
    expect(d).toMatchObject({ tipo: 'pendente', cStat, xMotivo: `texto de ${cStat}` });
    expect(numeroPreso('nfse', d)).toBe(aviso);
  });

  test('outro documento com o mesmo emissor (o CT-e) fica com o aviso comum', () => {
    const d = {
      documento: 'cte',
      tipo: 'pendente',
      id: '1',
      motivo: 'consulta-indefinida',
      naoConsta: true,
      cStat: '7777',
    };
    expect(numeroPreso('cte' as never, d as never)).toBeUndefined();
  });
});

describe('chamadas que apagam', () => {
  const SRC = 'packages/emissor/src';
  // O store de memória e a suíte de contrato são os stores, não quem decide apagar.
  const arquivos = [...new Bun.Glob('**/*.ts').scanSync(join(RAIZ, SRC))].filter(
    (a) => a !== 'memoria.ts' && a !== 'contrato.ts',
  );
  const achar = (rx: RegExp): string[] =>
    arquivos
      .flatMap((a) =>
        readFileSync(join(RAIZ, SRC, a), 'utf8')
          .split('\n')
          .flatMap((l, i) => (rx.test(l) && !/^\s*(\*|\/\/|\/\*)/.test(l) ? [`${SRC}/${a}:${i + 1}`] : [])),
      )
      .sort();
  const naPagina = (secao: string): string[] => {
    const corpo = PAGINA.split(/^## /m).find((s) => s.startsWith(secao)) ?? '';
    return [...corpo.matchAll(/^\| `([^`]+\.ts:\d+)`/gm)].map((m) => m[1] as string).sort();
  };

  // Se só a linha mudou de lugar, atualize a página. Se a chamada é nova, justifique-a lá.
  test('todo descartar e concluir está na página, na linha certa', () => {
    expect(achar(/\.(descartar|concluir)\b/)).toEqual(naPagina('As chamadas que apagam'));
  });

  test('cada caminho da página aponta para um teste que existe', () => {
    const corpo = PAGINA.split(/^## /m).find((s) => s.startsWith('O teste de cada caminho')) ?? '';
    const citados = [...corpo.matchAll(/\| `([^`]+\.ts)` \| `([^`]+)` \|$/gm)];
    expect(citados.length).toBeGreaterThan(15);
    for (const [, arquivo, nome] of citados)
      expect(readFileSync(join(RAIZ, arquivo as string), 'utf8')).toContain(nome as string);
  });

  test('desfecho recusado de documento só nasce no recusado() de cada perfil', () => {
    const literais = achar(/tipo: 'recusado',/).map((l) => l.replace(/:\d+$/, ''));
    // `evento.ts` monta o desfecho de evento, que não passa pelo store.
    expect(literais).toEqual(['evento.ts', 'mdfe.ts', 'nfe.ts', 'nfse.ts'].map((a) => `${SRC}/${a}`));
  });

  test('todo recusado de documento está na página, na linha certa', () => {
    expect(achar(/\brecusado\(/)).toEqual(naPagina('Onde nasce o `recusado`'));
  });
});
