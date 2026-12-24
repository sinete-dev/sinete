/**
 * Prova de que um envio não saiu: nenhum byte do pedido foi entregue à rede.
 *
 * O código do erro não basta. `conexao_recusada` sai igual com a porta fechada e com a SEFAZ que recebeu a nota inteira
 * e caiu, e no TLS 1.3 a recusa do certificado chega depois do pedido. Quem sabe é o transporte de Node e Bun, que só
 * entrega o pedido depois do handshake e anota antes de entregar.
 */
import type { Transporte } from './types.ts';

type Enviar = Transporte['enviar'];

/** Transportes que sabem provar, com o `enviar` que prova. Trocado o método, a prova não vale mais. */
const proprios = new WeakMap<Transporte, Enviar>();
const repasses = new WeakMap<Transporte, { readonly enviar: Enviar; readonly interno: Transporte }>();
/** Erro de um envio que não saiu, e o transporte que o lançou. */
const provados = new WeakMap<object, Transporte>();

/** Interno: o transporte se declara capaz de provar. */
export function declararProva(transporte: Transporte): void {
  proprios.set(transporte, transporte.enviar);
}

/** Interno: este erro é de um pedido que o transporte não chegou a entregar. */
export function provarQueNaoSaiu(erro: unknown, transporte: Transporte): void {
  if (typeof erro === 'object' && erro !== null) provados.set(erro, transporte);
}

/**
 * O erro prova que nenhum byte do pedido saiu? Nome que não resolve, conexão recusada, queda, prazo ou cancelamento
 * antes do fim do handshake, servidor não confiável. `false` é "não sei", e o pedido pode ter chegado.
 *
 * `transporte` é o mesmo em que `enviar` foi chamado. Só prova o do `criarTransporte` em Node e Bun, com identidade
 * `pem`. O do Deno, o do `sinete-signer`, um escrito por fora e um que embrulha outro respondem sempre `false`: quem
 * embrulha pode ter tentado duas vezes, e o erro da segunda não diz nada da primeira (veja `vincularRepasse`).
 */
export function envioNaoSaiu(erro: unknown, transporte: Transporte): boolean {
  if (typeof erro !== 'object' || erro === null) return false;
  let t = transporte;
  for (let r = repasses.get(t); r !== undefined; r = repasses.get(t)) {
    if (t.enviar !== r.enviar) return false;
    t = r.interno;
  }
  const enviar = proprios.get(t);
  return enviar !== undefined && t.enviar === enviar && provados.get(erro) === t;
}

/**
 * Declara que `externo` repassa cada pedido a `interno` uma vez só, sem tentar de novo e sem trocar o erro, e devolve
 * `externo`. Com isso, `envioNaoSaiu` vale também para ele. Num transporte que repete pedidos, isso libera o número de
 * uma nota que pode estar autorizada.
 */
export function vincularRepasse(externo: Transporte, interno: Transporte): Transporte {
  repasses.set(externo, { enviar: externo.enviar, interno });
  return externo;
}
