/**
 * Regras do CT-e de substituição (G076 a G101) e do complementar (G160 a G177) que dependem do CT-e relacionado, no MOC
 * CT-e 4.00 Anexo I, na ordem dele, do pagamento antecipado (NT 2026.002, item 7) e da multa e juros (NT 2026.004, item 2), e do Simplificado de substituição (G048 a G067 da NT 2024.002) e do CT-e OS (H039 a H043, H061 a H075 e H101 a H114). A diferença de chave (673 e 671) fica de fora: o simulador procura pela chave.
 */

import type { ElementoXml } from '@sinete/core/xml';
import { elementosFilhos, lerXml, textoDe } from '@sinete/core/xml';
import { lerChaveAcesso } from '@sinete/validators';
import type { PedidoCteSim, RegistroCte, StatusSim } from './contexto.ts';
import { associados, documento, em, eventosEmVigor, statusSim, texto } from './contexto.ts';

const PRAZO_DA_SUBSTITUICAO = 60 * 86_400_000;
const MAXIMO_DE_COMPLEMENTARES = 10;
/** Papéis na ordem do `toma3` (0 a 3), com o endereço de cada um. */
const PAPEIS = [
  ['rem', 'enderReme'],
  ['exped', 'enderExped'],
  ['receb', 'enderReceb'],
  ['dest', 'enderDest'],
] as const;

const filhos = (el: ElementoXml | undefined, nome: string): readonly ElementoXml[] =>
  el === undefined ? [] : elementosFilhos(el).filter((e) => e.local === nome);

const numero = (inf: ElementoXml, grupo: string): string => {
  const d = documento(em(inf, grupo));
  return d.CNPJ ?? d.CPF ?? '';
};

/** Chaves dos CT-e que este complementa ou substitui. */
export function chavesRelacionadas(inf: ElementoXml): readonly string[] {
  const substituido = texto(inf, 'infCTeNorm/infCteSub/chCte') || texto(inf, 'infCteSub/chCte');
  return substituido === '' ? filhos(inf, 'infCteComp').map((g) => texto(g, 'chCTe')) : [substituido];
}

/** O que tem de ser igual nos dois CT-e: como ler, e a rejeição na substituição e no complementar. */
const IGUAIS: readonly (readonly [ler: (inf: ElementoXml) => string, sub: string, comp: string])[] = [
  [(i: ElementoXml): string => numero(i, 'rem'), '511', '800'],
  [(i: ElementoXml): string => numero(i, 'dest'), '512', '801'],
  [(i: ElementoXml): string => numero(i, 'exped'), '550', '802'],
  [(i: ElementoXml): string => numero(i, 'receb'), '551', '803'],
  [(i: ElementoXml): string => texto(i, 'emit/IE'), '553', '805'],
  [(i: ElementoXml): string => texto(i, 'ide/UFIni'), '559', '811'],
  [(i: ElementoXml): string => texto(i, 'ide/UFFim'), '560', '812'],
  [(i: ElementoXml): string => texto(i, 'ide/tpServ'), '834', '835'],
];

const difere = (inf: ElementoXml, outro: ElementoXml, coluna: 1 | 2): StatusSim | undefined => {
  const regra = IGUAIS.find(([ler]) => ler(inf) !== ler(outro));
  return regra === undefined ? undefined : statusSim(regra[coluna]);
};

function ufDoTomador(inf: ElementoXml): string {
  const papel = PAPEIS[Number(texto(inf, 'ide/toma3/toma') || '4')];
  return papel === undefined ? texto(inf, 'ide/toma4/enderToma/UF') : texto(inf, `${papel[0]}/${papel[1]}/UF`);
}

const base = (doc: string): string => (doc.length === 14 ? doc.slice(0, 8) : doc);

