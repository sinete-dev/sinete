import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { assinarCte, montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, relogio } = await prepararSimulador();

/** Emite sem falar com a SEFAZ: assina, guarda os bytes e imprime. */
async function emitirOffline(nCT: number): Promise<string> {
  const entrada: DadosCte = {
    ...dados,
    nCT, // número novo, que nunca saiu como normal
    contingencia: { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso à internet na filial' },
  };
  const montagem = await montarCte(entrada, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  const assinado = await assinarCte(montagem.valor, assinador);
  await writeFile(`cte-${nCT}.xml`, assinado);
  await writeFile(`dacte-${nCT}.pdf`, gerarPdf(dacte(assinado)));
  console.log(`CT-e ${nCT}: tpEmis`, montagem.valor.chave.slice(34, 35));
  return assinado;
}

const noPrazo = await emitirOffline(20);
const atrasado = await emitirOffline(21);

relogio.avancar(3 * 3_600_000); // a internet voltou
console.log('dentro das 168 horas:', (await cliente.autorizar(noPrazo)).cStat);
relogio.avancar(168 * 3_600_000);
console.log('depois das 168 horas:', (await cliente.autorizar(atrasado)).cStat);
