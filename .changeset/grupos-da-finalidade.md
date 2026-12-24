---
"@sinete/nfe": minor
"sinete": minor
---

`montarNfe` recusa antes do envio o item que a SEFAZ recusaria pelos grupos dele: sem ICMS e sem ISSQN (1002), com tributos devolvidos fora da devolução (354) e com ICMS previsto fora do pagamento antecipado (1280) ou sem ele, a partir de 01/03/2027 em produção (1281). Antes, o item só com IBS e CBS era montado e voltava rejeitado.
