# @sinete/emissor

## 0.4.1

### Patch Changes

- 5a17729: **NT 2025.002 v1.62 e NT 2026.011 v1.01, de 24/12/2026.** Nenhuma alíquota calculada muda.
  
  - **Alíquotas de 2026 até 28/02/2027.** A NT as aceita junto com as de 2027. `virada.recusasPelaNt` deixa de prever 1026, 1036 e 1037 para o `'2026'` e o `'misto'` na nota emitida até essa data, e o emissor deixa de avisar no log. Na emissão a partir de 01/03/2027, a previsão continua.
  - **Operação de dezembro emitida em janeiro ou fevereiro.** A montagem a recusava em todos os regimes menos o `'2026'`. Agora ela sai com as alíquotas de 2026 em qualquer regime.
  - **Combustível.** A UB95a-20 (1246) e a UB100-10 (1258) só começam em produção em 01/03/2027. A homologação já as confere.
  - **Cancelamento de evento.** `cancelarEvento` aceita o 110300 (P23-10).
  - **Catálogo.** As rejeições saem das versões novas das duas NT. As dicas da 1026, da 1036 e da 1037 trazem as datas da v1.62, e a 1361 fala em março de 2027.
- Updated dependencies [5a17729]
- Updated dependencies [5a17729]
  - @sinete/nfe@0.7.1

## 0.4.0

### Minor Changes

- 065f267: **MUDANÇA QUE QUEBRA a impressão off-line de NFC-e e MDF-e.** Se você emite esses documentos off-line, o código antigo de impressão compila sem erro e continua errado. Use `podeImprimir`, campo novo do desfecho `pendente`, como condição para imprimir. Sem essa mudança, você pode entregar o DANFC-e ou liberar a viagem com um documento que a SEFAZ recusou.
  
  ```ts
  // Antes (0.9), imprimia em todo `pendente`:
  // if (d.tipo === 'pendente') await imprimirOffLine();
  
  // Agora:
  if (d.tipo === 'pendente' && d.podeImprimir) await imprimirOffLine();
  ```
  
  Em dois casos, o código antigo pode imprimir um documento recusado.
  
  - A recusa vem num segundo envio do mesmo XML. A rede pode cair e voltar com a recusa na mesma chamada, ou a recusa pode vir num novo `emitir` da mesma `ref`. A 0.9 devolvia `recusado`. Agora o desfecho é `pendente` porque o primeiro envio ainda pode ter sido autorizado.
  - Você tenta de novo sem rede depois dessa recusa ou da `539` (outro documento no mesmo número). O desfecho volta a ser `pendente`, sem o código anterior. Depois da `539`, a 0.9 já fazia isso.
  
  Quando a conexão voltar, confira pelo `retomar` todo documento que você imprimiu sem resposta. `podeImprimir` é `true` quando não há rede, quando o tempo se esgota ou quando a resposta é HTTP `502`, `503` ou `504` sem código da SEFAZ. Mesmo assim, a SEFAZ pode ter recusado o documento e a resposta pode ter se perdido. O `retomar` mostra o resultado. Se vier uma recusa, consulte as páginas “Emitir NFC-e” e “MDF-e em contingência off-line” no guia da versão.
  
  Guarde o PDF que você imprimiu. `podeImprimir` só é `true` na chamada que gravou o documento. Em todo `retomar` e em todo novo `emitir` da mesma `ref`, o valor é `false`. Use o PDF guardado para reimprimir.
  
  Se você assina e imprime antes do `emitir`, guarde também o XML assinado. Uma recusa na primeira resposta remove o XML do store, como na 0.9.
  
  Se seus testes montam um desfecho `pendente` à mão, inclua `podeImprimir`. O campo é obrigatório e, nesses testes, a compilação falha sem ele.
- 96b9197: **Mudança que pede atenção: a rejeição por atraso no reenvio não apaga mais o XML.** Um envio ficava sem resposta, ou na fila da SEFAZ (103), a consulta ainda não mostrava a nota, e o reenvio voltava com 228 (emissão muito atrasada) ou 704 (NFC-e atrasada). O emissor dizia `recusado`, apagava o XML e liberava o número, e a SEFAZ ainda podia autorizar o primeiro envio, que chegou no prazo. Agora o desfecho é `pendente`, com o código, e a retomada consulta de novo.
  
  Vale para toda recusa que depende da hora do processamento ou da situação do emitente nela, só no reenvio depois de um envio sem veredito. Outra nota desta versão estende a regra a toda recusa que não seja do conteúdo, então a lista abaixo não é a completa:
  
  - **NF-e e NFC-e:** 163, 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 463, 488, 504, 505, 569, 704, 797, 877, 977, 1160 e 1321.
  - **MDF-e:** 228, 239, 291, 293, 294, 518, 519, 520, 525, 579, 682, 912 e 916.
  - **NFS-e:** E0001, E0038, E0039, E0050, E0068, E0070, E0072, E0074, E0076, E0119, E0231 e E0289.
  
  Estes são só os códigos do atraso e da situação do emitente. Nesta versão, qualquer recusa que não seja do conteúdo da nota também fica `pendente` no reenvio, como diz a mudança própria.
  
  Na primeira resposta ao envio nada muda: `recusado`, com o número livre.
  
  **O custo: o número da NFC-e atrasada fica preso.** A SEFAZ aceita a NFC-e em emissão normal com até 5 minutos de atraso. Se o envio se perdeu numa queda e a retomada só reenvia depois disso, a resposta é 704, e o emissor não sabe se o primeiro envio chegou. O número não se libera sozinho, a retomada avisa com `reenvio-recusado`, e o caso vai para o atendimento, com o passo a passo no guia da retomada.
  
  **Quem emite NFC-e: ligue a contingência off-line para não cair nisso.** Passe `contingencia: { automatica: true }` ao `criarEmissorNfe`. Depois de três falhas seguidas em cinco minutos (ajuste em `limiteFalhas` e `janelaMs`), a nota nova sai com `tpEmis` 9, é impressa na hora e transmitida quando a SEFAZ volta, sem o limite de 5 minutos. As notas das primeiras falhas, antes da entrada, continuam em emissão normal e ainda podem ficar presas. Sem a opção, que vem desligada, toda NFC-e da queda corre esse risco. Quem controla a queda por conta própria monta a nota com `contingencia: { tpEmis: '9', dhCont, xJust }`. O guia da contingência tem o passo a passo.
  
  **A NFC-e off-line da contingência automática entra na mesma regra.** Ela é gravada sem envio, e a primeira transmissão já é a da retomada. O store não registra se algum envio saiu, então uma recusa que depende do momento (569, ou 291 com o certificado da assinatura vencido durante a queda) também prende o número. O aviso `reenvio-recusado` sai igual, mesmo que nada tenha sido enviado antes.
- 215a512: **Mudança que pede atenção: mais respostas passam de `recusado` a consulta da chave.** Decida pelo desfecho (`tipo`), nunca pelo `cStat`. Uma varredura de todos os caminhos que apagam o XML guardado achou mais cinco perdas:
  
  - **NF-e e NFC-e: 635 (nota já transmitida, aguardando processamento), 205 (já denegada) e 218 (já cancelada).** Eram `recusado`, com o XML apagado. Agora o emissor consulta a chave, e o desfecho é o dela. Se a consulta não mostra a nota, `pendente`, com o código.
  - **MDF-e: 218 (já cancelado) e 609 (já encerrado).** O mesmo.
  - **NF-e, NFC-e e MDF-e: resposta de lote processado ou de documento autorizado sem o protocolo.** `autorizar` do `@sinete/nfe` e do `@sinete/mdfe` devolvia `recusado` com 104 ou 100, e a consulta do recibo, com 100. Agora os três lançam `ErroRespostaInvalida` (`resposta_invalida`). O emissor trata como envio sem resposta.
  - **NFS-e: E0008 (relógio adiantado) E1200 a E1209 e E0715 (certificados, inclusive LCR fora do ar) e E0046 (a nota substituída já cancelada, talvez pelo primeiro envio) no reenvio depois de um envio sem resposta.** Era `recusado`. Agora é `pendente`, porque o primeiro envio ainda pode gerar a nota.
  - **NF-e em SVC: 114 na consulta do recibo, no reenvio depois de um envio sem resposta ou de a SEFAZ dizer que já tem a nota, e na retomada.** Era `recusado`. Agora é `pendente`, sem prazo: o envio anterior ainda pode valer. **O custo:** com a SVC desligada, o número fica preso, e `emitir` com a mesma `ref` ignora a entrada corrigida. O emissor não o libera: o caso vai para o atendimento, como diz o guia da retomada. O mesmo vale para a E0046 na NFS-e. O 114 na primeira resposta continua `recusado` e libera o número.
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
  - **O alerta `999-repetido` sai mesmo depois do alerta comum.** O `aoAlertar` pode ser chamado duas vezes para a mesma gravação: a comum, numa queda, e a do número preso, uma vez só. A marca de que o aviso já saiu fica na memória de recusas (`registrarRecusa`), num prefixo do `xMotivo` da sequência do próprio documento. Não pede coluna, método nem `ref` nova. Num store sem esses dois métodos, a marca é do processo, e um job que sobe um processo novo a cada execução repete o aviso.
  - **`naoConsta` no desfecho `pendente`** é novo: a consulta disse que o documento não consta, e o `cStat` é o da recusa do envio.
  - **NFC-e cancelada por substituição (110112).** `cancelar` volta a responder `recusado`, porque o cancelamento comum não existe nem vai existir. Sem isso, a mudança dos eventos desta versão o deixaria `pendente` para sempre.
