# Caminhos que apagam o XML guardado

Complemento do [ADR 0010](0010-fronteira-emissor.md). Reúne todo caminho do `@sinete/emissor` que apaga os bytes assinados, e por que cada um é seguro. O teste `packages/emissor/test/caminhos.test.ts` lê as tabelas desta página e falha quando surge uma chamada, um código ou uma linha fora delas.

## As chamadas que apagam

Só `aplicar`, em `emissor.ts`, chama o store para apagar. O cancelamento e os outros eventos não passam pelo store.

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/emissor.ts:463` | `autorizado` e `denegado`, depois do `aoDecidir`, e `ja-guardado` | a trava é renovada antes. O `aoDecidir` que falha lança, e o XML fica. **Depende de quem integra:** o `aoDecidir` só pode terminar com o documento guardado, e o `jaGuardado` só pode dizer sim quando o encontrou no banco |
| `packages/emissor/src/emissor.ts:467` | `recusado`, pelos códigos das tabelas abaixo, e `nao-enviado`, só com `semEnvio: 'liberar'` | no `nao-enviado`, há prova de que nenhum envio destes bytes saiu (ADR 0010, ajuste 19). Nos dois, quem perdeu a trava recebe `ErroTravaPerdida`, e o XML fica |

O desfecho `autorizado` só existe com o `digVal` do protocolo conferido contra estes bytes. O `denegado` leva o XML em `xml`, e o número não volta a ser usado.

## Onde nasce o `recusado`

| Onde | Quando | Por que é seguro |
| --- | --- | --- |
| `packages/emissor/src/nfe.ts:283` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. No reenvio, só o grupo C apaga |
| `packages/emissor/src/nfe.ts:417` | o 999, quando a consulta não acha a chave, e a duplicidade depois do reenvio | não apaga: `manterIndefinido` segura os dois |
| `packages/emissor/src/mdfe.ts:159` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. No reenvio, só o grupo C apaga |
| `packages/emissor/src/mdfe.ts:292` | o mesmo da NF-e | a consulta diz que não consta. **Limite:** ela pode não ver uma autorização recém-gravada |
| `packages/emissor/src/nfse.ts:183` | a resposta ao envio, ao reenvio ou ao recibo é uma recusa fora do grupo E | é o veredito destes bytes. No reenvio, só o grupo C apaga |
| `packages/emissor/src/nfse.ts:250` | a E0014 depois do reenvio, que o grupo E segura | não apaga |

A resposta de autorização, cancelamento, denegação ou encerramento sem o protocolo não é recusa: o cliente lança `resposta_invalida`, e o emissor consulta a chave, como num envio sem resposta.

## Os códigos com que o XML fica

- **E:** a SEFAZ tem o documento, ou o tem na fila. A consulta da chave decide, e se ela não acha o documento o desfecho é `pendente`.
- **S:** o mesmo XML pode passar depois, porque a recusa é do serviço, da transmissão, da hora, da habilitação ou de um fato fora do documento.
- **I (não julga):** a recusa saiu sem que a SEFAZ olhasse o documento (serviço paralisado, consumo indevido), ou de uma exceção que nada diz dele (999). É a única que ainda permite imprimir o documento off-line (`podeImprimir`), e está em `naoJulga`, no `packages/emissor/src/data/cstat.json`.
- **C (do conteúdo):** a regra compara campos do próprio documento entre si, ou com uma constante da própria regra. Todo envio dos mesmos bytes recebe a mesma recusa. Depois de um envio sem veredito, **só este grupo apaga**, e o que não está nele fica, inclusive o código fora do catálogo. A regra oficial de cada código está em `doConteudo`, no `packages/emissor/src/data/cstat.json`.
- **M:** a regra compara o documento com a data ou a hora do processamento, com a situação do emitente naquela hora ou com um evento registrado depois na NFS-e que ele substitui. Fica no reenvio, como tudo o que não é do grupo C. A lista só diz à retomada qual aviso dar.
- **R:** a recusa é da consulta do recibo, não da nota. O 114 entra porque o lote já foi recebido.

| Documento | Grupo | Códigos |
| --- | --- | --- |
| nfe | E | 103, 105, 204, 205, 218, 539, 635, 999 |
| nfe | S | 108, 109, 114, 179, 203, 280, 281, 282, 283, 284, 285, 286, 296, 410, 468, 558, 656, 703, 781, 999 |
| nfe | I | 108, 109, 656, 999 |
| nfe | M | 163, 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 463, 488, 504, 505, 569, 704, 797, 877, 977, 1160, 1321 |
| nfe | C | 206, 220, 237, 271, 273, 275, 277, 279, 316, 331, 333, 334, 336, 338, 355, 356, 363, 364, 365, 366, 367, 368, 372, 374, 379, 403, 435, 438, 439, 478, 483, 509, 513, 515, 543, 556, 557, 559, 696, 709, 710, 719, 720, 721, 724, 726, 727, 728, 729, 730, 731, 732, 733, 754, 772, 773, 786, 788, 789, 790, 791, 792, 793, 794, 798, 799, 800, 814, 857, 859, 861, 862, 864, 870, 871, 876, 879, 880, 881, 885, 886, 897, 899, 925, 926 |
| nfe | R | 106, 108, 109, 114, 214, 215, 223, 239, 243, 248, 252, 280, 281, 282, 283, 284, 285, 286, 296, 402, 404, 410, 516, 517, 553, 587, 588, 656, 999 |
| mdfe | E | 103, 105, 204, 218, 539, 609, 999 |
| mdfe | S | 108, 109, 203, 212, 244, 280, 281, 282, 283, 284, 285, 286, 296, 462, 528, 611, 655, 662, 671, 675, 678, 686, 712, 999 |
| mdfe | I | 108, 109, 678, 999 |
| mdfe | M | 228, 239, 291, 293, 294, 518, 519, 520, 525, 579, 682, 912, 916 |
| mdfe | C | 210, 227, 229, 232, 233, 234, 407, 456, 459, 540, 541, 542, 577, 578, 602, 603, 606, 607, 612, 616, 638, 639, 645, 646, 647, 648, 661, 667, 668, 669, 680, 685, 698, 699, 702, 703, 704, 705, 706, 707, 724, 729, 731, 735, 736, 737, 738, 739, 740, 741, 742, 743, 744, 745, 746, 902 |
| nfse | E | E0014 |
| nfse | S | E0008, E0046, E0715, E1200, E1203, E1205, E1206, E1207, E1208, E1209 |
| nfse | M | E0001, E0038, E0039, E0050, E0068, E0070, E0072, E0074, E0076, E0119, E0231, E0289 |
| nfse | C | E0029, E0034, E0078, E0096, E0112, E0113, E0114, E0121, E0122, E0123, E0128, E0129, E0142, E0148, E0202, E0206, E0222, E0223, E0224, E0233, E0235, E0236, E0237, E0242, E0247, E0266, E0280, E0281, E0284, E0291, E0292, E0293, E0298, E0300, E0352, E0354, E0356, E0382, E0384, E0400, E0402, E0420, E0423, E0424, E0431, E0432, E0435, E0453, E0468, E0470, E0474, E0476, E0477, E0484, E0492, E0498, E0592, E0675, E0677, E0699, E0700, E0702, E0703, E0704 |

Na primeira resposta, sem envio anterior em dúvida, todo código fora de E, S (no formulário de segurança e no EPEC), I (na NFC-e e no MDF-e off-line) e R recusa o documento e apaga. Depois de um envio sem veredito, só o grupo C apaga.

O que fica fora do grupo C, e por quê:

- **Código fora do catálogo.** Pode ser regra nova, que entrou em produção entre um envio e o outro.
- **Cadastro (230, 231, 234, 305, 462, 481) e fato de terceiro (268, 673, 677, documento referenciado cancelado ou inexistente).** O código também sai por erro de preenchimento, e aí os dois envios receberiam o mesmo. Ele não diz qual foi a causa.
- **Tabela da SEFAZ (778, NCM; CFOP, CEST, cClassTrib, município), limite ou adesão da UF (750, 972), schema, versão, web service e ambiente (215, 239, 226, 252).** Mudam sem o documento mudar.
- **Regra de nota técnica, ou do MOC que uma nota técnica mudou.** As da reforma tributária (NT 2025.002) e as do DANFE simplificado (NT 2026.002) entram por etapas. Quando uma versão consolidada do MOC as trouxer, elas podem ser reavaliadas.
- **Regra facultativa (532, 528, 519, 510 e mais 50 na NF-e; 688, 713, 725 e 726 no MDF-e).** Cada UF liga a regra quando quer, e pode ligar entre um envio e o outro. As contas de imposto do item são facultativas no MOC ou de implementação futura (815 e 816), e por isso não liberam o número. A única exceção é a 793, o valor do FCP da UF de destino (NA13-10): o MOC a marca como obrigatória, sem opção por UF.
- **Duplicatas (850, 851, 852, 900, 901, 902).** O MOC as marca como obrigatórias, mas uma UF já autorizou nota que quebra a Y09-20 ([ADR 0012](0012-pre-validacao-pelas-rejeicoes-reais.md)).
- **Dígito do CNPJ e da chave (207, 208, 253).** A NT 2025.001 conjunta (CNPJ alfanumérico) mudou o cálculo. O dígito da inscrição estadual (209, 210) segue o algoritmo de cada UF.
- **Código que sai por mais de uma regra,** se uma delas é de um dos casos acima (524, o ano da chave referenciada comparado com o corrente; 601, 604 e 649 no MDF-e).

Merecem nota:

- **206 (NF-e):** está no grupo C por outra prova. A SEFAZ recusa inutilizar um número já usado (241), então, com o número inutilizado, nenhum envio dele foi nem vai ser autorizado. O XML não serve mais, e a nota sai com outro número: o inutilizado não fica livre.
- **114 (SVC não ativada):** na primeira resposta, recusa e libera o número. Depois de um envio sem resposta, ou de a SEFAZ dizer que já tem a nota, segura sempre. Nenhum prazo prova que o envio anterior se perdeu, e o caso vai para o atendimento (ADR 0010, ajuste 14).
- **NFS-e:** a Sefin manda uma lista de erros, e todos precisam ser do grupo C. A lista vale para os dois leiautes, porque o desfecho não separa por versão. E0125 e E0425 ficam fora: no Anexo I v1.02 (10/12/2026), a E0125 confere a inscrição municipal no cadastro do município (item 221), e a E0425 usa o ISSQN que a Sefin calcula com a alíquota do município (item 446).

## Por documento, forma de emissão e fase

As fases: `envio` é a primeira resposta. `recibo` é a consulta depois do 103. `reenvio` vem na mesma chamada, depois de um envio sem resposta e de uma consulta que não achou a chave. `reenvio depois do grupo E` é o que segue uma primeira resposta desse grupo que a consulta não confirmou. `com recibo` é quando o reenvio recebe 103. `retomada` é o reenvio em `retomar`, `retomarPendentes` ou `emitir` com o XML já guardado. Na NF-e e na NFC-e, se há prova de que o primeiro envio não saiu (ADR 0010, ajuste 19), o segundo da mesma chamada é o primeiro de fato e segue a linha `envio`. A NFC-e off-line que a contingência automática grava sem enviar também entra em `retomada` na primeira transmissão: o store não diz se algum envio saiu. O que não está em "Fica" apaga. `tudo - C` é todo código, do catálogo ou não, menos os do grupo C. Na NFS-e, que devolve uma lista de erros, basta um código que fica, em qualquer posição.

| Documento | Modelo | `tpEmis` | Fase | Fica | Por que o resto é seguro |
| --- | --- | --- | --- | --- | --- |
| nfe | 55 | 1, 6, 7 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 55 | 1, 6, 7 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 55 | 1, 6, 7 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 1, 6, 7 | reenvio com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 1, 6, 7 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 1, 6, 7 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 1, 6, 7 | retomada com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | envio | E + S | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 55 | 2, 4, 5 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | reenvio com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | retomada com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 55 | 2, 4, 5 | recibo | E + S + R | O papel circula com esta chave: só apaga a recusa que pede correção do documento, que o Ajuste SINIEF manda gerar de novo com o mesmo número |
| nfe | 65 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes da nota. O 999 nunca apaga |
| nfe | 65 | 1 | recibo | E + R | A consulta do recibo respondeu com a rejeição da nota. A recusa da própria consulta (grupo R) nada diz dela |
| nfe | 65 | 1 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 1 | reenvio com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 1 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 1 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 1 | retomada com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | envio | E + I | Nenhum envio anterior, e o papel ainda não saiu: quem manda imprimir é o `podeImprimir` desta resposta. A recusa é o veredito, e o número está livre. O grupo I não julga o documento |
| nfe | 65 | 9 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | reenvio com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | retomada com recibo | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfe | 65 | 9 | recibo | E + I + R | A consulta do recibo respondeu com a rejeição da nota, e o papel não saiu, porque a nota no lote não se imprime. A recusa da própria consulta (grupo R) nada diz dela |
| mdfe | 58 | 1 | envio | E | A SEFAZ respondeu a estes bytes, e nenhum envio anterior ficou sem resposta. Os códigos do serviço recusam a mensagem antes do documento. O 999 nunca apaga |
| mdfe | 58 | 1 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| mdfe | 58 | 1 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| mdfe | 58 | 1 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| mdfe | 58 | 2 | envio | E + I | Nenhum envio anterior, e o papel ainda não saiu: quem manda imprimir é o `podeImprimir` desta resposta. A recusa é o veredito, e o número está livre. O grupo I não julga o documento |
| mdfe | 58 | 2 | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| mdfe | 58 | 2 | reenvio depois do grupo E | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| mdfe | 58 | 2 | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfse | DPS | - | envio | E | A Sefin responde na hora, e a DPS recusada não gera NFS-e |
| nfse | DPS | - | reenvio | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |
| nfse | DPS | - | retomada | tudo - C | A regra só olha o próprio documento: o primeiro envio leva os mesmos bytes e recebe a mesma recusa |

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
| Descarte à mão, com o documento errado | **depende de quem integra:** o guia de retomada manda não apagar e levar o caso ao atendimento |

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
| 999 que se repete depois de o alerta comum já ter saído: avisa mesmo assim | `packages/emissor/test/nfe.test.ts` | `o alerta comum já saiu na queda: o 999 que se repete depois ainda avisa, uma vez` |
| Primeiro 999 na tentativa do alerta comum: não gasta o aviso | `packages/emissor/test/nfe.test.ts` | `o primeiro 999 na terceira tentativa não gasta o alerta: o segundo avisa com o motivo certo` |
| Gravação da versão publicada, já alertada: avisa uma vez do número preso | `packages/emissor/test/nfe.test.ts` | `gravação da versão publicada, já alertada e com a conta em 5, sem a marca do aviso: avisa uma vez` |
| O mesmo num store sem memória de recusas, com `recusaRepetida: false` e com a `ref` de tamanho fixo | `packages/emissor/test/nfe.test.ts` | `o alerta comum já saiu na queda, ${nome}: avisa do número preso uma vez só` |
| 999 pelo recibo: fica, e avisa | `packages/emissor/test/nfe.test.ts` | `o 999 que vem pelo recibo também avisa que o número está preso` |
| 999 repetido em cliques, fora do job: a execução seguinte avisa | `packages/emissor/test/nfe.test.ts` | `o 999 se repetiu em cliques, fora do job: a execução seguinte avisa, mesmo com o alerta comum já gasto` |
| 114 na SVC desligada depois de um 999: nunca apaga | `packages/emissor/test/contingencia.test.ts` | `999 na SVC, e a SVC é desligada: o 114 não libera o número, nem depois de uma hora, nem na segunda vez` |
| 114 na SVC desligada depois de um envio sem resposta: nunca apaga, e avisa | `packages/emissor/test/contingencia.test.ts` | `nota presa na SVC sem resposta: a sonda imediata volta à UF, e o 114 na retomada não libera o número, nem depois de uma hora` |
| Recusa do lote na retomada em lote: apaga, e conta em `recusadas` | `packages/emissor/test/retomada.test.ts` | `recusa que descarta os bytes conta à parte e vem na lista, com a chave, o código e o motivo` |
| Idade máxima da retomada em lote: não apaga | `packages/emissor/test/retomada.test.ts` | `só as gravadas há até 3 dias` |
| NFS-e: E0014 da DPS que já gerou nota | `packages/emissor/test/nfse.test.ts` | `E0014 da DPS que já gerou NFS-e: a consulta conclui; outra DPS no número é divergente` |
| NFS-e: envio processado sem resposta | `packages/emissor/test/nfse.test.ts` | `processou e não respondeu` |
| MDF-e: 999 depois de a SEFAZ autorizar | `packages/emissor/test/mdfe.test.ts` | `999 depois de a SEFAZ autorizar: a consulta acha o MDF-e` |
| Nada saiu, com `semEnvio: 'liberar'`: apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `sem rede: nada saiu, o XML sai do store e a mesma venda vai de novo com a hora certa` |
| Nada saiu, e a consulta seguinte foi recusada: apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `a consulta seguinte foi recusada (108): nada saiu, e o número sai` |
| Nada saiu, mas a consulta diz que a chave existe: não apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `a consulta diz que a chave existe, sem o protocolo: o número fica` |
| Um dos envios da chamada pode ter saído: não apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `o primeiro não saiu, mas o reenvio da mesma chamada saiu e se perdeu: o número fica` |
| XML de outra chamada, mesmo sem rede agora: não apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `bytes de outra chamada: ` |
| Transporte embrulhado que tenta duas vezes: não apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `transporte que tenta de novo por conta própria: o número fica` |
| O primeiro envio não saiu, e o segundo é recusado: apaga | `packages/emissor/test/envio-nao-saiu.test.ts` | `o primeiro não saiu e o segundo foi recusado: a recusa é o veredito, e o número sai` |
| Store próprio: só apaga quem tem a trava, e `soltar` não apaga XML | `packages/emissor/src/contrato.ts` | `trava vencida é assumida, e o dono antigo não grava nem solta a trava nova` |

## Limites

- **999 que vem da própria nota.** O número nunca sai sozinho. O pacote não o libera: o alerta `999-repetido` da retomada manda levar o caso ao atendimento (ADR 0010, ajuste 14).
- **114 e E0046 depois de um envio sem resposta.** O número também nunca sai sozinho. O alerta `reenvio-recusado` manda o mesmo.
- **Recusa do reenvio fora do grupo C.** O número só sai se a consulta achar o documento, ou se um reenvio for autorizado. O alerta é o mesmo `reenvio-recusado`, e só a prova de que nada saiu, dentro da mesma chamada, solta o número (ADR 0010, ajuste 19). Pesa mais na NFC-e que a contingência automática gravou sem enviar: o primeiro envio dela já é uma retomada, e um erro de NCM ou de IBS e CBS a prende.
- **Regra da SEFAZ que muda sem mudar de código.** Um código do grupo C cuja regra passe a olhar algo fora do documento apaga até a lista ser corrigida. O teste confere que cada código cita a regra que o catálogo tem para ele.
