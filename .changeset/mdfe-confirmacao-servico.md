---
'@sinete/mdfe': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

MDF-e: confirmação do serviço de transporte pelo contratante (evento 110117).

- `cliente.confirmarServicoTransporte({ chave, nProt, nSeqEvento, contratante })` monta, assina com o certificado do contratante e registra.
- `recuperarEventoRegistrado` aceita `nSeqEvento` e `autor`, para achar o evento certo quando o MDF-e tem vários do mesmo tipo.
- O simulador ganhou o 110117 com as regras K01 a K05 do MOC (636, 222, 218, 747 e 748).

O passo a passo está em `docs/guia/como-fazer/mdfe-confirmacao-e-pagamento.md`.

Quem implementa a interface `ClienteMdfe` à mão, em teste por exemplo, precisa acrescentar `confirmarServicoTransporte` e `alterarPagamentoServico`.
