/** Emitente, remetente, expedidor, recebedor, destinatário e tomador, com as regras de cadastro do Anexo I. */

import regras from '../data/regras.json' with { type: 'json' };
import doSimplificado from '../data/regras-simplificado.json' with { type: 'json' };
import type { RegraMoc } from '../issues.ts';
import type {
  DadosCte,
  Destinatario,
  Emitente,
  EnderecoParticipante,
  Participante,
  Remetente,
  TomadorDoSimplificado,
  TomadorOs,
} from '../model.ts';
import type { Ctx, Doc, Obj } from './contexto.ts';
import { clean, digitoSuframaErrado, digits, numeroDoDocumento } from './contexto.ts';
import { semDocumentos } from './documentos.ts';

/** Literal do nome dos participantes em homologação (Anexo I, G002 a G005, rejeições 646 a 649). */
export const XNOME_HOMOLOGACAO = 'CTE EMITIDO EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL';

export type Papel = 'remetente' | 'expedidor' | 'recebedor' | 'destinatario';

interface RegrasDoPapel {
  readonly grupoEndereco: string;
  readonly cnpj: RegraMoc;
  readonly cpf: RegraMoc;
  readonly municipio: RegraMoc;
  readonly ie: RegraMoc;
}

const REGRAS: Readonly<Record<Papel | 'tomador', RegrasDoPapel>> = {
  remetente: {
    grupoEndereco: 'enderReme',
    cnpj: ['G114', '415'],
    cpf: ['G115', '416'],
    municipio: ['G116', '418'],
    ie: ['G118', '419'],
  },
  destinatario: {
    grupoEndereco: 'enderDest',
    cnpj: ['G122', '208'],
    cpf: ['G123', '237'],
    municipio: ['G124', '424'],
    ie: ['G126', '210'],
  },
  expedidor: {
    grupoEndereco: 'enderExped',
    cnpj: ['G132', '428'],
    cpf: ['G133', '429'],
    municipio: ['G134', '431'],
    ie: ['G136', '432'],
  },
  recebedor: {
    grupoEndereco: 'enderReceb',
    cnpj: ['G140', '436'],
    cpf: ['G141', '437'],
    municipio: ['G142', '439'],
    ie: ['G144', '440'],
  },
  tomador: {
    grupoEndereco: 'enderToma',
    cnpj: ['G148', '444'],
    cpf: ['G149', '445'],
    municipio: ['G150', '447'],
    ie: ['G152', '448'],
  },
};

/** Participante montado, com o que as regras do tomador precisam. */
export interface Montado {
  readonly caminho: string;
  readonly doc: Doc | undefined;
  readonly ie: string | undefined;
  readonly uf: string;
  readonly cMun: string;
  readonly grupo: Obj;
}

function endereco(ctx: Ctx, e: EnderecoParticipante, caminho: string, regra: RegraMoc): Obj {
  ctx.municipio(e, caminho, regra);
  return clean({
    xLgr: e.xLgr,
    nro: e.nro,
    xCpl: e.xCpl,
    xBairro: e.xBairro,
    cMun: e.cMun,
    xMun: e.xMun,
    CEP: e.CEP === undefined ? undefined : digits(e.CEP),
    UF: e.UF,
    cPais: e.cPais,
    xPais: e.xPais,
  });
}

function participante(
  ctx: Ctx,
  p: Participante & Pick<Remetente, 'xFant'> & Pick<Destinatario, 'ISUF'>,
  papel: Papel | 'tomador',
  caminho: string,
  homologacao: boolean,
): Montado {
  const r = REGRAS[papel];
  const doc = ctx.doc(p, caminho, r);
  if (p.exterior === true && p.endereco.UF !== 'EX') {
    ctx.issues.add(`${caminho}.exterior`, 'combinacao_invalida', 'participante do exterior tem endereço com UF EX');
  }
  const ie = p.IE === undefined ? undefined : ctx.ie(p.IE, p.endereco.UF, `${caminho}.IE`, r.ie, true);
  const ender = endereco(ctx, p.endereco, `${caminho}.endereco`, r.municipio);
  if (p.ISUF !== undefined) {
    // Letra na inscrição já é apontada pelo tipo do schema.
    if (/^\d+$/.test(p.ISUF) && digitoSuframaErrado(p.ISUF)) {
      const mensagem = 'o dígito verificador da inscrição na Suframa não confere';
      ctx.issues.regra(`${caminho}.ISUF`, 'campo_invalido', mensagem, ['G130', '235']);
    }
    const { ufs, municipios } = regras.suframa;
    if (!ufs.includes(p.endereco.UF) && !municipios.includes(p.endereco.cMun)) {
      ctx.issues.regra(`${caminho}.ISUF`, 'campo_invalido', 'o destinatário não está na área da Suframa', [
        'G131',
        '251',
      ]);
    }
  }
  // A ordem dos elementos é a do descritor na serialização: aqui só importa quais existem.
  const grupo = clean({
    ...doc,
    IE: ie,
    xNome: homologacao && papel !== 'tomador' ? XNOME_HOMOLOGACAO : p.xNome,
    xFant: p.xFant,
    fone: p.fone === undefined ? undefined : digits(p.fone),
    ISUF: p.ISUF,
    [r.grupoEndereco]: ender,
    email: p.email,
  });
  return { caminho, doc, ie, uf: p.endereco.UF, cMun: p.endereco.cMun, grupo };
}

