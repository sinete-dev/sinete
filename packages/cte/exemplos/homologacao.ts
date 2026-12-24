import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { resolverEnvioSemResposta } from '@sinete/cte';
import type { EmissorCte, EmissorCteOpcoes } from '@sinete/cte/emissor';
import { criarEmissorCte } from '@sinete/cte/emissor';

type Empresa = Pick<EmissorCteOpcoes, 'pfx' | 'senha' | 'uf' | 'store' | 'aoDecidir'>;

/** O emissor contra a SEFAZ de homologação: sem `relogio` nem `transporte`, valem o do sistema e o mTLS com o PFX. */
export const abrirEmissor = (empresa: Empresa): Promise<EmissorCte> =>
  criarEmissorCte({ ...empresa, ambiente: 'homologacao' });

/** As etapas 1 a 5 do roteiro, com um pedido por etapa. Para na primeira que não der o esperado. */
export async function primeirasEtapas({ assinar, cliente }: EmissorCte, entrada: DadosCte): Promise<void> {
  const conferir = (etapa: number, r: { cStat: string; xMotivo: string }, esperado: string) => {
    console.log(etapa, r.cStat, r.xMotivo);
    if (r.cStat !== esperado) throw new Error(`etapa ${etapa}: esperado ${esperado}, veio ${r.cStat}`);
  };
  conferir(1, await cliente.statusServico(), '107');

  const { id: chave, xml } = await assinar(entrada); // monta e assina, sem rede
  await writeFile(`homologacao-${chave}.xml`, xml);
  conferir(2, await cliente.consultar(chave), '217');

  conferir(3, await cliente.autorizar(xml), '100');

  const consulta = await cliente.consultar(chave, xml);
  conferir(4, consulta, '100');
  const digValConfere = consulta.tipo === 'autorizado' && consulta.valor.digValConfere === true;
  console.log('digValConfere:', digValConfere);
  if (!digValConfere) throw new Error('etapa 4: o protocolo não prova o conteúdo enviado');

  conferir(5, await cliente.autorizar(xml), '204');
  const { acao } = await resolverEnvioSemResposta(cliente, xml);
  console.log('resolução:', acao);
  if (acao !== 'concluida') throw new Error(`etapa 5: esperado concluida, veio ${acao}`);
}
