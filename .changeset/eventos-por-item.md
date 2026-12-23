---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Mais quatro eventos da NT 2026.011 v1.00 no `ClienteNfe`, com valores por item:

- `informarImportacaoNaoIsenta` (112120), importação em área incentivada que não virou isenção.
- `informarFornecimentoNaoRealizado` (112140), fornecimento pago antes e não realizado.
- `solicitarCreditoCombustivel` (211140), combustível consumido por empresa da cadeia.
- `solicitarCreditoAtividade` (211150), crédito que depende da atividade de quem compra.

O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos e aplica 491, 574, 575 e 1357.

Quem implementa a interface `ClienteNfe` à mão, em teste por exemplo, precisa acrescentar os métodos novos desta versão: estes quatro e `registrarEpec`, `solicitarCreditoPresumido`, `informarImobilizacao`, `atualizarPrevisaoEntrega`, `responderNotaCredito`, `informarPerdaDoFornecedor`, `informarPerdaDoAdquirente`, `responderTransferenciaSucessao` e `cancelarEvento`.
