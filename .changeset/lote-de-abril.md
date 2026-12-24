---
'@sinete/nfe': minor
'sinete': minor
---

A partir de 26/04/2027 em produção, e de 29/03/2027 em homologação, `montarNfe` recusa antes do envio o `gPagAntecipado` no cabeçalho (1290), o `indBemMovelUsado` na NFC-e (1306) e, na nota de débito 07, o documento sem `indRefPerda` (1332) e o tributo do item que nenhum documento estorna (1327, 1336 e 1337).

Quem referencia a nota de pagamento antecipado no cabeçalho da NF-e passa a informar o `gPagAntecipado` do item. A NFC-e não leva o grupo. Antes dessas datas nada muda.
