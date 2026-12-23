---
"@sinete/nfe": patch
"sinete": patch
---

A chave inválida no `gPagAntecipado` do cabeçalho, ou em `gCompraGov.refDFeAnt` na nota sem IBS e CBS, é recusada no caminho dela. Antes, a do `gPagAntecipado` com o dígito errado só era recusada pela SEFAZ. O recebimento antecipado de ente público (`tpOperGov` 4) não exige o DIFAL.
