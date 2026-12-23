/**
 * Retomada automática das transmissões gravadas, para o job do integrador (ADR 0010, decisão 3). Sem agendador: quem
 * chama é o cron da aplicação.
 *
 * O documento cujo XML assinado foi gravado e ficou sem desfecho (a SEFAZ não respondeu, a consulta não decidiu, o
 * processo caiu) é retomado pelo mesmo `retomar` do emissor, com a mesma trava. Sem isso, o documento autorizado na
 * SEFAZ só seria guardado quando alguém transmitisse de novo.
 *
 * Regras:
 * - nunca monta: só retoma o que foi gravado (`retomar`, que não recebe entrada);
 * - só gravações feitas há no máximo `idadeMaximaMs`. É obrigatória na prática: tem padrão conservador (3 dias) e
 *   nunca é infinita. Depois disso, a chance de o emitente já ter feito outro documento para a mesma operação é alta, e
 *   autorizar sozinho um documento assinado há dias vira surpresa; ele continua gravado e o `emitir` do usuário o
 *   retoma;
 * - só as paradas há `paradaHaMs` (quem acabou de transmitir tem a vez) e sem trava em vigor;
 * - `lote` por execução, as nunca tentadas primeiro, e nenhuma nova depois de `prazoMs`;
 * - depois de `alertarDepoisDe` tentativas sem desfecho, um alerta, uma vez por gravação; o divergente (a SEFAZ tem
 *   outro documento no número) alerta na primeira, porque tentar de novo não resolve. Depois do alerta, a gravação
 *   ainda é tentada, no máximo uma vez por `intervaloDepoisDoAlertaMs`;
 * - o 999 repetido alerta na segunda vez, com motivo próprio, porque prende o número, mesmo que o alerta comum já tenha
 *   saído. Precisa de `recusaRecente` no store. Sem ele, alerta na primeira recusa que prende, a partir das
 *   `alertarDepoisDe` tentativas;
 * - a que voltou muitas vezes com a mesma rejeição da SEFAZ é tentada a cada 8 horas, para não levar o emitente ao
 *   consumo indevido (ADR 0012). Depende de `registrarRecusa` e `recusaRecente` no store;
 * - a retomada que perde a trava para outro processo não conta tentativa.
 */

import type { Relogio } from '@sinete/core';
import { ErroDeConfiguracao, ehErroSinete, relogioDoSistema } from '@sinete/core';
import { numeroPreso } from './cstat.ts';
import type { Desfecho } from './desfecho.ts';
import type { AoDecidir, JaGuardado, RetomarOpcoes } from './emissor.ts';
import {
  esperaPelaRecusa,
  jaAvisouPreso,
  marcarAvisoPreso,
  sequenciaDeRecusas,
  vezesDestesBytes,
} from './recusa-pendente.ts';
import type { RegistroTransmissao, TransmissaoStore } from './store.ts';

export interface PoliticaRetomada {
  /** Idade máxima da gravação. Padrão: 3 dias. Precisa ser finita e positiva. */
  readonly idadeMaximaMs: number;
  /** Parada há pelo menos isto (nem trava, nem gravação, nem tentativa). Padrão: 5 minutos. */
  readonly paradaHaMs: number;
  /** Retomadas por execução (cada uma pode levar alguns timeouts). Padrão: 5. */
  readonly lote: number;
  /** Nenhuma retomada nova depois disto, para não encavalar com a próxima execução. Padrão: 7 minutos. */
  readonly prazoMs: number;
  /** Tentativas sem desfecho antes do alerta. Padrão: 3. */
  readonly alertarDepoisDe: number;
  /** Depois do alerta, uma tentativa por este intervalo. Padrão: 1 hora. */
  readonly intervaloDepoisDoAlertaMs: number;
}

export const POLITICA_RETOMADA_PADRAO: PoliticaRetomada = {
  idadeMaximaMs: 3 * 24 * 60 * 60 * 1000,
  paradaHaMs: 5 * 60 * 1000,
  lote: 5,
  prazoMs: 7 * 60 * 1000,
  alertarDepoisDe: 3,
  intervaloDepoisDoAlertaMs: 60 * 60 * 1000,
};

