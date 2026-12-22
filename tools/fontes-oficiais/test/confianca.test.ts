import { expect, test } from 'bun:test';
import { X509Certificate } from 'node:crypto';
import { rootCertificates } from 'node:tls';
import raizes from '../../../packages/cert/src/data/raizes-publicas.json' with { type: 'json' };
import { TLS_DOS_PORTAIS } from '../src/confianca.ts';

test('confia nas raízes da runtime e nas públicas complementares', () => {
  const { ca } = TLS_DOS_PORTAIS;
  expect(ca.length).toBe(rootCertificates.length + raizes.certificados.length);
  expect(rootCertificates.length).toBeGreaterThan(50);
  const digitais = ca.slice(rootCertificates.length).map((pem) => new X509Certificate(pem).fingerprint256);
  expect(digitais).toEqual(raizes.certificados.map((c) => c.sha256));
});
