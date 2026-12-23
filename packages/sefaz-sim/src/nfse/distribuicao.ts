/**
 * Distribuição do ADN simulada (API de contribuintes): a fila de documentos por inscrição, com NSU próprio de cada uma,
 * a consulta por NSU e a de eventos de uma chave.
 *
 * As rotas, os parâmetros, o `TipoConsulta` e os códigos são do Manual de Contribuintes das APIs do ADN v1.1; os nomes
 * dos campos do lote, da cópia do Swagger. São escolhas do simulador, porque nenhuma fonte define: o tamanho do lote
 * (`tamanhoDoLote`), a consulta com `lote=false` devolver o documento do próprio NSU informado, e o NSU por inscrição
 * completa, em sequência sem saltos a partir de 1.
 */

import type { Relogio } from '@sinete/core';
import { ErroDeConfiguracao } from '@sinete/core';
import { cnpjValido, cpfValido } from '@sinete/validators';
import dados from '../data/adn-contribuintes.json' with { type: 'json' };
import type { RespostaSim } from '../sim.ts';
import { formatInstant } from '../time.ts';
import { gzipB64 } from './documentos.ts';

/** CNPJ ou CPF de uma fila da distribuição. */
export type InscricaoSim = { readonly CNPJ: string } | { readonly CPF: string };

/** Códigos da distribuição do ADN no simulador. */
export type CodigoAdnSim =
  | 'E2210'
  | 'E2211'
  | 'E2212'
  | 'E2213'
  | 'E2214'
  | 'E2215'
  | 'E2220'
  | 'E2230'
  | 'E2240'
  | 'E2241'
  | 'E2243'
  | 'E2244'
  | 'E2245'
  | 'E2246'
  | 'E2247'
  | 'E999';

// O JSON não vai para o d.ts: o tipo é escrito à mão, e esta constante confere que cada código tem mensagem.
const MENSAGENS: Readonly<Record<CodigoAdnSim, string>> = dados.mensagens;

export interface ProcuracaoSim {
  /** Quem outorgou: o dono dos documentos. */
  readonly de: InscricaoSim;
  /** O titular do certificado que consulta. */
  readonly para: InscricaoSim;
}

export interface DistribuicaoNfseSimOpcoes {
  /** Documentos por lote. Padrão 50, que é o da API dos municípios: o manual de contribuintes não define. */
  readonly tamanhoDoLote?: number;
  readonly procuracoes?: readonly ProcuracaoSim[];
  /** Código do fim da fila: `E2220` (manual, padrão) ou `E2215` (Anexo IV). */
  readonly fimDaFila?: 'E2215' | 'E2220';
  /**
   * `true` recusa a consulta sem `cnpjConsulta` nem `cpfConsulta`, com HTTP 400 e a lista de erros vazia, como um terceiro
   * relatou do ADN de produção. Padrão `false`: pelo manual, vale o titular do certificado.
   */
  readonly exigirInteressado?: boolean;
}

/** Documento posto na fila de uma inscrição, como o de uma nota emitida por outro sistema. */
export interface DocumentoParaDistribuir {
  readonly interessado: InscricaoSim;
  /** XML do documento, que vai em gzip e base64. */
  readonly xml?: string;
  /** `ArquivoXml` cru, no lugar de `xml`, para simular um arquivo corrompido. */
  readonly arquivoXml?: string;
  readonly chaveAcesso?: string;
  /** Padrão `NFSE`. */
  readonly tipoDocumento?: string;
  readonly tipoEvento?: string;
}

/** Item da fila de uma inscrição. */
export interface DocumentoNaFilaSim extends DocumentoParaDistribuir {
  readonly NSU: number;
  readonly geradoEm: number;
}

type Titular = { readonly CNPJ?: string | undefined; readonly CPF?: string | undefined };

const chaveDe = (d: Titular): string => d.CNPJ ?? d.CPF ?? '';
const BRASILIA = -180;

