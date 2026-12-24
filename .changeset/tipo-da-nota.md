---
"@sinete/nfe": minor
"@sinete/sefaz-sim": minor
"sinete": minor
---

A nota de débito 09 (retorno por recusa parcial) aceita CFOP de devolução, como manda a exceção 2 da I08-144. Antes, `montarNfe` e o simulador a recusavam com a 328. E a nota de crédito ou de débito com o tipo errado é recusada antes do envio: débito que não é de saída (1162), falta do tipo (1164 e 1009), tipo fora da finalidade dele (1163 e 1139) e crédito 02 antes de 2029 (1145).
