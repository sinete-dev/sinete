---
"@sinete/emissor": minor
"@sinete/nfe": minor
"@sinete/mdfe": minor
"sinete": minor
---

**Mudança que pede atenção: mais respostas passam de `recusado` a consulta da chave.** Decida pelo desfecho (`tipo`), nunca pelo `cStat`. Uma varredura de todos os caminhos que apagam o XML guardado achou mais cinco perdas:

- **NF-e e NFC-e: 635 (nota já transmitida, aguardando processamento), 205 (já denegada) e 218 (já cancelada).** Eram `recusado`, com o XML apagado. Agora o emissor consulta a chave, e o desfecho é o dela. Se a consulta não mostra a nota, `pendente`, com o código.
- **MDF-e: 218 (já cancelado) e 609 (já encerrado).** O mesmo.
- **NF-e, NFC-e e MDF-e: resposta de lote processado ou de documento autorizado sem o protocolo.** `autorizar` do `@sinete/nfe` e do `@sinete/mdfe` devolvia `recusado` com 104 ou 100, e a consulta do recibo, com 100. Agora os três lançam `ErroRespostaInvalida` (`resposta_invalida`). O emissor trata como envio sem resposta.
- **NFS-e: E0008 (relógio adiantado) E1200 a E1209 e E0715 (certificados, inclusive LCR fora do ar) e E0046 (a nota substituída já cancelada, talvez pelo primeiro envio) no reenvio depois de um envio sem resposta.** Era `recusado`. Agora é `pendente`, porque o primeiro envio ainda pode gerar a nota.
- **NF-e em SVC: 114 na consulta do recibo, no reenvio depois de um envio sem resposta ou de a SEFAZ dizer que já tem a nota, e na retomada.** Era `recusado`. Agora é `pendente`, sem prazo: o envio anterior ainda pode valer. **O custo:** com a SVC desligada, o número fica preso, e `emitir` com a mesma `ref` ignora a entrada corrigida. Uma pessoa confirma pela consulta que a chave não consta, descarta e emite de novo. O mesmo vale para a E0046 na NFS-e. O 114 na primeira resposta continua `recusado` e libera o número.
- **`aviso.motivo` da retomada ganha `reenvio-recusado`**, para esses dois casos.
- **NFS-e com mais de um erro na resposta.** O emissor só olhava o primeiro. Agora a E0014, a E0802, a E0840 e os códigos que seguram o reenvio valem em qualquer posição.

No cancelamento da NFS-e, a E0802 (o id do evento já existe) agora leva à consulta, como a E0840. Se a consulta ainda não mostra o cancelamento, o desfecho é `pendente`.

```ts
// Quem chama o cliente direto, sem o emissor
try {
  const r = await cliente.autorizar(xml);
} catch (e) {
  // Antes, o 104 sem protocolo chegava como recusado. Agora cai aqui: consulte a chave com os mesmos bytes.
  const res = await resolverEnvioSemResposta(cliente, xml);
}
```
- **O alerta `999-repetido` sai mesmo depois do alerta comum.** O `aoAlertar` pode ser chamado duas vezes para a mesma gravação: a comum, numa queda, e a do número preso, uma vez só. A marca de que o aviso já saiu fica na memória de recusas (`registrarRecusa`), num prefixo do `xMotivo` da sequência do próprio documento. Não pede coluna, método nem `ref` nova. Num store sem esses dois métodos, o aviso sai em até 24 horas depois do alerta comum, e outro processo pode repeti-lo uma vez por dia.
- **`naoConsta` no desfecho `pendente`** é novo: a consulta disse que o documento não consta, e o `cStat` é o da recusa do envio.
- **NFC-e cancelada por substituição (110112).** `cancelar` volta a responder `recusado`, porque o cancelamento comum não existe nem vai existir. Sem isso, a mudança dos eventos desta versão o deixaria `pendente` para sempre.
