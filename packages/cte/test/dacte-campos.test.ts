/**
 * O DACTE contra o XML, campo a campo: todo valor do CT-e sai impresso, também no tamanho máximo do leiaute e com os
 * grupos repetidos por várias folhas. O que não sai está em `NAO_SAI`, com o motivo.
 */
import { describe, expect, test } from 'bun:test';
import type { ComplexType, Particle, SimpleType } from '@sinete/schemas';
import { conferirTipoSimples, ehComplexType, ehElementParticle, ehWildcard } from '@sinete/schemas';
import { dacte } from '../src/da/index.ts';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../src/index.ts';
import { montarCte, montarCteOs, montarCteSimplificado } from '../src/index.ts';
import { TCTe_infCte } from '../src/schemas/4.00.ts';
import { TCTeOS_infCte } from '../src/schemas/os/4.00.ts';
import { TCTeSimp_infCte } from '../src/schemas/simplificado/4.00.ts';
import { opcoes } from './helpers/cte.ts';
import { conferirFolhas, deProducao, textosDe } from './helpers/dacte.ts';
import type { Entrada } from './helpers/entradas.ts';
import { ENTRADAS } from './helpers/entradas.ts';
import { assinar, certificado } from './helpers/sim.ts';

/** O que o Anexo II (itens 3 e 4) não põe no DACTE, pelo fim do caminho. */
const NAO_SAI: readonly string[] = [
  // Códigos de município, de país e de documento, que o DACTE troca pelo nome da entrada.
  ...['cMun', 'cMunEnv', 'cMunIni', 'cMunFim', 'cPais', 'tpDoc'],
  // A rota de entrega, o valor líquido e a troca do tomador na substituição.
  ...['xRota', 'vTPrestLiq', 'vPrestLiq', 'indAlteraToma'],
  // Partes da chave de acesso, que sai inteira, e os códigos que só escolhem o que imprimir.
  ...['ide/cUF', 'cCT', 'cDV', 'tpImp', 'toma4/toma', 'indSN', 'infGTVe/Comp/tpComp'],
  // Indicadores do emitente, do tomador e do pagamento antecipado.
  ...['CRT', 'indIEToma', 'procEmi', 'IEST', 'tpPagAnt', 'infRespTec/CNPJ', 'infRespTec/fone', 'dhCont', 'UFEnv'],
  // De quem emite e do envio.
  ...['verProc', 'xMunEnv', 'xEmi', 'email', 'xFant', 'autXML/CPF', 'xContato', 'ide/xJust'],
  // Só o modal aéreo tem campo para a retirada e a característica do serviço.
  ...['ide/retira', 'xDetRetira', 'xCaracSer', 'xCaracAd'],
  // Previsão de entrega e cálculo do frete.
  ...[
    'tpPer',
    'tpHor',
    'dProg',
    'hProg',
    'hIni',
    'hFim',
    'noPeriodo/dIni',
    'noPeriodo/dFim',
    'dPrev',
    'origCalc',
    'destCalc',
  ],
  // Do imposto e da carga, o que o quadro do modelo não tem.
  ...['cBenef', 'vICMSDeson', 'vCred', 'vTotTrib', 'vCargaAverb'],
  // O modelo não tem quadro para o IBS e a CBS: nas observações vão a base e os totais, sem as alíquotas nem as partes.
  ...['pIBSUF', 'pIBSMun', 'pCBS', 'pIBSSN', 'pCBSSN', 'vIBSUF', 'vIBSMun', 'vDif', 'vDevTrib', 'indDoacao'],
  // Na tabela de prestações do Simplificado saem os valores de cada uma, sem a classificação nem a base.
  ...['det/IBSCBS/CST', 'det/IBSCBS/cClassTrib', 'det/IBSCBS/gIBSCBS/vBC'],
  // Volumes e cubagem têm campo próprio, só com o número. O tipo da medida sai nas outras quantidades.
  'infQ/tpMed',
  // Dos documentos, a tabela tem o tipo, o emitente, a série e o número.
  ...['dEmi', 'nCFOP', 'nPed', 'nRoma', 'vBC', 'vICMS', 'vBCST', 'vST', 'vProd', 'vNF', 'nPeso'].map(
    (n) => `infNF/${n}`,
  ),
  ...['PIN', 'infOutros/dEmi', 'infOutros/vDocFisc', 'idDocAntPap/dEmi'],
  ...['xNome', 'IE', 'UF'].map((n) => `emiDocAnt/${n}`),
  // Dos modais: o endereço da ferrovia e, do dono do veículo, tudo menos o documento e o registro.
  ...['prop/xNome', 'prop/IE', 'prop/UF', 'prop/tpProp'],
  ...['xLgr', 'nro', 'xBairro', 'xMun', 'CEP', 'UF'].map((n) => `enderFerro/${n}`),
];
/** Grupos inteiros sem quadro: fatura, partilha do ICMS com a UF de fim, ordens de coleta e as unidades de cada documento. */
const GRUPOS_QUE_NAO_SAEM: readonly string[] = [
  'cobr',
  'ICMSUFFim',
  'occ',
  'gRed',
  'gEstornoCred',
  'infUnidTransp',
  'infUnidCarga',
];
/** Sai pelo nome, e não pelo código. */
const PELO_NOME: readonly string[] = ['/ide/modal', '/infQ/cUnid'];
const declarado = (caminho: string): string | undefined =>
  GRUPOS_QUE_NAO_SAEM.find((g) => caminho.includes(`/${g}/`)) ?? NAO_SAI.find((fim) => caminho.endsWith(`/${fim}`));