/** G097 a G101: o tomador da substituição. */
function conferirTomador(inf: ElementoXml, outro: ElementoXml): StatusSim | undefined {
  const altera = texto(inf, 'infCTeNorm/infCteSub/indAlteraToma') === '1';
  const [este, daquele] = [texto(inf, 'ide/toma3/toma'), texto(outro, 'ide/toma3/toma')];
  if (este !== '') {
    if (!altera) return este === daquele ? undefined : statusSim('738');
    return este === daquele ? statusSim('742') : undefined;
  }
  const doc = numero(inf, 'ide/toma4');
  if (!altera) return doc === numero(outro, 'ide/toma4') ? undefined : statusSim('552');
  const papeis = [...PAPEIS.map(([p]) => numero(outro, p)), numero(outro, 'ide/toma4')].filter((d) => d !== '');
  if (!papeis.map(base).includes(base(doc))) return statusSim('740');
  return ufDoTomador(inf) === ufDoTomador(outro) ? undefined : statusSim('741');
}

const nfes = (inf: ElementoXml): string =>
  filhos(em(inf, 'infCTeNorm/infDoc'), 'infNFe')
    .map((n) => texto(n, 'chave'))
    .sort()
    .join();

/** Rejeição da chave relacionada que não serve, ou o CT-e dela. */
function procurar(
  p: PedidoCteSim,
  chCTe: string,
  invalida: string,
  inexistente: string,
  mod: '57' | '67' = '57',
): { readonly cte: RegistroCte; readonly inf: ElementoXml } | StatusSim {
  const c = lerChaveAcesso(chCTe);
  if (!c.ok || c.valor.mod !== mod) {
    return statusSim(invalida, { chCTe, Motivo: c.ok ? `Modelo diferente de ${mod}` : c.erro.mensagem });
  }
  const cte = p.estado.ctes.get(chCTe);
  if (cte === undefined) return statusSim(inexistente, { chCTe });
  return { cte, inf: em(lerXml(cte.xml).raiz, 'infCte') as ElementoXml };
}

const emitenteDe = (inf: ElementoXml): string => numero(inf, 'emit').padStart(14, '0');

/** G076 a G101. */
export function conferirSubstituicao(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const { estado } = p;
  if (texto(inf, 'ide/tpEmis') !== '1') return statusSim('503');
  const [chCTe] = chavesRelacionadas(inf);
  if (chCTe === undefined) return statusSim('505');
  const r = procurar(p, chCTe, '847', '568');
  if ('cStat' in r) return r;
  if (r.cte.situacao === 'cancelado') return statusSim('569');
  if (associados(estado, chCTe, '3').length > 0) return statusSim('570');
  if (associados(estado, chCTe, '1').length > 0) return statusSim('659');
  const semDesacordo = eventosEmVigor(estado, chCTe, '610110').length === 0;
  if (semDesacordo && ufDoTomador(r.inf) !== 'EX') return statusSim('739');
  if (!['0', '3'].includes(r.cte.tpCTe)) return statusSim('571');
  if (chCTe.slice(6, 20) !== emitenteDe(inf)) return statusSim('510');
  const diferente = difere(inf, r.inf, 1);
  if (diferente !== undefined) return diferente;
  if (nfes(inf) !== nfes(r.inf)) return statusSim('734');
  if (p.agora.getTime() - r.cte.dhRecbtoMs > PRAZO_DA_SUBSTITUICAO) return statusSim('563');
  return conferirTomador(inf, r.inf);
}

/** Todas as chaves de um documento das prestações, em qualquer ordem. */
const chavesDosItens = (inf: ElementoXml, grupo: string, campo: string): string =>
  filhos(inf, 'det')
    .flatMap((d) => filhos(d, grupo).map((g) => texto(g, campo)))
    .sort()
    .join();