- 215a512: **Mudança que pede atenção: decida pelo desfecho (`tipo`), nunca pelo `cStat`.** O mesmo código pode vir agora em `autorizado`, `recusado` ou `pendente`. Só o `recusado` libera o número. Vale para a NF-e, a NFC-e e o MDF-e, inclusive em emissão normal.
  
  Dois casos apagavam o XML de um documento que a SEFAZ ainda podia autorizar, e um terceiro dizia `recusado` de um documento que ela provavelmente tem:
  
  - **999 (erro não catalogado) na resposta do envio.** A exceção pode vir depois de a SEFAZ gravar a autorização. Agora o emissor consulta a chave na hora. Autorizada, o desfecho é `autorizado`. Se não consta, é `pendente`, com o 999 em `cStat`, porque a consulta feita na hora pode não ver uma autorização recém-gravada. Se a consulta não decide, é `pendente`, com o 999 em `anterior`.
  - **Recusa do serviço no reenvio.** O envio fica sem resposta, a consulta diz que a chave não consta e o reenvio volta com um código que não é da nota. O primeiro envio ainda pode ser processado. Agora é `pendente`, com o `cStat` da recusa.
  - **Duplicidade que ninguém resolve.** O reenvio volta com 204 ou 539 e a consulta ainda não mostra a chave. Era `recusado`, com os bytes guardados. Agora é `pendente`, com o mesmo `cStat`. Com isso, `recusado` sempre vem com o XML descartado.
  
  O que mudar no seu código:
  
  ```ts
  // Antes: o número saía pelo código
  const d = await emissor.emitir(ref, entrada);
  if ('cStat' in d && ['108', '109', '656', '999'].includes(d.cStat ?? '')) {
    await liberarNumero(ref);
  }
  
  // Depois: o número sai pelo tipo
  const d = await emissor.emitir(ref, entrada);
  if (d.tipo === 'recusado') {
    await liberarNumero(ref);
  } else if (d.tipo === 'pendente') {
    // Não libere o número nem emita outra nota: a retomada resolve com o mesmo XML.
    await marcarAguardando(ref, d.id, d.cStat);
  }
  ```
  
  Códigos que podem vir em `pendente` nesta versão, somando as outras mudanças dela. **Não copie a tabela para um `if`:** no reenvio, segura todo código que não esteja na lista do conteúdo, inclusive os desconhecidos. A NFS-e segue a mesma regra no reenvio, com os códigos dela.
  
  | Situação | NF-e e NFC-e | MDF-e |
  | --- | --- | --- |
  | Primeira resposta em emissão normal ou SVC | 999, se a consulta não acha a chave | 999, se a consulta não acha a chave |
  | Reenvio depois de um envio sem resposta, em qualquer forma de emissão | 108, 109, 114, 179, 203, 280 a 286, 296, 410, 468, 558, 656, 703, 781, 999 | 108, 109, 203, 212, 244, 280 a 286, 296, 462, 528, 611, 655, 662, 671, 675, 678, 686, 712, 999 |
  | Reenvio recusado por atraso ou pela situação do emitente naquela hora, em qualquer forma de emissão | 163, 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 463, 488, 504, 505, 569, 704, 797, 877, 977, 1160, 1321 | 228, 239, 291, 293, 294, 518, 519, 520, 525, 579, 682, 912, 916 |
  | Reenvio com qualquer outra recusa que não seja do conteúdo da nota (veja a mudança própria), em qualquer forma de emissão | os demais, inclusive um código que o pacote não conhece | os demais, inclusive um código que o pacote não conhece |
  | Reenvio com duplicidade, e a consulta não mostra a chave | 204, 539 | 204, 539 |
  | NFC-e e MDF-e off-line | no primeiro envio, 108, 109, 656 e 999. No reenvio e na retomada, qualquer código fora da lista do conteúdo | no primeiro envio, 108, 109, 678 e 999. No reenvio e na retomada, o mesmo |
  | Formulário de segurança e EPEC | no primeiro envio, 108 a 999 da segunda linha. No reenvio, qualquer código fora da lista do conteúdo | não há |
  | Consulta do recibo recusada, depois do 103 | 106, 108, 109, 214, 215, 223, 239, 243, 248, 252, 280 a 286, 296, 402, 404, 410, 516, 517, 553, 587, 588, 656, 999 | não há |
  
  Não copie a tabela para um `if`: a lista de códigos não é fechada. Decida pelo `tipo` do desfecho. A NFS-e segue a mesma regra no reenvio, com os códigos dela.
  
  - O 114 fica pendente no reenvio, na mesma chamada ou na retomada, e no formulário de segurança e no EPEC. Na primeira resposta, continua `recusado`.
  - Quando a consulta da chave não decide, o `cStat` é o dela, e pode ser outro.
  - Em emissão normal, 108, 109 e 656 (678 no MDF-e) na primeira resposta continuam `recusado`: a SEFAZ recusa antes de processar a nota.
  - **O custo do 999: o número fica preso.** Quando o 999 vem sempre, a retomada não libera o número, e `emitir` com a mesma `ref` reenvia o XML gravado e ignora a entrada corrigida. O emissor não o libera, porque o 217 não prova que a nota não existe: o caso vai para o atendimento, como diz o guia da retomada.
  - **O alerta diz por quê.** `aoAlertar` recebe um quarto argumento, `aviso`, com `motivo` (`999-repetido`, `reenvio-recusado`, `divergente` ou `sem-desfecho`) e `mensagem`. O `999-repetido` alerta na segunda vez, se o store implementa `recusaRecente`. Quem usa os três argumentos de antes não muda nada.
  
  Fontes: MOC 7.0 Anexo I, tabela 4.4.2, itens 4.3.1 e 4.3.4 e regras B03 e B04.
- 4584e28: `ehTransitorio(tipo, cStat)` na raiz do `@sinete/emissor`: diz se a recusa é do serviço (paralisado, SVC não ativada, erro não catalogado) e não do documento. Antes, quem precisava da lista tinha que ler o `cstat.json` de dentro do pacote.
- f2d005c: **`entradaIgnorada: true` no desfecho do `emitir`** diz que já havia bytes gravados para a `ref`, e que a entrada passada agora não foi usada. Antes, nada no retorno mostrava que a correção tinha ficado de fora.
  
  **O número preso não se libera por código.** Quando a SEFAZ responde sempre 999, ou um envio sem resposta é seguido de uma recusa que não é da nota, o XML fica no store e o número fica preso. Não o apague: a consulta que não acha a chave não prova que o envio se perdeu, e apagar o XML de uma nota autorizada não tem volta. O caso vai para o atendimento, com o passo a passo no guia da retomada.
  
  **O `pendente` traz `nRec` também quando a consulta do recibo falha**, e `anterior` com a autorização que veio sem o `digVal` e que a consulta não confirmou.
- 362c743: **Mudança que pede atenção: evento que pode estar registrado sai `pendente`, e não `recusado`.** Vale para cancelamento da NF-e, da NFC-e, do MDF-e e da NFS-e, CC-e da NF-e e encerramento do MDF-e. A SEFAZ registrava o evento e respondia 999, ou o segundo pedido voltava com a duplicidade (573, 580 ou 631), e a consulta feita na hora ainda não mostrava o evento. O emissor dizia `recusado`. A nota ficava cancelada na SEFAZ e válida no seu sistema.
  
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
- 55fe3cd: Opção `ibsCbsNaBaseDoIcms` na montagem da NF-e e da NFC-e: diz se o IBS e a CBS entram na base do ICMS que o sinete calcula, na nota em que os dois somam no total. A regra é de cada estado, e a escolha é de quem emite.
  
  **O que muda para quem integra:** o cálculo padrão continua sem IBS e CBS. A partir de quando eles somam no total, a nota montada sem a opção traz o aviso `icms_sem_ibs_cbs` em `avisos`, campo novo de `NfeMontada`, e o emissor o registra no log. Para resolver, informe `true` ou `false` na `montagem` de cada emitente. A nota não é recusada.
  
  Com `true`, a redução de base, o diferimento e o FCP da operação própria partem da nova base. Ficam fora o `vBC` informado, a substituição tributária, o DIFAL, a partilha, o Simples Nacional, o ICMS monofásico e o Imposto Seletivo.
- d6e0c4b: **NFS-e 1.02: o catálogo de erros é o do leiaute 1.02, e a montagem avisa da DPS sem IBS e CBS.**
  
  - **Catálogo por versão.** Vários códigos mudaram de sentido no 1.02, e outros são novos. `catalogo` e `dica` da rejeição seguem a versão do documento enviado. No `@sinete/rejeicoes/nfse`, `catalogoErrosNfse('1.02')` traz as consultas da versão. Alguns códigos têm um sentido na DPS e outro no evento: a rejeição de um evento traz o do evento, e `erroPorCodigo(codigo, 'evento')` faz o mesmo. Quem usa o 1.01 recebe o mesmo de antes.
  - **Aviso `ibs_cbs_ausente`.** A Sefin tem a regra E0855, que recusa a DPS sem o grupo do IBS e da CBS na competência a partir de 01/10/2026: no 1.02, e no 1.01 só na produção restrita. O `montarDps` não recusa. Ele devolve `avisos`, e o emissor escreve o aviso no log.
  - **Simples Nacional.** A regra não abre exceção, e o Ato Conjunto RFB/CGIBS nº 27/2026 só cobra o grupo a partir de 01/03/2027 de quem não optou pelo regime regular. O guia da NFS-e compara as datas e recomenda testar na produção restrita.
  - A ocorrência do destinatário com `indDest` 0 no 1.02 cita a E0908, o código certo nesse leiaute.
- 4de919d: NFS-e Nacional: leiaute 1.02 (NT SE/CGNFS-e 009), em produção desde 08/12/2026 em paralelo ao 1.01. O padrão continua o 1.01.
  
  - `versaoLeiaute: '1.02'` no `montarDps`, no `criarClienteNfse`, nos pedidos de evento e no `criarEmissorNfse`. Em produção, o 1.02 vai para `sefin.nfse.gov.br/v2`. O envio e a retomada seguem a versão da própria DPS. Consulta, evento e PDF por chave de uma nota da outra versão recebem `versaoLeiaute` na chamada.
  - **Ligue o 1.02 em dois passos:** primeiro atualize o pacote em todos os processos que usam o mesmo store, inclusive os jobs de retomada, e só depois, em outro deploy, passe `versaoLeiaute: '1.02'`. Um processo na release anterior retomaria a DPS 1.02 no endereço do 1.01 e poderia tratar como recusada, e descartar, uma nota que foi emitida. Para voltar a uma release anterior, volte antes a opção para o 1.01 e espere as DPS 1.02 pendentes terminarem.
  - Na entrada, `valores.ajusteBC`, `indDest`, `destinatario`, `ibsCbs.bensMoveis` e `ibsCbs.condominios` são do 1.02, e `valores.deducaoReducao` e `ibsCbs.reembolsos`, do 1.01. O campo da outra versão volta como `campo_proibido`. `ibsCbs.cIndOp` passa a ser opcional no tipo, e a montagem o exige no 1.01.
  - `NfseGerada.nfse` e `NfseConsultada.nfse` passam a ser `NfseLida`, a união das duas formas. Quem lê um campo que só existe num dos leiautes recebe erro do TypeScript, e comparar a `versao` não basta para ele aceitar: teste a presença do campo (`'vCalcDR' in nfse.infNFSe.valores`) ou use um guarda de tipo. Deixam de estar no lugar do 1.01:
    - Na NFS-e: `valores.vCalcDR` e `IBSCBS.valores.vCalcReeRepRes`.
    - Na DPS: `valores.vDedRed`, `IBSCBS.valores.gReeRepRes`, `IBSCBS.imovel` (`cCIB`, `end` e `inscImobFisc`) e `serv.comExt` (`nDI`, `nRE` e `vServMoeda`).
    - Na DPS, com outro lugar no 1.02: `IBSCBS.finNFSe`, `indDest` e `dest` vão para `infDPS`, e `CST` e `cClassTrib` saem de `trib.gIBSCBS` para `trib`.
    - Passam a ser opcionais na NFS-e, em `IBSCBS`: `cLocalidadeIncid`, `xLocalidadeIncid`, `valores`, `valores.vBC`, `totCIBS.gIBS` e `totCIBS.gCBS`.
    - Passam a ser opcionais na DPS: `valores.trib`, `toma.xNome`, `interm.xNome`, `IBSCBS.cIndOp` e `IBSCBS.valores.trib.gIBSCBS`.
  - `lerChaveNfse` aceita letras nas 4 últimas posições do código numérico.
  - Transporte: `versao` no `nfseEndpoint`.
  - DANFSe: lê a NFS-e 1.02, com o total de ajustes do ISSQN e do IBS/CBS da NT 008 v1.03.01.
  - Correção no emissor: a DPS de prestador com CNPJ alfanumérico lançava erro depois do envio, na emissão e na retomada, por causa das letras no Id.
