---
'@sinete/nfe': patch
---

Na internação da Zona Franca de Manaus, com `produto.nDPI` em qualquer item, o Imposto de Importação sai do `vII` e do `vNF` totais.

É a exceção da W11-10 na NT 2025.002 v1.61, em produção desde 09/12/2026. Antes, o sinete somava o II, e a SEFAZ da UF que aplica a regra recusaria a nota com 601. O II continua no item e, na nota com IBS e CBS, no `vItem` e no `vNFTot`, porque a regra do `vItem` (VB01-10) não tem essa exceção. Nessa nota, o pagamento é conferido contra o `vNFTot`.
