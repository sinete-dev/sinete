/**
 * Recuperação de um evento do CT-e que a SEFAZ registrou e cuja resposta se perdeu. O `cStat` de duplicidade (631) não
 * prova que o evento registrado é o seu: a prova é a consulta da chave, que devolve os `procEventoCTe`.
 */

import { ufPorCUf } from '@sinete/core';
import type { CteAutorizador } from '../endpoints.ts';
import { cteAutorizadorDaUf } from '../endpoints.ts';
import type { ClienteCte, EnvioOpcoes, EventoRegistradoCte, ResultadoConsulta } from './cliente.ts';
import type { CteTipoDeEvento } from './eventos.ts';
import { autorizadorDoEvento, svcAceita } from './eventos.ts';
import { lerProcEvento } from './proc-evento.ts';

export type RecuperacaoEventoCte =
  | { readonly registrado: true; readonly evento: EventoRegistradoCte; readonly consulta: ResultadoConsulta }
  | { readonly registrado: false; readonly consulta: ResultadoConsulta };

/** O evento que se quer provar: o mesmo tipo e o mesmo sequencial do pedido que ficou sem resposta. */
export interface EventoProcuradoCte {
  readonly tpEvento: CteTipoDeEvento;
  /**
   * O sequencial enviado (1 no cancelamento). O número não prova que o evento é o seu: outro processo pode tê-lo usado.
   * Compare o conteúdo do `procEventoCTe` com o que você enviou.
   */
  readonly nSeqEvento: number;
}

/**
 * Consulta a chave e devolve o evento procurado, se a SEFAZ o registrou. A pergunta vai a quem recebe o evento: a SVC para
 * o cancelamento do CT-e autorizado nela, a SEFAZ da UF para o resto. O de crédito presumido, que só a
 * SVRS recebe, é procurado nas duas: se uma falhar e a outra não mostrar o evento, a falha é lançada, e se uma não
 * decidir, `consulta` é a dela. `registrado: false` quer dizer que a consulta não mostrou o evento, ou não decidiu, e não
 * que ele não existe.
 */
export async function recuperarEventoRegistrado(
  cliente: ClienteCte,
  chave: string,
  procurado: EventoProcuradoCte,
  opcoes: EnvioOpcoes = {},
): Promise<RecuperacaoEventoCte> {
  const { tpEvento, nSeqEvento } = procurado;
  const perguntar = async (autorizador?: 'uf' | CteAutorizador): Promise<RecuperacaoEventoCte> => {
    const consulta = await cliente.consultar(chave, undefined, {
      ...opcoes,
      ...(autorizador === undefined ? {} : { autorizador }),
    });
    if (consulta.tipo !== 'autorizado') return { registrado: false, consulta };
    const evento = consulta.valor.eventos
      .map(lerProcEvento)
      .filter((e) => e !== undefined)
      .find((e) => e.chCTe === consulta.valor.chCTe && e.tpEvento === tpEvento && Number(e.nSeqEvento) === nSeqEvento);
    return evento === undefined ? { registrado: false, consulta } : { registrado: true, evento, consulta };
  };
  const unico = autorizadorDoEvento(tpEvento);
  if (unico === undefined) return perguntar(svcAceita(tpEvento) ? undefined : 'uf');
  const respostas: RecuperacaoEventoCte[] = [];
  const falhas: unknown[] = [];
  // A UF que já autoriza em quem recebe o evento é perguntada uma vez só: a consulta repetida da chave conta para a 678.
  const daUf = ufPorCUf(chave.replace(/^CTe/, '').slice(0, 2))?.sigla;
  const mesmo = daUf !== undefined && cteAutorizadorDaUf(daUf) === unico;
  for (const autorizador of mesmo ? [unico] : (['uf', unico] as const)) {
    try {
      const r = await perguntar(autorizador);
      if (r.registrado) return r;
      respostas.push(r);
    } catch (erro) {
      if (opcoes.signal?.aborted) throw erro;
      falhas.push(erro);
    }
  }
  // Sem o evento em nenhuma, vale a que não decidiu: uma falha ou uma recusa não prova que ele não existe.
  if (falhas.length > 0) throw falhas[0];
  return respostas.find((r) => r.consulta.tipo !== 'autorizado') ?? (respostas[0] as RecuperacaoEventoCte);
}