- 914b594: O documento impresso antes da autorização fica guardado em mais recusas, além das do serviço parado: as que o mesmo XML vence depois e que corrigir o documento não resolve. Na NF-e em formulário de segurança ou com EPEC, vale desde a primeira resposta. Na NFC-e e no MDF-e off-line, vale quando a recusa vem na retomada ou num segundo envio. Na primeira resposta deles, a recusa continua `recusado`, com o XML fora do store e o número livre, porque o papel só sai depois do `emitir`.
  
  - NF-e e NFC-e: certificado de quem transmite (280 a 286), LCR fora do ar (296), UF do web service (410), hora adiantada (703 e 558), emitente não habilitado ou irregular na Receita (203, 781 e 179) e EPEC que a UF ainda não recebeu (468).
  - MDF-e: certificado de quem transmite (280 a 286), LCR (296), compactação (244), hora adiantada (212), emitente não habilitado (203), MDF-e anterior aberto (462, 611, 662, 686 e 712), documento da carga fora da base (528, 655, 671 e 675) e erro não catalogado (999).
  
  Nesses casos o desfecho passa de `recusado` para `pendente`, com `motivo: 'consulta-indefinida'` e o `cStat`. Alguns esperam uma ação, e o guia da retomada diz qual e como avisar quem resolve. A recusa que pede correção continua `recusado`. Esta mudança não alcança a emissão normal nem a SVC, que mudam em outra nota desta versão, a do 999.
  
  Quem emite NFC-e ou MDF-e off-line precisa mudar a condição de imprimir para `podeImprimir`: veja a mudança que quebra, nesta versão.
  
  Fontes: MOC 7.0 Anexo I; NT 2014.001 v1.41, item 5.1; NT 2026.007 v1.11, regra 12C02-20; MOC MDF-e 3.00b, Visão Geral e Anexo I; NT 2024.002 v1.01 do MDF-e, regra F36e.
- 421c947: **Mudança que pede atenção: o documento impresso antes da autorização passa de `recusado` para `pendente` quando o mesmo XML ainda pode ser autorizado.** Vale para a NFC-e off-line (`tpEmis` 9), a NF-e em formulário de segurança ou com EPEC (2, 4 e 5) e o MDF-e off-line (2).
  
  Com a autorização em 108 ou 109, consumo indevido (656, ou 678 no MDF-e) ou erro não catalogado (999), `emitir` e `retomar` devolviam `recusado` e apagavam o XML assinado. Emitir de novo gerava outra chave, diferente da que está no papel. O defeito existe desde a 0.1.0. Agora o desfecho é `pendente`, com `motivo: 'consulta-indefinida'`, `cStat` e `xMotivo`, e o XML fica no store. Esta mudança não alcança a emissão normal nem a SVC, que mudam em outra nota desta versão, a do 999.
  
  O que mudar no seu código:
  
  ```ts
  // Antes: o 108 do documento off-line caía aqui, e o número era liberado
  const d = await emissor.emitir(ref, entrada);
  if (d.tipo === 'recusado') {
    await liberarNumero(ref);
    mostrarRejeicao(d.cStat, d.xMotivo);
  }
  
  // Depois: o 108 do documento off-line vem como pendente
  const d = await emissor.emitir(ref, entrada);
  if (d.tipo === 'pendente') {
    // Não libere o número nem emita outra nota: a retomada manda o mesmo XML.
    await marcarAguardando(ref, d.id, d.cStat);
  } else if (d.tipo === 'recusado') {
    await liberarNumero(ref);
    mostrarRejeicao(d.cStat, d.xMotivo);
  }
  ```
  
  - Agende o `retomarPendentes`, ou chame `retomar(ref)`. `emitir` com a mesma `ref` também retoma, e ignora a entrada nova.
  - Suba a faixa. Em 0.x, o `^` não passa para o minor seguinte: quem fixou `0.9.1` ou `^0.9.1` do `sinete`, ou `0.3.6` ou `^0.3.6` do `@sinete/emissor`, não recebe esta versão.
  - Enquanto estiver no `sinete` 0.9.1 ou no `@sinete/emissor` 0.3.6, guarde uma cópia do XML antes do descarte e não emita de novo. Se o seu store é uma classe, ponha a cópia no `descartar` dela, porque o `...original` não leva os métodos:
  
  ```ts
  const copias = new Map<string, RegistroTransmissao>(); // em produção, uma tabela
  const store: TransmissaoStore = {
    ...original,
    async descartar(trava) {
      const r = await original.ler(trava.tipo, trava.ref);
      if (r !== undefined) copias.set(`${trava.tipo}:${trava.ref}`, r);
      await original.descartar(trava);
    },
  };
  
  const PARADO = { nfe: ['108', '109', '656', '999'], mdfe: ['108', '109', '678', '999'] };
  const IMPRESSO = { nfe: ['2', '4', '5', '9'], mdfe: ['2'] }; // tpEmis, o 35º dígito da chave
  
  // Chame com o desfecho de todo emitir e de todo retomar.
  async function devolverBytes(tipo: 'nfe' | 'mdfe', ref: string, d: Desfecho | undefined) {
    const chave = `${tipo}:${ref}`;
    const copia = copias.get(chave);
    if (copia === undefined) return;
    if (d?.tipo === 'recusado' && PARADO[tipo].includes(d.cStat) && IMPRESSO[tipo].includes(copia.id.charAt(34))) {
      const trava = await store.travar(tipo, ref, 60_000);
      if (trava === undefined) throw new Error(`${chave} está em uso: tente devolver a cópia de novo`);
      try {
        await store.gravar(trava, { xml: copia.xml, id: copia.id, meta: copia.meta });
      } finally {
        await store.soltar(trava);
      }
    }
    copias.delete(chave);
  }
  
  // Na retomada automática, o desfecho só aparece dentro do usarEmissor. O resumo conta a cópia devolvida como `resolvida`,
  // sem alerta, e a próxima execução tenta de novo:
  const usarEmissor: RetomadaOpcoes['usarEmissor'] = (registro, fn) =>
    pool.usar(certificadoDe(registro), (emissor: EmissorRetomavel) =>
      fn({
        retomar: async (ref, opcoes) => {
          const d = await emissor.retomar(ref, opcoes);
          await devolverBytes(registro.tipo as 'nfe' | 'mdfe', ref, d);
          return d;
        },
      }),
    );
  ```
  
  Fontes: MOC 7.0 Anexo I, regras B03 e B04, tabela 4.4.2 e item 4.3.1. MOC MDF-e 3.00b Visão Geral, regras B03 e B04, item 8.2 e item 11.1.
- 914b594: **Mudança que pede atenção: a NF-e com lote recebido (103) passa de `recusado` para `pendente` quando a consulta do recibo é recusada.** Vale para qualquer NF-e com resposta assíncrona, inclusive em emissão normal, sem contingência.
  
  Depois do 103, a consulta do recibo pode voltar com 106 (lote não localizado), 108 ou 109 (serviço paralisado), 656 (consumo indevido) ou outra recusa que não é da nota. `emitir` e `retomar` devolviam `recusado` e apagavam o XML assinado, com a nota podendo estar autorizada na SEFAZ. Quem liberava o número ficava com uma nota autorizada que o sistema não conhece. O defeito foi reproduzido no `@sinete/emissor` da 0.2.0 à 0.3.6, que é o do `sinete` 0.9.1.
  
  Agora o desfecho é `pendente`, com `motivo: 'lote-em-processamento'`, o `cStat` e o `nRec`. O XML fica no store, e a retomada consulta a chave.
  
  O que mudar no seu código:
  
  ```ts
  // Antes: a recusa da consulta do recibo caía aqui, e o número era liberado
  if (d.tipo === 'recusado') await liberarNumero(ref);
  
  // Depois: vem como pendente. Não libere o número nem emita outra nota.
  if (d.tipo === 'pendente') await marcarAguardando(ref, d.id, d.cStat);
  else if (d.tipo === 'recusado') await liberarNumero(ref);
  ```
  
  - Agende o `retomarPendentes`, ou chame `retomar(ref)`.
  - Suba a faixa. Quem fixou `0.9.1` ou `^0.9.1` do `sinete`, ou `0.3.6` ou `^0.3.6` do `@sinete/emissor`, não recebe esta versão.
  - Enquanto estiver no `sinete` 0.9.1 ou no `@sinete/emissor` 0.3.6, antes de liberar o número de uma nota `recusado` com 106, 108, 109, 656 ou 999, consulte a chave com `emissor.consultar(d.id)`. O 217 (não consta) não prova que ela não foi autorizada: um lote ainda na fila pode responder 217. Na dúvida, não libere o número e leve o caso ao atendimento da SEFAZ.
  
  Fonte: MOC 7.0 Anexo I, tabelas 4.4.1 e 4.4.2.
- 215a512: Cancelamento, carta de correção e encerramento: o pedido recusado com 999 consulta a chave, porque a SEFAZ pode ter registrado o evento. Se a consulta ainda não mostra o evento, o desfecho também é `pendente`, como diz a nota do evento que pode estar registrado. Quando a consulta que confere o evento é recusada pelo serviço (108, 656), ou mostra o documento cancelado sem trazer o evento, o desfecho é `pendente`, e não `recusado`. Repetir o pedido depois acha o evento registrado.
- aca09bb: A retomada automática espaça as tentativas do documento que volta sempre com a mesma rejeição. Mais de 30 iguais podem bloquear todas as emissões do emitente (656, ou 678 no MDF-e), e o documento que agora fica `pendente` numa recusa chegaria lá em pouco mais de um dia. Depois de 10 rejeições, `retomarPendentes` tenta a cada 8 horas e conta as esperas em `adiadas`. O serviço paralisado (108 e 109) não conta, e `emitir` e `retomar(ref)` enviam na hora.
  
  Vale para o store com `registrarRecusa` e `recusaRecente`. Se você limpa a tabela de recusas todo dia, como o guia do store ensinava, passe a limpar pela última recusa com mais de 30 dias. Sem os dois, a retomada repete de hora em hora: implemente-os.
  
  Fontes: MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e 3.00b Visão Geral, item 8.2.
- e7512bd: **`retomarPendentes` conta a recusa à parte e diz quais foram.** Quando a SEFAZ recusava de vez um documento na retomada em lote, os bytes saíam do store, a execução o contava como `resolvida`, igual a um autorizado, e nem o `aoDecidir` nem o `aoAlertar` avisavam. O `cStat` e o motivo se perdiam, e o sistema de quem usa seguia mostrando o documento como pendente.
  
  - **`resumo.recusadas`** é novo: a lista com `tipo`, `ref`, `id` (a chave), `meta`, `cStat` e `xMotivo` de cada recusada.
  - **`resumo.desfechos.recusada`** é novo na união `DesfechoRetomada`, e **`resolvida` deixa de contar essas recusas**. Antes, um autorizado e um recusado davam `{ resolvida: 2 }`. Agora dão `{ resolvida: 1, recusada: 1 }`.
  - **`resumo.encerradas`** é novo: `resolvida` mais `recusada`, o número que `resolvida` dava antes. As duas contagens incluem a recusada `incerta`, explicada abaixo.
  
  **Quem precisa mexer:** quem usa `resolvida` como total do que saiu do store passa a ler `encerradas`, e quem faz `switch` exaustivo em `DesfechoRetomada` acrescenta o caso `recusada`.
  
  ```ts
  const resumo = await retomarPendentes(opcoes);
  for (const r of resumo.recusadas) if (!r.incerta) await marcarRecusada(r.tipo, r.ref, r.id, r.cStat, r.xMotivo);
  ```
  
  Marque só o documento que ainda está pendente com a chave `r.id`, porque a nota corrigida pode ter saído com a mesma `ref`. Se `retomarPendentes` lançar, `resumoParcial(erro)` traz o resumo até ali. A recusada com `incerta: true` veio com o banco falhando no descarte: não se sabe se os bytes saíram, então não a marque, e consulte a chave se o documento não está mais no store.
