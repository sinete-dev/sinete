/**
 * O dataset embarcado com o redutor de compras governamentais que a Calculadora offline traz (0, sem data de fim), no
 * lugar do oficial. As respostas gravadas dela foram calculadas assim; também isola a redistribuição do art. 473, que
 * não depende do redutor, e permite exercitar os anos em que o Senado ainda não o fixou.
 */
import type { DatasetIbsCbs } from '@sinete/ibs-cbs-dados';
import { carregarDataset } from '@sinete/ibs-cbs-dados';
import { DATASET_EMBARCADO } from '@sinete/ibs-cbs-dados/embarcado';

export function datasetDaCalculadora(): DatasetIbsCbs {
  return carregarDataset({
    ...DATASET_EMBARCADO,
    tabelas: {
      ...DATASET_EMBARCADO.tabelas,
      redutorCompraGov: [{ chave: '2026-01-01', pRedutor: '0', vigencia: { inicio: '2026-01-01', fim: null } }],
    },
  });
}
