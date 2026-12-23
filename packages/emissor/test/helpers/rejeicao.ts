import type { TipoDocumento, TransmissaoStore } from '../../src/index.ts';
import { resumo } from '../../src/recusa-pendente.ts';

/** Grava no store a rejeição da SEFAZ aos bytes pendentes de `ref`, como o emissor faz quando eles ficam. */
export async function gravarRejeicao(store: TransmissaoStore, tipo: TipoDocumento, ref: string): Promise<void> {
  const digest = await resumo((await store.ler(tipo, ref))?.xml ?? '');
  await store.registrarRecusa?.(tipo, ref, { digest, cStat: '999', xMotivo: 'Erro não catalogado' }, 1e12);
}
