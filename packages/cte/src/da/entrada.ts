/** O CT-e lido do `cteProc`, ou do `CTe` ainda sem protocolo, com os campos que o DACTE mostra. */

import type { DocumentoXml } from '@sinete/core/xml';
import { lerXml } from '@sinete/core/xml';
import { ErroDa } from '@sinete/da';
import { decodificarRaiz } from '@sinete/schemas';
import textos from '../data/dacte.json' with { type: 'json' };
import { CTeElement, cteProcElement } from '../schemas/4.00.ts';
import { cstatEm } from '../services/cstat.ts';
import { emKg, numero } from './formato.ts';

export interface PessoaDacte {
  readonly nome: string;
  readonly doc: string;
  readonly IE: string;
  readonly fone: string;
  readonly endereco: string;
  readonly municipio: string;
  readonly CEP: string;
  readonly UF: string;
  readonly pais: string;
}

/** Linha dos documentos originários. Com `chave`, ela sai numa segunda linha. */
export interface DocumentoDacte {
  readonly tipo: string;
  readonly emitente: string;
  readonly numero: string;
  readonly chave?: string;
}

export type SituacaoDacte =
  | { readonly tipo: 'autorizado' | 'cancelado'; readonly nProt: string; readonly dhRecbto: string }
  | { readonly tipo: 'offline' | 'sem-protocolo' };

export interface VistaCte {
  readonly chave: string;
  readonly ide: Readonly<Record<'CFOP' | 'natOp' | 'mod' | 'serie' | 'nCT' | 'dhEmi' | 'tpAmb' | 'modal', string>>;
  readonly tpCTe: string;
  readonly tpServ: string;
  readonly globalizado: string | undefined;
  readonly inicio: string;
  readonly fim: string;
  readonly situacao: SituacaoDacte;
  readonly qrCode: string;
  readonly emitente: PessoaDacte;
  readonly suframa: string;
  readonly remetente?: PessoaDacte;
  readonly destinatario?: PessoaDacte;
  readonly expedidor?: PessoaDacte;
  readonly recebedor?: PessoaDacte;
  readonly tomador?: PessoaDacte;
  readonly carga: Readonly<
    Record<'produto' | 'outras' | 'valor' | 'bruto' | 'baseCalculo' | 'aferido' | 'cubagem' | 'volumes', string>
  >;
  readonly componentes: readonly (readonly [nome: string, valor: string])[];
  readonly vTPrest: string;
  readonly vRec: string;
  readonly icms: Readonly<Record<'cst' | 'base' | 'aliquota' | 'valor' | 'reducao', string>>;
  readonly documentos: readonly DocumentoDacte[];
  readonly fluxo: Readonly<Record<'origem' | 'passagem' | 'destino', string>>;
  readonly observacoes: readonly string[];
  readonly RNTRC: string;
  readonly usoDoEmissor: readonly string[];
  readonly aoFisco: readonly string[];
  readonly veiculosNovos: readonly (readonly string[])[];
}

type Grupo = Readonly<Record<string, unknown>>;

const grupo = (v: unknown): Grupo | undefined =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Grupo) : undefined;
const lista = (v: unknown): readonly Grupo[] =>
  Array.isArray(v) ? v.map((x) => grupo(x) ?? {}) : grupo(v) === undefined ? [] : [v as Grupo];
const texto = (g: Grupo | undefined, ...nomes: readonly string[]): string => {
  for (const n of nomes) if (typeof g?.[n] === 'string') return g[n];
  return '';
};
const rotulo = (tabela: Readonly<Record<string, string>>, codigo: string): string => tabela[codigo] ?? codigo;
const valor = (g: Grupo | undefined, ...nomes: readonly string[]): string => {
  const v = texto(g, ...nomes);
  return v === '' ? '' : numero(v);
};

/** Grupo sem o qual não há DACTE. O leitor é tolerante, então ele pode faltar. */
function obrigatorio(pai: Grupo | undefined, nome: string): Grupo {
  const g = grupo(pai?.[nome]);
  if (g === undefined) throw new ErroDa('campo_ausente', `CT-e sem o grupo ${nome}`);
  return g;
}

function pessoa(g: Grupo | undefined, ender: string): PessoaDacte | undefined {
  if (g === undefined) return undefined;
  const e = grupo(g[ender]);
  return {
    nome: texto(g, 'xNome'),
    doc: texto(g, 'CNPJ', 'CPF'),
    IE: texto(g, 'IE'),
    fone: texto(g, 'fone') || texto(e, 'fone'),
    endereco: ['xLgr', 'nro', 'xCpl', 'xBairro']
      .map((n) => texto(e, n))
      .filter(Boolean)
      .join(', '),
    municipio: texto(e, 'xMun'),
    CEP: texto(e, 'CEP'),
    UF: texto(e, 'UF'),
    pais: texto(e, 'xPais'),
  };
}

