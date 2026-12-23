---
"@sinete/emissor": minor
"sinete": minor
---

NF-e, NFC-e e MDF-e, em qualquer forma de emissão: quando o envio ficava sem resposta, a consulta dizia que a chave não constava e o reenvio voltava com 108, 109, 656 (678 no MDF-e), 999 ou outra recusa que não é da nota, o desfecho era `recusado` e o XML era apagado. A SEFAZ ainda podia autorizar o primeiro envio. Agora o desfecho é `pendente`, com o `cStat` da recusa e o XML guardado, e a retomada resolve. O cancelamento, a carta de correção e o encerramento recusados com 999 passam a consultar a chave antes de responder `recusado`. Quando a consulta que confere um evento é recusada pelo serviço (108, 656), o desfecho do evento é `pendente`, e não `recusado`: repetir o pedido depois acha o evento registrado.
