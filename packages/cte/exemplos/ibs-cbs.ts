import type { DadosCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar } = await prepararSimulador();

const campo = (xml: string, nome: string) => new RegExp(`<${nome}>([^<]+)`).exec(xml)?.[1];

const regimeNormal: DadosCte = {
  ...dados,
  impostos: {
    ...dados.impostos,
    ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '3740.44' },
  },
};
const normal = await autorizar(regimeNormal);
for (const nome of ['pIBSUF', 'vIBS', 'pCBS', 'vCBS', 'vTotDFe']) console.log(nome, campo(normal.cteProc, nome));

const simplesNacional: DadosCte = {
  ...dados,
  nCT: 11,
  emitente: { ...dados.emitente, CRT: '1' },
  impostos: {
    icms: { CST: '90', indSN: true },
    ibsCbs: {
      CST: '000',
      cClassTrib: '000001',
      gTribSN: { gIBSSN: { pIBSSN: '1.5' }, gCBSSN: { pCBSSN: '0.123' } }, // a alíquota efetiva da sua apuração
    },
  },
};
const simples = await autorizar(simplesNacional);
for (const nome of ['vIBSSN', 'vCBSSN', 'vTotDFe']) console.log(nome, campo(simples.cteProc, nome));
console.log('leva o gIBSCBS:', simples.cteProc.includes('<gIBSCBS>'));
