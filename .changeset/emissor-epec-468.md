---
'@sinete/emissor': patch
'sinete': patch
---

O emissor mantém os bytes da NF-e recusada com 468 (a UF ainda não tem o EPEC dela). Antes ele os descartava, e a próxima emissão montava outra nota, que não concilia com o EPEC já registrado. `retomar` e `retomarPendentes` reenviam a mesma nota, e `ehTransitorio('nfe', '468')` passa a ser `true`.
