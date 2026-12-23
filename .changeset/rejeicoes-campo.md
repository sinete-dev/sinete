---
'@sinete/rejeicoes': minor
'sinete': minor
---

Catálogo de rejeições da NF-e e da NFC-e.

- `regras[].campo`: o id do campo do leiaute que a regra confere (`C17` na regra `C17-20`). Regra de certificado, mensagem, lote, assinatura e evento fica sem ele, porque o id dela repete o de um campo com outro sentido (F03 no 213, B03 no 108, D03 no 402 e A07 no 282).
- O 114 (SVC não ativada para a UF) entra no catálogo, com causa, correção e orientação.
- O 617 e o 552 (chave de acesso com CNPJ ou CPF inválido) passam de `cadastro` para `regra-negocio`.
