/**
 * O que falta na entrada, apontado no campo da entrada (ADR 0011). Os grupos e os textos que a montagem lê são conferidos
 * antes dela, e só eles interrompem. Os outros campos obrigatórios saem do schema, com as demais ocorrências.
 */

import type { CampoDeTexto, ComplexType, ElementParticle, Particle } from '@sinete/schemas';
import { ehComplexType, ehElementParticle, ehWildcard } from '@sinete/schemas';
import type { Issues } from '../issues.ts';

const COMUNS = [
  'emitente',
  'emitente.IE',
  'emitente.endereco',
  'impostos',
  'impostos.icms',
  'respTec.CNPJ',
  'respTec.fone',
  'substituicao.chave',
  'multaJuros.chave',
];
const CARGA = ['carga', 'carga.quantidades'];
const ORDEM_DE_COLETA = 'rodoviario.ordensDeColeta[].emitente';
const MODAIS: readonly string[] = [ORDEM_DE_COLETA, `${ORDEM_DE_COLETA}.CNPJ`, `${ORDEM_DE_COLETA}.IE`, 'aereo.tarifa'];
const FERROVIA = 'ferroviario.trafegoMutuo.ferrovias[]';

export const LIDOS_NO_COMPLEMENTAR: readonly string[] = [
  ...COMUNS,
  'inicio',
  'fim',
  'prestacao',
  'tomador',
  'tomador.outro.endereco',
  ...['remetente', 'expedidor', 'recebedor', 'destinatario'].map((p) => `${p}.endereco`),
];

export const LIDOS_NO_NORMAL: readonly string[] = [
  ...LIDOS_NO_COMPLEMENTAR,
  ...CARGA,
  ...MODAIS,
  `${FERROVIA}.CNPJ`,
  `${FERROVIA}.endereco`,
  `${FERROVIA}.endereco.CEP`,
  'aquaviario.conteineres[].nfe[].chave',
  'documentos.nfe[].chave',
];

export const LIDOS_NO_SIMPLIFICADO: readonly string[] = [
  ...COMUNS,
  ...CARGA,
  ...MODAIS,
  'tomador',
  'tomador.endereco',
  'prestacoes',
  'prestacoes[].inicio',
  'prestacoes[].fim',
  'prestacoes[].nfe[].chave',
  'prestacoes[].cteAnteriores[].chave',
  'aquaviario.conteineres[].nfe[].chave',
];

/** O serviço, a GTV-e e o modal ficam no CT-e OS complementado. */
export const LIDOS_NO_OS_COMPLEMENTAR: readonly string[] = [...COMUNS, 'prestacao', 'tomador.endereco'];

export const LIDOS_NO_OS: readonly string[] = [
  ...LIDOS_NO_OS_COMPLEMENTAR,
  'servico',
  'gtve[].chave',
  'gtve[].componentes',
];

/** O valor em `caminho` (`[]` nas listas) de cada grupo da entrada que existe, com o caminho concreto. */
function valoresEm(raiz: unknown, caminho: string): [string, unknown][] {
  let atuais: [string, unknown][] = [['', raiz]];
  for (const parte of caminho.split('.')) {
    const lista = parte.endsWith('[]');
    const chave = lista ? parte.slice(0, -2) : parte;
    atuais = atuais.flatMap(([c, v]): [string, unknown][] => {
      if (typeof v !== 'object' || v === null) return [];
      const base = c === '' ? chave : `${c}.${chave}`;
      const filho = (v as Record<string, unknown>)[chave];
      if (!lista) return [[base, filho]];
      return Array.isArray(filho) ? filho.map((f, n): [string, unknown] => [`${base}[${n}]`, f]) : [];
    });
  }
  return atuais;
}

export function falta(issues: Issues, caminho: string): void {
  issues.add(caminho, 'campo_obrigatorio', 'campo obrigatório');
}

/** Os itens vazios das listas: ao contrário do campo nulo, não dá para tratar como ausente sem mudar o que foi pedido. */
function itensVazios(v: unknown, caminho = ''): string[] {
  if (typeof v !== 'object' || v === null) return [];
  if (Array.isArray(v))
    return v.flatMap((x, n) =>
      x === null || x === undefined ? [`${caminho}[${n}]`] : itensVazios(x, `${caminho}[${n}]`),
    );
  return Object.entries(v).flatMap(([k, x]) => itensVazios(x, caminho === '' ? k : `${caminho}.${k}`));
}

