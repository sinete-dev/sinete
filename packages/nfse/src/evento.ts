/**
 * Pedido de registro de evento (`pedRegEvento`, Anexo II): montagem validada no XSD vigente e assinatura por splice.
 *
 * O sinete monta o cancelamento (e101101) e a solicitação de análise fiscal para cancelamento (e101103), que são os
 * eventos do próprio emitente, e a manifestação de quem não emitiu a nota: confirmação e rejeição do prestador, do
 * tomador e do intermediário (e202201, e203202, e204203, e202205, e203206 e e204207). A confirmação tácita (e205204) e a
 * anulação da rejeição (e205208) são do município e não têm montagem. O cancelamento por substituição (e105102) não é pedido pelo contribuinte: a Sefin o
 * registra sozinha quando recebe uma DPS com o grupo `subst` (ver `ClienteNfse.substituir`).
 */

import type { Ambiente, Assinador, Ocorrencia, Relogio } from '@sinete/core';
import { ErroDeConfiguracao, formatarVerProc, tpAmbDoAmbiente } from '@sinete/core';
import { assinarXml } from '@sinete/core/xml';
import type { ElementoRaiz } from '@sinete/schemas';
import { ErroSerializacao, serializarRaiz } from '@sinete/schemas';
import type {
  TCInfPedReg,
  TSCodJustAnaliseFiscalCanc,
  TSCodJustCanc,
  TSCodMotivoRejeicao,
} from '@sinete/schemas/nfse/1.01-20260727';
import { DECLARACAO_XML, dataHora, validarNoSchema } from './build.ts';
import type { InscricaoFederal } from './codigos.ts';
import { idPedidoEvento, lerChaveNfse, TIPOS_EVENTO } from './codigos.ts';
import type { VersaoLeiauteNfse } from './leiaute.ts';
import { leiauteVigente, leiauteVigente102, versaoLeiauteDe } from './leiaute.ts';
import { VERSAO_PACOTE } from './versao-gerada.ts';

export interface PedidoEventoOpcoes {
  readonly ambiente: Ambiente;
  /** Relógio de emissão: `dhEvento` e escolha do leiaute. */
  readonly relogio: Relogio;
  /** Versão do leiaute do pedido. Padrão `1.01`. */
  readonly versaoLeiaute?: VersaoLeiauteNfse;
  /** Versão do aplicativo (`verAplic`, até 20 caracteres). Padrão `sinete <versão do @sinete/nfse>` (`formatarVerProc`). */
  readonly verAplic?: string;
  /** Fuso do `dhEvento` em minutos. Padrão -180. */
  readonly deslocamentoMin?: number;
}

/** Cancelamento (e101101): 1 erro na emissão, 2 serviço não prestado, 9 outros; motivo com 15 a 255 caracteres. */
export interface CancelamentoPedido {
  readonly chave: string;
  readonly autor: InscricaoFederal;
  readonly cMotivo: TSCodJustCanc;
  readonly xMotivo: string;
}

/** Solicitação de análise fiscal para cancelamento (e101103), quando o prazo de cancelamento do município passou. */
export interface AnaliseFiscalPedido {
  readonly chave: string;
  readonly autor: InscricaoFederal;
  readonly cMotivo: TSCodJustAnaliseFiscalCanc;
  readonly xMotivo: string;
}

/** Em que parte da nota está quem se manifesta. */
export type PapelNaNfse = 'prestador' | 'tomador' | 'intermediario';

interface ManifestacaoBase {
  readonly chave: string;
  /** Quem se manifesta: a inscrição que está na nota, no papel informado. */
  readonly autor: InscricaoFederal;
  /** Papel do autor na nota. Quem a emitiu não se manifesta (Anexo II, RN EVENTOSxEVENTOS). */
  readonly papel: PapelNaNfse;
}

/** Confirmação da NFS-e por quem não a emitiu (e202201, e203202 ou e204203, pelo papel). */
export interface ConfirmacaoPedido extends ManifestacaoBase {
  readonly manifestacao: 'confirmacao';
}

/** Rejeição da NFS-e por quem não a emitiu (e202205, e203206 ou e204207, pelo papel). Não cancela a nota. */
export interface RejeicaoPedido extends ManifestacaoBase {
  readonly manifestacao: 'rejeicao';
  /**
   * 1 nota em duplicidade, 2 nota já emitida pelo tomador, 3 não ocorrência do fato gerador, 4 erro na responsabilidade
   * tributária, 5 erro no valor do serviço, nas deduções, no serviço prestado ou na data do fato gerador, 9 outros.
   */
  readonly cMotivo: TSCodMotivoRejeicao;
  /** De 15 a 255 caracteres. Obrigatório com `cMotivo` 9 (E1944, E1949 e E1954). */
  readonly xMotivo?: string;
}

/** Manifestação de quem recebeu a nota: confirmação ou rejeição. */
export type ManifestacaoPedido = ConfirmacaoPedido | RejeicaoPedido;

export interface PedidoEventoMontado {
  readonly xml: string;
  /** Id do `infPedReg` (`PRE` + chave + código do evento). */
  readonly id: string;
  readonly chave: string;
  readonly tpEvento: string;
  readonly modulo: string;
}

export type ResultadoPedidoEvento =
  | { readonly ok: true; readonly valor: PedidoEventoMontado }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

type Detalhe = Partial<TCInfPedReg>;

/** Código, nome no `xDesc` e regra do motivo (Anexo II) de cada manifestação. */
const MANIFESTACOES = {
  prestador: { nome: 'Prestador', confirmacao: '202201', rejeicao: '202205', regraDoMotivo: 'E1944' },
  tomador: { nome: 'Tomador', confirmacao: '203202', rejeicao: '203206', regraDoMotivo: 'E1949' },
  intermediario: { nome: 'Intermediário', confirmacao: '204203', rejeicao: '204207', regraDoMotivo: 'E1954' },
} as const;

