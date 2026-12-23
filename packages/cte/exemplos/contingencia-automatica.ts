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
  aoDecidir: async (registro, desfecho) => console.log('guardar', registro.ref, desfecho.tipo),
  contingencia: { automatica: true },
  aoMudarContingencia: (mudanca) => console.log('contingência:', mudanca.tipo, mudanca.escopo.uf),
  relogio, // só no simulador
  transporte, // só no simulador
});

sim.definirParalisacao('108', 'MT'); // a SEFAZ-MT parou
sim.definirSvc('MT', true); // e ligou a SVC

let nCT = 40;
const emitir = async (ref: string) => {
  const d = await emissor.emitir(ref, { ...dados, nCT });
  nCT += 1; // o número que saiu como normal não volta na SVC
  console.log(ref, d.tipo, 'cStat' in d ? d.cStat : '', 'tpEmis', d.id.slice(34, 35));
};

for (const ref of ['viagem-1', 'viagem-2', 'viagem-3']) await emitir(ref);
await emitir('viagem-1');

sim.definirParalisacao(undefined, 'MT'); // a SEFAZ-MT voltou
relogio.avancar(5 * 60_000);
await emitir('viagem-2');
await emissor.fechar();
