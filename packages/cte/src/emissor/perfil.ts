/**
 * Perfil do CT-e para o `criarEmissor` do `@sinete/emissor/perfil`. A política é a do MDF-e, porque o protocolo é o mesmo:
 * recepção síncrona, sem recibo e sem denegação, e a consulta da chave decide o que ficou sem resposta.
 */

import type { Recusado, Uf } from '@sinete/core';
import { contextoDeTempo, ErroDeValidacao } from '@sinete/core';
import type { Desfecho, EnvioOpcoes } from '@sinete/emissor';
import type { ContextoEmissor, ModoEnvio, PerfilDocumento } from '@sinete/emissor/perfil';
import { assinarCte } from '../assinar.ts';
import type { MontarCteOpcoes } from '../build/build.ts';
import { montarCte } from '../build/build.ts';
import { montarCteOs } from '../build/os.ts';
import { montarCteSimplificado } from '../build/simplificado.ts';
import codigos from '../data/emissor.json' with { type: 'json' };
import { TIPO_CTE } from '../documento.ts';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../model.ts';
import { rejeicaoCtePorCodigo } from '../rejeicoes/index.ts';
import type {
  ClienteCte,
  ClienteCteOpcoes,
  ProtocoloCte,
  ResultadoAutorizacao,
  ResultadoConsulta,
} from '../services/cliente.ts';
import { criarClienteCte } from '../services/cliente.ts';
import { lerCteAssinado } from '../services/proc.ts';
import type { ResolucaoEnvio } from '../services/resolver.ts';
import { resolverEnvioSemResposta } from '../services/resolver.ts';
import { abortado, causaDaPendencia, conteudoCte, falhaSemResposta } from './comum.ts';
import { contingenciaCte } from './contingencia.ts';

/** De onde sai o desfecho do CT-e: a autorização ou a consulta da chave. */
export type BrutoCte = ResultadoAutorizacao | ResultadoConsulta;

/** Desfecho de `emitir` e `retomar` do CT-e. Nunca `denegado`. O `documento` é `'cte'` em runtime. */
export type DesfechoCte = Desfecho<ProtocoloCte, BrutoCte>;

/** Opções da montagem além do ambiente. */
export type MontagemCte = Omit<Partial<MontarCteOpcoes>, 'ambiente'>;

/** O CT-e a emitir: o normal, o Simplificado, que tem `prestacoes`, ou o OS, com `tpServ` de 6 a 8. */
type CteAEmitir = DadosCte | DadosCteSimplificado | DadosCteOs;

const ehOs = (cte: DadosCte | DadosCteOs): cte is DadosCteOs => ['6', '7', '8'].includes(cte.tpServ ?? '');

function montar(
  cte: CteAEmitir,
  opcoes: MontarCteOpcoes,
): ReturnType<typeof montarCte | typeof montarCteSimplificado | typeof montarCteOs> {
  if ('prestacoes' in cte) return montarCteSimplificado(cte, opcoes);
  return ehOs(cte) ? montarCteOs(cte, opcoes) : montarCte(cte, opcoes);
}

/** A entrada do emissor: o CT-e, ou o CT-e com opções de montagem só dele, por cima das do emissor. */
export type EntradaCte = CteAEmitir | { readonly cte: CteAEmitir; readonly montagem: MontagemCte };

export interface PerfilCteOpcoes {
  /** UF do emitente, para o status do serviço. */
  readonly uf: Uf;
  /** Opções da montagem de todos os CT-e. */
  readonly montagem?: MontagemCte;
  /** Opções do cliente além das que o emissor preenche. */
  readonly cliente?: Pick<ClienteCteOpcoes, 'endpoint'>;
}

const conjunto = (l: readonly string[]): ((cStat: string) => boolean) => {
  const s = new Set(l);
  return (cStat: string): boolean => s.has(cStat);
};
const duplicidade: (cStat: string) => boolean = conjunto(codigos.duplicidade);
const talvezDoProprio: (cStat: string) => boolean = conjunto(codigos.talvezDoProprio);
const campoVolatil: (cStat: string) => boolean = conjunto(codigos.campoVolatil);
const transitorio: (cStat: string) => boolean = conjunto(codigos.transitorio);
const dasDuasListas: (cStat: string) => boolean = conjunto([
  ...codigos.mesmoXmlPodePassar,
  ...codigos.mesmoXmlTalvezPasse,
]);
const svcDesativada: (cStat: string) => boolean = conjunto(codigos.svcDesativada);
/** O mesmo XML pode passar depois dessa recusa, ou ela não está no catálogo e não se sabe. */
const mesmoXmlPodeVencer = (cStat: string): boolean =>
  dasDuasListas(cStat) || rejeicaoCtePorCodigo(cStat) === undefined;

/**
 * A recusa com esse `cStat` é do serviço, não do CT-e (paralisado, SVC não ativada). Faz pelo CT-e o
 * que o `ehTransitorio` do `@sinete/emissor` faz pelos outros documentos.
 */
