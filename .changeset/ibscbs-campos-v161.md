---
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'sinete': minor
---

Grupos novos do IBS e da CBS na NT 2025.002 v1.61, no cálculo e na conferência.

- `@sinete/nfe`: `ibsCbs.classificacao` aceita `gRedBC` (bem de capital usado), `gALCZFMCBS` (CBS zero na Zona Franca de Manaus e nas áreas de livre comércio), `indTransicao408` (transição do art. 408) e `gEstornoCred` com `dPerda` (perda em estoque). Antes, só o grupo `IBSCBS` pronto levava esses campos.
- `@sinete/ibs-cbs/calcular`: `reducaoDaBase`, `areaIncentivada`, `transicaoArt408`, `estornoDeCredito.dPerda`, `creditoPresumido.declaracaoDePagamento` e `creditoPresumido.emitenteNaSuframa`. O texto da declaração está em `DECLARACAO_DE_PAGAMENTO`.
- `@sinete/ibs-cbs/validar`: regras UB16a a UB16c, UB56a, UB66a, UB66c, UB66e, UB118a e UB122a, cada uma a partir da data dela.
- Quem implementa uma calculadora própria recebe os campos novos em `PedidoIbsCbsItem`, e o município do destinatário em `PedidoIbsCbsNota.munDestinatario`, e precisa aplicá-los.
