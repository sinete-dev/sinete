import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { MontarCteOpcoes } from '@sinete/cte';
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

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois', montagem: Partial<MontarCteOpcoes> = {}) {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { cte: { ...dados, nCT }, montagem })).tipo);
}

/** No seu sistema, grave a chave e avise alguém. */
async function conferirDepois(ref: string, chave: string, cStat: string) {
  const { cStat: consulta } = await emissor.cliente.consultar(chave);
  console.log('conferir:', ref, 'recusado', cStat, '| a consulta da chave agora:', consulta);
}

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  const r = await retomarPendentes({
    store,
    usarEmissor: (_registro, retomar) => retomar(emissor),
    aoAlertar: ({ ref }, ultimo) => {
      if ('erro' in ultimo) console.log('avisar:', ref, 'a retomada lançou', String(ultimo.erro));
      else console.log('avisar:', ref, ultimo.tipo, 'cStat' in ultimo ? ultimo.cStat : '');
    },
  });
  console.log('job:', JSON.stringify(r.desfechos));
  // Os bytes destes já saíram do store, e nenhum outro gancho avisa.
  for (const { ref, id, cStat } of r.recusadas) await conferirDepois(ref, id, cStat);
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

// Este sai quase no fim das 168 horas, e a SEFAZ recusa o reenvio do job.
const tempo = contextoDeTempo({ emissao: relogioFixo(new Date(relogio.agora().getTime() - 167.9 * 3_600_000)) });
await emitirSemResposta(74, 'antes', { tempo });
await job();
await emissor.fechar();
