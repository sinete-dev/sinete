/** Documentos transportados e de transporte anterior (`infDoc` e `docAnt`), com as regras do Anexo I. */

import { falha, ok } from '@sinete/core';
import { calcularDvChaveAcesso, lerChaveAcesso } from '@sinete/validators';
import regras from '../data/regras.json' with { type: 'json' };
import { D1203_OPC, D1302, D1302_OPC } from '../decimal.ts';
import type { RegraMoc } from '../issues.ts';
import type { DadosCteNormal, Documentos, NfEmPapel, OutroDocumento, UnidadesDoDocumento } from '../model.ts';
import type { Ctx, Obj } from './contexto.ts';
import { baseDoDocumento, clean, lista, numeroDoDocumento } from './contexto.ts';
import type { Montado } from './participantes.ts';

export interface TipoDeChave {
  /** Modelo, ou os modelos aceitos. */
  readonly mod: string | readonly string[];
  readonly nome: string;
  readonly invalida: RegraMoc;
  /** Regra da idade máxima da chave, em meses. */
  readonly antiga?: { readonly regra: RegraMoc; readonly meses: number };
  readonly repetida: RegraMoc;
}

export const NFE: TipoDeChave = {
  mod: '55',
  nome: 'NF-e',
  invalida: ['G040', '843'],
  antiga: { regra: ['G040a', '930'], meses: regras.chaveAntiga.meses },
  repetida: ['G039', '527'],
};
export const CTE_ANTERIOR: TipoDeChave = {
  mod: '57',
  nome: 'CT-e anterior',
  invalida: ['G065', '844'],
  antiga: { regra: ['G065a', '931'], meses: regras.chaveAntiga.meses },
  repetida: ['G061', '543'],
};

/** DC-e: a NT 2025.001 (item 10) não limita a idade da chave. */
const DCE: TipoDeChave = {
  mod: '99',
  nome: 'DC-e',
  invalida: ['G045c', '376'],
  repetida: ['G045b', '375'],
};

/** Mês (em meses corridos) da emissão, para a idade das chaves. */
export interface Emissao {
  readonly interestadual: boolean;
  /** `ano * 12 + mês` da emissão. */
  readonly mes: number;
  /**
   * CT-e de multa e juros, que repete os dados de outro já autorizado: a idade das chaves, a data da viagem e a CST da
   * cabotagem são as dele. A NT 2026.004 não diz se a SEFAZ as dispensa, e o montador não barra.
   */
  readonly repeteOutro: boolean;
}

/** O que a chave da DC-e tem de próprio, em `data/regras.json`: o ano mínimo, a forma de emissão e o tipo do emitente. */
function problemaDaDce(chave: string, ano: number): string | undefined {
  const { anoMinimo, tpEmis, tpEmit } = regras.chaveDce;
  if (ano < anoMinimo) return `ano anterior a ${anoMinimo}`;
  if (!tpEmis.includes(chave.charAt(34))) return `forma de emissão ${chave.charAt(34)} inválida`;
  return tpEmit.includes(chave.charAt(35)) ? undefined : `tipo do emitente ${chave.charAt(35)} inválido`;
}

/** Modelos que o `@sinete/validators` ainda não conhece, com o de mesma composição: a GTV-e e o CT-e OS, a DC-e e a NF-e. */
const MESMA_COMPOSICAO: Readonly<Record<string, string>> = { '64': '67', '99': '55' };

/**
 * Lê a chave. No modelo que o `@sinete/validators` não conhece, depois do dígito conferido na chave de verdade, os outros
 * componentes são lidos como se fossem do modelo de mesma composição. As 8 posições do código numérico são, na DC-e, o
 * tipo do emitente, o site do autorizador e as 6 do código dela.
 */
function lerChave(valor: string, caminho: string): ReturnType<typeof lerChaveAcesso> {
  const r = lerChaveAcesso(valor, { caminho });
  if (r.ok || r.erro.code !== 'chave_modelo_invalido') return r;
  const chave = valor.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const mod = chave.slice(20, 22);
  const parecido = MESMA_COMPOSICAO[mod];
  if (parecido === undefined) return r;
  const base = `${chave.slice(0, 20)}${parecido}${chave.slice(22, 43)}`;
  const lida = lerChaveAcesso(`${base}${calcularDvChaveAcesso(base)}`, { caminho });
  if (!lida.ok) return lida;
  const problema = mod === '99' ? problemaDaDce(chave, lida.valor.ano) : undefined;
  if (problema !== undefined) return falha({ caminho, code: 'chave_invalida', mensagem: problema });
  return ok({ ...lida.valor, chave, mod });
}

