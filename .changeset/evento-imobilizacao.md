---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Imobilização de item (211130) e cancelamento de evento (110001) da NT 2026.011 v1.00.

- `informarImobilizacao` do `ClienteNfe` informa que itens comprados passaram ao ativo imobilizado, com o IBS, a CBS e a quantidade.
- `cancelarEvento` cancela esse evento e os outros da reforma que a NT deixa cancelar na SVRS, com o número e o protocolo do original.
- `aoAssinar`, nos três eventos da reforma, recebe o evento assinado antes do envio, para guardar.
- `solicitarCreditoPresumido` com `dataset` recusa o código que não estava em vigor para nenhum dos dois tributos.
- O padrão do `cOrgao` é a UF de quem assina, e `cOrgao` no pedido o troca. A NT não diz qual é o código, e nada foi conferido na SEFAZ.
- `@sinete/schemas/nfe/evento-imobilizacao/PL_010d` e `@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d`, com os schemas oficiais.
- O simulador registra os dois e aplica 459, 460, 491, 573, 575, 1113 e 1178.
