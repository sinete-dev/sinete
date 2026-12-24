---
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'sinete': minor
---

NF-e e NFC-e: o `gTribSN` do optante do Simples Nacional sai da classificação do item (NT 2026.005 v1.01, itens 2.3 e 2.4).

- **`classificacao.gTribSN`** recebe as alíquotas efetivas (`gIBSSN.pIBSSN` e `gCBSSN.pCBSSN`) e a `receitaBruta` do item. A calculadora padrão faz `receitaBruta × alíquota ÷ 100`, com duas casas por item, e o total soma os itens. O valor informado que não fecha volta como `valor_divergente`.
- **`calculadoraIbsCbs({ receitaBruta })`** diz a receita bruta do item que não a traz. O sinete não presume uma, porque a NT não diz como apurá-la.
- **O `gIBSCBS` segue o regime**, mas só no item com `gTribSN`: no `CRT` 1 fora do regime regular ele não sai, e o `vBC` é recusado. No `CRT` 2, sai com a CBS zerada. Sem `gTribSN`, a nota sai como antes.
- **Na importação**, fora do Simples Nacional, o `gIBSCBS` sai cheio em qualquer regime que o leve, e o `gTribSN` gera aviso.
- **Compra da União em 2027 e 2028:** o `pIBSSN` sai zero e o `pCBSSN`, com a soma das duas alíquotas. Os valores informados passam junto. A devolução da própria venda à União faz a mesma soma. No regime sem `gIBSSN`, não há regra publicada, e a montagem recusa.
- **Devolução e retorno por recusa** repetem a nota de origem: só `gTribSN`, só `vBC` ou os dois. Na devolução da própria venda, vale o regime informado na nota, com o aviso `devolucao_a_conferir` quando só ele decide o `gIBSCBS`, porque o da venda pode ter sido outro. Na de outro emitente, só com o `gTribSN`, a nota sai com o aviso `devolucao_a_conferir`, porque a origem pode ter também o `gIBSCBS`. Só com o `gCBSSN` num item tributado, a montagem recusa.
- **Calculadora própria:** o pedido do item traz `gTribSN` e `tributacaoRegular` (`sem_grupo` ou `cbs_zerada`), e ela precisa segui-los.
- **`@sinete/ibs-cbs/calcular`** aceita `simplesNacional` no item, e `@sinete/ibs-cbs/validar` confere os totais do `gTribSN`: W59h-10, W59h-20, W59i-10 e W59j-10, em produção desde 14/12/2026.
- **Avisos da entrada e da devolução:** a CBS zero que a suspensão, a área incentivada ou a transição do art. 408 explica não avisa na importação do `CRT` 2, e a devolução da própria importação deixa de ser tratada como a de uma venda.
- A falta do `gTribSN` num item classificado é apontada em `classificacao.gTribSN`.
