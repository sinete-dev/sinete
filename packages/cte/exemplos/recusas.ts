import type { DadosCte } from '@sinete/cte';
import { assinarCte, montarCte, rotuloDoCaminho } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, certificadoDe, cliente, opcoes } = await prepararSimulador();

const incompleto: DadosCte = { ...dados, CFOP: 'FRETE', carga: { ...dados.carga, quantidades: [] } };
const montagem = await montarCte(incompleto, opcoes);
if (!montagem.ok) {
  for (const o of montagem.ocorrencias) console.log(`${o.caminho} | ${rotuloDoCaminho(o.caminho)} | ${o.mensagem}`);
}

const correta = await montarCte(dados, opcoes);
if (!correta.ok) throw new Error(JSON.stringify(correta.ocorrencias));

// Assinado, por engano, com o certificado de outra empresa.
const outraEmpresa = await certificadoDe('11444777000161');
const r = await cliente.autorizar(await assinarCte(correta.valor, outraEmpresa.assinador));
if (r.tipo === 'recusado') {
  console.log(r.cStat, r.xMotivo);
  console.log('como corrigir:', r.dica?.comoCorrigir);
}

const denovo = await cliente.autorizar(await assinarCte(correta.valor, assinador));
console.log('com o certificado certo:', denovo.tipo, denovo.cStat);
