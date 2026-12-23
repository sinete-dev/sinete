import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { semResposta } from '@sinete/emissor';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

/** Autoriza os bytes já gravados. Nunca monta outro CT-e. */
async function transmitir(assinado: string, tentativas = 2): Promise<string> {
  const anterior = await cliente.autorizar(assinado).catch((erro: unknown) => {
    if (!semResposta(erro)) throw erro; // não chegou a sair: configuração, política de hosts
    return undefined;
  });
  if (anterior?.tipo === 'autorizado') return `autorizado ${anterior.cStat}`;
  // 204, 539 e 570 também se resolvem pela consulta. As outras recusas são definitivas.
  if (anterior !== undefined && !['204', '539', '570'].includes(anterior.cStat)) return `recusado ${anterior.cStat}`;

  const resolucao = await resolverEnvioSemResposta(cliente, assinado, anterior);
  console.log('consulta:', resolucao.acao);
  if (resolucao.acao === 'concluida') return `autorizado ${resolucao.resultado.cStat}`;
  if (resolucao.acao === 'reenviar' && tentativas > 1) return transmitir(resolucao.cteAssinado, tentativas - 1);
  return resolucao.acao;
}

for (const [nCT, fase] of [
  [10, 'depois'], // a SEFAZ autorizou, e a resposta se perdeu
  [11, 'antes'], // o pedido não chegou à SEFAZ
] as const) {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  const assinado = await assinarCte(montagem.valor, assinador); // grave antes de enviar

  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  console.log(`CT-e ${nCT}:`, await transmitir(assinado));
}
console.log('registrados na SEFAZ:', sim.ctes().length);
