---
"@sinete/da": patch
"sinete": patch
---

DANFE e DANFE NFC-e a partir de 2027, preço com os tributos incluídos:

- Item tributado pelo valor cheio, sem abater o desconto da base: o desconto sai como no XML, e o tributo vai no produto e nas despesas. Antes, o preço e o desconto impressos saíam multiplicados quando o desconto era grande.
- Imposto Seletivo só por unidade de medida, com `pIS` zerado no XML: o preço unitário usa a alíquota por unidade, e não o valor arredondado em centavos.
