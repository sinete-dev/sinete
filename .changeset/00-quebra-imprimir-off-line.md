---
"@sinete/emissor": minor
"sinete": minor
---

**MUDANÇA QUE QUEBRA, e o código que imprime compila sem erro: quem emite NFC-e ou MDF-e off-line precisa mudar a condição de imprimir.** A condição passa a ser `podeImprimir`, um campo novo do `pendente`. Sem a mudança, você pode entregar o DANFC-e, ou liberar a viagem, de um documento que a SEFAZ recusou.

```ts
// Antes (0.9), imprimia em todo `pendente`:
// if (d.tipo === 'pendente') await imprimirOffLine();

// Agora:
if (d.tipo === 'pendente' && d.podeImprimir) await imprimirOffLine();
```

**O código antigo ainda imprime um documento recusado em dois casos:**

- **A recusa chega num segundo envio do mesmo XML.** A rede cai no envio e volta com a recusa na mesma chamada, ou a recusa vem num novo `emitir` da mesma `ref`. A 0.9 devolvia `recusado`. Agora é `pendente`, porque o primeiro envio ainda pode ter sido autorizado.
- **Uma nova tentativa fica sem rede depois da recusa ou da 539** (outro documento no mesmo número). O desfecho volta `pendente` sem o código anterior. Depois da 539, a 0.9 já fazia isso.

**Confira na transmissão seguinte todo papel impresso sem resposta.** Sem rede, com o tempo esgotado ou com um HTTP 502, 503 ou 504 sem código da SEFAZ, `podeImprimir` é `true`. Ainda assim, a SEFAZ pode ter recusado o documento, e a recusa ter se perdido no caminho. Quem mostra é o `retomar`. Se ele trouxer uma recusa, veja no guia da versão o que fazer com o papel já entregue, em "Emitir NFC-e" e em "MDF-e em contingência off-line".

**Guarde o PDF que você imprimiu.** `podeImprimir` só é `true` na chamada que gravou o documento. Em todo `retomar` e em todo novo `emitir` da mesma `ref` ele é `false`, e a reimpressão sai do PDF guardado.

**Se você assina e imprime antes do `emitir`, guarde também o XML assinado.** Uma recusa na primeira resposta tira o XML do store, como na 0.9, e o papel que saiu fica sem ele.

Se os seus testes montam um desfecho `pendente` à mão, acrescente `podeImprimir`: o campo é obrigatório, e ali a compilação falha.
