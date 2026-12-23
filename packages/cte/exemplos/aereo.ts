import { writeFile } from 'node:fs/promises';
import type { Aereo, DadosCte } from '@sinete/cte';
import { montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, opcoes } = await prepararSimulador();

const { rodoviario: _rodoviario, ...semModal } = dados;
const aereo: Aereo = {
  nOCA: '95712345675',
  dPrevAereo: '2026-12-24',
  xDime: '0100X0080X0060',
  tarifa: { CL: 'G', cTar: '100', vTar: '12.5' },
};

const semFluxo = await montarCte({ ...semModal, aereo }, opcoes);
if (!semFluxo.ok) for (const o of semFluxo.ocorrencias) console.log(o.caminho, '|', o.mensagem);

const entrada: DadosCte = {
  ...semModal,
  aereo,
  complemento: { fluxo: { xOrig: 'CGB', passagens: ['BSB'], xDest: 'GRU' } },
};
const { cteProc } = await autorizar(entrada);
console.log('modal:', /<modal>(\d+)/.exec(cteProc)?.[1]);
await writeFile('dacte-aereo.pdf', gerarPdf(dacte(cteProc)));
