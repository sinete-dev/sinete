---
"@sinete/emissor": minor
"sinete": minor
---

NF-e, NFC-e e MDF-e: a resposta 999 (erro não catalogado) ao envio devolvia `recusado` e apagava o XML, e a SEFAZ pode ter autorizado o documento antes da exceção. Agora o emissor consulta a chave na hora. Se ela está autorizada, o desfecho é `autorizado`. Se não consta, continua `recusado`, com o XML apagado. Se a consulta não responde ou não decide, o desfecho é `pendente`, com o 999 em `anterior`, e a retomada resolve. 108, 109 e 656 em emissão normal não mudam. Fonte: MOC 7.0 Anexo I, tabela 4.4.2.
