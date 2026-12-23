import { writeFile } from 'node:fs/promises';
import { assinarCte, montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const montagem = await montarCte(dados, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const { chave } = montagem.valor;
console.log('chave:', chave.length, 'dígitos, modelo', chave.slice(20, 22));

const assinado = await assinarCte(montagem.valor, assinador);
await writeFile('cte-10.xml', assinado);

const r = await cliente.autorizar(assinado);
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
const { nProt, cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.tipo, r.cStat, nProt);
console.log('o cteProc tem os bytes assinados:', cteProc.includes(assinado));
await writeFile('cte-10-proc.xml', cteProc);

const pdf = gerarPdf(dacte(cteProc));
await writeFile('dacte-10.pdf', pdf);
console.log('DACTE:', new TextDecoder().decode(pdf.slice(0, 4)));
