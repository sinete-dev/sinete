/**
 * Raízes TLS para ler os portais oficiais: as da runtime mais as públicas complementares do `@sinete/cert` (a Root YR da
 * Let's Encrypt, sem a qual o www.nfe.fazenda.gov.br falha com "unable to get local issuer certificate"). Lê o dado
 * versionado, e não o pacote, porque o workflow do vigia roda sem `bun install` nem build.
 */
import { rootCertificates } from 'node:tls';
import raizes from '../../../packages/cert/src/data/raizes-publicas.json' with { type: 'json' };

const pemDe = (der: string): string =>
  `-----BEGIN CERTIFICATE-----\n${der.replace(/(.{64})(?=.)/g, '$1\n')}\n-----END CERTIFICATE-----\n`;

/** Opção `tls` do `fetch` do Bun. `ca` substitui a loja da runtime, por isso ela vai junto. */
export const TLS_DOS_PORTAIS: { readonly ca: string[] } = {
  ca: [...rootCertificates, ...raizes.certificados.map((c) => pemDe(c.der))],
};
