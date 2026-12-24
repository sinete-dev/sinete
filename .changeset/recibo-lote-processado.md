---
"@sinete/nfe": minor
"sinete": minor
---

**A rejeição da NF-e diz se o lote já foi julgado.** `autorizar`, `consultarRecibo` e `aguardarRecibo` devolvem `loteProcessado: true` na recusa que veio no protocolo da nota. Sem o campo, a recusa é do pedido, e um lote recebido antes ainda pode estar na fila. O mesmo `cStat` (999, 215) sai nos dois casos.
