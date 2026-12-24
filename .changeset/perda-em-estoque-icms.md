---
'@sinete/ibs-cbs': patch
'@sinete/nfe': patch
---

A nota de débito de perda em estoque (07) que só estorna ICMS, com o cClassTrib 410029, sai sem o grupo `gEstornoCred`.

A NT 2025.002 v1.60 deixou de exigir o grupo em toda nota 07 (UB116-20, rejeição 1173), em produção desde 14/12/2026. O sinete ainda exigia e recusava essa nota antes de enviar. O 410030 continua exigindo o grupo, pela tabela oficial.

Quem informa `gEstornoCred` com o 410029 precisa tirar até 21/03/2027. A partir de 22/03/2027 (22/02 em homologação) a SEFAZ recusa com 1172 (UB116-10), e o `montarNfe` recusa antes.
