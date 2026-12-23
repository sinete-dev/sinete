import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { EntradaCte } from '@sinete/cte/emissor';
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
const contingencia = { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso à internet na filial' } as const;
const tipo = 'cte' as never; // o tipo TipoDocumento ainda não inclui cte

/** Tira do store o CT-e que a SEFAZ não tem, e devolve o XML dele. */
async function liberar(ref: string): Promise<string | undefined> {
  const trava = await store.travar(tipo, ref, 60_000);
  if (trava === undefined) return undefined; // há uma transmissão em curso
  try {
    const gravado = await store.ler(tipo, ref);
    if (gravado === undefined) return undefined;
    const { cStat } = await emissor.cliente.consultar(gravado.id);
    console.log(ref, 'consulta:', cStat);
    if (cStat !== '217') return undefined; // só o 217 diz que não consta
    await store.descartar(trava);
    return gravado.xml;
  } finally {
    await store.soltar(trava);
  }
}

/** A entrada corrigida, com a chave, a data e a contingência do XML que saiu com a carga. */
function refazer(xml: string, corrigidos: typeof dados): EntradaCte {
  const campo = (nome: string) => new RegExp(`<${nome}>([^<]+)`).exec(xml)?.[1] as string;
  const tempo = contextoDeTempo({ emissao: relogioFixo(new Date(campo('dhEmi'))) });
  const cte = {
    ...corrigidos,
    serie: campo('serie'),
    nCT: campo('nCT'),
    cCT: campo('cCT'),
    contingencia: { ...contingencia, dhCont: new Date(campo('dhCont')) },
  };
  return { cte, montagem: { tempo } };
}

for (const nCT of [24, 25]) {
  // O 24 não chegou à SEFAZ. O 25 foi autorizado, e a resposta se perdeu. Nos dois, a consulta também caiu.
  sim.injetarFalha({ tipo: 'derrubar', fase: nCT === 24 ? 'antes' : 'depois' }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { ...dados, nCT, contingencia })).tipo);
}

relogio.avancar(3_600_000);
for (const nCT of [24, 25]) {
  const ref = `viagem-${nCT}`;
  const original = await liberar(ref);
  const desfecho =
    original === undefined
      ? await emissor.retomar(ref)
      : await emissor.emitir(ref, refazer(original, { ...dados, complemento: { xObs: 'Corrigido' } }));
  console.log(ref, desfecho?.tipo);
  if (original !== undefined) console.log('a mesma chave:', original.includes(`Id="CTe${desfecho?.id}"`));
}
await emissor.fechar();
