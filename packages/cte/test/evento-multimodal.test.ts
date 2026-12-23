/** Registro do multimodal (110160, MOC Visão Geral 6.3), contra o simulador. */
import { beforeAll, expect, test } from 'bun:test';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type { RegistroMultimodalCte } from '../src/index.ts';
import { recuperarEventoRegistrado } from '../src/index.ts';
import { procEventoCTeElement } from '../src/schemas/eventos/4.00.ts';
import { chaveDoc, cte } from './helpers/cte.ts';
import { MULTIMODAL } from './helpers/modais.ts';
import { autorizado, cenario, certificado, codigo, ocorrencias } from './helpers/sim.ts';

let c: CertificadoSintetico;
beforeAll(async () => {
  c = await certificado();
}, 60_000);

const registro = (chave: string, extra: Partial<RegistroMultimodalCte> = {}): RegistroMultimodalCte => ({
  chave,
  nSeqEvento: 1,
  xRegistro: 'Trecho rodoviario com nota fiscal de servico, sem ressalvas',
  nDoc: '123',
  ...extra,
});

test('os registros se somam no CT-e multimodal, e o cancelado não aceita outro', async () => {
  const { cliente, chave, nProt } = await autorizado(c, cte({ multimodal: MULTIMODAL }));
  const r = await cliente.registroMultimodal(registro(chave));
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  expect(r.cStat).toBe('135');
  expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
  expect(r.valor.procEventoCTe).toContain('<descEvento>Registro Multimodal</descEvento>');
  expect(codigo(await cliente.registroMultimodal(registro(chave, { nSeqEvento: 2 })))).toBe('autorizado 135');
  expect(codigo(await cliente.registroMultimodal(registro(chave, { nSeqEvento: 2 })))).toBe('recusado 631');
  expect((await recuperarEventoRegistrado(cliente, chave, { tpEvento: '110160', nSeqEvento: 2 })).registrado).toBe(
    true,
  );
  await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
  expect(codigo(await cliente.registroMultimodal(registro(chave, { nSeqEvento: 3 })))).toBe('recusado 218');
});

test('só no modal multimodal', async () => {
  const { cliente, chave } = await autorizado(c);
  expect(codigo(await cliente.registroMultimodal(registro(chave)))).toBe('recusado 679');
});

test('confere o pedido antes de enviar', async () => {
  const { cliente } = cenario(c);
  const chave = chaveDoc(1, '57');
  const ruim = registro(chave, { nSeqEvento: 21, xRegistro: 'curto', nDoc: 'A1' });
  expect((await ocorrencias(cliente.registroMultimodal(ruim))).map((o) => o.split(' ')[0])).toEqual([
    'nSeqEvento',
    'xRegistro',
    'nDoc',
  ]);
});
