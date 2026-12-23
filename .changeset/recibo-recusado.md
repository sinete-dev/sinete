---
"@sinete/emissor": minor
"sinete": minor
---

NF-e com lote recebido (103): a consulta do recibo recusada com 106 (lote não localizado), 108, 109, 656 ou outra recusa que não é da nota devolvia `recusado` e apagava o XML, mesmo em emissão normal, com a nota podendo estar autorizada. Agora o desfecho é `pendente`, com `motivo: 'lote-em-processamento'` e o `nRec`, e a retomada consulta a chave. Fonte: MOC 7.0 Anexo I, tabelas 4.4.1 e 4.4.2.
