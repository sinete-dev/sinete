---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

**Partilha do ICMS (`ICMSPart`), do faturamento direto de veículos:** sem `vBC` informado, a base do ICMS próprio agora é o `pBCOp` aplicado ao valor da operação com o IPI (Convênio ICMS 51/00, cláusula segunda, § 1º, e NT 2009/005). Antes, o `pBCOp` ia para o XML e não entrava na conta.

- **O que muda:** com os percentuais do convênio e sem `pRedBC`, o `vBC` e o `vICMS` diminuem, e o `vICMSST` calculado aumenta. O IPI entra na base também com destinatário contribuinte.
- **`vICMS` ou `vICMSST` informado sem `vBC`, pela conta antiga:** passa a ser recusado com `valor_divergente`. Informe o `vBC` ou corrija o valor.
- **`pBCOp` com `pRedBC`:** a montagem pede o `vBC` com `campo_obrigatorio`. O percentual do convênio já considera a redução, e os dois juntos a aplicariam duas vezes. Vale também para `pBCOp` zero ou maior que 100. Com `pBCOp` 100, o `pRedBC` segue como antes.
- **Devolução de nota emitida antes desta versão:** informe o `icms.vBC` da nota de origem.

**Reveja as notas já autorizadas, de qualquer versão anterior,** com `ICMSPart`, `pBCOp` menor que 100 e sem `vBC` informado: o `vBC`, o `vICMS` e o `vICMSST` calculados saíram errados. Sem `pRedBC`, os dois primeiros saíram maiores que o devido e o terceiro, menor. Com `pRedBC`, pode ser o contrário. Como corrigir depende do caso e da legislação dos dois estados. Consulte a sua contabilidade.