/** G048 a G067 da NT 2024.002. */
export function conferirSubstituicaoDoSimplificado(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const { estado } = p;
  if (texto(inf, 'ide/tpEmis') !== '1') return statusSim('503');
  const [chCTe] = chavesRelacionadas(inf);
  if (chCTe === undefined) return statusSim('505');
  const r = procurar(p, chCTe, '847', '568');
  if ('cStat' in r) return r;
  if (r.cte.situacao === 'cancelado') return statusSim('569');
  if (associados(estado, chCTe, '3').length > 0) return statusSim('570');
  if (associados(estado, chCTe, '1').length > 0) return statusSim('659');
  if (eventosEmVigor(estado, chCTe, '610110').length === 0) return statusSim('739');
  if (!['5', '6'].includes(r.cte.tpCTe)) return statusSim('955');
  if (chCTe.slice(6, 20) !== emitenteDe(inf)) return statusSim('510');
  for (const [campo, cStat] of [
    ['emit/IE', '553'],
    ['ide/UFIni', '559'],
    ['ide/UFFim', '560'],
  ] as const) {
    if (texto(inf, campo) !== texto(r.inf, campo)) return statusSim(cStat);
  }
  const difereNosItens = (grupo: string, campo: string): boolean => {
    const chaves = chavesDosItens(inf, grupo, campo);
    return chaves !== '' && chaves !== chavesDosItens(r.inf, grupo, campo);
  };
  if (difereNosItens('infNFe', 'chNFe')) return statusSim('734');
  if (difereNosItens('infDocAnt', 'chCTe')) return statusSim('956');
  if (texto(inf, 'ide/tpServ') !== r.cte.tpServ) return statusSim('834');
  if (p.agora.getTime() - r.cte.dhRecbtoMs > PRAZO_DA_SUBSTITUICAO) return statusSim('563');
  const mesmoTomador = texto(inf, 'toma/toma') === texto(r.inf, 'toma/toma');
  if (texto(inf, 'infCteSub/indAlteraToma') !== '1') return mesmoTomador ? undefined : statusSim('738');
  return mesmoTomador && numero(inf, 'toma') === numero(r.inf, 'toma') ? statusSim('742') : undefined;
}

/** H039 a H043: o CT-e cancelado que este repõe. O emitente (H042) o `montarCteOs` já confere. */
export function conferirCanceladoDoOs(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const chCTe = texto(inf, 'infCTeNorm/refCTeCanc');
  if (chCTe === '') return undefined;
  const cte = p.estado.ctes.get(chCTe);
  if (cte === undefined) return statusSim('824');
  if (cte.situacao !== 'cancelado') return statusSim('826');
  return cte.tpServ === texto(inf, 'ide/tpServ') ? undefined : statusSim('830');
}

/** H059 a H075. Diferente do G, exige o desacordo também do tomador do exterior. */
export function conferirSubstituicaoDoOs(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const { estado } = p;
  if (texto(inf, 'ide/tpEmis') !== '1') return statusSim('503');
  const [chCTe] = chavesRelacionadas(inf);
  if (chCTe === undefined) return statusSim('505');
  const r = procurar(p, chCTe, '858', '568', '67');
  if ('cStat' in r) return r;
  if (r.cte.situacao === 'cancelado') return statusSim('569');
  if (associados(estado, chCTe, '3').length > 0) return statusSim('570');
  if (associados(estado, chCTe, '1').length > 0) return statusSim('659');
  if (eventosEmVigor(estado, chCTe, '610110').length === 0) return statusSim('739');
  if (!['0', '3'].includes(r.cte.tpCTe)) return statusSim('571');
  if (chCTe.slice(6, 20) !== emitenteDe(inf)) return statusSim('510');
  const tomador = numero(inf, 'toma');
  if (tomador !== '' && tomador !== numero(r.inf, 'toma')) return statusSim('552');
  const diferente = difere(inf, r.inf, 1);
  if (diferente !== undefined) return diferente;
  return p.agora.getTime() - r.cte.dhRecbtoMs > PRAZO_DA_SUBSTITUICAO ? statusSim('563') : undefined;
}

function conferirComplementado(
  p: PedidoCteSim,
  inf: ElementoXml,
  emitente: string,
  chCTe: string,
): StatusSim | undefined {
  const os = p.servico === 'CTeRecepcaoOSV4';
  if (chCTe.slice(6, 20) !== emitente) return statusSim('269');
  const r = os ? procurar(p, chCTe, '859', '267', '67') : procurar(p, chCTe, '849', '267');
  if ('cStat' in r) return r;
  if (!['0', '3'].includes(r.cte.tpCTe)) return statusSim('491');
  if (r.cte.situacao === 'cancelado') return statusSim('655');
  if (associados(p.estado, chCTe, '3').length > 0) return statusSim('657');
  if (associados(p.estado, chCTe, '1').length >= MAXIMO_DE_COMPLEMENTARES) return statusSim('520');
  const diferente = difere(inf, r.inf, 2);
  if (diferente !== undefined) return diferente;
  const grupo = os ? 'toma' : 'ide/toma4';
  const tomador = numero(inf, grupo);
  return tomador !== '' && tomador !== numero(r.inf, grupo) ? statusSim('804') : undefined;
}

