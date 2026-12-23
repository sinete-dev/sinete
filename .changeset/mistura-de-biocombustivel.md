---
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'sinete': minor
---

Confere a mistura de etanol na gasolina (cClassTrib 620004 e 620005) contra a tabela oficial da IT 2025.004 v1.20: UB14-30 e UB14-50 (rejeições 1043 e 1059) já, e a quantidade da diferença (UB89a-10, UB94a-10, UB99a-10 e UB104a-10, rejeições 1226, 1243, 1256 e 1271) a partir de 22/02/2027 em homologação e 22/03/2027 em produção. Na NF-e, basta o item ter o grupo `comb` com `cProdANP` e `pBio`. `misturaObrigatoria(cProdANP, dia)` devolve o percentual obrigatório. Uma calculadora própria recebe `comb` no pedido.
