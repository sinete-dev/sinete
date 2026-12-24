---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

Dois avisos do Imposto Seletivo na nota montada (NT 2026.013 v1.00). Nenhum impede a emissão.

`is_exigido`: NF-e modelo 55 emitida a partir de 01/03/2027 com NCM sujeito ao imposto e sem o grupo `IS`. A SEFAZ passa a recusar em 15/03/2027 (rejeição 1013), também na revenda. Em homologação, o aviso começa em 02/02/2027.

`is_valor_divergente`: o `vIS` informado não fecha com a base e as alíquotas do grupo. A SEFAZ não confere esse valor.

Os dois são casos novos de `AvisoNfe.code`. O sinete continua sem calcular o Imposto Seletivo.
