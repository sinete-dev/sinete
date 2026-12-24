---
"@sinete/nfe": minor
"@sinete/schemas": minor
"@sinete/sefaz-sim": minor
"sinete": minor
---

`informarQuitacao` no `ClienteNfe`: o evento 112110 da NT 2026.011 v1.00, que informa o pagamento integral da nota e libera o crédito presumido de quem compra. Vai à SVRS. Na nota de saída quem informa é o emitente (`tpAutor: '1'`), e na de entrada, o destinatário (`tpAutor: '2'`).

Em produção, a SEFAZ só aceita o evento a partir de 2028 (rejeição 1354). Antes disso o sinete recusa sem assinar nem enviar, pelo `relogio`. Em homologação sai em qualquer data.

Quem implementa `ClienteNfe` por conta própria (um dublê de teste, por exemplo) acrescenta o `informarQuitacao`.

- `@sinete/schemas/nfe/evento-quitacao/PL_010d`, com o schema oficial.
- O `@sinete/sefaz-sim` registra o 112110, com 1347, 1354, 574 e 575.
