---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Perda no transporte e sucessão no `ClienteNfe` (NT 2026.011 v1.00):

- `informarPerdaDoFornecedor` (112130) e `informarPerdaDoAdquirente` (211124), com os itens perdidos, roubados, furtados ou perecidos. **De 05/04/2027 em diante, a SEFAZ deve recusar os dois em produção (em homologação, desde 08/03/2027).** A NT 2026.011 v1.00 torna obrigatória a data da perda (`dPerda`, p. 14 e 28) e, no do fornecedor, a chave da nota de compra em cada estorno. O schema publicado ainda não tem esses campos, então o sinete não os envia. Os dois eventos vão pedir uma versão nova do sinete antes dessa data ([#269](https://github.com/sinete-dev/sinete/issues/269)).
- `responderTransferenciaSucessao` (212110 e 212120), a resposta de uma sucessora à transferência de crédito de outra.

O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos.
