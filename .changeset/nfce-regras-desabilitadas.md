---
'@sinete/nfe': patch
'@sinete/rejeicoes': patch
'@sinete/emissor': patch
'sinete': patch
---

**A NFC-e deixa de recusar o que a SEFAZ aceita.** Duas conferências do `montarNfe` seguiam regras que as notas técnicas já tiraram:

- **`tPag` 99 (outros):** era recusado pela YA02-50, eliminada pela NT 2020.006 v1.20. Agora é aceito e exige a descrição em `xPag` (YA02a-10, rejeição 441).
- **Transportador:** era exigido na entrega a domicílio (X03-20, rejeição 786) e recusado fora dela (X03-10, 754). A NT 2023.004 desabilitou as duas, em produção desde 01/04/2024. Agora é opcional em qualquer venda.

No catálogo, 754 e 786 saem marcadas como revogadas, a 441 entra, e a 436 passa a ter a mensagem da YA02-60 ("Código do meio de pagamento inexistente."), nos modelos 55 e 65.

No emissor, 754 e 786 deixam de liberar o número depois de um envio sem veredito: o XML fica guardado.
