---
"@sinete/emissor": minor
"sinete": minor
---

**`emissor.descartar(ref)` libera o número de um documento preso, com a consulta antes.** Com o 999 que se repete, o número fica preso até uma pessoa decidir, e a receita era pegar a trava, consultar e apagar os bytes à mão. Agora `descartar` faz isso: consulta a SEFAZ e só apaga se ela disser que o documento não consta. Se ele consta, se a consulta não decide ou não responde, ou se há um envio em curso ou feito há menos de 5 minutos (à mão ou pela retomada), devolve `mantido`, com o `motivo`, e nada muda. Vale para NF-e, NFC-e, MDF-e e NFS-e.

```ts
const r = await emissor.descartar(ref);
if (r?.tipo !== 'mantido') await emissor.emitir(ref, corrigida);
```

**`entradaIgnorada: true` no desfecho do `emitir`** diz que já havia bytes gravados para a `ref`, e que a entrada passada agora não foi usada. Antes, nada no retorno mostrava que a correção tinha ficado de fora.
