/** O CT-e lido do `cteProc`, do `cteSimpProc` ou do `cteOSProc`, ou do documento ainda sem protocolo, com os campos que o DACTE mostra. */

import type { DocumentoXml } from '@sinete/core/xml';
import { lerXml } from '@sinete/core/xml';
import { ErroDa } from '@sinete/da';
import type { ElementoRaiz } from '@sinete/schemas';
import { decodificarRaiz } from '@sinete/schemas';
import { lerChaveAcesso } from '@sinete/validators';
import textos from '../data/dacte.json' with { type: 'json' };
import { D1302, Decimal, formatarDecimal } from '../decimal.ts';
import { CTeElement, cteProcElement } from '../schemas/4.00.ts';
import { CTeOSElement, cteOSProcElement } from '../schemas/os/4.00.ts';
import { CTeSimpElement, cteSimpProcElement } from '../schemas/simplificado/4.00.ts';
import { cstatEm } from '../services/cstat.ts';
import type { Grupo } from './arvore.ts';
import { grupo, lista, rotulo, texto, textosDaLista, valor } from './arvore.ts';
import { emKg, numero } from './formato.ts';
import type { ModalDacte, TabelaDacte } from './modal.ts';
import { modalDacte } from './modal.ts';
import type { ServicoDoOs } from './os.ts';
import { documentosDoOs, modalDoOs, servicoDoOs, tributosFederais } from './os.ts';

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
  /** Papel do tomador, no Simplificado: nele não há os participantes. */
  readonly papelDoTomador?: string;
  /** As prestações do Simplificado. */
  readonly prestacoes?: TabelaDacte;
  /** Só no CT-e OS. */
  readonly os?: ServicoDoOs;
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
  readonly modal: ModalDacte;
  readonly usoDoEmissor: readonly string[];
  readonly aoFisco: readonly string[];
  readonly veiculosNovos: readonly (readonly string[])[];
}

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

const NOME_DO_MODELO: Readonly<Record<string, string>> = {
  '55': 'NF-e',
  '57': 'CT-e',
  '65': 'NFC-e',
  '67': 'CT-e OS',
  '99': 'DC-e',
};

/** Emitente, série e número de um documento eletrônico, tirados da chave. */
function daChave(chave: string, tipo?: string): DocumentoDacte {
  const serie = chave.slice(22, 25);
  const mod = chave.slice(20, 22);
  // Séries 920 a 969 da NF-e e do CT-e são do emitente pessoa física: o CPF vem com três zeros na frente. Na DC-e, são as
  // de 910 em diante (MOC DC-e, evento de cancelamento, regra P12-44).
  // Na Nota Fiscal Fácil quem diz é o número, e não a série (NT 2021.002): a leitura da chave resolve.
  const lida = mod === '55' ? lerChaveAcesso(chave) : undefined;
  const cpf = lida?.ok
    ? lida.valor.cnpj === undefined
    : mod === '99'
      ? serie >= '910'
      : ['55', '57'].includes(mod) && serie >= '920' && serie <= '969';
  return {
    tipo: tipo ?? rotulo(NOME_DO_MODELO, chave.slice(20, 22)),
    emitente: cpf ? chave.slice(9, 20) : chave.slice(6, 20),
    numero: `${Number(serie)}/${Number(chave.slice(25, 34))}`,
    chave,
  };
}

/** Documentos das prestações do Simplificado, com o número da prestação de cada um. */
function documentosDasPrestacoes(itens: readonly Grupo[]): DocumentoDacte[] {
  return itens.flatMap((d) => {
    const item = `PREST. ${texto(d, 'nItem')}`;
    return [
      ...lista(d.infNFe).map((n) => daChave(texto(n, 'chNFe'), `NF-e ${item}`)),
      ...lista(d.infDocAnt).flatMap((a) => [
        daChave(texto(a, 'chCTe'), `CT-e ANT. ${item}`),
        ...lista(a.infNFeTranspParcial).map((n) => daChave(texto(n, 'chNFe'), `NF-e PARC. ${item}`)),
      ]),
    ];
  });
}

