# Caminhos que apagam o XML guardado

Complemento do [ADR 0010](0010-fronteira-emissor.md). Reúne todo caminho do `@sinete/emissor` que apaga os bytes assinados, e por que cada um é seguro. O teste `packages/emissor/test/caminhos.test.ts` lê as tabelas desta página e falha quando surge uma chamada, um código ou uma linha fora delas.

## As chamadas que apagam

Só `aplicar` e `descartar`, em `emissor.ts`, chamam o store para apagar. O cancelamento e os outros eventos não passam pelo store.

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/emissor.ts:509` | `autorizado` e `denegado`, depois do `aoDecidir`, e `ja-guardado` | a trava é renovada antes. O `aoDecidir` que falha lança, e o XML fica. **Depende de quem integra:** o `aoDecidir` só pode terminar com o documento guardado, e o `jaGuardado` só pode dizer sim quando o encontrou no banco |
| `packages/emissor/src/emissor.ts:512` | `recusado`, pelos códigos das tabelas abaixo | quem perdeu a trava recebe `ErroTravaPerdida`, e o XML fica |
| `packages/emissor/src/emissor.ts:632` | `emissor.descartar(ref)`, chamado por uma pessoa | consulta com a trava na mão, e só apaga com a resposta de que o documento não consta (217, ou a DPS que a Sefin não acha), 5 minutos ou mais depois da gravação e da última tentativa da retomada. Consulta recusada ou sem resposta não apaga. **Depende de quem integra:** não chamar para documento já impresso em contingência |

O desfecho `autorizado` só existe com o `digVal` do protocolo conferido contra estes bytes. O `denegado` leva o XML em `xml`, e o número não volta a ser usado.

## Onde nasce o `recusado`

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/nfe.ts:262` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/nfe.ts:392` | o 999, quando a consulta não acha a chave, e a duplicidade depois do reenvio | não apaga: `manterIndefinido` segura os dois |
| `packages/emissor/src/mdfe.ts:163` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/mdfe.ts:298` | o mesmo da NF-e | a consulta diz que não consta. **Limite:** ela pode não ver uma autorização recém-gravada |
| `packages/emissor/src/nfse.ts:187` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/nfse.ts:254` | a E0014 depois do reenvio, que o grupo E segura | não apaga |

A resposta de autorização, cancelamento, denegação ou encerramento sem o protocolo não é recusa: o cliente lança `resposta_invalida`, e o emissor consulta a chave, como num envio sem resposta.

## Os códigos com que o XML fica

- **E:** a SEFAZ tem o documento, ou o tem na fila. A consulta da chave decide, e se ela não acha o documento o desfecho é `pendente`.
- **S:** o mesmo XML pode passar depois, porque a recusa é do serviço, da transmissão, da hora, da habilitação ou de um fato fora do documento.
- **R:** a recusa é da consulta do recibo, não da nota. O 114 entra porque o lote já foi recebido.

| Documento | Grupo | Códigos |
| --- | --- | --- |
| nfe | E | 103, 105, 204, 205, 218, 539, 635, 999 |
| nfe | S | 108, 109, 114, 179, 203, 280, 281, 282, 283, 284, 285, 286, 296, 410, 468, 558, 656, 703, 781, 999 |
| nfe | R | 106, 108, 109, 114, 214, 215, 223, 239, 243, 248, 252, 280, 281, 282, 283, 284, 285, 286, 296, 402, 404, 410, 516, 517, 553, 587, 588, 656, 999 |
| mdfe | E | 103, 105, 204, 218, 539, 609, 999 |
| mdfe | S | 108, 109, 203, 212, 244, 280, 281, 282, 283, 284, 285, 286, 296, 462, 528, 611, 655, 662, 671, 675, 678, 686, 712, 999 |
| nfse | E | E0014 |
| nfse | S | E0008, E0046, E0715, E1200, E1203, E1205, E1206, E1207, E1208, E1209 |

Todo o resto do catálogo do `@sinete/rejeicoes` recusa o documento e apaga. Merecem nota:

- **206 (NF-e):** o número está inutilizado. O XML não serve mais, e a nota sai com outro número.
- **114 (SVC não ativada):** segura quando um envio ficou sem resposta ou quando a SEFAZ disse já ter a nota, na mesma chamada. Na retomada libera o número uma hora depois da gravação e da última tentativa.
- **E0046 (NFS-e, a nota substituída está cancelada):** no reenvio, quem a cancelou pode ter sido o primeiro envio. Segura como o 114.
- **E0715 (NFS-e, certificado da assinatura):** a regra inclui a LCR indisponível, que é passageira.
- **Data atrasada (228 e afins):** no reenvio logo depois do envio sem resposta, os dois chegam com segundos de diferença. Na retomada, a consulta já teve tempo de achar o primeiro.
- **Código fora do catálogo:** apaga, porque pode ser regra nova sobre a nota.

## Por documento, forma de emissão e fase

As fases: `envio` é a primeira resposta. `recibo` é a consulta depois do 103. `reenvio` vem na mesma chamada, depois de um envio sem resposta e de uma consulta que não achou a chave. `reenvio depois do grupo E` é o que segue uma primeira resposta desse grupo que a consulta não confirmou. `com recibo` é quando o reenvio recebe 103. `retomada` é o reenvio em `retomar`, `retomarPendentes` ou `emitir` com o XML já guardado. `retomada recente` é a mesma, com menos de uma hora da gravação ou da última tentativa do `retomarPendentes`. O que não está em "Fica" apaga. Na NFS-e, que devolve uma lista de erros, vale o código em qualquer posição da lista.

| Documento | Modelo | `tpEmis` | Fase | Fica | Por que o resto é seguro |
| --- | --- | --- | --- | --- | --- |
| nfe | 55 | 1, 6, 7 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 55 | 1, 6, 7 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 55 | 1, 6, 7 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 55 | 1, 6, 7 | reenvio com recibo | E + S + R | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 55 | 1, 6, 7 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 55 | 1, 6, 7 | retomada | E + S - 114 | Mais de uma hora depois da gravação e da última tentativa: a consulta já teve tempo de achar a nota, e a SVC desligada não a autoriza mais |
| nfe | 55 | 1, 6, 7 | retomada recente | E + S | Igual ao reenvio: o envio de há pouco ainda pode ser autorizado |
| nfe | 55 | 1, 6, 7 | retomada com recibo | E + S + R | Igual ao recibo do primeiro envio |
| nfe | 55 | 2, 4, 5 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 55 | 2, 4, 5 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | retomada recente | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | retomada com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 65 | 1 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 65 | 1 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 65 | 1 | reenvio com recibo | E + S + R | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 65 | 1 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 65 | 1 | retomada | E + S - 114 | Mais de uma hora depois da gravação e da última tentativa: a consulta já teve tempo de achar a nota, e a SVC desligada não a autoriza mais |
| nfe | 65 | 1 | retomada recente | E + S | Igual ao reenvio: o envio de há pouco ainda pode ser autorizado |
| nfe | 65 | 1 | retomada com recibo | E + S + R | Igual ao recibo do primeiro envio |
| nfe | 65 | 9 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 65 | 9 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | retomada recente | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | retomada com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes do documento. O 999 nunca apaga |
| mdfe | 58 | 1 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| mdfe | 58 | 1 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| mdfe | 58 | 1 | retomada | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| mdfe | 58 | 1 | retomada recente | E + S | Igual ao reenvio: o envio de há pouco ainda pode ser autorizado |
| mdfe | 58 | 2 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 2 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 2 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| mdfe | 58 | 2 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 2 | retomada recente | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfse | DPS | - | envio | E | A Sefin responde na hora, e a DPS recusada não gera NFS-e |
| nfse | DPS | - | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfse | DPS | - | retomada | E + S - E0046 | A recusa é da DPS. A E0046 libera depois de uma hora, porque a consulta já teve tempo de achar a nota substituta |
| nfse | DPS | - | retomada recente | E + S | Igual ao reenvio: o envio de há pouco ainda pode ser autorizado |

A contingência automática troca o `tpEmis` antes de assinar, então cai numa destas linhas. A nota off-line que ainda não foi transmitida sai `pendente`, e o XML fica.

O CT-e (`@sinete/cte`, privado) usa o mesmo `criarEmissor` com um perfil próprio, e fica fora desta página até a publicação.

## Caminhos que não apagam, e o que resta deles

| Situação | O que acontece |
| --- | --- |
| `aoDecidir` falha, ou o processo cai no meio dele | o XML fica. A retomada consulta a chave e chama o `aoDecidir` de novo. **Depende de quem integra:** a gravação precisa ser idempotente |
| O processo cai entre o `aoDecidir` e o `concluir` | igual, ou `ja-guardado`, com o `jaGuardado` |
| Trava vencida durante o envio | `ErroTravaPerdida`. Nada sai do store: quem assumiu a trava decide |
| Idade máxima da retomada (`idadeMaximaMs`, 3 dias) | o XML fica, mas o `retomarPendentes` deixa de escolhê-lo e não avisa. `retomar(ref)` funciona em qualquer idade |
| `soltar` | só apaga a linha que não tem XML |
| Store próprio | **depende de quem integra:** a suíte de `@sinete/emissor/contrato` confere que `soltar` não apaga XML e que só o dono da trava descarta. Uma limpeza por idade na tabela do store apaga documento pendente |
| `store.descartar` chamado direto | **depende de quem integra:** o guia de retomada manda usar o `emissor.descartar`, que consulta antes |

## Limites

- **999 que vem da própria nota.** O número nunca sai sozinho. Uma pessoa chama `emissor.descartar`, e o alerta `999-repetido` da retomada pede isso.
- **114 e E0046 depois de uma hora.** Só liberam quando a SEFAZ nunca respondeu a estes bytes com um código do grupo E, o que o emissor lê na memória de recusas do store (`recusaRecente`). Store sem essa memória, ou com a barreira desligada (`recusaRepetida: false`), nunca libera. O que sobra: o `emitir` e o `retomar` não registram tentativa no store, só o `retomarPendentes`. Um envio sem resposta feito à mão horas depois da gravação, seguido em segundos de outro que volta 114, ainda apaga o XML.
- **Regra nova da SEFAZ.** Um código novo que queira dizer "o documento existe" apaga até entrar no grupo E. O teste obriga a decidir quando ele entra no catálogo.