/** O que a retomada precisa de um emissor: só `retomar`, que não monta. Qualquer emissor do pacote serve. */
export interface EmissorRetomavel {
  retomar(ref: string, opcoes?: RetomarOpcoes<never, never>): Promise<Desfecho | undefined>;
}

/** Como terminou cada gravação selecionada. */
export type DesfechoRetomada =
  /** A gravação saiu: o documento foi guardado, ou recusado e descartado. */
  | 'resolvida'
  /** Os bytes continuam gravados: conta uma tentativa. */
  | 'sem-desfecho'
  /**
   * Outro processo (o usuário) tinha a trava, ou a assumiu no meio desta retomada (`ErroTravaPerdida`): sem contar
   * tentativa, porque quem tem a trava é que decide.
   */
  | 'ocupada'
  /** Os bytes saíram entre a seleção e a trava: nada foi feito. */
  | 'sem-bytes'
  /** `deveRetomar` recusou: não conta no lote. */
  | 'ignorada';

/** Por que a retomada alertou, e o que fazer. */
export interface AvisoRetomada {
  /**
   * - `999-repetido`: a SEFAZ devolve sempre o 999 (erro não catalogado) e a consulta não mostra o documento. O número
   *   está preso: a retomada não o libera sozinha, e uma pessoa precisa decidir.
   * - `reenvio-recusado`: um envio ficou sem resposta, e o reenvio é recusado por algo que esperar não resolve (114, a
   *   SVC foi desligada; E0046 na NFS-e, a nota substituída já está cancelada). O número está preso do mesmo jeito.
   * - `divergente`: a SEFAZ tem outro documento no número.
   * - `sem-desfecho`: as tentativas da política acabaram sem decisão.
   *
   * Pode ganhar casos em versão minor (ADR 0016): trate o que não conhece como `sem-desfecho`.
   */
  readonly motivo: '999-repetido' | 'reenvio-recusado' | 'divergente' | 'sem-desfecho';
  /** O que aconteceu e o que fazer, em português, para o canal de erros. */
  readonly mensagem: string;
}

const MENSAGENS: Readonly<Record<AvisoRetomada['motivo'], string>> = {
  '999-repetido':
    'a SEFAZ respondeu 999 (erro não catalogado) de novo, e a consulta não mostra o documento: o número está preso, e a retomada não o libera sozinha. Se o erro está no documento, confirme pela consulta que a chave não consta (217), descarte os bytes com a trava e emita o corrigido com o mesmo número. Até lá, emitir com a mesma ref reenvia o XML gravado e ignora a entrada nova',
  'reenvio-recusado':
    'um envio ficou sem resposta, a consulta não mostra o documento, e o reenvio é recusado por algo que esperar não resolve (114, a SVC foi desligada; E0046, a nota substituída já está cancelada): o número está preso, e a retomada não o libera sozinha. Confirme pela consulta que a chave não consta, descarte os bytes com a trava e emita de novo com o mesmo número. Até lá, emitir com a mesma ref reenvia o XML gravado e ignora a entrada nova',
  divergente:
    'a SEFAZ tem outro documento neste número: confira o que está registrado antes de prosseguir, porque tentar de novo não resolve',
  'sem-desfecho':
    'as tentativas acabaram sem a SEFAZ decidir: os bytes ficam, e a retomada segue tentando com intervalo maior',
};

const SEM_MEMORIA =
  '. Este store não guarda as recusas, então esta pode ter sido a primeira: antes de descartar, veja se a próxima tentativa também volta recusada';

export interface ResumoRetomada {
  /** Gravações que a seleção trouxe (todas, mesmo as que ficaram fora do lote). */
  readonly candidatas: number;
  readonly desfechos: Readonly<Partial<Record<DesfechoRetomada, number>>>;
  readonly alertas: number;
  /** Paradas pelo prazo da execução, ou à espera por causa da mesma rejeição repetida; ficam para uma próxima. */
  readonly adiadas: number;
}