const naoSai = (caminho: string): boolean => declarado(caminho) !== undefined;
/** O que foi declarado e nenhuma entrada mostrou que não sai. */
const sobram: Set<string> = new Set([...NAO_SAI, ...GRUPOS_QUE_NAO_SAEM]);

const elementos = (
  p: Particle | undefined,
): readonly { readonly e: string; readonly t: ComplexType | SimpleType }[] => {
  if (p === undefined || ehWildcard(p)) return [];
  return ehElementParticle(p) ? [p] : p.i.flatMap(elementos);
};

function tipoSimples(raiz: ComplexType, caminho: readonly string[]): SimpleType | undefined {
  let tipo: ComplexType | SimpleType | undefined = raiz;
  for (const nome of caminho) {
    if (tipo === undefined || !ehComplexType(tipo)) return undefined;
    tipo = elementos(tipo.c).find((x) => x.e === nome)?.t;
  }
  return tipo === undefined || ehComplexType(tipo) ? undefined : tipo;
}

const aceita = (tipo: SimpleType, valor: string): boolean => {
  const ocorrencias: Parameters<typeof conferirTipoSimples>[3] = [];
  conferirTipoSimples(tipo, valor, '', ocorrencias);
  return ocorrencias.length === 0;
};

/** O maior valor que o campo aceita: texto com uma marca só dele, que se conta na folha, ou a quantia com mais dígitos. */
function maior(tipo: SimpleType, atual: string, n: number): string {
  const marca = `C${n}Z`;
  if (tipo.mx !== undefined && aceita(tipo, 'A b C')) {
    let v = marca;
    while (v.length + marca.length + 1 <= tipo.mx) v += ` ${marca}`;
    if (aceita(tipo, v)) return v;
  }
  const casas = /^\d+(\.\d+)$/.exec(atual)?.[1];
  for (let digitos = 15; casas !== undefined && digitos > 0; digitos--) {
    const v = `9${n}`.repeat(15).slice(0, digitos) + casas;
    if (aceita(tipo, v)) return v;
  }
  return atual;
}

/** Cada folha do `infCte`, na ordem, com a chance de trocar o valor. */
function percorrer(xml: string, folha: (caminho: string, valor: string) => string): string {
  const pilha: string[] = [];
  return xml.replace(/<(\/?)([\w:]+)([^>]*?)(\/?)>([^<]*)/g, (tudo, fecha, nome, atributos, vazio, valor) => {
    if (fecha !== '') {
      pilha.pop();
      return tudo;
    }
    pilha.push(nome);
    const caminho = pilha.join('/');
    if (vazio !== '') pilha.pop();
    return valor.trim() === '' || pilha[1] !== 'infCte' ? tudo : `<${nome}${atributos}>${folha(caminho, valor)}`;
  });
}

const VEZES = 40;
/** Repete os grupos que o leiaute deixa repetir, para o DACTE passar da primeira folha. */
const repetido = (xml: string): string =>
  [
    'infNFe',
    'infNF',
    'infOutros',
    'idDocAntPap',
    'detCont',
    'ferroEnv',
    'Comp',
    'veicNovos',
    'peri',
    'infDocRef',
    'seg',
  ]
    .filter((g) => g !== 'seg' || xml.includes('<CTeOS'))
    .reduce((x, g) => x.replace(new RegExp(`<${g}>.*?</${g}>`, 's'), (bloco) => bloco.repeat(VEZES)), xml);

const raizDe = (xml: string): ComplexType =>
  xml.includes('<CTeOS') ? TCTeOS_infCte : xml.includes('<CTeSimp') ? TCTeSimp_infCte : TCTe_infCte;

const noMaximo = (xml: string): string => {
  const raiz = raizDe(xml);
  let n = 0;
  return percorrer(xml, (caminho, valor) => {
    const tipo = tipoSimples(raiz, caminho.split('/').slice(2));
    return tipo === undefined ? valor : maior(tipo, valor, ++n);
  });
};

