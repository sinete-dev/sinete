---
"@sinete/nfe": patch
"sinete": patch
---

O log do envio com lote recebido (`nfe.autorizacao` com `cStat` 103) traz o `nRec`, e o da consulta do recibo (`nfe.recibo`) traz a `chNFe`. Assim dá para registrar que a nota passou por recibo também quando ela sai autorizada, denegada ou recusada.