export const ehTransitorioCte = (cStat: string): boolean => transitorio(cStat);

const idDe = (xml: string): { readonly documento: typeof TIPO_CTE; readonly id: string } => ({
  documento: TIPO_CTE,
  id: lerCteAssinado(xml).id.slice(3),
});

function recusado(xml: string, r: Recusado): Extract<DesfechoCte, { tipo: 'recusado' }> {
  const { cStat, xMotivo, dica } = r;
  return { ...idDe(xml), tipo: 'recusado', cStat, xMotivo, ...(dica === undefined ? {} : { dica }), bruto: r };
}

/** A recusa como pendência: os bytes ficam no store, e a retomada consulta e transmite. */
function comoPendente(d: Extract<DesfechoCte, { tipo: 'recusado' }>): DesfechoCte {
  const { documento, id, cStat, xMotivo, bruto } = d;
  return { documento, id, tipo: 'pendente', motivo: 'consulta-indefinida', cStat, xMotivo, bruto };
}

/**
 * O CT-e off-line (`tpEmis` 2) já foi impresso e saiu com a carga: só descarta os bytes a
 * recusa conhecida que o mesmo XML nunca vence. A do serviço (108), a que depende da base da SEFAZ (661) e a que não está
 * no catálogo (999) viram pendência. Nos outros, ninguém tem o documento, e o número pode ser emitido de novo.
 */
function manterOffline(d: DesfechoCte): DesfechoCte {
  if (d.tipo !== 'recusado' || d.id.slice(34, 35) !== '2') return d;
  return mesmoXmlPodeVencer(d.cStat) ? comoPendente(d) : d;
}

/**
 * A recusa do reenvio, depois de um envio sem resposta: o primeiro ainda pode chegar à SEFAZ. A recusa que o mesmo XML pode
 * vencer depois (108, 661, 999) não impede que ele seja autorizado, e os bytes ficam para a retomada consultar. As outras
 * valem para os dois envios, que levam os mesmos bytes, e a da SVC desativada (114) também.
 */
function depoisDoIncerto(d: Extract<DesfechoCte, { tipo: 'recusado' }>): DesfechoCte {
  return mesmoXmlPodeVencer(d.cStat) && !svcDesativada(d.cStat) ? comoPendente(d) : d;
}

/** Autoriza; sem resposta, 204, 539 ou 570, resolve pela consulta. `reenvia` limita o reenvio a um: falso, este já é o reenvio. */
async function autorizar(cli: ClienteCte, xml: string, reenvia: boolean, env?: EnvioOpcoes): Promise<DesfechoCte> {
  let r: ResultadoAutorizacao;
  try {
    r = await cli.autorizar(xml, env);
  } catch (e) {
    return resolver(cli, xml, { erro: falhaSemResposta(e) }, reenvia, env);
  }
  const { cStat, xMotivo } = r;
  switch (r.tipo) {
    case 'recusado':
      // O CT-e de substituição já autorizado volta com 570, e não 204. Se não consta, a recusa é definitiva: sem reenvio.
      if (talvezDoProprio(cStat)) return resolver(cli, xml, { recusa: r }, false, env);
      if (duplicidade(cStat)) return resolver(cli, xml, { recusa: r }, reenvia, env);
      return reenvia ? recusado(xml, r) : depoisDoIncerto(recusado(xml, r));
    case 'autorizado':
      // Protocolo sem digVal: nada prova que é destes bytes, e a consulta decide.
      if (r.valor.cteProc === undefined) return resolver(cli, xml, {}, false, env);
      return {
        ...idDe(xml),
        tipo: 'autorizado',
        cStat,
        xMotivo,
        proc: r.valor.cteProc,
        protocolo: r.valor,
        bruto: r,
      };
    default:
      return { ...idDe(xml), tipo: 'pendente', motivo: 'consulta-indefinida', cStat, xMotivo, bruto: r };
  }
}

/** O que levou à consulta: o erro do envio, a recusa que pode ser do próprio CT-e autorizado, ou nada (a retomada). */
interface Anterior {
  readonly erro?: unknown;
  readonly recusa?: Recusado;
}

