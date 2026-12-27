---
"@sinete/emissor": minor
"sinete": minor
---

Cancelamento, carta de correção e encerramento: o pedido recusado com 999 consulta a chave, porque a SEFAZ pode ter registrado o evento. Se a consulta ainda não mostra o evento, o desfecho também é `pendente`, como diz a nota do evento que pode estar registrado. Quando a consulta que confere o evento é recusada pelo serviço (108, 656), ou mostra o documento cancelado sem trazer o evento, o desfecho é `pendente`, e não `recusado`. Repetir o pedido depois acha o evento registrado.
