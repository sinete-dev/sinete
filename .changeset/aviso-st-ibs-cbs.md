---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

Aviso `icms_st_menor_com_ibs_cbs` na nota com `ibsCbsNaBaseDoIcms: true` e substituição tributária calculada pelo sinete. O ICMS próprio aumenta, a base da ST não, e a retenção sai menor. A nota não é recusada, e o valor não muda. Quem informa o `vICMSST` (e o `vFCPST`) não recebe o aviso.

A repetição do cálculo entre a base do ICMS e a de IBS e CBS para quando o arredondamento alterna entre dois valores.