export interface FilaAdn {
  /** Põe na fila da inscrição e devolve o NSU. */
  distribuir(d: DocumentoParaDistribuir): number;
  fila(interessado: InscricaoSim): readonly DocumentoNaFilaSim[];
  recusar(codigo: CodigoAdnSim, vezes: number): void;
  limparRecusas(): void;
  consultar(nsu: string, query: URLSearchParams, titular: Titular | undefined): Promise<RespostaSim>;
  eventos(chave: string, titular: Titular | undefined): Promise<RespostaSim>;
  /** Resposta de erro do certificado do canal. */
  erro(codigo: CodigoAdnSim, troca?: readonly string[]): RespostaSim;
}

export function criarFilaAdn(o: {
  readonly opcoes: DistribuicaoNfseSimOpcoes;
  readonly relogio: Relogio;
  readonly producao: boolean;
}): FilaAdn {
  const tamanho = o.opcoes.tamanhoDoLote ?? dados.tamanhoDoLote.padrao;
  if (!Number.isSafeInteger(tamanho) || tamanho < 1) throw new ErroDeConfiguracao(`tamanhoDoLote inválido: ${tamanho}`);
  const filas = new Map<string, DocumentoNaFilaSim[]>();
  const recusas: { readonly codigo: CodigoAdnSim; restantes: number }[] = [];
  const agora = (): number => o.relogio.agora().getTime();
  const filaDe = (chave: string): readonly DocumentoNaFilaSim[] => filas.get(chave) ?? [];

  function corpo(status: number, situacao: string, extra: Record<string, unknown>): RespostaSim {
    return {
      status,
      cabecalhos: { 'content-type': 'application/json; charset=utf-8' },
      corpo: JSON.stringify({
        StatusProcessamento: situacao,
        Alertas: [],
        Erros: [],
        ...extra,
        TipoAmbiente: o.producao ? 'PRODUCAO' : 'HOMOLOGACAO',
        VersaoAplicativo: 'sefaz-sim',
        DataHoraProcessamento: formatInstant(agora(), BRASILIA),
      }),
      efeito: 'responder',
      atrasoMs: 0,
    };
  }

  function erro(
    codigo: CodigoAdnSim,
    troca: readonly string[] = [],
    tipo: string | null = 'InscricaoCertificado',
  ): RespostaSim {
    const vazio = dados.naoLocalizado.includes(codigo);
    const Descricao = troca.reduce((m: string, v, i) => m.replace(`{${i}}`, v), MENSAGENS[codigo]);
    return corpo(vazio ? 404 : 400, vazio ? 'NENHUM_DOCUMENTO_LOCALIZADO' : 'REJEICAO', {
      ...(tipo === null ? {} : { TipoConsulta: tipo }),
      Erros: [{ Codigo: codigo, Descricao }],
    });
  }

  async function lote(itens: readonly DocumentoNaFilaSim[], extra: Record<string, unknown>): Promise<RespostaSim> {
    const LoteDFe = await Promise.all(
      itens.map(async (d) => ({
        NSU: d.NSU,
        ChaveAcesso: d.chaveAcesso ?? null,
        TipoDocumento: d.tipoDocumento ?? 'NFSE',
        ...(d.tipoEvento === undefined ? {} : { TipoEvento: d.tipoEvento }),
        ArquivoXml: d.arquivoXml ?? (d.xml === undefined ? null : await gzipB64(d.xml)),
        DataHoraGeracao: formatInstant(d.geradoEm, BRASILIA),
      })),
    );
    return corpo(200, 'DOCUMENTOS_LOCALIZADOS', { ...extra, LoteDFe });
  }

  /** A próxima recusa forçada; `de` e `para` preenchem a mensagem do E2245. */
  function recusaForcada(de: string, para: string, comTipo: boolean): RespostaSim | undefined {
    const r = recusas[0];
    if (r === undefined) return undefined;
    r.restantes -= 1;
    if (r.restantes <= 0) recusas.shift();
    return erro(r.codigo, [de, para], comTipo ? undefined : null);
  }

  /** De quem é a fila consultada e como o acesso foi autorizado, ou a recusa. */
  function autorizar(
    query: URLSearchParams,
    titular: Titular | undefined,
  ): { readonly chave: string; readonly tipo: string } | RespostaSim {
    const cnpj = query.get('cnpjConsulta') ?? '';
    const cpf = query.get('cpfConsulta') ?? '';
    if (cnpj !== '' && cpf !== '') return erro('E2244');
    if (cnpj === '' && cpf === '') {
      if (o.opcoes.exigirInteressado === true) return corpo(400, 'REJEICAO', { TipoConsulta: 'InscricaoCertificado' });
      // Sem certificado no canal (`exigirCertificado: false`), não há titular de quem consultar.
      return titular === undefined ? erro('E2210') : { chave: chaveDe(titular), tipo: 'InscricaoCertificado' };
    }
    if (cnpj !== '' && (cnpj.length !== 14 || !cnpjValido(cnpj))) return erro('E2246');
    if (cpf !== '' && (cpf.length !== 11 || !cpfValido(cpf))) return erro('E2247');
    const chave = cnpj || cpf;
    if (titular === undefined || chave === chaveDe(titular)) return { chave, tipo: 'InscricaoCertificado' };
    if (cnpj !== '' && titular.CNPJ?.slice(0, 8) === cnpj.slice(0, 8)) return { chave, tipo: 'CnpjBase' };
    const temProcuracao = (o.opcoes.procuracoes ?? []).some(
      (p) => chaveDe(p.de) === chave && chaveDe(p.para) === chaveDe(titular),
    );
    return temProcuracao ? { chave, tipo: 'Procuracao' } : erro('E2245', [chave, chaveDe(titular)]);
  }

  return {
    distribuir(d: DocumentoParaDistribuir): number {
      const chave = chaveDe(d.interessado);
      const fila = filas.get(chave) ?? [];
      const NSU = fila.length + 1;
      fila.push({ ...d, NSU, geradoEm: agora() });
      filas.set(chave, fila);
      return NSU;
    },
    fila: (interessado: InscricaoSim): readonly DocumentoNaFilaSim[] => [...filaDe(chaveDe(interessado))],
    recusar(codigo: CodigoAdnSim, vezes: number): void {
      if (vezes > 0) recusas.push({ codigo, restantes: vezes });
    },
    limparRecusas(): void {
      recusas.length = 0;
    },
    erro,
    async consultar(nsu: string, query: URLSearchParams, titular: Titular | undefined): Promise<RespostaSim> {
      const dono = chaveDe(titular ?? {});
      const forcada = recusaForcada(query.get('cnpjConsulta') || query.get('cpfConsulta') || dono, dono, true);
      if (forcada !== undefined) return forcada;
      const acesso = autorizar(query, titular);
      if (!('chave' in acesso)) return acesso;
      const n = Number(nsu);
      const fila = filaDe(acesso.chave);
      const unico = query.get('lote')?.toLowerCase() === 'false';
      const itens = unico ? fila.filter((d) => d.NSU === n) : fila.filter((d) => d.NSU > n).slice(0, tamanho);
      if (itens.length === 0) return erro(unico ? 'E2230' : (o.opcoes.fimDaFila ?? 'E2220'), [], acesso.tipo);
      return lote(itens, { TipoConsulta: acesso.tipo });
    },
    async eventos(chave: string, titular: Titular | undefined): Promise<RespostaSim> {
      const consultante = chaveDe(titular ?? {});
      const forcada = recusaForcada(consultante, consultante, false);
      if (forcada !== undefined) return forcada;
      const comChave = [...filas].map(([dono, f]) => ({ dono, itens: f.filter((d) => d.chaveAcesso === chave) }));
      const conhecida = comChave.filter((f) => f.itens.length > 0);
      if (conhecida.length === 0) return erro('E2240', [], null);
      // O NSU é de cada inscrição: a fila do próprio titular vem antes da de outro CNPJ da mesma raiz.
      const doTitular =
        titular === undefined
          ? conhecida[0]
          : (conhecida.find((f) => f.dono === consultante) ??
            conhecida.find((f) => f.dono.length === 14 && titular.CNPJ?.slice(0, 8) === f.dono.slice(0, 8)));
      if (doTitular === undefined) return erro('E2241', [], null);
      const itens = doTitular.itens.filter((d) => d.tipoDocumento === 'EVENTO');
      return itens.length === 0 ? erro('E2240', [], null) : lote(itens, {});
    },
  };
}

/** `TipoEvento` do ADN para um código de evento; o próprio código quando o simulador não o conhece. */
export function tipoEventoAdn(tpEvento: string): string {
  return (dados.tiposDeEvento as Readonly<Record<string, string>>)[tpEvento] ?? tpEvento;
}
