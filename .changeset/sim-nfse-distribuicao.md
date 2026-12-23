---
'@sinete/sefaz-sim': minor
---

A distribuição do ADN na NFS-e simulada (`criarNfseSim`): `GET /adn/contribuintes/DFe/{NSU}` e `GET /adn/contribuintes/NFSe/{chave}/Eventos`. Notas e eventos entram na fila do prestador, do tomador e do intermediário. A opção `distribuicao` define o tamanho do lote, as procurações e o código do fim da fila, `sim.distribuir` põe na fila um documento de fora e `sim.recusarDistribuicao` força um erro do manual.
