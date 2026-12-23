---
"@sinete/emissor": minor
"@sinete/nfe": minor
"@sinete/mdfe": minor
"sinete": minor
---

**Mudança que pede atenção: mais respostas passam de `recusado` a consulta da chave.** Decida pelo desfecho (`tipo`), nunca pelo `cStat`. Uma varredura de todos os caminhos que apagam o XML guardado achou mais quatro perdas:

- **NF-e e NFC-e: 635 (nota já transmitida, aguardando processamento), 205 (já denegada) e 218 (já cancelada).** Eram `recusado`, com o XML apagado. Agora o emissor consulta a chave, e o desfecho é o dela. Se a consulta não mostra a nota, `pendente`, com o código.
- **MDF-e: 218 (já cancelado) e 609 (já encerrado).** O mesmo.
- **NF-e, NFC-e e MDF-e: resposta de lote processado ou de documento autorizado sem o protocolo.** `autorizar` do `@sinete/nfe` e do `@sinete/mdfe` devolvia `recusado` com 104 ou 100. Agora lança `ErroRespostaInvalida` (`resposta_invalida`), como a consulta do recibo já fazia. O emissor trata como envio sem resposta.
- **NFS-e: E0008 (relógio adiantado) no reenvio depois de um envio sem resposta.** Era `recusado`. Agora é `pendente`, porque o primeiro envio ainda pode gerar a nota.

No cancelamento da NFS-e, a E0802 (o id do evento já existe) agora leva à consulta, como a E0840.

```ts
// Quem chama o cliente direto, sem o emissor
try {
  const r = await cliente.autorizar(xml);
} catch (e) {
  // Antes, o 104 sem protocolo chegava como recusado. Agora cai aqui: consulte a chave com os mesmos bytes.
  const res = await resolverEnvioSemResposta(cliente, xml);
}
```
