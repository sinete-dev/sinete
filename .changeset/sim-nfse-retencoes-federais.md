---
'@sinete/sefaz-sim': patch
'sinete': patch
---

**NFS-e simulada desconta as retenções federais.** O `vTotalRet` soma `vRetCP`, `vRetIRRF` e `vRetCSLL` ao ISSQN retido, e o `vLiq` desconta o total. Antes só o ISSQN retido entrava. No MEI, na imunidade, na exportação, na não incidência, no regime especial e na exigibilidade suspensa, o grupo `valores` sai só com o `vLiq`, como pede o Anexo I. Retenções e descontos acima do valor do serviço são recusados com a E0428.
