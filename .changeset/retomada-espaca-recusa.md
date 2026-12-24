---
"@sinete/emissor": minor
"sinete": minor
---

A retomada automática espaça as tentativas do documento que volta sempre com a mesma rejeição. Mais de 30 iguais podem bloquear todas as emissões do emitente (656, ou 678 no MDF-e), e o documento que agora fica `pendente` numa recusa chegaria lá em pouco mais de um dia. Depois de 10 rejeições, `retomarPendentes` tenta a cada 8 horas e conta as esperas em `adiadas`. O serviço paralisado (108 e 109) não conta, e `emitir` e `retomar(ref)` enviam na hora.

Vale para o store com `registrarRecusa` e `recusaRecente`. Se você limpa a tabela de recusas todo dia, como o guia do store ensinava, passe a limpar pela última recusa com mais de 30 dias. Sem os dois, passe `politica: { intervaloDepoisDoAlertaMs: 8 * 60 * 60 * 1000 }` ao `retomarPendentes`, e segure o documento impresso antes da autorização como o guia da retomada ensina.

Fontes: MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e 3.00b Visão Geral, item 8.2.
