---
'@sinete/mdfe': patch
'@sinete/sefaz-sim': patch
'sinete': patch
---

MDF-e: o pagamento da operação (110116) compara as parcelas com a emissão do MDF-e, como manda a K13 do MOC, e não mais com o dia do evento.

- O cliente recusava antes do envio uma parcela já vencida que a SEFAZ aceita. `pagamentoOperacao` aceita `dataEmissao`, e sem ela confere só o mês da chave.
- O simulador segue a mesma regra, e responde 218 e 609 com o protocolo e a data do cancelamento ou do encerramento.
