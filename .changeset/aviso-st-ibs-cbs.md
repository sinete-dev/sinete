---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

Aviso `icms_st_menor_com_ibs_cbs` na nota com `ibsCbsNaBaseDoIcms: true` e substituição tributária calculada pelo sinete. O ICMS próprio aumenta, a base da ST não, e a retenção sai menor. A nota não é recusada, e o valor não muda. Para mudar a retenção, informe `vBCST` ou `vICMSDeducaoST` (no FCP, `vBCFCPST`). Para confirmar a calculada, repita-a em `vICMSST` (e em `vFCPST`), e o aviso não vem.

A repetição do cálculo entre a base do ICMS e a de IBS e CBS para quando o arredondamento alterna entre dois valores.
