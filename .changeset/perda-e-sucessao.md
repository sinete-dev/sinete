---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Perda no transporte e sucessão no `ClienteNfe` (NT 2026.011 v1.00):

- `informarPerdaDoFornecedor` (112130) e `informarPerdaDoAdquirente` (211124), com os itens perdidos, roubados, furtados ou perecidos. O leiaute muda em 05/04/2027, e o schema novo ainda não foi publicado.
- `responderTransferenciaSucessao` (212110 e 212120), a resposta de uma sucessora à transferência de crédito de outra.

O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos.
