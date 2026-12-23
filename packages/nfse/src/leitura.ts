/** Leitura tolerante da NFS-e e do evento recebidos, comum às consultas da Sefin e à distribuição do ADN. */

import { ErroRespostaInvalida } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { atributoDe, elementosFilhos, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import type { ElementoRaiz } from '@sinete/schemas';
import { decodificarXml } from '@sinete/schemas';
import { NFSeElement } from '@sinete/schemas/nfse/1.01-20260727';
import { NFSeElement as NFSeElement102 } from '@sinete/schemas/nfse/1.02-20261208';
import type { EventoRegistrado, NfseLida } from './client.ts';
import type { VersaoLeiauteNfse } from './leiaute.ts';
import { NFSE_NS } from './leiaute.ts';

/** Versão do leiaute no atributo `versao` do documento. */
export function versaoDe(root: ElementoXml): VersaoLeiauteNfse {
  return atributoDe(root, 'versao') === '1.02' ? '1.02' : '1.01';
}

/** Lê o XML de uma NFS-e pela `versao` dele. Lança `ErroRespostaInvalida` se não for uma NFS-e. */
export function lerNfse(xml: string, operacao: string): NfseLida {
  let decoded: ReturnType<typeof decodificarXml<NfseLida>>;
  try {
    const raiz = versaoDe(lerXml(xml).raiz) === '1.02' ? NFSeElement102 : NFSeElement;
    decoded = decodificarXml(raiz as ElementoRaiz<NfseLida>, xml);
  } catch (cause) {
    throw new ErroRespostaInvalida(`${operacao}: NFS-e não é XML bem formado`, { cause });
  }
  if (decoded.ocorrencias.some((i) => i.code === 'raiz_inesperada')) {
    throw new ErroRespostaInvalida(`${operacao}: o documento devolvido não é uma NFS-e`);
  }
  return decoded.valor;
}

/** Lê o XML de um `evento` registrado. Lança `ErroRespostaInvalida` se não for um. */
export function lerEvento(xml: string, operacao: string): EventoRegistrado {
  let root: ElementoXml;
  try {
    root = lerXml(xml).raiz;
  } catch (cause) {
    throw new ErroRespostaInvalida(`${operacao}: evento não é XML bem formado`, { cause });
  }
  const inf = primeiroFilho(root, 'infEvento', NFSE_NS);
  const ped = inf && primeiroFilho(inf, 'pedRegEvento', NFSE_NS);
  const infPed = ped && primeiroFilho(ped, 'infPedReg', NFSE_NS);
  if (root.local !== 'evento' || inf === undefined || infPed === undefined) {
    throw new ErroRespostaInvalida(`${operacao}: resposta sem evento`, { detalhes: { operacao, raiz: root.local } });
  }
  const grupo = elementosFilhos(infPed).find((e) => /^e\d{6}$/.test(e.local));
  const val = (el: ElementoXml, nome: string): string => {
    const c = primeiroFilho(el, nome, NFSE_NS);
    return c === undefined ? '' : textoDe(c);
  };
  return {
    xml,
    id: atributoDe(inf, 'Id') ?? '',
    chaveAcesso: val(infPed, 'chNFSe'),
    tpEvento: grupo === undefined ? '' : grupo.local.slice(1),
    nSeqEvento: val(inf, 'nSeqEvento'),
    dhProc: val(inf, 'dhProc'),
  };
}
