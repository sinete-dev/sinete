---
'@sinete/nfe': minor
'sinete': minor
---

**NF-e (modelo 55): pagamento com `tPag` 99 (outros) sem a descrição em `xPag` é recusado na montagem.** É uma recusa nova do `montarNfe` e do emissor: `campo_obrigatorio` em `pagamento.detPag[n].xPag`. A nota já voltava da SEFAZ com a rejeição 441 (NT 2020.006 v1.31, YA02a-10, em produção desde 01/09/2021). Quem usa o 99 informa o meio de pagamento em `xPag`, com 2 a 60 caracteres.

- **Código da ocorrência:** com `tPag` 99, o `xPag` vazio ou só com espaços passa de `campo_invalido` para `campo_obrigatorio`, no mesmo caminho.
- **Rótulo:** `rotuloDoCaminho` nomeia o campo, "Descrição do meio de pagamento".
