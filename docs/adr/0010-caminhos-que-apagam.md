# Caminhos que apagam o XML guardado

Complemento do [ADR 0010](0010-fronteira-emissor.md). Reúne todo caminho do `@sinete/emissor` que apaga os bytes assinados, e por que cada um é seguro. O teste `packages/emissor/test/caminhos.test.ts` lê as tabelas desta página e falha quando surge uma chamada, um código ou uma linha fora delas.

## As chamadas que apagam

Só `aplicar` e `descartar`, em `emissor.ts`, chamam o store para apagar. O cancelamento e os outros eventos não passam pelo store.

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/emissor.ts:576` | `autorizado` e `denegado`, depois do `aoDecidir`, e `ja-guardado` | a trava é renovada antes. O `aoDecidir` que falha lança, e o XML fica. **Depende de quem integra:** o `aoDecidir` só pode terminar com o documento guardado, e o `jaGuardado` só pode dizer sim quando o encontrou no banco |
| `packages/emissor/src/emissor.ts:579` | `recusado`, pelos códigos das tabelas abaixo | quem perdeu a trava recebe `ErroTravaPerdida`, e o XML fica |
| `packages/emissor/src/emissor.ts:725` | `emissor.descartar(ref)`, chamado por uma pessoa | consulta com a trava na mão, e só apaga com a resposta de que o documento não consta (217, ou a DPS que a Sefin não acha), com o documento parado há 5 minutos ou mais: nenhuma gravação, envio ou trava nesse tempo, inclusive do envio feito à mão, conferido no mesmo comando que pega a trava (`travarParado`). Só apaga o que a SEFAZ rejeitou, com a resposta de todos os envios conhecida (`anotarEnvios`): nenhuma disse que ela tem o documento (grupo E menos o 999, a autorização sem o `digVal`), e todo lote recebido foi julgado. Consulta recusada ou sem resposta não apaga, nem o impresso em contingência. **Depende de quem integra:** só passar `mesmoImpresso: true` para o que a SEFAZ rejeitou e vai ser refeito |

O desfecho `autorizado` só existe com o `digVal` do protocolo conferido contra estes bytes. O `denegado` leva o XML em `xml`, e o número não volta a ser usado.

## Onde nasce o `recusado`

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/nfe.ts:287` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/nfe.ts:415` | o 999, quando a consulta não acha a chave, e a duplicidade depois do reenvio | não apaga: `manterIndefinido` segura os dois |
| `packages/emissor/src/mdfe.ts:174` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/mdfe.ts:307` | o mesmo da NF-e | a consulta diz que não consta. **Limite:** ela pode não ver uma autorização recém-gravada |
| `packages/emissor/src/nfse.ts:192` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. Os grupos S e R são separados antes de apagar |
| `packages/emissor/src/nfse.ts:259` | a E0014 depois do reenvio, que o grupo E segura | não apaga |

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
- **114 (SVC não ativada):** na primeira resposta, recusa e libera o número. Depois de um envio sem resposta, ou de a SEFAZ dizer que já tem a nota, segura sempre. Nenhum prazo prova que o envio anterior se perdeu, e uma pessoa confere a chave e descarta.
- **E0046 (NFS-e, a nota substituída está cancelada):** no reenvio, quem a cancelou pode ter sido o primeiro envio. Segura como o 114.
- **E0715 (NFS-e, certificado da assinatura):** a regra inclui a LCR indisponível, que é passageira.
- **Data atrasada (228 e afins):** no reenvio logo depois do envio sem resposta, os dois chegam com segundos de diferença. Na retomada, a consulta já teve tempo de achar o primeiro.
- **Código fora do catálogo:** apaga, porque pode ser regra nova sobre a nota.

## Por documento, forma de emissão e fase

As fases: `envio` é a primeira resposta. `recibo` é a consulta depois do 103. `reenvio` vem na mesma chamada, depois de um envio sem resposta e de uma consulta que não achou a chave. `reenvio depois do grupo E` é o que segue uma primeira resposta desse grupo que a consulta não confirmou. `com recibo` é quando o reenvio recebe 103. `retomada` é o reenvio em `retomar`, `retomarPendentes` ou `emitir` com o XML já guardado. O que não está em "Fica" apaga. Na NFS-e, que devolve uma lista de erros, vale o código em qualquer posição da lista.