/** Confere o que a montagem lê. Falso quando falta alguma coisa, e então não há o que montar. */
export function conferirOQueSeLe(entrada: unknown, issues: Issues, lidos: readonly string[]): boolean {
  const faltam = new Set(itensVazios(entrada));
  for (const [caminho, v] of lidos.flatMap((c) => valoresEm(entrada, c))) if (v === undefined) faltam.add(caminho);
  for (const caminho of faltam) falta(issues, caminho);
  return faltam.size === 0;
}

/** Os elementos que o grupo sempre leva: fora de escolha e de sequência opcional. */
function obrigatorios(p: Particle | undefined): ElementParticle[] {
  if (p === undefined || ehWildcard(p) || p.n === 0) return [];
  if (ehElementParticle(p)) return [p];
  return p.g === 'c' ? [] : p.i.flatMap(obrigatorios);
}

function todos(p: Particle | undefined): ElementParticle[] {
  if (p === undefined || ehWildcard(p)) return [];
  return ehElementParticle(p) ? [p] : p.i.flatMap(todos);
}

/** O tipo do grupo em `caminho`, e se o último elemento é obrigatório no pai dele. */
function noSchema(raiz: ComplexType, caminho: string): { obrigatorio: boolean; tipo?: ComplexType } {
  const partes = caminho.split('.');
  const nome = partes.pop();
  let pai: ComplexType | undefined = raiz;
  for (const parte of partes) {
    const t: unknown = todos(pai?.c).find((e) => e.e === parte)?.t;
    pai = t !== undefined && ehComplexType(t as ComplexType) ? (t as ComplexType) : undefined;
  }
  const t = todos(pai?.c).find((e) => e.e === nome)?.t;
  return {
    obrigatorio: obrigatorios(pai?.c).some((e) => e.e === nome),
    ...(t !== undefined && ehComplexType(t) ? { tipo: t } : {}),
  };
}

/**
 * A entrada sem os campos `null`, que valem o mesmo que não informar: é como o JSON e o GraphQL mandam o campo vazio.
 * Devolve o mesmo objeto quando não há nenhum, e a cópia mantém o protótipo.
 */
export function semNulos<T>(v: T): T {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const itens = v.map(semNulos);
    return itens.some((x, i) => x !== v[i]) ? (itens as T) : v;
  }
  const pares = Object.entries(v).map(([k, x]) => [k, x, x === null ? undefined : semNulos(x)] as const);
  const mudou = pares.filter(([, antes, depois]) => antes !== depois);
  if (mudou.length === 0) return v;
  const novos = mudou.map(
    ([k, , value]) => [k, { value, enumerable: true, configurable: true, writable: true }] as const,
  );
  return Object.create(Object.getPrototypeOf(v), {
    ...Object.getOwnPropertyDescriptors(v),
    ...Object.fromEntries(novos),
  });
}

/** Os campos que faltam num grupo da entrada que é o próprio tipo do schema. */
function faltamNoGrupo(valor: unknown, tipo: ComplexType, caminho: string): string[] {
  if (typeof valor !== 'object' || valor === null) return [];
  const grupo = valor as Record<string, unknown>;
  const faltam = obrigatorios(tipo.c).filter((e) => grupo[e.e] === undefined);
  const dentro = todos(tipo.c).flatMap(({ e, t }) => {
    const v = grupo[e];
    if (!ehComplexType(t)) return [];
    if (!Array.isArray(v)) return faltamNoGrupo(v, t, `${caminho}.${e}`);
    return v.flatMap((x, n) => faltamNoGrupo(x, t, `${caminho}.${e}[${n}]`));
  });
  return [...faltam.map((e) => `${caminho}.${e.e}`), ...dentro];
}

/**
 * Aponta o campo da tabela que falta num grupo informado, quando o schema o exige nesse grupo. `pular` são os caminhos que
 * já têm ocorrência ou que o montador preenche.
 */
export function conferirFaltas(
  entrada: unknown,
  raiz: ComplexType,
  campos: readonly CampoDeTexto[],
  pular: ReadonlySet<string>,
  issues: Issues,
): void {
  for (const [campo, xml] of campos) {
    const { obrigatorio, tipo } = noSchema(raiz, xml);
    if (!obrigatorio && tipo === undefined) continue;
    for (const [caminho, v] of valoresEm(entrada, campo)) {
      const faltam = v === undefined && obrigatorio ? [caminho] : [];
      if (tipo !== undefined) faltam.push(...faltamNoGrupo(v, tipo, caminho));
      for (const f of faltam) if (!pular.has(f)) falta(issues, f);
    }
  }
}
