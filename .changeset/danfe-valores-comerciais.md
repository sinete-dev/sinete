---
'@sinete/da': minor
'sinete': minor
---

DANFE pela NT 2026.010 v1.10 e DANFE NFC-e pelo Manual 6.1.

- Preço unitário, total do item, frete, seguro, outras despesas, desconto e totais saem com IBS, CBS e IS incluídos, no retrato, na paisagem, no Simplificado e na NFC-e. Vale para a nota em que `vNFTot` menos `vNF` é a soma dos tributos dos itens, o que acontece a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`. Nas outras, os itens continuam como no XML.
- O total da nota é o `vNFTot`, quando informado.
- Na NFC-e, as linhas "(+) CBS", "(+) IBS" e "(+) IS" deram lugar ao bloco "TRIBUTOS MERAMENTE INFORMATIVOS", depois das formas de pagamento.
- No item, a monofasia sai com os campos do grupo dela, e a alíquota por unidade de medida (monofasia e IS) sai com a quantidade e sem "%".
