/**
 * `@sinete/emissor/mdfe`: o emissor de MDF-e (`criarEmissorMdfe`) e o perfil do MDF-e (`perfilMdfe`).
 *
 * Importa o `@sinete/mdfe` (peer dependency) de forma estática; a raiz do `@sinete/emissor` não o importa.
 *
 * Mesma política da NF-e, com as diferenças do protocolo: a recepção é síncrona (sem recibo), não há denegação, e a
 * consulta pode achar o MDF-e já cancelado ou encerrado fora deste fluxo (`situacaoAtual`). O autorizador é único
 * (SVRS), e o `ClienteMdfe` confere o `tpAmb` do MDF-e antes do envio, porque ele vai comprimido onde a política do
 * transporte não enxerga.
 */

import type { Recusado } from '@sinete/core';
import { contextoDeTempo, ErroDeValidacao } from '@sinete/core';
import { descendentes, lerXml, textoDe } from '@sinete/core/xml';
import type {
  AutorDocumento,
  ClienteMdfe,
  ClienteMdfeOpcoes,
  DadosMdfe,
  EncerramentoPedido,
  EventoRegistrado,
  InclusaoCondutorPedido,
  InclusaoDfePedido,
  MontarMdfeOpcoes,
  ProtocoloMdfe,
  RecuperacaoEvento,
  ResolucaoEnvio,
  ResultadoAutorizacao,
  ResultadoConsulta,
  ResultadoEvento,
} from '@sinete/mdfe';
import {
  assinarMdfe,
  criarClienteMdfe,
  documentoAssinado,
  montarMdfe,
  recuperarEventoRegistrado,
  resolverEnvioSemResposta,
} from '@sinete/mdfe';
import { conteudoMdfe } from './conteudo.ts';
import {
  classeDaRecusa,
  codigosDe,
  eventoMdfeExiste,
  manterImpresso,
  manterIndefinido,
  manterReenviado,
} from './cstat.ts';
import type { PdfMdfeOpcoes } from './da.ts';
import { carregadorDa } from './da.ts';

export type { PdfMdfeOpcoes, ProtocoloDoEvento } from './da.ts';

import type { Desfecho, DesfechoEvento } from './desfecho.ts';
import type { ContextoEmissor, Emissor, EmissorOpcoes, PerfilDocumento } from './emissor.ts';
import { criarEmissor } from './emissor.ts';
import type { ClasseDaRecusa, ConsultaDoEvento } from './evento.ts';
import { eventoRegistrado, pedirEvento, statusDoRetorno } from './evento.ts';
import type { EnvioOpcoes } from './sinal.ts';
import { abortado, causaDaPendencia, conferirSinal, falhaSemResposta } from './sinal.ts';

/** De onde sai o desfecho do MDF-e: a autorização ou a consulta da chave. */
export type BrutoMdfe = ResultadoAutorizacao | ResultadoConsulta;

/** Desfecho de `emitir` e `retomar` do MDF-e. Nunca `denegado`. */
export type DesfechoMdfe = Desfecho<ProtocoloMdfe, BrutoMdfe>;

/** Desfecho do `cancelar` do MDF-e: o evento, ou a consulta que o recuperou. */
export type DesfechoCancelamentoMdfe = DesfechoEvento<EventoRegistrado, ResultadoEvento | ResultadoConsulta>;

/** Desfecho do `encerrar` do MDF-e: o evento, ou a consulta que o recuperou. */
export type DesfechoEncerramentoMdfe = DesfechoEvento<EventoRegistrado, ResultadoEvento | ResultadoConsulta>;

/** Desfecho do `incluirCondutor` do MDF-e: o evento, ou a consulta que o recuperou. */
export type DesfechoInclusaoCondutorMdfe = DesfechoEvento<EventoRegistrado, ResultadoEvento | ResultadoConsulta>;

