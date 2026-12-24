import { criarEmissorCte } from '@sinete/cte/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const { pfx, senha, transporte } = await gerarPfx();

const emissor = await criarEmissorCte({
  pfx,
  senha,
  ambiente: 'homologacao',
  uf: 'MT',
  store: criarMemoriaStore({ relogio }), // em produção, um TransmissaoStore sobre o seu banco
  aoDecidir: async (registro, desfecho) => {
    console.log('guardar', registro.ref, desfecho.tipo); // idempotente: pode rodar de novo depois de uma queda
  },
  relogio, // só no simulador
  transporte, // só no simulador
});

// A SEFAZ autoriza, a resposta se perde, e a consulta também cai.
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
const primeiro = await emissor.emitir('viagem-42', dados);
console.log(primeiro.tipo, primeiro.tipo === 'pendente' ? primeiro.motivo : '');

const retomado = await emissor.retomar('viagem-42');
console.log(retomado?.tipo, 'mesma chave:', retomado?.id === primeiro.id);
console.log('registrados na SEFAZ:', sim.ctes().length);
await emissor.fechar();
