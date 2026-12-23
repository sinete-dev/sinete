/**
 * O valor `'cte'` nas uniões públicas de documento (ADR 0017, decisão 2). `DocumentoFiscal` e `TipoDocumento`
 * são públicas e fechadas: um caso novo quebraria a compilação de quem as percorre inteiras. Até a publicação do CT-e, a conversão de tipo mora só neste
 * arquivo. Em runtime o valor é mesmo `'cte'`.
 */

import type { TipoDocumento } from '@sinete/emissor';
import type { DocumentoFiscal } from '@sinete/transport';

const CTE: string = 'cte';

/** Documento do CT-e nos tipos do `@sinete/transport`. */
export const DOCUMENTO_CTE: DocumentoFiscal = CTE as DocumentoFiscal;

/** Documento do CT-e nos tipos do `@sinete/emissor`. */
export const TIPO_CTE: TipoDocumento = CTE as TipoDocumento;
