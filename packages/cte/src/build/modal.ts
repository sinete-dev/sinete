/** O modal (`infModal`) e o vínculo com o CT-e multimodal (`infServVinc`), com as regras G025 a G032 e G070 a G075. */

import { lerCnpj } from '@sinete/validators';
import regras from '../data/regras.json' with { type: 'json' };
import { D0302_0303, D0906_OPC, D1104, D1302 } from '../decimal.ts';
import type {
  Aereo,
  Aquaviario,
  DadosComunsCte,
  DadosCte,
  DadosCteNormal,
  Dutoviario,
  Ferroviario,
  Impostos,
  Modal,
  ModalCte,
  Multimodal,
  Rodoviario,
} from '../model.ts';
import type { Ctx, Obj } from './contexto.ts';
import { baseDoDocumento, CNPJ_EXTERIOR, clean, digits, lista, numeroDoDocumento } from './contexto.ts';
import type { Emissao, TipoDeChave } from './documentos.ts';
import { conferirChave, semDocumentos } from './documentos.ts';
import type { Montado, Participantes } from './participantes.ts';

/** Código do modal no `ide` e o elemento dele no `infModal`. */
export const MODAIS: Readonly<Record<Modal, { readonly codigo: string; readonly elemento: string }>> = {
  rodoviario: { codigo: '01', elemento: 'rodo' },
  aereo: { codigo: '02', elemento: 'aereo' },
  aquaviario: { codigo: '03', elemento: 'aquav' },
  ferroviario: { codigo: '04', elemento: 'ferrov' },
  dutoviario: { codigo: '05', elemento: 'duto' },
  multimodal: { codigo: '06', elemento: 'multimodal' },
};

/** Prestação a estabelecimento industrial, os CFOP da regra 759. */
const CFOP_DE_CABOTAGEM = ['5352', '6352'];

const NFE_DO_CONTEINER: TipoDeChave = {
  mod: '55',
  nome: 'NF-e do contêiner',
  invalida: ['G040', '843'],
  repetida: ['G039', '527'],
};
const FERRO_ORIGEM: TipoDeChave = {
  mod: '57',
  nome: 'CT-e da ferrovia de origem',
  invalida: ['G032', '842'],
  // Só há uma chave: a regra existe para o tipo e nunca é usada.
  repetida: ['G032', '842'],
};
const MULTIMODAL: TipoDeChave = {
  mod: '57',
  nome: 'CT-e multimodal',
  invalida: ['G071', '845'],
  antiga: { regra: ['G071a', '932'], meses: regras.chaveAntiga.meses },
  repetida: ['G070', '714'],
};

/** O que a montagem do modal lê do resto da entrada, no CT-e e no Simplificado. */
export type EntradaDoModal = ModalCte &
  Pick<DadosComunsCte, 'CFOP' | 'tpServ' | 'complemento'> & { readonly impostos: Pick<Impostos, 'icms'> };

type ParticipantesDoModal = Pick<Participantes, 'atores' | 'tomador'>;

/** O modal da entrada: o grupo informado ou, no complementar, o campo `modal`. */
export function modalDaEntrada(ctx: Ctx, entrada: DadosCte): Modal | undefined {
  if (entrada.complementados !== undefined) {
    const { modal = 'rodoviario' } = entrada;
    if (Object.hasOwn(MODAIS, modal)) return modal;
    ctx.issues.add('modal', 'campo_invalido', `um de: ${Object.keys(MODAIS).join(', ')}`);
    return undefined;
  }
  return modalDoGrupo(ctx, entrada);
}

/** O único grupo de modal informado, entre os que o CT-e aceita. */
export function modalDoGrupo(
  ctx: Ctx,
  entrada: Readonly<Partial<Record<Modal, unknown>>>,
  aceitos: readonly Modal[] = Object.keys(MODAIS) as Modal[],
): Modal | undefined {
  const [modal, outro] = (Object.keys(MODAIS) as Modal[]).filter((m) => entrada[m] !== undefined);
  if (modal === undefined) {
    ctx.issues.add('rodoviario', 'campo_obrigatorio', `informe o modal: ${aceitos.join(', ')}`);
    return undefined;
  }
  if (!aceitos.includes(modal)) {
    ctx.issues.add(modal, 'campo_invalido', `modal não aceito; um de: ${aceitos.join(', ')}`);
    return undefined;
  }
  if (outro !== undefined) {
    ctx.issues.add(outro, 'combinacao_invalida', `um modal só: ${modal} ou ${outro}`);
    return undefined;
  }
  return modal;
}

