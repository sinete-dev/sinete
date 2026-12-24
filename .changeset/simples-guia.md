---
'@sinete/nfe': patch
'sinete': patch
---

NF-e e NFC-e: acertos no `gTribSN` do optante do Simples Nacional, e o guia com um exemplo por regime.

- **Opção `receitaBruta`:** não é consultada no item que já traz os valores do `gTribSN`. A devolução que repete o XML do fornecedor deixa de voltar com `valor_divergente`.
- **Receita bruta que depende do ICMS:** com `ibsCbsNaBaseDoIcms: true`, o `gTribSN` é recalculado com o ICMS que sai na nota, também no item com `vBC` informado.
- **Devolução da própria venda à União** no regime sem `gIBSSN` (`CRT` 2, ou `CRT` 3 com `tpRegimeIBSCBS` 3): a montagem recusa a classificação, como já recusava a venda. O grupo pronto continua aceito.
