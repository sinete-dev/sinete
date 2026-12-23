/**
 * `criarEmissor(perfil, opcoes)`: o ciclo de transmissão comum aos documentos (ADR 0010).
 *
 * Trava o documento, lê o que estiver gravado; sem bytes, monta, assina e grava; envia (ou retoma, com os bytes
 * gravados, sem nunca montar de novo); renova a trava enquanto espera a SEFAZ; confere a trava antes de guardar o
 * desfecho; conclui, mantém ou descarta os bytes pela política do documento; solta a trava no fim, dê certo ou não.
 *
 * O que muda de um documento para outro (montagem, assinatura, protocolo de envio, tabela de `cStat`) fica no perfil
 * (`PerfilDocumento`). Cada subpath exporta o seu e a fábrica com os tipos fixados (`criarEmissorNfe` e as outras):
 * `@sinete/emissor/nfe`, `/mdfe` e `/nfse`. `criarEmissor` e o `PerfilDocumento` saem por `@sinete/emissor/perfil`,
 * experimental (ADR 0016). Este módulo não importa nenhum pacote de documento.
 */

import type { IdentidadeIcp } from '@sinete/cert';
import type { Ambiente, Assinador, Logger, Relogio } from '@sinete/core';
import { ErroDeConfiguracao, loggerSilencioso, relogioDoSistema, tpAmbDoAmbiente } from '@sinete/core';
import type { CriarTransporteOpcoes, Transporte } from '@sinete/transport';
import { criarTransporte, hostsDoAmbiente, politicaDeHostsPermitidos } from '@sinete/transport';
import type { CertificadoAberto } from './certificado.ts';
import { abrirCertificado } from './certificado.ts';
import type { ContingenciaDoPerfil, ContingenciaOpcoes, MudancaContingencia } from './contingencia.ts';
import { criarContingencia } from './contingencia.ts';
import { impressoSemAutorizacao, loteNaFila, loteRecebido, respostaALembrar } from './cstat.ts';
import type { Desfecho, DesfechoDecidido, SituacaoPosterior, TipoDocumento } from './desfecho.ts';
import { destinoDosBytes } from './desfecho.ts';
import { ErroRecusaRepetida, ErroTransmissaoEmAndamento, ErroTravaPerdida } from './erros.ts';
import type { Evidencia, RecusaLida } from './recusa-pendente.ts';
import {
  comMarcas,
  evidenciaDestes,
  JANELA_DA_PROVA_MS,
  JANELA_RECUSA_PENDENTE_MS,
  lerRecusa,
  resumo,
  sequenciaDeRecusas,
} from './recusa-pendente.ts';
import type { EnvioDoPerfilOpcoes, EnvioOpcoes } from './sinal.ts';
import { conferirSinal, falhaSemResposta } from './sinal.ts';
import type { RegistroTransmissao, TransmissaoStore, Trava } from './store.ts';

/** O que o perfil recebe do emissor: certificado aberto, relógio e o transporte do certificado. */
export interface ContextoEmissor {
  readonly ambiente: Ambiente;
  readonly relogio: Relogio;
  readonly assinador: Assinador;
  /** Titular do certificado (CNPJ ou CPF, nome). */
  readonly titular: IdentidadeIcp;
  readonly logger: Logger | undefined;
  readonly timeoutMs: number | undefined;
  /** Transporte mTLS do certificado, criado na primeira chamada (no browser, `assinar` não chega a criá-lo). */
  transporte(): Transporte;
}

/** Documento montado e assinado. `id` é a chave de acesso, ou o Id da DPS na NFS-e. */
export interface DocumentoAssinado {
  readonly id: string;
  readonly xml: string;
}

/** `primeiro`: os bytes acabaram de ser gravados e nunca saíram. `retomada`: podem ter chegado à SEFAZ. */
export type ModoEnvio = 'primeiro' | 'retomada';

/**
 * O que muda de um documento para outro. `enviar` nunca monta: recebe os bytes gravados, espera o recibo quando houver,
 * resolve a duplicidade e o envio sem resposta pela consulta, e devolve o desfecho normalizado. Só lança o que não é
 * da SEFAZ nem da rede (configuração, política do transporte, bug).
 *
 * Experimental (`@sinete/emissor/perfil`, ADR 0016): ganchos novos mudam este tipo em versão minor.
 *
 * @experimental
 */
export interface PerfilDocumento<Entrada, Cliente, P = unknown, B = unknown> {
  readonly tipo: TipoDocumento;
  /** `cStat` de recusa que mantém os bytes gravados (duplicidade, lote em processamento), pela tabela do documento. */
  indefinido(cStat: string): boolean;
  /**
   * `cStat` de recusa do serviço, não da nota (serviço paralisado, erro não catalogado): não barra o reenvio dos mesmos
   * bytes (`EmissorOpcoes.recusaRepetida`). Sem a função, toda recusa descartada conta.
   */
  transitorio?(cStat: string): boolean;
  /**
   * O conteúdo que a barreira da recusa repetida compara: o XML assinado sem o que muda sozinho entre duas montagens da
   * mesma nota (data e hora de emissão e de saída, código numérico e dígito da chave, assinatura, grupo suplementar).
   * Sem a função, a barreira compara os bytes.
   */
  conteudoParaRecusa?(xml: string): string;
  /**
   * `cStat` de recusa que pode ser corrigida só no que `conteudoParaRecusa` tira (a data de emissão, a assinatura): para
   * ela a barreira compara os bytes, para não barrar a correção.
   */
  recusaPorCampoVolatil?(cStat: string): boolean;
  /** Contingência automática do documento (ADR 0013); sem ela, `EmissorOpcoes.contingencia.automatica` é recusada. */
  readonly contingencia?: ContingenciaDoPerfil<Entrada, ContextoEmissor>;
  criarCliente(contexto: ContextoEmissor): Cliente;
  /** Monta, valida e assina, sem rede. Entrada inválida lança `ErroDeValidacao`. */
  assinar(entrada: Entrada, contexto: ContextoEmissor): Promise<DocumentoAssinado>;
  /**
   * `opcoes.signal` é o da chamada do emissor. Depois do abort, o perfil não começa outra chamada à rede e devolve
   * `pendente` com `motivo: 'sem-resposta'` e o erro `cancelado` em `causa`.
   */
  enviar(cliente: Cliente, xml: string, modo: ModoEnvio, opcoes?: EnvioDoPerfilOpcoes): Promise<Desfecho<P, B>>;
  /** Consulta a SEFAZ pelo documento gravado, sem enviar. Sem ela, `descartar` lança `ErroDeConfiguracao`. */
  situacao?(cliente: Cliente, xml: string, opcoes?: EnvioOpcoes): Promise<SituacaoNaSefaz>;
  /**
   * O resultado do lote deste recibo, para o `descartar`: `nao-consta` só quando a SEFAZ julgou o lote e rejeitou o
   * documento. Sem ele, um lote sem resultado segura os bytes até a consulta da chave o achar.
   */
  recibo?(cliente: Cliente, nRec: string, xml: string, opcoes?: EnvioOpcoes): Promise<SituacaoNaSefaz>;
}