export function montarEmitente(ctx: Ctx, e: Emitente): { readonly doc: Doc | undefined; readonly grupo: Obj } {
  const doc = ctx.doc(e, 'emitente', { cnpj: ['G104', '207'] });
  const uf = e.endereco.UF;
  ctx.municipio(e.endereco, 'emitente.endereco', ['G112', '712']);
  if (e.IE.trim() === '') ctx.issues.regra('emitente.IE', 'campo_obrigatorio', 'informe a IE', ['G105', '229']);
  const IE = e.IE.trim() === '' ? e.IE : ctx.ie(e.IE, uf, 'emitente.IE', ['G106', '209'], false);
  return {
    doc,
    grupo: clean({
      ...doc,
      IE,
      IEST: e.IEST === undefined ? undefined : digits(e.IEST),
      xNome: e.xNome,
      xFant: e.xFant,
      enderEmit: clean({
        xLgr: e.endereco.xLgr,
        nro: e.endereco.nro,
        xCpl: e.endereco.xCpl,
        xBairro: e.endereco.xBairro,
        cMun: e.endereco.cMun,
        xMun: e.endereco.xMun,
        CEP: e.endereco.CEP === undefined ? undefined : digits(e.endereco.CEP),
        UF: uf,
        fone: e.endereco.fone === undefined ? undefined : digits(e.endereco.fone),
      }),
      CRT: e.CRT,
      tpRegimeIBSCBS: e.tpRegimeIBSCBS,
      ISUFEmit: e.ISUFEmit,
    }),
  };
}

const PAPEIS: Readonly<Record<Papel, { readonly toma: string; readonly falta: RegraMoc }>> = {
  remetente: { toma: '0', falta: ['G018', '460'] },
  expedidor: { toma: '1', falta: ['G019', '461'] },
  recebedor: { toma: '2', falta: ['G020', '462'] },
  destinatario: { toma: '3', falta: ['G021', '463'] },
};

export interface Participantes {
  readonly atores: Readonly<Partial<Record<Papel, Montado>>>;
  readonly tomador: Montado | undefined;
  /** `toma3` ou `toma4`, para o grupo `ide`. */
  readonly grupoTomador: Obj;
}

