import { writeFile } from 'node:fs/promises';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import { CTE_NS } from '@sinete/cte';
import type { EntradaCte } from '@sinete/cte/emissor';
import { criarEmissorCte } from '@sinete/cte/emissor';
import type { RegistroTransmissao } from '@sinete/emissor';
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
const tipo = 'cte' as never; // o tipo TipoDocumento ainda não inclui cte

/** A entrada corrigida, com a chave, a data e a contingência do XML que saiu com a carga. */
function corrigir(xml: string, corrigidos: typeof dados): EntradaCte {
  const infCte = primeiroFilho(lerXml(xml).raiz, 'infCte', CTE_NS) as ElementoXml;
  const ide = primeiroFilho(infCte, 'ide', CTE_NS) as ElementoXml;
  const campo = (nome: string) => textoDe(primeiroFilho(ide, nome, CTE_NS) as ElementoXml);
  const cte = {
    ...corrigidos,
    serie: campo('serie'),
    nCT: campo('nCT'),
    cCT: campo('cCT'),
    contingencia: { tpEmis: '2', dhCont: new Date(campo('dhCont')), xJust: campo('xJust') },
  } as const;
  return { cte, montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(new Date(campo('dhEmi'))) }) } };
}

async function refazerOffline(ref: string, corrigidos: typeof dados): Promise<string> {
  const trava = await store.travar(tipo, ref, 60_000);
  if (trava === undefined) return 'em transmissão, tente mais tarde';
  let entrada: EntradaCte | undefined;
  let meta: RegistroTransmissao['meta'] = {};
  try {
    const gravado = await store.ler(tipo, ref);
    if (gravado === undefined) return 'nada gravado';
    meta = gravado.meta; // o que você guardou com o CT-e, como o emitente
    const correcao = corrigir(gravado.xml, corrigidos);
    await emissor.assinar(correcao); // a entrada inválida lança aqui, antes de apagar qualquer coisa
    const consulta = await emissor.cliente.consultar(gravado.id);
    if (consulta.cStat === '217') {
      await writeFile(`${ref}-${gravado.gravacao}.xml`, gravado.xml); // a cópia vem antes do descarte
      await store.descartar(trava);
      entrada = correcao;
    } else if (['216', '600'].includes(consulta.cStat)) {
      return `${consulta.cStat}, outro CT-e usa este número: confira a numeração`; // esperar não resolve
    } else if (consulta.tipo !== 'autorizado') {
      return `${consulta.cStat}, tente mais tarde`; // não diz se consta: não descarte nem retome
    }
  } finally {
    await store.soltar(trava);
  }
  const desfecho = entrada === undefined ? await emissor.retomar(ref) : await emissor.emitir(ref, entrada, { meta });
  return `${desfecho?.tipo} ${entrada === undefined ? 'o original' : 'o corrigido'}`;
}

const contingencia = { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso à internet na filial' } as const;
for (const nCT of [24, 25]) {
  // O 24 não chegou à SEFAZ. O 25 foi autorizado, e a resposta se perdeu. Nos dois, a consulta também caiu.
  sim.injetarFalha({ tipo: 'derrubar', fase: nCT === 24 ? 'antes' : 'depois' }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { ...dados, nCT, contingencia })).tipo);
}
relogio.avancar(3_600_000);

const impressa = (await store.ler(tipo, 'viagem-24'))?.id as string; // a chave do DACTE que está com a carga
const corrigidos = { ...dados, complemento: { xObs: 'Corrigido' } };
sim.definirParalisacao('108', 'MT');
console.log('viagem-24:', await refazerOffline('viagem-24', corrigidos));
sim.definirParalisacao(undefined, 'MT');
console.log('viagem-24:', await refazerOffline('viagem-24', corrigidos));
console.log('viagem-25:', await refazerOffline('viagem-25', corrigidos));

console.log('a chave impressa vale:', sim.cte(impressa) !== undefined);
await emissor.fechar();
