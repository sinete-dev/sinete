---
"@sinete/ibs-cbs": patch
"sinete": patch
---

Compra governamental de 2027 e 2028 na NF-e: a redistribuição do art. 473 da LC 214/2025 passa a ir na alíquota nominal, como pede a NT 2025.002 v1.61. Na compra da União, `pCBS` é a soma das alíquotas da CBS e do IBS, e `pIBSUF` e `pIBSMun` saem zerados. Na do Estado e do Distrito Federal, `pIBSUF` leva a soma do IBS, e na do Município, `pIBSMun`. Consórcio público e Comitê Gestor (`tpEnteGov` 5 e 6) deixam de ter redistribuição. Antes, só a alíquota efetiva era redistribuída, e a nota era recusada na montagem pela UB28-10, pela UB47-10 e pela UB66-10 (`ibscbs_regra_nt`).

O `validar` segue a v1.61 na UB18-10, na UB37-10 e na UB56-20: a compra governamental tem a alíquota própria, e a regra não se aplica a nota complementar, a nota de crédito 01 nem a nota de débito 04 e 09. Na compra da União, uma classificação com percentual de redução diferente entre a CBS e o IBS (hoje só o 200025) é recusada com `ibscbs_classificacao_invalida` (`entrada_invalida`), porque a NT não diz como somar. O `NAO_IMPLEMENTADAS` lista a UB18-20 e a UB37-20, que conferem a nominal do IBS nesses casos e só entram em homologação em 29/03/2027.
