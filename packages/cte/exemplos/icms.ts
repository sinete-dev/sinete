import type { Icms } from '@sinete/cte';
import { montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, opcoes } = await prepararSimulador();

const casos: Icms[] = [
  { CST: '00', vBC: '4250.50', pICMS: '12' },
  { CST: '20', pRedBC: '20', vBC: '3400.40', pICMS: '12' }, // a base já vai reduzida
  { CST: '40' },
  { CST: '60', vBCSTRet: '4250.50', pICMSSTRet: '12' },
];
for (const [i, icms] of casos.entries()) {
  const { cteProc } = await autorizar({ ...dados, nCT: 50 + i, impostos: { icms } });
  console.log(cteProc.match(/<ICMS>(.*?)<\/ICMS>/)?.[1]);
}

// De um formulário, a CST 60 pode chegar sem os valores do imposto retido.
const incompleto = { CST: '60' } as Icms;
const montagem = await montarCte({ ...dados, nCT: 60, impostos: { icms: incompleto } }, opcoes);
if (!montagem.ok) for (const o of montagem.ocorrencias) console.log(o.caminho, '|', o.mensagem);
