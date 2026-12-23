/** Classe de cada `cStat` do CT-e por dado versionado (`data/cstat.json`). O que não está na tabela é rejeição. */

import tabela from '../data/cstat.json' with { type: 'json' };

export type CStatClasseCte =
  | 'autorizado'
  | 'cancelado'
  | 'servicoEmOperacao'
  | 'eventoRegistrado'
  | 'duplicidade'
  | 'duplicidadeChaveDiferente'
  | 'naoConsta'
  | 'outroCteNoNumero';

const CLASSES: Readonly<Record<CStatClasseCte, readonly string[]>> = tabela;

/** O `cStat` pertence à classe da tabela do CT-e. */
export function cstatEm(cStat: string, classe: CStatClasseCte): boolean {
  return CLASSES[classe].includes(cStat);
}
