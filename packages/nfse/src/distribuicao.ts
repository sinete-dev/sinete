/**
 * Distribuição de NFS-e e eventos pelo Ambiente de Dados Nacional (ADN), na API de contribuintes: a consulta por NSU, a
 * de eventos de uma chave e o laço de sincronização com o cursor de quem integra.
 *
 * De onde vem cada coisa:
 * - Manual de Contribuintes das APIs do ADN v1.1 (03/11/2026): rotas, `cnpjConsulta` e `cpfConsulta`, `TipoConsulta`,
 *   `Erros` e `Alertas`, os códigos e o status HTTP deles.
 * - Anexo IV do ADN v1.00 (16/12/2026): E2215 para "nenhum documento a partir do NSU", onde o manual diz E2220.
 * - Swagger da API, lido numa cópia publicada por terceiro, porque o oficial exige certificado de cliente: os nomes dos
 *   campos de `LoteDFe`, o NSU exclusivo, o parâmetro `lote` e o documento em gzip e base64.
 *
 * Não conferido, porque nenhum deles define e nada foi enviado ao ADN: o tamanho do lote, o limite de consumo e a
 * resposta quando ele estoura, quanto esperar depois do fim da fila, o CNPJ com letras em `cnpjConsulta` e o que vem na
 * consulta de um NSU só (`lote=false`), já que o Swagger diz que o NSU é exclusivo e o E2230 fala do NSU informado.
 */

import { criarAutorizado, ErroDeConfiguracao, ErroRespostaInvalida } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { atributoDe, lerXml } from '@sinete/core/xml';
import type { RespostaTransporte } from '@sinete/transport';
import { cnpjValido, cpfValido } from '@sinete/validators';
import type { ClienteNfse, EnvioOpcoes, EventoRegistrado, NfseLida } from './client.ts';
import type { InscricaoFederal } from './codigos.ts';
import situacoes from './data/situacoes.json' with { type: 'json' };
import { descomprimirGzipBase64 } from './gzip.ts';
import { NFSE_NS } from './leiaute.ts';
import { lerEvento, lerNfse } from './leitura.ts';
import type { MensagemNfse, RejeicaoNfse, ResultadoNfse } from './respostas.ts';
import { lerJson, mensagens, rejeicao, texto } from './respostas.ts';

/**
 * `ultNSU`: os documentos depois deste NSU (use `0` na primeira vez). `NSU`: um documento só, para reler um que faltou.
 */
export type DistribuicaoNfseConsulta = { readonly ultNSU: string | number } | { readonly NSU: string | number };

export interface DistribuicaoNfseOpcoes extends EnvioOpcoes {
  /**
   * De quem são os documentos. CNPJ com a mesma base do certificado dispensa procuração. Outra inscrição precisa de
   * procuração para o titular do certificado, cadastrada no Portal de Serviços da Receita Federal (E2245 sem ela).
   * Sem valor, o manual diz que vale o titular do certificado, mas há relato de terceiro de que o ADN de produção recusa
   * a consulta sem o CNPJ: informe sempre.
   */
  readonly interessado?: InscricaoFederal;
}

interface DocumentoBase {
  /** Ausente só se o ADN não o mandar: o Swagger o declara anulável. */
  readonly NSU: string | undefined;
  readonly chaveAcesso: string | undefined;
  /** `TipoDocumento` como veio (`NFSE`, `EVENTO`...). `tipo` é decidido pelo XML, não por ele. */
  readonly tipoDocumento: string | undefined;
  /** `TipoEvento` como veio (`CANCELAMENTO`...). O código do evento está em `evento.tpEvento`. */
  readonly tipoEvento: string | undefined;
  readonly dataHoraGeracao: string | undefined;
}

/**
 * Documento da distribuição. `xml` é o texto de dentro do gzip: guarde-o, não reserialize.
 *
 * `outro` é o que o sinete não sabe ler: documento de outro tipo, NFS-e de versão nova, evento fora do leiaute ou
 * arquivo que não descompacta. Ele vem com o NSU, o `motivo` e o que foi possível abrir, sem derrubar o lote. Guarde-o
 * para reler depois: o cursor passa por ele.
 */
