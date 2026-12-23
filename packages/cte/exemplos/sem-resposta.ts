import { writeFile } from 'node:fs/promises';
import type { ResultadoAutorizacao } from '@sinete/cte';
import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { semResposta } from '@sinete/emissor';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

/** Erro que deixa dúvida vira `undefined`. O pedido que nem saiu (configuração, política de hosts) continua lançando. */
const duvida = (erro: unknown): undefined => {
  if (!semResposta(erro)) throw erro;
};

/** Guarda o `cteProc`, o documento fiscal. Sem ele, a autorização não prova o conteúdo, e a consulta decide. */
async function guardar(r: ResultadoAutorizacao | undefined): Promise<string | undefined> {
  if (r?.tipo !== 'autorizado' || r.valor.cteProc === undefined) return undefined;
  await writeFile(`${r.valor.chCTe}-proc.xml`, r.valor.cteProc);
  return `autorizado ${r.cStat}`;
}

/** Envia bytes que a SEFAZ não tem: nunca saíram, ou a consulta acabou de dizer que não constam. Só aí a recusa vale. */
async function enviar(assinado: string, reenvios = 1): Promise<string> {
  const r = await cliente.autorizar(assinado).catch(duvida);
  const guardado = await guardar(r);
  if (guardado !== undefined) return guardado;
  // 204, 539 e 570 falam de um CT-e que já existe: a consulta decide, como no envio sem resposta.
  if (r?.tipo === 'recusado' && !['204', '539', '570'].includes(r.cStat)) return `recusado ${r.cStat}`;
  return retomar(assinado, r, reenvios);
}

/** Continua um envio que ficou sem decisão, na hora ou no dia seguinte. Começa sempre pela consulta. */
async function retomar(assinado: string, anterior?: ResultadoAutorizacao, reenvios = 1): Promise<string> {
  const resolucao = await resolverEnvioSemResposta(cliente, assinado, anterior).catch(duvida);
  console.log('consulta:', resolucao?.acao ?? 'sem resposta');
  if (resolucao?.acao === 'concluida') {
    const guardado = (await guardar(resolucao.resultado)) ?? 'sem-prova';
    return resolucao.situacao === 'cancelado' ? `${guardado}, e já cancelado` : guardado;
  }
  if (resolucao?.acao === 'reenviar' && reenvios > 0) return enviar(resolucao.cteAssinado, reenvios - 1);
  if (resolucao === undefined || ['reenviar', 'indefinida'].includes(resolucao.acao)) return 'pendente'; // tente mais tarde
  return resolucao.acao; // divergente, recusada ou sem-prova: não se repete, veja a tabela
}

async function gravar(nCT: number): Promise<string> {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  return assinarCte(montagem.valor, assinador); // no seu sistema, grave antes de devolver
}

// A SEFAZ autorizou, e a resposta se perdeu.
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
console.log('CT-e 10:', await enviar(await gravar(10)));

// O pedido não chegou à SEFAZ.
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeRecepcaoSincV4' });
console.log('CT-e 11:', await enviar(await gravar(11)));

// A SEFAZ autorizou, a resposta se perdeu, e a consulta também caiu. Mais tarde, `retomar`.
const assinado = await gravar(12);
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
console.log('CT-e 12:', await enviar(assinado));
console.log('CT-e 12, mais tarde:', await retomar(assinado));

console.log('registrados na SEFAZ:', sim.ctes().length);
