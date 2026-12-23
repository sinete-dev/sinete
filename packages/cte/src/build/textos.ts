/**
 * Texto e tamanho dos campos de texto do CT-e conferidos na entrada (ADR 0011). O tipo de cada campo vem do schema,
 * nunca de um número escrito aqui: a tabela só diz qual elemento do `infCte` recebe cada campo da entrada.
 */

import type { CampoDeTexto, ComplexType } from '@sinete/schemas';
import { conferirTextos } from '@sinete/schemas';
import type { Issues } from '../issues.ts';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../model.ts';

const norm = 'infCTeNorm';

const campos = (entrada: string, xml: string, nomes: readonly string[]): readonly CampoDeTexto[] =>
  nomes.map((c) => [`${entrada}.${c}`, `${xml}.${c}`] as const);

const ENDERECO = ['xLgr', 'nro', 'xCpl', 'xBairro', 'xMun'];

/** Só os campos copiados sem transformação: documentos, telefone, CEP e números a montagem formata e confere. */
export const CAMPOS: readonly CampoDeTexto[] = [
  ['natOp', 'ide.natOp'],
  ['xDetRetira', 'ide.xDetRetira'],
  ['envio.xMun', 'ide.xMunEnv'],
  ['inicio.xMun', 'ide.xMunIni'],
  ['fim.xMun', 'ide.xMunFim'],
  ...campos('tomador.outro', 'ide.toma4', ['xNome', 'xFant', 'email']),
  ...campos('tomador.outro.endereco', 'ide.toma4.enderToma', [...ENDERECO, 'cPais', 'xPais']),
  ...campos('complemento', 'compl', ['xCaracAd', 'xCaracSer', 'xEmi', 'origCalc', 'destCalc', 'xObs']),
  ...campos('complemento.fluxo', 'compl.fluxo', ['xOrig', 'xDest', 'xRota']),
  ['complemento.fluxo.passagens[]', 'compl.fluxo.pass.xPass'],
  ['complemento.obsCont[].xTexto', 'compl.ObsCont.xTexto'],
  ['complemento.obsFisco[].xTexto', 'compl.ObsFisco.xTexto'],
  ...campos('emitente', 'emit', ['xNome', 'xFant']),
  ...campos('emitente.endereco', 'emit.enderEmit', ENDERECO),
  ...(
    [
      ['remetente', 'rem', 'enderReme'],
      ['expedidor', 'exped', 'enderExped'],
      ['recebedor', 'receb', 'enderReceb'],
      ['destinatario', 'dest', 'enderDest'],
    ] as const
  ).flatMap(([entrada, xml, ender]) => [
    ...campos(entrada, xml, ['xNome', 'email']),
    ...campos(`${entrada}.endereco`, `${xml}.${ender}`, [...ENDERECO, 'cPais', 'xPais']),
  ]),
  ['remetente.xFant', 'rem.xFant'],
  ['destinatario.ISUF', 'dest.ISUF'],
  ['prestacao.componentes[].xNome', 'vPrest.Comp.xNome'],
  ['impostos.infAdFisco', 'imp.infAdFisco'],
  ...campos('carga', `${norm}.infCarga`, ['proPred', 'xOutCat']),
  ['carga.quantidades[].tpMed', `${norm}.infCarga.infQ.tpMed`],
  ['documentos.nfe[].PIN', `${norm}.infDoc.infNFe.PIN`],
  ...campos('documentos.nf[]', `${norm}.infDoc.infNF`, ['nRoma', 'nPed', 'serie', 'nDoc', 'nCFOP', 'PIN']),
  ...campos('documentos.outros[]', `${norm}.infDoc.infOutros`, ['descOutros', 'nDoc']),
  ...(['nfe', 'nf', 'outros'] as const).flatMap((d) => {
    const xml = `${norm}.infDoc.${{ nfe: 'infNFe', nf: 'infNF', outros: 'infOutros' }[d]}`;
    return campos(`documentos.${d}[]`, xml, ['infUnidTransp', 'infUnidCarga']).map(
      ([de, para]) => [`${de}[]`, para] as const,
    );
  }),
  ...campos('transportesAnteriores[]', `${norm}.docAnt.emiDocAnt`, ['IE', 'xNome']),
  ...campos('transportesAnteriores[].papel[]', `${norm}.docAnt.emiDocAnt.idDocAnt.idDocAntPap`, [
    'serie',
    'subser',
    'nDoc',
  ]),
  ['rodoviario.RNTRC', `${norm}.infModal.rodo.RNTRC`],
  ...campos('rodoviario.ordensDeColeta[]', `${norm}.infModal.rodo.occ`, ['serie', 'nOcc']),
  ['rodoviario.ordensDeColeta[].emitente.cInt', `${norm}.infModal.rodo.occ.emiOcc.cInt`],
  ...campos('aereo', `${norm}.infModal.aereo`, ['nMinu', 'nOCA']),
  ['aereo.xDime', `${norm}.infModal.aereo.natCarga.xDime`],
  ['aereo.cInfManu[]', `${norm}.infModal.aereo.natCarga.cInfManu`],
  ['aereo.tarifa.cTar', `${norm}.infModal.aereo.tarifa.cTar`],
  ...campos('aereo.perigosos[]', `${norm}.infModal.aereo.peri`, ['nONU', 'qTotEmb']),
  ...campos('aquaviario', `${norm}.infModal.aquav`, ['xNavio', 'nViag', 'irin']),
  ['aquaviario.balsas[]', `${norm}.infModal.aquav.balsa.xBalsa`],
  ['aquaviario.conteineres[].nCont', `${norm}.infModal.aquav.detCont.nCont`],
  ['aquaviario.conteineres[].lacres[]', `${norm}.infModal.aquav.detCont.lacre.nLacre`],
  ...campos('aquaviario.conteineres[].nf[]', `${norm}.infModal.aquav.detCont.infDoc.infNF`, ['serie', 'nDoc']),
  ['ferroviario.fluxo', `${norm}.infModal.ferrov.fluxo`],
  ...campos('ferroviario.trafegoMutuo.ferrovias[]', `${norm}.infModal.ferrov.trafMut.ferroEnv`, ['cInt', 'xNome']),
  ...campos(
    'ferroviario.trafegoMutuo.ferrovias[].endereco',
    `${norm}.infModal.ferrov.trafMut.ferroEnv.enderFerro`,
    ENDERECO,
  ),
  ...campos('dutoviario', `${norm}.infModal.duto`, ['codPontoEntrada', 'codPontoSaida', 'nContrato']),
  ['multimodal.COTM', `${norm}.infModal.multimodal.COTM`],
  ['multimodal.seguro.xSeg', `${norm}.infModal.multimodal.seg.infSeg.xSeg`],
  ...campos('multimodal.seguro', `${norm}.infModal.multimodal.seg`, ['nApol', 'nAver']),
  ...campos('veiculosNovos[]', `${norm}.veicNovos`, ['chassi', 'cCor', 'xCor', 'cMod']),
  ['cobranca.fatura.nFat', `${norm}.cobr.fat.nFat`],
  ['cobranca.duplicatas[].nDup', `${norm}.cobr.dup.nDup`],
  ...campos('respTec', 'infRespTec', ['xContato', 'email']),
  ['contingencia.xJust', 'ide.xJust'],
];

