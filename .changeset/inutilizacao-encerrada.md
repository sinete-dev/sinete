---
"@sinete/transport": minor
"@sinete/nfe": patch
"sinete": minor
---

Acre e Bahia desligaram a inutilização em 11/11/2026 (NT 2023.002 v1.02). A partir dessa data, `inutilizar()` nessas UFs lança `servico_nao_oferecido` antes de enviar, em vez de receber 998 ou HTTP 404. `inutilizacaoEncerrada(uf, ambiente)`, do `@sinete/transport`, traz a data e a fonte.

Em São Paulo o pedido continua sendo enviado, e quem responde é a SEFAZ. A obrigação de inutilizar acabou em 01/11/2026 (Ajustes SINIEF 38/2026 e 40/2026), e a SEFAZ-SP orienta seguir com o número seguinte, sem pedido. A nota técnica marca o fim do serviço para 11/11/2026, mas a [SEFAZ-SP](https://portal.fazenda.sp.gov.br/servicos/nfe) avisa que ele segue disponível até março de 2027.