- e6c4749: **Mudança que pede atenção: depois de um envio sem resposta, só a recusa do conteúdo da nota libera o número.** Vale para NF-e, NFC-e, MDF-e e NFS-e. O envio ficava sem resposta, a consulta ainda não mostrava a nota, e o reenvio voltava com uma rejeição que podia não valer para o primeiro envio: destinatário bloqueado, nota referenciada cancelada, tabela que a SEFAZ trocou, código que o pacote não conhece. O emissor dizia `recusado`, apagava o XML e liberava o número, e a SEFAZ podia ter autorizado o primeiro envio. Agora o desfecho é `pendente`, com o código, e a retomada consulta de novo.
  
  | O reenvio volta com | Exemplos | Desfecho |
  | --- | --- | --- |
  | Recusa do conteúdo, que compara só campos do próprio documento | 483 (desconto maior que o produto), 237 (CPF do destinatário inválido), E0431 (desconto maior que o serviço) | `recusado`, com o número livre |
  | Qualquer outra | 305, 778, 225, 532, 1041, 673 no MDF-e, E0240 na NFS-e, código novo | `pendente`, com o XML guardado |
  
  **Na primeira resposta ao envio nada muda:** toda rejeição que era `recusado` continua, com o número livre.
  
  **206 da NF-e: `recusado`, mas o número não fica livre.** Ele está inutilizado e não serve para outra nota. O XML sai do store, porque a SEFAZ não inutiliza número já autorizado, e a nota sai com outro número.
  
  **O custo: o número preso fica mais comum depois de uma queda.** Antes, um erro de NCM, de conta de imposto ou de IBS e CBS no reenvio liberava o número para a nota corrigida. Agora `emitir` com a mesma `ref` reenvia o XML gravado, ignora a correção e diz isso em `entradaIgnorada`. O que fazer:
  
  - **Trate `reenvio-recusado` no `aoAlertar`.** O aviso agora sai para todos esses códigos, inclusive os desconhecidos, na segunda recusa.
  - **Leve o caso ao atendimento.** Não apague o XML para liberar o número: a consulta que não acha a chave não prova que o envio se perdeu. O guia da retomada tem o passo a passo, com o que conferir no portal e o que levar ao suporte da SEFAZ e ao contador.
  - **NFC-e: ligue a contingência off-line.** Com `contingencia: { automatica: true }` no `criarEmissorNfe`, a venda feita durante a queda sai com `tpEmis` 9, é impressa na hora e não fica à espera da resposta de um envio. Sem ela, toda nota da queda corre o risco.
  - **Valide antes de emitir.** A NFC-e que a contingência automática gravou sem enviar é transmitida pela retomada, e o store não diz se algum envio saiu antes. Se essa transmissão for rejeitada por NCM, cadastro, conta de imposto ou IBS e CBS, o número também fica preso. O mesmo vale para o EPEC, o formulário de segurança, a NFC-e com `tpEmis` 9 manual e o MDF-e off-line, quando são transmitidos por `retomar`. Isso acontece mesmo que a SEFAZ tenha respondido a todos os envios (108 no primeiro, por exemplo, e a rejeição no segundo). As `ocorrencias` da montagem pegam boa parte desses erros antes da venda.
  
  Nada muda no store: nenhum método, coluna ou migration. **Por isso, nada impede a 0.9.1 e esta versão de rodarem no mesmo banco, e a 0.9.1 apaga XML que esta guarda.** A retomada antiga trata a recusa como final, apaga o XML e conta como `resolvida`, sem alerta. Atualize todos os processos que usam o mesmo store, inclusive os jobs de retomada, antes de voltar a emitir. Não volte para a 0.9.1 com pendentes no store. O caminho seguro é resolver os pendentes nesta versão antes. Se precisar voltar com algum, pare a emissão e a retomada e guarde uma cópia dos XML. Na 0.9.1, não religue a retomada nem chame `emitir` ou `retomar` com essas `ref`, e não libere o número delas por um `recusado`. Volte a esta versão para resolvê-las.

### Patch Changes

- b2b3d36: **Mudança que quebra a montagem de notas do Simples Nacional com ICMS-ST.** O cálculo da retenção passa a exigir a dedução do ICMS da operação própria. Isso vale para os CSOSN `201`, `202` e `203` e para o `900` com substituição tributária e sem ICMS próprio. Se você não informar `st.vICMSDeducaoST` nem `st.vICMSST`, a montagem recusa a nota com `campo_obrigatorio`.
  
  ```diff
  -st: { modBCST: '4', pMVAST: '40', pICMSST: '18' }
  +st: { modBCST: '4', pMVAST: '40', pICMSST: '18', vICMSDeducaoST: '2.70' }
  ```
  
  - **Por quê**. Ao calcular a retenção, o sinete não abatia o ICMS da operação própria conforme exige a Resolução CGSN 140/2018, art. 28, §§ 2º e 3º. Num item de 15,00, `vICMSST` saía 3,78 em vez de 1,08 e `vNF` saía 18,78 em vez de 16,08.
  - **Quem é afetado**. Se você é optante do Simples e deixou o sinete calcular a retenção sem informar `vICMSDeducaoST`, reveja as notas já emitidas. O problema afeta qualquer finalidade, da 0.1.0 à 0.9.1. Pelo texto das regras, a SEFAZ não confere esse valor, e a nota pode ter sido autorizada com a retenção errada.
  - **O que informar**. Em `st.vICMSDeducaoST`, informe o valor que resulta da aplicação da alíquota interna ou interestadual sobre o valor da operação própria. Use `'0'` se não houver o que abater. O campo já funciona na 0.9.1 e permite contornar o problema antes de atualizar.
  - **Quem já calcula a retenção**. Informe `st.vICMSST`. Sem a dedução, esse campo deixa de gerar `valor_divergente`.
- 066bfc9: Aviso `cobranca_difere_do_total` na nota em que IBS, CBS e IS somam no total e a fatura ou as duplicatas não somam o `vNFTot`. O valor informado não muda, e a nota não é recusada: nenhuma regra da SEFAZ liga os dois, e a diferença pode ser entrada, cobrança parcial ou retenção. O aviso vem com `itens` vazio, porque é da nota inteira.
  
  O aviso `icms_st_menor_com_ibs_cbs` passa a comparar o ICMS e o FCP da substituição tributária em separado, e só nos itens em que IBS e CBS entraram na base do ICMS próprio.
- a3b2944: A retomada avisa do número preso (`999-repetido`, `reenvio-recusado`) também quando o store não tem `registrarRecusa` e `recusaRecente`, ou com `recusaRepetida: false`, mesmo que o alerta comum da nota já tenha saído numa queda.
  
  - **Uma vez só por nota, sem migration.** A marca de que o aviso saiu fica no `xMotivo` da sequência de recusas do próprio documento, na tabela que o store já tem. O texto guardado passa a começar com `[avisado] `. Nenhum erro, desfecho, alerta ou log do pacote mostra esse prefixo, mas quem lê a tabela de recusas direto vai vê-lo.
  - **Store sem esses dois métodos:** a marca é do processo. Um job que sobe um processo novo a cada execução repete o aviso, no máximo uma vez por `intervaloDepoisDoAlertaMs` (1 hora), até a nota completar `idadeMaximaMs` (3 dias). Implemente os dois métodos para o aviso sair uma vez só.
  - **`recusaRepetida: false` desliga só a barreira do `emitir`.** A conta das rejeições que deixam o XML gravado continua, e com ela a retomada espaça as tentativas.
  - **A suíte de contrato confere** que `recusaRecente` devolve o `xMotivo` da última recusa, também quando ela só soma 1. O store do guia já fazia isso.
- c528f04: Aviso `icms_st_menor_com_ibs_cbs` na nota com `ibsCbsNaBaseDoIcms: true` e substituição tributária calculada pelo sinete. O ICMS próprio aumenta, a base da ST não, e a retenção sai menor. A nota não é recusada, e o valor não muda. Para mudar a retenção, informe `vBCST` ou `vICMSDeducaoST` (no FCP, `vBCFCPST`). Para confirmar a calculada, repita-a em `vICMSST` (e em `vFCPST`), e o aviso não vem.
  
  A repetição do cálculo entre a base do ICMS e a de IBS e CBS para quando o arredondamento alterna entre dois valores.
- 2aa87af: Documentação: nomes de API corrigidos nas páginas de erro (`respostas[id]`, `identidade`, `cadeia()`, `posicao`), estado do projeto nos README, que diziam que nada tinha ido à SEFAZ, prazos de cancelamento e cancelamento da NFC-e por substituição, e as versões das normas citadas. Nenhum comportamento muda.
  
  **ICMS que muda em 2027 e o sinete não calcula. Confira o seu cadastro:**
  
  - **Correntes de gasolina e de diesel:** entram na monofasia do ICMS em 01/03/2027 (Convênios ICMS 129/26 e 130/26).
  - **Faturamento direto de veículos:** percentuais novos da base do ICMS para as mercadorias do Anexo XXIV do Convênio ICMS 142/18 desde 01/01/2027 (Convênio ICMS 167/26).
- 0815149: Correções achadas ao seguir cada guia do zero, num projeto vazio.
  
  - Os guias passam a trazer o que faltava: o cliente da SVC a partir do PFX, os campos de `gEstornoCred`, um exemplo de mistura de biocombustível, o adaptador em SQLite e o que chega em `aoAlertar`. Também corrigem nomes errados (`fechar()`, `ocorrencias`, `procEvento`).
  - `@sinete/nfe`: o erro de UF ausente diz onde informá-la no emissor. A documentação de `responderTransferenciaSucessao` avisa que a numeração do evento é comum às sucessoras.
  - `@sinete/sefaz-sim`: no fim da fila, a distribuição da NFS-e devolve o `TipoConsulta` do acesso usado, e não sempre `InscricaoCertificado`.
- 3c981e2: Monofasia de combustíveis no IBS e na CBS (CST 620), que antes era recusada com `ibscbs_regime_nao_suportado`.
  
  - `@sinete/nfe`: `ibsCbs.classificacao.gIBSCBSMono` recebe bases, quantidades e alíquotas com os nomes do leiaute, e a montagem calcula os valores, os totais e a diferença de mistura de biocombustível. As alíquotas são sempre informadas, porque o sinete não as escolhe pelo produto, e saem em `aliquotasInformadas` com o `campo` novo. O `tributo` dela ganha o valor `IBS`, para a alíquota que não se divide entre UF e município. Quem implementa uma calculadora própria recebe o campo em `PedidoIbsCbsItem.gIBSCBSMono` e precisa devolver o grupo.
  - `@sinete/ibs-cbs/calcular`: `ItemClassificado.monofasia`, o grupo `gIBSCBSMono` no item, `gMono` nos totais e `formasDaMonofasia`. O item da CST 620 sem `monofasia` agora falha com `ibscbs_classificacao_invalida`. O diferimento (620003) segue com `ibscbs_regime_nao_suportado`.
  - `@sinete/ibs-cbs/validar`: regras UB13-39, UB85a a UB104 e W58-10 a W59d-10. Quem valida grupos prontos da CST 620 pode ver violações que antes não eram conferidas. Devolução e complemento só podem levar a CBS por percentual quando a nota de origem é anterior a 2027, e a data chega à calculadora em `PedidoIbsCbsNota.emissaoReferenciada`, tirada da chave referenciada. O `IBSCBSTot` pode vir sem `gIBS` e `gCBS`, como na nota só com itens monofásicos.