| Documento | Modelo | `tpEmis` | Fase | Fica | Por que o resto é seguro |
| --- | --- | --- | --- | --- | --- |
| nfe | 55 | 1, 6, 7 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 55 | 1, 6, 7 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 55 | 1, 6, 7 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 55 | 1, 6, 7 | reenvio com recibo | E + S + R | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 55 | 1, 6, 7 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 55 | 1, 6, 7 | retomada | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 55 | 1, 6, 7 | retomada com recibo | E + S + R | Igual ao recibo do primeiro envio |
| nfe | 55 | 2, 4, 5 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 55 | 2, 4, 5 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | retomada com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 65 | 1 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 65 | 1 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 65 | 1 | reenvio com recibo | E + S + R | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 65 | 1 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 65 | 1 | retomada | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfe | 65 | 1 | retomada com recibo | E + S + R | Igual ao recibo do primeiro envio |
| nfe | 65 | 9 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| nfe | 65 | 9 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | retomada com recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 9 | recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes do documento. O 999 nunca apaga |
| mdfe | 58 | 1 | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| mdfe | 58 | 1 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| mdfe | 58 | 1 | retomada | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| mdfe | 58 | 2 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 2 | reenvio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| mdfe | 58 | 2 | reenvio depois do grupo E | E + S | A SEFAZ disse ter o documento, então só a recusa dele, que valeria para os dois envios, apaga |
| mdfe | 58 | 2 | retomada | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfse | DPS | - | envio | E | A Sefin responde na hora, e a DPS recusada não gera NFS-e |
| nfse | DPS | - | reenvio | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |
| nfse | DPS | - | retomada | E + S | A recusa é da nota, e o primeiro envio leva os mesmos bytes: recebe a mesma |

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

## O teste de cada caminho

O `caminhos.test.ts` confere que cada teste citado existe.

