---
'@sinete/nfe': minor
'@sinete/schemas': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

Solicitação de apropriação de crédito presumido do IBS e da CBS por evento (211110, NT 2026.011 v1.00).

- `solicitarCreditoPresumido` do `ClienteNfe` monta, assina e envia o evento à SVRS, para qualquer UF. Leva a chave da nota, quem solicita e, por item, o código, a base e os percentuais. Os valores são calculados.
- Antes de assinar, recusa NFC-e, item repetido e número fora do formato. Com `dataset`, confere cada código com a tabela `cCredPres`: se existe, se é de evento e quais tributos exige ou veda.
- O padrão do `cOrgao` é a UF de quem solicita, e `cOrgao` no pedido o troca. A NT não diz qual é o código, e nada foi conferido na SEFAZ.
- Fica de fora a declaração de pagamento ao fornecedor (`xDecPag`), que a NT traz para 05/04/2027 e o XSD publicado ainda não tem.
- `@sinete/schemas/nfe/evento-credito-presumido/PL_010d`, com o schema oficial.
- O simulador registra o evento e aplica 491, 574, 575, 1347, 1358 e 1359. Não confere a tabela `cCredPres`.
