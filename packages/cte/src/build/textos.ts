/**
 * Texto e tamanho dos campos de texto do CT-e conferidos na entrada (ADR 0011). O tipo de cada campo vem do schema,
 * nunca de um número escrito aqui: a tabela só diz qual elemento do `infCte` recebe cada campo da entrada.
 */

import type { CampoDeTexto, ComplexType } from '@sinete/schemas';
import { conferirTextos } from '@sinete/schemas';
import type { Issues } from '../issues.ts';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../model.ts';
import { TCTe_infCte_compl_ObsCont } from '../schemas/4.00.ts';
import { CTE_NS } from './comum.ts';
import { digits } from './contexto.ts';
import { conferirFaltas } from './obrigatorios.ts';

const norm = 'infCTeNorm';

const campos = (entrada: string, xml: string, nomes: readonly string[]): readonly CampoDeTexto[] =>
  nomes.map((c) => [`${entrada}.${c}`, `${xml}.${c}`] as const);

const ENDERECO = ['xLgr', 'nro', 'xCpl', 'xBairro', 'xMun'];

/** Os campos copiados sem transformação, de texto livre ou de lista fechada. Documentos e números a montagem confere. */
export const CAMPOS: readonly CampoDeTexto[] = [
  ['natOp', 'ide.natOp'],
  ['tpImp', 'ide.tpImp'],
  ['xDetRetira', 'ide.xDetRetira'],
  ['tomador.indIEToma', 'ide.indIEToma'],
  ['envio.xMun', 'ide.xMunEnv'],
  ['inicio.xMun', 'ide.xMunIni'],
  ['fim.xMun', 'ide.xMunFim'],
  ...campos('tomador.outro', 'ide.toma4', ['xNome', 'xFant', 'fone', 'email']),
  ...campos('tomador.outro.endereco', 'ide.toma4.enderToma', [...ENDERECO, 'CEP', 'cPais', 'xPais']),
  ...campos('complemento', 'compl', ['xCaracAd', 'xCaracSer', 'xEmi', 'origCalc', 'destCalc', 'xObs']),
  ...campos('complemento.fluxo', 'compl.fluxo', ['xOrig', 'xDest', 'xRota']),
  ['complemento.fluxo.passagens[]', 'compl.fluxo.pass.xPass'],
  ['complemento.entrega.hora.hProg', 'compl.Entrega.comHora.hProg'],
  ...campos('complemento.entrega.hora', 'compl.Entrega.noInter', ['hIni', 'hFim']),
  ['complemento.obsCont[].xTexto', 'compl.ObsCont.xTexto'],
  ['complemento.obsFisco[].xTexto', 'compl.ObsFisco.xTexto'],
  ...campos('emitente', 'emit', ['IEST', 'xNome', 'xFant', 'ISUFEmit', 'CRT']),
  ...campos('emitente.endereco', 'emit.enderEmit', [...ENDERECO, 'CEP', 'fone']),
  ...(
    [
      ['remetente', 'rem', 'enderReme'],
      ['expedidor', 'exped', 'enderExped'],
      ['recebedor', 'receb', 'enderReceb'],
      ['destinatario', 'dest', 'enderDest'],
    ] as const
  ).flatMap(([entrada, xml, ender]) => [
    ...campos(entrada, xml, ['xNome', 'fone', 'email']),
    ...campos(`${entrada}.endereco`, `${xml}.${ender}`, [...ENDERECO, 'CEP', 'cPais', 'xPais']),
  ]),
  ['remetente.xFant', 'rem.xFant'],
  ['destinatario.ISUF', 'dest.ISUF'],
  ['prestacao.componentes[].xNome', 'vPrest.Comp.xNome'],
  ['impostos.icms.cBenef', 'imp.ICMS.ICMS20.cBenef'],
  ['impostos.infAdFisco', 'imp.infAdFisco'],
  ...campos('carga', `${norm}.infCarga`, ['proPred', 'xOutCat']),
  ...campos('carga.quantidades[]', `${norm}.infCarga.infQ`, ['cUnid', 'tpMed']),
  ['documentos.nfe[].PIN', `${norm}.infDoc.infNFe.PIN`],
  ...campos('documentos.nf[]', `${norm}.infDoc.infNF`, ['nRoma', 'nPed', 'mod', 'serie', 'nDoc', 'nCFOP', 'PIN']),
  ...campos('documentos.outros[]', `${norm}.infDoc.infOutros`, ['tpDoc', 'descOutros', 'nDoc']),
  ...(['nfe', 'nf', 'outros'] as const).flatMap((d) => {
    const xml = `${norm}.infDoc.${{ nfe: 'infNFe', nf: 'infNF', outros: 'infOutros' }[d]}`;
    return campos(`documentos.${d}[]`, xml, ['infUnidTransp', 'infUnidCarga']).map(
      ([de, para]) => [`${de}[]`, para] as const,
    );
  }),
  ...campos('transportesAnteriores[]', `${norm}.docAnt.emiDocAnt`, ['IE', 'UF', 'xNome']),
  ...campos('transportesAnteriores[].papel[]', `${norm}.docAnt.emiDocAnt.idDocAnt.idDocAntPap`, [
    'tpDoc',
    'serie',
    'subser',
    'nDoc',
  ]),
  ['rodoviario.RNTRC', `${norm}.infModal.rodo.RNTRC`],
  ...campos('rodoviario.ordensDeColeta[]', `${norm}.infModal.rodo.occ`, ['serie', 'nOcc']),
  ...campos('rodoviario.ordensDeColeta[].emitente', `${norm}.infModal.rodo.occ.emiOcc`, ['cInt', 'IE', 'UF', 'fone']),
  ...campos('aereo', `${norm}.infModal.aereo`, ['nMinu', 'nOCA']),
  ['aereo.xDime', `${norm}.infModal.aereo.natCarga.xDime`],
  ['aereo.cInfManu[]', `${norm}.infModal.aereo.natCarga.cInfManu`],
  ...campos('aereo.tarifa', `${norm}.infModal.aereo.tarifa`, ['CL', 'cTar']),
  ...campos('aereo.perigosos[]', `${norm}.infModal.aereo.peri`, ['nONU', 'qTotEmb']),
  ['aereo.perigosos[].uniAP', `${norm}.infModal.aereo.peri.infTotAP.uniAP`],
  ...campos('aquaviario', `${norm}.infModal.aquav`, ['xNavio', 'nViag', 'direc', 'irin', 'tpNav']),
  ['aquaviario.balsas[]', `${norm}.infModal.aquav.balsa.xBalsa`],
  ['aquaviario.conteineres[].nCont', `${norm}.infModal.aquav.detCont.nCont`],
  ['aquaviario.conteineres[].lacres[]', `${norm}.infModal.aquav.detCont.lacre.nLacre`],
  ...campos('aquaviario.conteineres[].nf[]', `${norm}.infModal.aquav.detCont.infDoc.infNF`, ['serie', 'nDoc']),
  ...campos('ferroviario', `${norm}.infModal.ferrov`, ['tpTraf', 'fluxo']),
  ...campos('ferroviario.trafegoMutuo', `${norm}.infModal.ferrov.trafMut`, ['respFat', 'ferrEmi']),
  ...campos('ferroviario.trafegoMutuo.ferrovias[]', `${norm}.infModal.ferrov.trafMut.ferroEnv`, [
    'cInt',
    'IE',
    'xNome',
  ]),
  ...campos('ferroviario.trafegoMutuo.ferrovias[].endereco', `${norm}.infModal.ferrov.trafMut.ferroEnv.enderFerro`, [
    ...ENDERECO,
    'CEP',
  ]),
  ...campos('dutoviario', `${norm}.infModal.duto`, [
    'classDuto',
    'tpContratacao',
    'codPontoEntrada',
    'codPontoSaida',
    'nContrato',
  ]),
  ...campos('multimodal', `${norm}.infModal.multimodal`, ['COTM', 'indNegociavel']),
  ['multimodal.seguro.xSeg', `${norm}.infModal.multimodal.seg.infSeg.xSeg`],
  ...campos('multimodal.seguro', `${norm}.infModal.multimodal.seg`, ['nApol', 'nAver']),
  ...campos('veiculosNovos[]', `${norm}.veicNovos`, ['chassi', 'cCor', 'xCor', 'cMod']),
  ['cobranca.fatura.nFat', `${norm}.cobr.fat.nFat`],
  ['cobranca.duplicatas[].nDup', `${norm}.cobr.dup.nDup`],
  ...campos('respTec', 'infRespTec', ['xContato', 'email', 'fone']),
  ['contingencia.xJust', 'ide.xJust'],
];

