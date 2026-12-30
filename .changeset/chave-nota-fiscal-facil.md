---
"@sinete/validators": patch
"@sinete/nfe": patch
"@sinete/cte": patch
"@sinete/sefaz-sim": patch
---

A chave da Nota Fiscal Fácil (`tpEmis` 3) com emitente pessoa física é aceita em qualquer série. A NT 2021.002 v1.12 (item 2.1, RV BA02-30 e P12-26) põe o ano na série e identifica o emitente pelo 5º dígito do número (1 é CNPJ, 2 é CPF), e `lerChaveAcesso` exigia CNPJ de 0 a 909. Com isso, a consulta, a manifestação e a referência a essas notas eram recusadas com `chave_emitente_invalido` antes de chegar à SEFAZ. `cpf` e `cnpj` da chave lida seguem a mesma regra. Chave de `tpEmis` 3 anterior a abril de 2021 é do SCAN e continua pela série.
