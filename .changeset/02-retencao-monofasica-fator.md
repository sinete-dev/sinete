---
'@sinete/nfe': minor
'sinete': minor
---

**Retenção do ICMS monofásico (CST 15) saía três vezes maior.** O `montarNfe` calculava o `vICMSMonoReten` como quantidade vezes alíquota ad rem, sem o fator 0,3333 que a regra N41-20 da NT 2023.001 v1.60 manda aplicar em 12 códigos ANP: 420102004, 420102005, 420105001, 820101003, 820101011, 820101012, 820101013, 820101026, 820101027, 820101032, 820101033 e 820101034. No exemplo oficial da NT, a retenção é 52,26 e saía 156,80. O valor a mais entrava também no `vNF`.

- **Quem é afetado:** quem emitiu NF-e com CST 15 num desses códigos sem informar o `vICMSMonoReten`, em qualquer versão desde a 0.1.0.
- **Na nota normal (`finNFe` 1),** a regra é obrigatória em produção desde 30/10/2023 (14/07/2025 nos códigos 820101xxx), e a SEFAZ recusa com 964.
- **Nas notas complementar, de ajuste, de devolução, de crédito e de débito (`finNFe` 2 a 6),** a regra não se aplica, e pelo texto da NT nenhuma outra acusa o valor. **Reveja as notas já autorizadas nesses cinco casos:** a retenção e o total podem estar errados. Como corrigir cada uma depende do caso e da legislação do estado. Consulte a sua contabilidade.
- **Sem atualizar,** informe o `vICMSMonoReten` já com o fator. O valor informado prevalece sobre a conta.