/**
 * Guarda o documento decidido (autorizado ou denegado) no sistema do integrador. Roda antes de a gravação ser apagada,
 * com a trava conferida; se lançar, os bytes ficam e a próxima retomada decide de novo. Precisa ser idempotente: depois
 * de uma queda entre guardar e apagar, roda outra vez com o mesmo documento. `trava` serve para o integrador conferir o
 * dono na mesma transação em que guarda.
 */
export type AoDecidir<P = unknown, B = unknown> = (
  registro: RegistroTransmissao,
  desfecho: DesfechoDecidido<P, B>,
  trava: Trava,
) => void | Promise<void>;

/**
 * O integrador já guardou o documento destes bytes? Consultado com a trava, quando há bytes gravados, antes de ir à
 * SEFAZ. Sim quando a transmissão caiu entre guardar o documento e apagar a gravação: a gravação é apagada e o desfecho
 * é `ja-guardado`. Sem o gancho, a consulta da chave decide de novo e o `aoDecidir` roda outra vez; o gancho evita a
 * volta à SEFAZ e o documento cancelado ou encerrado nesse meio tempo, que voltaria com `situacaoAtual`.
 */
export type JaGuardado = (registro: RegistroTransmissao) => boolean | Promise<boolean>;

/** Como o integrador guarda o documento: no emissor (padrão de todas as chamadas) ou em cada chamada. */
export interface GuardaOpcoes<P = unknown, B = unknown> {
  /** Guarda o documento decidido (veja `AoDecidir`). O da chamada vale sobre o do emissor. */
  readonly aoDecidir?: AoDecidir<P, B>;
  /** Veja `JaGuardado`. O da chamada vale sobre o do emissor. */
  readonly jaGuardado?: JaGuardado;
}

/**
 * Barreira contra reenviar a mesma nota recusada. A SEFAZ pode bloquear o emitente por até uma hora quando a mesma
 * nota volta com a mesma rejeição mais de 30 vezes (MOC 7.0 Anexo I, item 4.3.1, rejeição 656; limites
 * "parametrizáveis por ambiente autorizador"). Com o store que lembra recusas (`registrarRecusa` e `recusaRecente`), o
 * emissor conta as recusas definitivas iguais (o mesmo conteúdo com o mesmo `cStat`) e, quando a conta chega ao
 * `limite` dentro da janela, recusa com `ErroRecusaRepetida`, antes de gravar, a próxima emissão do mesmo documento
 * com o mesmo conteúdo. O conteúdo é o XML assinado sem o que muda sozinho a cada montagem
 * (`PerfilDocumento.conteudoParaRecusa`): quem remonta a nota a cada tentativa, com a hora de agora, também é contado;
 * a nota corrigida passa e recomeça a conta, porque o conteúdo muda. Abaixo do limite, a mesma nota vai de novo: a
 * causa pode ter sido resolvida fora dela (o cadastro do emitente na SEFAZ).
 */
export interface RecusaRepetidaOpcoes {
  /** Janela da conta, desde a primeira recusa da sequência, pelo relógio do banco. Padrão: 1 hora, a da regra. */
  readonly janelaMs?: number;
  /**
   * Recusas iguais dentro da janela a partir das quais a próxima é barrada. Padrão: 3 (a 4ª tentativa igual não sai),
   * bem abaixo das 30 da regra, com folga para quem reenvia depois de resolver a causa fora da nota.
   */
  readonly limite?: number;
}

export interface TravaOpcoes {
  /** Prazo da trava. Padrão: 10 minutos, com folga para envio, consulta, reenvio e recibo com o timeout de 60 s. */
  readonly prazoMs?: number;
  /** Renovação enquanto a transmissão roda. Padrão: um terço do prazo. `0` desliga (só para testes). */
  readonly renovarACadaMs?: number;
}

export interface EmissorOpcoes<P = unknown, B = unknown> extends GuardaOpcoes<P, B> {
  /** PFX do certificado A1 (e-CNPJ ou e-CPF), com `senha`. Os bytes não ficam guardados depois de abertos. */
  readonly pfx?: Uint8Array;
  readonly senha?: string;
  /** O certificado já aberto (`abrirCertificado`), no lugar de `pfx` e `senha`. */
  readonly certificado?: CertificadoAberto;
  readonly ambiente: Ambiente;
  /** Obrigatório: persistência dos bytes e trava entre processos. */
  readonly store: TransmissaoStore;
  readonly trava?: TravaOpcoes;
  /**
   * O documento que a consulta acha já cancelado ou encerrado fora deste fluxo (`situacaoAtual`): `guardar` (padrão)
   * devolve `autorizado` com a situação e o entrega ao `aoDecidir`; `divergente` devolve `divergente` com a situação e o
   * `proc`, e os bytes ficam, para quem não quer guardar como ativo um documento que a SEFAZ já cancelou.
   */
  readonly situacaoPosterior?: 'guardar' | 'divergente';
  /**
   * Barreira contra reenviar os mesmos bytes recusados (veja `RecusaRepetidaOpcoes`). Ligada por padrão quando o
   * `store` implementa `registrarRecusa` e `recusaRecente`; `false` desliga a
   * barreira, e a conta das rejeições que deixam os bytes gravados continua, para a retomada espaçar e avisar. Sem esses
   * métodos no store, não há barreira (o store em memória os tem; num store SQL, são opcionais).
   */
  readonly recusaRepetida?: false | RecusaRepetidaOpcoes;
  /**
   * Contingência automática (ADR 0013), desligada por padrão: com `automatica: true`, depois de `limiteFalhas` falhas
   * do autorizador normal na janela e a consulta de status sem 107, as notas novas saem em contingência (NF-e na SVC da
   * UF, NFC-e off-line) até a sonda ver o autorizador em operação. Bytes já gravados nunca mudam de tipo de emissão.
   * Só no emissor de NF-e e NFC-e.
   */
  readonly contingencia?: ContingenciaOpcoes;
  /** Avisa a entrada e a saída da contingência automática (log, alerta, tela do caixa). Se lançar, a emissão segue. */
  readonly aoMudarContingencia?: (mudanca: MudancaContingencia) => void | Promise<void>;
  /** Relógio de emissão; padrão o do sistema. */
  readonly relogio?: Relogio;
  readonly logger?: Logger;
  /** Prazo por requisição. Padrão: o do transporte (60 s). */
  readonly timeoutMs?: number;
  /**
   * Cria o transporte a partir das opções padrão (identidade do PFX, allowlist dos hosts do ambiente, `tpAmb` do
   * corpo). Padrão: `criarTransporte` do `@sinete/transport`. Serve para somar uma AC de teste ou apontar para o
   * `@sinete/sefaz-sim`.
   */
  readonly transporte?: (padrao: CriarTransporteOpcoes) => Transporte;
}

