---
'@sinete/ibs-cbs': patch
'sinete': patch
---

Acertos na NT 2025.002 v1.61.

- `validar` com `ignorarAtivacao: true` não cobra mais o grupo `IBSCBS` do MEI (UB12-10). O MEI não informa o grupo (NT 2026.005 v1.01, item 2.3).
- `calcular` aceita e exige `estornoDeCredito` com o cClassTrib 410029 na nota de débito de perda em estoque, com o campo novo `tpNFDebito: '07'` na operação (em `calcular` e em `paraClassificado`). A UB116-20 pede o grupo em toda nota desse tipo, e a UB116-10 não o veda nela.