/** G160 a G177. */
export function conferirComplementar(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const chaves = chavesRelacionadas(inf);
  if (chaves.length === 0) return statusSim('459');
  for (const chCTe of chaves) {
    const recusa = conferirComplementado(p, inf, emitenteDe(inf), chCTe);
    if (recusa !== undefined) return recusa;
  }
  return new Set(chaves).size < chaves.length ? statusSim('907') : undefined;
}

/** NT 2026.002, item 7: os CT-e do pagamento que esta prestação abate. */
export function conferirPagamentoAntecipado(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  for (const el of filhos(em(inf, 'ide/gPagAntecipado'), 'chDFePagAnt')) {
    const chCTe = textoDe(el).trim();
    const r = procurar(p, chCTe, '1030', '1031', chCTe.slice(20, 22) === '67' ? '67' : '57');
    if ('cStat' in r) return r;
    // A NT aceita o normal e o de substituição. O Simplificado tem códigos próprios para os dois.
    if (r.cte.tpCTe === '1') return statusSim('1033');
    if (r.cte.situacao === 'cancelado') return statusSim('1034');
    if (associados(p.estado, chCTe, '3').length > 0) return statusSim('1035');
    if (texto(r.inf, 'ide/tpPagAnt') !== '1') return statusSim('1039');
  }
  return undefined;
}

const tomadorDe = (inf: ElementoXml): string => {
  const indicador = texto(inf, 'ide/toma3/toma') || texto(inf, 'ide/toma4/toma') || texto(inf, 'toma/toma');
  const papel = PAPEIS[Number(texto(inf, 'ide/toma3/toma') || '4')];
  const grupo = papel?.[0] ?? (em(inf, 'ide/toma4') === undefined ? 'toma' : 'ide/toma4');
  return `${indicador} ${numero(inf, grupo)}`;
};

/** NT 2026.004, item 2: o CT-e de multa e juros repete os dados do referenciado. */
export function conferirMultaJuros(p: PedidoCteSim, inf: ElementoXml): StatusSim | undefined {
  const chCTe = texto(inf, 'ide/gMultaJuros/chCTeRef');
  if (chCTe === '') return undefined;
  const r = procurar(p, chCTe, '1073', '1074', texto(inf, 'ide/mod') === '67' ? '67' : '57');
  if ('cStat' in r) return r;
  // Normal, ou o normal do Simplificado. O tipo e o serviço do referenciado a NT v1.02 riscou: ficou só o modal.
  if (!['0', '5'].includes(texto(inf, 'ide/tpCTe'))) return statusSim('1082');
  if (r.cte.situacao === 'cancelado') return statusSim('1076');
  if (associados(p.estado, chCTe, '3').length > 0) return statusSim('1077');
  if (tomadorDe(inf) !== tomadorDe(r.inf)) return statusSim('1079');
  // No Simplificado a classificação está em cada prestação, e a NT manda não a conferir (1081).
  const simplificado = [inf, r.inf].some((x) => ['5', '6'].includes(texto(x, 'ide/tpCTe')));
  const iguais = [
    ['ide/UFIni', '1080'],
    ['ide/UFFim', '1080'],
    ...(simplificado ? [] : [['imp/IBSCBS/CST', '1081'] as const, ['imp/IBSCBS/cClassTrib', '1081'] as const]),
    ['ide/modal', '1083'],
  ] as const;
  const diferente = iguais.find(([campo]) => texto(inf, campo) !== texto(r.inf, campo));
  return diferente === undefined ? undefined : statusSim(diferente[1]);
}