async function resolver(
  cli: ClienteCte,
  xml: string,
  { erro, recusa }: Anterior,
  reenvia: boolean,
  env?: EnvioOpcoes,
): Promise<DesfechoCte> {
  const id = idDe(xml);
  // A recusa que levou à consulta vai junto da pendência: é o que o emitente precisa ver.
  const anterior = recusa === undefined ? {} : { anterior: { cStat: recusa.cStat, xMotivo: recusa.xMotivo } };
  const semDecisao = (outroErro?: unknown): DesfechoCte => {
    const causa = causaDaPendencia(env?.signal, erro, outroErro);
    return { ...id, tipo: 'pendente', motivo: 'sem-resposta', causa, ...anterior };
  };
  // Depois do abort, nenhuma chamada nova: os bytes ficam para a retomada.
  if (abortado(env?.signal)) return semDecisao();
  let res: ResolucaoEnvio;
  try {
    res = await resolverEnvioSemResposta(cli, xml, recusa, env);
  } catch (e) {
    return semDecisao(falhaSemResposta(e));
  }
  switch (res.acao) {
    case 'concluida': {
      const { resultado: bruto, situacao } = res;
      const { cStat, xMotivo } = bruto;
      if (bruto.tipo !== 'autorizado' || bruto.valor.cteProc === undefined) {
        return { ...id, tipo: 'pendente', motivo: 'consulta-indefinida', ...anterior, bruto };
      }
      const atual = situacao === 'autorizado' ? {} : { situacaoAtual: situacao };
      const { valor: protocolo } = bruto;
      return {
        ...id,
        tipo: 'autorizado',
        cStat,
        xMotivo,
        proc: protocolo.cteProc as string,
        protocolo,
        ...atual,
        bruto,
      };
    }
    case 'indefinida': {
      const { cStat, xMotivo } = res.resultado;
      const bruto = res.resultado;
      return { ...id, tipo: 'pendente', motivo: 'consulta-indefinida', cStat, xMotivo, ...anterior, bruto };
    }
    case 'divergente': {
      const { chCTe, motivo: bruto } = res;
      const registrada = chCTe === undefined ? {} : { chaveRegistrada: chCTe };
      if (chCTe !== id.id) {
        return { ...id, tipo: 'divergente', ...registrada, cStat: bruto.cStat, xMotivo: bruto.xMotivo, bruto };
      }
      const xMotivo = 'a chave está autorizada com outro conteúdo (o digVal não confere com os bytes gravados)';
      return { ...id, tipo: 'divergente', ...registrada, conteudo: 'difere', xMotivo, bruto };
    }
    case 'sem-prova':
      // Esperar não muda a resposta da consulta: os bytes ficam, e a retomada alerta na primeira.
      return {
        ...id,
        tipo: 'divergente',
        conteudo: 'sem-digval',
        cStat: res.consulta.cStat,
        xMotivo:
          'a chave está autorizada, mas o protocolo não traz o digVal: nada prova que o CT-e autorizado é o destes bytes',
        ...(res.situacao === 'autorizado' ? {} : { situacaoAtual: res.situacao }),
        bruto: res.consulta,
      };
    case 'recusada':
      return recusado(xml, res.motivo);
    case 'reenviar': {
      // Abortado durante a consulta: nada de reenvio.
      if (abortado(env?.signal)) return semDecisao();
      if (reenvia) return autorizar(cli, res.cteAssinado, false, env);
      if (recusa !== undefined) return recusado(xml, recusa);
      if (erro !== undefined) return semDecisao();
      const xMotivo = 'o CT-e não consta depois do reenvio';
      return { ...id, tipo: 'pendente', motivo: 'consulta-indefinida', xMotivo };
    }
  }
}

export function perfilCte(opcoes: PerfilCteOpcoes): PerfilDocumento<EntradaCte, ClienteCte, ProtocoloCte, BrutoCte> {
  const cliente = (ctx: ContextoEmissor, uf: Uf): ClienteCte =>
    criarClienteCte({
      transporte: ctx.transporte(),
      assinador: ctx.assinador,
      ambiente: ctx.ambiente,
      relogio: ctx.relogio,
      uf,
      ...(ctx.logger === undefined ? {} : { logger: ctx.logger }),
      ...(ctx.timeoutMs === undefined ? {} : { timeoutMs: ctx.timeoutMs }),
      ...opcoes.cliente,
    });
  return {
    tipo: TIPO_CTE,
    indefinido: duplicidade,
    transitorio,
    recusaPorCampoVolatil: campoVolatil,
    conteudoParaRecusa: conteudoCte,
    contingencia: contingenciaCte(cliente),
    criarCliente: (ctx: ContextoEmissor): ClienteCte => cliente(ctx, opcoes.uf),
    async assinar(entrada: EntradaCte, ctx: ContextoEmissor): Promise<{ readonly id: string; readonly xml: string }> {
      const [cte, soDele] = 'montagem' in entrada ? [entrada.cte, entrada.montagem] : [entrada, undefined];
      const montagem: MontarCteOpcoes = {
        tempo: contextoDeTempo({ emissao: ctx.relogio }),
        ...opcoes.montagem,
        ...soDele,
        ambiente: ctx.ambiente,
      };
      const r = await montar(cte, montagem);
      if (!r.ok) throw new ErroDeValidacao('o CT-e não passou na validação', r.ocorrencias);
      return { id: r.valor.chave, xml: await assinarCte(r.valor, ctx.assinador) };
    },
    enviar: async (cli: ClienteCte, xml: string, modo: ModoEnvio, env?: EnvioOpcoes): Promise<DesfechoCte> =>
      manterOffline(await (modo === 'primeiro' ? autorizar(cli, xml, true, env) : resolver(cli, xml, {}, true, env))),
  };
}
