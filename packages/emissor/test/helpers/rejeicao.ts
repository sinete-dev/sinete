import type { TipoDocumento, TransmissaoStore } from '../../src/index.ts';

/** Anota nos bytes pendentes de `ref` que a SEFAZ os rejeitou, como o emissor faz quando eles ficam. */
export async function gravarRejeicao(store: TransmissaoStore, tipo: TipoDocumento, ref: string): Promise<void> {
  const trava = await store.travar(tipo, ref, 60_000);
  if (trava === undefined) throw new Error('o documento está travado');
  await store.anotarEnvios?.(trava, '{"recibos":[],"julgado":true}');
  await store.soltar(trava);
}