- d1e0b4f: NF-e e NFC-e no PL_010i, o pacote em produção desde 14/12/2026 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008). O montador escolhe o PL pela data, sem mudança de quem usa.
  
  - Item: `vUnComLiq` e `vProdLiq` (o total `vProdLiqTot` é somado pelo montador), `nDPI`, `cAtivSN`, `identProd`, `gPagAntecipado`, mais de um `DFeReferenciado` e o `indRefPerda`, e `indBemMovelUsado` 2 e 3.
  - Emitente e destinatário: `tpRegimeIBSCBS`, `gIdentificacaoAdicional`, `gContranotaPR` e `cCIBObra`.
  - ICMS previsto no pagamento antecipado (`grupo: 'previstoPagtoAntecip'`), pagamentos vinculados (`gPgtoVinc`), `tpNFDebito` 09 e o total `gTribSN` do Simples Nacional.
  - Em `@sinete/ibs-cbs`, `transferenciaDeCredito` aceita `competApur`, que o PL_010i exige.
  - **Muda o tipo de quem lê o objeto montado (`NfeMontada.infNFe`).** O XML não muda.
    - `det[].DFeReferenciado` agora é sempre uma lista. Antes: `det[0].DFeReferenciado?.chaveAcesso`. Agora: `det[0].DFeReferenciado?.[0]?.chaveAcesso`.
    - `det[].prod.indBemMovelUsado` era `'1'` e passa a ser `'1' | '2' | '3'`.
  - **Muda o tipo de quem informa o grupo `IBSCBS` pronto ou devolve o grupo de uma calculadora própria:** `gTransfCred` exige `competApur`, a competência (AAAA-MM), que o leiaute em produção desde 14/12/2026 cobra. Antes: `gTransfCred: { vIBS, vCBS }`. Agora: `gTransfCred: { competApur: '2026-12', vIBS, vCBS }`.
  - **Muda o tipo de quem percorre a união `Icms`:** ela ganha o caso `grupo: 'previstoPagtoAntecip'`, e um `switch` exaustivo deixa de compilar até tratá-lo.
  - Campo do PL_010i informado numa data de PL anterior volta como `campo_fora_do_pl`.
- ac2a3a7: Regras de validação e catálogo de rejeições na NT 2025.002 v1.61.
  
  **`@sinete/ibs-cbs/validar`**, que a montagem da NF-e também usa (`ibscbs_regra_nt`):
  
  - Regras novas: B25.1-30 (nota de débito 03 e 08 bloqueada), UB122-12 (`cCredPres` que não se apropria pela nota) e, a partir de 29/03/2027 em homologação e 26/04/2027 em produção, UB18-20, UB37-20, UB122-20, UB122-30 e UB122-40.
  - Regras com texto novo, que vale pela data de emissão: UB13-30, UB14-70, UB18-10, UB26-10, UB37-10, UB45-10, UB56-10, UB56-20, UB62-10, UB64-10, UB106-30, UB106-31 e UB120-20. A devolução da CBS (`gDevTrib`) passa a ser recusada também na NF-e. Em homologação, a emissão de 2026 aceita as alíquotas de 2027.
  - UB62a-10, UB63-10 e W35-10 saíram da NT e deixam de ser avaliadas na data em que saíram. `Ativacao` ganha `fim`.
  - A UB12-10 não exige mais o grupo IBSCBS do MEI (CRT 4) a partir de 04/01/2027: a NT 2026.005 diz que o MEI não deve informar o grupo.
  - `DocumentoDasRegras` ganha `tpRegimeIBSCBS` e `ISUFEmit`, opcionais. A exceção da Suframa na UB120-20 vale para o documento passado a `validar`: o motor ainda recusa crédito presumido em cClassTrib que o veda. `ContextoDaRegra`, que só importa a quem escreve regra própria, ganha `ambiente`.
  
  **`@sinete/nfe`**: a montagem passa às regras o `tpRegimeIBSCBS` e o `ISUFEmit` do emitente. Com o regime, a nota da empresa do Simples Nacional que optou pelo regime regular é conferida como a das outras. A regra do tipo de nota de débito (B25.1-30) aponta `tpNFDebito`, e não os totais.
  
  **`@sinete/rejeicoes`**: 155 códigos novos, das NT 2025.002 v1.61, 2026.005, 2026.006, 2026.008, 2026.011 e 2023.002 v1.02, e mensagens atualizadas. Os códigos cujas regras a NT removeu ficam no catálogo, com o campo novo `revogacao`.
  
  **`@sinete/emissor`**: a barreira da recusa repetida reconhece os códigos novos que dependem de data ou de chave.
  
  **`@sinete/ibs-cbs/determinar`**: na nota de débito de perda em estoque (07), o 410029 passa a ser candidato ao lado do 410030.