/** Desfecho do `incluirDFe` do MDF-e: o evento, ou a consulta que o recuperou. */
export type DesfechoInclusaoDfeMdfe = DesfechoEvento<EventoRegistrado, ResultadoEvento | ResultadoConsulta>;

/** Opções da montagem além do ambiente (relógio da emissão, contingência off-line, responsável técnico). */
export type MontagemMdfe = Omit<Partial<MontarMdfeOpcoes>, 'ambiente'>;

/** O manifesto com opções de montagem só dele (a data de emissão que o integrador fixou), por cima das do emissor. */
export interface ManifestoComMontagem {
  readonly mdfe: DadosMdfe;
  readonly montagem: MontagemMdfe;
}

/** A entrada do emissor de MDF-e: o manifesto, ou o manifesto com a montagem dele. */
export type EntradaMdfe = DadosMdfe | ManifestoComMontagem;

export interface PerfilMdfeOpcoes {
  /** Opções da montagem de todos os manifestos; `ManifestoComMontagem` soma as de um manifesto. */
  readonly montagem?: MontagemMdfe;
  /** Opções do cliente além das que o emissor preenche (fuso, endpoints). */
  readonly cliente?: Omit<Partial<ClienteMdfeOpcoes>, 'transporte' | 'assinador' | 'ambiente' | 'relogio'>;
}

const CODIGOS = codigosDe('mdfe');

/** Cancelamento (MOC MDF-e 3.00b, evento 110111). */
const CANCELAMENTO = '110111';
/** Encerramento (MOC MDF-e 3.00b, evento 110112). */
const ENCERRAMENTO = '110112';
/** Inclusão de condutor (MOC MDF-e 3.00b, evento 110114). */
const INCLUSAO_CONDUTOR = '110114';
/** Inclusão de DF-e (MOC MDF-e 3.00b, evento 110115). */
const INCLUSAO_DFE = '110115';

/** O evento que a recuperação procura na consulta da chave. */
interface BuscaDoEvento {
  readonly tpEvento: string;
  /** Sequencial do evento, quando a chave pode ter vários do mesmo tipo. Sem ele, vale o de maior sequencial. */
  readonly nSeqEvento?: number;
  /** O evento registrado é o deste pedido (mesmo conteúdo)? Sem ela, basta o tipo. */
  readonly confere?: (evento: EventoRegistrado) => boolean;
  /** Situação que a consulta mostra quando o evento foi registrado, mesmo sem o evento legível. */
  readonly situacao?: 'cancelado' | 'encerrado';
}

/** `cMun` do encerramento dentro do `procEventoMDFe`. */
function cMunDoEncerramento(procEventoMDFe: string): string | undefined {
  for (const el of descendentes(lerXml(procEventoMDFe).raiz)) if (el.local === 'cMun') return textoDe(el);
  return undefined;
}

/** O condutor dentro do `procEventoMDFe` da inclusão. */
function condutorDaInclusao(procEventoMDFe: string): { readonly xNome?: string; readonly CPF?: string } {
  for (const el of descendentes(lerXml(procEventoMDFe).raiz)) {
    if (el.local !== 'condutor') continue;
    const campo = (nome: string): string | undefined => {
      for (const f of descendentes(el)) if (f.local === nome) return textoDe(f);
      return undefined;
    };
    const [xNome, CPF] = [campo('xNome'), campo('CPF')];
    return { ...(xNome === undefined ? {} : { xNome }), ...(CPF === undefined ? {} : { CPF }) };
  }
  return {};
}

/** Município de carregamento e pares de município e NF-e da inclusão, numa forma que não depende da ordem. */
function conteudoDaInclusao(cMunCarrega: string, documentos: readonly (readonly [string, string])[]): string {
  return [cMunCarrega, ...documentos.map((d) => d.join(' ')).sort()].join('\n');
}

