#!/usr/bin/env bun
/**
 * Gera `packages/cert/src/data/raizes-publicas.json`, as raízes públicas complementares do @sinete/cert.
 *
 * São raízes de ACs públicas que servidores DF-e já usam e que a loja embarcada das runtimes ainda não traz (a geração Y
 * da Let's Encrypt não está no Node 22 nem no Ubuntu 22.04). Cada raiz da `selecao.json` só entra se:
 *
 * - o SHA-256 do DER baixado bate com o declarado na seleção;
 * - for autoassinada;
 * - a assinatura cruzada publicada pela própria AC tiver a mesma chave pública e verificar contra uma raiz que a runtime
 *   já embarca (`cruzadaPor`). Assim a confiança nova é provada a partir de uma confiança que já existia.
 *
 * Uso:
 *   bun tools/raizes-publicas/build.ts --retrieved-at 2026-12-10
 *   bun tools/raizes-publicas/build.ts --retrieved-at 2026-12-10 --check   # só compara com o arquivo versionado
 */
import { createHash, X509Certificate } from 'node:crypto';
import path from 'node:path';
import tls from 'node:tls';
import { parseArgs } from 'node:util';
import selecao from './selecao.json' with { type: 'json' };

const root = path.resolve(import.meta.dir, '../..');
const OUT = path.join(root, 'packages/cert/src/data/raizes-publicas.json');

const { values: args } = parseArgs({
  options: {
    'retrieved-at': { type: 'string' },
    out: { type: 'string', default: OUT },
    check: { type: 'boolean', default: false },
  },
});
const retrievedAt = args['retrieved-at'];
if (!retrievedAt || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedAt)) {
  console.error('informe --retrieved-at AAAA-MM-DD (data em que as raízes foram baixadas)');
  process.exit(2);
}

async function baixar(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const spki = (c: X509Certificate): string => c.publicKey.export({ type: 'spki', format: 'der' }).toString('hex');
const cn = (dn: string): string => /CN=([^\n,]+)/.exec(dn)?.[1] ?? '';
const embarcadas = tls.rootCertificates.map((p) => new X509Certificate(p));

const certificados = [];
for (const s of selecao.raizes) {
  const der = await baixar(s.url);
  const x = new X509Certificate(der);
  // O pino vale para os bytes gravados (x.raw), não só para o certificado lido: uma resposta em PEM passaria no
  // fingerprint do X509Certificate e gravaria texto no lugar do DER.
  const sha256 = createHash('sha256').update(x.raw).digest('hex').toUpperCase().match(/../g)?.join(':');
  if (sha256 !== s.sha256) throw new Error(`${s.id}: SHA-256 ${sha256} diverge de ${s.sha256}`);
  if (x.subject !== x.issuer || !x.verify(x.publicKey)) throw new Error(`${s.id}: não é autoassinada`);
  const ancora = embarcadas.find((c) => cn(c.subject) === s.cruzadaPor);
  if (!ancora) throw new Error(`${s.id}: ${s.cruzadaPor} não está na loja embarcada desta runtime`);
  const cruzada = new X509Certificate(await baixar(s.urlDaCruzada));
  if (spki(cruzada) !== spki(x)) throw new Error(`${s.id}: a cruzada tem outra chave pública`);
  if (!cruzada.verify(ancora.publicKey)) throw new Error(`${s.id}: a cruzada não verifica contra ${s.cruzadaPor}`);
  certificados.push({
    id: s.id,
    subject: x.subject.replace(/\n/g, ', '),
    subjectCN: cn(x.subject),
    sha256: x.fingerprint256,
    notBefore: new Date(x.validFrom).toISOString().replace('.000Z', 'Z'),
    notAfter: new Date(x.validTo).toISOString().replace('.000Z', 'Z'),
    tipoDeChave:
      x.publicKey.asymmetricKeyType === 'ec'
        ? `EC ${x.publicKey.asymmetricKeyDetails?.namedCurve}`
        : `RSA ${x.publicKey.asymmetricKeyDetails?.modulusLength}`,
    fonte: s.url,
    provadaPor: `${s.urlDaCruzada} (mesma chave, assinada pela ${s.cruzadaPor})`,
    motivo: s.motivo,
    der: x.raw.toString('base64'),
  });
}

const text = `${JSON.stringify(
  {
    $comment:
      'Gerado por tools/raizes-publicas/build.ts; não edite à mão. O nível do release segue o ADR 0016, seção 3 (acrescentar uma AC é patch).',
    versaoDoFormato: 1,
    versao: retrievedAt.replace(/-/g, '.'),
    coletadoEm: retrievedAt,
    certificados,
  },
  null,
  2,
)}\n`;

if (args.check) {
  const atual = await Bun.file(args.out).text();
  if (atual !== text) {
    console.error(`${path.relative(root, args.out)} diverge do que a fonte gera; rode sem --check e revise o diff`);
    process.exit(1);
  }
  console.log('raizes-publicas.json confere com a fonte');
} else {
  await Bun.write(args.out, text);
  console.log(`escrito ${path.relative(root, args.out)} (${certificados.length} raízes)`);
}
