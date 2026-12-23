---
'@sinete/da': patch
'sinete': patch
---

DANFE: Imposto Seletivo só por unidade de medida e a frase da NFC-e.

- O `pIS` zero que o leiaute obriga no IS só por unidade de medida não conta como percentual: o item imprime a quantidade e o AD REM, sem "BC 0,00 0,00%", e o preço unitário de item fracionado sai certo.
- Na NFC-e, "Já incluídos no valor a pagar" só sai quando `vNFTot` menos `vNF` é a soma dos tributos dos itens.
- Tributo calculado sobre mais que o valor líquido do item (fornecimento quase gratuito tributado pelo valor cheio) vai todo no produto. Antes, um desconto de R$ 99,99 em R$ 100,00 podia sair impresso por mais de R$ 100 mil.