function montarRodo(ctx: Ctx, r: Rodoviario): Obj {
  return clean({
    RNTRC: r.RNTRC,
    occ: lista(r.ordensDeColeta)?.map((o, n) => {
      const caminho = `rodoviario.ordensDeColeta[${n}]`;
      const cnpj = lerCnpj(o.emitente.CNPJ, { caminho: `${caminho}.emitente.CNPJ` });
      if (!cnpj.ok) ctx.issues.validador(cnpj.erro);
      return clean({
        serie: o.serie,
        nOcc: o.nOcc,
        dEmi: ctx.data(o.dEmi, `${caminho}.dEmi`),
        emiOcc: clean({
          CNPJ: cnpj.ok ? cnpj.valor : o.emitente.CNPJ,
          cInt: o.emitente.cInt,
          IE: digits(o.emitente.IE),
          UF: o.emitente.UF,
          fone: o.emitente.fone === undefined ? undefined : digits(o.emitente.fone),
        }),
      });
    }),
  });
}

function montarAereo(ctx: Ctx, a: Aereo, entrada: EntradaDoModal): Obj {
  const { fluxo, entrega } = entrada.complemento ?? {};
  for (const campo of ['xOrig', 'xDest'] as const) {
    if (fluxo?.[campo] === undefined) {
      const mensagem = 'o modal aéreo exige a sigla do aeroporto de origem e do de destino';
      ctx.issues.add(`complemento.fluxo.${campo}`, 'campo_obrigatorio', mensagem);
    }
  }
  // Sem a data, a entrega sai como "sem data definida".
  if (entrega !== undefined && (entrega.data ?? { tpPer: '0' }).tpPer === '0') {
    ctx.issues.add('complemento.entrega', 'combinacao_invalida', 'o modal aéreo não aceita entrega sem data definida');
  }
  return clean({
    nMinu: a.nMinu,
    nOCA: a.nOCA,
    dPrevAereo: ctx.data(a.dPrevAereo, 'aereo.dPrevAereo'),
    natCarga: clean({ xDime: a.xDime, cInfManu: lista(a.cInfManu) }),
    tarifa: clean({
      CL: a.tarifa.CL,
      cTar: a.tarifa.cTar,
      vTar: ctx.reqTexto(a.tarifa.vTar, 'aereo.tarifa.vTar', D1302),
    }),
    peri: lista(a.perigosos)?.map((p, n) => ({
      nONU: p.nONU,
      qTotEmb: p.qTotEmb,
      infTotAP: { qTotProd: ctx.reqTexto(p.qTotProd, `aereo.perigosos[${n}].qTotProd`, D1104), uniAP: p.uniAP },
    })),
  });
}

function montarConteineres(ctx: Ctx, a: Aquaviario, entrada: EntradaDoModal, emissao: Emissao): Obj[] | undefined {
  const conteineres = lista(a.conteineres);
  const exige = semDocumentos(entrada.tpServ);
  if (exige && conteineres === undefined) {
    ctx.issues.regra(
      'aquaviario.conteineres',
      'campo_obrigatorio',
      'o redespacho intermediário e o serviço vinculado a multimodal exigem os contêineres',
      ['G028', '526'],
    );
  }
  if (!exige && conteineres !== undefined) {
    ctx.issues.add(
      'aquaviario.conteineres',
      'combinacao_invalida',
      'os contêineres só vão no redespacho intermediário e no serviço vinculado a multimodal',
    );
  }
  return conteineres?.map((c, n) => {
    const caminho = `aquaviario.conteineres[${n}]`;
    const [nfe, nf] = [lista(c.nfe), lista(c.nf)];
    if (nfe !== undefined && nf !== undefined) {
      ctx.issues.add(caminho, 'combinacao_invalida', 'um tipo só de documento por contêiner: nfe ou nf');
    }
    const rateio = (v: typeof c, tipo: 'nfe' | 'nf', k: number): string | undefined =>
      ctx.texto(v[tipo]?.[k]?.unidRat, `${caminho}.${tipo}[${k}].unidRat`, D0302_0303);
    const vistas = new Map<string, string>();
    const infDoc =
      nfe === undefined
        ? nf && { infNF: nf.map((d, k) => clean({ serie: d.serie, nDoc: d.nDoc, unidRat: rateio(c, 'nf', k) })) }
        : {
            infNFe: nfe.map((d, k) =>
              clean({
                chave: conferirChave(ctx, d.chave, `${caminho}.nfe[${k}].chave`, NFE_DO_CONTEINER, vistas, emissao)
                  .chave,
                unidRat: rateio(c, 'nfe', k),
              }),
            ),
          };
    return clean({ nCont: c.nCont, lacre: lista(c.lacres)?.map((nLacre) => ({ nLacre })), infDoc });
  });
}

