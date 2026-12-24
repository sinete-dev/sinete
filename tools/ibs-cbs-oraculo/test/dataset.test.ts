/** O dataset que o oráculo usa ao vivo não pode trazer o que só o IT tem: aí toda rodada semanal falharia. */
import { expect, test } from 'bun:test';
import fixture from '../../../packages/ibs-cbs-dados/test/fixtures/oracle-data.json' with { type: 'json' };
import { datasetDaCalculadora } from '../src/check.ts';
import type { ApplicabilityPair } from '../src/data.ts';
import { checkData } from '../src/data.ts';

test('sem divergência contra as respostas gravadas da Calculadora fixada', () => {
  const { actors, lists } = fixture;
  expect(checkData(datasetDaCalculadora(), { pairs: fixture.pairs as ApplicabilityPair[], actors, lists })).toEqual([]);
});
