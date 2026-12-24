import type { DadosCteComplementar } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente } = await prepararSimulador();
const original = await autorizar(dados);

// Tudo o que se repete do original, sem a carga, os documentos e o grupo do modal.
const { carga: _carga, documentos: _documentos, rodoviario: _rodoviario, ...comuns } = dados;
const complementar: DadosCteComplementar = {
  ...comuns,
  nCT: 11,
  complementados: [original.chave],
  prestacao: { vTPrest: '100.00' }, // só o que faltou
  impostos: { icms: { CST: '00', vBC: '100.00', pICMS: '12' } },
};
const { chave, nProt, cteProc } = await autorizar(complementar);
console.log('tpCTe:', /<tpCTe>(\d)/.exec(cteProc)?.[1]);

const xJust = 'Prestacao nao realizada';
const cancelarOriginal = () => cliente.cancelar({ chave: original.chave, nProt: original.nProt, xJust });
console.log('cancelar o original:', (await cancelarOriginal()).cStat);
console.log('cancelar o complementar:', (await cliente.cancelar({ chave, nProt, xJust })).cStat);
console.log('cancelar o original:', (await cancelarOriginal()).cStat);
