---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: a NF-e com lote recebido (103) passa de `recusado` para `pendente` quando a consulta do recibo é recusada.** Vale para qualquer NF-e com resposta assíncrona, inclusive em emissão normal, sem contingência.

Depois do 103, a consulta do recibo pode voltar com 106 (lote não localizado), 108 ou 109 (serviço paralisado), 656 (consumo indevido) ou outra recusa que não é da nota. `emitir` e `retomar` devolviam `recusado` e apagavam o XML assinado, com a nota podendo estar autorizada na SEFAZ. Quem liberava o número ficava com uma nota autorizada que o sistema não conhece. O defeito foi reproduzido no `@sinete/emissor` da 0.2.0 à 0.3.6, que é o do `sinete` 0.9.1.

Agora o desfecho é `pendente`, com `motivo: 'lote-em-processamento'`, o `cStat` e o `nRec`. O XML fica no store, e a retomada consulta a chave.

O que mudar no seu código:

```ts
// Antes: a recusa da consulta do recibo caía aqui, e o número era liberado
if (d.tipo === 'recusado') await liberarNumero(ref);

// Depois: vem como pendente. Não libere o número nem emita outra nota.
if (d.tipo === 'pendente') await marcarAguardando(ref, d.id, d.cStat);
else if (d.tipo === 'recusado') await liberarNumero(ref);
```

- Agende o `retomarPendentes`, ou chame `retomar(ref)`.
- Suba a faixa. Quem fixou `0.9.1` ou `^0.9.1` do `sinete`, ou `0.3.6` ou `^0.3.6` do `@sinete/emissor`, não recebe esta versão.
- Enquanto estiver no `sinete` 0.9.1 ou no `@sinete/emissor` 0.3.6, antes de liberar o número de uma nota `recusado` com 106, 108, 109, 656 ou 999, consulte a chave com `emissor.consultar(d.id)`. O 217 (não consta) não prova que ela não foi autorizada: um lote ainda na fila pode responder 217. Na dúvida, não libere o número e leve o caso ao atendimento da SEFAZ.

Fonte: MOC 7.0 Anexo I, tabelas 4.4.1 e 4.4.2.
