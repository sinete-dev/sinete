/**
 * Perfil do CT-e para o `criarEmissor` do `@sinete/emissor/perfil`. A política é a do MDF-e, porque o protocolo é o mesmo:
 * recepção síncrona, sem recibo e sem denegação, e a consulta da chave decide o que ficou sem resposta.
 */

import type { Recusado, Uf } from '@sinete/core';
import { contextoDeTempo, ErroDeValidacao } from '@sinete/core';
import type { Desfecho, EnvioOpcoes } from '@sinete/emissor';
import type {
  ContextoEmissor,
  DesfechoDoPerfil,
  ModoEnvio,
  PerfilDocumento,
  RegraDeImpressao,
} from '@sinete/emissor/perfil';
import { ouvirPrimeiroEnvio } from '@sinete/emissor/perfil';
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
import { contingenciaCte, cteDaEntrada } from './contingencia.ts';

/** De onde sai o desfecho do CT-e: a autorização ou a consulta da chave. */
export type BrutoCte = ResultadoAutorizacao | ResultadoConsulta;

/** Desfecho de `emitir` e `retomar` do CT-e. Nunca `denegado`. O `documento` é `'cte'` em runtime. */
export type DesfechoCte = Desfecho<ProtocoloCte, BrutoCte>;
/** O mesmo, antes de o emissor responder o `podeImprimir`. */
type DoPerfil = DesfechoDoPerfil<ProtocoloCte, BrutoCte>;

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
const semVeredito: (cStat: string) => boolean = conjunto(codigos.semVeredito);
const mudaEntreEnvios: (cStat: string) => boolean = conjunto([
  ...codigos.mudaComOMomento,
  ...codigos.mudaComOutroDocumento,
]);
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
 * A recusa do reenvio não diz nada do envio anterior: é do serviço, da base ou do que mudou entre os dois, ou é a do
 * próprio CT-e já autorizado (570). A de conteúdo (676) vale para os dois envios, que levam os mesmos bytes.
 */
const naoJulgaOAnterior = (cStat: string): boolean =>
  mesmoXmlPodeVencer(cStat) || mudaEntreEnvios(cStat) || talvezDoProprio(cStat);

/**
 * A recusa com esse `cStat` é do serviço, não do CT-e (paralisado, SVC não ativada). Faz pelo CT-e o
 * que o `ehTransitorio` do `@sinete/emissor` faz pelos outros documentos.
 */
export const ehTransitorioCte = (cStat: string): boolean => transitorio(cStat);

const idDe = (xml: string): { readonly documento: typeof TIPO_CTE; readonly id: string } => ({
  documento: TIPO_CTE,
  id: lerCteAssinado(xml).id.slice(3),
});

function recusado(xml: string, r: Recusado): Extract<DoPerfil, { tipo: 'recusado' }> {
  const { cStat, xMotivo, dica } = r;
  return { ...idDe(xml), tipo: 'recusado', cStat, xMotivo, ...(dica === undefined ? {} : { dica }), bruto: r };
}

/**
 * A recusa como pendência: os bytes ficam no store, e a retomada consulta e transmite. `naoConsta`: a consulta não achou a
 * chave, o que não basta para liberar o número.
 */
function comoPendente(d: Extract<DoPerfil, { tipo: 'recusado' }>, naoConsta = false): DoPerfil {
  const { documento, id, cStat, xMotivo, bruto } = d;
  const consta = naoConsta ? { naoConsta } : {};
  return { documento, id, tipo: 'pendente', motivo: 'consulta-indefinida', cStat, xMotivo, ...consta, bruto };
}

/** O off-line (`tpEmis` 2) se imprime sem a autorização, e só estas recusas não julgam o CT-e. */
const REGRA_DE_IMPRESSAO: RegraDeImpressao = { tpEmis: new Set(['2']), naoJulga: new Set(codigos.naoJulga) };

/**
 * A recusa da primeira resposta ao CT-e off-line (`tpEmis` 2). O papel ainda não saiu, porque quem manda imprimir é o
 * `podeImprimir` desta resposta: sem envio anterior, ela é o veredito, e o número está livre. Só a que não julga o CT-e
 * vira pendência (ADR 0010, ajuste 18).
 */