/**
 * O `xCampo` das observações, que no XML é atributo e a tabela dos elementos não alcança. O tipo é o do schema, igual nos
 * dois grupos e nos três documentos.
 */
const XCAMPO: readonly CampoDeTexto[] = ['obsCont', 'obsFisco'].map((o) => [`complemento.${o}[].xCampo`, 'xCampo']);
const OBSERVACAO: ComplexType = {
  id: 'xCampo',
  ns: CTE_NS,
  c: { g: 's', i: (TCTe_infCte_compl_ObsCont.a ?? []).map(({ a, t }) => ({ e: a, t })) },
};

/** O que a montagem reduz aos dígitos. O valor sem nenhum dígito fica como veio, para ser recusado pelo formato. */
const SO_DIGITOS: ReadonlySet<string> = new Set(['fone', 'CEP', 'IEST']);

/** Os grupos em que a IE também vai só com os dígitos. */
const IE_SO_DIGITOS: ReadonlySet<string> = new Set(['ferrovias', 'ordensDeColeta']);

/**
 * A entrada como vai ao XML: telefone, CEP e essas inscrições sem a pontuação. O grupo sem nada a trocar volta como veio,
 * e é o caso da data e do decimal. O trocado mantém o protótipo: a entrada pode ser instância de classe.
 */
