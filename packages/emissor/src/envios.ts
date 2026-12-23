/**
 * O que a SEFAZ respondeu a cada envio destes bytes (ADR 0010). Fica junto deles no store (`anotarEnvios`), some com
 * eles, e só o `descartar` o lê, para decidir se pode apagar. **Sem anotação, não se sabe, e o XML fica.** Por isso a
 * anotação é retirada antes de cada envio e só volta depois da resposta: a queda do processo e a falha do banco no meio
 * deixam o "não se sabe", nunca uma liberação antiga.
 */

import type { RegistroTransmissao, TransmissaoStore, Trava } from './store.ts';

/** Todos os envios destes bytes têm resposta conhecida, ou se sabe que ficaram sem ela. */
export interface Envios {
  /** A SEFAZ disse que tem o documento (duplicidade, autorização sem prova), neste código. Não vence. */
  readonly tem?: string;
  /** Recibos dos lotes sem resultado: qualquer um deles ainda pode autorizar o documento. */
  readonly recibos: readonly string[];
  /** A última resposta a um envio que podia ter chegado foi uma rejeição, ou um lote, que o recibo decide. */
  readonly julgado: boolean;
}

/** Bytes gravados e nunca enviados. */
const NENHUM: Envios = { recibos: [], julgado: false };

/** A anotação do store; `undefined` quando não há, ou quando não dá para ler. */
export function lerEnvios(texto: string | undefined): Envios | undefined {
  if (texto === undefined || texto === '') return undefined;
  try {
    const { tem, recibos, julgado } = JSON.parse(texto) as Record<string, unknown>;
    if (!Array.isArray(recibos) || !recibos.every((r) => typeof r === 'string')) return undefined;
    if (typeof julgado !== 'boolean' || (tem !== undefined && typeof tem !== 'string')) return undefined;
    return { recibos, julgado, ...(tem === undefined ? {} : { tem }) };
  } catch {
    return undefined;
  }
}

/** A resposta a um envio, dita pelo perfil. A resposta da consulta da chave não entra aqui: ela não julga o envio. */
export type RespostaAoEnvio =
  | { readonly tipo: 'rejeitado' }
  /** O serviço recusou antes de olhar o documento (paralisado, consumo indevido): nada muda sobre ele. */
  | { readonly tipo: 'nao-processado' }
  | { readonly tipo: 'tem'; readonly cStat: string }
  /** Recebido num lote. O perfil diz antes de esperar o recibo. */
  | { readonly tipo: 'lote'; readonly nRec: string }
  /** O lote de um `lote` anterior foi julgado, e o documento, rejeitado. */
  | { readonly tipo: 'lote-rejeitado'; readonly nRec: string }
  | { readonly tipo: 'sem-resposta' }
  /** Veio uma resposta que não deu para ler: ela podia ser um recibo ou uma autorização. */
  | { readonly tipo: 'ilegivel' };

/** O perfil chama `comecar` antes de cada envio e `resposta` depois. Sem a resposta, o envio fica desconhecido. */
export interface RelatoDosEnvios {
  comecar(): Promise<void>;
  resposta(r: RespostaAoEnvio): void;
  /** Guarda o que se soube, se os bytes ficam. A falha do banco lança, e a anotação antiga já não está lá. */
  guardar(): Promise<void>;
}

function depoisDe(antes: Envios, r: RespostaAoEnvio): Envios | undefined {
  switch (r.tipo) {
    case 'rejeitado':
      return { ...antes, julgado: true };
    case 'nao-processado':
      return antes;
    case 'tem':
      return { ...antes, tem: r.cStat };
    case 'lote':
      return { ...antes, recibos: [...new Set([...antes.recibos, r.nRec])], julgado: true };
    case 'lote-rejeitado':
      return { ...antes, recibos: antes.recibos.filter((n) => n !== r.nRec) };
    case 'sem-resposta':
      return { ...antes, julgado: false };
    case 'ilegivel':
      return undefined;
  }
}

/** A conta de uma chamada, a partir do que o store tem. `novo`: bytes gravados nesta chamada. */
export function contarEnvios(
  store: TransmissaoStore,
  trava: Trava,
  registro: RegistroTransmissao,
  novo: boolean,
): RelatoDosEnvios {
  let envios = novo ? NENHUM : lerEnvios(registro.envios);
  /** `undefined`: uma gravação falhou, e pode ter chegado ao banco. */
  let guardada: string | undefined = registro.envios ?? '';
  let aberto = false;
  const anotar = async (texto: string): Promise<void> => {
    if (texto === guardada || store.anotarEnvios === undefined) return;
    guardada = undefined;
    await store.anotarEnvios(trava, texto);
    guardada = texto;
  };
  return {
    async comecar(): Promise<void> {
      // O envio anterior terminou sem o perfil dizer como.
      if (aberto) envios = undefined;
      await anotar('');
      aberto = true;
    },
    resposta(r: RespostaAoEnvio): void {
      aberto = false;
      if (envios !== undefined) envios = depoisDe(envios, r);
      // Uma resposta de que a SEFAZ tem o documento vale mesmo sem saber do resto.
      else if (r.tipo === 'tem') envios = { tem: r.cStat, recibos: [], julgado: false };
    },
    guardar: () => anotar(aberto || envios === undefined ? '' : JSON.stringify(envios)),
  };
}