- 8e0d564: **Em janeiro e fevereiro de 2027, IBS e CBS aparecem na nota e o cliente não paga por eles.** O padrão mudou para o período de 01/01 a 28/02/2027. Você escolhe o regime em `regimeDaVirada` no `montarNfe`. No emissor, o campo fica em `montagem`.
  
  A nota sai com CBS de 10,4% e IBS de 0,1%, com os redutores, como pede o [comunicado conjunto do Comitê Gestor do IBS e da Receita Federal de 23/12/2026](https://www.gov.br/fazenda/pt-br/canais_atendimento/imprensa/notas-conjuntas/comite-gestor-do-IBS-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria).
  
  Os dois tributos ficam fora de `vItem` e `vNFTot`. A 0.9.1 já destacava essas alíquotas, mas somava os tributos ao total a partir de 01/01/2027. Uma venda de 100,00 na alíquota geral saía por 110,50. Agora a soma começa em 01/03/2027, com a cobrança (STF, ADI 8.053, decisão de 21/12/2026, sujeita ao referendo do Plenário).
  
  **Deixar os tributos fora do total é uma interpretação do sinete, com apoio no comunicado e sem apoio na NT.** O comunicado diz que o destaque é um teste, “sem incidência ou recolhimento” até 28/02/2027, e não trata do total. Duas notas técnicas pesam contra essa leitura. A NT 2026.008 v1.02, na página 4, diz que `vItem` leva “o valor total do item, incluindo todos os tributos”. A NT 2025.002 v1.61, no grupo `W34`, diz que IBS e CBS “devem ser adicionados ao valor total da NF”. Nenhuma regra em produção no período recusa o total sem a soma. A que confere a soma, `VB01-10`, não tem data. A conferência foi feita em 24/12/2026, sem envio de nota à SEFAZ.
  
  **O regime de cada nota:**
  
  | Valor | CBS | IBS da UF e do Município | Somam no `vNFTot` | `pRedutor` na venda a governo |
  | --- | --- | --- | --- | --- |
  | `'2027-sem-soma'` (padrão) | 10,4% | 0,05% e 0,05% | não | `'39.7'` |
  | `'2027'` | 10,4% | 0,05% e 0,05% | sim | `'39.7'` |
  | `'2026'` | 0,9% | 0,1% e 0% | não | `'0'` |
  | `'misto'` | 0,9% | 0,05% e 0,05% | não | `'0'` |
  
  Se a SEFAZ recusar o regime, você pode trocá-lo por outro da tabela na configuração, sem precisar de uma versão nova. O comunicado prevê ajustes nas normas técnicas. Mude `montagem.regimeDaVirada` e recrie o emissor.
  
  | Regime em uso | Rejeição | Mude para |
  | --- | --- | --- |
  | `'2027-sem-soma'` | 1105: a SEFAZ passou a exigir a soma no item | `'2027'`, que cobra IBS e CBS do cliente: decida com a contabilidade |
  | `'2027'` | 1105 | `'2027-sem-soma'` |
  | `'2027-sem-soma'` ou `'2027'` | 1037 | `'misto'` |
  | `'2027-sem-soma'`, `'2027'` ou `'misto'` | 1026 ou 1036 | `'2026'` |
  | `'2026'` | 1026 ou 1036 | `'2027-sem-soma'` |
  | `'misto'` | 1037 | `'2027-sem-soma'` |
  
  Você pode emitir de novo uma nota com desfecho `recusado` usando o mesmo número. A que ficou `pendente` depois de um envio sem resposta não muda de regime. No regime `'2027'`, o caixa passa a cobrar o `vNFTot` para evitar as recusas `865` e `869`. Na venda a governo, a montagem recusa o `pRedutor` do outro grupo com `ibscbs_redutor_divergente`. A nova página do guia `como-fazer/trocar-regime-da-virada.md` traz o passo a passo da troca e orienta você sobre o que fazer com uma nota já autorizada que cobrou os tributos.
  
  - **`'2026'` e `'misto'` avisam.** Eles destacam uma alíquota diferente da que o comunicado pede, e a nota traz o aviso novo `regime_fora_do_comunicado`. Pelo texto da NT 2025.002 v1.61, a SEFAZ recusa a nota comum do `'2026'` com 1026, 1036 e 1037, e a do `'misto'` com 1037. `NfeMontada.virada` traz o regime usado e essas rejeições, `validar` as devolve em `recusasPelaNt`, e o emissor avisa no log.
  - **Um valor só para a nota inteira:** cálculo, `vItem`, `vNFTot`, pagamento, troco, compra governamental, crédito presumido e regras da NT. Fora do período, nenhum valor muda nada.
  - Na nota normal do período, um grupo com alíquotas que não são as do regime gera a ocorrência `ibscbs_regime_divergente`, venha ele pronto (`ibsCbs.grupo`), de uma calculadora própria ou de alíquota informada. Nas notas que aceitam `origemIbsCbs` e não a informam, só a CBS de 2027 no `'2026'` ou no `'misto'` é recusada. Uma calculadora própria precisa seguir `nota.regimeDaVirada`.
  - **Devolução e retorno seguem a nota de origem** (LC 214/2025, art. 17). Informe a data e o regime dela em `origemIbsCbs`, campo novo de `DadosNfe`: `origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027-sem-soma' }`. O `regime` é obrigatório quando a origem é de 01/01 a 28/02/2027. Ele decide as alíquotas e se elas somam no total, seja qual for o regime de quem devolve. A nota que a 0.9.1 emitiu nesse período é do `'2027'`. Sem a origem, a devolução, o retorno, o complemento e as notas de multa e juros e de redução de valores emitidos a partir de 01/01/2027 trazem o aviso `devolucao_sem_origem`, também com grupo pronto, porque o total soma ou não os tributos pela data.
  - **A nota de janeiro para operação de dezembro** só é montada com `regimeDaVirada: '2026'`, informado nela. A 0.9.1 já a recusava.
  - A forma da CBS monofásica (CST 620) segue o regime: por unidade no padrão e no `'2027'`, e por percentual nos que mantêm a CBS de 2026, com UB95a-20 e UB100-10 em `recusasPelaNt`. `formasDaMonofasia` recebe o regime. No grupo pronto e no de uma calculadora própria, a outra forma da CBS gera `ibscbs_regime_divergente`.
  - As dicas das rejeições 1026, 1036, 1037 e 1105 citam o regime.
  - `calcular`, `calcularEm`, `validar`, `dataset.em` e os provedores de alíquota recebem o mesmo valor. Quem os chama direto precisa repetir o regime em todos.
  - DANFSe: a linha de PIS e COFINS sai também em janeiro e fevereiro de 2027, porque os dois continuam até a CBS ser cobrada.
  - **NFS-e:** quem calcula é a Sefin, e o `regimeDaVirada` não a alcança. O guia passa a dizer que, até 28/02/2027, se cobra pelo `vLiq`, porque a regra publicada soma IBS e CBS no `vTotNF`.
  - **Imposto Seletivo:** o destaque começa em 01/03/2027. O sinete não o acrescenta sozinho em nenhuma data.
- 4e9e651: Documentação da virada, depois de uma prova feita só com o guia. Nenhum comportamento muda.
  
  - **Página nova `como-fazer/atualizar-para-a-0-10.md`:** o que conferir ao sair da 0.9.1, com as datas e o que pode deixar de compilar.
  - **Seção nova "Venda a governo":** os campos de `gCompraGov`, o `pRedutor` por data e o que fazer com a 1037 em janeiro e fevereiro.
  - **Aviso ao Simples Nacional e ao MEI:** o que informar no lugar de `classificacao`, com exemplos.
  - Como fazer o simulador recusar com um código, para ensaiar a troca de regime.
  - A dica da rejeição 1037 cita também a alíquota de 2027.
- Updated dependencies [b2b3d36]
- Updated dependencies [883424a]
- Updated dependencies [b2b3d36]
- Updated dependencies [4a3c541]
- Updated dependencies [066bfc9]
- Updated dependencies [c528f04]
- Updated dependencies [215a512]
- Updated dependencies [9ae4365]
- Updated dependencies [cfecf9d]
- Updated dependencies [fd40b6e]
- Updated dependencies [9c04c83]
- Updated dependencies [fcbf9a2]
- Updated dependencies [ae4b5f0]
- Updated dependencies [e004bac]
- Updated dependencies [dea88cd]
- Updated dependencies [001818f]
- Updated dependencies [8d93b18]
- Updated dependencies [275e6fa]
- Updated dependencies [8c8f83a]
- Updated dependencies [abf5da5]
- Updated dependencies [dcd89b8]
- Updated dependencies [07db888]
- Updated dependencies [2aa87af]
- Updated dependencies [bec2ea0]
- Updated dependencies [362c743]
- Updated dependencies [e2a23a2]
- Updated dependencies [a18c71a]
- Updated dependencies [a294ab4]
- Updated dependencies [c9dac89]
- Updated dependencies [1882d8a]
- Updated dependencies [065f267]
- Updated dependencies [3786f63]
- Updated dependencies [0815149]
- Updated dependencies [63efd5d]
- Updated dependencies [22273c8]
- Updated dependencies [55fe3cd]
- Updated dependencies [e9ff599]
- Updated dependencies [c2311d1]
- Updated dependencies [2cfaae4]
- Updated dependencies [009ab9a]
- Updated dependencies [ed36047]
- Updated dependencies [bcbf33e]
- Updated dependencies [a9170b9]
- Updated dependencies [54d4bc6]
- Updated dependencies [67f4bcc]
- Updated dependencies [256f565]
- Updated dependencies [de57e53]
- Updated dependencies [249c723]
- Updated dependencies [3c981e2]
- Updated dependencies [015b11b]
- Updated dependencies [d1e0b4f]
- Updated dependencies [d6e0c4b]
- Updated dependencies [4de919d]
- Updated dependencies [f7da771]
- Updated dependencies [7a86550]
- Updated dependencies [2ce6e71]
- Updated dependencies [87648c4]
- Updated dependencies [ac2a3a7]
- Updated dependencies [3cdc59d]
- Updated dependencies [90527eb]
- Updated dependencies [6a60a61]
- Updated dependencies [4260590]
- Updated dependencies [fe7c2e7]
- Updated dependencies [8b03535]
- Updated dependencies [f7da771]
- Updated dependencies [e3be80c]
- Updated dependencies [8e0d564]
- Updated dependencies [c87a9b7]
- Updated dependencies [3ed7157]
- Updated dependencies [09e4ea9]
- Updated dependencies [15483c4]
- Updated dependencies [290b6c0]
  - @sinete/nfe@0.7.0
  - @sinete/nfse@0.5.0
  - @sinete/mdfe@0.7.0
  - @sinete/da@0.5.0
  - @sinete/core@0.4.0
  - @sinete/cert@0.3.1
  - @sinete/transport@0.5.0

## 0.3.6

### Patch Changes

- Updated dependencies [a593cbc]
  - @sinete/cert@0.3.0
  - @sinete/transport@0.4.1

## 0.3.5

### Patch Changes

- Updated dependencies [97630b8]
  - @sinete/mdfe@0.6.0

## 0.3.4

### Patch Changes

- Updated dependencies [3a855bc]
- Updated dependencies [58a6c3d]
  - @sinete/da@0.4.0
  - @sinete/transport@0.4.0
  - @sinete/mdfe@0.5.1
  - @sinete/nfe@0.6.1
  - @sinete/nfse@0.4.1

## 0.3.3

### Patch Changes

- 91b1979: Documentação embarcada: no Bun, com o servidor em TLS 1.3, a recusa do certificado de cliente vencido ou revogado chega como `conexao_recusada`, porque o Bun não entrega o alerta TLS (Node e Deno entregam e classificam como `certificado_expirado` ou `certificado_revogado`). As páginas de `conexao_recusada`, `certificado_expirado` e `certificado_revogado` registram a ressalva.
- Updated dependencies [40ed7f6]
- Updated dependencies [5961eaf]
  - @sinete/mdfe@0.5.0
  - @sinete/nfe@0.6.0
  - @sinete/nfse@0.4.0

## 0.3.2

### Patch Changes

- cc09d66: Contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). O `montarNfe` confere antes de assinar a nota sem IE do emitente: NFC-e até o fim de 2032 (rejeição 156), emitente sem CNPJ (157), IEST informada (158), ICMS no item fora da devolução e do `tpNFCredito` 03 (161) e item sem o grupo IBS/CBS (162); a falta de ICMS e ISSQN deixa de ser ocorrência nessa nota. O catálogo do `@sinete/rejeicoes` ganha as 30 rejeições novas da NT (156 a 188), e a `vigencia.json` do `@sinete/schemas` passa a citar a v1.10.
- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.
- c3cbf86: `recuperarEventoRegistrado(cliente, chave, tpEvento, nSeqEvento = 1, opcoes?)` na NFS-e, como na NF-e e no MDF-e: depois de um pedido de evento sem resposta, ou recusado com E0840, consulta o evento na Sefin e devolve `{ registrado: true, evento }` ou `{ registrado: false }`, sem concluir pelo código do pedido (a E0840 também sai com a substituição vinculada). Falha de rede, resposta fora do contrato e `signal` cancelado lançam, como no `consultarEventos`. A sequência é parâmetro com padrão 1 porque a Sefin só atende a consulta com o tipo e a sequência, e o cancelamento é sempre a 1. Quem usava o `ClienteNfse` sem o emissor não tinha como recuperar um cancelamento cujo retorno se perdeu. O `@sinete/emissor` passa a usar a primitiva no cancelamento da NFS-e, com o mesmo desfecho de antes.
- Updated dependencies [4ba29b8]
- Updated dependencies [e695076]
- Updated dependencies [2b724ae]
- Updated dependencies [61b48f6]
- Updated dependencies [ae8028e]
- Updated dependencies [25eb579]
- Updated dependencies [adb6148]
- Updated dependencies [cc09d66]
- Updated dependencies [e6c8f28]
- Updated dependencies [f40a0aa]
- Updated dependencies [c3cbf86]
- Updated dependencies [dd913dd]
- Updated dependencies [dec66f5]
- Updated dependencies [30d6381]
  - @sinete/cert@0.2.2
  - @sinete/da@0.3.0
  - @sinete/mdfe@0.4.0
  - @sinete/nfe@0.5.0
  - @sinete/nfse@0.4.0
  - @sinete/transport@0.3.0

## 0.3.1

### Patch Changes

- f3d43e3: O emissor de NF-e registra um aviso (`warn`) no logger quando a nota é montada com alguma alíquota de IBS/CBS informada por quem integra (`comAliquotasInformadas`), fora da tabela oficial do pacote, com a chave, as alíquotas por item e o motivo. A emissão segue normalmente.
- Updated dependencies [f3d43e3]
  - @sinete/nfe@0.4.0

## 0.3.0

### Minor Changes

- 23c1c08: **Quebra: `criarEmissor` e o perfil saem da raiz.** `criarEmissor`, `PerfilDocumento`, `ContingenciaDoPerfil`, `ContextoEmissor`, `ModoEnvio`, `ContingenciaAplicada`, `ContingenciaDosBytes`, `Sonda` e `SondaSvc` passam a sair por `@sinete/emissor/perfil` (e `sinete/emissor/perfil`), subpath experimental, fora da garantia de estabilidade (ADR 0016): um gancho novo do perfil pode mudar esses tipos em minor. Troque `import { criarEmissor } from '@sinete/emissor'` por `import { criarEmissor } from '@sinete/emissor/perfil'`. `criarEmissorNfe`, `criarEmissorMdfe` e `criarEmissorNfse` não mudam e seguem estáveis; `perfilNfe`, `perfilMdfe` e `perfilNfse` continuam nos subpaths de documento, marcados como experimentais.
  
  **`signal` no emissor** (ADR 0010, decisão 8). `EmitirOpcoes` e `RetomarOpcoes` ganham `signal` (`EnvioOpcoes`, exportado pela raiz, o mesmo formato do dos clientes), e `consultar`, `cancelar`, `cartaCorrecao` (NF-e), `encerrar` (MDF-e) e `pdfPorChave` (NFS-e, no tipo novo `PdfPorChaveOpcoes`) aceitam `opcoes?: EnvioOpcoes`. `RetomadaOpcoes.signal` para `retomarPendentes`. Contrato: abortado antes de os bytes serem gravados, `emitir` e `retomar` lançam o `ErroTransporte` com `code: 'cancelado'`, nada é gravado e a trava é solta; abortado depois, a requisição em curso é cancelada, o emissor não consulta nem reenvia, os bytes ficam, a trava é solta e o desfecho é `pendente` com `motivo: 'sem-resposta'` e o `cancelado` em `causa`, para `retomar`. Nos eventos, abortado antes da chamada lança; com o pedido em curso, `pendente` sem a consulta de recuperação. O abort não conta como falha do autorizador para a contingência automática, e as consultas de status da contingência recebem o mesmo `signal` (`ContingenciaDoPerfil.sondar` e `sondarSvc` ganham `opcoes?: EnvioOpcoes`): nenhuma começa depois do abort e a abortada não vale como resposta. Com o sinal disparado, a `causa` da pendência é sempre o `cancelado`; na retomada automática, a gravação abortada e as seguintes contam em `adiadas`. `PerfilDocumento.enviar` recebe o `signal` como quarto parâmetro opcional.
  
  **NFS-e: consulta indecisa é `pendente`.** Com o `resolverEnvioSemResposta` novo do `@sinete/nfse`, a DPS que consta como processada sem a NFS-e encontrada, a NFS-e de outra DPS e a E0014 sem a DPS na consulta voltam como `pendente` com `motivo: 'consulta-indefinida'` (e a E0014 em `anterior`), sem o reenvio que só voltaria E0014 de novo. Antes, o primeiro caso chegava como `resposta_invalida` e virava `pendente` com `motivo: 'sem-resposta'`.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.

