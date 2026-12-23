/**
 * O valor `'cte'` nas uniões públicas de documento (ADR 0017, decisão 2). `DocumentoFiscal` é pública e fechada: um caso
 * novo quebraria a compilação de quem a percorre inteira. Até a publicação do CT-e, a conversão de tipo mora só neste
 * arquivo. Em runtime o valor é mesmo `'cte'`.
 */

import type { DocumentoFiscal } from '@sinete/transport';

const CTE: string = 'cte';

/** Documento do CT-e nos tipos do `@sinete/transport`. */
export const DOCUMENTO_CTE: DocumentoFiscal = CTE as DocumentoFiscal;
