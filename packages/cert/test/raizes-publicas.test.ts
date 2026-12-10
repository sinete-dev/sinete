import { describe, expect, test } from 'bun:test';
import { createHash, X509Certificate } from 'node:crypto';
import data from '../src/data/raizes-publicas.json' with { type: 'json' };
import {
  lerCertificado,
  pemConfiancaTls,
  pemTlsIcpBrasil,
  pemTlsRaizesPublicas,
  raizesPublicasComplementares,
  VERSAO_DAS_RAIZES_PUBLICAS,
} from '../src/index.ts';

describe('raízes públicas complementares', () => {
  test('versão e proveniência', () => {
    expect(VERSAO_DAS_RAIZES_PUBLICAS).toMatch(/^\d{4}\.\d{2}\.\d{2}$/);
    for (const c of raizesPublicasComplementares()) {
      expect(c.fonte).toStartWith('https://letsencrypt.org/certs/');
      expect(c.provadaPor).toContain('ISRG Root X');
      expect(c.motivo.length).toBeGreaterThan(0);
    }
  });

  test("Root YR da geração Y da Let's Encrypt", () => {
    const raizes = raizesPublicasComplementares();
    expect(raizes.map((c) => c.subjectCN)).toEqual(['Root YR']);
    // Cópias a cada chamada: estragar o DER devolvido não muda o PEM que o transporte usa.
    const antes = pemTlsRaizesPublicas();
    const outra = raizesPublicasComplementares();
    expect(outra).not.toBe(raizes);
    expect(outra[0]?.der).not.toBe(raizes[0]?.der);
    raizes[0]?.der.fill(0);
    expect(pemTlsRaizesPublicas()).toEqual(antes);
  });

  test('SHA-256, validade e titular declarados conferem com o DER, e a raiz é autoassinada', () => {
    for (const c of raizesPublicasComplementares()) {
      const x = new X509Certificate(c.der);
      expect(x.fingerprint256).toBe(c.sha256);
      expect(createHash('sha256').update(c.der).digest('hex').toUpperCase()).toBe(c.sha256.replace(/:/g, ''));
      expect(lerCertificado(c.der).notAfterIso).toBe(c.notAfter);
      expect(x.subject).toContain(c.subjectCN);
      expect(x.issuer).toBe(x.subject);
      expect(x.verify(x.publicKey)).toBe(true);
    }
  });

  test('pemConfiancaTls junta o conjunto ICP-Brasil e as raízes públicas, nessa ordem', () => {
    const publicas = pemTlsRaizesPublicas();
    expect(publicas).toHaveLength(data.certificados.length);
    for (const p of publicas) expect(() => new X509Certificate(p)).not.toThrow();
    expect(pemConfiancaTls()).toEqual([...pemTlsIcpBrasil(), ...publicas]);
  });
});
