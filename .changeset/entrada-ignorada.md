---
"@sinete/emissor": minor
"sinete": minor
---

**`entradaIgnorada: true` no desfecho do `emitir`** diz que já havia bytes gravados para a `ref`, e que a entrada passada agora não foi usada. Antes, nada no retorno mostrava que a correção tinha ficado de fora.

**O número preso não se libera por código.** Quando a SEFAZ responde sempre 999, ou um envio sem resposta é seguido de uma recusa que não é da nota, o XML fica no store e o número fica preso. Não o apague: a consulta que não acha a chave não prova que o envio se perdeu, e apagar o XML de uma nota autorizada não tem volta. O caso vai para o atendimento, com o passo a passo no guia da retomada.

**O `pendente` traz `nRec` também quando a consulta do recibo falha**, e `anterior` com a autorização que veio sem o `digVal` e que a consulta não confirmou.
