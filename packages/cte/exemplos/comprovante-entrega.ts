import { hashDaEntrega } from '@sinete/cte';
import { chaveDaNfe, dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();
const { chave, nProt } = await autorizar(dados);
relogio.avancar(48 * 3_600_000); // dois dias depois, a carga chega

const imagem = new Uint8Array([1, 2, 3]); // no lugar da foto ou do canhoto digitalizado
const entrega = await cliente.comprovanteEntrega({
  chave,
  nProt,
  nSeqEvento: 1,
  dhEntrega: '2026-12-25T09:30:00-04:00',
  nDoc: '12345', // o documento de quem recebeu
  xNome: 'RECEBEDOR SINTETICO',
  hashEntrega: await hashDaEntrega(chave, imagem),
  dhHashEntrega: '2026-12-25T09:35:00-04:00',
  chNFe: [chaveDaNfe(1), chaveDaNfe(2)],
});
console.log('comprovante:', entrega.cStat);
if (entrega.tipo !== 'autorizado') throw new Error(entrega.cStat);

const cancelar = () => cliente.cancelar({ chave, nProt, xJust: 'Carga devolvida pelo destinatario' });
console.log('cancelar o CT-e:', (await cancelar()).cStat);

const nProtCE = String(entrega.valor.nProt);
const desfeito = await cliente.cancelarComprovanteEntrega({ chave, nProt, nProtCE, nSeqEvento: 1 });
console.log('cancelar o comprovante:', desfeito.cStat);
console.log('cancelar o CT-e:', (await cancelar()).cStat);