/** O conteúdo da inclusão de DF-e dentro do `procEventoMDFe`. */
function dfesDaInclusao(procEventoMDFe: string): string {
  let cMunCarrega = '';
  const documentos: [string, string][] = [];
  for (const el of descendentes(lerXml(procEventoMDFe).raiz)) {
    if (el.local === 'cMunCarrega') cMunCarrega = textoDe(el);
    if (el.local !== 'infDoc') continue;
    const campo = (nome: string): string => {
      for (const f of descendentes(el)) if (f.local === nome) return textoDe(f);
      return '';
    };
    documentos.push([campo('cMunDescarga'), campo('chNFe')]);
  }
  return conteudoDaInclusao(cMunCarrega, documentos);
}

const chaveDe = (xml: string): string => documentoAssinado(xml, 'MDFe', 'infMDFe').id.slice(4);

function autorDe(ctx: ContextoEmissor): AutorDocumento | undefined {
  if (ctx.titular.cnpj !== undefined) return { CNPJ: ctx.titular.cnpj };
  if (ctx.titular.cpf !== undefined) return { CPF: ctx.titular.cpf };
  return undefined;
}

/**
 * Perfil do MDF-e para o `criarEmissor` de `@sinete/emissor/perfil`. Experimental, como aquele subpath (ADR 0016): a forma do
 * perfil (`PerfilDocumento`) pode mudar em versão minor. Para emitir, use a fábrica deste subpath, que é estável.
 *
 * @experimental
 */
