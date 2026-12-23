---
'@sinete/nfe': minor
'sinete': minor
---

Transferência de crédito, ajuste de competência e crédito presumido da Zona Franca na classificação do item.

`classificacao` da NF-e aceita `gTransfCred` (CST 800), `gAjusteCompet` (811) e `gCredPresIBSZFM` (810), que antes só saíam pelo grupo pronto. Os valores são os que quem emite apurou, e o item não leva `vBC`. Uma calculadora própria recebe os três no pedido e precisa devolvê-los no grupo.
