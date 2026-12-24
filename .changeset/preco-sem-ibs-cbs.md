---
'@sinete/nfe': patch
'@sinete/ibs-cbs': patch
'sinete': patch
---

Documentação do preço a partir de 2027: `vUnCom` e `vProd` vão sem IBS, CBS e IS, que o montador soma no `vItem` e no `vNFTot` (NT 2026.008 v1.02). O guia traz um exemplo com números e avisa que o `vBC` do ICMS calculado pelo sinete não inclui IBS e CBS, embora os fiscos de São Paulo e do Paraná entendam que eles entram a partir de 2027. Quem precisa incluí-los usa a opção `ibsCbsNaBaseDoIcms`, também desta versão, na operação própria, ou informa o `vBC`, já reduzido, e o `vBCST`. A mensagem de `ibscbs_base_ausente` não fala mais em regra por publicar: a NT 2026.008 removeu a UB16-10. Nenhum cálculo muda.
