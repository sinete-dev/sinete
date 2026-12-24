/** Desfecho `recusado` do CT-e, com a dica do catálogo de rejeições quando o código tem curadoria. */

import type { Recusado, StatusSefaz } from '@sinete/core';
import { criarRecusado } from '@sinete/core';
import { completarRecusadoCte } from '../rejeicoes/index.ts';

export function rejeitado(status: StatusSefaz): Recusado {
  return completarRecusadoCte(criarRecusado(status));
}
