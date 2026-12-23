---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

Aviso `cobranca_difere_do_total` na nota em que IBS, CBS e IS somam no total e a fatura ou as duplicatas não somam o `vNFTot`. O valor informado não muda, e a nota não é recusada: nenhuma regra da SEFAZ liga os dois, e a diferença pode ser entrada, cobrança parcial ou retenção. O aviso vem com `itens` vazio, porque é da nota inteira.

O aviso `icms_st_menor_com_ibs_cbs` passa a comparar o ICMS e o FCP da substituição tributária em separado, e só nos itens em que IBS e CBS entraram na base do ICMS próprio.