/** Opções de `retomar`. `signal` segue o contrato de `emitir`. */
export interface RetomarOpcoes<P = unknown, B = unknown> extends GuardaOpcoes<P, B>, EnvioOpcoes {
  /**
   * Só retoma se os bytes gravados forem desta gravação (`RegistroTransmissao.gravacao`), conferida já com a trava;
   * senão, `undefined` sem enviar nada. A retomada automática usa para não enviar uma gravação que ela não selecionou.
   */
  readonly gravacao?: string;
}

/**
 * Opções de `emitir`. `signal` cancela a transmissão: antes de os bytes serem gravados, `emitir` lança o
 * `ErroTransporte` com `code: 'cancelado'` e nada fica gravado; depois, a requisição em curso é cancelada, os bytes
 * ficam, e o desfecho é `pendente` com `motivo: 'sem-resposta'` (o erro `cancelado` em `causa`), para `retomar`. A
 * trava é solta no fim da chamada nos dois casos.
 */
export interface EmitirOpcoes<P = unknown, B = unknown> extends GuardaOpcoes<P, B>, EnvioOpcoes {
  /** Dados do integrador gravados com os bytes (`RegistroTransmissao.meta`). Ignorado se já havia bytes gravados. */
  readonly meta?: Readonly<Record<string, unknown>>;
  /**
   * Envia mesmo que os mesmos bytes tenham sido recusados dentro da janela (`EmissorOpcoes.recusaRepetida`). Para
   * depois de resolver fora da nota a causa da recusa, como o cadastro do emitente na SEFAZ (203, 230).
   */
  readonly reenviarRecusado?: boolean;
}

/** O que `preparar` devolve: a entrada e os dados do integrador gravados com os bytes (vale sobre `EmitirOpcoes.meta`). */
export interface EntradaPreparada<Entrada> {
  readonly entrada: Entrada;
  readonly meta?: Readonly<Record<string, unknown>>;
}

/**
 * Prepara a entrada só quando for montar: chamada com a trava, e só sem bytes gravados. Serve para conferir que o
 * documento ainda pode ser emitido e para ler do banco o que vai na montagem, sem esse trabalho (ou essa recusa) numa
 * retomada, que ignora a entrada.
 */
export type PrepararEntrada<Entrada> = () => Promise<EntradaPreparada<Entrada>>;

/** O que a SEFAZ diz da chave gravada, para o `descartar`. */
export interface SituacaoNaSefaz {
  /** `indefinida`: a consulta respondeu, mas não diz se o documento está lá. */
  readonly situacao: 'consta' | 'nao-consta' | 'indefinida';
  readonly cStat?: string;
  readonly xMotivo?: string;
}

export interface DescartarOpcoes extends EnvioOpcoes {
  /** Só descarta esta gravação (`registro.gravacao`): se os bytes mudaram, devolve `undefined`. */
  readonly gravacao?: string;
  /**
   * Descarta também o documento impresso antes da autorização (NFC-e e MDF-e off-line, formulário de segurança, EPEC). O
   * papel com aquela chave já está com alguém: só para o documento que a SEFAZ rejeitou e que vai ser refeito com o
   * mesmo número. As outras conferências continuam valendo. Padrão: `false`, e o descarte devolve `impresso`.
   */
  readonly mesmoImpresso?: boolean;
}

/**
 * Resultado do `descartar`. Em `descartado` os bytes saíram e o número está livre; `registro` é o que saiu, para quem
 * quer guardar uma cópia. Em `mantido` nada mudou:
 *
 * - `impresso`: o documento foi impresso em contingência e já pode estar com o cliente ou com a carga. Ele precisa ser
 *   transmitido: chame `retomar`. Para refazer o que a SEFAZ rejeitou, passe `mesmoImpresso: true`.
 * - `consta`: a SEFAZ tem o documento. Chame `retomar`, que guarda o que existe.
 * - `consulta-indefinida`: a resposta não diz se ele está lá (serviço parado, consumo indevido).
 * - `ultima-resposta`: a consulta não acha o documento, mas uma resposta ao envio destes bytes, em `cStat`, disse que a
 *   SEFAZ o tem (duplicidade) ou o recebeu num lote sem resultado, e nem a consulta do recibo encerrou o lote. O tempo
 *   não libera. Chame `retomar`.
 * - `sem-rejeicao`: a consulta não acha o documento, mas o store não lembra nenhuma rejeição da SEFAZ a estes bytes: o
 *   envio pode ter chegado sem ninguém saber da resposta. Chame `retomar`, que envia de novo, e a resposta decide.
 * - `sem-resposta`: a consulta falhou; o erro está em `causa`.
 * - `recente`: há um envio em curso, ou o último (feito à mão ou pela retomada), a gravação ou outro `descartar` tem
 *   menos de 5 minutos, e a consulta ainda pode não mostrar um documento recém-gravado. Tente depois.
 *
 * `oQueFazer` diz o passo seguinte, em texto para a tela. `motivo` pode ganhar casos em versão minor (ADR 0016): em todos, os bytes ficaram.
 */
