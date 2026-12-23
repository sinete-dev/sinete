---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Previsão de entrega (112150) e aceite da nota de crédito (211128) da NT 2026.011 v1.00.

- `atualizarPrevisaoEntrega` do `ClienteNfe` muda a data de previsão de entrega de uma nota autorizada.
- `responderNotaCredito` diz se o destinatário concorda com o débito que uma nota de crédito lançou na apuração dele.
- `@sinete/schemas/nfe/evento-previsao-entrega/PL_010d` e `@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d`, com os schemas oficiais.
- A documentação de `aoAssinar` diz que cada reenvio assina outro evento, e que o anterior não se descarta.
- O simulador registra os dois e aplica 491, 573, 574, 575, 1154, 1155 e 1353.
