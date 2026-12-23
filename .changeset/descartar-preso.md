---
"@sinete/emissor": minor
"sinete": minor
---

**`emissor.descartar(ref)` libera o número de um documento preso, com a consulta antes.** Com o 999 que se repete, o número fica preso até uma pessoa decidir, e a receita era pegar a trava, consultar e apagar os bytes à mão. Agora `descartar` faz isso: consulta a SEFAZ e só apaga se ela disser que o documento não consta. Se ele consta, se a consulta não decide ou não responde, ou se há um envio em curso ou feito há menos de 5 minutos (à mão ou pela retomada), devolve `mantido`, com o `motivo`, e nada muda. Vale para NF-e, NFC-e, MDF-e e NFS-e.

```ts
const r = await emissor.descartar(ref);
if (r?.tipo === 'descartado') await emissor.emitir(ref, corrigida);
```

**O store precisa de `travarParado`, um método novo e opcional do `TransmissaoStore`**, além de `registrarRecusa` e `recusaRecente`. É um `UPDATE` com a condição de parado na própria trava, sem coluna nova, e o guia do store em SQL traz o exemplo. Sem esses métodos, tudo o mais funciona como antes, e `descartar` lança `ErroDeConfiguracao` sem apagar nada. Quando uma resposta ao envio disse que a SEFAZ tem o documento (204) ou o recebeu num lote sem resultado (103), mesmo seguida de outra rejeição, `descartar` devolve `mantido` com `ultima-resposta`, mesmo que a consulta não o ache e por mais tempo que passe. No lote da NF-e, ele consulta também o recibo, e só apaga se a SEFAZ julgou o lote e rejeitou a nota. Todo `mantido` traz `oQueFazer`, com o passo seguinte em texto. O desfecho `pendente` traz essa resposta em `podeConstar`. Sem nenhuma rejeição lembrada para os bytes, devolve `sem-rejeicao`: retome antes.

**A nota já impressa em contingência não sai por padrão.** Na NFC-e e no MDF-e off-line, no formulário de segurança e no EPEC, `descartar` devolve `mantido` com `impresso`, porque o papel já circula. Para refazer a que a SEFAZ rejeitou, passe `{ mesmoImpresso: true }`.

**`entradaIgnorada: true` no desfecho do `emitir`** diz que já havia bytes gravados para a `ref`, e que a entrada passada agora não foi usada. Antes, nada no retorno mostrava que a correção tinha ficado de fora.