export type ResultadoDescarte =
  | { readonly tipo: 'descartado'; readonly registro: RegistroTransmissao }
  | {
      readonly tipo: 'mantido';
      readonly motivo:
        | 'impresso'
        | 'consta'
        | 'consulta-indefinida'
        | 'ultima-resposta'
        | 'sem-rejeicao'
        | 'sem-resposta'
        | 'recente';
      readonly id: string;
      /** O que fazer antes de descartar, em português. O texto pode mudar em qualquer versão: decida pelo `motivo`. */
      readonly oQueFazer: string;
      readonly cStat?: string;
      readonly xMotivo?: string;
      readonly causa?: unknown;
    };

type MotivoMantido = Extract<ResultadoDescarte, { tipo: 'mantido' }>['motivo'];
const O_QUE_FAZER: Readonly<Record<MotivoMantido, string>> = {
  impresso:
    'O documento já foi impresso em contingência e precisa ser transmitido: retome. Se a SEFAZ o rejeitou e ele vai ser refeito com o mesmo número, descarte com mesmoImpresso: true.',
  consta: 'A SEFAZ tem o documento: retome, para guardar o que existe.',
  'consulta-indefinida': 'A consulta não disse se a SEFAZ tem o documento: tente de novo mais tarde.',
  'ultima-resposta':
    'A SEFAZ já respondeu que tem o documento: retome. Se a resposta for a mesma, confira a chave no portal da SEFAZ. O XML fica guardado.',
  'sem-rejeicao': 'Nenhuma rejeição da SEFAZ a este XML está registrada, e o envio pode ter chegado: retome antes.',
  'sem-resposta': 'A consulta não teve resposta: tente de novo mais tarde.',
  recente: 'Há um envio em curso ou feito há pouco: espere 5 minutos e tente de novo.',
};
const LOTE_SEM_RESULTADO =
  'A SEFAZ recebeu o documento num lote e ainda não há o resultado: retome, ou tente descartar de novo mais tarde. Se continuar assim, confira a chave no portal da SEFAZ. O XML fica guardado.';
/** Os bytes ficaram, e por quê. */
const mantido = (
  motivo: MotivoMantido,
  id: string,
  resto: { cStat?: string; xMotivo?: string; causa?: unknown } = {},
): ResultadoDescarte => ({
  tipo: 'mantido',
  motivo,
  id,
  oQueFazer: motivo === 'ultima-resposta' && loteNaFila(resto.cStat ?? '') ? LOTE_SEM_RESULTADO : O_QUE_FAZER[motivo],
  ...resto,
});

/** O emissor que descarta os bytes presos. Fora de `Emissor` para não obrigar quem implementa a interface. */
export interface EmissorComDescarte {
  /**
   * Descarta os bytes gravados de `ref`, para liberar o número de um documento que a SEFAZ nunca vai aceitar (o 999 que
   * se repete por causa da própria nota, por exemplo). Pega a trava, consulta a SEFAZ e só apaga se ela disser que o
   * documento **não consta**. `undefined` se não há nada gravado. Não roda sozinho: quem decide é uma pessoa.
   *
   * O documento impresso em contingência fica, a não ser com `mesmoImpresso: true`. `ErroTravaPerdida` se
   * a trava venceu durante a consulta, `ErroDeConfiguracao` se o store não tem `travarParado`, `registrarRecusa` e
   * `recusaRecente`.
   */
  descartar(ref: string, opcoes?: DescartarOpcoes): Promise<ResultadoDescarte | undefined>;
}

export interface Emissor<Entrada, Cliente, P = unknown, B = unknown> {
  readonly tipo: TipoDocumento;
  readonly titular: IdentidadeIcp;
  /**
   * Transmite o documento `ref` (o id dele no sistema do integrador). Com bytes já gravados para `ref`, retoma com eles
   * e ignora `entrada`: o documento nunca é montado de novo. Sem bytes, monta, valida, assina, grava e envia. `entrada`
   * pode ser a própria entrada ou `preparar` (veja `PrepararEntrada`), chamada só quando for montar.
   * `ErroTransmissaoEmAndamento` se outro processo tem a trava; `ErroDeValidacao` se a entrada não passa, antes de
   * gravar; `ErroTravaPerdida` se a trava venceu antes de guardar o desfecho (os bytes ficam para quem assumiu);
   * `ErroDeConfiguracao` sem `aoDecidir` no emissor nem na chamada; o `ErroTransporte` `cancelado` se `opcoes.signal`
   * disparar antes de os bytes serem gravados (veja `EmitirOpcoes`).
   */
  emitir(
    ref: string,
    entrada: Entrada | PrepararEntrada<Entrada>,
    opcoes?: EmitirOpcoes<P, B>,
  ): Promise<Desfecho<P, B>>;
  /** Monta, valida e assina, sem gravar nem enviar. Não precisa de rede (roda no browser). */
  assinar(entrada: Entrada): Promise<DocumentoAssinado>;
  /**
   * Retoma pelos bytes gravados de `ref`; `undefined` se não há nada gravado (ou, com `opcoes.gravacao`, se a
   * gravação é outra). Nunca monta. Com `opcoes.signal` já disparado antes do envio, lança o `cancelado` e nada muda;
   * disparado durante o envio, devolve `pendente` (veja `EmitirOpcoes`).
   */
  retomar(ref: string, opcoes?: RetomarOpcoes<P, B>): Promise<Desfecho<P, B> | undefined>;
  /** Cliente completo do documento, com o mesmo transporte e signer. Criado no primeiro uso. */
  readonly cliente: Cliente;
  /** Fecha o transporte (conexões keep-alive). */
  fechar(): Promise<void>;
}

const PRAZO_PADRAO_MS = 10 * 60 * 1000;
/** Tempo que a consulta tem para mostrar um documento recém-gravado, antes de o `descartar` confiar no "não consta". */
const ESPERA_DO_DESCARTE_MS = 5 * 60 * 1000;
/** MOC 7.0 Anexo I, item 4.3.1: bloqueio de até 1 hora (critério de referência, parametrizável pela UF). */
const JANELA_RECUSA_PADRAO_MS = 60 * 60 * 1000;
const LIMITE_RECUSA_PADRAO = 3;

/**
 * O que a barreira lembra de uma recusa: o resumo do conteúdo (sem o que muda a cada montagem), ou o dos bytes quando a
 * recusa pode ser corrigida justamente num desses campos.
 */
