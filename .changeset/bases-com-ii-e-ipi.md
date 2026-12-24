---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

A base padrão do ICMS e do IPI deixava fora tributos que a norma manda somar. Só muda para quem não informa `vBC`.

- **Venda a consumidor final com IPI:** a base do ICMS do regime normal agora soma o IPI do item (LC 87/1996, art. 13, § 2º). O `vBC` e o `vICMS` aumentam. O `vNF` só muda com ICMS-ST calculado, porque o ICMS próprio abatido fica maior e a retenção diminui.
- **Importação com II ou IPI:** a montagem recusa com `campo_obrigatorio` até você informar `ipi.vBC` (com II) e `icms.vBC`. Antes, o IPI era calculado sem o II, e o `vNF` saía menor. Nem todas as parcelas da base estão na entrada, por isso o sinete não a calcula.
