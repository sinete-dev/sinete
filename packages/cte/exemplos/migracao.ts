import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { criarEmissorCte } from '@sinete/cte/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, autorizar, cliente, gerarPfx, opcoes, relogio } = await prepararSimulador();

// O sistema antigo: o CT-e 9 está autorizado, e o 10 ficou sem resposta. Dele só existe o XML assinado.
const antigo = await autorizar({ ...dados, nCT: 9 });
const xmlDoAntigo = await assinar(10);
await cliente.autorizar(xmlDoAntigo); // a SEFAZ autorizou, e o sistema antigo não soube

// 1. Antes da virada, decida o que ficou sem resposta, com o XML do sistema antigo.
const resolucao = await resolverEnvioSemResposta(cliente, xmlDoAntigo);
console.log('CT-e 10 do sistema antigo:', resolucao.acao);

// 2. Depois da virada, a numeração continua de onde parou.
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store: criarMemoriaStore({ relogio }), // em produção, um TransmissaoStore sobre o seu banco
  aoDecidir: () => {}, // em produção, guarde o CT-e aqui
});
console.log('número 10 de novo:', (await emissor.emitir('viagem-50', { ...dados, nCT: 10 })).tipo);
console.log('número 11:', (await emissor.emitir('viagem-51', { ...dados, nCT: 11 })).tipo);

// 3. O CT-e do sistema antigo se cancela pela chave.
const cancelamento = await emissor.cancelar({ chave: antigo.chave, xJust: 'Carga recusada antes da coleta' });
console.log('cancelar o CT-e 9:', cancelamento.tipo);
await emissor.fechar();

async function assinar(nCT: number): Promise<string> {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  return assinarCte(montagem.valor, assinador);
}