export type DocumentoDistribuidoNfse = DocumentoBase &
  (
    | { readonly tipo: 'nfse'; readonly xml: string; readonly nfse: NfseLida }
    | { readonly tipo: 'evento'; readonly xml: string; readonly evento: EventoRegistrado }
    | {
        readonly tipo: 'outro';
        /** Ausente quando o arquivo não veio ou não descompacta. */
        readonly xml: string | undefined;
        /** `ArquivoXml` como veio (gzip em base64). */
        readonly arquivoXml: string | undefined;
        readonly motivo: string;
      }
  );

/**
 * Eventos de uma NFS-e no ADN. Nada rodou contra o ADN: os nomes dos campos vêm de uma cópia do Swagger publicada por
 * terceiro, a oficial exige certificado, e a leitura pode falhar ou devolver `outro` se o serviço responder diferente.
 */
export interface EventosDistribuidosNfse {
  readonly documentos: readonly DocumentoDistribuidoNfse[];
  readonly alertas: readonly MensagemNfse[];
  readonly dataHoraProcessamento: string | undefined;
  readonly versaoAplicativo: string | undefined;
}

/**
 * Lote da distribuição. Só o lote vazio é fim da fila, não um lote pequeno. Nada rodou contra o ADN: os nomes dos
 * campos vêm de uma cópia do Swagger publicada por terceiro, a oficial exige certificado, e a leitura pode falhar ou
 * devolver `outro` se o serviço responder diferente.
 *
 * A resposta do ADN não traz o maior NSU disponível, e o tamanho do lote não é definido. Se o NSU vier com outro nome,
 * o documento sai com `NSU` ausente e `ultNSU` não avança.
 */
export interface DistribuicaoNfse extends EventosDistribuidosNfse {
  /** Maior NSU do lote, ou o da consulta quando não veio nenhum. É o próximo `ultNSU`. */
  readonly ultNSU: string;
  /** Como o ADN autorizou a consulta: `InscricaoCertificado`, `CnpjBase` ou `Procuracao`. */
  readonly tipoConsulta: string | undefined;
}

type Json = Record<string, unknown>;

/** Códigos do manual da distribuição: `E` e 4 dígitos, mais o E999 (falha não tratada). */
const CODIGO_ADN = /^E\d{3,4}$/;

const contem = (lista: readonly string[], v: string): boolean => lista.includes(v);

function nsuDe(v: string | number, nome: string): string {
  const s = String(v);
  if (!/^\d{1,15}$/.test(s)) throw new ErroDeConfiguracao(`${nome} inválido: ${s}`);
  return String(Number(s));
}

function parametroDoInteressado(i: InscricaoFederal): string {
  if (i.CNPJ !== undefined && i.CPF !== undefined)
    throw new ErroDeConfiguracao('interessado com CNPJ e CPF: o ADN aceita um só (E2244)');
  if (i.CNPJ !== undefined) {
    if (!/^[0-9A-Z]{12}\d{2}$/.test(i.CNPJ) || !cnpjValido(i.CNPJ))
      throw new ErroDeConfiguracao(`CNPJ do interessado inválido: ${i.CNPJ} (use os 14 caracteres, sem pontuação)`);
    return `cnpjConsulta=${i.CNPJ}`;
  }
  if (i.CPF === undefined || !/^\d{11}$/.test(i.CPF) || !cpfValido(i.CPF))
    throw new ErroDeConfiguracao(`CPF do interessado inválido: ${String(i.CPF)} (use os 11 dígitos, sem pontuação)`);
  return `cpfConsulta=${i.CPF}`;
}