function tabelaDePrestacoes(itens: readonly Grupo[], ide: Grupo): TabelaDacte {
  const tributos = itens.map((d) => ibsECbs(grupo(d.IBSCBS)));
  // Os valores do Simples têm coluna própria, só quando existem. Com as quatro, os municípios cedem largura.
  const simples = tributos.some((t) => t.ibsSN !== '' || t.cbsSN !== '');
  const regular = !simples || tributos.some((t) => t.ibs !== '' || t.cbs !== '');
  const [municipio, quantia, tributo] = simples && regular ? [36, 20, 18] : [48, 24, 20];
  return {
    titulo: 'PRESTAÇÕES',
    item: 'PRESTAÇÃO',
    colunas: [
      ['ITEM', 10],
      ['INÍCIO', municipio],
      ['TÉRMINO', municipio],
      ['VALOR', quantia, true],
      ['A RECEBER', quantia, true],
      ...(regular
        ? ([
            ['IBS', tributo, true],
            ['CBS', tributo, true],
          ] as const)
        : []),
      ...(simples
        ? ([
            ['IBS SN', tributo, true],
            ['CBS SN', tributo, true],
          ] as const)
        : []),
    ],
    linhas: itens.map((d, i) => {
      const t = tributos[i];
      return [
        texto(d, 'nItem'),
        `${texto(ide, 'UFIni')} - ${texto(d, 'xMunIni')}`,
        `${texto(ide, 'UFFim')} - ${texto(d, 'xMunFim')}`,
        valor(d, 'vPrest'),
        valor(d, 'vRec'),
        ...(regular ? [t?.ibs ?? '', t?.cbs ?? ''] : []),
        ...(simples ? [t?.ibsSN ?? '', t?.cbsSN ?? ''] : []),
      ];
    }),
  };
}

/** UF e município de uma ponta: um só, ou o aviso de que cada prestação tem o seu. */
function pontaDasPrestacoes(itens: readonly Grupo[], uf: string, campo: 'xMunIni' | 'xMunFim'): string {
  const [municipio, outro] = new Set(itens.map((d) => texto(d, campo)));
  return `${uf} - ${outro === undefined ? (municipio ?? '') : 'VER AS PRESTAÇÕES'}`;
}

/** Os componentes das prestações, somados pelo nome. */
function componentesDasPrestacoes(itens: readonly Grupo[]): Grupo[] {
  const soma = new Map<string, Decimal>();
  for (const c of itens.flatMap((d) => lista(d.Comp))) {
    const nome = texto(c, 'xNome');
    soma.set(nome, (soma.get(nome) ?? Decimal.ZERO).add(Decimal.parse(texto(c, 'vComp') || '0')));
  }
  return [...soma].map(([xNome, v]) => ({ xNome, vComp: formatarDecimal(v, D1302) }));
}

