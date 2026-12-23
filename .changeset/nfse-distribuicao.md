---
'@sinete/nfse': minor
'sinete': minor
---

NFS-e recebidas pela distribuição do ADN (Manual de Contribuintes das APIs do ADN v1.1, de 03/11/2026).

- `cliente.distribuicaoDFe({ ultNSU }, { interessado })` devolve as NFS-e e os eventos em que o interessado é emitente, tomador ou intermediário. O interessado pode ser outro CNPJ da mesma base, sem procuração, ou outra inscrição, com procuração. Fim da fila é `autorizado` com `documentos` vazio, e os erros do manual (E2243 a E2247 entre eles) são `recusado`.
- `sincronizarDistribuicao(cliente, { ultNSU, interessado, aoReceber })` percorre a fila com o cursor gravado por quem integra.
- `cliente.distribuicaoEventos(chave)` lista todos os eventos de uma NFS-e, sem o tipo e a sequência que `consultarEventos` exige.
- Documento que o sinete não sabe ler (tipo ou versão nova, arquivo que não abre, chave que não confere) vem com `tipo: 'outro'`, o NSU, o `motivo` e o conteúdo, sem derrubar o lote.

Quem implementa a interface `ClienteNfse` à mão, em teste por exemplo, precisa acrescentar `distribuicaoDFe` e `distribuicaoEventos`.

O passo a passo está em `docs/guia/como-fazer/nfse-recebidas.md`, com um exemplo que roda contra o simulador.

Nada disso foi conferido no ambiente real. O manual não define o tamanho do lote, o limite de consumo nem a espera depois do fim da fila, e os nomes dos campos da resposta vêm de uma cópia do Swagger, porque o oficial exige certificado.
