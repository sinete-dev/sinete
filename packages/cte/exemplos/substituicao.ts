import { assinarCte, montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, autorizar, certificadoDe, cliente, clienteDe, opcoes } = await prepararSimulador();
const original = await autorizar(dados);

// A prestação inteira de novo, com o valor certo.
const montagem = await montarCte(
  {
    ...dados,
    nCT: 12,
    substituicao: { chave: original.chave },
    prestacao: { vTPrest: '4000.00' },
    impostos: { icms: { CST: '00', vBC: '4000.00', pICMS: '12' } },
  },
  opcoes,
);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const assinado = await assinarCte(montagem.valor, assinador);
console.log('sem o desacordo:', (await cliente.autorizar(assinado)).cStat);

// Quem registra o desacordo é o tomador, no sistema dele e com o certificado dele.
const CNPJ = '11444777000161';
const doTomador = clienteDe(await certificadoDe(CNPJ));
const desacordo = await doTomador.prestacaoDesacordo({
  chave: original.chave,
  nSeqEvento: 1,
  tomador: { CNPJ },
  xObs: 'Valor da prestacao diferente do combinado',
});
console.log('desacordo:', desacordo.cStat);

console.log('com o desacordo:', (await cliente.autorizar(assinado)).cStat);
const { chave, nProt } = original;
const cancelamento = await cliente.cancelar({ chave, nProt, xJust: 'Prestacao nao realizada' });
console.log('cancelar o substituído:', cancelamento.cStat);
