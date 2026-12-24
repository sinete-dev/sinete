/**
 * Envio sem resposta e duplicidade na autorização do CT-e.
 *
 * A chave contém o `cCT` e o número, e o `digVal` do protocolo é o DigestValue do conteúdo autorizado. Reenviar os mesmos
 * bytes é seguro: a SEFAZ autoriza ou devolve 204. Gerar outro `cCT` para o mesmo número cria outro CT-e, que cai em 539
 * se o primeiro foi autorizado. Por isso, depois de um timeout ou de um 204, consulte a chave aqui e siga a `acao`.
 *
 * A substituição é a exceção: a regra do CT-e já substituído (G082, 570) vem antes da duplicidade, e o reenvio de uma
 * substituição autorizada volta com 570. Depois dele, consulte a chave também.
 *
 * "Não consta" não prova que um envio sem resposta se perdeu: ele ainda pode ser autorizado. Só apague o XML quando nenhum
 * envio destes bytes ficou sem resposta, nem voltou com 204, 218, 539 ou 999, ou quando a recusa é do conteúdo.
 *
 * Fontes: MOC CT-e 4.00 Anexo I, regras G157 (539) e G158 (204); Visão Geral, item 4.5.5 (L04 a L06).
 */

import type { Recusado } from '@sinete/core';
import { criarAutorizado } from '@sinete/core';
import type { ClienteCte, ConsultaCte, EnvioOpcoes, ResultadoAutorizacao, ResultadoConsulta } from './cliente.ts';
import { cstatEm } from './cstat.ts';
import { lerCteAssinado } from './proc.ts';

type Situacao = ConsultaCte['situacao'];

export type ResolucaoEnvio =
  /** A chave consta com o mesmo conteúdo: `resultado` traz o protocolo e o `cteProc`. */
  | { readonly acao: 'concluida'; readonly situacao: Situacao; readonly resultado: ResultadoAutorizacao }
  /** O CT-e não consta (217): reenvie `cteAssinado`, os mesmos bytes. */
  | { readonly acao: 'reenviar'; readonly cteAssinado: string }
  /** Recusa por CT-e já substituído (570), e a chave deste não consta: não reenvie. É de outro substituto se nenhum envio
   * destes bytes ficou sem resposta. Senão, guarde o XML e consulte de novo. */
  | { readonly acao: 'recusada'; readonly motivo: Recusado }
  /**
   * O número é de outro CT-e: a mesma chave com outro conteúdo ou outra chave (539 no envio, 216 ou 600 na consulta;
   * `chCTe` sai do `xMotivo` quando ele a traz). Não reenvie: recupere o CT-e registrado e descarte o local.
   */
  | {
      readonly acao: 'divergente';
      readonly chCTe?: string;
      readonly consulta?: ResultadoConsulta;
      readonly motivo: Recusado | ResultadoConsulta;
    }
  /** A chave consta, mas sem `digVal` no protocolo: nada prova que o conteúdo é o destes bytes. Não reenvie nem descarte. */
  | { readonly acao: 'sem-prova'; readonly situacao: Situacao; readonly consulta: ResultadoConsulta }
  /** A consulta não decidiu (serviço paralisado, chave com mais de seis meses, sem protocolo): tente depois. */
  | { readonly acao: 'indefinida'; readonly resultado: ResultadoConsulta };

/** G082: o CT-e já tem substituto autorizado, que pode ser este mesmo. */
const JA_SUBSTITUIDO = '570';

// O exemplo da G157 traz a chave com um colchete a mais na frente (`[chCTe: [9999...]`).
const CHAVE_NO_MOTIVO = /\[\s*chCTe\s*:\s*\[?\s*([0-9]{6}[0-9A-Z]{12}[0-9]{26})\s*\]/i;

/** Chave que a SEFAZ informa no `xMotivo` da rejeição 539, se houver. */
export function chaveDaDuplicidade(xMotivo: string): string | undefined {
  return CHAVE_NO_MOTIVO.exec(xMotivo)?.[1]?.toUpperCase();
}

function divergente(motivo: Recusado, consulta?: ResultadoConsulta): ResolucaoEnvio {
  const chCTe = chaveDaDuplicidade(motivo.xMotivo);
  return {
    acao: 'divergente',
    motivo,
    ...(chCTe === undefined ? {} : { chCTe }),
    ...(consulta === undefined ? {} : { consulta }),
  };
}

/**
 * Resolve uma autorização sem resposta, ou respondida com 204, 218, 539, 570 ou 999, consultando a chave do CT-e assinado. `anterior` é
 * o desfecho do envio, quando houve um.
 */
export async function resolverEnvioSemResposta(
  cliente: ClienteCte,
  cteAssinado: string,
  anterior?: ResultadoAutorizacao,
  opcoes?: EnvioOpcoes,
): Promise<ResolucaoEnvio> {
  const a = lerCteAssinado(cteAssinado);
  const chave = a.id.slice(3);
  if (anterior?.tipo === 'recusado' && cstatEm(anterior.cStat, 'duplicidadeChaveDiferente')) {
    return divergente(anterior);
  }
  const consulta = await cliente.consultar(chave, cteAssinado, opcoes);
  if (consulta.tipo === 'recusado') {
    if (cstatEm(consulta.cStat, 'naoConsta') && anterior?.tipo === 'recusado' && anterior.cStat === JA_SUBSTITUIDO) {
      return { acao: 'recusada', motivo: anterior };
    }
    if (cstatEm(consulta.cStat, 'naoConsta')) return { acao: 'reenviar', cteAssinado: a.xml };
    if (cstatEm(consulta.cStat, 'outroCteNoNumero')) return divergente(consulta, consulta);
    return { acao: 'indefinida', resultado: consulta };
  }
  if (consulta.tipo !== 'autorizado') return { acao: 'indefinida', resultado: consulta };
  const { protocolo: p, situacao, digValConfere } = consulta.valor;
  if (p === undefined) return { acao: 'indefinida', resultado: consulta };
  if (p.digVal === undefined) return { acao: 'sem-prova', situacao, consulta };
  if (digValConfere !== true) return { acao: 'divergente', chCTe: chave, consulta, motivo: consulta };
  return { acao: 'concluida', situacao, resultado: criarAutorizado({ cStat: p.cStat, xMotivo: p.xMotivo }, p) };
}