function montarAquaviario(
  ctx: Ctx,
  a: Aquaviario,
  entrada: EntradaDoModal,
  { atores, tomador }: ParticipantesDoModal,
  emitente: string | undefined,
  emissao: Emissao,
): Obj {
  const destinatario = numeroDoDocumento(atores.destinatario?.doc);
  const mesmo =
    destinatario !== undefined &&
    [emitente, numeroDoDocumento(atores.remetente?.doc), numeroDoDocumento(tomador?.doc)].includes(destinatario);
  if (
    a.tpNav === '1' &&
    mesmo &&
    !emissao.repeteOutro &&
    CFOP_DE_CABOTAGEM.includes(entrada.CFOP) &&
    !['00', undefined].includes(entrada.impostos.icms.CST)
  ) {
    ctx.issues.regra(
      'impostos.icms.CST',
      'combinacao_invalida',
      'na cabotagem com CFOP 5352 ou 6352, com o destinatário também emitente, remetente ou tomador, a CST é 00',
      ['NT 2025.001', '759'],
    );
  }
  return clean({
    vPrest: ctx.reqTexto(a.vPrest, 'aquaviario.vPrest', D1302),
    vAFRMM: ctx.reqTexto(a.vAFRMM, 'aquaviario.vAFRMM', D1302),
    xNavio: a.xNavio,
    balsa: lista(a.balsas)?.map((xBalsa) => ({ xBalsa })),
    nViag: a.nViag,
    direc: a.direc,
    irin: a.irin,
    detCont: montarConteineres(ctx, a, entrada, emissao),
    tpNav: a.tpNav,
  });
}

function montarFerroviario(ctx: Ctx, f: Ferroviario, emissao: Emissao): Obj {
  const t = f.trafegoMutuo;
  const onde = 'ferroviario.trafegoMutuo';
  if (f.tpTraf === '1' && t === undefined) {
    ctx.issues.regra(onde, 'campo_obrigatorio', 'o tráfego mútuo exige os dados dele', ['G029', '582']);
  }
  if (t?.respFat === '1' && t.ferrEmi !== '1') {
    const mensagem = 'a ferrovia de origem emite o CT-e que ela fatura';
    ctx.issues.regra(`${onde}.ferrEmi`, 'combinacao_invalida', mensagem, ['G030', '583']);
  }
  if (t?.respFat === '2' && t.chCTeFerroOrigem === undefined) {
    const mensagem = 'informe o CT-e da ferrovia de origem';
    ctx.issues.regra(`${onde}.chCTeFerroOrigem`, 'campo_obrigatorio', mensagem, ['G031', '584']);
  }
  const origem = t?.chCTeFerroOrigem;
  return clean({
    tpTraf: f.tpTraf,
    trafMut:
      t &&
      clean({
        respFat: t.respFat,
        ferrEmi: t.ferrEmi,
        vFrete: ctx.reqTexto(t.vFrete, `${onde}.vFrete`, D1302),
        chCTeFerroOrigem:
          origem === undefined
            ? undefined
            : conferirChave(ctx, origem, `${onde}.chCTeFerroOrigem`, FERRO_ORIGEM, new Map(), emissao).chave,
        ferroEnv: lista(t.ferrovias)?.map((v, n) => {
          const caminho = `${onde}.ferrovias[${n}]`;
          const { endereco: e } = v;
          const cnpj = lerCnpj(v.CNPJ, { caminho: `${caminho}.CNPJ` });
          // Zeros: a ferrovia que não tem CNPJ.
          if (!cnpj.ok && v.CNPJ !== CNPJ_EXTERIOR) ctx.issues.validador(cnpj.erro);
          ctx.municipio(e, `${caminho}.endereco`);
          return clean({
            CNPJ: cnpj.ok ? cnpj.valor : v.CNPJ,
            cInt: v.cInt,
            IE: v.IE === undefined ? undefined : digits(v.IE),
            xNome: v.xNome,
            enderFerro: clean({
              xLgr: e.xLgr,
              nro: e.nro,
              xCpl: e.xCpl,
              xBairro: e.xBairro,
              cMun: e.cMun,
              xMun: e.xMun,
              CEP: digits(e.CEP),
              UF: e.UF,
            }),
          });
        }),
      }),
    fluxo: f.fluxo,
  });
}

