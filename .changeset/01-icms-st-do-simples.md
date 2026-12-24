---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

**Mudança que quebra: o ICMS-ST do Simples Nacional exige a dedução da operação própria.** Vale para os CSOSN 201, 202, 203 e para o 900 com substituição tributária e sem ICMS próprio. Sem `st.vICMSDeducaoST` nem `st.vICMSST`, a montagem agora recusa com `campo_obrigatorio`.

```diff
-st: { modBCST: '4', pMVAST: '40', pICMSST: '18' }
+st: { modBCST: '4', pMVAST: '40', pICMSST: '18', vICMSDeducaoST: '2.70' }
```

- **Por quê:** a retenção calculada não abatia o ICMS da operação própria, como manda a Resolução CGSN 140/2018, art. 28, §§ 2º e 3º. Num item de 15,00, o `vICMSST` saía 3,78 em vez de 1,08, e o `vNF`, 18,78 em vez de 16,08.
- **Quem é afetado:** optante do Simples que deixa o sinete calcular a retenção sem informar `vICMSDeducaoST`, em qualquer finalidade, da `sinete` 0.1.0 à 0.9.1. A SEFAZ não confere esse valor, então a nota pode ter sido autorizada com ele. Reveja as já emitidas nesse caso.
- **O que informar:** a alíquota interna ou interestadual sobre o valor da operação própria, ou `'0'` se não há o que abater. Na 0.9.1 o campo já funciona e é o contorno.
- **Quem já calcula a retenção** informa `st.vICMSST`, que deixa de dar `valor_divergente` sem a dedução.
