import { writeFile } from 'node:fs/promises';
import type { DadosCteOs } from '@sinete/cte';
import { assinarCte, montarCteOs } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados, destinatario, emitente } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const entrada: DadosCteOs = {
  serie: dados.serie,
  nCT: 30,
  CFOP: '6357',
  natOp: dados.natOp,
  tpServ: '6', // transporte de pessoas
  emitente,
  tomador: { ...destinatario, indIEToma: '1' },
  inicio: dados.inicio,
  fim: dados.fim,
  percurso: ['MS'],
  prestacao: { vTPrest: '3000.00' },
  servico: { xDescServ: 'FRETAMENTO CONTINUO', qCarga: '40' }, // 40 passageiros
  rodoviario: {
    TAF: '123456789012',
    veiculo: { placa: 'AAA0A00', UF: 'MT' },
    fretamento: { tpFretamento: '2' },
  },
  impostos: { icms: { CST: '00', vBC: '3000.00', pICMS: '12' }, federais: { vINSS: '330.00' } },
};

const montagem = await montarCteOs(entrada, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);

const { chCTe, cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.cStat, /^<\w+/.exec(cteProc)?.[0], '| modelo', chCTe.slice(20, 22));
await writeFile('dacte-os.pdf', gerarPdf(dacte(cteProc)));