/** Caminho da consulta por NSU e o NSU sem zeros à esquerda. */
export function caminhoDaDistribuicao(
  consulta: DistribuicaoNfseConsulta,
  interessado: InscricaoFederal | undefined,
): { readonly caminho: string; readonly nsu: string } {
  const unico = 'NSU' in consulta;
  const nsu = unico ? nsuDe(consulta.NSU, 'NSU') : nsuDe(consulta.ultNSU, 'ultNSU');
  const query = [
    ...(interessado === undefined ? [] : [parametroDoInteressado(interessado)]),
    `lote=${unico ? 'false' : 'true'}`,
  ];
  return { caminho: `/DFe/${nsu}?${query.join('&')}`, nsu };
}

function nsuDoItem(item: Json, operacao: string): string | undefined {
  const v = item.NSU ?? item.nsu;
  if (v === undefined || v === null) return undefined;
  const s = String(v);
  // Acima de 2^53 o JSON.parse já arredondou o número: melhor parar do que guardar um cursor errado.
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(Number(s)))
    throw new ErroRespostaInvalida(`${operacao}: NSU fora do formato`, { detalhes: { operacao, NSU: s } });
  return String(Number(s));
}

/** `chave` é a da consulta de eventos: o documento de outra NFS-e não passa por ela. */
async function documentoDe(item: Json, operacao: string, chave: string | undefined): Promise<DocumentoDistribuidoNfse> {
  const base: DocumentoBase = {
    NSU: nsuDoItem(item, operacao),
    chaveAcesso: texto(item, 'chaveAcesso'),
    tipoDocumento: texto(item, 'tipoDocumento'),
    tipoEvento: texto(item, 'tipoEvento'),
    dataHoraGeracao: texto(item, 'dataHoraGeracao'),
  };
  const arquivoXml = texto(item, 'arquivoXml');
  const esperada = chave ?? base.chaveAcesso;
  const outro = (motivo: string, xml?: string): DocumentoDistribuidoNfse => ({
    ...base,
    tipo: 'outro',
    xml,
    arquivoXml,
    motivo,
  });
  if (arquivoXml === undefined || arquivoXml === '') return outro('o item veio sem ArquivoXml');
  let xml: string;
  try {
    xml = await descomprimirGzipBase64(arquivoXml, 'ArquivoXml');
  } catch (e) {
    if (e instanceof ErroRespostaInvalida) return outro(e.message);
    throw e;
  }
  let raiz: ElementoXml;
  try {
    raiz = lerXml(xml).raiz;
  } catch {
    return outro('ArquivoXml não é XML bem formado', xml);
  }
  if (raiz.ns !== NFSE_NS || (raiz.local !== 'NFSe' && raiz.local !== 'evento'))
    return outro(`documento ${raiz.local} não reconhecido`, xml);
  const versao = atributoDe(raiz, 'versao') ?? '';
  if (!contem(situacoes.distribuicao.versoesLidas, versao))
    return outro(`${raiz.local} de versão não reconhecida: ${versao === '' ? 'ausente' : versao}`, xml);
  try {
    if (raiz.local === 'evento') {
      const evento = lerEvento(xml, operacao);
      if (evento.tpEvento === '') return outro('evento sem o grupo do tipo', xml);
      if (esperada !== undefined && evento.chaveAcesso !== esperada) return outro('o evento é de outra NFS-e', xml);
      return { ...base, tipo: 'evento', xml, evento };
    }
    const nfse = lerNfse(xml, operacao);
    const id = nfse.infNFSe?.Id;
    if (id === undefined) return outro('NFS-e sem infNFSe', xml);
    if (esperada !== undefined && id !== `NFS${esperada}`) return outro('a chave do lote não é a da NFS-e', xml);
    return { ...base, tipo: 'nfse', xml, nfse };
  } catch (e) {
    if (e instanceof ErroRespostaInvalida) return outro(e.message, xml);
    throw e;
  }
}