/** Confere uma chave relacionada e a devolve normalizada, com as 14 posições do emitente dela (`000` e o CPF, ou o CNPJ). */
export function conferirChave(
  ctx: Ctx,
  valor: string,
  caminho: string,
  tipo: TipoDeChave,
  vistas: Map<string, string>,
  emissao: Emissao,
): { readonly chave: string; readonly emitente: string | undefined } {
  const r = lerChave(valor, caminho);
  const modelos = [tipo.mod].flat();
  if (!r.ok || !modelos.includes(r.valor.mod)) {
    const motivo = r.ok ? `modelo ${r.valor.mod} diferente de ${modelos.join(' e ')}` : r.erro.mensagem;
    ctx.issues.regra(caminho, 'chave_invalida', `chave de ${tipo.nome} inválida: ${motivo}`, tipo.invalida);
    return { chave: valor, emitente: undefined };
  }
  const c = r.valor;
  if (tipo.antiga !== undefined && !emissao.repeteOutro && c.ano * 12 + c.mes < emissao.mes - tipo.antiga.meses) {
    const mensagem = `chave de ${tipo.nome} anterior a ${tipo.antiga.meses} meses da emissão`;
    ctx.issues.regra(caminho, 'chave_invalida', mensagem, tipo.antiga.regra);
  }
  const anterior = vistas.get(c.chave);
  if (anterior === undefined) vistas.set(c.chave, caminho);
  else ctx.issues.regra(caminho, 'duplicado', `chave de ${tipo.nome} repetida (já em ${anterior})`, tipo.repetida);
  return { chave: c.chave, emitente: c.emitente };
}

export function unidades(ctx: Ctx, d: UnidadesDoDocumento, caminho: string): Obj {
  const carga = lista(d.infUnidCarga);
  const transporte = lista(d.infUnidTransp);
  if (carga !== undefined && transporte !== undefined) {
    ctx.issues.add(caminho, 'combinacao_invalida', 'informe infUnidTransp ou infUnidCarga, não os dois');
  }
  return { infUnidCarga: carga, infUnidTransp: transporte };
}

function nfEmPapel(ctx: Ctx, d: NfEmPapel, caminho: string): Obj {
  const valor = (campo: 'vBC' | 'vICMS' | 'vBCST' | 'vST' | 'vProd' | 'vNF'): string =>
    ctx.reqTexto(d[campo], `${caminho}.${campo}`, D1302);
  return clean({
    nRoma: d.nRoma,
    nPed: d.nPed,
    mod: d.mod,
    serie: d.serie,
    nDoc: d.nDoc,
    dEmi: ctx.data(d.dEmi, `${caminho}.dEmi`),
    vBC: valor('vBC'),
    vICMS: valor('vICMS'),
    vBCST: valor('vBCST'),
    vST: valor('vST'),
    vProd: valor('vProd'),
    vNF: valor('vNF'),
    nCFOP: d.nCFOP,
    nPeso: ctx.texto(d.nPeso, `${caminho}.nPeso`, D1203_OPC),
    PIN: d.PIN,
    dPrev: d.dPrev === undefined ? undefined : ctx.data(d.dPrev, `${caminho}.dPrev`),
    ...unidades(ctx, d, caminho),
  });
}

function outro(ctx: Ctx, d: OutroDocumento, caminho: string, interestadual: boolean): Obj {
  if (interestadual && (d.tpDoc === '59' || d.tpDoc === '65')) {
    ctx.issues.regra(`${caminho}.tpDoc`, 'campo_invalido', 'CF-e SAT e NFC-e não acobertam prestação interestadual', [
      'G045',
      '813',
    ]);
  }
  return clean({
    tpDoc: d.tpDoc,
    descOutros: d.descOutros,
    nDoc: d.nDoc,
    dEmi: d.dEmi === undefined ? undefined : ctx.data(d.dEmi, `${caminho}.dEmi`),
    vDocFisc: ctx.texto(d.vDocFisc, `${caminho}.vDocFisc`, D1302_OPC),
    dPrev: d.dPrev === undefined ? undefined : ctx.data(d.dPrev, `${caminho}.dPrev`),
    ...unidades(ctx, d, caminho),
  });
}

const TIPOS = ['nfe', 'nf', 'outros', 'dce'] as const;

/** Redespacho intermediário e serviço vinculado a multimodal: sem remetente, destinatário nem documentos obrigatórios. */
export const semDocumentos = (tpServ: string | undefined): boolean => tpServ === '3' || tpServ === '4';

