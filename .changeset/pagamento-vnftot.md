---
"@sinete/nfe": patch
"sinete": patch
---

NFC-e com IBS e CBS somados no total (a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`): pagamento, troco e `pagamentoIgualTotal` passam a usar o `vNFTot`, que soma IBS, CBS e IS (NT 2025.002 v1.61, YA03-10, YA03-20 e YA09-10). Com o `vNF`, a SEFAZ recusaria a nota com 865 ou 869. Antes disso os dois totais são iguais e nada muda. Na NF-e, só `pagamentoIgualTotal` muda.