function semPontuacao(v: unknown, chave = '', ie = false): unknown {
  if (typeof v === 'string') return SO_DIGITOS.has(chave) || (ie && chave === 'IE') ? digits(v) || v : v;
  if (v === null || typeof v !== 'object') return v;
  const lista = Array.isArray(v);
  const itens = Object.entries(v).map(([k, x]) => {
    return [k, x, semPontuacao(x, lista ? chave : k, ie || IE_SO_DIGITOS.has(k))] as const;
  });
  if (itens.every(([, antes, depois]) => antes === depois)) return v;
  if (lista) return itens.map(([, , depois]) => depois);
  const copia: object = Object.create(Object.getPrototypeOf(v));
  return Object.assign(copia, Object.fromEntries(itens.map(([k, , depois]) => [k, depois])));
}

/** Grupos do CT-e Simplificado de mesmo nome na entrada e no lugar do normal: só muda onde ficam no `infCte`. */
const IGUAIS_NO_SIMPLIFICADO =
  /^(natOp|tpImp|xDetRetira|envio|complemento\.(xCarac|fluxo|xObs|obs)|emitente|impostos|carga|rodoviario|aereo|aquaviario|cobranca|respTec|contingencia)/;

export const CAMPOS_DO_SIMPLIFICADO: readonly CampoDeTexto[] = [
  ...CAMPOS.filter(([entrada]) => IGUAIS_NO_SIMPLIFICADO.test(entrada)).map(
    ([entrada, xml]) => [entrada, xml.replace(`${norm}.`, '')] as const,
  ),
  ...campos('tomador', 'toma', ['indIEToma', 'xNome', 'ISUF', 'fone', 'email']),
  ...campos('tomador.endereco', 'toma.enderToma', [...ENDERECO, 'CEP', 'cPais', 'xPais']),
  ['prestacoes[].inicio.xMun', 'det.xMunIni'],
  ['prestacoes[].fim.xMun', 'det.xMunFim'],
  ['prestacoes[].componentes[].xNome', 'det.Comp.xNome'],
  ['prestacoes[].nfe[].PIN', 'det.infNFe.PIN'],
  ['prestacoes[].nfe[].infUnidTransp[]', 'det.infNFe.infUnidTransp'],
  ['prestacoes[].nfe[].infUnidCarga[]', 'det.infNFe.infUnidCarga'],
];

/** Grupos do CT-e OS de mesmo nome na entrada e no lugar do normal. */
const IGUAIS_NO_OS =
  /^(natOp|tpImp|envio|inicio|fim|complemento\.(xCarac|xEmi|xObs|obs)|emitente|prestacao|impostos|cobranca|respTec|contingencia)/;

