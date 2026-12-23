---
'@sinete/mdfe': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

MDF-e: alteração do pagamento do serviço de transporte (evento 110118).

- `cliente.alterarPagamentoServico({ chave, nProt, nSeqEvento, pagamento })` confere, monta, assina e registra o pagamento de um contratante, com as mesmas regras do grupo no MDF-e.
- O simulador ganhou o 110118 com as regras K01 a K14 do MOC (636, 222, 218, 749 e as do pagamento).

O passo a passo está em `docs/guia/como-fazer/mdfe-confirmacao-e-pagamento.md`.
