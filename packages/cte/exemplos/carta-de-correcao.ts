import { ErroDeValidacao } from '@sinete/core';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente } = await prepararSimulador();

const { chave, nProt } = await autorizar(dados);
const carta = await cliente.cartaCorrecao({
  chave,
  nSeqEvento: 1,
  correcoes: [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }],
});
console.log('carta 1:', carta.cStat);

try {
  await cliente.cartaCorrecao({
    chave,
    nSeqEvento: 2,
    correcoes: [{ grupoAlterado: 'vPrest', campoAlterado: 'vTPrest', valorAlterado: '4300.00' }],
  });
} catch (erro) {
  if (!(erro instanceof ErroDeValidacao)) throw erro;
  for (const o of erro.ocorrencias) console.log(o.caminho, '|', o.mensagem);
}

const cancelamento = await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
console.log('cancelar depois da carta:', cancelamento.cStat);
