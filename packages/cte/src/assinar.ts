/** QR Code e assinatura do CT-e montado, por splice: a string que sai daqui é a que vai para a SEFAZ e para o banco. */

import type { Assinador } from '@sinete/core';
import { ErroDeConfiguracao } from '@sinete/core';
import { assinarXml } from '@sinete/core/xml';
import { lerChaveAcesso } from '@sinete/validators';
import type { CteMontado } from './build/build.ts';
import { cteUrlQrCode } from './endpoints.ts';

const escapeXml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** URL do QR Code (`qrCodCTe`): o endereço da UF do emitente, `chCTe` e `tpAmb` (MOC Visão Geral, item 9.2.1). */
export function qrCodeCte(chave: string, tpAmb: '1' | '2'): string {
  const c = lerChaveAcesso(chave);
  if (!c.ok) throw new ErroDeConfiguracao(`chave de acesso inválida: ${c.erro.mensagem}`);
  const url = cteUrlQrCode(c.valor.uf, tpAmb === '1' ? 'producao' : 'homologacao');
  return `${url}?chCTe=${c.valor.chave}&tpAmb=${tpAmb}`;
}

/**
 * O CT-e montado com o `infCTeSupl` (QR Code) antes do fechamento de `CTe`, pronto para a assinatura. Para assinar em
 * três fases (A3, HSM), passe este texto ao `prepararAssinatura` do `@sinete/core/xml` com o `id` do CT-e.
 */
export function comQrCode(cte: CteMontado): string {
  const fim = '</CTe>';
  if (!cte.xml.endsWith(fim)) throw new ErroDeConfiguracao('CT-e montado fora da forma esperada');
  const qr = escapeXml(qrCodeCte(cte.chave, cte.tpAmb));
  return `${cte.xml.slice(0, -fim.length)}<infCTeSupl><qrCodCTe>${qr}</qrCodCTe></infCTeSupl>${fim}`;
}

/** Assina o CT-e montado (QR Code e `Signature` como último filho de `CTe`) e devolve a string final. */
export async function assinarCte(cte: CteMontado, assinador: Assinador): Promise<string> {
  return assinarXml(comQrCode(cte), { id: cte.id }, assinador);
}
