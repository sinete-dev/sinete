/**
 * `podeImprimir`: o documento de contingência pode ser entregue sem a autorização? (ADR 0010, ajuste 18)
 *
 * Só a chamada que gravou os bytes responde sim, e só se a SEFAZ não julgou o documento nela. O desfecho sozinho não
 * basta: na mesma chamada, a SEFAZ pode responder 204 e a rede cair no reenvio, e o desfecho sai `sem-resposta`. Por
 * isso o envio é ouvido inteiro. O padrão é não.
 */

import { ehErroSinete } from '@sinete/core';
import type { DesfechoDoPerfil } from './desfecho.ts';

export interface RegraDeImpressao {
  /** `tpEmis` cujo papel sai sem a autorização. */
  readonly tpEmis: ReadonlySet<string>;
  /** Lista fechada das recusas que não julgam o documento. Qualquer outra resposta impede a impressão. */
  readonly naoJulga: ReadonlySet<string>;
}

type Metodo = (...args: unknown[]) => Promise<{ readonly tipo?: unknown; readonly cStat?: unknown } | undefined>;

/**
 * Roda o primeiro envio dos bytes com um cliente ouvido e põe o `podeImprimir` no `pendente`. Impedem: uma resposta ao
 * envio fora de `naoJulga` (recusa, duplicidade, lote recebido, autorização sem prova), uma resposta que não deu para
 * ler, no envio ou na consulta, e uma consulta recusada com código fora de `naoJulga`. A página HTTP 502, 503 ou 504 de
 * quem está na frente da SEFAZ conta como falta de resposta, igual ao tempo esgotado: quem diz é o cliente do documento,
 * em `detalhes.semRespostaDaSefaz`, porque só ele vê o corpo.
 *
 * Só para `modo` `primeiro`. Na retomada, um envio de outra chamada pode ter tido resposta, e o perfil não a conhece.
 *
 * @experimental
 */
export async function ouvirPrimeiroEnvio<C extends object, P, B>(
  cliente: C,
  regra: RegraDeImpressao,
  enviar: (cliente: C) => Promise<DesfechoDoPerfil<P, B>>,
): Promise<DesfechoDoPerfil<P, B>> {
  let impede = false;
  const ouvidos: PropertyDescriptorMap = {};
  for (const nome of ['autorizar', 'aguardarRecibo', 'consultar']) {
    const metodo = (cliente as Readonly<Record<string, unknown>>)[nome];
    if (typeof metodo !== 'function') continue;
    const value: Metodo = async (...args) => {
      try {
        const r = await (metodo as Metodo).apply(cliente, args);
        // A consulta que responde (217, a situação da chave) decide pelo desfecho, abaixo.
        if (nome !== 'consultar' && !(r?.tipo === 'recusado' && regra.naoJulga.has(String(r.cStat)))) impede = true;
        return r;
      } catch (e) {
        if (ehErroSinete(e, 'resposta_invalida') && e.detalhes?.semRespostaDaSefaz !== true) impede = true;
        throw e;
      }
    };
    ouvidos[nome] = { value };
  }
  const d = await enviar(Object.create(cliente, ouvidos) as C);
  if (d.tipo !== 'pendente') return d;
  const podeImprimir =
    !impede && regra.tpEmis.has(d.id.charAt(34)) && (d.cStat === undefined || regra.naoJulga.has(d.cStat));
  return { ...d, podeImprimir };
}