/** Grupos do CT-e Simplificado de mesmo nome na entrada e no lugar do normal: só muda onde ficam no `infCte`. */
const IGUAIS_NO_SIMPLIFICADO =
  /^(natOp|xDetRetira|envio|complemento\.(xCarac|fluxo|xObs|obs)|emitente|impostos|carga|rodoviario|aereo|aquaviario|cobranca|respTec|contingencia)/;

export const CAMPOS_DO_SIMPLIFICADO: readonly CampoDeTexto[] = [
  ...CAMPOS.filter(([entrada]) => IGUAIS_NO_SIMPLIFICADO.test(entrada) && entrada !== 'carga.quantidades[].tpMed').map(
    ([entrada, xml]) => [entrada, xml.replace(`${norm}.`, '')] as const,
  ),
  ...campos('tomador', 'toma', ['xNome', 'ISUF', 'email']),
  ...campos('tomador.endereco', 'toma.enderToma', [...ENDERECO, 'cPais', 'xPais']),
  ['prestacoes[].inicio.xMun', 'det.xMunIni'],
  ['prestacoes[].fim.xMun', 'det.xMunFim'],
  ['prestacoes[].componentes[].xNome', 'det.Comp.xNome'],
  ['prestacoes[].nfe[].PIN', 'det.infNFe.PIN'],
  ['prestacoes[].nfe[].infUnidTransp[]', 'det.infNFe.infUnidTransp'],
  ['prestacoes[].nfe[].infUnidCarga[]', 'det.infNFe.infUnidCarga'],
];

/** Grupos do CT-e OS de mesmo nome na entrada e no lugar do normal. */
const IGUAIS_NO_OS =
  /^(natOp|envio|inicio|fim|complemento\.(xCarac|xEmi|xObs|obs)|emitente|prestacao|impostos|cobranca|respTec|contingencia)/;

export const CAMPOS_DO_OS: readonly CampoDeTexto[] = [
  ...CAMPOS.filter(([entrada]) => IGUAIS_NO_OS.test(entrada)),
  ['emitente.ISUFEmit', 'emit.ISUFEmit'],
  ...campos('tomador', 'toma', ['xNome', 'xFant', 'email']),
  ...campos('tomador.endereco', 'toma.enderToma', [...ENDERECO, 'cPais', 'xPais']),
  ['servico.xDescServ', `${norm}.infServico.xDescServ`],
  ...campos('documentos[]', `${norm}.infDocRef`, ['nDoc', 'serie', 'subserie']),
  ...campos('seguros[]', `${norm}.seg`, ['xSeg', 'nApol']),
  ...campos('rodoviario', `${norm}.infModal.rodoOS`, ['TAF', 'NroRegEstadual']),
  ...campos('rodoviario.veiculo', `${norm}.infModal.rodoOS.veic`, ['placa', 'RENAVAM']),
  ...campos('rodoviario.veiculo.proprietario', `${norm}.infModal.rodoOS.veic.prop`, ['TAF', 'NroRegEstadual', 'xNome']),
  ['gtve[].componentes[].xComp', `${norm}.infGTVe.Comp.xComp`],
];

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
  const pular = new Set([...issues.list.map((i) => i.caminho), ...substituidos]);
  for (const t of conferirTextos(entrada, infCte, campos, pular)) issues.add(t.caminho, 'campo_invalido', t.mensagem);
}