function resumoParaRecusa(
  perfil: { conteudoParaRecusa?(xml: string): string; recusaPorCampoVolatil?(cStat: string): boolean },
  xml: string,
  cStat: string,
): Promise<string> {
  if (perfil.recusaPorCampoVolatil?.(cStat) === true) return resumo(xml);
  return resumo(perfil.conteudoParaRecusa?.(xml) ?? xml);
}

/** Onde está o texto dos métodos do store, no guia que vai no pacote. */
const GUIA_DO_STORE = 'docs/guia/como-fazer/store-sql.md';

/** A prova que o store já tinha destes bytes antes de um lote recebido nesta chamada. */
interface LembradaAntes {
  readonly prova: Evidencia | undefined;
}

const semProva = ({ evidencia: _, ...r }: RecusaLida, prova: Evidencia | undefined): RecusaLida =>
  prova === undefined ? r : { ...r, evidencia: prova };

type StoreComRecusas = TransmissaoStore & Required<Pick<TransmissaoStore, 'registrarRecusa' | 'recusaRecente'>>;

/** Janela e limite da barreira de recusa repetida, ou `undefined` sem barreira (desligada ou store sem os métodos). */
function barreiraDaRecusa(
  opcoes: EmissorOpcoes<never, never>,
): { readonly janelaMs: number; readonly limite: number } | undefined {
  const s = opcoes.store;
  const temRegistrar = typeof s.registrarRecusa === 'function';
  if (temRegistrar !== (typeof s.recusaRecente === 'function')) {
    const falta = temRegistrar ? 'recusaRecente' : 'registrarRecusa';
    throw new ErroDeConfiguracao(
      `o store implementa registrarRecusa e recusaRecente juntos, ou nenhum dos dois: falta ${falta}. O código está em ${GUIA_DO_STORE}`,
      { detalhes: { faltam: [falta] } },
    );
  }
  if (opcoes.recusaRepetida === false || !temRegistrar) return undefined;
  const janelaMs = opcoes.recusaRepetida?.janelaMs ?? JANELA_RECUSA_PADRAO_MS;
  if (!Number.isFinite(janelaMs) || janelaMs <= 0)
    throw new ErroDeConfiguracao(`janela da recusa repetida inválida: ${janelaMs}`);
  const limite = opcoes.recusaRepetida?.limite ?? LIMITE_RECUSA_PADRAO;
  if (!Number.isInteger(limite) || limite < 1)
    throw new ErroDeConfiguracao(`limite da recusa repetida inválido: ${limite}`);
  return { janelaMs, limite };
}

function conferirOpcoes(opcoes: EmissorOpcoes<never, never>): { prazoMs: number; renovarACadaMs: number } {
  const s = opcoes.store as Partial<TransmissaoStore> | undefined;
  if (s === undefined || typeof s.travar !== 'function' || typeof s.gravar !== 'function') {
    throw new ErroDeConfiguracao(
      'store é obrigatório: os bytes assinados são gravados antes do envio (TransmissaoStore)',
    );
  }
  if (opcoes.aoDecidir !== undefined && typeof opcoes.aoDecidir !== 'function') {
    throw new ErroDeConfiguracao('aoDecidir precisa ser uma função');
  }
  const comPfx = opcoes.pfx !== undefined || opcoes.senha !== undefined;
  if (comPfx === (opcoes.certificado !== undefined)) {
    throw new ErroDeConfiguracao('informe o certificado aberto ou o pfx com a senha, um dos dois');
  }
  if (comPfx && (opcoes.pfx === undefined || opcoes.senha === undefined)) {
    throw new ErroDeConfiguracao('o pfx vai com a senha');
  }
  const prazoMs = opcoes.trava?.prazoMs ?? PRAZO_PADRAO_MS;
  if (!Number.isFinite(prazoMs) || prazoMs <= 0) throw new ErroDeConfiguracao(`prazo da trava inválido: ${prazoMs}`);
  const renovarACadaMs = opcoes.trava?.renovarACadaMs ?? Math.floor(prazoMs / 3);
  if (!Number.isFinite(renovarACadaMs) || renovarACadaMs < 0 || renovarACadaMs >= prazoMs) {
    throw new ErroDeConfiguracao(`renovação da trava inválida: ${renovarACadaMs} (precisa ficar entre 0 e o prazo)`);
  }
  return { prazoMs, renovarACadaMs };
}

/** O autorizado com `situacaoAtual`, como divergente (opção `situacaoPosterior: 'divergente'`). */
function comoDivergente<P, B>(d: Desfecho<P, B>): Desfecho<P, B> {
  if (d.tipo !== 'autorizado' || d.situacaoAtual === undefined) return d;
  const situacao: SituacaoPosterior = d.situacaoAtual;
  return {
    documento: d.documento,
    tipo: 'divergente',
    id: d.id,
    xMotivo: `a SEFAZ autorizou estes bytes, mas o documento já está ${situacao} fora deste fluxo`,
    situacaoAtual: situacao,
    proc: d.proc,
    bruto: d.bruto,
  };
}

/**
 * Abre o PFX (ou usa o certificado aberto) e devolve o emissor. Nada vai à rede até a primeira operação que precisa
 * dela; o certificado fora da validade é recusado aqui (`ErroCertificado`).
 *
 * Experimental (`@sinete/emissor/perfil`, ADR 0016).
 *
 * @experimental
 */