export function perfilMdfe(
  opcoes: PerfilMdfeOpcoes = {},
): PerfilDocumento<EntradaMdfe, ClienteMdfe, ProtocoloMdfe, BrutoMdfe> {
  const recusado = (id: string, r: Recusado, bruto: BrutoMdfe): DesfechoMdfe => ({
    documento: 'mdfe',
    tipo: 'recusado',
    id,
    cStat: r.cStat,
    xMotivo: r.xMotivo,
    ...(r.dica === undefined ? {} : { dica: r.dica }),
    bruto,
  });

  /** Autoriza; sem resposta, 204, 218, 539, 609 ou 999, resolve pela consulta. */
  async function autorizar(cli: ClienteMdfe, xml: string, reenvia: boolean, env?: EnvioOpcoes): Promise<DesfechoMdfe> {
    const id = chaveDe(xml);
    let r: ResultadoAutorizacao;
    try {
      r = await cli.autorizar(xml, env);
    } catch (e) {
      const falha = falhaSemResposta(e, env?.signal);
      if (falha === undefined) throw e;
      return resolver(cli, xml, undefined, falha, reenvia, env);
    }
    switch (r.tipo) {
      case 'recusado':
        // 999: a exceção pode ter vindo depois da autorização. Se a chave não consta, fica pendente, sem reenvio.
        if (CODIGOS.semVeredito.has(r.cStat)) return resolver(cli, xml, r, undefined, false, env);
        return CODIGOS.duplicidade.has(r.cStat) ? resolver(cli, xml, r, undefined, reenvia, env) : recusado(id, r, r);
      case 'autorizado': {
        const p = r.valor;
        // Protocolo sem digVal: nada prova que é destes bytes; a consulta decide.
        if (p.mdfeProc === undefined) {
          const d = await resolver(cli, xml, undefined, undefined, false, env);
          return d.tipo === 'pendente' ? { ...d, anterior: { cStat: r.cStat, xMotivo: r.xMotivo } } : d;
        }
        return {
          documento: 'mdfe',
          tipo: 'autorizado',
          id,
          cStat: r.cStat,
          xMotivo: r.xMotivo,
          proc: p.mdfeProc,
          protocolo: p,
          bruto: r,
        };
      }
      default:
        // Sem lote assíncrono no MDF-e: pendência na recepção síncrona só pode ser resolvida pela consulta.
        return {
          documento: 'mdfe',
          tipo: 'pendente',
          id,
          motivo: 'lote-em-processamento',
          cStat: r.cStat,
          xMotivo: r.xMotivo,
          bruto: r,
        };
    }
  }

  async function resolver(
    cli: ClienteMdfe,
    xml: string,
    anterior: Recusado | undefined,
    erroEnvio: unknown,
    reenvia: boolean,
    env?: EnvioOpcoes,
  ): Promise<DesfechoMdfe> {
    const id = chaveDe(xml);
    // A recusa que levou à consulta vai junto da pendência: é o que o emitente precisa ver.
    const ant = anterior === undefined ? {} : { anterior: { cStat: anterior.cStat, xMotivo: anterior.xMotivo } };
    // Depois do abort, nenhuma chamada nova: os bytes ficam para a retomada.
    if (abortado(env?.signal)) {
      const causa = causaDaPendencia(env.signal, erroEnvio);
      return { documento: 'mdfe', tipo: 'pendente', id, motivo: 'sem-resposta', causa, ...ant };
    }
    let res: ResolucaoEnvio;
    try {
      res = await resolverEnvioSemResposta(cli, xml, anterior, env);
    } catch (e) {
      const falha = falhaSemResposta(e, env?.signal);
      if (falha === undefined) throw e;
      return {
        documento: 'mdfe',
        tipo: 'pendente',
        id,
        motivo: 'sem-resposta',
        causa: causaDaPendencia(env?.signal, erroEnvio, falha),
        ...ant,
      };
    }
    switch (res.acao) {
      case 'concluida': {
        const o = res.resultado;
        if (o.tipo === 'autorizado' && o.valor.mdfeProc !== undefined) {
          return {
            documento: 'mdfe',
            tipo: 'autorizado',
            id,
            cStat: o.cStat,
            xMotivo: o.xMotivo,
            proc: o.valor.mdfeProc,
            protocolo: o.valor,
            ...(res.situacao === 'autorizado' ? {} : { situacaoAtual: res.situacao }),
            bruto: o,
          };
        }
        return { documento: 'mdfe', tipo: 'pendente', id, motivo: 'consulta-indefinida', ...ant, bruto: o };
      }
      case 'indefinida':
        return {
          documento: 'mdfe',
          tipo: 'pendente',
          id,
          motivo: 'consulta-indefinida',
          cStat: res.resultado.cStat,
          xMotivo: res.resultado.xMotivo,
          ...ant,
          bruto: res.resultado,
        };
      case 'divergente':
        return {
          documento: 'mdfe',
          tipo: 'divergente',
          id,
          ...(res.chMDFe === undefined ? {} : { chaveRegistrada: res.chMDFe }),
          ...(res.consulta === undefined
            ? { cStat: res.motivo.cStat, xMotivo: res.motivo.xMotivo }
            : {
                conteudo: 'difere',
                xMotivo: 'a chave está autorizada com outro conteúdo (o digVal não confere com os bytes gravados)',
              }),
          bruto: res.motivo,
        };
      case 'sem-prova':
        // Nem a resposta nem a consulta trazem o digVal: nada prova que o MDF-e autorizado é o destes bytes, e esperar
        // não muda a resposta da consulta. Os bytes ficam, e a retomada alerta na primeira.
        return {
          documento: 'mdfe',
          tipo: 'divergente',
          id,
          conteudo: 'sem-digval',
          cStat: res.consulta.cStat,
          xMotivo:
            'a chave está autorizada, mas o protocolo não traz o digVal: nada prova que o MDF-e autorizado é o destes bytes',
          ...(res.situacao === 'autorizado' ? {} : { situacaoAtual: res.situacao }),
          bruto: res.consulta,
        };
      case 'reenviar':
        // Abortado durante a consulta: nada de reenvio.
        if (abortado(env?.signal)) {
          return {
            documento: 'mdfe',
            tipo: 'pendente',
            id,
            motivo: 'sem-resposta',
            causa: causaDaPendencia(env.signal),
          };
        }
        if (reenvia) return manterReenviado('mdfe', await autorizar(cli, res.mdfeAssinado, false, env));
        if (anterior !== undefined) return recusado(id, anterior, anterior);
        if (erroEnvio !== undefined) {
          return { documento: 'mdfe', tipo: 'pendente', id, motivo: 'sem-resposta', causa: erroEnvio };
        }
        return {
          documento: 'mdfe',
          tipo: 'pendente',
          id,
          motivo: 'consulta-indefinida',
          xMotivo: 'o MDF-e não consta depois do reenvio',
        };
    }
  }

  return {
    tipo: 'mdfe',
    indefinido: (cStat: string): boolean => CODIGOS.indefinido.has(cStat),
    transitorio: (cStat: string): boolean => CODIGOS.transitorio.has(cStat),
    recusaPorCampoVolatil: (cStat: string): boolean => CODIGOS.campoVolatil.has(cStat),
    conteudoParaRecusa: conteudoMdfe,
    criarCliente(ctx: ContextoEmissor): ClienteMdfe {
      const autor = autorDe(ctx);
      return criarClienteMdfe({
        transporte: ctx.transporte(),
        assinador: ctx.assinador,
        ambiente: ctx.ambiente,
        relogio: ctx.relogio,
        ...(autor === undefined ? {} : { autor }),
        ...(ctx.logger === undefined ? {} : { logger: ctx.logger }),
        ...(ctx.timeoutMs === undefined ? {} : { timeoutMs: ctx.timeoutMs }),
        ...opcoes.cliente,
      });
    },
    async assinar(entrada: EntradaMdfe, ctx: ContextoEmissor): Promise<{ readonly id: string; readonly xml: string }> {
      const [mdfe, doManifesto] = 'montagem' in entrada ? [entrada.mdfe, entrada.montagem] : [entrada, undefined];
      const r = await montarMdfe(mdfe, {
        tempo: contextoDeTempo({ emissao: ctx.relogio }),
        ...opcoes.montagem,
        ...doManifesto,
        ambiente: ctx.ambiente,
      });
      if (!r.ok) throw new ErroDeValidacao('o MDF-e não passou na validação', r.ocorrencias);
      return { id: r.valor.chave, xml: await assinarMdfe(r.valor, ctx.assinador) };
    },
    enviar: async (
      cli: ClienteMdfe,
      xml: string,
      modo: 'primeiro' | 'retomada',
      env?: EnvioOpcoes,
    ): Promise<DesfechoMdfe> =>
      manterIndefinido(
        CODIGOS.indefinido,
        manterImpresso(
          'mdfe',
          await (modo === 'primeiro'
            ? autorizar(cli, xml, true, env)
            : resolver(cli, xml, undefined, undefined, true, env)),
        ),
      ),
  };
}