const NOME_DO_MODELO: Readonly<Record<string, string>> = { '55': 'NF-e', '57': 'CT-e', '65': 'NFC-e', '99': 'DC-e' };

/** Emitente, série e número de um documento eletrônico, tirados da chave. */
function daChave(chave: string, tipo?: string): DocumentoDacte {
  const serie = chave.slice(22, 25);
  // Séries 920 a 969 da NF-e são do emitente pessoa física: o CPF vem com três zeros na frente (MOC 7.0, Anexo I, B07).
  const cpf = chave.slice(20, 22) === '55' && serie >= '920' && serie <= '969';
  return {
    tipo: tipo ?? rotulo(NOME_DO_MODELO, chave.slice(20, 22)),
    emitente: cpf ? chave.slice(9, 20) : chave.slice(6, 20),
    numero: `${Number(serie)}/${Number(chave.slice(25, 34))}`,
    chave,
  };
}

function documentos(inf: Grupo, norm: Grupo | undefined, remetente: string): DocumentoDacte[] {
  const doc = grupo(norm?.infDoc);
  const saida: DocumentoDacte[] = [
    ...lista(doc?.infNFe).map((d) => daChave(texto(d, 'chave'))),
    ...lista(doc?.infDCe).map((d) => daChave(texto(d, 'chave'))),
    ...lista(doc?.infNF).map((d) => ({
      tipo: `NF MOD. ${texto(d, 'mod')}`,
      emitente: remetente,
      numero: `${texto(d, 'serie')}/${texto(d, 'nDoc')}`,
    })),
    ...lista(doc?.infOutros).map((d) => ({
      tipo: texto(d, 'descOutros') || rotulo(textos.tpDoc, texto(d, 'tpDoc')),
      emitente: remetente,
      numero: texto(d, 'nDoc'),
    })),
  ];
  for (const emi of lista(grupo(norm?.docAnt)?.emiDocAnt)) {
    for (const id of lista(emi.idDocAnt)) {
      for (const d of lista(id.idDocAntEle)) saida.push(daChave(texto(d, 'chCTe'), 'CT-e ANTERIOR'));
      for (const d of lista(id.idDocAntPap)) {
        const serie = [texto(d, 'serie'), texto(d, 'subser')].filter(Boolean).join('-');
        saida.push({
          tipo: rotulo(textos.tpDocAnterior, texto(d, 'tpDoc')),
          emitente: texto(emi, 'CNPJ', 'CPF'),
          numero: `${serie}/${texto(d, 'nDoc')}`,
        });
      }
    }
  }
  for (const d of lista(grupo(norm?.infServVinc)?.infCTeMultimodal)) {
    saida.push(daChave(texto(d, 'chCTeMultimodal'), 'CT-e MULTIMODAL'));
  }
  const substituido = texto(grupo(norm?.infCteSub), 'chCte');
  if (substituido !== '') saida.push(daChave(substituido, 'CT-e SUBSTITUÍDO'));
  for (const d of lista(inf.infCteComp)) saida.push(daChave(texto(d, 'chCTe'), 'CT-e COMPLEMENTADO'));
  return saida;
}

type Medida = 'bruto' | 'baseCalculo' | 'aferido' | 'cubagem' | 'volumes';

/** O campo do DACTE de uma medida da carga. `tpMed` é texto livre, e o que não tem campo próprio volta `undefined`. */
function campoDaMedida(cUnid: string, tpMed: string): Medida | undefined {
  if (cUnid === '00') return 'cubagem';
  if (cUnid === '03') return 'volumes';
  if (cUnid !== '01' && cUnid !== '02') return undefined;
  const nome = tpMed.toUpperCase();
  if (/\bBRUTO\b/.test(nome)) return 'bruto';
  if (/\bBASE\b/.test(nome)) return 'baseCalculo';
  return /\bAFERIDO\b/.test(nome) ? 'aferido' : undefined;
}

