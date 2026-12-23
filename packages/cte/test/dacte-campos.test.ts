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
  // Códigos que saem pelo nome.
  ...['cMun', 'cMunEnv', 'cMunIni', 'cMunFim', 'cPais', 'ide/modal', 'tpDoc'],
  // De quem emite e do envio.
  ...['verProc', 'xMunEnv', 'xEmi', 'email', 'xFant', 'autXML/CPF', 'xContato', 'ide/xJust'],
  // Só o modal aéreo tem campo para a retirada e a característica do serviço.
  ...['xDetRetira', 'xCaracSer', 'xCaracAd'],
  // Previsão de entrega e cálculo do frete.
  ...['dProg', 'hProg', 'hIni', 'hFim', 'noPeriodo/dIni', 'noPeriodo/dFim', 'dPrev', 'origCalc', 'destCalc'],
  // Do imposto e da carga, o que o quadro do modelo não tem.
  ...['cBenef', 'vICMSDeson', 'vCred', 'vTotTrib', 'vCargaAverb'],
  // O modelo não tem quadro para o IBS e a CBS: nas observações vão a base e os totais, sem as alíquotas nem as partes.
  ...['pIBSUF', 'pIBSMun', 'pIBS', 'pCBS', 'pIBSSN', 'pCBSSN', 'vIBSUF', 'vIBSMun'],
  // Dos documentos, a tabela tem o tipo, o emitente, a série e o número.
  ...['dEmi', 'nCFOP', 'nPed', 'nRoma', 'vBC', 'vICMS', 'vBCST', 'vST', 'vProd', 'vNF', 'nPeso'].map(
    (n) => `infNF/${n}`,
  ),
  ...['infOutros/dEmi', 'infOutros/vDocFisc', 'idDocAntPap/dEmi', 'emiDocAnt/xNome'],
  // Dos modais: ordem de coleta, endereço da ferrovia e nome do dono do veículo.
  ...['occ/dEmi', 'emiOcc/cInt', 'prop/xNome'],
  ...['xLgr', 'nro', 'xBairro', 'xMun', 'CEP'].map((n) => `enderFerro/${n}`),
];
/** Grupos inteiros sem quadro: fatura, partilha do ICMS com a UF de fim e as unidades de cada documento. */
const GRUPOS_QUE_NAO_SAEM: readonly string[] = ['cobr', 'ICMSUFFim', 'infUnidTransp', 'infUnidCarga'];
const naoSai = (caminho: string): boolean =>
  GRUPOS_QUE_NAO_SAEM.some((g) => caminho.includes(`/${g}/`)) || NAO_SAI.some((fim) => caminho.endsWith(`/${fim}`));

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

const noMaximo = (xml: string): string => {
  const raiz = xml.includes('<CTeOS') ? TCTeOS_infCte : xml.includes('<CTeSimp') ? TCTeSimp_infCte : TCTe_infCte;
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
    if (!saiu && !naoSai(caminho)) falta.push(`${caminho}: ${valor.slice(0, 40)}`);
    return valor;
  });
  return falta;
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
});