function documentos(inf: Grupo, ide: Grupo, norm: Grupo | undefined, remetente: string): DocumentoDacte[] {
  const doc = grupo(norm?.infDoc);
  const saida: DocumentoDacte[] = [
    ...documentosDasPrestacoes(lista(inf.det)),
    ...documentosDoOs(norm, daChave),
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
  // Os documentos do contêiner só existem nele: os outros serviços do aquaviário os levam no infDoc.
  for (const c of lista(grupo(grupo(norm?.infModal)?.aquav)?.detCont)) {
    const docs = grupo(c.infDoc);
    const tipo = (nome: string, d: Grupo): string => {
      const rateio = valor(d, 'unidRat');
      return `${nome} CONT. ${texto(c, 'nCont')}${rateio === '' ? '' : ` RATEIO ${rateio}`}`;
    };
    for (const d of lista(docs?.infNFe)) saida.push(daChave(texto(d, 'chave'), tipo('NF-e', d)));
    for (const d of lista(docs?.infNF)) {
      saida.push({ tipo: tipo('NF', d), emitente: remetente, numero: `${texto(d, 'serie')}/${texto(d, 'nDoc')}` });
    }
  }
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
  const daOrigem = texto(grupo(grupo(grupo(norm?.infModal)?.ferrov)?.trafMut), 'chCTeFerroOrigem');
  if (daOrigem !== '') saida.push(daChave(daOrigem, 'CT-e FERROVIA ORIGEM'));
  for (const c of textosDaLista(grupo(ide.gPagAntecipado)?.chDFePagAnt)) saida.push(daChave(c, 'PAGTO. ANTECIPADO'));
  const comAtraso = texto(grupo(ide.gMultaJuros), 'chCTeRef');
  if (comAtraso !== '') saida.push(daChave(comAtraso, 'CT-e MULTA E JUROS'));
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

/** No Simplificado, `tpMed` é código. O campo sai do código, e não do texto dele. */
const MEDIDA_DO_CODIGO: Readonly<Record<string, Medida>> = { '02': 'bruto', '03': 'aferido', '05': 'baseCalculo' };

function medidas(carga: Grupo | undefined, simplificado: boolean): { campos: Record<Medida, string>; sobra: string[] } {
  const campos: Record<Medida, string> = { bruto: '', baseCalculo: '', aferido: '', cubagem: '', volumes: '' };
  const sobra: string[] = [];
  for (const q of lista(carga?.infQ)) {
    const cUnid = texto(q, 'cUnid');
    const qCarga = texto(q, 'qCarga');
    const tpMed = texto(q, 'tpMed');
    const emPeso = cUnid === '01' || cUnid === '02';
    const campo = simplificado && emPeso ? MEDIDA_DO_CODIGO[tpMed] : campoDaMedida(cUnid, tpMed);
    if (campo !== undefined && campos[campo] === '') {
      campos[campo] = numero(cUnid === '02' ? emKg(qCarga) : qCarga, 0);
    } else {
      const nome = simplificado ? rotulo(textos.tpMedDoSimplificado, tpMed) : tpMed;
      sobra.push(`${nome} ${numero(qCarga, 0)} ${rotulo(textos.cUnid, cUnid)}`);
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

/** O ICMS previsto do pagamento antecipado, que sai no lugar da CST e não tem campo no Anexo II. */
function icmsPrevisto(imp: Grupo | undefined): string {
  const v = valor(grupo(grupo(imp?.ICMS)?.gICMSPrevistoPagtoAntecip), 'vICMSPrevisto');
  return v === '' ? '' : `ICMS previsto no pagamento antecipado: ${v}.`;
}

type Tributos = Readonly<Record<'ibs' | 'cbs' | 'ibsSN' | 'cbsSN', string>>;

/** O IBS e a CBS regulares e os do Simples Nacional. Há regime que leva os dois (NT 2026.005, item 2.2). */
function ibsECbs(g: Grupo | undefined): Tributos {
  const regular = grupo(g?.gIBSCBS);
  const simples = grupo(g?.gTribSN);
  return {
    ibs: valor(regular, 'vIBS'),
    cbs: valor(grupo(regular?.gCBS), 'vCBS'),
    ibsSN: valor(grupo(simples?.gIBSSN), 'vIBSSN'),
    cbsSN: valor(grupo(simples?.gCBSSN), 'vCBSSN'),
  };
}

const partesDosTributos = (t: Tributos): string[][] => [
  ['IBS', t.ibs],
  ['CBS', t.cbs],
  ['IBS SN', t.ibsSN],
  ['CBS SN', t.cbsSN],
];

/** O mesmo no Simplificado, com os totais das prestações. */
function tributosDoTotal(total: Grupo | undefined): string {
  const g = grupo(total?.IBSCBSTot);
  if (g === undefined) return '';
  const simples = grupo(g.gTribSN);
  return linhaDeTributos([
    ['IBS/CBS BC', valor(g, 'vBCIBSCBS')],
    ...partesDosTributos({
      ibs: valor(grupo(g.gIBS), 'vIBS'),
      cbs: valor(grupo(g.gCBS), 'vCBS'),
      ibsSN: valor(simples, 'vIBSSN'),
      cbsSN: valor(simples, 'vCBSSN'),
    }),
    ['Valor total do CT-e', valor(total, 'vTotDFe')],
  ]);
}

const linhaDeTributos = (partes: readonly (readonly string[])[]): string =>
  `${partes
    .filter(([, v]) => v !== '')
    .map(([r, v]) => `${r} ${v}`)
    .join(' | ')}.`;

/** IBS, CBS e total: o Anexo II não tem campo para eles, então saem como texto nas observações. */
function tributosNovos(imp: Grupo | undefined): string {
  const g = grupo(imp?.IBSCBS);
  if (g === undefined) return '';
  const partes = [
    ['IBS/CBS CST', texto(g, 'CST')],
    ['cClassTrib', texto(g, 'cClassTrib')],
    ['BC', valor(grupo(g.gIBSCBS), 'vBC')],
    ...partesDosTributos(ibsECbs(g)),
    ['Valor total do CT-e', valor(imp, 'vTotDFe')],
  ];
  return linhaDeTributos(partes);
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

/** As raízes que têm DACTE: a do documento e a do autorizado, com o nome do documento dentro dela. */
const RAIZES = [
  { documento: CTeElement, proc: cteProcElement },
  { documento: CTeSimpElement, proc: cteSimpProcElement },
  { documento: CTeOSElement, proc: cteOSProcElement },
] as const;

function ler(xml: string): { cte: Grupo; prot: Grupo | undefined } {
  let doc: DocumentoXml;
  try {
    doc = lerXml(xml);
  } catch (cause) {
    throw new ErroDa('xml_invalido', 'XML do CT-e malformado', { cause });
  }
  const { local, ns } = doc.raiz;
  const decodificar = (raiz: ElementoRaiz<unknown>): Grupo => decodificarRaiz(raiz, doc).valor as Grupo;
  for (const { documento, proc } of RAIZES) {
    if (local === documento.nome && ns === documento.ns) return { cte: decodificar(documento), prot: undefined };
    if (local === proc.nome && ns === proc.ns) {
      const autorizado = decodificar(proc);
      return {
        cte: obrigatorio(autorizado, documento.nome),
        prot: grupo(grupo(autorizado.protCTe)?.infProt),
      };
    }
  }
  const esperado = RAIZES.flatMap(({ documento, proc }) => [proc.nome, documento.nome]);
  throw new ErroDa('documento_inesperado', `esperado um de ${esperado.join(', ')}, recebido <${local}>`, {
    detalhes: { raiz: local, esperado },
  });
}

const PAPEIS = ['rem', 'exped', 'receb', 'dest'] as const;

export function lerCte(xml: string): VistaCte {
  const { cte, prot } = ler(xml);
  const inf = obrigatorio(cte, 'infCte');
  const ide = obrigatorio(inf, 'ide');
  const emit = obrigatorio(inf, 'emit');
  // No Simplificado, os grupos do infCTeNorm ficam no próprio infCte, e as prestações, no det.
  const itens = lista(inf.det);
  const simplificado = itens.length > 0;
  const norm = simplificado ? inf : grupo(inf.infCTeNorm);
  const compl = grupo(inf.compl);
  const imp = grupo(inf.imp);
  const total = grupo(inf.total);
  const prest = grupo(inf.vPrest) ?? total;
  const carga = grupo(norm?.infCarga);
  const fluxo = grupo(compl?.fluxo);
  const pessoas = {
    rem: pessoa(grupo(inf.rem), 'enderReme'),
    exped: pessoa(grupo(inf.exped), 'enderExped'),
    receb: pessoa(grupo(inf.receb), 'enderReceb'),
    dest: pessoa(grupo(inf.dest), 'enderDest'),
  };
  const papel = PAPEIS[Number(texto(grupo(ide.toma3), 'toma') || Number.NaN)];
  const toma = grupo(inf.toma);
  const tomador = papel === undefined ? pessoa(toma ?? grupo(ide.toma4), 'enderToma') : pessoas[papel];
  const { campos, sobra } = medidas(carga, simplificado);
  const chave = texto(inf, 'Id').replace(/^CTe/, '');
  if (!/^[0-9]{6}[A-Z0-9]{12}[0-9]{26}$/.test(chave)) {
    throw new ErroDa('campo_ausente', 'CT-e sem a chave de acesso no Id');
  }
  const campo = (n: string): string => texto(ide, n);
  const ISUFEmit = texto(emit, 'ISUFEmit');
  const os = campo('mod') === '67';
  const livres = (g: unknown): string[] => lista(g).map((o) => `${texto(o, 'xCampo')}: ${texto(o, 'xTexto')}`);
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
    inicio: simplificado
      ? pontaDasPrestacoes(itens, campo('UFIni'), 'xMunIni')
      : [campo('UFIni'), campo('xMunIni')].filter(Boolean).join(' - '),
    fim: simplificado
      ? pontaDasPrestacoes(itens, campo('UFFim'), 'xMunFim')
      : [campo('UFFim'), campo('xMunFim')].filter(Boolean).join(' - '),
    situacao: situacao(prot, campo('tpEmis')),
    qrCode: texto(grupo(cte.infCTeSupl), 'qrCodCTe'),
    emitente: pessoa(emit, 'enderEmit') as PessoaDacte,
    // O Simplificado só tem a inscrição do tomador, que é a do destinatário quando é ele quem paga.
    suframa: texto(grupo(inf.dest) ?? (texto(toma, 'toma') === '3' ? toma : undefined), 'ISUF'),
    ...(pessoas.rem === undefined ? {} : { remetente: pessoas.rem }),
    ...(pessoas.dest === undefined ? {} : { destinatario: pessoas.dest }),
    ...(pessoas.exped === undefined ? {} : { expedidor: pessoas.exped }),
    ...(pessoas.receb === undefined ? {} : { recebedor: pessoas.receb }),
    ...(tomador === undefined ? {} : { tomador }),
    ...(simplificado
      ? {
          papelDoTomador: rotulo(textos.tomaDoSimplificado, texto(toma, 'toma')),
          prestacoes: tabelaDePrestacoes(itens, ide),
        }
      : {}),
    carga: {
      produto: texto(carga, 'proPred'),
      outras: texto(carga, 'xOutCat'),
      valor: valor(carga, 'vCarga'),
      ...campos,
    },
    componentes: (simplificado ? componentesDasPrestacoes(itens) : lista(prest?.Comp)).map(
      (c) => [texto(c, 'xNome'), valor(c, 'vComp')] as const,
    ),
    vTPrest: valor(prest, 'vTPrest'),
    vRec: valor(prest, 'vRec', 'vTRec'),
    icms: icms(imp),
    documentos: documentos(inf, ide, norm, pessoas.rem?.doc ?? ''),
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
      icmsPrevisto(imp),
      tributosNovos(imp),
      tributosDoTotal(total),
      tributosFederais(imp),
      ISUFEmit === '' ? '' : `Inscrição do emitente na Suframa: ${ISUFEmit}.`,
      texto(imp, 'infAdFisco'),
    ].filter(Boolean),
    ...(os ? { os: servicoDoOs(ide, norm) } : {}),
    modal: os ? modalDoOs(ide, norm) : modalDacte(ide, compl, grupo(norm?.infModal)),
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