/** `infDoc`: obrigatório, vedado no redespacho intermediário e no serviço vinculado a multimodal, com um tipo de documento só. */
export function montarDocumentos(ctx: Ctx, entrada: DadosCteNormal, emissao: Emissao): Obj | undefined {
  const d: Documentos | undefined = entrada.documentos;
  const informados = d === undefined ? [] : TIPOS.filter((t) => (d[t]?.length ?? 0) > 0);
  if (semDocumentos(entrada.tpServ)) {
    if (informados.length > 0) {
      ctx.issues.regra(
        'documentos',
        'combinacao_invalida',
        'o redespacho intermediário e o serviço vinculado a multimodal não relacionam os documentos transportados',
        ['G037', '694'],
      );
    }
    return undefined;
  }
  const [tipo, segundo] = informados;
  if (d === undefined || tipo === undefined) {
    ctx.issues.regra('documentos', 'campo_obrigatorio', 'informe os documentos transportados', ['G036', '693']);
    return undefined;
  }
  if (segundo !== undefined) {
    ctx.issues.add(
      `documentos.${segundo}`,
      'combinacao_invalida',
      `um tipo só de documento: ${informados.join(' ou ')}`,
    );
  }
  if ((d[tipo]?.length ?? 0) > regras.limites.documentos) {
    ctx.issues.regra(
      `documentos.${tipo}`,
      'campo_invalido',
      `no máximo ${regras.limites.documentos} documentos (tem ${d[tipo]?.length})`,
      ['G045a', '601'],
    );
  }
  const vistas = new Map<string, string>();
  switch (tipo) {
    case 'nfe':
      return {
        infNFe: (d.nfe ?? []).map((x, n) => {
          const caminho = `documentos.nfe[${n}]`;
          return clean({
            chave: conferirChave(ctx, x.chave, `${caminho}.chave`, NFE, vistas, emissao).chave,
            PIN: x.PIN,
            dPrev: x.dPrev === undefined ? undefined : ctx.data(x.dPrev, `${caminho}.dPrev`),
            ...unidades(ctx, x, caminho),
          });
        }),
      };
    case 'nf':
      return { infNF: (d.nf ?? []).map((x, n) => nfEmPapel(ctx, x, `documentos.nf[${n}]`)) };
    case 'outros':
      return {
        infOutros: (d.outros ?? []).map((x, n) => outro(ctx, x, `documentos.outros[${n}]`, emissao.interestadual)),
      };
    case 'dce':
      return {
        infDCe: (d.dce ?? []).map((x, n) => ({
          chave: conferirChave(ctx, x.chave, `documentos.dce[${n}].chave`, DCE, vistas, emissao).chave,
        })),
      };
  }
}

/** `docAnt`: obrigatório na subcontratação e no redespacho, vedado no serviço normal, opcional no vinculado. */
export function montarTransportesAnteriores(
  ctx: Ctx,
  entrada: DadosCteNormal,
  tomador: Montado | undefined,
  emissao: Emissao,
): Obj | undefined {
  const anteriores = entrada.transportesAnteriores ?? [];
  const normal = (entrada.tpServ ?? '0') === '0';
  const exige = ['1', '2', '3'].includes(entrada.tpServ ?? '0');
  if (anteriores.length === 0) {
    if (exige) {
      ctx.issues.regra(
        'transportesAnteriores',
        'campo_obrigatorio',
        'subcontratação e redespacho exigem os documentos de transporte anterior',
        ['G059', '521'],
      );
    }
    return undefined;
  }
  if (normal) {
    ctx.issues.regra(
      'transportesAnteriores',
      'combinacao_invalida',
      'o serviço normal não tem documento de transporte anterior',
      ['G060', '747'],
    );
  }
  const vistas = new Map<string, string>();
  return {
    emiDocAnt: anteriores.map((a, n) => {
      const caminho = `transportesAnteriores[${n}]`;
      const doc = ctx.doc(a, caminho);
      const numero = numeroDoDocumento(doc);
      const cte = a.cte ?? [];
      const papel = a.papel ?? [];
      if (cte.length === 0 && papel.length === 0) {
        ctx.issues.add(
          caminho,
          'campo_obrigatorio',
          'informe os CT-e ou os documentos em papel do transporte anterior',
        );
      }
      if ((a.IE === undefined) !== (a.UF === undefined)) {
        ctx.issues.add(caminho, 'combinacao_invalida', 'IE e UF do transporte anterior vão juntas');
      }
      const chaves = cte.map((c, k) => {
        const onde = `${caminho}.cte[${k}]`;
        const lida = conferirChave(ctx, c, onde, CTE_ANTERIOR, vistas, emissao);
        if (lida.emitente !== undefined && doc !== undefined && lida.emitente !== numero?.padStart(14, '0')) {
          ctx.issues.regra(onde, 'chave_invalida', 'o emitente do CT-e anterior não é o informado', ['G062', '733']);
        }
        return { chCTe: lida.chave };
      });
      if (cte.length > 0 && tomador?.doc !== undefined && doc !== undefined) {
        if (baseDoDocumento(tomador.doc) !== baseDoDocumento(doc)) {
          ctx.issues.regra(
            caminho,
            'tomador_invalido',
            'o tomador tem de ser o transportador do documento anterior (mesma base do CNPJ, ou o CPF)',
            ['G063', '745'],
          );
        }
      }
      const idDocAnt: Obj[] = [];
      if (papel.length > 0) {
        idDocAnt.push({
          idDocAntPap: papel.map((p, k) =>
            clean({
              tpDoc: p.tpDoc,
              serie: p.serie,
              subser: p.subser,
              nDoc: p.nDoc,
              dEmi: ctx.data(p.dEmi, `${caminho}.papel[${k}].dEmi`),
            }),
          ),
        });
      }
      if (chaves.length > 0) idDocAnt.push({ idDocAntEle: chaves });
      return clean({ ...doc, IE: a.IE, UF: a.UF, xNome: a.xNome, idDocAnt });
    }),
  };
}