function medidas(carga: Grupo | undefined): { campos: Record<Medida, string>; sobra: string[] } {
  const campos: Record<Medida, string> = { bruto: '', baseCalculo: '', aferido: '', cubagem: '', volumes: '' };
  const sobra: string[] = [];
  for (const q of lista(carga?.infQ)) {
    const cUnid = texto(q, 'cUnid');
    const qCarga = texto(q, 'qCarga');
    const campo = campoDaMedida(cUnid, texto(q, 'tpMed'));
    if (campo !== undefined && campos[campo] === '') {
      campos[campo] = numero(cUnid === '02' ? emKg(qCarga) : qCarga, 0);
    } else {
      sobra.push(`${texto(q, 'tpMed')} ${numero(qCarga, 0)} ${rotulo(textos.cUnid, cUnid)}`);
    }
  }
  return { campos, sobra };
}

/** O grupo do ICMS preenchido e o texto da classificação tributária dele. */
function icms(imp: Grupo | undefined): VistaCte['icms'] {
  const nomes: Readonly<Record<string, string>> = textos.cst;
  const [nome, g] = Object.entries(grupo(imp?.ICMS) ?? {}).find(
    ([n, v]) => n.startsWith('ICMS') && grupo(v) !== undefined,
  ) ?? ['', undefined];
  const campos = grupo(g);
  const CST = texto(campos, 'CST');
  const descricao = nomes[nome] ?? nomes[`${nome}:${CST}`] ?? '';
  return {
    cst: [CST, descricao].filter(Boolean).join(' - '),
    base: valor(campos, 'vBC', 'vBCSTRet', 'vBCOutraUF'),
    aliquota: valor(campos, 'pICMS', 'pICMSSTRet', 'pICMSOutraUF'),
    valor: valor(campos, 'vICMS', 'vICMSSTRet', 'vICMSOutraUF'),
    reducao: valor(campos, 'pRedBC', 'pRedBCOutraUF'),
  };
}

/** IBS, CBS e total: o Anexo II não tem campo para eles, então saem como texto nas observações. */
function tributosNovos(imp: Grupo | undefined): string {
  const g = grupo(imp?.IBSCBS);
  if (g === undefined) return '';
  const regular = grupo(g.gIBSCBS);
  const simples = grupo(g.gTribSN);
  const partes = [
    ['IBS/CBS CST', texto(g, 'CST')],
    ['cClassTrib', texto(g, 'cClassTrib')],
    ['BC', valor(regular, 'vBC')],
    ['IBS', valor(regular, 'vIBS') || valor(grupo(simples?.gIBSSN), 'vIBSSN')],
    ['CBS', valor(grupo(regular?.gCBS), 'vCBS') || valor(grupo(simples?.gCBSSN), 'vCBSSN')],
    ['Valor total do CT-e', valor(imp, 'vTotDFe')],
  ];
  return `${partes
    .filter(([, v]) => v !== '')
    .map(([r, v]) => `${r} ${v}`)
    .join(' | ')}.`;
}

function situacao(prot: Grupo | undefined, tpEmis: string): SituacaoDacte {
  const cStat = texto(prot, 'cStat');
  const nProt = texto(prot, 'nProt');
  const lido = { nProt, dhRecbto: texto(prot, 'dhRecbto') };
  if (nProt !== '' && cstatEm(cStat, 'autorizado')) return { tipo: 'autorizado', ...lido };
  if (cstatEm(cStat, 'cancelado')) return { tipo: 'cancelado', ...lido };
  // Com protocolo de outro cStat a autorização não está mais por vir, nem na contingência.
  return { tipo: prot === undefined && tpEmis === '2' ? 'offline' : 'sem-protocolo' };
}

function ler(xml: string): { cte: Grupo; prot: Grupo | undefined } {
  let doc: DocumentoXml;
  try {
    doc = lerXml(xml);
  } catch (cause) {
    throw new ErroDa('xml_invalido', 'XML do CT-e malformado', { cause });
  }
  const { local, ns } = doc.raiz;
  if (local === cteProcElement.nome && ns === cteProcElement.ns) {
    const proc = decodificarRaiz(cteProcElement, doc).valor as unknown as Grupo;
    return { cte: obrigatorio(proc, 'CTe'), prot: grupo(grupo(proc.protCTe)?.infProt) };
  }
  if (local === CTeElement.nome && ns === CTeElement.ns) {
    return { cte: decodificarRaiz(CTeElement, doc).valor as unknown as Grupo, prot: undefined };
  }
  throw new ErroDa('documento_inesperado', `esperado cteProc ou CTe do modelo 57, recebido <${local}>`, {
    detalhes: { raiz: local, esperado: ['cteProc', 'CTe'] },
  });
}

const PAPEIS = ['rem', 'exped', 'receb', 'dest'] as const;

