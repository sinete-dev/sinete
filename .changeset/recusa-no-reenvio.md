---
"@sinete/emissor": minor
"sinete": minor
---

Cancelamento, carta de correção e encerramento: o pedido recusado com 999 consulta a chave antes de responder `recusado`, porque a SEFAZ pode ter registrado o evento. Quando a consulta que confere o evento é recusada pelo serviço (108, 656), ou mostra o documento cancelado sem trazer o evento, o desfecho é `pendente`, e não `recusado`. Repetir o pedido depois acha o evento registrado.
