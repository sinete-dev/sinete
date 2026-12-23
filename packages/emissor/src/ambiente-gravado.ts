import type { Ambiente } from '@sinete/core';
import { ErroDeConfiguracao, tpAmbDoAmbiente } from '@sinete/core';

/**
 * A chave não diz o ambiente: o "não consta" da homologação não prova nada de um documento de produção que está no mesmo
 * store. O `tpAmb` do XML gravado tem de ser o do emissor antes de qualquer consulta que decide apagar.
 */
export function conferirAmbienteGravado(xml: string, ambiente: Ambiente): void {
  const tpAmb = /<tpAmb>\s*([12])\s*<\/tpAmb>/.exec(xml)?.[1];
  if (tpAmb === tpAmbDoAmbiente(ambiente)) return;
  throw new ErroDeConfiguracao(
    `o documento gravado tem tpAmb ${tpAmb ?? 'ausente'}, e o emissor é de ${ambiente}: use o emissor do ambiente dele`,
    { detalhes: { tpAmb, ambiente } },
  );
}
