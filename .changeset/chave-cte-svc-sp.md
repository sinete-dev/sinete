---
"@sinete/validators": patch
"@sinete/mdfe": patch
"sinete": patch
---

A chave de CT-e e de CT-e OS autorizado na SVC-SP (`tpEmis` 8) passa a ser aceita.

- `@sinete/validators`: o `lerChaveAcesso` recusava o `tpEmis` 8 com `chave_tpemis_invalido` em qualquer modelo. Ele passa a valer nos modelos 57 e 67, e segue recusado nos outros.
- `@sinete/mdfe`: o MDF-e que relaciona um CT-e desses monta, em vez de parar em `chave_invalida`.
