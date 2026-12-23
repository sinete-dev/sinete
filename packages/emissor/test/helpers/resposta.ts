import type { RespostaTransporte } from '@sinete/transport';

/** A SEFAZ decidiu, e a resposta do envio volta como outra recusa, sem o protocolo. */
export function trocarPorRecusa(
  r: RespostaTransporte,
  cStat: string,
  protocolo: 'protNFe' | 'protMDFe',
): RespostaTransporte {
  const texto = r
    .texto()
    .replace(new RegExp(`<${protocolo}[ >].*</${protocolo}>`, 's'), '')
    .replace(/<cStat>\d+<\/cStat><xMotivo>[^<]*</, `<cStat>${cStat}</cStat><xMotivo>Rejeicao forcada pelo teste<`);
  return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
}
