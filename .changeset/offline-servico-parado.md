---
"@sinete/emissor": minor
"sinete": minor
---

O documento impresso antes da autorização não perde mais o XML quando a SEFAZ está parada. Na NFC-e off-line (`tpEmis` 9), na NF-e em formulário de segurança ou com EPEC (2, 4 e 5) e no MDF-e off-line (2), `emitir` e `retomar` devolviam `recusado` e apagavam os bytes assinados com a autorização em 108 ou 109, consumo indevido (656, ou 678 no MDF-e) ou erro não catalogado (999, na NF-e e na NFC-e). Emitir de novo gerava outra chave, diferente da que está no papel. O defeito existe desde a 0.1.0.

Agora esse caso sai como `pendente`, com `motivo: 'consulta-indefinida'`, `cStat` e `xMotivo`. Os bytes ficam no store, e `retomar` ou `retomarPendentes` manda o mesmo XML. Quem trata `recusado` com 108 nesses documentos passa a receber `pendente`. A recusa do próprio documento, a emissão normal e a SVC não mudam.

Fontes: MOC 7.0 Anexo I, regras B03 e B04 e tabela 4.4.2; MOC MDF-e 3.00b Visão Geral, regras B03 e B04, item 8.2 e item 11.1.
