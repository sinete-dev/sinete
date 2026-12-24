---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

A base padrão do ICMS e do IPI deixava fora tributos que a norma manda somar. Só muda para quem não informa `vBC`, e para a importação com ST por MVA sem `vBCST`.

- **Venda a consumidor final com IPI:** a base do ICMS próprio agora soma o IPI do item, ou o devolvido (`impostoDevol`) na devolução (LC 87/1996, art. 13, § 2º). O `vBC` e o `vICMS` aumentam. O `vNF` só muda com ICMS-ST calculado, porque o ICMS próprio abatido fica maior e a retenção diminui.
- **`vICMS` informado sem `vBC` nessa venda:** passa a ser recusado com `valor_divergente`. Vale também para `vICMSOp`, `vFCP` e `vICMSST`. Informe o `vBC` ou corrija os valores.
- **Importação com ICMS ou IPI por alíquota:** a montagem recusa com `campo_obrigatorio` até você informar `icms.vBC`, `ipi.vBC` (com II ou IOF) e, na ST por MVA, `icms.st.vBCST`. Antes, o IPI era calculado sem o II, e o `vNF` saía menor. O ICMS saía sobre o valor da operação, sem o próprio imposto na base. Nem todas as parcelas da base estão na entrada, por isso o sinete não a calcula.
- **Devolução de nota emitida antes desta versão:** informe o `icms.vBC` da nota de origem. Sem ele, a devolução a consumidor final soma o IPI e estorna mais ICMS do que a venda destacou.

**Reveja as notas já autorizadas, de qualquer versão anterior, montadas sem o `vBC` nestes casos:**

- venda a consumidor final (`indFinal` 1) com IPI e ICMS próprio: `vBC` e `vICMS` menores que o devido. Com ST calculada, `vICMSST` maior;
- importação (CFOP 3xxx) com II ou IOF e IPI por alíquota: `vIPI` e `vNF` menores;
- importação com ICMS por alíquota: `vBC` e `vICMS` menores, e também `vBCST` e `vICMSST` na ST por MVA.

Como corrigir cada nota depende do caso e da legislação do estado. Consulte a sua contabilidade.