function manterOffline(d: DoPerfil): DoPerfil {
  if (d.tipo !== 'recusado' || !REGRA_DE_IMPRESSAO.tpEmis.has(d.id.charAt(34))) return d;
  return REGRA_DE_IMPRESSAO.naoJulga.has(d.cStat) ? comoPendente(d) : d;
}

/**
 * Autoriza; sem resposta, 204, 218, 539, 570, 999 ou reenvio recusado, resolve pela consulta. `reenvia` limita o reenvio a
 * um: falso, este já é o reenvio, e um envio anterior dos mesmos bytes ficou sem veredito. Aí a consulta que não acha a
 * chave não prova que ele se perdeu, e só a recusa do conteúdo, que vale para os dois, libera o XML (ADR 0010, ajuste 14).
 */
async function autorizar(cli: ClienteCte, xml: string, reenvia: boolean, env?: EnvioOpcoes): Promise<DoPerfil> {
  let r: ResultadoAutorizacao;
  try {
    r = await cli.autorizar(xml, env);
  } catch (e) {
    return resolver(cli, xml, { erro: falhaSemResposta(e) }, reenvia, env);
  }
  const { cStat, xMotivo } = r;
  switch (r.tipo) {
    case 'recusado':
      if (duplicidade(cStat)) return resolver(cli, xml, { recusa: r, segura: true }, reenvia, env);
      // A exceção pode ter vindo depois da autorização.
      if (semVeredito(cStat)) return resolver(cli, xml, { recusa: r, segura: true }, false, env);
      if (reenvia) {
        // O 570 (G082) vem antes da duplicidade (G157, G158), mas a resposta ao único envio destes bytes é de outro
        // substituto: se a chave não consta, a recusa é definitiva.
        return talvezDoProprio(cStat) ? resolver(cli, xml, { recusa: r }, false, env) : recusado(xml, r);
      }
      // A consulta entre os dois envios não achou a chave, e outra logo depois do serviço parado não diria mais. As outras
      // recusas podem ter vindo depois de o primeiro envio ser autorizado (114, 228), e a consulta diz.
      if (mesmoXmlPodeVencer(cStat) && !svcDesativada(cStat)) return comoPendente(recusado(xml, r), true);
      return resolver(cli, xml, { recusa: r, segura: naoJulgaOAnterior(cStat) }, false, env);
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
  /** A `recusa` não basta para liberar o XML quando a consulta não acha a chave. */
  readonly segura?: boolean;
}

async function resolver(
  cli: ClienteCte,
  xml: string,
  { erro, recusa, segura = false }: Anterior,
  reenvia: boolean,
  env?: EnvioOpcoes,
): Promise<DoPerfil> {
  const id = idDe(xml);
  // A recusa que levou à consulta vai junto da pendência: é o que o emitente precisa ver.
  const anterior = recusa === undefined ? {} : { anterior: { cStat: recusa.cStat, xMotivo: recusa.xMotivo } };
  const semDecisao = (outroErro?: unknown): DoPerfil => {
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
      return segura ? comoPendente(recusado(xml, res.motivo), true) : recusado(xml, res.motivo);
    case 'reenviar': {
      // Abortado durante a consulta: nada de reenvio.
      if (abortado(env?.signal)) return semDecisao();
      if (reenvia) return autorizar(cli, res.cteAssinado, false, env);
      if (recusa !== undefined) return segura ? comoPendente(recusado(xml, recusa), true) : recusado(xml, recusa);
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
      const montagem: MontarCteOpcoes = {
        tempo: contextoDeTempo({ emissao: ctx.relogio }),
        ...opcoes.montagem,
        ...('montagem' in entrada ? entrada.montagem : {}),
        ambiente: ctx.ambiente,
      };
      const r = await montar(cteDaEntrada(entrada), montagem);
      if (!r.ok) throw new ErroDeValidacao('o CT-e não passou na validação', r.ocorrencias);
      return { id: r.valor.chave, xml: await assinarCte(r.valor, ctx.assinador) };
    },
    enviar: async (cli: ClienteCte, xml: string, modo: ModoEnvio, env?: EnvioOpcoes): Promise<DoPerfil> =>
      modo === 'primeiro'
        ? ouvirPrimeiroEnvio(cli, REGRA_DE_IMPRESSAO, async (c) => manterOffline(await autorizar(c, xml, true, env)))
        : resolver(cli, xml, {}, true, env),
  };
}
