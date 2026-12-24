/**
 * Contingência automática do CT-e, pela SVC (ADR 0013): o motor do `@sinete/emissor` conta as falhas do autorizador e
 * guarda o estado, e este perfil diz a quem perguntar e o que muda no CT-e novo.
 *
 * A off-line (`tpEmis` 2) não entra sozinha: exige imprimir antes de autorizar, e é decisão de quem emite.
 */

import type { Relogio, Uf } from '@sinete/core';
import { relogioFixo, ufPorCUf } from '@sinete/core';
import type { Desfecho, EnvioOpcoes } from '@sinete/emissor';
import type { ContextoEmissor, PerfilDocumento, Sonda, SondaSvc } from '@sinete/emissor/perfil';
import { semNulos } from '../build/obrigatorios.ts';
import codigos from '../data/emissor.json' with { type: 'json' };
import { TIPO_CTE } from '../documento.ts';
import { cteTpEmisDaSvc, emitidoNaSvc } from '../endpoints.ts';
import type { ClienteCte } from '../services/cliente.ts';
import { lerCteAssinado } from '../services/proc.ts';
import type { EntradaCte } from './perfil.ts';

type DoPerfil = NonNullable<PerfilDocumento<EntradaCte, never, never, never>['contingencia']>;
type Escopo = NonNullable<ReturnType<DoPerfil['escopo']>>;

/**
 * Últimos minutos da SVC, em que a UF já voltou a atender: nesse prazo não se entra mais nela. A sonda não pode ser mais
 * espaçada, porque só dentro dele a hora do fim fica gravada.
 */
export const DESATIVANDO_MS: number = 15 * 60_000;

/**
 * A hora em que a SVC deixa de atender a UF, do `xMotivo` do 113: "Desativação prevista para a UF em dd/mm/aa, às hh:mm
 * horas" (MOC Visão Geral, regra M04). O MOC não diz o fuso: vale o de Brasília, o das duas SVC.
 */
function fimDaSvc(xMotivo: string): ReturnType<Relogio['agora']> | undefined {
  const m = /(\d{2})\/(\d{2})\/(?:20)?(\d{2})\D+(\d{1,2}):(\d{2})/.exec(xMotivo);
  if (m === null) return undefined;
  const [, dia, mes, ano, hora = '', minuto] = m;
  try {
    return relogioFixo(`20${ano}-${mes}-${dia}T${hora.padStart(2, '0')}:${minuto}:00-03:00`).agora();
  } catch {
    return undefined;
  }
}

/**
 * O 113 do CT-e é a resposta da SVC ligada (regra M04), e não só a dos últimos minutos dela, como na NF-e. Perto da hora
 * prevista, ou depois dela, a SVC conta como em desativação. Sem hora legível, vale o que o 113 afirma: está em operação.
 */
function situacaoDaSvc(cStat: string, xMotivo: string, relogio: Relogio): SondaSvc {
  const detalhe = `${cStat} ${xMotivo}`;
  const fim = codigos.svcComPrazo.includes(cStat) ? fimDaSvc(xMotivo) : undefined;
  if (fim !== undefined && fim.getTime() - relogio.agora().getTime() <= DESATIVANDO_MS) {
    return { situacao: 'desativando', fim, detalhe };
  }
  return { situacao: 'ativa', detalhe };
}

/** O CT-e da entrada, com o campo nulo valendo o mesmo que o ausente, como na montagem. */
export function cteDaEntrada(entrada: EntradaCte): Extract<EntradaCte, { emitente: unknown }> {
  return semNulos('montagem' in entrada ? entrada.cte : entrada);
}

/** `cliente`: o cliente do CT-e da UF pedida, com as opções do emissor. */
export function contingenciaCte(cliente: (ctx: ContextoEmissor, uf: Uf) => ClienteCte): DoPerfil {
  const semResposta = (e: unknown): string => `sem resposta (${String(e)})`;
  return {
    escopo(entrada: EntradaCte): Escopo | undefined {
      const cte = cteDaEntrada(entrada);
      // A SVC só autoriza o CT-e normal (rejeições 517 e 940): o complementar e o de substituição seguem na SEFAZ da UF.
      const complementar = 'complementados' in cte && cte.complementados !== undefined;
      if (complementar || cte.substituicao !== undefined || cte.contingencia !== undefined) return undefined;
      const modelo = ['6', '7', '8'].includes(cte.tpServ ?? '') ? '67' : '57';
      // Sem a UF não há escopo, e a montagem aponta o campo que falta.
      const uf: Uf | undefined = cte.emitente?.endereco?.UF;
      return uf === undefined ? undefined : { documento: TIPO_CTE, modelo, uf };
    },
    dosBytes(xml: string): ReturnType<DoPerfil['dosBytes']> {
      const chave = lerCteAssinado(xml).id.slice(3);
      const uf = ufPorCUf(chave.slice(0, 2))?.sigla;
      if (uf === undefined) return undefined;
      // Chave: cUF (1-2), modelo (21-22) e tpEmis (35). O CT-e off-line vai à SEFAZ da UF, e a falha dele é dela.
      const escopo = { documento: TIPO_CTE, modelo: chave.slice(20, 22), uf };
      return { escopo, emContingencia: emitidoNaSvc(chave.slice(34, 35)), offline: false };
    },
    aplicar(entrada: EntradaCte, escopo: Escopo): EntradaCte {
      const contingencia = { tpEmis: cteTpEmisDaSvc(escopo.uf as Uf) };
      return 'montagem' in entrada
        ? { ...entrada, cte: { ...entrada.cte, contingencia } }
        : { ...entrada, contingencia };
    },
    offline: (): boolean => false,
    async sondar(escopo: Escopo, ctx: ContextoEmissor, env?: EnvioOpcoes): Promise<Sonda> {
      try {
        const r = await cliente(ctx, escopo.uf as Uf).statusServico(env);
        return { emOperacao: r.tipo === 'autorizado', detalhe: r.cStat };
      } catch (e) {
        return { emOperacao: false, detalhe: semResposta(e) };
      }
    },
    async sondarSvc(escopo: Escopo, ctx: ContextoEmissor, env?: EnvioOpcoes): Promise<SondaSvc> {
      try {
        const r = await cliente(ctx, escopo.uf as Uf).statusServico({ ...env, contingencia: 'svc' });
        if (r.tipo === 'autorizado') return situacaoDaSvc(r.cStat, r.xMotivo, ctx.relogio);
        const situacao = codigos.svcDesativada.includes(r.cStat) ? 'desativada' : 'indisponivel';
        return { situacao, detalhe: `${r.cStat} ${r.xMotivo}` };
      } catch (e) {
        return { situacao: 'indisponivel', detalhe: semResposta(e) };
      }
    },
    // Sem resposta, ou o serviço paralisado na autorização ou na consulta que tentou resolver o envio.
    falha: (d: Desfecho): boolean =>
      (d.tipo === 'pendente' && d.motivo === 'sem-resposta') ||
      ((d.tipo === 'recusado' || (d.tipo === 'pendente' && d.motivo === 'consulta-indefinida')) &&
        codigos.paralisado.includes(d.cStat ?? '')),
    // Depois de um envio sem veredito, o 114 vem como pendência.
    svcDesativada: (d: Desfecho): boolean =>
      (d.tipo === 'recusado' || d.tipo === 'pendente') && codigos.svcDesativada.includes(d.cStat ?? ''),
  };
}
