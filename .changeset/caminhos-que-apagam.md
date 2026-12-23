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
- **NFS-e: E0008 (relógio adiantado) e E1200 a E1209 (certificado de transmissão, inclusive LCR fora do ar) no reenvio depois de um envio sem resposta.** Era `recusado`. Agora é `pendente`, porque o primeiro envio ainda pode gerar a nota.
- **NF-e em SVC: 114 na consulta do recibo, ou no reenvio de uma nota que a SEFAZ disse já ter.** Era `recusado`. Agora é `pendente`.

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