| Caminho | Arquivo | Teste |
| --- | --- | --- |
| Todo código do catálogo, em toda linha da tabela por documento, forma de emissão e fase | `packages/emissor/test/caminhos.test.ts` | `a página cobre todo modelo, forma de emissão e fase, uma vez` |
| `autorizado` só apaga depois do `aoDecidir` | `packages/emissor/test/emissor.test.ts` | `autorizado: grava antes de enviar` |
| `aoDecidir` que falha não apaga | `packages/emissor/test/emissor.test.ts` | `aoDecidir que falha: os bytes ficam e a retomada decide de novo` |
| `ja-guardado` apaga sem ir à SEFAZ | `packages/emissor/test/emissor.test.ts` | `jaGuardado com bytes gravados: conclui sem ir à SEFAZ e sem aoDecidir` |
| Trava perdida não apaga | `packages/emissor/test/emissor.test.ts` | `trava perdida antes de guardar: não chama o aoDecidir e os bytes ficam para quem assumiu` |
| Rede que cai, em sequência, em todos os documentos | `packages/emissor/test/matriz.test.ts` | `falhas de rede em sequência` |
| Processo que cai em cada operação do store | `packages/emissor/test/matriz.test.ts` | `a queda do processo em cada operação do store` |
| 999 que se repete: fica, no `retomar` e no lote | `packages/emissor/test/nfe.test.ts` | `a nota não consta: pendente, na emissão e na retomada, e os bytes ficam até alguém descartar` |
| `descartar` com um envio de outro processo no meio: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: outro processo envia e perde a resposta entre a leitura e a trava: recente, e a nota é guardada depois` |
| `descartar` depois de a SEFAZ dizer que tem a nota: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar depois do ${cStat}, com a consulta dizendo que a nota não consta: a última resposta vale, e nada sai` |
| `descartar` depois de o 204 ou o lote ser seguido de outra rejeição: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: o ${vista} visto antes vale mesmo depois de ${depois} na ${onde} seguinte, e nada sai` |
| `descartar` da nota já impressa em contingência: não apaga sem a opção explícita | `packages/emissor/test/nfce.test.ts` | `descartar: o cupom off-line não sai, transmitido ou não, a não ser com a opção explícita` |
| `descartar` do MDF-e já impresso em contingência | `packages/emissor/test/mdfe.test.ts` | `descartar: o MDF-e off-line, já impresso, só sai com a opção explícita` |
| `descartar` depois de o processo cair na espera do recibo: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: o processo cai na espera do recibo${antes ? ', depois de um 999' : ''}, e o lote já está gravado` |
| `descartar` depois de 204, lote e queda na mesma chamada: não apaga, também com o banco falhando | `packages/emissor/test/nfe.test.ts` | `descartar: 204, o reenvio vai para um lote e o processo cai${banco ? '' : ', com o banco falhando'}: nada sai` |
| `descartar` com a conta de rejeições perdida: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: a conta das rejeições que não lê nem grava não apaga o 204` |
| `descartar` depois de só a consulta ser recusada: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: o 656 da consulta não é rejeição da nota, e o envio sem resposta segura` |
| `descartar` sem a anotação dos envios: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: a anotação que não grava, e os bytes de antes dela, ficam` |
| `descartar` contra o envio de outro processo do sistema, no PostgreSQL: quem pega a trava primeiro ganha | `packages/emissor/test/descartar-postgres.test.ts` | `o envio pega a trava primeiro: o descarte perde, sem consultar, e a nota é autorizada` |
| `descartar` por um emissor de outro ambiente: não apaga | `packages/emissor/test/nfe.test.ts` | `descartar: emissor de outro ambiente sobre o mesmo store não consulta nem apaga` |
| 999 que se repete depois de o alerta comum já ter saído: avisa mesmo assim | `packages/emissor/test/nfe.test.ts` | `o alerta comum já saiu na queda: o 999 que se repete depois ainda avisa, uma vez` |
| Primeiro 999 na tentativa do alerta comum: não gasta o aviso | `packages/emissor/test/nfe.test.ts` | `o primeiro 999 na terceira tentativa não gasta o alerta: o segundo avisa com o motivo certo` |
| Gravação da versão publicada, já alertada: avisa uma vez do número preso | `packages/emissor/test/nfe.test.ts` | `gravação da versão publicada, já alertada e com a conta em 5, sem a marca do aviso: avisa uma vez` |
| O mesmo num store sem memória de recusas, com `recusaRepetida: false` e com a `ref` de tamanho fixo | `packages/emissor/test/nfe.test.ts` | `o alerta comum já saiu na queda, ${nome}: avisa do número preso uma vez só` |
| 999 pelo recibo: fica, e avisa | `packages/emissor/test/nfe.test.ts` | `o 999 que vem pelo recibo também avisa que o número está preso` |
| 999 repetido em cliques, fora do job: a execução seguinte avisa | `packages/emissor/test/nfe.test.ts` | `o 999 se repetiu em cliques, fora do job: a execução seguinte avisa, mesmo com o alerta comum já gasto` |
| 114 na SVC desligada depois de um 999: nunca apaga | `packages/emissor/test/contingencia.test.ts` | `999 na SVC, e a SVC é desligada: o 114 não libera o número, nem depois de uma hora, nem na segunda vez` |
| 114 na SVC desligada depois de um envio sem resposta: nunca apaga, e avisa | `packages/emissor/test/contingencia.test.ts` | `nota presa na SVC sem resposta: a sonda imediata volta à UF, e o 114 na retomada não libera o número, nem depois de uma hora` |
| Recusa do lote na retomada em lote: apaga, e é a da nota | `packages/emissor/test/retomada.test.ts` | `recusa que descarta os bytes conta como resolvida` |
| Idade máxima da retomada em lote: não apaga | `packages/emissor/test/retomada.test.ts` | `só as gravadas há até 3 dias` |
| NFS-e: E0014 da DPS que já gerou nota | `packages/emissor/test/nfse.test.ts` | `E0014 da DPS que já gerou NFS-e: a consulta conclui; outra DPS no número é divergente` |
| NFS-e: envio processado sem resposta | `packages/emissor/test/nfse.test.ts` | `processou e não respondeu` |
| MDF-e: 999 depois de a SEFAZ autorizar | `packages/emissor/test/mdfe.test.ts` | `999 depois de a SEFAZ autorizar: a consulta acha o MDF-e` |
| Store próprio: só apaga quem tem a trava, e `soltar` não apaga XML | `packages/emissor/src/contrato.ts` | `trava vencida é assumida, e o dono antigo não grava nem solta a trava nova` |

## Limites

- **999 que vem da própria nota.** O número nunca sai sozinho. Uma pessoa chama `emissor.descartar`, e o alerta `999-repetido` da retomada pede isso.
- **114 e E0046 depois de um envio sem resposta.** O número também nunca sai sozinho. O alerta `reenvio-recusado` diz o que fazer. `emissor.descartar` libera.
- **O que a SEFAZ respondeu a cada envio, no `descartar`.** Fica junto dos bytes (`anotarEnvios`, `src/envios.ts`): se ela disse que tem o documento, os recibos dos lotes sem resultado e se a última resposta foi uma rejeição. A duplicidade, a autorização sem o `digVal` e o lote não vencem. A anotação sai antes de cada envio e só volta com a resposta, ou com o 103, antes da espera do recibo. A recusa do serviço (`naoProcessado`, no `src/data/cstat.json`) e a da consulta da chave não contam como rejeição. O preço é o número preso até o atendimento manual quando não se sabe o que houve num envio: queda com ele no ar, resposta ilegível, falha do banco, bytes gravados antes desta versão, recibo que a SEFAZ não acha mais (106). O limite que sobra: um envio que ficou sem resposta nenhuma e foi seguido de uma rejeição sai, porque a rejeição responde por estes bytes, e do primeiro envio só fala a consulta feita 5 minutos depois.
- **Regra nova da SEFAZ.** Um código novo que queira dizer "o documento existe" apaga até entrar no grupo E. O teste obriga a decidir quando ele entra no catálogo.
