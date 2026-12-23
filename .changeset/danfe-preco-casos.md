---
"@sinete/da": patch
"sinete": patch
---

DANFE e DANFE NFC-e a partir de 2027, preço com os tributos incluídos:

- Item com tributo maior que o valor líquido, como a venda quase gratuita tributada pelo valor cheio: o tributo vai só no produto. Antes, o preço e o desconto impressos saíam multiplicados.
- Imposto Seletivo só por unidade de medida, com `pIS` zerado no XML: o preço unitário usa a alíquota por unidade, e não o valor arredondado em centavos.
