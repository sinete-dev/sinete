import { writeFile } from 'node:fs/promises';
import type { DadosCteSimplificado } from '@sinete/cte';
import { assinarCte, montarCteSimplificado } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { chaveDaNfe, dados, destinatario, emitente } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const inicio = { cMun: '5103403', xMun: 'CUIABA' };
const entrada: DadosCteSimplificado = {
  serie: dados.serie,
  nCT: 20,
  CFOP: dados.CFOP,
  natOp: dados.natOp,
  emitente,
  ufInicio: 'MT',
  ufFim: 'SP',
  tomador: { ...destinatario, papel: 'destinatario', indIEToma: '1' },
  carga: {
    vCarga: '150000.00',
    proPred: 'SOJA EM GRAOS',
    quantidades: [{ cUnid: '01', tpMed: '03', qCarga: '30000' }],
  },
  prestacoes: [
    {
      inicio,
      fim: { cMun: '3550308', xMun: 'SAO PAULO' },
      vPrest: '4000.00',
      nfe: [{ chave: chaveDaNfe(1) }],
    },
    {
      inicio,
      fim: { cMun: '3509502', xMun: 'CAMPINAS' },
      componentes: [
        { xNome: 'FRETE PESO', vComp: '1000.00' },
        { xNome: 'PEDAGIO', vComp: '50.50' },
      ],
      nfe: [{ chave: chaveDaNfe(2) }, { chave: chaveDaNfe(3) }],
    },
  ],
  impostos: { icms: { CST: '00', vBC: '5050.50', pICMS: '12' } },
  rodoviario: dados.rodoviario,
};

const montagem = await montarCteSimplificado(entrada, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);

const { cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.cStat, /^<\w+/.exec(cteProc)?.[0], '| total', /<vTPrest>([\d.]+)/.exec(cteProc)?.[1]);
await writeFile('dacte-simplificado.pdf', gerarPdf(dacte(cteProc)));
