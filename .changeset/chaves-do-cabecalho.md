---
"@sinete/nfe": patch
"sinete": patch
---

A chave inválida no `gPagAntecipado` do cabeçalho, ou em `gCompraGov.refDFeAnt` na nota sem IBS e CBS, é recusada no caminho dela. Antes, a do `gPagAntecipado` com o dígito errado só era recusada pela SEFAZ. O item só com o ICMS previsto do pagamento antecipado não exige o DIFAL.