/** O que o emissor precisa do `@sinete/da`: o módulo `@sinete/da/mdfe` serve como está. */
export interface ModuloDamdfe {
  damdfe(xml: string, opcoes?: PdfMdfeOpcoes): unknown;
  gerarPdf(documento: never): Uint8Array;
}

export interface EmissorMdfeOpcoes extends EmissorOpcoes<ProtocoloMdfe, BrutoMdfe>, PerfilMdfeOpcoes {
  /**
   * Módulo `@sinete/da/mdfe` para o `pdf` e o `pdfCancelado`. Padrão: importado na primeira chamada, se estiver
   * instalado (Node e Bun). No Deno e num bundle de browser, importe `@sinete/da/mdfe` de forma estática e passe aqui.
   */
  readonly da?: ModuloDamdfe;
}

/** Pedido de cancelamento do emissor. Sem `nProt`, o emissor o tira da consulta da chave. */
export interface CancelamentoMdfeEmissor {
  readonly chave: string;
  readonly xJust: string;
  readonly nProt?: string | undefined;
}

export interface EmissorMdfe extends Emissor<EntradaMdfe, ClienteMdfe, ProtocoloMdfe, BrutoMdfe> {
  /** Passagem direta para `cliente.consultar` (ADR 0010): a situação da chave na SEFAZ, sem estado do emissor. */
  consultar(chave: string, mdfeAssinado?: string, opcoes?: EnvioOpcoes): Promise<ResultadoConsulta>;
  /**
   * Cancela (110111) com recuperação: sem `nProt`, consulta a chave e, se o MDF-e já está cancelado, devolve o evento
   * registrado; sem resposta, ou com duplicidade de evento (631) ou erro não catalogado (999), confirma pela consulta se a SEFAZ registrou o
   * cancelamento (`recuperado: true`). Nunca conclui pelo `cStat` sozinho. `opcoes.signal` cancela: antes de o pedido
   * sair, lança o `cancelado`; depois, o desfecho é `pendente` com `motivo: 'sem-resposta'`, sem a consulta.
   */
  cancelar(pedido: CancelamentoMdfeEmissor, opcoes?: EnvioOpcoes): Promise<DesfechoCancelamentoMdfe>;
  /**
   * Encerramento na chegada (110112) com a mesma recuperação do `cancelar`: sem resposta, ou com duplicidade de evento
   * (631) ou erro não catalogado (999), confirma pela consulta se a SEFAZ registrou o encerramento neste município (`recuperado: true`). Já
   * encerrado em outro município, a SEFAZ recusa o pedido e o desfecho é `recusado`; encerrado sem o evento legível na
   * consulta, também, com o 132 dela. Se o pedido ficou sem resposta ou voltou 999, ele pode ter encerrado agora, e o
   * desfecho é `pendente` até a repetição.
   */
  encerrar(pedido: EncerramentoPedido, opcoes?: EnvioOpcoes): Promise<DesfechoEncerramentoMdfe>;
  /**
   * Inclusão de condutor (110114) com a mesma recuperação do `encerrar`: sem resposta, ou com duplicidade de evento
   * (631) ou erro não catalogado (999), confirma pela consulta se a SEFAZ registrou este `nSeqEvento` com este condutor
   * (`recuperado: true`). O sequencial já usado com outro condutor é `recusado`: repita com o próximo.
   * Com o 631, sem este `nSeqEvento` na consulta, é `pendente`, mesmo com o MDF-e encerrado ou cancelado.
   */
  incluirCondutor(pedido: InclusaoCondutorPedido, opcoes?: EnvioOpcoes): Promise<DesfechoInclusaoCondutorMdfe>;
  /**
   * Inclusão de DF-e (110115) no MDF-e de carregamento posterior, com a mesma recuperação do `incluirCondutor`. O evento
   * é o deste pedido quando a consulta mostra este `nSeqEvento` com os mesmos municípios (pelo código) e as mesmas NF-e,
   * em qualquer ordem. O sequencial já usado com outro conteúdo é `recusado`, com o 631: repita com o próximo.
   */
  incluirDFe(pedido: InclusaoDfePedido, opcoes?: EnvioOpcoes): Promise<DesfechoInclusaoDfeMdfe>;
  /** PDF do DAMDFE a partir do `mdfeProc` (`opcoes` são as do `damdfe` do `@sinete/da/mdfe`). */
  pdf(mdfeProc: string, opcoes?: PdfMdfeOpcoes): Promise<Uint8Array>;
  /**
   * PDF do DAMDFE com a marca de cancelado e o protocolo do evento. Só o render: guardar é do integrador. Se a marca
   * falhar, lança, e o integrador decide manter o PDF antigo.
   */
  pdfCancelado(
    mdfeProc: string,
    procEventoMDFe: string,
    opcoes?: Omit<PdfMdfeOpcoes, 'cancelado'>,
  ): Promise<Uint8Array>;
}

