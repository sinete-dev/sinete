import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { MontarCteOpcoes } from '@sinete/cte';
import { criarEmissorCte } from '@sinete/cte/emissor';
import type { EmissorRetomavel } from '@sinete/emissor';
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

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois', montagem: Partial<MontarCteOpcoes> = {}) {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { cte: { ...dados, nCT }, montagem })).tipo);
}

/** O job não avisa da recusa definitiva, que apaga os bytes. Quem avisa é o `comAviso`. */
const semAviso: EmissorRetomavel = emissor;
const comAviso: EmissorRetomavel = {
  async retomar(ref, opcoes) {
    const desfecho = await semAviso.retomar(ref, opcoes);
    if (desfecho?.tipo === 'recusado') console.log('recusado:', ref, desfecho.cStat);
    return desfecho;
  },
};

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  const r = await retomarPendentes({
    store,
    usarEmissor: (_registro, retomar) => retomar(comAviso),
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

// Este sai quase no fim das 168 horas, e a SEFAZ o recusa quando o job reenvia.
const tempo = contextoDeTempo({ emissao: relogioFixo(new Date(relogio.agora().getTime() - 167.9 * 3_600_000)) });
await emitirSemResposta(74, 'antes', { tempo });
await job();
await emissor.fechar();