export interface RetomadaOpcoes {
  readonly store: TransmissaoStore;
  /**
   * Empresta o emissor do documento durante `fn`. Com o pool: `(r, fn) => pool.usar(certificadoDe(r), fn)`. O emissor
   * precisa ter o mesmo `store`.
   */
  readonly usarEmissor: <T>(registro: RegistroTransmissao, fn: (emissor: EmissorRetomavel) => Promise<T>) => Promise<T>;
  readonly politica?: Partial<PoliticaRetomada>;
  /** Filtro do integrador (a flag por emitente, por exemplo). O recusado não conta no lote. */
  readonly deveRetomar?: (registro: RegistroTransmissao) => boolean | Promise<boolean>;
  /**
   * Alerta único da gravação. `ultimo` é o desfecho da última tentativa, ou o erro que ela lançou. `tentativas`
   * conta esta. `aviso` diz por que alertou e o que fazer.
   *
   * Uma vez, e mais uma se o número ficar preso depois do primeiro alerta (`999-repetido`, `reenvio-recusado`). O
   * alerta é marcado no store (`registrarTentativa` com `alertar`) antes da chamada, para dois jobs nunca avisarem a
   * mesma gravação. O do número preso é marcado na memória de recusas (`registrarRecusa`). Num store sem ela, a marca
   * da gravação fica para ele, e o alerta comum sai na tentativa que chega a `alertarDepoisDe`, sem marcar. Se a
   * entrega pode falhar, grave o alerta numa fila do próprio banco aqui dentro e entregue de lá; um erro lançado aqui interrompe a execução e não desmarca o alerta.
   */
  readonly aoAlertar: (
    registro: RegistroTransmissao,
    ultimo: Desfecho | { readonly erro: unknown },
    tentativas: number,
    aviso?: AvisoRetomada,
  ) => void | Promise<void>;
  /**
   * Guarda o documento decidido na retomada, passado ao `retomar` de cada gravação. Sem ele, vale o `aoDecidir` do
   * emissor. `registro.tipo` e `registro.ref` dizem qual documento.
   */
  readonly aoDecidir?: AoDecidir;
  /** Veja `JaGuardado`: passado ao `retomar` de cada gravação. */
  readonly jaGuardado?: JaGuardado;
  /** Relógio do prazo da execução. Padrão: o do sistema. */
  readonly relogio?: Relogio;
  /**
   * Para a execução (o desligamento do processo, por exemplo): nenhuma retomada nova começa depois do abort, e a que
   * está em curso recebe o mesmo `signal` (`retomar`, ADR 0010, decisão 8). As que ficaram, e a abortada no meio,
   * contam em `adiadas`, sem tentativa nem alerta: ficam para a próxima execução.
   */
  readonly signal?: AbortSignal;
}

/**
 * Quantas gravações a primeira seleção traz. Se o lote não enche com elas (as que `deveRetomar` recusa ficam onde
 * estão, na frente da fila), a seleção dobra e segue das ainda não vistas, até a fila acabar ou o prazo vencer.
 */
const SELECAO = 1000;

function conferirPolitica(p: PoliticaRetomada): void {
  for (const [nome, v] of Object.entries(p)) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
      throw new ErroDeConfiguracao(`política de retomada: ${nome} precisa ser um número finito e não negativo`, {
        detalhes: { [nome]: String(v) },
      });
    }
  }
  if (p.idadeMaximaMs <= 0) throw new ErroDeConfiguracao('política de retomada: idadeMaximaMs precisa ser positiva');
}

/**
 * Roda uma execução da retomada automática e devolve o resumo. Agende com intervalo maior que `prazoMs`, para as
 * execuções não se sobreporem. Se se sobrepuserem, a trava impede duas transmissões ao mesmo tempo e a gravação é
 * conferida de novo antes do `retomar`; o pior caso é uma consulta a mais com os mesmos bytes, nunca outro documento.
 */
