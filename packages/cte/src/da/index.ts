/**
 * `@sinete/cte/da`: DACTE do CT-e, normal e Simplificado, dos seis modais (modelo 57), e DACTE OS (67), a partir do XML autorizado, em A4
 * retrato, pelo Anexo II do MOC CT-e 4.00. Os renderizadores do `@sinete/da` são reexportados para bastar um import. Na publicação do CT-e ele vai para o
 * `@sinete/da/cte` (ADR 0017).
 */

import type { DaOpcoes, Documento } from '@sinete/da';
import { ErroDa } from '@sinete/da';
import { lerProcEvento } from '../services/proc-evento.ts';
import { lerCte } from './entrada.ts';
import type { CancelamentoDacte } from './leiaute.ts';
import { leiauteDacte } from './leiaute.ts';

export type { CodigoErroDa, DaOpcoes, Documento, PdfOpcoes } from '@sinete/da';
export { ErroDa, gerarHtml, gerarPdf, gerarSvg } from '@sinete/da';

export interface DacteOpcoes extends DaOpcoes {
  /** Canhoto no alto da primeira folha (Anexo II, 2.21.5: não é obrigatório). Padrão: `true`. */
  readonly canhoto?: boolean;
  /**
   * Marca de CT-e cancelado: o `procEventoCTe` do cancelamento, que dá o protocolo e a data e tem de ser deste CT-e e
   * registrado (senão, `evento_incompativel`), ou `true` para marcar sem protocolo.
   */
  readonly cancelado?: boolean | string;
}

function cancelamento(chave: string, cancelado: boolean | string): CancelamentoDacte | undefined {
  if (typeof cancelado === 'boolean') return cancelado ? {} : undefined;
  const e = lerProcEvento(cancelado);
  if (e === undefined || e.tpEvento !== '110111' || e.chCTe !== chave) {
    throw new ErroDa('evento_incompativel', 'o evento não é o cancelamento registrado deste CT-e');
  }
  return {
    ...(e.nProt === undefined ? {} : { nProt: e.nProt }),
    ...(e.dhRegEvento === undefined ? {} : { dhRegEvento: e.dhRegEvento }),
  };
}

/** DACTE a partir do `cteProc`, do `cteSimpProc` ou do `cteOSProc`, ou do CT-e assinado que ainda não tem protocolo (contingência off-line e prévia). */
export function dacte(xml: string, opcoes: DacteOpcoes = {}): Documento {
  const vista = lerCte(xml);
  const cancelado = cancelamento(vista.chave, opcoes.cancelado ?? false);
  return leiauteDacte(vista, {
    ...(opcoes.logo === undefined ? {} : { logo: opcoes.logo }),
    canhoto: opcoes.canhoto ?? true,
    ...(cancelado === undefined ? {} : { cancelamento: cancelado }),
  });
}
