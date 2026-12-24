---
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

O ICMS-ST calculado nos CSOSN 201, 202, 203 e no 900 sem ICMS próprio não abatia o ICMS da operação própria, como manda a Resolução CGSN 140/2018, art. 28. A retenção saía maior, e o `vNF` também. **Muda para quem deixa o sinete calcular:** sem `st.vICMSDeducaoST` nem `st.vICMSST`, a montagem agora recusa com `campo_obrigatorio`. Informe a dedução, com `'0'` se não há o que abater, ou a retenção pronta. O `vICMSST` informado sem a dedução deixa de dar `valor_divergente`.
