---
"@sinete/nfe": minor
"sinete": minor
---

`montarNfe` confere os documentos referenciados contra a finalidade da nota antes do envio: mais de uma nota no cabeçalho (255), emitente ou UF diferente (269 e 678), modelo vedado (1003 e 679), referência no cabeçalho e no item ao mesmo tempo (1010) e referência onde não cabe (708, 1027, 1042 e 1130).

**Devolução de várias notas com IBS e CBS:** informe a nota de cada item em `DFeReferenciado`, e não uma lista em `referenciadas`. A SEFAZ aceita um documento só no cabeçalho.
