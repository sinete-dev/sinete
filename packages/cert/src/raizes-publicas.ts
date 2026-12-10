/**
 * Raízes públicas complementares como dado versionado.
 *
 * Alguns servidores DF-e usam AC pública (Let's Encrypt, GlobalSign, Sectigo) em vez da ICP-Brasil. Quase sempre a raiz
 * já está na loja embarcada da runtime, mas uma geração nova de raiz chega aos servidores antes de chegar às runtimes e
 * aos sistemas: em dez/2026 o `www.nfe.fazenda.gov.br` passou a mandar a cadeia da geração Y da Let's Encrypt (YR2 sob a
 * Root YR) sem a assinatura cruzada pela ISRG Root X1, e Node 22 e Ubuntu 22.04 não conhecem a Root YR.
 *
 * `data/raizes-publicas.json` é gerado por `tools/raizes-publicas/build.ts`, que só aceita uma raiz autoassinada com o
 * SHA-256 da seleção e cuja assinatura cruzada publicada pela AC verifica contra uma raiz que a runtime já embarca.
 */

import { pemTlsIcpBrasil } from './bundle.ts';
import data from './data/raizes-publicas.json' with { type: 'json' };
import { decodificarBase64, pemDoDer } from './pem.ts';

export interface RaizPublicaComplementar {
  readonly id: string;
  readonly subject: string;
  readonly subjectCN: string;
  /** SHA-256 do DER, `AA:BB:...`. */
  readonly sha256: string;
  readonly notBefore: string;
  readonly notAfter: string;
  readonly tipoDeChave: string;
  /** URL de onde o DER foi baixado. */
  readonly fonte: string;
  /** A assinatura cruzada que prova a raiz a partir de uma raiz já embarcada. */
  readonly provadaPor: string;
  /** Por que a raiz entrou. */
  readonly motivo: string;
  readonly der: Uint8Array;
}

/** Versão do dado (data da coleta, `AAAA.MM.DD`). */
export const VERSAO_DAS_RAIZES_PUBLICAS: string = data.versao;

let cache: readonly RaizPublicaComplementar[] | undefined;

/**
 * As raízes públicas complementares, com o DER já decodificado. Cada chamada devolve cópias: os bytes de quem inspeciona
 * nunca são os que o transporte usa, então alterar ou transferir um `der` não mexe na confiança de nenhuma conexão.
 */
export function raizesPublicasComplementares(): readonly RaizPublicaComplementar[] {
  return internas().map((c) => ({ ...c, der: c.der.slice() }));
}

function internas(): readonly RaizPublicaComplementar[] {
  cache ??= data.certificados.map(
    (c): RaizPublicaComplementar => ({
      id: c.id,
      subject: c.subject,
      subjectCN: c.subjectCN,
      sha256: c.sha256,
      notBefore: c.notBefore,
      notAfter: c.notAfter,
      tipoDeChave: c.tipoDeChave,
      fonte: c.fonte,
      provadaPor: c.provadaPor,
      motivo: c.motivo,
      der: decodificarBase64(c.der),
    }),
  );
  return cache;
}

/** As raízes públicas complementares em PEM. */
export function pemTlsRaizesPublicas(): string[] {
  return internas().map((c) => pemDoDer(c.der, 'CERTIFICATE'));
}

/**
 * Tudo o que o sinete soma à loja da runtime para validar o servidor: o conjunto TLS da ICP-Brasil e as raízes públicas
 * complementares. É o que o transporte usa; `acsAdicionais` entra depois, por conta de quem chama.
 */
export function pemConfiancaTls(): string[] {
  return [...pemTlsIcpBrasil(), ...pemTlsRaizesPublicas()];
}