/** Lê o corpo das duas rotas. `vazio` são os códigos de "nada a devolver", que não são recusa. */
async function lerLote(
  res: RespostaTransporte,
  operacao: string,
  vazio: readonly string[],
  semCodigo: string,
  chave?: string,
): Promise<{ readonly json: Json; readonly resultado: ResultadoNfse<EventosDistribuidosNfse> }> {
  const json = lerJson(res.texto());
  const erros = json === undefined ? [] : mensagens(json, 'erros');
  const fora = (motivo: string): ErroRespostaInvalida =>
    new ErroRespostaInvalida(`${operacao}: HTTP ${res.status} ${motivo}`, {
      detalhes: { operacao, statusHttp: res.status, codigos: erros.map((e) => e.codigo) },
    });
  if (json === undefined) throw fora('sem o JSON do ADN');
  const situacao = texto(json, 'statusProcessamento');
  const lote = json.LoteDFe ?? json.loteDFe;
  const base = {
    alertas: mensagens(json, 'alertas'),
    dataHoraProcessamento: texto(json, 'dataHoraProcessamento'),
    versaoAplicativo: texto(json, 'versaoAplicativo'),
  };
  if (res.status === 200 && Array.isArray(lote) && lote.length > 0) {
    const documentos: DocumentoDistribuidoNfse[] = [];
    for (const item of lote as unknown[]) {
      if (typeof item !== 'object' || item === null) throw fora('com item de lote fora do formato');
      documentos.push(await documentoDe(item as Json, operacao, chave));
    }
    const { cStat, xMotivo } = situacoes.distribuicao;
    return { json, resultado: criarAutorizado({ cStat, xMotivo }, { ...base, documentos }) };
  }
  if (res.status === 200 || res.status === 404) {
    const nada = erros.find((e) => contem(vazio, e.codigo));
    if (nada !== undefined || (erros.length === 0 && situacao === 'NENHUM_DOCUMENTO_LOCALIZADO')) {
      const status = { cStat: nada?.codigo ?? semCodigo, xMotivo: nada?.descricao ?? 'Nenhum documento localizado' };
      return { json, resultado: criarAutorizado(status, { ...base, documentos: [] }) };
    }
  }
  if (!erros.some((e) => CODIGO_ADN.test(e.codigo))) throw fora('sem documentos e sem código de erro');
  if (res.status >= 500) throw fora('do servidor');
  return { json, resultado: rejeicao(json, res.status, operacao, { formato: CODIGO_ADN }) };
}

/** Resposta da consulta por NSU. `nsu` é o da consulta. */
export async function lerDistribuicao(
  res: RespostaTransporte,
  nsu: string,
  comInteressado: boolean,
): Promise<ResultadoNfse<DistribuicaoNfse>> {
  let lido: Awaited<ReturnType<typeof lerLote>>;
  try {
    lido = await lerLote(res, 'distribuicaoDFe', situacoes.distribuicao.fimDaFila, 'E2220');
  } catch (e) {
    if (!(e instanceof ErroRespostaInvalida) || res.status !== 400 || comInteressado) throw e;
    throw new ErroRespostaInvalida(`${e.message}; a consulta foi sem interessado: informe o CNPJ ou o CPF`, {
      cause: e,
      detalhes: { operacao: 'distribuicaoDFe', statusHttp: res.status, codigos: [] },
    });
  }
  const { json, resultado } = lido;
  if (resultado.tipo === 'recusado') return resultado;
  let ultimo = Number(nsu);
  let veio = false;
  for (const d of resultado.valor.documentos) {
    if (d.NSU === undefined) continue;
    ultimo = veio ? Math.max(ultimo, Number(d.NSU)) : Number(d.NSU);
    veio = true;
  }
  return {
    ...resultado,
    valor: { ...resultado.valor, ultNSU: String(ultimo), tipoConsulta: texto(json, 'tipoConsulta') },
  };
}

/** Resposta da consulta de eventos de uma chave. */
export async function lerEventosDistribuidos(
  res: RespostaTransporte,
  chave: string,
): Promise<ResultadoNfse<EventosDistribuidosNfse>> {
  return (await lerLote(res, 'distribuicaoEventos', situacoes.distribuicao.semEventos, 'E2240', chave)).resultado;
}

