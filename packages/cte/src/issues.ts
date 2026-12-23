/**
 * Coletor de ocorrências de validação (`Ocorrencia` do core). O montador junta todas antes de decidir, em vez de parar
 * na primeira. A mensagem de cada ocorrência de regra de negócio termina com a regra do MOC e o `cStat` que a SEFAZ
 * devolveria.
 */

import type { Ocorrencia, OrigemOcorrencia } from '@sinete/core';

export const CODIGOS_OCORRENCIA_CTE = [
  'campo_obrigatorio',
  'campo_invalido',
  'decimal_invalido',
  'combinacao_invalida',
  'serie_invalida',
  'documento_invalido',
  'ie_invalida',
  'chave_invalida',
  'municipio_uf_divergente',
  'duplicado',
  'cfop_invalido',
  'tomador_invalido',
  'valor_divergente',
  'ibscbs_invalido',
  'aliquota_desconhecida',
  'contingencia_invalida',
  'schema',
] as const;

export type CodigoOcorrenciaCte = (typeof CODIGOS_OCORRENCIA_CTE)[number];

/** Regra do MOC e o cStat que ela devolve (`['G049', '676']`). */
export type RegraMoc = readonly [regra: string, cStat: string];

export class Issues {
  readonly list: Ocorrencia[];

  constructor() {
    this.list = [];
  }

  /** Ocorrência sobre a entrada, a não ser que `origem` diga outra coisa (ADR 0011). */
  add(caminho: string, code: CodigoOcorrenciaCte, mensagem: string, origem: OrigemOcorrencia = 'entrada'): void {
    this.list.push({ caminho, code, mensagem, origem });
  }

  /** Ocorrência de uma regra do MOC: a mensagem termina com a regra e o `cStat` (`(G049, rejeição 676)`). */
  regra(caminho: string, code: CodigoOcorrenciaCte, mensagem: string, regra: RegraMoc): void {
    this.add(caminho, code, `${mensagem} (${regra[0]}, rejeição ${regra[1]})`);
  }

  /** Ocorrência de um validador (CNPJ, CPF, IE), com a regra e o `cStat` acrescentados à mensagem. */
  validador(ocorrencia: Ocorrencia, regra?: RegraMoc): void {
    const sufixo = regra === undefined ? '' : ` (${regra[0]}, rejeição ${regra[1]})`;
    this.list.push({ ...ocorrencia, mensagem: `${ocorrencia.mensagem}${sufixo}`, origem: 'entrada' });
  }
}
