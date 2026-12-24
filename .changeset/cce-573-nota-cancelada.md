---
'@sinete/emissor': patch
'sinete': patch
---

**CC-e com 573 numa nota já cancelada sai `pendente`, e não `recusado`.** A SEFAZ registrava a carta, a resposta se perdia, e a nota era cancelada. A repetição voltava com o 573, e a consulta mostrava o cancelamento e ainda não a carta. O emissor dizia `recusado`, com a carta registrada. Agora o desfecho é `pendente` até a consulta mostrar a sequência: repita com o mesmo `nSeqEvento` e o mesmo texto. O 580 com o cancelamento na consulta continua `recusado`.
