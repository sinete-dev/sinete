---
"@sinete/emissor": minor
"sinete": minor
---

**`emissor.descartar(ref)` libera o número de um documento preso, com a consulta antes.** Com o 999 que se repete, o número fica preso até uma pessoa decidir, e a receita era pegar a trava, consultar e apagar os bytes à mão. Agora `descartar` faz isso: consulta a SEFAZ e só apaga se ela disser que o documento não consta. Se ele consta, se a consulta não decide ou não responde, ou se há um envio em curso ou feito há menos de 5 minutos (à mão ou pela retomada), devolve `mantido`, com o `motivo`, e nada muda. Vale para NF-e, NFC-e, MDF-e e NFS-e.

```ts
const r = await emissor.descartar(ref);
if (r?.tipo === 'descartado') await emissor.emitir(ref, corrigida);
```

**O store precisa de dois métodos novos e opcionais do `TransmissaoStore`, `travarParado` e `anotarEnvios`.** O primeiro pega a trava só do documento parado. O segundo guarda, junto dos bytes, o que a SEFAZ respondeu a cada envio. Nenhum pede coluna nova, e o guia do store em SQL traz os dois. Sem eles, tudo o mais funciona como antes, e `descartar` lança `ErroDeConfiguracao` sem apagar nada.

**Na dúvida, `descartar` recusa, e o tempo não libera nada.** Só sai o documento que a SEFAZ rejeitou, com a resposta de todos os envios conhecida. Se uma delas disse que a SEFAZ o tem (204) ou o recebeu num lote sem resultado (103), ele devolve `mantido` com `ultima-resposta`. No lote da NF-e, consulta também o recibo, e só apaga se a SEFAZ julgou o lote e rejeitou a nota. Sem rejeição, devolve `sem-rejeicao`. Se falta a resposta de algum envio (queda no meio, resposta ilegível, falha do banco), devolve `envio-desconhecido`. Todo `mantido` traz `oQueFazer`, com o passo seguinte em texto.

**Os bytes gravados por uma versão anterior dão sempre `envio-desconhecido`,** mesmo depois de atualizar o store. Confira a chave no portal da SEFAZ e trate esses casos à mão.

**A nota já impressa em contingência não sai por padrão.** Na NFC-e e no MDF-e off-line, no formulário de segurança e no EPEC, `descartar` devolve `mantido` com `impresso`, porque o papel já circula. Para refazer a que a SEFAZ rejeitou, passe `{ mesmoImpresso: true }`.

**`entradaIgnorada: true` no desfecho do `emitir`** diz que já havia bytes gravados para a `ref`, e que a entrada passada agora não foi usada. Antes, nada no retorno mostrava que a correção tinha ficado de fora.