export function lerCte(xml: string): VistaCte {
  const { cte, prot } = ler(xml);
  const inf = obrigatorio(cte, 'infCte');
  const ide = obrigatorio(inf, 'ide');
  const emit = obrigatorio(inf, 'emit');
  const norm = grupo(inf.infCTeNorm);
  const compl = grupo(inf.compl);
  const imp = grupo(inf.imp);
  const prest = grupo(inf.vPrest);
  const carga = grupo(norm?.infCarga);
  const fluxo = grupo(compl?.fluxo);
  const pessoas = {
    rem: pessoa(grupo(inf.rem), 'enderReme'),
    exped: pessoa(grupo(inf.exped), 'enderExped'),
    receb: pessoa(grupo(inf.receb), 'enderReceb'),
    dest: pessoa(grupo(inf.dest), 'enderDest'),
  };
  const papel = PAPEIS[Number(texto(grupo(ide.toma3), 'toma') || Number.NaN)];
  const tomador = papel === undefined ? pessoa(grupo(ide.toma4), 'enderToma') : pessoas[papel];
  const { campos, sobra } = medidas(carga);
  const chave = texto(inf, 'Id').replace(/^CTe/, '');
  if (!/^[0-9]{6}[A-Z0-9]{12}[0-9]{26}$/.test(chave)) {
    throw new ErroDa('campo_ausente', 'CT-e sem a chave de acesso no Id');
  }
  const livres = (g: unknown): string[] => lista(g).map((o) => `${texto(o, 'xCampo')}: ${texto(o, 'xTexto')}`);
  const campo = (n: string): string => texto(ide, n);
  return {
    chave,
    ide: {
      CFOP: campo('CFOP'),
      natOp: campo('natOp'),
      mod: campo('mod'),
      serie: campo('serie'),
      nCT: campo('nCT'),
      dhEmi: campo('dhEmi'),
      tpAmb: campo('tpAmb'),
      modal: campo('modal'),
    },
    tpCTe: rotulo(textos.tpCTe, campo('tpCTe')),
    tpServ: rotulo(textos.tpServ, campo('tpServ')),
    globalizado: campo('indGlobalizado') === '1' ? texto(grupo(norm?.infGlobalizado), 'xObs') : undefined,
    inicio: `${campo('UFIni')} - ${campo('xMunIni')}`,
    fim: `${campo('UFFim')} - ${campo('xMunFim')}`,
    situacao: situacao(prot, campo('tpEmis')),
    qrCode: texto(grupo(cte.infCTeSupl), 'qrCodCTe'),
    emitente: pessoa(emit, 'enderEmit') as PessoaDacte,
    suframa: texto(grupo(inf.dest), 'ISUF'),
    ...(pessoas.rem === undefined ? {} : { remetente: pessoas.rem }),
    ...(pessoas.dest === undefined ? {} : { destinatario: pessoas.dest }),
    ...(pessoas.exped === undefined ? {} : { expedidor: pessoas.exped }),
    ...(pessoas.receb === undefined ? {} : { recebedor: pessoas.receb }),
    ...(tomador === undefined ? {} : { tomador }),
    carga: {
      produto: texto(carga, 'proPred'),
      outras: texto(carga, 'xOutCat'),
      valor: valor(carga, 'vCarga'),
      ...campos,
    },
    componentes: lista(prest?.Comp).map((c) => [texto(c, 'xNome'), valor(c, 'vComp')] as const),
    vTPrest: valor(prest, 'vTPrest'),
    vRec: valor(prest, 'vRec'),
    icms: icms(imp),
    documentos: documentos(inf, norm, pessoas.rem?.doc ?? ''),
    fluxo: {
      origem: texto(fluxo, 'xOrig'),
      passagem: lista(fluxo?.pass)
        .map((p) => texto(p, 'xPass'))
        .filter(Boolean)
        .join(', '),
      destino: texto(fluxo, 'xDest'),
    },
    observacoes: [
      texto(compl, 'xObs'),
      sobra.length === 0 ? '' : `Outras medidas da carga: ${sobra.join(', ')}.`,
      tributosNovos(imp),
      texto(imp, 'infAdFisco'),
    ].filter(Boolean),
    RNTRC: texto(grupo(grupo(norm?.infModal)?.rodo), 'RNTRC'),
    usoDoEmissor: livres(compl?.ObsCont),
    aoFisco: livres(compl?.ObsFisco),
    veiculosNovos: lista(norm?.veicNovos).map((v) => [
      texto(v, 'chassi'),
      [texto(v, 'cCor'), texto(v, 'xCor')].filter(Boolean).join(' - '),
      texto(v, 'cMod'),
      valor(v, 'vUnit'),
      valor(v, 'vFrete'),
    ]),
  };
}
