import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { criarEmissorCte } from '@sinete/cte/emissor';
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

const entrada: DadosCte = {
  ...dados,
  nCT: 22,
  contingencia: { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso a internet na filial' },
};

// Sem internet: nem a autorização nem a consulta saem.
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
const d = await emissor.emitir('viagem-22', entrada);
if (d.tipo !== 'pendente' || !d.podeImprimir) throw new Error(`não imprima: ${d.tipo}`);

const gravado = await store.ler('cte' as never, 'viagem-22'); // o tipo TipoDocumento ainda não inclui 'cte'
if (gravado === undefined) throw new Error('nada gravado');
await writeFile('dacte-22.pdf', gerarPdf(dacte(gravado.xml))); // vai com a carga
console.log('impresso, tpEmis', gravado.id[34]);

sim.definirParalisacao('108', 'MT'); // a internet voltou, e a SEFAZ está parada
console.log('com a SEFAZ parada:', (await emissor.retomar('viagem-22'))?.tipo);
sim.definirParalisacao(undefined, 'MT');
const fim = await emissor.retomar('viagem-22');
console.log('depois:', fim?.tipo, '| mesma chave:', fim?.id === gravado.id);
await emissor.fechar();
