---
'@sinete/nfe': minor
'@sinete/sefaz-sim': minor
sinete: minor
---

O destinatário pode registrar a mesma manifestação pela segunda vez: `cliente.manifestar` aceita `nSeqEvento` 2 na confirmação, no desconhecimento e na operação não realizada (NT 2020.001 v1.60, item 3.E e regra H02). Sem o campo, o evento sai com 1, como antes. Valor fora de 1 e 2, ou 2 na ciência, é recusado antes do envio. O simulador passa a aceitar a sequência 2 nas três conclusivas.
