import type { EmissorCte, EmissorCteOpcoes } from '@sinete/cte/emissor';
import { criarEmissorCte } from '@sinete/cte/emissor';

type Empresa = Pick<EmissorCteOpcoes, 'pfx' | 'senha' | 'uf' | 'store' | 'aoDecidir'>;

/** O emissor contra a SEFAZ de homologação: sem `relogio` nem `transporte`, valem o do sistema e o mTLS com o PFX. */
export const abrirEmissor = (empresa: Empresa): Promise<EmissorCte> =>
  criarEmissorCte({ ...empresa, ambiente: 'homologacao' });
