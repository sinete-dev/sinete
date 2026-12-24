import { hashDaEntrega } from '@sinete/cte';
import { chaveDaNfe, dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();
const { chave, nProt } = await autorizar(dados);
relogio.avancar(48 * 3_600_000);

const imagem = new Uint8Array([1, 2, 3]); // a foto do portão fechado, por exemplo
const insucesso = await cliente.insucessoEntrega({
  chave,
  nProt,
  nSeqEvento: 1,
  dhTentativaEntrega: '2026-12-25T09:30:00-04:00',
  nTentativa: 1,
  tpMotivo: '4',
  xJustMotivo: 'Recebimento fechado no feriado',
  hashTentativaEntrega: await hashDaEntrega(chave, imagem),
  dhHashTentativaEntrega: '2026-12-25T09:35:00-04:00',
  chNFe: [chaveDaNfe(1), chaveDaNfe(2)],
});
console.log('insucesso:', insucesso.cStat);
if (insucesso.tipo !== 'autorizado') throw new Error(insucesso.cStat);

const nProtIE = String(insucesso.valor.nProt);
const desfeito = await cliente.cancelarInsucessoEntrega({ chave, nProt, nProtIE, nSeqEvento: 1 });
console.log('cancelar o insucesso:', desfeito.cStat);