const limpo = (s: string): string => s.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();
const vezes = (s: string, parte: string): number => s.split(parte).length - 1;

/** Os valores do XML que não estão no DACTE. */
function perdidos(xml: string): string[] {
  const doc = dacte(xml);
  conferirFolhas(doc);
  const impresso = limpo(textosDe(doc).join(' '));
  const falta: string[] = [];
  percorrer(xml, (caminho, valor) => {
    const marca = /^C\d+Z/.exec(valor)?.[0];
    const data = valor.replace(/^(\d{4})-(\d\d)-(\d\d).*/, '$3$2$1');
    const formas = [valor, data, ...(/^\d+\.\d+$/.test(valor) ? [valor.replace(/\.?0+$/, '')] : [])];
    const saiu =
      marca === undefined
        ? formas.some((f) => impresso.includes(limpo(f)))
        : vezes(impresso, marca) >= vezes(valor, marca);
    if (!saiu && !naoSai(caminho) && !PELO_NOME.some((fim) => caminho.endsWith(fim)))
      falta.push(`${caminho}: ${valor.slice(0, 40)}`);
    return valor;
  });
  return falta;
}

/** Outros valores para o campo: os da lista do leiaute, ou o mesmo com as letras e os algarismos trocados. */
function outros(tipo: SimpleType | undefined, valor: string): readonly string[] {
  const daLista = tipo?.e?.filter((v) => v !== valor) ?? [];
  if (daLista.length > 0) return daLista;
  const girar = (v: string): string =>
    v.replace(/\d/g, (d) => String((Number(d) + 1) % 10)).replace(/[A-Z]/gi, (l) => (/z/i.test(l) ? 'a' : 'Z'));
  // Na data e na hora, só o último algarismo do dia e do minuto, para o valor seguir existindo.
  const data = /^(\d{4}-\d\d-[01])\d(.*)$|^(\d{4}-\d\d-2)\d(.*)$/.exec(valor);
  if (data !== null) return [`${data[1] ?? data[3]}${valor[9] === '4' ? '5' : '4'}${data[2] ?? data[4]}`];
  return [girar(valor)];
}

/** Os campos que se pode trocar no XML sem mudar nada no DACTE: o que o desenho não lê, sem depender de coincidência. */
function semEfeito(xml: string): string[] {
  const impresso = (x: string): string => {
    try {
      return textosDe(dacte(x)).join('|');
    } catch (e) {
      return String(e);
    }
  };
  const original = impresso(xml);
  const raiz = raizDe(xml);
  const caminhos: string[] = [];
  percorrer(xml, (caminho, valor) => {
    caminhos.push(caminho);
    return valor;
  });
  return caminhos.filter((alvo, i) => {
    const tipo = tipoSimples(raiz, alvo.split('/').slice(2));
    const trocar = (escolha: (valor: string) => string): string => {
      let n = -1;
      return percorrer(xml, (_, valor) => (++n === i ? escolha(valor) : valor));
    };
    let quantos = 0;
    trocar((v) => {
      quantos = outros(tipo, v).length;
      return v;
    });
    return Array.from({ length: quantos }, (_, k) => trocar((v) => outros(tipo, v)[k] ?? v)).every(
      (x) => impresso(x) === original,
    );
  });
}

async function xmlDe(e: Entrada): Promise<string> {
  const o = opcoes();
  const r =
    'prestacoes' in e
      ? await montarCteSimplificado(e as DadosCteSimplificado, o)
      : await ('servico' in e ? montarCteOs(e as DadosCteOs, o) : montarCte(e as DadosCte, o));
  if (!r.ok) throw new Error(JSON.stringify(r.ocorrencias));
  const cert = await certificado({ cnpj: r.valor.chave.slice(6, 20) });
  return deProducao(await assinar(r.valor, cert));
}

describe('todo campo do CT-e sai no DACTE', () => {
  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(nome, async () => {
      const xml = await xmlDe(entrada);
      expect(perdidos(xml)).toEqual([]);
      expect(perdidos(noMaximo(xml))).toEqual([]);
      expect(perdidos(noMaximo(repetido(xml)))).toEqual([]);
    }, 30000);
  }

  for (const [nome, entrada] of Object.entries(ENTRADAS)) {
    test(`trocar o valor muda o DACTE: ${nome}`, async () => {
      const parados = semEfeito(await xmlDe(entrada));
      for (const c of parados) sobram.delete(declarado(c) ?? '');
      expect(parados.filter((c) => !naoSai(c))).toEqual([]);
    }, 60000);
  }

  test('a lista do que não sai não tem sobra', () => {
    expect([...sobram]).toEqual([]);
  });
});
