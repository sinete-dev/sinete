---
'@sinete/nfe': minor
'sinete': minor
---

Aviso `retencao_monofasica_divergente` no CST 15, quando o `vICMSMonoReten` informado difere em mais de 0,01 de `qBCMonoReten × adRemICMSReten`, vezes 0,3333 nos códigos ANP da regra N41-20 (NT 2023.001 v1.60).

- **O valor informado continua na nota e no total.** Nada passa a ser recusado na montagem.
- **Na NF-e normal,** a SEFAZ recusa essa diferença com 964 (N41-10 e N41-20). Nas outras finalidades nenhuma regra confere a conta, e o valor errado passava sem sinal.
- **Com `pRedAdRem`,** a comparação é com a conta sem a redução, porque as duas regras não abrem exceção para ela.
- **`AvisoNfe.code` ganha um caso.** Um `switch` exaustivo sobre ele precisa tratar o novo valor.
