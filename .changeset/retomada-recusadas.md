---
"@sinete/emissor": minor
"sinete": minor
---

**`retomarPendentes` conta a recusa à parte e diz quais foram.** Quando a SEFAZ recusava de vez um documento na retomada em lote, os bytes saíam do store, a execução o contava como `resolvida`, igual a um autorizado, e nem o `aoDecidir` nem o `aoAlertar` avisavam. O `cStat` e o motivo se perdiam, e o sistema de quem usa seguia mostrando o documento como pendente.

- **`resumo.recusadas`** é novo: a lista com `tipo`, `ref`, `id` (a chave), `meta`, `cStat` e `xMotivo` de cada recusada.
- **`resumo.desfechos.recusada`** é novo na união `DesfechoRetomada`, e **`resolvida` deixa de contar essas recusas**. Antes, um autorizado e um recusado davam `{ resolvida: 2 }`. Agora dão `{ resolvida: 1, recusada: 1 }`.
- **`resumo.encerradas`** é novo: `resolvida` mais `recusada`, o número que `resolvida` dava antes. As duas contagens incluem a recusada `incerta`, explicada abaixo.

**Quem precisa mexer:** quem usa `resolvida` como total do que saiu do store passa a ler `encerradas`, e quem faz `switch` exaustivo em `DesfechoRetomada` acrescenta o caso `recusada`.

```ts
const resumo = await retomarPendentes(opcoes);
for (const r of resumo.recusadas) if (!r.incerta) await marcarRecusada(r.tipo, r.ref, r.id, r.cStat, r.xMotivo);
```

Marque só o documento que ainda está pendente com a chave `r.id`, porque a nota corrigida pode ter saído com a mesma `ref`. Se `retomarPendentes` lançar, `resumoParcial(erro)` traz o resumo até ali. A recusada com `incerta: true` veio com o banco falhando no descarte: não se sabe se os bytes saíram, então não a marque, e consulte a chave se o documento não está mais no store.
