---
'@sinete/emissor': patch
'sinete': patch
---

A retomada avisa do número preso (`999-repetido`, `reenvio-recusado`) também quando o store não tem `registrarRecusa` e `recusaRecente`, ou com `recusaRepetida: false`, mesmo que o alerta comum da nota já tenha saído numa queda. Antes, nessas configurações, o número ficava preso sem aviso.

- **Uma vez só por nota, sem migration.** A marca de que o aviso saiu fica no `xMotivo` da sequência de recusas do próprio documento, na tabela que o store já tem. Num store sem esses dois métodos, o aviso sai em até 24 horas depois do alerta comum, e um job que sobe um processo novo a cada execução o repete uma vez por dia.
- **`recusaRepetida: false` desliga só a barreira do `emitir`.** A conta das rejeições que deixam o XML gravado continua, e com ela a retomada espaça as tentativas.
- **A suíte de contrato confere** que `recusaRecente` devolve o `xMotivo` da última recusa, também quando ela só soma 1. O store do guia já fazia isso.