/**
 * Abre o PFX e devolve o emissor de MDF-e. Nada vai à rede até a primeira operação que precisa dela; o certificado
 * fora da validade é recusado aqui (`ErroCertificado`).
 */
export async function criarEmissorMdfe(opcoes: EmissorMdfeOpcoes): Promise<EmissorMdfe> {
  const base = await criarEmissor(perfilMdfe(opcoes), opcoes);
  const da = carregadorDa<ModuloDamdfe>('mdfe', opcoes.da);

  type Bruto = ResultadoEvento | ResultadoConsulta;
  const registrado = (e: EventoRegistrado, recuperado: boolean, bruto: Bruto): DesfechoCancelamentoMdfe =>
    eventoRegistrado(e, e.procEventoMDFe, statusDoRetorno(e.retEventoMDFe), recuperado, bruto);

  /** O que a consulta diz do evento procurado (`LeituraDoEvento`). */
  async function consultarEvento(
    chave: string,
    busca: BuscaDoEvento,
    env: EnvioOpcoes | undefined,
  ): Promise<ConsultaDoEvento<EventoRegistrado, Bruto>> {
    const rec = await recuperarEventoRegistrado(base.cliente, chave, busca.tpEvento, {
      ...env,
      ...(busca.nSeqEvento === undefined ? {} : { nSeqEvento: busca.nSeqEvento }),
    });
    const c = rec.consulta;
    if (rec.registrado)
      return { leitura: (busca.confere?.(rec.evento) ?? true) ? 'este' : 'outro', evento: rec.evento, bruto: c };
    if (c.tipo !== 'autorizado') return { leitura: 'nada', bruto: c };
    const nProt = c.valor.protocolo?.nProt;
    if (c.valor.situacao === 'autorizado') return { leitura: 'livre', nProt, bruto: c };
    // A inclusão de condutor ou de DF-e pode ser anterior ao encerramento. Sem evento nenhum legível, a consulta não diz se ela existe.
    // Com outros eventos e sem ela, o 609 é a recusa, e o 631, que diz que o sequencial existe, espera a consulta mostrá-lo.
    if (busca.situacao === undefined)
      return { leitura: c.valor.eventos.length === 0 ? 'nada' : 'livre', nProt, bruto: c };
    return { leitura: c.valor.situacao === busca.situacao ? 'feito' : 'impedido', nProt, bruto: c };
  }

  const eventoDe = (r: ResultadoEvento): EventoRegistrado | undefined =>
    r.tipo === 'autorizado' ? r.valor : undefined;

  const cancelar = (p: CancelamentoMdfeEmissor, env?: EnvioOpcoes): Promise<DesfechoCancelamentoMdfe> =>
    pedirEvento<EventoRegistrado, Bruto, ResultadoEvento>({
      operacao: 'cancelar',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, { tpEvento: CANCELAMENTO, situacao: 'cancelado' }, env),
      nProt: p.nProt,
      enviar: (nProt: string): Promise<ResultadoEvento> =>
        base.cliente.cancelar({ chave: p.chave, nProt, xJust: p.xJust }, env),
      eventoDe,
      classe: (cStat: string): ClasseDaRecusa => classeDaRecusa('mdfe', cStat, eventoMdfeExiste(CANCELAMENTO)),
      registrado,
    });

  const encerrar = (p: EncerramentoPedido, env?: EnvioOpcoes): Promise<DesfechoEncerramentoMdfe> => {
    // O MDF-e se encerra uma vez só: o encerramento registrado é o deste pedido quando é do mesmo município.
    const busca: BuscaDoEvento = {
      tpEvento: ENCERRAMENTO,
      confere: (e: EventoRegistrado): boolean => cMunDoEncerramento(e.procEventoMDFe) === p.cMun,
      situacao: 'encerrado',
    };
    return pedirEvento<EventoRegistrado, Bruto, ResultadoEvento>({
      operacao: 'encerrar',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, busca, env),
      nProt: null,
      enviar: () => base.cliente.encerrar(p, env),
      eventoDe,
      classe: (cStat: string): ClasseDaRecusa => classeDaRecusa('mdfe', cStat, eventoMdfeExiste(ENCERRAMENTO)),
      registrado,
      feitoEncerra: true,
    });
  };

  const incluirCondutor = (p: InclusaoCondutorPedido, env?: EnvioOpcoes): Promise<DesfechoInclusaoCondutorMdfe> => {
    const busca: BuscaDoEvento = {
      tpEvento: INCLUSAO_CONDUTOR,
      nSeqEvento: p.nSeqEvento,
      confere: (e: EventoRegistrado): boolean => {
        const c = condutorDaInclusao(e.procEventoMDFe);
        return c.CPF === p.condutor.CPF.replace(/\D/g, '') && c.xNome === p.condutor.xNome;
      },
    };
    return pedirEvento<EventoRegistrado, Bruto, ResultadoEvento>({
      operacao: 'incluirCondutor',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, busca, env),
      nProt: null,
      enviar: () => base.cliente.incluirCondutor(p, env),
      eventoDe,
      classe: (cStat: string): ClasseDaRecusa => classeDaRecusa('mdfe', cStat, eventoMdfeExiste(INCLUSAO_CONDUTOR)),
      registrado,
    });
  };

  const incluirDFe = (p: InclusaoDfePedido, env?: EnvioOpcoes): Promise<DesfechoInclusaoDfeMdfe> => {
    const busca: BuscaDoEvento = {
      tpEvento: INCLUSAO_DFE,
      nSeqEvento: p.nSeqEvento,
      confere: (e: EventoRegistrado): boolean => {
        // O cliente aceita a chave com máscara e já a conferiu no envio.
        const documentos = p.documentos.map((d) => {
          return [d.cMunDescarga, d.chNFe.replace(/[^A-Za-z0-9]/g, '').toUpperCase()] as const;
        });
        return dfesDaInclusao(e.procEventoMDFe) === conteudoDaInclusao(p.carregamento.cMun, documentos);
      },
    };
    return pedirEvento<EventoRegistrado, Bruto, ResultadoEvento>({
      operacao: 'incluirDFe',
      sinal: env?.signal,
      consultar: () => consultarEvento(p.chave, busca, env),
      nProt: null,
      enviar: () => base.cliente.incluirDFe(p, env),
      eventoDe,
      classe: (cStat: string): ClasseDaRecusa => classeDaRecusa('mdfe', cStat, eventoMdfeExiste(INCLUSAO_DFE)),
      registrado,
    });
  };

  return {
    tipo: base.tipo,
    titular: base.titular,
    emitir: base.emitir,
    assinar: base.assinar,
    retomar: base.retomar,
    fechar: base.fechar,
    get cliente(): ClienteMdfe {
      return base.cliente;
    },
    consultar: (chave: string, mdfeAssinado?: string, env?: EnvioOpcoes): Promise<ResultadoConsulta> =>
      base.cliente.consultar(chave, mdfeAssinado, env),
    cancelar,
    encerrar,
    incluirCondutor,
    incluirDFe,
    async pdf(mdfeProc: string, o?: PdfMdfeOpcoes): Promise<Uint8Array> {
      const m = await da();
      return (m.gerarPdf as (doc: unknown) => Uint8Array)(m.damdfe(mdfeProc, o));
    },
    async pdfCancelado(
      mdfeProc: string,
      procEventoMDFe: string,
      o?: Omit<PdfMdfeOpcoes, 'cancelado'>,
    ): Promise<Uint8Array> {
      const m = await da();
      return (m.gerarPdf as (doc: unknown) => Uint8Array)(m.damdfe(mdfeProc, { ...o, cancelado: procEventoMDFe }));
    },
  };
}