export interface SincronizacaoNfseOpcoes extends DistribuicaoNfseOpcoes {
  /** O cursor gravado por quem integra: o `ultNSU` do último lote guardado, ou `0` na primeira vez. */
  readonly ultNSU: string | number;
  /**
   * Recebe cada lote com documentos, na ordem. Grave os documentos e `lote.ultNSU` na mesma transação: o próximo lote só
   * é pedido depois que esta função termina, e um erro dela interrompe o laço sem passar adiante. Quem reabre com o
   * cursor gravado recebe de novo só o que não gravou.
   */
  readonly aoReceber: (lote: DistribuicaoNfse) => void | Promise<void>;
  /** Para depois deste número de lotes. Sem valor, vai até o fim da fila. */
  readonly maxLotes?: number;
}

/** Como o laço terminou. `ultNSU` é o cursor do último lote entregue a `aoReceber`. */
export type SincronizacaoNfse =
  /** O ADN não tem mais documentos depois de `ultNSU`. */
  | { readonly motivo: 'fim'; readonly ultNSU: string; readonly lotes: number }
  /** Chegou a `maxLotes`, e pode haver mais. */
  | { readonly motivo: 'limite'; readonly ultNSU: string; readonly lotes: number }
  /** O ADN recusou a consulta (sem procuração, certificado vencido...). */
  | { readonly motivo: 'recusado'; readonly ultNSU: string; readonly lotes: number; readonly recusa: RejeicaoNfse };

/**
 * Percorre a fila do ADN a partir do `ultNSU` que `aoReceber` grava. Nada rodou contra o ADN: os nomes dos campos vêm
 * de uma cópia do Swagger publicada por terceiro, a oficial exige certificado, e a leitura pode falhar. Confira no
 * primeiro lote se veio `outro` sem `arquivoXml`: o cursor passa por ele.
 *
 * O sinete não guarda nada: o cursor é de quem integra. Se o `ArquivoXml` vier com outro nome, não há exceção: o item
 * vira `outro` sem conteúdo, o laço segue até `fim`, e o documento precisa ser pedido de novo pelo NSU. Se for o NSU, o
 * lote não avança e a função lança `ErroRespostaInvalida` antes de chamar `aoReceber`. Erro de transporte ou resposta
 * fora do contrato (inclusive um HTTP 429 sem corpo conhecido) também é exceção, e o que já foi gravado continua
 * valendo.
 *
 * Quanto esperar para chamar de novo depois de `fim` não está no manual de contribuintes. O dos municípios, que é de
 * outra API, pede no mínimo uma hora.
 */
export async function sincronizarDistribuicao(
  cliente: Pick<ClienteNfse, 'distribuicaoDFe'>,
  opcoes: SincronizacaoNfseOpcoes,
): Promise<SincronizacaoNfse> {
  const { aoReceber, maxLotes, ultNSU: inicial, ...consulta } = opcoes;
  if (maxLotes !== undefined && (!Number.isSafeInteger(maxLotes) || maxLotes < 1))
    throw new ErroDeConfiguracao(`maxLotes inválido: ${maxLotes}`);
  let ultNSU = nsuDe(inicial, 'ultNSU');
  let lotes = 0;
  while (maxLotes === undefined || lotes < maxLotes) {
    const r = await cliente.distribuicaoDFe({ ultNSU }, consulta);
    if (r.tipo === 'recusado') return { motivo: 'recusado', ultNSU, lotes, recusa: r };
    if (r.valor.documentos.length === 0) return { motivo: 'fim', ultNSU, lotes };
    // Sem isso, um lote repetido viraria laço infinito contra o ADN.
    if (Number(r.valor.ultNSU) <= Number(ultNSU)) {
      throw new ErroRespostaInvalida('sincronizarDistribuicao: o lote não avança o NSU', {
        detalhes: { operacao: 'sincronizarDistribuicao', ultNSU, recebido: r.valor.ultNSU },
      });
    }
    await aoReceber(r.valor);
    ultNSU = r.valor.ultNSU;
    lotes += 1;
  }
  return { motivo: 'limite', ultNSU, lotes };
}