/** Remetente a destinatário e o tomador, com as regras de quem é obrigatório em cada tipo de serviço. */
export function montarParticipantes(ctx: Ctx, entrada: DadosCte, homologacao: boolean): Participantes {
  const intermediario = semDocumentos(entrada.tpServ);
  const atores: Partial<Record<Papel, Montado>> = {};
  for (const papel of Object.keys(PAPEIS) as Papel[]) {
    const p = entrada[papel];
    if (p !== undefined) atores[papel] = participante(ctx, p, papel, papel, homologacao);
  }
  const exigir = (papel: Papel, mensagem: string, regra: RegraMoc): void => {
    if (atores[papel] === undefined) ctx.issues.regra(papel, 'campo_obrigatorio', mensagem, regra);
  };
  if (intermediario) {
    exigir('expedidor', 'o redespacho intermediário e o serviço vinculado a multimodal exigem o expedidor', [
      'G055',
      '474',
    ]);
    exigir('recebedor', 'o redespacho intermediário e o serviço vinculado a multimodal exigem o recebedor', [
      'G056',
      '475',
    ]);
  } else {
    exigir('remetente', 'informe o remetente', ['G053', '469']);
    exigir('destinatario', 'informe o destinatário', ['G054', '470']);
  }

  const t = entrada.tomador;
  let tomador: Montado | undefined;
  let grupoTomador: Obj;
  if (t.outro !== undefined) {
    if ((t as { papel?: unknown }).papel !== undefined) {
      ctx.issues.add('tomador', 'combinacao_invalida', 'informe o papel do tomador ou os dados de outro, não os dois');
    }
    tomador = participante(ctx, t.outro, 'tomador', 'tomador.outro', homologacao);
    grupoTomador = { toma4: { toma: '4', ...tomador.grupo } };
    const doc = numeroDoDocumento(tomador.doc);
    for (const a of Object.values(atores)) {
      if (doc !== undefined && t.outro.exterior !== true && numeroDoDocumento(a.doc) === doc && a.ie === tomador.ie) {
        ctx.issues.regra(
          'tomador.outro',
          'tomador_invalido',
          `o tomador já está no CT-e como ${a.caminho}; use o papel dele`,
          ['G156', '799'],
        );
      }
    }
  } else {
    const papel = Object.hasOwn(PAPEIS, t.papel) ? PAPEIS[t.papel] : undefined;
    if (papel === undefined) {
      ctx.issues.add('tomador.papel', 'campo_invalido', 'remetente, expedidor, recebedor ou destinatario');
      return { atores, tomador, grupoTomador: {} };
    }
    tomador = atores[t.papel];
    if (tomador === undefined) {
      ctx.issues.regra('tomador.papel', 'tomador_invalido', `o CT-e não tem ${t.papel}`, papel.falta);
    }
    grupoTomador = { toma3: { toma: papel.toma } };
  }
  if (tomador !== undefined) conferirIndicador(ctx, t.indIEToma, tomador);
  return { atores, tomador, grupoTomador };
}

const TOMA: Readonly<Record<TomadorDoSimplificado['papel'], string>> = {
  remetente: '0',
  expedidor: '1',
  recebedor: '2',
  destinatario: '3',
  terceiro: '4',
};

/** Grupo `toma` do CT-e Simplificado: o único participante além do emitente, com o nome literal em homologação. */
export function montarTomadorDoSimplificado(ctx: Ctx, t: TomadorDoSimplificado, homologacao: boolean): Montado {
  const tomador = participante(ctx, t, 'tomador', 'tomador', homologacao);
  if (!Object.hasOwn(TOMA, t.papel)) {
    ctx.issues.add('tomador.papel', 'campo_invalido', `um de: ${Object.keys(TOMA).join(', ')}`);
  }
  conferirIndicador(ctx, t.indIEToma, tomador, doSimplificado.tomadorIsento.ufsQueRecusam);
  const { grupo } = tomador;
  const nome = homologacao ? { xNome: XNOME_HOMOLOGACAO } : {};
  return { ...tomador, grupo: { toma: TOMA[t.papel], indIEToma: t.indIEToma, ...grupo, ...nome } };
}

/** Grupo `toma` do CT-e OS. O MOC não pede o nome literal em homologação no modelo 67. */
export function montarTomadorDoOs(ctx: Ctx, t: TomadorOs): Montado {
  const tomador = participante(ctx, t, 'tomador', 'tomador', false);
  conferirIndicador(ctx, t.indIEToma, tomador);
  return tomador;
}

function conferirIndicador(
  ctx: Ctx,
  indicador: string,
  tomador: Montado,
  ufsQueRecusam: readonly string[] = regras.tomadorIsento.ufsQueRecusam,
): void {
  if (indicador === '1' && (tomador.ie === undefined || tomador.ie === 'ISENTO')) {
    ctx.issues.regra(`${tomador.caminho}.IE`, 'tomador_invalido', 'o tomador contribuinte precisa da IE', [
      'G022',
      '481',
    ]);
  }
  if (indicador === '2') {
    if (tomador.ie !== 'ISENTO') {
      ctx.issues.regra(`${tomador.caminho}.IE`, 'tomador_invalido', 'o tomador isento informa a IE como ISENTO', [
        'G023',
        '482',
      ]);
    }
    if (ufsQueRecusam.includes(tomador.uf)) {
      ctx.issues.regra(
        'tomador.indIEToma',
        'tomador_invalido',
        `${tomador.uf} não aceita tomador contribuinte isento de inscrição`,
        ['G024', '617'],
      );
    }
  }
}
