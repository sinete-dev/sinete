import { assinarCte, cteTpEmisDaSvc, montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

const tpEmis = cteTpEmisDaSvc('MT');
console.log('tpEmis da SVC de MT:', tpEmis, '| de RS:', cteTpEmisDaSvc('RS'));

const montagem = await montarCte({ ...dados, nCT: 30, contingencia: { tpEmis } }, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const assinado = await assinarCte(montagem.valor, assinador);

console.log('SVC desligada:', (await cliente.autorizar(assinado)).cStat);

sim.definirSvc('MT', true); // na vida real, quem liga é a SEFAZ da UF
const status = await cliente.statusServico({ contingencia: 'svc' });
console.log('status da SVC:', status.cStat);
console.log('SVC ligada:', (await cliente.autorizar(assinado)).cStat);
