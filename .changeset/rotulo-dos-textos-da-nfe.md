---
"@sinete/nfe": patch
"sinete": patch
---

`rotuloDoCaminho` da NF-e nomeia todos os campos de texto conferidos na entrada. Faltavam o pedido de compra e o item dele, a informação adicional do produto, os volumes, a fatura e a duplicata, a descrição do pagamento, o endereço do transportador, o país, o processo da Suframa, o texto das observações e o grupo de compra. O erro num deles saía só com o grupo (`Item 1` em vez de `Item 1, Pedido de compra`), e quem preencheu a nota não sabia o que corrigir.
