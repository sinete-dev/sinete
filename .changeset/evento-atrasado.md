---
"@sinete/emissor": minor
"@sinete/nfe": minor
"@sinete/nfse": minor
"@sinete/cli": patch
"sinete": minor
---

**Mudança que pede atenção: evento que pode estar registrado sai `pendente`, e não `recusado`.** Vale para cancelamento da NF-e, da NFC-e, do MDF-e e da NFS-e, CC-e da NF-e e encerramento do MDF-e. A SEFAZ registrava o evento e respondia 999, ou o segundo pedido voltava com a duplicidade (573, 580 ou 631), e a consulta feita na hora ainda não mostrava o evento. O emissor dizia `recusado`. A nota ficava cancelada na SEFAZ e válida no seu sistema.

| O pedido volta com | A consulta mostra | Antes | Agora |
| --- | --- | --- | --- |
| 999, 573, 580 (NF-e e NFC-e), 631 (MDF-e) | o documento autorizado sem o evento, ou ainda nem o documento (217) | `recusado` | `pendente`, com o código do pedido |
| Sem resposta, 999 ou outra recusa do evento | não responde por falha de TLS ou de certificado (HTTP 403) | exceção do transporte | `pendente`, com a falha em `causa` |
| Outra recusa do evento | o evento, registrado por um pedido anterior | `recusado` | `registrado`, com `recuperado: true` |
| Qualquer recusa | recusada, com qualquer código | `recusado` | `pendente` |
| Recusa do encerramento, fora o 999 | o MDF-e encerrado, sem o evento legível | `pendente` | `recusado`, com o 132: ele já está encerrado |
| 108, 656, 678 e outras recusas do serviço | (não consulta) | `recusado` | `pendente` |
| E0840 (NFS-e) | nem o cancelamento, nem outro evento que o impeça | `recusado` | `pendente` |
| E0840 (NFS-e) | outro evento que impede o cancelamento, como a substituição | `recusado` | `recusado` |

**O que fazer:**

- **Chame de novo com os mesmos dados.** O evento não passa pelo store: a retomada não o procura, e nenhum alerta sai. Guarde o pedido e repita até vir `registrado` ou `recusado`. A repetição recupera o evento registrado (`recuperado: true`) ou o registra, se o primeiro pedido não valeu. Não há evento em dobro, e a CC-e usa o mesmo `nSeqEvento`.
- **Se você trata esse `recusado` hoje:** o código 999 deixa de chegar por ali. Quem mostra erro ao usuário e libera a nota precisa tratar o `pendente` como cancelamento em andamento. Quem avança o `nSeqEvento` da CC-e depois do 999 deve parar de avançar.
- **Cancelar sem `nProt` uma chave que não consta (217):** saía `recusado` e agora sai `pendente`, na NF-e, na NFC-e e no MDF-e. A consulta pode estar atrasada. Com o `nProt`, o pedido sai, e continua `pendente` se a consulta também não acha a chave.
- **CC-e de nota autorizada na SVC.** A carta vai sempre à UF, e a consulta depois dela ia à SVC, que não a tem: a CC-e registrada voltava como recusa. `recuperarEventoRegistrado` agora pergunta à UF. No `consultar` do cliente, a opção é `naUf: true`.
- **Um evento recusado faz uma consulta a mais.** O emissor não sabe se já houve um pedido antes, e procura o evento antes de dizer `recusado`. Se a consulta não responde ou é recusada, o desfecho é `pendente`.
- **NFS-e:** antes de dizer `recusado`, o emissor confere se a Sefin acha a nota. A nota que ela não acha e a página de erro com 404 saem `pendente`. No `consultarEventos` e no `recuperarEventoRegistrado` do `@sinete/nfse`, a opção nova `ausenciaConfirmada` faz a página de erro com 404 lançar em vez de contar como "evento não registrado".
- **Repetir nem sempre resolve.** O guia de cancelamento diz quando parar e levar o caso ao atendimento, e o caso que o emissor não distingue: a repetição recusada por outro motivo, com a consulta ainda atrasada.
- **Cancelar um MDF-e encerrado, sem `nProt`:** saía `pendente` para sempre. O pedido agora sai, e a SEFAZ recusa (609).
- **Confira os 999 antigos.** Um cancelamento, uma CC-e ou um encerramento que saiu `recusado` com 999 nas versões anteriores pode estar registrado. Consulte a chave.
