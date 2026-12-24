import { writeFile } from 'node:fs/promises';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();

const { chave, nProt, cteProc } = await autorizar(dados);
const r = await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
console.log('cancelamento:', r.cStat);
await writeFile('cte-10-cancelamento.xml', r.valor.procEventoCTe);

const consulta = await cliente.consultar(chave);
if (consulta.tipo === 'autorizado') console.log('situação:', consulta.valor.situacao);

await writeFile('dacte-10-cancelado.pdf', gerarPdf(dacte(cteProc, { cancelado: r.valor.procEventoCTe })));

const outro = await autorizar({ ...dados, nCT: 11 });
relogio.avancar(169 * 3_600_000);
const tarde = await cliente.cancelar({ chave: outro.chave, nProt: outro.nProt, xJust: 'Carga recusada na coleta' });
console.log('depois de 168 horas:', tarde.cStat);