### Patch Changes

- Updated dependencies [a3993e7]
- Updated dependencies [23c1c08]
- Updated dependencies [23c1c08]
- Updated dependencies [23c1c08]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/nfe@0.3.0
  - @sinete/mdfe@0.3.0
  - @sinete/nfse@0.3.0
  - @sinete/core@0.3.0
  - @sinete/cert@0.2.1
  - @sinete/da@0.2.1
  - @sinete/transport@0.2.1

## 0.2.0

### Minor Changes

- 2a46db6: Acompanham a fase 2 do ADR 0015 (`@sinete/cert`, `@sinete/transport`, runtime do `@sinete/schemas`, `@sinete/ibs-cbs-dados` e `@sinete/ibs-cbs` com nomes em português). Os tipos desses pacotes que estes recebem e devolvem mudam, e o código de quem os usa muda junto; a tabela completa está nos changesets de cada pacote da fase. Nomes destes pacotes que também mudam:
  
  | Onde aparece | Antigo | Novo |
  |---|---|---|
  | `CertificadoAberto` (`@sinete/emissor`) | `signer` | `assinador` |
  | `syntheticCertificate(...).tlsIdentity` (`@sinete/sefaz-sim`) | `{ kind: 'pem', certChain, key }` | `{ tipo: 'pem', cadeia, chave }`, a forma da `IdentidadeTls` |
  | `simTransport` (`@sinete/sefaz-sim`) | `runtime: 'custom'` | `runtime: 'personalizada'` |
