---
'@sinete/emissor': patch
'sinete': patch
---

A retomada avisa do número preso (`999-repetido`, `reenvio-recusado`) também quando o store não tem `registrarRecusa` e `recusaRecente`, ou com `recusaRepetida: false`, mesmo que o alerta comum da nota já tenha saído numa queda. Antes, nessas configurações, o número ficava preso sem aviso.

- **Uma vez só por nota, sem migration.** A marca de que o aviso saiu fica no `xMotivo` da sequência de recusas do próprio documento, na tabela que o store já tem. O texto guardado passa a começar com `[avisado] `. Nenhum erro, desfecho, alerta ou log do pacote mostra esse prefixo, mas quem lê a tabela de recusas direto vai vê-lo.
- **Store sem esses dois métodos:** a marca é do processo. Um job que sobe um processo novo a cada execução repete o aviso, no máximo uma vez por `intervaloDepoisDoAlertaMs` (1 hora), até a nota completar `idadeMaximaMs` (3 dias). Implemente os dois métodos para o aviso sair uma vez só.
- **`recusaRepetida: false` desliga só a barreira do `emitir`.** A conta das rejeições que deixam o XML gravado continua, e com ela a retomada espaça as tentativas.
- **A suíte de contrato confere** que `recusaRecente` devolve o `xMotivo` da última recusa, também quando ela só soma 1. O store do guia já fazia isso.