export async function retomarPendentes(opcoes: RetomadaOpcoes): Promise<ResumoRetomada> {
  const politica: PoliticaRetomada = { ...POLITICA_RETOMADA_PADRAO, ...opcoes.politica };
  conferirPolitica(politica);
  if (typeof opcoes.aoAlertar !== 'function') throw new ErroDeConfiguracao('aoAlertar é obrigatório na retomada');
  const { store } = opcoes;
  const clock = opcoes.relogio ?? relogioDoSistema;
  const inicio = clock.agora().getTime();
  const filtro = {
    idadeMaximaMs: politica.idadeMaximaMs,
    paradaHaMs: politica.paradaHaMs,
    intervaloDepoisDoAlertaMs: politica.intervaloDepoisDoAlertaMs,
  };
  const desfechos: Partial<Record<DesfechoRetomada, number>> = {};
  const conta = (d: DesfechoRetomada): void => {
    desfechos[d] = (desfechos[d] ?? 0) + 1;
  };
  const lembra = typeof store.recusaRecente === 'function';
  const limiteDoAlerta = Math.max(1, politica.alertarDepoisDe);
  const vistas = new Set<string>();
  let alertas = 0;
  let adiadas = 0;
  let tentadas = 0;
  const esgotado = (): boolean =>
    opcoes.signal?.aborted === true || clock.agora().getTime() - inicio >= politica.prazoMs;
  for (let limite = SELECAO; ; limite *= 2) {
    const lista = await store.listarPendentes({ ...filtro, limite });
    // Uma por vez: cada retomada pode esperar a SEFAZ, e o lote é pequeno.
    for (const r of lista) {
      const chave = `${r.tipo}\u0000${r.ref}\u0000${r.gravacao}`;
      if (vistas.has(chave)) continue;
      vistas.add(chave);
      if (tentadas >= politica.lote) continue;
      if (esgotado()) {
        adiadas++;
        continue;
      }
      if (opcoes.deveRetomar !== undefined && !(await opcoes.deveRetomar(r))) {
        conta('ignorada');
        continue;
      }
      if ((await esperaPelaRecusa(store, r, clock)) || esperaSemMemoria(r)) {
        adiadas++;
        continue;
      }
      const d = await retomarUma(r);
      if (d === 'adiada') {
        adiadas++;
        continue;
      }
      tentadas++;
      conta(d);
    }
    if (lista.length < limite || tentadas >= politica.lote || esgotado()) break;
  }
  return { candidatas: vistas.size, desfechos, alertas, adiadas };

  /**
   * Store sem memória de recusas: a única marca durável é o alerta da gravação (`alertadoEm`), e ela fica para o número
   * preso. O alerta comum sai pela conta de tentativas, sem marcar, e por isso o intervalo depois dele é conferido aqui.
   */
  function esperaSemMemoria(r: RegistroTransmissao): boolean {
    if (lembra || r.alertadoEm !== undefined || r.ultimaTentativaEm === undefined) return false;
    if (r.tentativas < limiteDoAlerta) return false;
    return clock.agora().getTime() - r.ultimaTentativaEm.getTime() < politica.intervaloDepoisDoAlertaMs;
  }

  /**
   * Retoma uma gravação. O prazo e a gravação são conferidos de novo logo antes do `retomar`: o filtro do integrador e
   * o empréstimo do emissor podem demorar, e outra execução pode ter tentado a mesma gravação nesse meio tempo.
   */
  async function retomarUma(r: RegistroTransmissao): Promise<DesfechoRetomada | 'adiada'> {
    let ultimo: Desfecho | { readonly erro: unknown };
    try {
      const res = await opcoes.usarEmissor(r, async (e): Promise<Desfecho | DesfechoRetomada | 'adiada'> => {
        if (esgotado()) return 'adiada';
        const antes = await store.ler(r.tipo, r.ref);
        if (antes === undefined) return 'sem-bytes';
        if (antes.gravacao !== r.gravacao) return 'resolvida';
        // Outra execução tentou esta gravação depois da seleção: a vez é dela, e o intervalo da política vale.
        if (antes.tentativas !== r.tentativas) return 'ocupada';
        // A gravação vai junto e é conferida já com a trava: se mudou depois desta leitura, nada é enviado.
        const o: RetomarOpcoes = {
          gravacao: r.gravacao,
          ...(opcoes.aoDecidir === undefined ? {} : { aoDecidir: opcoes.aoDecidir }),
          ...(opcoes.jaGuardado === undefined ? {} : { jaGuardado: opcoes.jaGuardado }),
          ...(opcoes.signal === undefined ? {} : { signal: opcoes.signal }),
        };
        return (await e.retomar(r.ref, o as RetomarOpcoes<never, never>)) ?? 'sem-bytes';
      });
      if (typeof res === 'string') return res;
      // NFC-e off-line com o autorizador ainda fora (ADR 0013): nada foi enviado, então não conta tentativa nem alerta.
      if (res.tipo === 'pendente' && res.motivo === 'contingencia') return 'adiada';
      // Abortada pelo chamador no meio: não é tentativa do autorizador, fica para a próxima execução.
      if (opcoes.signal?.aborted === true && res.tipo === 'pendente' && res.motivo === 'sem-resposta') return 'adiada';
      ultimo = res;
    } catch (e) {
      if (opcoes.signal?.aborted === true && ehErroSinete(e, 'cancelado')) return 'adiada';
      // Outro processo tem a trava, ou a assumiu no meio desta retomada: é ele quem conta, não esta execução.
      if (ehErroSinete(e, 'transmissao_em_andamento') || ehErroSinete(e, 'trava_perdida')) return 'ocupada';
      ultimo = { erro: e };
    }
    const agora = await store.ler(r.tipo, r.ref);
    if (agora === undefined || agora.gravacao !== r.gravacao) return 'resolvida';
    const tentativas = r.tentativas + 1;
    const divergente = 'tipo' in ultimo && ultimo.tipo === 'divergente';
    const preso = 'tipo' in ultimo ? numeroPreso(r.tipo, ultimo) : undefined;
    const sequencia = preso === undefined ? undefined : await sequenciaDeRecusas(store, r);
    const vezes = await vezesDestesBytes(sequencia, r);
    // O aviso do número preso tem marca própria: o alerta comum pode já ter saído, numa queda, sem dizer isso. As
    // tentativas à mão também contam em `vezes`, então vale da segunda em diante, e não na segunda exata.
    const noLimite = tentativas >= limiteDoAlerta;
    // Sem memória de recusas não dá para saber se é a segunda: vale o limite de tentativas, e a marca é o `alertadoEm`.
    const avisarPreso =
      preso !== undefined && (lembra ? vezes > 1 && !(await jaAvisouPreso(store, r, sequencia)) : noLimite);
    // Ainda sem memória, o alerta comum sai na tentativa que chega ao limite, e só nela: a conta passa ali uma vez.
    const comumSemMarca =
      !lembra && !divergente && !avisarPreso && r.alertadoEm === undefined && noLimite && r.tentativas < limiteDoAlerta;
    const t = await store.registrarTentativa(r, {
      // A primeira recusa que prende espera a segunda, para o alerta sair com o motivo certo.
      alertar: divergente || avisarPreso || (lembra && vezes !== 1 && noLimite),
    });
    if (t.alertou || (t.registrada && ((lembra && avisarPreso) || comumSemMarca))) {
      if (avisarPreso) await marcarAvisoPreso(store, r, sequencia);
      alertas++;
      const motivo = divergente ? 'divergente' : (preso ?? 'sem-desfecho');
      const mensagem = lembra || preso === undefined ? MENSAGENS[motivo] : MENSAGENS[motivo] + SEM_MEMORIA;
      await opcoes.aoAlertar(r, ultimo, tentativas, { motivo, mensagem });
    }
    return 'sem-desfecho';
  }
}
