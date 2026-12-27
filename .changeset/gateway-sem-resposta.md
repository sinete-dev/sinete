---
"@sinete/transport": minor
"@sinete/nfe": patch
"@sinete/mdfe": patch
---

`semRespostaDaSefaz(status, corpo)` diz se um HTTP 502, 503 ou 504 veio só do balanceador, sem rastro da SEFAZ. Nos clientes da NF-e e do MDF-e, o `resposta_invalida` traz a resposta em `detalhes.semRespostaDaSefaz`. O emissor usa isso no `podeImprimir`.
