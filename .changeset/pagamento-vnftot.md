---
"@sinete/nfe": patch
"sinete": patch
---

NFC-e com fato gerador a partir de 01/01/2027: pagamento, troco e `pagamentoIgualTotal` passam a usar o `vNFTot`, que soma IBS, CBS e IS (NT 2025.002 v1.61, YA03-10, YA03-20 e YA09-10). Com o `vNF`, a SEFAZ recusaria a nota com 865 ou 869. Até 31/12/2026 os dois totais são iguais e nada muda. Na NF-e, só `pagamentoIgualTotal` muda.