function montar(
  chave: string,
  autor: InscricaoFederal,
  tpEvento: string,
  detalhe: Detalhe,
  options: PedidoEventoOpcoes,
): ResultadoPedidoEvento {
  try {
    lerChaveNfse(chave);
  } catch (e) {
    return { ok: false, ocorrencias: [{ caminho: 'chave', code: 'chave_invalida', mensagem: (e as Error).message }] };
  }
  const verAplic = options.verAplic ?? formatarVerProc('sinete', VERSAO_PACOTE);
  if (verAplic.length === 0 || verAplic.length > 20)
    throw new ErroDeConfiguracao('verAplic precisa ter de 1 a 20 caracteres');
  const versao = versaoLeiauteDe(options.versaoLeiaute);
  const { vigencia, leiaute } =
    versao === '1.02'
      ? leiauteVigente102(options.ambiente, options.relogio)
      : leiauteVigente(options.ambiente, options.relogio);
  // Os eventos que o sinete monta têm a mesma forma nas duas versões.
  const raiz = leiaute.pedRegEventoElement as ElementoRaiz<{ versao: string; infPedReg: TCInfPedReg }>;
  const id = idPedidoEvento(chave, tpEvento);
  const inf = {
    Id: id,
    tpAmb: tpAmbDoAmbiente(options.ambiente),
    verAplic,
    dhEvento: dataHora(options.relogio, options.deslocamentoMin),
    chNFSe: chave,
    ...(autor.CNPJ !== undefined ? { CNPJAutor: autor.CNPJ } : { CPFAutor: autor.CPF }),
    ...detalhe,
  } as TCInfPedReg;
  let corpo: string;
  try {
    corpo = serializarRaiz(raiz, { versao, infPedReg: inf });
  } catch (e) {
    if (!(e instanceof ErroSerializacao)) throw e;
    return { ok: false, ocorrencias: [{ caminho: e.caminho, code: 'schema', mensagem: e.message }] };
  }
  const xml = DECLARACAO_XML + corpo;
  const schema = validarNoSchema(raiz, xml);
  if (schema.length > 0) return { ok: false, ocorrencias: schema };
  return { ok: true, valor: { xml, id, chave, tpEvento, modulo: vigencia.modulo } };
}

/** Pedido de cancelamento da NFS-e (e101101). */
export function montarPedidoCancelamento(p: CancelamentoPedido, opcoes: PedidoEventoOpcoes): ResultadoPedidoEvento {
  return montar(
    p.chave,
    p.autor,
    TIPOS_EVENTO.cancelamento,
    { e101101: { xDesc: 'Cancelamento de NFS-e', cMotivo: p.cMotivo, xMotivo: p.xMotivo } },
    opcoes,
  );
}

/** Pedido de análise fiscal para cancelamento (e101103). */
export function montarPedidoAnaliseFiscal(p: AnaliseFiscalPedido, opcoes: PedidoEventoOpcoes): ResultadoPedidoEvento {
  return montar(
    p.chave,
    p.autor,
    TIPOS_EVENTO.solicitacaoAnaliseFiscal,
    {
      e101103: {
        xDesc: 'Solicitação de Análise Fiscal para Cancelamento de NFS-e',
        cMotivo: p.cMotivo,
        xMotivo: p.xMotivo,
      },
    },
    opcoes,
  );
}

/**
 * Pedido de manifestação da NFS-e por quem não a emitiu: a confirmação ou a rejeição, com o código do evento escolhido
 * pelo papel do autor. Só monta e valida: quem emitiu a nota e o que já foi registrado nela a Sefin confere.
 */
export function montarPedidoManifestacao(p: ManifestacaoPedido, opcoes: PedidoEventoOpcoes): ResultadoPedidoEvento {
  const m = Object.hasOwn(MANIFESTACOES, p.papel) ? MANIFESTACOES[p.papel] : undefined;
  if (m === undefined) throw new ErroDeConfiguracao(`papel inválido: ${String(p.papel)}`);
  if (p.manifestacao !== 'confirmacao' && p.manifestacao !== 'rejeicao')
    throw new ErroDeConfiguracao(`manifestação inválida: ${String((p as { manifestacao: unknown }).manifestacao)}`);
  const tpEvento = m[p.manifestacao];
  if (p.manifestacao === 'confirmacao') {
    const detalhe = { [`e${tpEvento}`]: { xDesc: `Manifestação de NFS-e - Confirmação do ${m.nome}` } };
    return montar(p.chave, p.autor, tpEvento, detalhe, opcoes);
  }
  if (p.cMotivo === '9' && p.xMotivo === undefined)
    return {
      ok: false,
      ocorrencias: [
        {
          caminho: 'xMotivo',
          code: 'campo_obrigatorio',
          mensagem: `o motivo 9 (outros) exige a descrição em xMotivo (${m.regraDoMotivo})`,
        },
      ],
    };
  const detalhe = {
    [`e${tpEvento}`]: {
      xDesc: `Manifestação de NFS-e - Rejeição do ${m.nome}`,
      cMotivo: p.cMotivo,
      ...(p.xMotivo === undefined ? {} : { xMotivo: p.xMotivo }),
    },
  };
  return montar(p.chave, p.autor, tpEvento, detalhe, opcoes);
}

/** Assina o pedido (Reference para o `infPedReg`). A string devolvida é a que vai para a Sefin. */
export async function assinarPedidoEvento(pedido: PedidoEventoMontado, assinador: Assinador): Promise<string> {
  return assinarXml(pedido.xml, { id: pedido.id }, assinador);
}