- ae8ab90: Acompanham a fase 1 do ADR 0015 (`@sinete/core`, `@sinete/validators` e `@sinete/rejeicoes` com nomes em português). Nenhum nome próprio destes pacotes muda nesta fase, mas os tipos do core que eles recebem e devolvem mudam, e o código de quem os usa muda junto. Os mais visíveis:
  
  | Onde aparece | Antigo | Novo |
  |---|---|---|
  | desfecho dos clientes (`ResultadoSefaz`, antes `SefazOutcome`) | `status: 'authorized' \| 'rejected' \| 'denied' \| 'pending'` | `tipo: 'autorizado' \| 'recusado' \| 'denegado' \| 'pendente'` |
  | desfecho autorizado ou denegado | `value` | `valor` |
  | desfecho recusado | `hint` (`probableCause`, `suggestedFix`, `source`) | `dica` (`causaProvavel`, `comoCorrigir`, `fonte`) |
  | desfecho pendente | `ref`, `retryAfterMs` | `referencia`, `aguardarMs` |
  | erros (`ErroSinete`, antes `SineteError`) | `details`, `docs` | `detalhes`, `pagina` |
  | ocorrências (`Ocorrencia`, antes `ValidationIssue`) | `path`, `message` | `caminho`, `mensagem` |
  | `ErroDeValidacao` (antes `ValidationError`) | `issues` | `ocorrencias` |
  | assinador (`Assinador`, antes `Signer`) | `kind: 'data' \| 'digest'`, `sign`, `signDigestInfo`, `certificateDer` | `tipo: 'dados' \| 'digest'`, `assinar`, `assinarDigestInfo`, `certificadoDer` |
  | relógio (`Relogio`, antes `Clock`) | `now()` | `agora()` |
  | resultado local (`Resultado`, antes `Result`) | `value`, `error` | `valor`, `erro` |
  
  A tabela completa de cada pacote da fase está nos changesets do `@sinete/core`, do `@sinete/validators` e do `@sinete/rejeicoes`.
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - `cartaCorrecao` (NF-e) e `encerrar` (MDF-e) devolvem um `DesfechoEvento` (`DesfechoCartaCorrecaoNfe`, `DesfechoEncerramentoMdfe`), como o `cancelar`, em vez do `ResultadoEvento` cru do cliente. Sem resposta, ou com a duplicidade de evento (573 ou 580 na NF-e, 631 no MDF-e), o emissor consulta a chave: a CC-e da mesma sequência e com o mesmo texto, ou o encerramento no mesmo município, volta como `registrado` com `recuperado: true`; outra correção na sequência, ou encerramento em outro município, volta como `recusado`; sem o evento na consulta depois de um pedido sem resposta, `pendente`. Quem testava `tipo === 'autorizado'` e lia `valor.procEventoNFe` passa a testar `tipo === 'registrado'` e ler `procEvento`.
  - As opções do PDF são tipadas: `PdfNfeOpcoes`, `PdfMdfeOpcoes` e `PdfNfseOpcoes` espelham `DanfeOpcoes`, `DamdfeOpcoes` e `DanfseOpcoes` do `@sinete/da` sem exigir o pacote para compilar (um teste de tipos confere que continuam iguais). `pdfCancelado` e `pdfPorChave` não aceitam a opção da marca, que vem do evento. Antes eram `object`.
  - O `eventoRecusado` de um cancelamento repassa a `dica` do catálogo, que se perdia.
  - O `name` das classes de erro passa a ser o nome delas em português (`ErroTravaPerdida`, `ErroTransmissaoEmAndamento`, `ErroTransmissaoJaGravada`, `ErroRecusaRepetida`, `ErroContratoViolado`).
  - `cliente` das opções dos emissores omite `transporte`, `assinador` e `relogio` (antes o `Omit` citava os nomes antigos e não omitia nada).
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `OpcoesAbrirCertificado` | `AbrirCertificadoOpcoes` |
  | `OpcoesContingencia` | `ContingenciaOpcoes` |
  | `ContratoVioladoError` | `ErroContratoViolado` |
  | `OpcoesContrato` | `ContratoOpcoes` |
  | `createEmissor` | `criarEmissor` |
  | `OpcoesEmissor` | `EmissorOpcoes` |
  | `OpcoesEmitir` | `EmitirOpcoes` |
  | `OpcoesGuarda` | `GuardaOpcoes` |
  | `OpcoesRecusaRepetida` | `RecusaRepetidaOpcoes` |
  | `OpcoesRetomar` | `RetomarOpcoes` |
  | `OpcoesTrava` | `TravaOpcoes` |
  | `EmissorErrorCode` | `CodigoErroEmissor` |
  | `RecusaRepetidaError` | `ErroRecusaRepetida` |
  | `TransmissaoEmAndamentoError` | `ErroTransmissaoEmAndamento` |
  | `TransmissaoJaGravadaError` | `ErroTransmissaoJaGravada` |
  | `TravaPerdidaError` | `ErroTravaPerdida` |
  | `createMdfeEmissor` | `criarEmissorMdfe` |
  | `MdfeEmissorOptions` | `EmissorMdfeOpcoes` |
  | `MdfeEmissor` | `EmissorMdfe` |
  | `OpcoesPerfilMdfe` | `PerfilMdfeOpcoes` |
  | `createNfeEmissor` | `criarEmissorNfe` |
  | `NfeEmissorOptions` | `EmissorNfeOpcoes` |
  | `NfeEmissor` | `EmissorNfe` |
  | `OpcoesPerfilNfe` | `PerfilNfeOpcoes` |
  | `createNfseEmissor` | `criarEmissorNfse` |
  | `NfseEmissorOptions` | `EmissorNfseOpcoes` |
  | `NfseEmissor` | `EmissorNfse` |
  | `OpcoesPerfilNfse` | `PerfilNfseOpcoes` |
  | `createBancoMemoria` | `criarBancoMemoria` |
  | `createMemoriaStore` | `criarMemoriaStore` |
  | `OpcoesMemoria` | `MemoriaOpcoes` |
  | `OpcoesPool` | `PoolOpcoes` |
  | `createPoolDeEmissores` | `criarPoolDeEmissores` |
  | `OpcoesRetomada` | `RetomadaOpcoes` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ContingenciaDoPerfil` | `aplicar.ctx` | `aplicar.contexto` |
  | `ContingenciaDoPerfil` | `sondar.ctx` | `sondar.contexto` |
  | `ContingenciaDoPerfil` | `sondarSvc.ctx` | `sondarSvc.contexto` |
  | `PerfilDocumento` | `criarCliente.ctx` | `criarCliente.contexto` |
  | `PerfilDocumento` | `assinar.ctx` | `assinar.contexto` |
  | `ErroRecusaRepetida`, `ErroTransmissaoEmAndamento`, `ErroTransmissaoJaGravada`, `ErroTravaPerdida` | `constructor.options` | `constructor.opcoes` |
  | `PoolOpcoes` | `criar.cert` | `criar.certificado` |
  | `PoolOpcoes` | `chave.cert` | `chave.certificado` |
  | `PoolDeEmissores` | `usar.cert` | `usar.certificado` |
  | `ModuloDanfe`, `ModuloDamdfe`, `ModuloDanfse` | `toPdf.doc` | `gerarPdf.documento` |
  | `AbrirCertificadoOpcoes`, `ContextoEmissor`, `EmissorOpcoes`, `PoolOpcoes`, `RetomadaOpcoes`, `MemoriaOpcoes` | `clock` | `relogio` |
  | `abrirCertificado` | `cert` | `certificado` |
  | `DesfechoEvento`, `DesfechoRecusado` | `hint` | `dica` |
  | `ContextoEmissor` | `signer` | `assinador` |
  | `PoolOpcoes` | `ttlMs` | `validadeMs` |
  | `ModuloDanfe`, `ModuloDamdfe`, `ModuloDanfse` | `toPdf` | `gerarPdf` |

### Patch Changes

- Updated dependencies [2bd9b9a]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [84080ad]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
  - @sinete/nfe@0.2.0
  - @sinete/mdfe@0.2.0
  - @sinete/cert@0.2.0
  - @sinete/core@0.2.0
  - @sinete/da@0.2.0
  - @sinete/nfse@0.2.0
  - @sinete/transport@0.2.0

## 0.1.0

### Minor Changes

- 515861a: A documentação de uso vai no pacote, em `docs/` (`node_modules/sinete/docs/`, `node_modules/@sinete/emissor/docs/`): tutorial da primeira NF-e em homologação contra a SEFAZ simulada, guias de como fazer (store em SQL com a suíte de contrato, retomada, contingência, cancelamento, CC-e, MDF-e com encerramento, NFS-e, IBS/CBS, browser com transmissão no servidor, documentos auxiliares, ocorrências de validação), explicações, a referência gerada dos tipos, uma página por código de erro e o bloco do `AGENTS.md`.
- 515861a: A API do emissor depois da migração do primeiro integrador (ADR 0010, decisão 6):
  
  - `aoDecidir` e o novo `jaGuardado` valem por chamada (`OpcoesEmitir`, `OpcoesRetomar`, `OpcoesRetomada`) e ficam opcionais no emissor; sem `aoDecidir` em nenhum lugar, `emitir` e `retomar` lançam `ConfigError` antes de travar.
  - `emitir(ref, preparar)`: a entrada pode ser uma função chamada com a trava, só sem bytes gravados, que devolve a entrada e o `meta` gravado com os bytes.
  - NF-e e MDF-e aceitam a montagem de um documento: `{ nfe, montagem }` e `{ mdfe, montagem }`, por cima da montagem do emissor.
  - `jaGuardado(registro)`: com bytes gravados, o emissor pergunta antes de ir à SEFAZ se o documento já foi guardado; se sim, apaga a gravação e devolve o desfecho novo `ja-guardado`.
  - `situacaoPosterior: 'divergente'` devolve o documento cancelado ou encerrado fora do fluxo como `divergente` (com `situacaoAtual` e `proc`) e mantém os bytes.
  - `DesfechoPendente.anterior` traz o `cStat` e o `xMotivo` da duplicidade que levou à consulta quando a consulta não decidiu.
  - `certificado` (um `CertificadoAberto`: signer, titular e identidade do mTLS) no lugar de `pfx` e `senha`; `abrirCertificado(cert, { completarCadeia })` abre como o emissor abriria. O pool aceita qualquer tipo de certificado com a opção `chave`, e `CertificadoA1` passa a sair de `certificado.ts`.
- 515861a: Contingência automática da NF-e e da NFC-e (ADR 0013), desligada por padrão: `contingencia: { automatica: true, limiteFalhas, janelaMs, sondaMs, xJust }` e `aoMudarContingencia`. Depois de `limiteFalhas` falhas do autorizador normal na janela (sem resposta, 108 ou 109), a NF-e consulta o status na SVC da UF e só entra com 107, a SVC ativada pela SEFAZ de origem (NT 2013.007 v1.03, item 04.7); com 114, 113 ou sem resposta, não entra, avisa `svc-indisponivel` e guarda a resposta por `sondaMs` para todas as réplicas. Em contingência, a NF-e nova sai na SVC da UF (tpEmis 6 ou 7) e sai dela com 107 no autorizador normal, 114 na SVC (na sonda ou na autorização) ou na hora do 113. A NFC-e, que não tem SVC, entra na off-line (tpEmis 9) com o status do autorizador normal sem 107 e é gravada sem envio (`pendente` com `motivo: 'contingencia'`). Bytes já gravados nunca mudam de tipo de emissão. O `TransmissaoStore` ganha seis métodos opcionais (`registrarFalhaDoAutorizador`, `contingenciaAtiva`, `entrarEmContingencia`, `sairDaContingencia`, `reservarSonda`, `marcarFimDaSvc`) para o estado entre processos, implementados no store em memória e conferidos pela suíte de contrato (`contingencia: false` pula os casos); sem eles, o estado fica na memória do processo. A recusa 114 é transitória para a barreira da recusa repetida.
- 515861a: O DANFSe passa a ser gerado localmente, pelo `@sinete/da/nfse`, porque a API de geração do ADN foi suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026) e responde 404.
  
  Mudança de API no emissor de NFS-e (`@sinete/emissor/nfse`): `pdf(chave)`, que pedia o PDF ao ADN e devolvia `Promise<Uint8Array | undefined>`, virou `pdf(nfse, opcoes?)`, que recebe o XML da NFS-e (o `proc` do desfecho autorizado), gera o DANFSe v2 sem ir à rede e devolve `Promise<Uint8Array>`. Novos: `pdfCancelado(nfse, evento, opcoes?)`, com a marca de cancelada ou substituída pelo evento registrado, e `pdfPorChave(chave, opcoes?)`, que consulta a NFS-e e os eventos de cancelamento na Sefin e gera com a marca (`undefined` se a Sefin não conhece a chave). A opção `da` aceita o módulo `@sinete/da/nfse`, como nos emissores de NF-e e MDF-e.
  
  Remoção no `@sinete/nfse`: o `NfseClient` não tem mais o `obterDanfse`. Quem o chamava gera o DANFSe com `danfse` de `@sinete/da/nfse` a partir do XML da NFS-e.
- 515861a: Protocolo sem `digVal` (opcional no leiaute) deixa de prender a gravação. A denegação (110, 301, 302, 303) é decisão sobre a chave: na resposta do envio e na consulta, o emissor devolve `denegado`, definitivo, mesmo sem `digVal`, com `conteudo` (`confere`, `sem-digval` ou `difere`), os bytes gravados em `xml` e o `proc` só quando o `digVal` confere (`proc` passa a ser opcional no `DesfechoDenegado`). A autorização sem `digVal` nem na consulta vira `divergente` com `conteudo: 'sem-digval'`, com os bytes mantidos e alerta na primeira retomada, em vez de `pendente` para sempre; o mesmo vale para o MDF-e. No `@sinete/nfe` e no `@sinete/mdfe`, o `resolverEnvioSemResposta` ganha a ação `sem-prova` e, na NF-e, conclui a denegação com qualquer conteúdo, dizendo qual em `conteudo`. O `@sinete/sefaz-sim` ganha `setProtocoloSemDigVal` para reproduzir o caso.
- 515861a: Primeira versão do `@sinete/emissor` (ADR 0010), a camada que emite, retoma e cancela DF-e com estado entre chamadas. Na raiz, sem importar nenhum pacote de documento: o `TransmissaoStore` (bytes assinados gravados antes do envio, trava entre processos com prazo e renovação medidos pelo relógio do banco, fencing antes de guardar o desfecho), o desfecho normalizado (`autorizado`, `denegado`, `recusado`, `pendente` com o motivo, `divergente`) com a política dos bytes por cStat (`destinoDosBytes`), `createEmissor(perfil, opcoes)`, `retomarPendentes` para o job (lote, prazo, alerta único, flag por registro) e `createPoolDeEmissores` por certificado. Um emissor por documento nos subpaths `/nfe` (`createNfeEmissor`: recibo 103, autorizador pela chave, cancelamento com recuperação, CC-e, DANFE e DANFE cancelado), `/mdfe` (`createMdfeEmissor`: idem, com `encerrar` e DAMDFE) e `/nfse` (`createNfseEmissor`: `substituir`, cancelamento confirmado pelos eventos, DANFSe do ADN); `emitir(ref, entrada)` recebe o id do integrador, e os pacotes de documento e o `@sinete/da` são peer dependencies opcionais. `/memoria` traz o adaptador em memória e `/contrato` a suíte de contrato para quem implementa o store no próprio banco.
- 515861a: A barreira da recusa repetida passa a contar (ADR 0012): a mesma recusa (mesmo conteúdo e mesmo `cStat`) volta à SEFAZ até o limite dentro da janela, e só a tentativa seguinte lança `RecusaRepetidaError`. Novo `recusaRepetida.limite`, 3 por padrão (a 4ª tentativa igual não sai); a janela conta desde a primeira recusa da sequência. Assim o reenvio depois de resolver a causa fora da nota (o credenciamento do emitente, 203) passa sem `reenviarRecusado`. Quebra para quem implementou o store: `registrarRecusa` recebe `janelaMs` e conta a sequência numa instrução atômica (mesma recusa dentro da janela soma 1, outra ou a janela vencida recomeça em 1), `recusaRecente` filtra pela primeira da sequência e `RecusaRegistrada` ganha `vezes` e `primeiraEm`; o guia `store-sql.md` traz a tabela com as colunas novas. `details` do erro ganha `primeiraEm`, `vezes` e `limite`. A suíte de contrato ganha os casos da conta.
- 515861a: Barreira da recusa repetida (ADR 0012): com um `TransmissaoStore` que implementa os novos métodos opcionais `registrarRecusa` e `recusaRecente`, o emissor lembra o SHA-256 dos bytes descartados por uma recusa da SEFAZ e lança `RecusaRepetidaError` (`recusa_repetida`), antes de gravar e sem ir à SEFAZ, quando a mesma `ref` montaria os mesmos bytes dentro da janela (1 hora por padrão, `recusaRepetida: { janelaMs }` ou `false`). Evita o bloqueio por consumo indevido (rejeição 656). A nota corrigida e a retomada de bytes gravados nunca são barradas; a recusa do serviço (108, 109, 999) não conta; `emitir(ref, entrada, { reenviarRecusado: true })` envia depois de uma correção fora da nota. O store em memória implementa os dois métodos; store com um só lança `ConfigError`. A suíte de contrato ganha três casos, incluídos por padrão: o adaptador sem os métodos passa `recusas: false`. `PerfilDocumento` ganha `transitorio` opcional.
  
  O emissor da NF-e confere o certificado antes de assinar: sem CNPJ nem CPF, `ConfigError` (rejeição 282); emitente de outro CNPJ-base ou CPF, `ValidationError` com `emitente_difere_do_certificado` (213, 227).

### Patch Changes

- 515861a: A documentação embarcada acompanha a API nova do emissor: guia de como emitir por vários emitentes no mesmo servidor (certificado aberto, pool com `chave`, `aoDecidir` e `jaGuardado` por chamada, entrada preparada), os desfechos `ja-guardado`, `anterior` e `situacaoPosterior` na retomada e na explicação dos bytes, e o bloco do `AGENTS.md` com a entrada preparada e o `abrirCertificado`.
- 515861a: Documentação embarcada: guia "Como emitir NFC-e" (regras do modelo 65, QR Code versões 2 e 3, contingência off-line), a contingência com a NFC-e off-line e o bloco do `AGENTS.md` com a NFC-e e os nomes novos do `sinete/nfe`.
- 515861a: A barreira da recusa repetida compara pelos bytes também as recusas do QR Code da NFC-e que entraram no catálogo (444, 445, 474, 583 e 797), como já fazia com as outras de data, assinatura e QR Code.
- 515861a: A suíte de contrato do `TransmissaoStore` renova a trava a cada terço do prazo, não a cada metade, no caso "renovar estende a trava em vigor": com espera de verdade, o atraso do timer ou do banco reprovava adaptador certo. O caso continua passando do prazo original e reprovando o adaptador que não estende a trava.
- 515861a: O `cancelar` da NFS-e, depois de um pedido sem resposta, consulta o evento com o tipo 101101 e a sequência 1. Antes consultava só pelo tipo, a Sefin real respondia 404 e o emissor devolvia `pendente` mesmo com o cancelamento registrado.
- 515861a: O `cancelar` da NFS-e trata a E0840 (Anexo II v1.01: outro evento já vinculado à NFS-e) como o 573 da NF-e: consulta o e101101 com a sequência 1 e, se o cancelamento já estiver registrado (a resposta do primeiro pedido se perdeu), devolve `registrado` com `recuperado: true`, o XML do evento e a E0840 em `bruto`. Sem o evento na consulta, a E0840 continua `recusado`. O código vem da lista `eventoJaRegistrado` da NFS-e no `data/cstat.json`, conferida contra o catálogo do `@sinete/rejeicoes`.
- 515861a: A barreira da recusa repetida compara o conteúdo da nota, não os bytes: sai da comparação o que muda sozinho entre duas montagens (hora de emissão e de saída, código numérico e dígito da chave, assinatura, grupo suplementar), por `PerfilDocumento.conteudoParaRecusa`. Quem remonta a nota a cada tentativa com a hora de agora também é barrado; a nota corrigida continua passando. A recusa que se corrige num desses campos (toda mensagem do catálogo que fala de data, prazo, chave, assinatura, certificado, QR Code ou CSRT; `campoVolatil` na tabela do emissor) continua comparada pelos bytes.
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/cert@0.1.0
  - @sinete/nfe@0.1.0
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
  - @sinete/da@0.1.0
  - @sinete/mdfe@0.1.0
  - @sinete/nfse@0.1.0
