---
'@sinete/da': patch
'sinete': patch
---

O DANFE da internação da Zona Franca (`nDPI`) imprime preços e totais com IBS, CBS e IS incluídos, como nas outras notas de 2027. O Imposto de Importação, que fica fora do `vNF` e dentro do `vNFTot`, fazia a conta não fechar, e os valores saíam sem os tributos.