export const CAMPOS_DO_OS: readonly CampoDeTexto[] = [
  ...CAMPOS.filter(([entrada]) => IGUAIS_NO_OS.test(entrada)),
  ['tomador.indIEToma', 'ide.indIEToma'],
  ...campos('tomador', 'toma', ['xNome', 'xFant', 'fone', 'email']),
  ...campos('tomador.endereco', 'toma.enderToma', [...ENDERECO, 'CEP', 'cPais', 'xPais']),
  ['servico.xDescServ', `${norm}.infServico.xDescServ`],
  ...campos('documentos[]', `${norm}.infDocRef`, ['nDoc', 'serie', 'subserie']),
  ...campos('seguros[]', `${norm}.seg`, ['respSeg', 'xSeg', 'nApol']),
  ...campos('rodoviario', `${norm}.infModal.rodoOS`, ['TAF', 'NroRegEstadual']),
  ...campos('rodoviario.veiculo', `${norm}.infModal.rodoOS.veic`, ['placa', 'RENAVAM']),
  ...campos('rodoviario.veiculo.proprietario', `${norm}.infModal.rodoOS.veic.prop`, [
    'TAF',
    'NroRegEstadual',
    'xNome',
    'tpProp',
  ]),
  ['rodoviario.fretamento.tpFretamento', `${norm}.infModal.rodoOS.infFretamento.tpFretamento`],
  ...campos('gtve[].componentes[]', `${norm}.infGTVe.Comp`, ['tpComp', 'xComp']),
];

/** O `tpImp` tem padrão, e a hora de entrega que falta depende do `tpHor`. */
const COM_REGRA_PROPRIA: readonly string[] = [
  'tpImp',
  ...['hProg', 'hIni', 'hFim'].map((h) => `complemento.entrega.hora.${h}`),
];

/** O campo da opção que não foi escolhida, que a montagem deixa de lado: a hora fora do `tpHor` e o `cBenef` do ICMS sem benefício. */
function foraDaOpcao({ complemento, impostos }: DadosCte | DadosCteSimplificado | DadosCteOs): string[] {
  const { hora } = (complemento as DadosCte['complemento'])?.entrega ?? {};
  const usadas = hora === undefined || hora.tpHor === '0' ? [] : hora.tpHor === '4' ? ['hIni', 'hFim'] : ['hProg'];
  const horas = ['hProg', 'hIni', 'hFim']
    .filter((h) => !usadas.includes(h))
    .map((h) => `complemento.entrega.hora.${h}`);
  const icms: Partial<Record<'CST' | 'indSN' | 'vICMSPrevisto', unknown>> = impostos?.icms ?? {};
  const semBeneficio = icms.CST === '00' || icms.indSN === true || icms.vICMSPrevisto !== undefined;
  return semBeneficio ? [...horas, 'impostos.icms.cBenef'] : horas;
}

/**
 * Confere os textos da entrada. O campo que já tem ocorrência de outra conferência não ganha outra, e o que o montador
 * troca por um literal (`substituidos`, os nomes em homologação) não é conferido: o texto dele não chega ao XML.
 */
export function conferirTextosDaEntrada(
  entrada: DadosCte | DadosCteSimplificado | DadosCteOs,
  infCte: ComplexType,
  issues: Issues,
  substituidos: readonly string[],
  campos: readonly CampoDeTexto[] = CAMPOS,
): void {
  const pular = new Set([...issues.list.map((i) => i.caminho), ...substituidos, ...foraDaOpcao(entrada)]);
  const conferir = (raiz: ComplexType, tabela: readonly CampoDeTexto[]): void => {
    for (const t of conferirTextos(semPontuacao(entrada), raiz, tabela, pular)) {
      issues.add(t.caminho, 'campo_invalido', t.mensagem);
      pular.add(t.caminho);
    }
    conferirFaltas(entrada, raiz, tabela, new Set([...pular, ...COM_REGRA_PROPRIA]), issues);
  };
  conferir(infCte, campos);
  conferir(OBSERVACAO, XCAMPO);
}