function montarDutoviario(ctx: Ctx, d: Dutoviario): Obj {
  const falta = (
    campo: 'tpContratacao' | 'codPontoEntrada' | 'codPontoSaida',
    mensagem: string,
    cStat: string,
  ): void => {
    if (d[campo] === undefined) {
      ctx.issues.regra(`dutoviario.${campo}`, 'campo_obrigatorio', mensagem, ['NT 2025.001', cStat]);
    }
  };
  if (d.classDuto === '1') falta('tpContratacao', 'o gasoduto exige o tipo de contratação', '371');
  if (d.tpContratacao === '0') {
    falta('codPontoEntrada', 'a contratação ponto a ponto exige os pontos de entrada e de saída', '372');
    falta('codPontoSaida', 'a contratação ponto a ponto exige os pontos de entrada e de saída', '372');
  }
  if (d.tpContratacao === '1') falta('codPontoEntrada', 'a capacidade de entrada exige o ponto de entrada', '373');
  if (d.tpContratacao === '2') falta('codPontoSaida', 'a capacidade de saída exige o ponto de saída', '374');
  return clean({
    vTar: ctx.texto(d.vTar, 'dutoviario.vTar', D0906_OPC),
    dIni: ctx.data(d.dIni, 'dutoviario.dIni'),
    dFim: ctx.data(d.dFim, 'dutoviario.dFim'),
    dRefPgto: d.dRefPgto === undefined ? undefined : ctx.data(d.dRefPgto, 'dutoviario.dRefPgto'),
    classDuto: d.classDuto,
    tpContratacao: d.tpContratacao,
    codPontoEntrada: d.codPontoEntrada,
    codPontoSaida: d.codPontoSaida,
    nContrato: d.nContrato,
  });
}

function montarMultimodal(ctx: Ctx, m: Multimodal): Obj {
  const s = m.seguro;
  const cnpj = s?.CNPJ === undefined ? undefined : lerCnpj(s.CNPJ, { caminho: 'multimodal.seguro.CNPJ' });
  if (cnpj?.ok === false) ctx.issues.validador(cnpj.erro);
  return clean({
    COTM: m.COTM,
    indNegociavel: m.indNegociavel,
    seg: s && {
      // Sem o CNPJ, o elemento vai vazio.
      infSeg: { xSeg: s.xSeg, CNPJ: cnpj?.ok === true ? cnpj.valor : '' },
      nApol: s.nApol,
      nAver: s.nAver,
    },
  });
}

/** `infModal`, com o grupo do modal da entrada. */
export function montarModal(
  ctx: Ctx,
  modal: Modal,
  entrada: EntradaDoModal,
  participantes: ParticipantesDoModal,
  emitente: string | undefined,
  emissao: Emissao,
): Obj {
  const montar = (): Obj => {
    if (entrada.aereo !== undefined) return montarAereo(ctx, entrada.aereo, entrada);
    if (entrada.aquaviario !== undefined) {
      return montarAquaviario(ctx, entrada.aquaviario, entrada, participantes, emitente, emissao);
    }
    if (entrada.ferroviario !== undefined) return montarFerroviario(ctx, entrada.ferroviario, emissao);
    if (entrada.dutoviario !== undefined) return montarDutoviario(ctx, entrada.dutoviario);
    if (entrada.multimodal !== undefined) return montarMultimodal(ctx, entrada.multimodal);
    return montarRodo(ctx, entrada.rodoviario);
  };
  return { versaoModal: '4.00', [MODAIS[modal].elemento]: montar() };
}

/** `infServVinc`: os CT-e do operador multimodal, obrigatórios no serviço vinculado e vedados nos outros. */
export function montarMultimodais(
  ctx: Ctx,
  entrada: DadosCteNormal,
  tomador: Montado | undefined,
  emissao: Emissao,
): Obj | undefined {
  const chaves = lista(entrada.multimodais);
  const vinculado = entrada.tpServ === '4';
  if (chaves === undefined) {
    if (vinculado) {
      const mensagem = 'o serviço vinculado exige os CT-e do operador multimodal';
      ctx.issues.regra('multimodais', 'campo_obrigatorio', mensagem, ['G057', '651']);
    }
    return undefined;
  }
  if (!vinculado) {
    const mensagem = 'só o serviço vinculado a multimodal (tpServ 4) relaciona CT-e multimodais';
    ctx.issues.regra('multimodais', 'combinacao_invalida', mensagem, ['G058', '814']);
  }
  const vistas = new Map<string, string>();
  return {
    infCTeMultimodal: chaves.map((c, n) => {
      const caminho = `multimodais[${n}]`;
      const lida = conferirChave(ctx, c, caminho, MULTIMODAL, vistas, emissao);
      const base = baseDoDocumento(tomador?.doc);
      const doEmitente = lida.emitente?.replace(/^000/, '');
      if (
        vinculado &&
        base !== undefined &&
        doEmitente !== undefined &&
        !lida.emitente?.startsWith(base) &&
        doEmitente !== base
      ) {
        const mensagem = 'o tomador tem de ser o emitente do CT-e multimodal (mesma base do CNPJ)';
        ctx.issues.regra(caminho, 'tomador_invalido', mensagem, ['G075', '667']);
      }
      return { chCTeMultimodal: lida.chave };
    }),
  };
}
