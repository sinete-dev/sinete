import { criarEmissorCte } from '@sinete/cte/emissor';
import { retomarPendentes } from '@sinete/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const store = criarMemoriaStore({ relogio }); // em produção, um TransmissaoStore sobre o seu banco
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store,
  aoDecidir: (registro, desfecho) => console.log('guardar', registro.ref, desfecho.tipo),
});

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois') {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { ...dados, nCT })).tipo);
}

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  const r = await retomarPendentes({
    store,
    usarEmissor: (_registro, retomar) => retomar(emissor),
    aoAlertar: (registro) => console.log('avisar alguém:', registro.ref),
  });
  console.log('job:', JSON.stringify(r.desfechos));
}

await emitirSemResposta(71, 'depois'); // a SEFAZ autorizou
await emitirSemResposta(72, 'antes'); // a SEFAZ não recebeu
await job();
await job(); // nada ficou parado

await emitirSemResposta(73, 'antes');
sim.definirParalisacao('108', 'MT');
for (let i = 0; i < 3; i++) await job(); // na terceira tentativa, o alerta
sim.definirParalisacao(undefined, 'MT');
relogio.avancar(3_600_000); // depois do alerta, uma tentativa por hora
await job();
await emissor.fechar();
