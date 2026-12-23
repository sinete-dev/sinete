/** Prazo da NF-e emitida em contingência com a autorização por vir (Ajuste SINIEF 07/05, cláusula décima primeira). */

import { relogioFixo } from '@sinete/core';
import contingencia from '../data/contingencia.json' with { type: 'json' };
import type { Instante } from '../time.ts';

/**
 * Até quando transmitir a NF-e emitida em contingência com EPEC (`tpEmis` 4) ou em formulário de segurança (`tpEmis` 5
 * e 2): 168 horas depois da emissão (`dhEmi`). É um teto: a transmissão é devida assim que o problema técnico acaba, e
 * a legislação da UF pode dar prazo menor. A off-line (`tpEmis` 9) tem outro prazo, até o primeiro dia útil seguinte.
 */
export function prazoContingencia(emitidaEm: Instante): Instante {
  return relogioFixo(emitidaEm.getTime() + contingencia.prazoTransmissao.horas * 3_600_000).agora();
}