export async function criarEmissor<Entrada, Cliente, P, B>(
  perfil: PerfilDocumento<Entrada, Cliente, P, B>,
  opcoes: EmissorOpcoes<P, B>,
): Promise<Emissor<Entrada, Cliente, P, B> & EmissorComDescarte> {
  const { prazoMs, renovarACadaMs } = conferirOpcoes(opcoes as EmissorOpcoes<never, never>);
  const barreira = barreiraDaRecusa(opcoes as EmissorOpcoes<never, never>);
  const { store, ambiente } = opcoes;
  // Sem a barreira (`recusaRepetida: false`), a memória continua: a retomada espaça e avisa por ela.
  const recusas = typeof store.registrarRecusa === 'function' ? (store as StoreComRecusas) : undefined;
  const clock = opcoes.relogio ?? relogioDoSistema;
  const logger = opcoes.logger ?? loggerSilencioso;
  const contingencia = criarContingencia<Entrada, ContextoEmissor>({
    opcoes: opcoes.contingencia,
    perfil: perfil.contingencia,
    tipo: perfil.tipo,
    ambiente,
    store,
    clock,
    logger,
    aoMudar: opcoes.aoMudarContingencia,
  });
  const cert: CertificadoAberto =
    opcoes.certificado ??
    (await abrirCertificado({ pfx: opcoes.pfx as Uint8Array, senha: opcoes.senha as string }, { relogio: clock }));
  const { assinador: signer } = cert;
  let transport: Transporte | undefined;
  let client: Cliente | undefined;

  const ctx: ContextoEmissor = {
    ambiente,
    relogio: clock,
    assinador: signer,
    titular: cert.titular,
    logger: opcoes.logger,
    timeoutMs: opcoes.timeoutMs,
    transporte(): Transporte {
      if (transport !== undefined) return transport;
      const padrao: CriarTransporteOpcoes = {
        identidade: cert.identidade,
        politica: politicaDeHostsPermitidos({ hosts: hostsDoAmbiente(ambiente), tpAmb: tpAmbDoAmbiente(ambiente) }),
        ...(opcoes.timeoutMs === undefined ? {} : { timeoutMs: opcoes.timeoutMs }),
        ...(opcoes.logger === undefined ? {} : { logger: opcoes.logger }),
      };
      transport = (opcoes.transporte ?? criarTransporte)(padrao);
      return transport;
    },
  };

  const cliente = (): Cliente => {
    client ??= perfil.criarCliente(ctx);
    return client;
  };

  /** Renova a trava enquanto a transmissão roda; a perda é conferida antes de guardar o desfecho. */
  function renovando(trava: Trava): () => void {
    if (renovarACadaMs === 0) return (): void => {};
    const t = setInterval(() => {
      store.renovar(trava, prazoMs).catch((e: unknown) => {
        // Falha pontual do banco: a próxima renovação tenta de novo, e a conferência antes de guardar decide.
        logger.warn('emissor: renovação da trava falhou', { tipo: trava.tipo, erro: String(e) });
      });
    }, renovarACadaMs);
    (t as unknown as { unref?: () => void }).unref?.();
    return (): void => clearInterval(t);
  }

  /** Guarda a notícia do lote antes da espera do recibo, com a rejeição anterior destes bytes, que segue na conta. */
  async function lembrarLote(registro: RegistroTransmissao, nRec: string): Promise<LembradaAntes | undefined> {
    if (recusas === undefined) return undefined;
    try {
      const digest = await resumo(registro.xml);
      const lida = await sequenciaDeRecusas(store, registro, JANELA_DA_PROVA_MS);
      const destes = lida?.digest === digest ? lida : undefined;
      const lote = loteRecebido(nRec);
      const { cStat, xMotivo } = destes ?? lote;
      const recusa = comMarcas(lida, { digest, cStat, xMotivo }, lote);
      await recusas.registrarRecusa(perfil.tipo, registro.ref, recusa, JANELA_RECUSA_PENDENTE_MS);
      return { prova: destes?.evidencia };
    } catch (e) {
      logger.warn('emissor: registrar o lote recebido falhou', { tipo: perfil.tipo, erro: String(e) });
      return undefined;
    }
  }

  /** O veredito dos lotes sem resultado, pelo recibo. `nao-consta` só com todos julgados e o documento rejeitado. */
  async function situacaoDosLotes(
    { cStat, recibos }: Evidencia,
    xml: string,
    signal: AbortSignal | undefined,
  ): Promise<SituacaoNaSefaz | undefined> {
    if (!loteNaFila(cStat) || recibos === undefined || perfil.recibo === undefined) return undefined;
    let ultimo: SituacaoNaSefaz | undefined;
    for (const nRec of recibos) {
      try {
        ultimo = await perfil.recibo(cliente(), nRec, xml, signal === undefined ? undefined : { signal });
      } catch (e) {
        if (falhaSemResposta(e, signal) === undefined) throw e;
        return undefined;
      }
      if (ultimo.situacao !== 'nao-consta') return ultimo;
    }
    return ultimo;
  }

  async function aplicar(
    trava: Trava,
    registro: RegistroTransmissao,
    d: Desfecho<P, B>,
    aoDecidir: AoDecidir<P, B>,
    antesDoLote?: LembradaAntes,
  ): Promise<void> {
    switch (destinoDosBytes(d, perfil.indefinido)) {
      case 'concluir':
        // Fencing: só quem ainda tem a trava guarda o desfecho.
        if (!(await store.renovar(trava, prazoMs))) {
          throw new ErroTravaPerdida('a trava venceu antes de guardar o desfecho; outro processo pode ter assumido');
        }
        if (d.tipo !== 'ja-guardado') await aoDecidir(registro, d as DesfechoDecidido<P, B>, trava);
        await store.concluir(trava);
        return;
      case 'descartar':
        await store.descartar(trava);
        if (
          recusas !== undefined &&
          barreira !== undefined &&
          d.tipo === 'recusado' &&
          perfil.transitorio?.(d.cStat) !== true
        ) {
          // A lembrança só evita um reenvio inútil: se o banco falhar aqui, o desfecho vale e a SEFAZ continua a juíza.
          try {
            const digest = await resumoParaRecusa(perfil, registro.xml, d.cStat);
            await recusas.registrarRecusa(
              perfil.tipo,
              registro.ref,
              { digest, cStat: d.cStat, xMotivo: d.xMotivo },
              barreira.janelaMs,
            );
          } catch (e) {
            logger.warn('emissor: registrar a recusa falhou', { tipo: perfil.tipo, erro: String(e) });
          }
        }
        return;
      case 'manter':
        // Os bytes ficam, mas quem perdeu a trava não responde pela transmissão: quem assumiu a retoma e decide. Se a
        // conferência falha no banco, nada foi gravado e o desfecho vale.
        if (
          !(await store.renovar(trava, prazoMs).catch((e: unknown) => {
            logger.warn('emissor: conferir a trava falhou', { tipo: trava.tipo, erro: String(e) });
            return true;
          }))
        ) {
          throw new ErroTravaPerdida('a trava venceu durante a transmissão; outro processo pode ter assumido', {
            detalhes: { desfecho: d.tipo },
          });
        }
        if (recusas !== undefined) {
          const recusa = respostaALembrar(perfil.tipo, d);
          if (recusa === undefined) return;
          // Como acima, a falha do banco aqui não muda o desfecho.
          try {
            const { prova, ...rejeicao } = recusa;
            const r = { digest: await resumo(registro.xml), ...rejeicao };
            const lida = await sequenciaDeRecusas(store, registro, JANELA_DA_PROVA_MS);
            // O lote gravado no meio desta chamada não é prova anterior: o desfecho já diz o que se soube dele.
            const anterior = antesDoLote === undefined || lida === undefined ? lida : semProva(lida, antesDoLote.prova);
            await recusas.registrarRecusa(
              perfil.tipo,
              registro.ref,
              comMarcas(anterior, r, prova),
              JANELA_RECUSA_PENDENTE_MS,
            );
          } catch (e) {
            logger.warn('emissor: registrar a recusa falhou', { tipo: perfil.tipo, erro: String(e) });
          }
        }
        return;
    }
  }

  /** A guarda da chamada, sobre a do emissor; sem `aoDecidir` em nenhuma, recusa antes de travar. */
  function guardaDe(o: GuardaOpcoes<P, B> | undefined): { aoDecidir: AoDecidir<P, B>; jaGuardado?: JaGuardado } {
    const aoDecidir = o?.aoDecidir ?? opcoes.aoDecidir;
    if (typeof aoDecidir !== 'function') {
      throw new ErroDeConfiguracao('aoDecidir é obrigatório, no emissor ou na chamada: guarda o documento decidido');
    }
    const jaGuardado = o?.jaGuardado ?? opcoes.jaGuardado;
    return jaGuardado === undefined ? { aoDecidir } : { aoDecidir, jaGuardado };
  }

  /** NFC-e off-line com o autorizador fora: os bytes ficam gravados, sem envio, para a retomada (ADR 0013). */
  async function emContingencia(
    trava: Trava,
    registro: RegistroTransmissao,
    aoDecidir: AoDecidir<P, B>,
  ): Promise<Desfecho<P, B>> {
    const d: Desfecho<P, B> = {
      documento: perfil.tipo,
      tipo: 'pendente',
      id: registro.id,
      motivo: 'contingencia',
      xMotivo: 'emitida em contingência off-line; a retomada transmite quando o autorizador voltar',
    };
    await aplicar(trava, registro, d, aoDecidir);
    return d;
  }

  async function descartar(ref: string, o?: DescartarOpcoes): Promise<ResultadoDescarte | undefined> {
    if (perfil.situacao === undefined) {
      throw new ErroDeConfiguracao(`descartar: o emissor de ${perfil.tipo} não sabe consultar o documento gravado`);
    }
    conferirSinal(o?.signal, 'descartar');
    if (store.travarParado === undefined || recusas === undefined) {
      const faltam = (['travarParado', 'registrarRecusa', 'recusaRecente'] as const).filter(
        (m) => typeof store[m] !== 'function',
      );
      throw new ErroDeConfiguracao(
        `descartar: falta no store ${faltam.join(', ')}. Sem isso, não há como saber se houve um envio agora há pouco ou se a SEFAZ já disse que tem o documento. O código está em ${GUIA_DO_STORE}`,
        { detalhes: { faltam } },
      );
    }
    const gravado = await store.ler(perfil.tipo, ref);
    if (gravado === undefined || (o?.gravacao !== undefined && gravado.gravacao !== o.gravacao)) return undefined;
    // Na nota off-line ainda não transmitida, "não consta" é o esperado: a consulta não serve para apagar.
    if (o?.mesmoImpresso !== true && impressoSemAutorizacao(perfil.tipo, gravado.id)) {
      return mantido('impresso', gravado.id);
    }
    // Num comando só com a trava: separadas, um envio inteiro cabe entre a conferência e ela. A que não pega não conta
    // como atividade, então quem insiste não empurra a própria espera.
    const trava = await store.travarParado(perfil.tipo, ref, prazoMs, ESPERA_DO_DESCARTE_MS);
    if (trava === undefined) return mantido('recente', gravado.id);
    const parar = renovando(trava);
    try {
      const registro = await store.ler(perfil.tipo, ref);
      if (registro === undefined || registro.gravacao !== gravado.gravacao) return undefined;
      const { id } = registro;
      let s: SituacaoNaSefaz;
      try {
        s = await perfil.situacao(cliente(), registro.xml, o?.signal === undefined ? undefined : { signal: o.signal });
      } catch (e) {
        const falha = falhaSemResposta(e, o?.signal);
        if (falha === undefined) throw e;
        return mantido('sem-resposta', id, { causa: falha });
      }
      const resposta = {
        ...(s.cStat === undefined ? {} : { cStat: s.cStat }),
        ...(s.xMotivo === undefined ? {} : { xMotivo: s.xMotivo }),
      };
      if (s.situacao !== 'nao-consta') {
        return mantido(s.situacao === 'consta' ? 'consta' : 'consulta-indefinida', id, resposta);
      }
      // A SEFAZ já disse que tem este documento, ou que o tem na fila: o "não consta" de agora não desmente.
      const ultima = await lerRecusa(recusas, perfil.tipo, ref, JANELA_DA_PROVA_MS);
      const digest = await resumo(registro.xml);
      // Sem memória destes bytes (queda antes de guardar a resposta, tabela limpa, só envios sem resposta), nada prova
      // que a SEFAZ os julgou: na dúvida, o XML fica.
      if (ultima?.digest !== digest) return mantido('sem-rejeicao', id, resposta);
      const visto = evidenciaDestes(ultima, digest);
      if (visto !== undefined) {
        const doLote = await situacaoDosLotes(visto, registro.xml, o?.signal);
        if (doLote?.situacao === 'consta') {
          const { situacao: _, ...r } = doLote;
          return mantido('consta', id, r);
        }
        if (doLote?.situacao !== 'nao-consta') {
          const { cStat } = visto;
          return mantido('ultima-resposta', id, {
            cStat,
            ...(ultima.cStat === cStat ? { xMotivo: ultima.xMotivo } : {}),
          });
        }
      }
      if (!(await store.renovar(trava, prazoMs))) {
        throw new ErroTravaPerdida('a trava venceu durante a consulta; outro processo pode ter assumido');
      }
      await store.descartar(trava);
      return { tipo: 'descartado', registro };
    } finally {
      parar();
      await store.soltar(trava).catch((e: unknown) => {
        logger.warn('emissor: soltar a trava falhou', { tipo: trava.tipo, erro: String(e) });
      });
    }
  }

  async function transmitir(
    ref: string,
    fonte:
      | { readonly entrada: Entrada | PrepararEntrada<Entrada>; readonly meta: Readonly<Record<string, unknown>> }
      | undefined,
    guarda: { aoDecidir: AoDecidir<P, B>; jaGuardado?: JaGuardado },
    gravacao?: string,
    reenviarRecusado = false,
    signal?: AbortSignal,
  ): Promise<Desfecho<P, B> | undefined> {
    const onde = fonte === undefined ? 'retomar' : 'emitir';
    conferirSinal(signal, onde);
    const trava = await store.travar(perfil.tipo, ref, prazoMs);
    if (trava === undefined) {
      throw new ErroTransmissaoEmAndamento('transmissão em andamento para este documento', {
        detalhes: { tipo: perfil.tipo },
      });
    }
    const parar = renovando(trava);
    try {
      let registro = await store.ler(perfil.tipo, ref);
      if (gravacao !== undefined && registro?.gravacao !== gravacao) return undefined;
      let modo: ModoEnvio = 'retomada';
      if (registro === undefined) {
        if (fonte === undefined) return undefined;
        conferirSinal(signal, onde);
        let { entrada } = fonte;
        let { meta } = fonte;
        if (typeof entrada === 'function') {
          const p = await (entrada as PrepararEntrada<Entrada>)();
          entrada = p.entrada;
          meta = p.meta ?? meta;
        }
        let offline = false;
        if (contingencia !== undefined) {
          // A contingência entra só aqui, na montagem de uma nota nova; bytes gravados nunca mudam (ADR 0013).
          const c = await contingencia.naMontagem(entrada as Entrada, ctx, signal);
          entrada = c.entrada;
          offline = c.offline;
        }
        const a = await perfil.assinar(entrada as Entrada, ctx);
        if (recusas !== undefined && barreira !== undefined && !reenviarRecusado) {
          const r = await lerRecusa(recusas, perfil.tipo, ref, barreira.janelaMs);
          if (
            r !== undefined &&
            r.vezes >= barreira.limite &&
            r.digest === (await resumoParaRecusa(perfil, a.xml, r.cStat))
          ) {
            throw new ErroRecusaRepetida(
              `a SEFAZ recusou esta mesma nota ${r.vezes} vezes desde ${r.primeiraEm.toISOString()} (${r.cStat}: ${r.xMotivo}); corrija a nota antes de reenviar`,
              {
                detalhes: {
                  tipo: perfil.tipo,
                  cStat: r.cStat,
                  xMotivo: r.xMotivo,
                  recusadaEm: r.recusadaEm.toISOString(),
                  primeiraEm: r.primeiraEm.toISOString(),
                  vezes: r.vezes,
                  limite: barreira.limite,
                  janelaMs: barreira.janelaMs,
                },
              },
            );
          }
        }
        // Último ponto em que o abort não deixa rastro: depois de gravar, ele vira envio sem resposta.
        conferirSinal(signal, onde);
        registro = await store.gravar(trava, { xml: a.xml, id: a.id, meta });
        modo = 'primeiro';
        if (offline) return await emContingencia(trava, registro, guarda.aoDecidir);
      } else {
        // Bytes de antes desta chamada: abortada antes de enviar, nada muda.
        conferirSinal(signal, onde);
        if (guarda.jaGuardado !== undefined && (await guarda.jaGuardado(registro))) {
          // Abortado durante o gancho: nada muda, nem a gravação sai (contrato de antes do envio).
          conferirSinal(signal, onde);
          const d: Desfecho<P, B> = { documento: perfil.tipo, tipo: 'ja-guardado', id: registro.id };
          await aplicar(trava, registro, d, guarda.aoDecidir);
          return d;
        }
        if (contingencia !== undefined && (await contingencia.seguraOffline(registro.xml, ctx, signal))) {
          conferirSinal(signal, onde);
          return await emContingencia(trava, registro, guarda.aoDecidir);
        }
        // Os ganchos acima esperam o banco e o integrador: abortado neles, o envio não começa.
        conferirSinal(signal, onde);
      }
      const bytes = registro;
      let antesDoLote: LembradaAntes | undefined;
      let d = await perfil.enviar(cliente(), bytes.xml, modo, {
        ...(signal === undefined ? {} : { signal }),
        aoReceberLote: async (nRec: string) => {
          const antes = await lembrarLote(bytes, nRec);
          antesDoLote ??= antes;
        },
      });
      // O abort do chamador não é falha do autorizador: não conta para a contingência automática.
      if (!(signal?.aborted === true && d.tipo === 'pendente' && d.motivo === 'sem-resposta')) {
        await contingencia?.depoisDoEnvio(registro.xml, d as Desfecho, ctx, signal);
      }
      if (opcoes.situacaoPosterior === 'divergente') d = comoDivergente(d);
      await aplicar(trava, registro, d, guarda.aoDecidir, antesDoLote);
      return d;
    } finally {
      parar();
      try {
        await store.soltar(trava);
      } catch (e) {
        // A trava vence sozinha no prazo; o erro que importa é o da transmissão.
        logger.warn('emissor: soltar a trava falhou', { tipo: trava.tipo, erro: String(e) });
      }
    }
  }

  return {
    tipo: perfil.tipo,
    titular: cert.titular,
    async emitir(
      ref: string,
      entrada: Entrada | PrepararEntrada<Entrada>,
      o?: EmitirOpcoes<P, B>,
    ): Promise<Desfecho<P, B>> {
      let montou = false;
      const preparar: PrepararEntrada<Entrada> = async () => {
        montou = true;
        return typeof entrada === 'function' ? (entrada as PrepararEntrada<Entrada>)() : { entrada };
      };
      const d = await transmitir(
        ref,
        { entrada: preparar, meta: o?.meta ?? {} },
        guardaDe(o),
        undefined,
        o?.reenviarRecusado,
        o?.signal,
      );
      // Com a fonte dada, `transmitir` sempre chega a um desfecho.
      return (montou ? d : { ...d, entradaIgnorada: true }) as Desfecho<P, B>;
    },
    assinar: (entrada: Entrada): Promise<DocumentoAssinado> => perfil.assinar(entrada, ctx),
    retomar: async (ref: string, o?: RetomarOpcoes<P, B>): Promise<Desfecho<P, B> | undefined> =>
      transmitir(ref, undefined, guardaDe(o), o?.gravacao, false, o?.signal),
    descartar,
    get cliente(): Cliente {
      return cliente();
    },
    async fechar(): Promise<void> {
      const t = transport;
      transport = undefined;
      client = undefined;
      await t?.fechar();
    },
  };
}
