/**
 * Recuperação de um evento do CT-e que a SEFAZ registrou e cuja resposta se perdeu. O `cStat` de duplicidade (631) não
 * prova que o evento registrado é o seu: a prova é a consulta da chave, que devolve os `procEventoCTe`.
 */

import type { ClienteCte, EnvioOpcoes, EventoRegistradoCte, ResultadoConsulta } from './cliente.ts';
import type { CteTipoDeEvento } from './eventos.ts';
import { svcAceita } from './eventos.ts';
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
 * o cancelamento do CT-e autorizado nela, a SEFAZ da UF para o resto. `registrado: false` quer dizer que a consulta não
 * mostrou o evento, ou não decidiu (veja `consulta`), e não que ele não existe.
 */
export async function recuperarEventoRegistrado(
  cliente: ClienteCte,
  chave: string,
  procurado: EventoProcuradoCte,
  opcoes: EnvioOpcoes = {},
): Promise<RecuperacaoEventoCte> {
  const { tpEvento, nSeqEvento } = procurado;
  const consulta = await cliente.consultar(chave, undefined, {
    ...opcoes,
    ...(svcAceita(tpEvento) ? {} : { autorizador: 'uf' }),
  });
  if (consulta.tipo !== 'autorizado') return { registrado: false, consulta };
  const evento = consulta.valor.eventos
    .map(lerProcEvento)
    .filter((e) => e !== undefined)
    .find((e) => e.chCTe === consulta.valor.chCTe && e.tpEvento === tpEvento && Number(e.nSeqEvento) === nSeqEvento);
  return evento === undefined ? { registrado: false, consulta } : { registrado: true, evento, consulta };
}
