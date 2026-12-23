/** QR Code e assinatura do CT-e montado, por splice: a string que sai daqui é a que vai para a SEFAZ e para o banco. */

import type { Assinador } from '@sinete/core';
import { ErroDeConfiguracao } from '@sinete/core';
import { assinarXml } from '@sinete/core/xml';
import { assinaturaQrCode } from '@sinete/mdfe';
import { lerChaveAcesso } from '@sinete/validators';
import type { CteMontado } from './build/build.ts';
import type { CteOsMontado } from './build/os.ts';
import type { CteSimplificadoMontado } from './build/simplificado.ts';
import { cteUrlQrCode } from './endpoints.ts';

const escapeXml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * URL do QR Code (`qrCodCTe`): o endereço da UF do emitente, `chCTe` e `tpAmb` (MOC Visão Geral, item 9.2.1), mais o
 * `sign` na contingência off-line (9.2.2). O `sign` vai em Base64 sem codificação de URL, como no exemplo do MOC.
 */
export function qrCodeCte(chave: string, tpAmb: '1' | '2', sign?: string): string {
  const c = lerChaveAcesso(chave);
  if (!c.ok) throw new ErroDeConfiguracao(`chave de acesso inválida: ${c.erro.mensagem}`);
  const url = cteUrlQrCode(c.valor.uf, tpAmb === '1' ? 'producao' : 'homologacao');
  const base = `${url}?chCTe=${c.valor.chave}&tpAmb=${tpAmb}`;
  return sign === undefined ? base : `${base}&sign=${sign}`;
}

/**
 * O CT-e montado, normal, Simplificado ou OS, com o `infCTeSupl` (QR Code) antes do fechamento da raiz, pronto para a assinatura. Para assinar em
 * três fases (A3, HSM), passe este texto ao `prepararAssinatura` do `@sinete/core/xml` com o `id` do CT-e. O CT-e em
 * contingência off-line leva também o `sign` (`assinaturaQrCodeCte`).
 */
export function comQrCode(cte: CteMontado | CteSimplificadoMontado | CteOsMontado, sign?: string): string {
  if (cte.tpEmis === '2' && sign === undefined) {
    throw new ErroDeConfiguracao('CT-e em contingência off-line precisa do sign no QR Code (G215, rejeição 853)');
  }
  if (cte.tpEmis !== '2' && sign !== undefined) {
    throw new ErroDeConfiguracao('só o CT-e em contingência off-line leva sign no QR Code (G216, rejeição 854)');
  }
  const fim = ['</CTe>', '</CTeSimp>', '</CTeOS>'].find((f) => cte.xml.endsWith(f));
  if (fim === undefined) throw new ErroDeConfiguracao('CT-e montado fora da forma esperada');
  const qr = escapeXml(qrCodeCte(cte.chave, cte.tpAmb, sign));
  return `${cte.xml.slice(0, -fim.length)}<infCTeSupl><qrCodCTe>${qr}</qrCodCTe></infCTeSupl>${fim}`;
}

/** `sign` do QR Code: RSA PKCS#1 v1.5 com SHA-1 sobre a chave, com o certificado que assina o CT-e. O do MDF-e é igual. */
export const assinaturaQrCodeCte: (chave: string, assinador: Assinador) => Promise<string> = assinaturaQrCode;

/** Assina o CT-e montado (QR Code e `Signature` como último filho da raiz) e devolve a string final. */
export async function assinarCte(
  cte: CteMontado | CteSimplificadoMontado | CteOsMontado,
  assinador: Assinador,
): Promise<string> {
  const sign = cte.tpEmis === '2' ? await assinaturaQrCodeCte(cte.chave, assinador) : undefined;
  return assinarXml(comQrCode(cte, sign), { id: cte.id }, assinador);
}
