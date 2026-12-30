# sinete

## 0.10.2

### Patch Changes

- 6a136f7: `rotuloDoCaminho` da NF-e nomeia todos os campos de texto conferidos na entrada. Faltavam o pedido de compra e o item dele, a informação adicional do produto, os volumes, a fatura e a duplicata, a descrição do pagamento, o endereço do transportador, o país, o processo da Suframa, o texto das observações e o grupo de compra. O erro num deles saía só com o grupo (`Item 1` em vez de `Item 1, Pedido de compra`), e quem preencheu a nota não sabia o que corrigir.
- Updated dependencies [9adb2b4]
- Updated dependencies [6a136f7]
  - @sinete/validators@0.3.2
  - @sinete/nfe@0.7.2

## 0.10.1

### Patch Changes

- 5a17729: **NT 2025.002 v1.62 e NT 2026.011 v1.01, de 24/12/2026.** Nenhuma alíquota calculada muda.
  
  - **Alíquotas de 2026 até 28/02/2027.** A NT as aceita junto com as de 2027. `virada.recusasPelaNt` deixa de prever 1026, 1036 e 1037 para o `'2026'` e o `'misto'` na nota emitida até essa data, e o emissor deixa de avisar no log. Na emissão a partir de 01/03/2027, a previsão continua.
  - **Operação de dezembro emitida em janeiro ou fevereiro.** A montagem a recusava em todos os regimes menos o `'2026'`. Agora ela sai com as alíquotas de 2026 em qualquer regime.
  - **Combustível.** A UB95a-20 (1246) e a UB100-10 (1258) só começam em produção em 01/03/2027. A homologação já as confere.
  - **Cancelamento de evento.** `cancelarEvento` aceita o 110300 (P23-10).
  - **Catálogo.** As rejeições saem das versões novas das duas NT. As dicas da 1026, da 1036 e da 1037 trazem as datas da v1.62, e a 1361 fala em março de 2027.
- 5a17729: **Venda à União em janeiro e fevereiro de 2027 (`tpEnteGov` 1): a CBS sai 10,4%, e não 10,5%.** A NT 2025.002 v1.62 (24/12/2026) só pede a soma da CBS com o IBS na alíquota da CBS para a nota emitida a partir de 01/03/2027 (UB56-20, exceção 6). Pelo texto dela, a nota que a 0.10.0 monta no regime padrão e no `'2027'` seria recusada com 1037. Agora cada tributo sai com a própria alíquota até 28/02/2027: CBS de 10,4% e IBS de 0,05% e 0,05%, com o redutor de 39,7%.
  
  - Quem passou a usar `'misto'` nessa venda pode voltar ao padrão, com `pRedutor` `'39.7'`.
  - **Vale o dia da emissão, como na NT,** e não o do fato gerador. `calcular` lê o dia em `tempo.emissao`, e `calcularEm` ganhou a opção `emissao`. A devolução e as outras notas que seguem a de origem repetem as alíquotas dela, pelo mês de emissão que está na chave referenciada. Uma nota só para vendas emitidas antes e depois de 01/03/2027 é recusada com `combinacao_invalida`: separe em duas.
  - Estado, Distrito Federal, Município, consórcio público e Comitê Gestor não mudam.
- Updated dependencies [5a17729]
- Updated dependencies [5a17729]
  - @sinete/ibs-cbs@0.3.1
  - @sinete/nfe@0.7.1
  - @sinete/emissor@0.4.1
  - @sinete/rejeicoes@0.5.1

## 0.10.0

Se você emite NFC-e com IBS e CBS ou vende a governo, atualize o sinete até 31/12/2026. Em 01/01/2027, a 0.9.1 deixa de atender esses dois casos. Na NFC-e com valor de IBS ou CBS, nenhum pagamento fecha, exceto o posterior (`tPag` 91), e a recusa prevista é `865` ou `869`. Na venda a governo, o sinete não monta a nota quando calcula os tributos. Na NF-e com IBS e CBS, a 0.9.1 soma os dois tributos ao total já em janeiro, antes de a cobrança começar.

A faixa `^0.9.1` não alcança a 0.10. Mude para `^0.10.0`. Atualize juntos todos os processos que usam o mesmo banco de notas antes de voltar a emitir.

Antes de atualizar, confira estes quatro pontos.

- Se você imprime NFC-e ou MDF-e sem internet, mude a condição de impressão para `podeImprimir`. O código antigo compila sem erro.
- No Simples Nacional, a montagem passa a exigir `st.vICMSDeducaoST` quando o sinete calcula a substituição tributária.
- No CST `15`, a retenção saía três vezes maior em 12 códigos ANP. Reveja as notas já autorizadas.
- Em janeiro e fevereiro de 2027, IBS e CBS aparecem na nota e ficam fora do total. Você pode trocar o regime em `regimeDaVirada`.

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
- b2b3d36: **Mudança que quebra a montagem de notas do Simples Nacional com ICMS-ST.** O cálculo da retenção passa a exigir a dedução do ICMS da operação própria. Isso vale para os CSOSN `201`, `202` e `203` e para o `900` com substituição tributária e sem ICMS próprio. Se você não informar `st.vICMSDeducaoST` nem `st.vICMSST`, a montagem recusa a nota com `campo_obrigatorio`.
  
  ```diff
  -st: { modBCST: '4', pMVAST: '40', pICMSST: '18' }
  +st: { modBCST: '4', pMVAST: '40', pICMSST: '18', vICMSDeducaoST: '2.70' }
  ```
  
  - **Por quê**. Ao calcular a retenção, o sinete não abatia o ICMS da operação própria conforme exige a Resolução CGSN 140/2018, art. 28, §§ 2º e 3º. Num item de 15,00, `vICMSST` saía 3,78 em vez de 1,08 e `vNF` saía 18,78 em vez de 16,08.
  - **Quem é afetado**. Se você é optante do Simples e deixou o sinete calcular a retenção sem informar `vICMSDeducaoST`, reveja as notas já emitidas. O problema afeta qualquer finalidade, da 0.1.0 à 0.9.1. Pelo texto das regras, a SEFAZ não confere esse valor, e a nota pode ter sido autorizada com a retenção errada.
  - **O que informar**. Em `st.vICMSDeducaoST`, informe o valor que resulta da aplicação da alíquota interna ou interestadual sobre o valor da operação própria. Use `'0'` se não houver o que abater. O campo já funciona na 0.9.1 e permite contornar o problema antes de atualizar.
  - **Quem já calcula a retenção**. Informe `st.vICMSST`. Sem a dedução, esse campo deixa de gerar `valor_divergente`.
- 883424a: **A retenção do ICMS monofásico (CST `15`) saía três vezes maior.** `montarNfe` calculava `vICMSMonoReten` multiplicando a quantidade pela alíquota ad rem, sem aplicar o fator 0,3333. A regra `N41-20` da NT 2023.001 v1.60 exige esse fator em 12 códigos ANP: `420102004`, `420102005`, `420105001`, `820101003`, `820101011`, `820101012`, `820101013`, `820101026`, `820101027`, `820101032`, `820101033` e `820101034`.
  
  No exemplo oficial da NT, a retenção de 52,26 saía 156,80. O valor a mais entrava também no `vNF`. Com a correção, a retenção e o total dessas notas diminuem. Se você calcula o boleto ou a fatura fora do sinete, ajuste o valor cobrado.
  
  - **Quem é afetado**. Você emitiu NF-e com CST `15` num desses códigos sem informar `vICMSMonoReten`, em qualquer versão desde a 0.1.0.
  - **Na nota normal (`finNFe` 1)**, a regra é obrigatória em produção desde 30/10/2023 (14/07/2025 nos códigos `820101xxx`). A SEFAZ recusa a nota com `964`.
  - **Nas notas complementar, de ajuste, de devolução, de crédito e de débito (`finNFe` 2 a 6)**, a regra não se aplica. Pelo texto da NT, nenhuma outra regra acusa o valor incorreto. Reveja as notas já autorizadas nesses cinco casos. A retenção e o total podem estar errados. Consulte a contabilidade para saber como corrigir, pois a correção depende do caso e da legislação do estado.
  - **Sem atualizar**, informe `vICMSMonoReten` já com o fator 0,3333 aplicado. O valor informado prevalece sobre o cálculo.
- b2b3d36: **Informe o `vBC` na venda a consumidor final com IPI e na importação: sem ele, o valor sai errado.** O cálculo não mudou nesta versão, e a 0.9.1 tem o mesmo problema. A montagem não avisa, e não achamos regra da SEFAZ que confira a base.
  
  - **Venda a consumidor final com IPI:** a base do ICMS soma o IPI (LC 87/1996, art. 13, § 2º). Num item de 15,00 com IPI de 1,50, informe `icms.vBC` 16,50. Sem ele sai 15,00, e o `vICMS` fica menor.
  - **Importação:** a base do IPI soma o II (Decreto 7.212/2010, art. 190, I, "a"), e a do ICMS soma II, IPI, IOF, PIS e Cofins da importação, os outros tributos e despesas aduaneiras e o próprio ICMS (LC 87/1996, art. 13, V). Informe `ipi.vBC` e `icms.vBC`. Sem o `ipi.vBC`, o `vIPI` e o `vNF` saem menores.
  - **Se IBS e CBS entram na base do ICMS,** o `vBC` informado já tem de trazê-los. `ibsCbsNaBaseDoIcms: true` não os soma a ele.
  - Na devolução com ST por MVA e IPI em `impostoDevol`, informe o `st.vBCST` da nota de origem: sem ele, o `vBCST`, o `vICMSST` e o `vNF` saem menores.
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
- 066bfc9: Aviso `cobranca_difere_do_total` na nota em que IBS, CBS e IS somam no total e a fatura ou as duplicatas não somam o `vNFTot`. O valor informado não muda, e a nota não é recusada: nenhuma regra da SEFAZ liga os dois, e a diferença pode ser entrada, cobrança parcial ou retenção. O aviso vem com `itens` vazio, porque é da nota inteira.
  
  O aviso `icms_st_menor_com_ibs_cbs` passa a comparar o ICMS e o FCP da substituição tributária em separado, e só nos itens em que IBS e CBS entraram na base do ICMS próprio.
- c528f04: Aviso `icms_st_menor_com_ibs_cbs` na nota com `ibsCbsNaBaseDoIcms: true` e substituição tributária calculada pelo sinete. O ICMS próprio aumenta, a base da ST não, e a retenção sai menor. A nota não é recusada, e o valor não muda. Para mudar a retenção, informe `vBCST` ou `vICMSDeducaoST` (no FCP, `vBCFCPST`). Para confirmar a calculada, repita-a em `vICMSST` (e em `vFCPST`), e o aviso não vem.
  
  A repetição do cálculo entre a base do ICMS e a de IBS e CBS para quando o arredondamento alterna entre dois valores.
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
- fd40b6e: `montarNfe` confere mais regras da NT 2025.002 antes do envio, na nota com IBS e CBS: a nota anterior da compra governamental (`refDFeAnt`, rejeições 1195 a 1215), a data de previsão de entrega (1154 a 1157), a inscrição do emitente na Suframa e a subapuração do IBS fora da área (1185 e 1166) e o `nItem` na nota de débito 03 (1039). Antes, a chave em `refDFeAnt` não era nem lida.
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
- fcbf9a2: `@sinete/da`: `daEvento` ganha a opção `nomeMunicipio`, a mesma do `danfse`. No encerramento do MDF-e (110112), o `evEncMDFe` só traz o código IBGE do município (`cMun`); com a opção, o documento mostra o nome que ela devolve em "MUNICÍPIO DO ENCERRAMENTO". Sem a opção, ou quando ela devolve `undefined`, a linha continua com o código IBGE, como antes.
- ae4b5f0: `medirTexto` e `lerImagem` na raiz do `@sinete/da`, para quem monta um `Documento` próprio e o desenha com `gerarPdf`, `gerarHtml` e `gerarSvg`. O `OpTexto` pede a largura do texto nas fontes padrão do PDF, e o pacote não a oferecia.
- dea88cd: NF-e em formulário de segurança (FS-DA) e DANFE de contingência conforme o Ajuste SINIEF 07/05, cláusula décima primeira.
  
  - O DANFE com `tpEmis` 2, 4 e 5, em retrato, paisagem, Simplificado, Etiqueta e Tipo 2, imprime o motivo e o início da contingência e, enquanto a autorização está por vir, a frase obrigatória da forma de emissão. **O PDF dessas notas muda.** As outras formas de emissão saem iguais.
  - `prazoContingencia` do `@sinete/nfe`: 168 horas da emissão para transmitir a nota com EPEC ou em formulário de segurança.
  - Guia com o fluxo do FS-DA.
- 275e6fa: DANFE pela NT 2026.010 v1.10 e DANFE NFC-e pelo Manual 6.1.
  
  - Preço unitário, total do item, frete, seguro, outras despesas, desconto e totais saem com IBS, CBS e IS incluídos, no retrato, na paisagem, no Simplificado e na NFC-e. Vale para a nota em que `vNFTot` menos `vNF` é a soma dos tributos dos itens, o que acontece a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`. Nas outras, os itens continuam como no XML.
  - O total da nota é o `vNFTot`, quando informado.
  - Na NFC-e, as linhas "(+) CBS", "(+) IBS" e "(+) IS" deram lugar ao bloco "TRIBUTOS MERAMENTE INFORMATIVOS", depois das formas de pagamento.
  - No item, a monofasia sai com os campos do grupo dela, e a alíquota por unidade de medida (monofasia e IS) sai com a quantidade e sem "%".
- 8c8f83a: DANFSe Especial v1.0 (NT SE/CGNFS-e 008/2026 v1.03.01, seção 3 e Anexo II): `danfse` gera o modelo próprio quando o código de tributação nacional é do item 99, com os blocos de imóveis, bens móveis e condomínios e sem o bloco do ISSQN. Antes essas notas saíam no DANFSe Padrão. As listas mostram até 5 registros (10 nos bens móveis) e "(...)" quando há mais.
- abf5da5: DANFSe v2.1, pela NT SE/CGNFS-e 008/2026 v1.03.01 (15/12/2026). Vale para toda NFS-e, do leiaute 1.01 ou do 1.02, porque a NT não dá data de transição.
  
  - Bloco "Simples Nacional" para o prestador optante. Os valores saem com traço: nenhum XSD publicado traz esses campos ainda.
  - Nas informações complementares, só o texto livre do contribuinte é abreviado quando falta espaço. Obra e imóvel saem com o rótulo de cada dado (código da obra, CIB, CEP).
  - Sem o grupo IBS/CBS na DPS, "Valor Líquido da NFS-e + IBS/CBS" repete o valor líquido, em vez de sair com traço.
  - Rótulos novos: "Total de Ajustes (Deduções/Reduções)", "Ajustes da Base de Cálculo", "Base de Cálculo Após Ajustes" e "Alíquota no Simples Nacional".
- dcd89b8: `montarNfe` lê o dia do fato gerador no fuso do `dhEmi`, o da UF do emitente, para as alíquotas de IBS e CBS, as regras da NT e o total da nota.
  
  Antes, o cálculo usava o dia de Brasília. Uma nota do Amazonas emitida às 23h30 de 31/12/2026 saía com a CBS de 10,40% de 2027 e com os tributos no total. Agora sai com 0,90% e sem eles, como o documento datado de 2026. Muda só a última hora do dia, ou as duas últimas no Acre, de quem emite fora do horário de Brasília.
  
  A NT não diz em que fuso a SEFAZ lê a data. O sinete segue a data escrita no documento. **Quem tem calculadora própria** precisa ler o dia no fuso de `PedidoIbsCbsNota.deslocamentoMin`, que é novo: o total da nota segue esse dia. O `deslocamentoMin` da `calculadoraIbsCbs` só vale para o pedido que não traz o fuso, e deixa de mudar o cálculo da nota do `montarNfe`.
- 07db888: `montarNfe` recusa a venda interestadual a consumidor final não contribuinte sem o DIFAL (`icmsUfDest`), rejeição 694, e a IE do emitente `ISENTO`, rejeição 554. Antes, as duas notas eram montadas e a SEFAZ as rejeitava. As exceções da regra continuam passando: Simples Nacional, remessa e retorno, CST 40 e 41, combustível derivado de petróleo, entrega na UF do emitente e as demais do ADR 0012.
  
  A chave de `gCompraGov.refDFeAnt` e do `gPagAntecipado` do cabeçalho aceita espaços e pontuação, como a de `referenciadas`, e vai limpa para o XML.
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
- e2a23a2: Solicitação de apropriação de crédito presumido do IBS e da CBS por evento (211110, NT 2026.011 v1.00).
  
  - `solicitarCreditoPresumido` do `ClienteNfe` monta, assina e envia o evento à SVRS, para qualquer UF. Leva a chave da nota, quem solicita e, por item, o código, a base e os percentuais. Os valores são calculados.
  - Antes de assinar, recusa NFC-e, item repetido e número fora do formato. Com `dataset`, confere cada código com a tabela `cCredPres`: se existe, se é de evento e quais tributos exige ou veda.
  - O padrão do `cOrgao` é a UF de quem solicita, e `cOrgao` no pedido o troca. A NT não diz qual é o código, e nada foi conferido na SEFAZ.
  - Fica de fora a declaração de pagamento ao fornecedor (`xDecPag`), que a NT traz para 05/04/2027 e o XSD publicado ainda não tem.
  - `@sinete/schemas/nfe/evento-credito-presumido/PL_010d`, com o schema oficial.
  - O simulador registra o evento e aplica 491, 574, 575, 1347, 1358 e 1359. Não confere a tabela `cCredPres`.
- a18c71a: EPEC da NF-e (evento 110140, NT 2014.001 v1.41).
  
  - `montarEpec` monta e valida o evento a partir da NF-e já assinada com `contingencia.tpEmis: '4'`, com a chave e os dados dela. `assinarEpec` devolve a string final.
  - Antes de assinar, recusa o que a NT recusa e dá para saber pelo documento: Paraná e Paraíba (121), série (266), emissão posterior ao evento ou há mais de um dia (577 e 228), destinatário por `idEstrangeiro` em operação interestadual (721), `tpEmis` diferente de 4 (484) e emitente sem inscrição estadual.
  - `registrarEpec` do `ClienteNfe` envia o EPEC assinado ao Ambiente Nacional. A recusa por bloqueio do emitente (142) traz as chaves sem nota em `pendentes`, e `prazoConciliacaoEpec` calcula as 168 horas da nota.
  - A consulta de uma chave que só tem o EPEC (124) continua `recusado` e agora traz o evento em `eventos`. `recuperarEventoRegistrado` o encontra, e `resolverEnvioSemResposta` responde `reenviar`, em vez de `indefinida`.
  - Dicas para 124, 142, 467, 468, 691 e 692.
  - `@sinete/schemas/nfe/evento-epec/PL_010d`, com o schema oficial do evento e o `chNFePend` do retorno.
- a294ab4: Imobilização de item (211130) e cancelamento de evento (110001) da NT 2026.011 v1.00.
  
  - `informarImobilizacao` do `ClienteNfe` informa que itens comprados passaram ao ativo imobilizado, com o IBS, a CBS e a quantidade.
  - `cancelarEvento` cancela esse evento e os outros da reforma que a NT deixa cancelar na SVRS, com o número e o protocolo do original.
  - `aoAssinar`, nos três eventos da reforma, recebe o evento assinado antes do envio, para guardar.
  - `solicitarCreditoPresumido` com `dataset` recusa o código que não estava em vigor para nenhum dos dois tributos.
  - O padrão do `cOrgao` é a UF de quem assina, e `cOrgao` no pedido o troca. A NT não diz qual é o código, e nada foi conferido na SEFAZ.
  - `@sinete/schemas/nfe/evento-imobilizacao/PL_010d` e `@sinete/schemas/nfe/evento-cancelamento-evento/PL_010d`, com os schemas oficiais.
  - O simulador registra os dois e aplica 459, 460, 491, 573, 575, 1113 e 1178.
- c9dac89: Previsão de entrega (112150) e aceite da nota de crédito (211128) da NT 2026.011 v1.00.
  
  - `atualizarPrevisaoEntrega` do `ClienteNfe` muda a data de previsão de entrega de uma nota autorizada.
  - `responderNotaCredito` diz se o destinatário concorda com o débito que uma nota de crédito lançou na apuração dele.
  - `@sinete/schemas/nfe/evento-previsao-entrega/PL_010d` e `@sinete/schemas/nfe/evento-aceite-nota-credito/PL_010d`, com os schemas oficiais.
  - A documentação de `aoAssinar` diz que cada reenvio assina outro evento, e que o anterior não se descarta.
  - O simulador registra os dois e aplica 491, 573, 574, 575, 1154, 1155 e 1353.
- 1882d8a: Mais quatro eventos da NT 2026.011 v1.00 no `ClienteNfe`, com valores por item:
  
  - `informarImportacaoNaoIsenta` (112120), importação em área incentivada que não virou isenção.
  - `informarFornecimentoNaoRealizado` (112140), fornecimento pago antes e não realizado.
  - `solicitarCreditoCombustivel` (211140), combustível consumido por empresa da cadeia.
  - `solicitarCreditoAtividade` (211150), crédito que depende da atividade de quem compra.
  
  O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos e aplica 491, 574, 575 e 1357.
  
  Quem implementa a interface `ClienteNfe` à mão, em teste por exemplo, precisa acrescentar os métodos novos desta versão: estes quatro e `registrarEpec`, `solicitarCreditoPresumido`, `informarImobilizacao`, `atualizarPrevisaoEntrega`, `responderNotaCredito`, `informarPerdaDoFornecedor`, `informarPerdaDoAdquirente`, `responderTransferenciaSucessao` e `cancelarEvento`.
- 3786f63: `montarNfe` recusa antes do envio o item que a SEFAZ recusaria pelos grupos dele: sem ICMS e sem ISSQN (1002), com tributos devolvidos fora da devolução (354) e com ICMS previsto fora do pagamento antecipado (1280) ou sem ele, a partir de 01/03/2027 em produção (1281). Antes, o item só com IBS e CBS era montado e voltava rejeitado.
- 55fe3cd: Opção `ibsCbsNaBaseDoIcms` na montagem da NF-e e da NFC-e: diz se o IBS e a CBS entram na base do ICMS que o sinete calcula, na nota em que os dois somam no total. A regra é de cada estado, e a escolha é de quem emite.
  
  **O que muda para quem integra:** o cálculo padrão continua sem IBS e CBS. A partir de quando eles somam no total, a nota montada sem a opção traz o aviso `icms_sem_ibs_cbs` em `avisos`, campo novo de `NfeMontada`, e o emissor o registra no log. Para resolver, informe `true` ou `false` na `montagem` de cada emitente. A nota não é recusada.
  
  Com `true`, a redução de base, o diferimento e o FCP da operação própria partem da nova base. Ficam fora o `vBC` informado, a substituição tributária, o DIFAL, a partilha, o Simples Nacional, o ICMS monofásico e o Imposto Seletivo.
- e9ff599: Grupos novos do IBS e da CBS na NT 2025.002 v1.61, no cálculo e na conferência.
  
  - `@sinete/nfe`: `ibsCbs.classificacao` aceita `gRedBC` (bem de capital usado), `gALCZFMCBS` (CBS zero na Zona Franca de Manaus e nas áreas de livre comércio), `indTransicao408` (transição do art. 408) e `gEstornoCred` com `dPerda` (perda em estoque). Antes, só o grupo `IBSCBS` pronto levava esses campos.
  - `@sinete/ibs-cbs/calcular`: `reducaoDaBase`, `areaIncentivada`, `transicaoArt408`, `estornoDeCredito.dPerda`, `creditoPresumido.declaracaoDePagamento` e `creditoPresumido.emitenteNaSuframa`. O texto da declaração está em `DECLARACAO_DE_PAGAMENTO`.
  - `@sinete/ibs-cbs/validar`: regras UB16a a UB16c, UB56a, UB66a, UB66c, UB66e, UB118a e UB122a, cada uma a partir da data dela.
  - Quem implementa uma calculadora própria recebe os campos novos em `PedidoIbsCbsItem`, e o município do destinatário em `PedidoIbsCbsNota.munDestinatario`, e precisa aplicá-los.
- c2311d1: Crédito presumido do IBS e da CBS na classificação do item: `ibsCbs.classificacao.gCredPresOper` leva o código (`cCredPres`), a base e os percentuais, a condição suspensiva e a declaração de pagamento ao fornecedor. O sinete calcula os valores, deduz do IBS do item o que a tabela do governo manda deduzir e confere o grupo. Antes, só o grupo `IBSCBS` pronto levava o crédito. Sem o campo, a nota sai como antes.
  
  Avisos novos: `credito_presumido_a_conferir` (devolução com crédito presumido e compra de bem usado com o crédito fora da condição suspensiva) e `icms_com_ibs_deduzido` (com `ibsCbsNaBaseDoIcms: true`, a base do ICMS leva o IBS já deduzido). São casos que nenhuma regra publicada resolve, e o valor não muda.
  
  O `cCredPres` sozinho continua recusado com `ibscbs_nao_suportado`, e a mensagem aponta o campo novo. Quem implementa uma calculadora própria recebe `gCredPresOper` em `PedidoIbsCbsItem` e precisa aplicá-lo.
- 2cfaae4: Diferimento do IBS e da CBS na classificação do item: `ibsCbs.classificacao.gDif` leva o percentual de cada tributo (`pDifUF`, `pDifMun` e `pDifCBS`), nas CST 510 e 515. Antes, só o grupo `IBSCBS` pronto permitia um percentual diferente do da tabela do governo. Sem o campo, a nota sai como antes.
  
  Aviso novo `icms_com_ibs_cbs_diferido`: com `ibsCbsNaBaseDoIcms: true`, a base do ICMS calculada leva o IBS e a CBS já sem o valor diferido, e não há fonte que diga se ele também entra. O valor não muda.
  
  Quem implementa uma calculadora própria recebe `gDif` em `PedidoIbsCbsItem` e precisa aplicá-lo.
- ed36047: Acre e Bahia desligaram a inutilização em 11/11/2026 (NT 2023.002 v1.02). A partir dessa data, `inutilizar()` nessas UFs lança `servico_nao_oferecido` antes de enviar, em vez de receber 998 ou HTTP 404. `inutilizacaoEncerrada(uf, ambiente)`, do `@sinete/transport`, traz a data e a fonte.
  
  Em São Paulo o pedido continua sendo enviado, e quem responde é a SEFAZ. A obrigação de inutilizar acabou em 01/11/2026 (Ajustes SINIEF 38/2026 e 40/2026), e a SEFAZ-SP orienta seguir com o número seguinte, sem pedido. A nota técnica marca o fim do serviço para 11/11/2026, mas a [SEFAZ-SP](https://portal.fazenda.sp.gov.br/servicos/nfe) avisa que ele segue disponível até março de 2027.
- a9170b9: `montarNfe` passa a conferir as regras que a SEFAZ liga em 22/03/2027 (22/02 em homologação) nos grupos novos do leiaute: segundo documento do emitente e do destinatário, contranota de produtor rural, número da DPI, nota de perda em estoque e pagamento antecipado no item. Antes dessas datas, nada muda.
- 54d4bc6: MDF-e: alteração do pagamento do serviço de transporte (evento 110118).
  
  - `cliente.alterarPagamentoServico({ chave, nProt, nSeqEvento, pagamento })` confere, monta, assina e registra o pagamento de um contratante, com as mesmas regras do grupo no MDF-e.
  - O simulador ganhou o 110118 com as regras K01 a K14 do MOC (636, 222, 218, 749 e as do pagamento).
  
  O passo a passo está em `docs/guia/como-fazer/mdfe-confirmacao-e-pagamento.md`.
- 256f565: MDF-e: confirmação do serviço de transporte pelo contratante (evento 110117).
  
  - `cliente.confirmarServicoTransporte({ chave, nProt, nSeqEvento, contratante })` monta, assina com o certificado do contratante e registra.
  - `recuperarEventoRegistrado` aceita `nSeqEvento` e `autor`, para achar o evento certo quando o MDF-e tem vários do mesmo tipo.
  - O simulador ganhou o 110117 com as regras K01 a K05 do MOC (636, 222, 218, 747 e 748).
  
  O passo a passo está em `docs/guia/como-fazer/mdfe-confirmacao-e-pagamento.md`.
  
  Quem implementa a interface `ClienteMdfe` à mão, em teste por exemplo, precisa acrescentar `confirmarServicoTransporte` e `alterarPagamentoServico`.
- 249c723: Confere a mistura de etanol na gasolina (cClassTrib 620004 e 620005) contra a tabela oficial da IT 2025.004 v1.20: UB14-30 e UB14-50 (rejeições 1043 e 1059) já, e a quantidade da diferença (UB89a-10, UB94a-10, UB99a-10 e UB104a-10, rejeições 1226, 1243, 1256 e 1271) a partir de 22/02/2027 em homologação e 22/03/2027 em produção. Na NF-e, basta o item ter o grupo `comb` com `cProdANP` e `pBio`. `misturaObrigatoria(cProdANP, dia)` devolve o percentual obrigatório. Uma calculadora própria recebe `comb` no pedido.
- 3c981e2: Monofasia de combustíveis no IBS e na CBS (CST 620), que antes era recusada com `ibscbs_regime_nao_suportado`.
  
  - `@sinete/nfe`: `ibsCbs.classificacao.gIBSCBSMono` recebe bases, quantidades e alíquotas com os nomes do leiaute, e a montagem calcula os valores, os totais e a diferença de mistura de biocombustível. As alíquotas são sempre informadas, porque o sinete não as escolhe pelo produto, e saem em `aliquotasInformadas` com o `campo` novo. O `tributo` dela ganha o valor `IBS`, para a alíquota que não se divide entre UF e município. Quem implementa uma calculadora própria recebe o campo em `PedidoIbsCbsItem.gIBSCBSMono` e precisa devolver o grupo.
  - `@sinete/ibs-cbs/calcular`: `ItemClassificado.monofasia`, o grupo `gIBSCBSMono` no item, `gMono` nos totais e `formasDaMonofasia`. O item da CST 620 sem `monofasia` agora falha com `ibscbs_classificacao_invalida`. O diferimento (620003) segue com `ibscbs_regime_nao_suportado`.
  - `@sinete/ibs-cbs/validar`: regras UB13-39, UB85a a UB104 e W58-10 a W59d-10. Quem valida grupos prontos da CST 620 pode ver violações que antes não eram conferidas. Devolução e complemento só podem levar a CBS por percentual quando a nota de origem é anterior a 2027, e a data chega à calculadora em `PedidoIbsCbsNota.emissaoReferenciada`, tirada da chave referenciada. O `IBSCBSTot` pode vir sem `gIBS` e `gCBS`, como na nota só com itens monofásicos.
- 015b11b: Transferência de crédito, ajuste de competência e crédito presumido da Zona Franca na classificação do item.
  
  `classificacao` da NF-e aceita `gTransfCred` (CST 800), `gAjusteCompet` (811) e `gCredPresIBSZFM` (810), que antes só saíam pelo grupo pronto. Os valores são os que quem emite apurou, e o item não leva `vBC`. Uma calculadora própria recebe os três no pedido e precisa devolvê-los no grupo.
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
- f7da771: **`consultarDps` e `resolverEnvioSemResposta` aceitam `ausenciaConfirmada: true`.** Sem ela, qualquer 404 vale como "a DPS não gerou NFS-e", inclusive a página de erro de uma rota fora do ar. Isso basta para reenviar os mesmos bytes, porque a Sefin recusa a DPS que já gerou NFS-e, mas não para apagar a DPS nem para liberar o número. Com ela, o 404 só vale com o corpo vazio ou em JSON, e outro corpo lança `ErroRespostaInvalida`.
- 2ce6e71: NFS-e recebidas pela distribuição do ADN (Manual de Contribuintes das APIs do ADN v1.1, de 03/11/2026).
  
  - `cliente.distribuicaoDFe({ ultNSU }, { interessado })` devolve as NFS-e e os eventos em que o interessado é emitente, tomador ou intermediário. O interessado pode ser outro CNPJ da mesma base, sem procuração, ou outra inscrição, com procuração. Fim da fila é `autorizado` com `documentos` vazio, e os erros do manual (E2243 a E2247 entre eles) são `recusado`.
  - `sincronizarDistribuicao(cliente, { ultNSU, interessado, aoReceber })` percorre a fila com o cursor gravado por quem integra.
  - `cliente.distribuicaoEventos(chave)` lista todos os eventos de uma NFS-e, sem o tipo e a sequência que `consultarEventos` exige.
  - Documento que o sinete não sabe ler (tipo ou versão nova, arquivo que não abre, chave que não confere) vem com `tipo: 'outro'`, o NSU, o `motivo` e o conteúdo, sem derrubar o lote.
  
  Quem implementa a interface `ClienteNfse` à mão, em teste por exemplo, precisa acrescentar `distribuicaoDFe` e `distribuicaoEventos`.
  
  O passo a passo está em `docs/guia/como-fazer/nfse-recebidas.md`, com um exemplo que roda contra o simulador.
  
  Nada disso foi conferido no ambiente real. O manual não define o tamanho do lote, o limite de consumo nem a espera depois do fim da fila, e os nomes dos campos da resposta vêm de uma cópia do Swagger, porque o oficial exige certificado.
- 87648c4: Manifestação de quem não emitiu a NFS-e: confirmação e rejeição do prestador, do tomador e do intermediário (e202201, e202205, e203202, e203206, e204203 e e204207).
  
  - `cliente.manifestar({ chave, autor, papel, manifestacao, cMotivo, xMotivo })` monta, assina e registra. `montarPedidoManifestacao` só monta e valida.
  - A rejeição com o motivo 9 sem `xMotivo` é ocorrência antes do envio.
  - `TIPOS_EVENTO` ganhou os seis códigos.
  
  O passo a passo está em `docs/guia/como-fazer/nfse-manifestacao.md`, com um exemplo que roda contra o simulador.
  
  Quem implementa a interface `ClienteNfse` à mão, em teste por exemplo, precisa acrescentar `manifestar`.
  
  Nada foi conferido no ambiente real. O Anexo II diz que o ADN recebe esses eventos, e o manual da API da Sefin diz que ela os aceita. O sinete usa a rota da Sefin, a única documentada para contribuinte.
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
- 4260590: Perda no transporte e sucessão no `ClienteNfe` (NT 2026.011 v1.00):
  
  - `informarPerdaDoFornecedor` (112130) e `informarPerdaDoAdquirente` (211124), com os itens perdidos, roubados, furtados ou perecidos. **De 05/04/2027 em diante, a SEFAZ deve recusar os dois em produção (em homologação, desde 08/03/2027).** A NT 2026.011 v1.00 torna obrigatória a data da perda (`dPerda`, p. 14 e 28) e, no do fornecedor, a chave da nota de compra em cada estorno. O schema publicado ainda não tem esses campos, então o sinete não os envia. Os dois eventos vão pedir uma versão nova do sinete antes dessa data ([#269](https://github.com/sinete-dev/sinete/issues/269)).
  - `responderTransferenciaSucessao` (212110 e 212120), a resposta de uma sucessora à transferência de crédito de outra.
  
  O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos.
- f7da771: **A rejeição da NF-e diz se o lote já foi julgado.** `autorizar`, `consultarRecibo` e `aguardarRecibo` devolvem `loteProcessado: true` na recusa que veio no protocolo da nota. Sem o campo, a recusa é do pedido, e um lote recebido antes ainda pode estar na fila. O mesmo `cStat` (999, 215) sai nos dois casos.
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
- e3be80c: `montarNfe` confere os documentos referenciados contra a finalidade da nota antes do envio: mais de uma nota no cabeçalho (255), emitente ou UF diferente (269 e 678), modelo vedado (1003 e 679), referência no cabeçalho e no item ao mesmo tempo (1010) e referência onde não cabe (708, 1027, 1042 e 1130).
  
  **Devolução de várias notas com IBS e CBS:** informe a nota de cada item em `DFeReferenciado`, e não uma lista em `referenciadas`. A SEFAZ aceita um documento só no cabeçalho.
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
- d73e8b9: Catálogo de rejeições da NF-e e da NFC-e.
  
  - `regras[].campo`: o id do campo do leiaute que a regra confere (`C17` na regra `C17-20`). Regra de certificado, mensagem, lote, assinatura e evento fica sem ele, porque o id dela repete o de um campo com outro sentido (F03 no 213, B03 no 108, D03 no 402 e A07 no 282).
  - O 114 (SVC não ativada para a UF) entra no catálogo, com causa, correção e orientação.
  - A regra 1C03-10 passa do 935 para o 936, que é o código da mensagem dela na tabela 4.4.2 do MOC.
  - O 617, o 552 e, no MDF-e, o 709 (chave de acesso com CNPJ ou CPF inválido) passam de `cadastro` para `regra-negocio`.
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
- c8de048: NFS-e Nacional: módulo `nfse/1.02-20261208` (NT SE/CGNFS-e 009), com DPS, NFS-e, pedido de evento e evento, e a família de vigência `nfse/1.02`. A família `nfse` continua escolhendo o 1.01.
- 656075e: NF-e e NFC-e: módulo `nfe/PL_010i`, do pacote PL_010i_v1.03 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008).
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
- 35d0c9b: `aliquotaDaCbsMonofasica(combustivel, dia)`: a alíquota da CBS por litro ou quilo dos oito combustíveis das Portarias MF nº 3.074 e nº 3.543/2026, para o `adRemCBS` da nota. A tabela em vigor a partir de 01/03/2027 é a da segunda. A de janeiro e fevereiro vem com o adiamento da cobrança pelo STF em `observacao`. A montagem não usa a tabela sozinha: a alíquota continua informada por quem emite. O IBS não está nas portarias.
- 15483c4: A nota de débito 09 (retorno por recusa parcial) aceita CFOP de devolução, como manda a exceção 2 da I08-144. Antes, `montarNfe` e o simulador a recusavam com a 328. E a nota de crédito ou de débito com o tipo errado é recusada antes do envio: débito que não é de saída (1162), falta do tipo (1164 e 1009), tipo fora da finalidade dele (1163 e 1139) e crédito 02 antes de 2029 (1145).

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- a3b2944: A retomada avisa do número preso (`999-repetido`, `reenvio-recusado`) também quando o store não tem `registrarRecusa` e `recusaRecente`, ou com `recusaRepetida: false`, mesmo que o alerta comum da nota já tenha saído numa queda.
  
  - **Uma vez só por nota, sem migration.** A marca de que o aviso saiu fica no `xMotivo` da sequência de recusas do próprio documento, na tabela que o store já tem. O texto guardado passa a começar com `[avisado] `. Nenhum erro, desfecho, alerta ou log do pacote mostra esse prefixo, mas quem lê a tabela de recusas direto vai vê-lo.
  - **Store sem esses dois métodos:** a marca é do processo. Um job que sobe um processo novo a cada execução repete o aviso, no máximo uma vez por `intervaloDepoisDoAlertaMs` (1 hora), até a nota completar `idadeMaximaMs` (3 dias). Implemente os dois métodos para o aviso sair uma vez só.
  - **`recusaRepetida: false` desliga só a barreira do `emitir`.** A conta das rejeições que deixam o XML gravado continua, e com ela a retomada espaça as tentativas.
  - **A suíte de contrato confere** que `recusaRecente` devolve o `xMotivo` da última recusa, também quando ela só soma 1. O store do guia já fazia isso.
- 9ae4365: A chave de CT-e e de CT-e OS autorizado na SVC-SP (`tpEmis` 8) passa a ser aceita.
  
  - `@sinete/validators`: o `lerChaveAcesso` recusava o `tpEmis` 8 com `chave_tpemis_invalido` em qualquer modelo. Ele passa a valer nos modelos 57 e 67, e segue recusado nos outros.
  - `@sinete/mdfe`: o MDF-e que relaciona um CT-e desses monta, em vez de parar em `chave_invalida`.
- cfecf9d: A chave inválida no `gPagAntecipado` do cabeçalho, ou em `gCompraGov.refDFeAnt` na nota sem IBS e CBS, é recusada no caminho dela. Antes, a do `gPagAntecipado` com o dígito errado só era recusada pela SEFAZ. O item só com o ICMS previsto do pagamento antecipado não exige o DIFAL.
- 9462cdc: Compra governamental de 2027 na NF-e: a redistribuição do art. 473 da LC 214/2025 passa a ir na alíquota nominal, como pede a NT 2025.002 v1.61. Na compra da União, `pCBS` é a soma das alíquotas da CBS e do IBS, e `pIBSUF` e `pIBSMun` saem zerados. Na do Estado e do Distrito Federal, `pIBSUF` leva a soma do IBS, e na do Município, `pIBSMun`. Consórcio público e Comitê Gestor (`tpEnteGov` 5 e 6) deixam de ter redistribuição. Antes, só a alíquota efetiva era redistribuída, e a nota era recusada na montagem pela UB28-10, pela UB47-10 e pela UB66-10 (`ibscbs_regra_nt`).
  
  O `validar` segue a v1.61 na UB18-10, na UB37-10 e na UB56-20: a compra governamental tem a alíquota própria, e a regra não se aplica a nota complementar, a nota de crédito 01 nem a nota de débito 04 e 09. Na compra da União, uma classificação com percentual de redução diferente entre a CBS e o IBS (hoje só o 200025) é recusada com `ibscbs_classificacao_invalida` (`entrada_invalida`), porque a NT não diz como somar.
- 9c04c83: O DANFE e o cupom da NFC-e mostram o total certo quando só o Imposto Seletivo soma nele, o que ocorre de 01/01 a 28/02/2027 nos regimes que não cobram IBS e CBS. Os preços levam só o IS, e o cupom não diz mais que IBS e CBS estão incluídos no valor a pagar.
- e004bac: DANFE e DANFE NFC-e na nota em que IBS e CBS somam no total: o desconto sai como no XML sempre que a base do tributo não o abateu, e não só no fornecimento quase gratuito. A base é reconhecida com ou sem o ICMS, o FCP, a partilha do destino e o ISS, e com o II e o IS. Na dúvida, o desconto continua levando a parte dele do tributo. Nesses itens, o preço unitário de quantidade fracionada também sai certo.
- 001818f: O DANFE da internação da Zona Franca (`nDPI`) imprime preços e totais com IBS, CBS e IS incluídos, como nas outras notas de 2027. O Imposto de Importação, que fica fora do `vNF` e dentro do `vNFTot`, fazia a conta não fechar, e os valores saíam sem os tributos.
- 8d93b18: DANFE: Imposto Seletivo só por unidade de medida e a frase da NFC-e.
  
  - O `pIS` zero que o leiaute obriga no IS só por unidade de medida não conta como percentual: o item imprime a quantidade e o AD REM, sem "BC 0,00 0,00%", e o preço unitário de item fracionado sai certo.
  - Na NFC-e, "Já incluídos no valor a pagar" só sai quando `vNFTot` menos `vNF` é a soma dos tributos dos itens.
  - Tributo calculado sobre mais que o valor líquido do item (fornecimento quase gratuito tributado pelo valor cheio) vai todo no produto. Antes, um desconto de R$ 99,99 em R$ 100,00 podia sair impresso por mais de R$ 100 mil.
- 2aa87af: Documentação: nomes de API corrigidos nas páginas de erro (`respostas[id]`, `identidade`, `cadeia()`, `posicao`), estado do projeto nos README, que diziam que nada tinha ido à SEFAZ, prazos de cancelamento e cancelamento da NFC-e por substituição, e as versões das normas citadas. Nenhum comportamento muda.
  
  **ICMS que muda em 2027 e o sinete não calcula. Confira o seu cadastro:**
  
  - **Correntes de gasolina e de diesel:** entram na monofasia do ICMS em 01/03/2027 (Convênios ICMS 129/26 e 130/26).
  - **Faturamento direto de veículos:** percentuais novos da base do ICMS para as mercadorias do Anexo XXIV do Convênio ICMS 142/18 desde 01/01/2027 (Convênio ICMS 167/26).
- 0815149: Correções achadas ao seguir cada guia do zero, num projeto vazio.
  
  - Os guias passam a trazer o que faltava: o cliente da SVC a partir do PFX, os campos de `gEstornoCred`, um exemplo de mistura de biocombustível, o adaptador em SQLite e o que chega em `aoAlertar`. Também corrigem nomes errados (`fechar()`, `ocorrencias`, `procEvento`).
  - `@sinete/nfe`: o erro de UF ausente diz onde informá-la no emissor. A documentação de `responderTransferenciaSucessao` avisa que a numeração do evento é comum às sucessoras.
  - `@sinete/sefaz-sim`: no fim da fila, a distribuição da NFS-e devolve o `TipoConsulta` do acesso usado, e não sempre `InscricaoCertificado`.
- 63efd5d: Tabelas do IBS e da CBS no IT 2025.002 v1.71 (cClassTrib, 30/10/2026) e v1.70 (cCredPres), com a Calculadora offline da RFB V0074 (26/11/2026) no lugar da V0059.
  
  - Nove cClassTrib novos: 000006, 200055, 200056, 400003, 400004, 550026, 550027, 550028 e 550029.
  - Documentos em que o código pode ser usado: 410022, 410023, 410024 e 410025 passam a valer na NF-e. 200001 sai do CT-e OS, 550021 sai da Duimp, e 410028 e 410034 deixam de valer em qualquer documento. 410003, 410037 e 410999 entram na DIR, e 200012 e 200033 saem.
  - 410014 não permite mais `gCredPresOper`. Os `cCredPres` 01 e 03 não se apropriam mais pela nota, só por evento.
  - NFS-e: a troca de vínculos NBS x cClassTrib x indicador de operação que a V0059 marcava para 03/11/2026 passa para 07/12/2026. Entre 03/11 e 06/12/2026 valem os vínculos de antes. Dos vínculos novos, 3.084 só mudaram de data ou não mudaram, 112 saíram e 196 entraram (a maioria troca o indicador 020201 pelo 020202 na redução de 200045 e 200046).
  - Campos novos: `tpDoacao` no cClassTrib (se o `indDoacao` é vedado, obrigatório ou só da doação tributada), e `exigeDeclaracaoDePagamento` e `modelos` no `cCredPres`.
  - A Calculadora V0074 é distribuída com vigências antecipadas para teste. O dataset usa as datas legais, reconstruídas das migrações que a própria RFB publica.
- 22273c8: Tabela cClassTrib do IT 2025.002 v1.80, de 23/12/2026. A SEFAZ tem até 04/01/2027 para pô-la em produção.
  
  - **Nove códigos novos, que as versões anteriores recusam com `cclasstrib_inexistente`:** 200057, 200058 e 200059 (automóvel para pessoa com deficiência ou com transtorno do espectro autista), 410038 (incorporação ao ativo imobilizado), 410039 (extração de bem mineral), 550030 e 550031 (permanência temporária), 820010 (contranota da compra de produtor rural contribuinte) e 510002 (só Duimp). Os oito primeiros valem na NF-e, e nenhum na NFC-e.
  - **Documentos em que o código pode ser usado:** 550024 e 550025 passam a valer na NF-e, e 410029 na NFCom. Depois de 04/01/2027, 200015 sai da NFC-e, 200032 sai da DIR e 515001 sai da Duimp.
  - **Quem vende automóvel com o 200015 para pessoa com deficiência** passa a usar um dos códigos novos. O 200015 ficou só com os motoristas profissionais (LC 214/2025, art. 149, I). `porAtores` já filtra assim: depois de 04/01/2027, o ator 19 recebe os três códigos novos, e não o 200015. A devolução de uma venda anterior continua com o 200015 da nota de origem, também em `determinar`.
  - **Limite:** a Calculadora da RFB ainda não tem os nove códigos. O cálculo deles segue o de um código semelhante, da mesma CST, e o registro cita só o IT em `fontes`.
- 009ab9a: **Importação de quem emite sem IE pode levar ICMS.** A NT 2026.007 v1.12, publicada em 23/12/2026, abre a exceção na regra N01-10 para CFOP iniciado por 3. A montagem recusava essa nota com a 161 antes de assinar. Agora ela segue a data de cada ambiente: 11/01/2027 em homologação e 18/01/2027 em produção. Antes disso a ocorrência continua, porque a SEFAZ também recusa. O ICMS interestadual (`icmsUfDest`) segue vedado, menos na devolução e na nota de crédito de retorno.
- bcbf33e: O log do envio com lote recebido (`nfe.autorizacao` com `cStat` 103) traz o `nRec`, e o da consulta do recibo (`nfe.recibo`) traz a `chNFe`. Assim dá para registrar que a nota passou por recibo também quando ela sai autorizada, denegada ou recusada.
- 67f4bcc: `pagamentoOperacao` avisa no logger (`mdfe.campo_fora_do_evento`) quando recebe `indAltoDesemp`. O leiaute do evento 110116 não tem o campo, e o pacote o deixava de fora sem dizer.
- de57e53: MDF-e: o pagamento da operação (110116) compara as parcelas com a emissão do MDF-e, como manda a K13 do MOC, e não mais com o dia do evento.
  
  - O cliente recusava antes do envio uma parcela já vencida que a SEFAZ aceita. `pagamentoOperacao` aceita `dataEmissao`, e sem ela confere só o mês da chave.
  - O simulador segue a mesma regra, e responde 218 e 609 com o protocolo e a data do cancelamento ou do encerramento.
- 7d87b62: `NAO_IMPLEMENTADAS` diz a data das regras VB01-05, W60-05 e W60-10 (homologação em 29/03/2027 e produção em 26/04/2027) e as separa da VB01-10 e da VB01-20, que seguem como implementação futura na NT.
- 3cdc59d: Acertos na NT 2025.002 v1.61.
  
  - `validar` com `ignorarAtivacao: true` não cobra mais o grupo `IBSCBS` do MEI (UB12-10). O MEI não informa o grupo (NT 2026.005 v1.01, item 2.3).
  - `calcular` aceita `estornoDeCredito` com o cClassTrib 410029 na nota de débito de perda em estoque, com o campo novo `tpNFDebito: '07'` na operação (em `calcular` e em `paraClassificado`). A UB116-10 só o veda nessa nota a partir de 22/03/2027.
  - `montarNfe` recusa a nota de débito 03 e 08 (B25.1-30, rejeição 1289) também quando os itens trazem o grupo `IBSCBS` pronto. Antes, a regra só rodava com item classificado para a calculadora.
- 90527eb: NFC-e com IBS e CBS somados no total (a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`): pagamento, troco e `pagamentoIgualTotal` passam a usar o `vNFTot`, que soma IBS, CBS e IS (NT 2025.002 v1.61, YA03-10, YA03-20 e YA09-10). Com o `vNF`, a SEFAZ recusaria a nota com 865 ou 869. Antes disso os dois totais são iguais e nada muda. Na NF-e, só `pagamentoIgualTotal` muda.
- 6a60a61: - `@sinete/ibs-cbs`: a data da perda em estoque (`dPerda`) anterior a 2027 deixa de ser recusada no cálculo. Quem a recusa é a regra UB118a-30, só a partir da data dela (22/02/2027 em homologação e 22/03/2027 em produção).
  - `@sinete/rejeicoes`: `regras[].campo` aponta o dado que falta nas rejeições 864, 930, 932 e 1005.
  - `@sinete/nfe`: a documentação da calculadora própria lista os campos novos do pedido, que ela precisa aplicar.
- 8b03535: Documentação do preço a partir de 2027: `vUnCom` e `vProd` vão sem IBS, CBS e IS, que o montador soma no `vItem` e no `vNFTot` (NT 2026.008 v1.02): o IS desde 01/01/2027, e IBS e CBS desde 01/03/2027 no regime padrão da virada ou desde 01/01/2027 no regime `'2027'`. O guia traz um exemplo com números e avisa que o `vBC` do ICMS calculado pelo sinete não inclui IBS e CBS, embora os fiscos de São Paulo e do Paraná entendam que eles entram a partir de 2027. Quem precisa incluí-los usa a opção `ibsCbsNaBaseDoIcms`, também desta versão, na operação própria, ou informa o `vBC`, já reduzido, e o `vBCST`. A mensagem de `ibscbs_base_ausente` não fala mais em regra por publicar: a NT 2026.008 removeu a UB16-10. Nenhum cálculo muda.
- 7e846e2: `regras[].campo` aponta o dado que a regra acusa em mais 12 rejeições: 478, 525, 530, 559, 597, 599, 771, 806, 893, 946, 1110 e 1323. Na 806, por exemplo, é o CEST do item (`I05c`), e não o CST do ICMS que dispara a regra.
- 7b830b6: O catálogo do MDF-e passa a trazer as seis regras do Provedor de Assinatura e Autorização da NT 2024.002 v1.01: PAA01 (909), PAA02 (911), PAA03 (912), PAA04 (910), PAA05 (915) e PAA06 (914). A rejeição 915 ganha em `mensagens` o segundo texto oficial, "Emissão por PAA deve ser assinada pelo CNPJ do Provedor de Assinatura". A `mensagem` de cada código não muda.
- 883424a: O simulador recusa com 964 a NF-e normal em que a retenção do ICMS monofásico (CST 15) difere da conta, com o fator 0,3333 nos códigos ANP da regra (NT 2023.001 v1.60, N41-10 e N41-20). O 964 entra no catálogo de rejeições.
- c87a9b7: O erro `signer_indisponivel` cita a opção pelo nome certo, `binario`.
- 3ed7157: **Simples Nacional sem o regime regular: o grupo do IBS e da CBS só é cobrado a partir de 01/03/2027.** O `validar` do `@sinete/ibs-cbs` acusava a falta do grupo (UB12-10, rejeição 1115) desde 04/01/2027 para CRT 1 e 2. Essa data vinha do cronograma antigo da NT 2025.002, foi riscada na v1.51 e já estava superada: o Ato Conjunto RFB/CGIBS nº 7, de novembro, pôs a obrigação do Simples Nacional na NF-e em 01/03/2027. O Ato nº 27, de 22/12/2026, manteve a data e a restringiu a quem não optou pelo regime regular.
  
  - **Quem optou pelo regime regular** informa `tpRegimeIBSCBS: '1'`, e a falta do grupo é acusada desde 01/01/2027. O CRT não diz isso: sem o campo, a empresa é tratada como não optante.
  - **A rejeição da SEFAZ é outra coisa.** Na NT v1.61, a 1115 é implementação futura em produção, sem data. O ato não muda a NT, e a SEFAZ pode ligar a rejeição quando publicar uma data.
  - **A montagem continua sem acusar a falta.** O `montarNfe` e o emissor não chamam essa regra para o item sem `ibsCbs`. Só o `validar` chamado por você a confere.
  - **`Ativacao` ganhou `regimeRegular`,** opcional: diz se a data vale para quem optou pelo regime regular ou para quem não optou. A UB12-10 traz as duas no `REGRAS`, e o relatório a lista em `inativas` antes da data.
  - **As regras de alíquota são outras** (1026, 1036 e 1037). Elas olham o ano da emissão, e não a data da obrigação: quem informa o grupo em 2027 com a alíquota de 2026 pode ser recusado desde 01/01/2027.
  - Nada muda para o regime normal (CRT 3) nem para o MEI.
  
  **Atenção, Simples sem o regime regular e MEI: não use `classificacao` a partir de 01/03/2027.** O sinete ainda não olha o `CRT` para escolher os grupos. Com `classificacao`, a nota do CRT 1, do 2 e do MEI sai com a tributação comum: na alíquota geral, 10,5% da base a mais no `vNFTot` (10,4% de CBS, LC 214/2025, art. 347, e Resolução do Senado nº 61/2026, e 0,1% de IBS, art. 344). Nada avisa, e a SEFAZ pode autorizar. No `regimeDaVirada: '2027'`, isso começa em 01/01/2027.
  
  - **O que fazer:** no CRT 1 e no 2, informe o grupo pronto em `ibsCbs.grupo`, com o `gTribSN` (NT 2026.005, item 2.3). No MEI, não informe `ibsCbs`. Os exemplos estão no guia, em `como-fazer/ibs-cbs.md`, na seção do Simples Nacional.
  - **A versão seguinte resolve.**
- 09e4ea9: **Suba os pacotes juntos:** quem usa o `sinete` e também importa `@sinete/nfe` ou outro `@sinete/*` direto deve atualizar todos na mesma instalação. Com o `sinete` novo e o `@sinete/nfe` antigo, o projeto fica com duas cópias do `@sinete/nfe`, e a compilação falha porque o `DadosNfe` de uma não serve na outra.
- 4e9e651: Documentação da virada, depois de uma prova feita só com o guia. Nenhum comportamento muda.
  
  - **Página nova `como-fazer/atualizar-para-a-0-10.md`:** o que conferir ao sair da 0.9.1, com as datas e o que pode deixar de compilar.
  - **Seção nova "Venda a governo":** os campos de `gCompraGov`, o `pRedutor` por data e o que fazer com a 1037 em janeiro e fevereiro.
  - **Aviso ao Simples Nacional e ao MEI:** o que informar no lugar de `classificacao`, com exemplos.
  - Como fazer o simulador recusar com um código, para ensaiar a troca de regime.
  - A dica da rejeição 1037 cita também a alíquota de 2027.
- Updated dependencies [065f267]
- Updated dependencies [b2b3d36]
- Updated dependencies [883424a]
- Updated dependencies [b2b3d36]
- Updated dependencies [4a3c541]
- Updated dependencies [96b9197]
- Updated dependencies [066bfc9]
- Updated dependencies [a3b2944]
- Updated dependencies [c528f04]
- Updated dependencies [215a512]
- Updated dependencies [9ae4365]
- Updated dependencies [cfecf9d]
- Updated dependencies [9462cdc]
- Updated dependencies [fd40b6e]
- Updated dependencies [215a512]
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
- Updated dependencies [4584e28]
- Updated dependencies [f2d005c]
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
- Updated dependencies [7d87b62]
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
- Updated dependencies [914b594]
- Updated dependencies [421c947]
- Updated dependencies [90527eb]
- Updated dependencies [6a60a61]
- Updated dependencies [4260590]
- Updated dependencies [fe7c2e7]
- Updated dependencies [8b03535]
- Updated dependencies [f7da771]
- Updated dependencies [914b594]
- Updated dependencies [215a512]
- Updated dependencies [e3be80c]
- Updated dependencies [8e0d564]
- Updated dependencies [7e846e2]
- Updated dependencies [d73e8b9]
- Updated dependencies [7b830b6]
- Updated dependencies [883424a]
- Updated dependencies [aca09bb]
- Updated dependencies [e7512bd]
- Updated dependencies [c8de048]
- Updated dependencies [656075e]
- Updated dependencies [c87a9b7]
- Updated dependencies [3ed7157]
- Updated dependencies [e6c4749]
- Updated dependencies [09e4ea9]
- Updated dependencies [35d0c9b]
- Updated dependencies [4e9e651]
- Updated dependencies [15483c4]
- Updated dependencies [290b6c0]
  - @sinete/emissor@0.4.0
  - @sinete/nfe@0.7.0
  - @sinete/nfse@0.5.0
  - @sinete/ibs-cbs@0.3.0
  - @sinete/mdfe@0.7.0
  - @sinete/validators@0.3.1
  - @sinete/da@0.5.0
  - @sinete/core@0.4.0
  - @sinete/cert@0.3.1
  - @sinete/cli@0.2.5
  - @sinete/schemas@0.4.0
  - @sinete/transport@0.5.0
  - @sinete/ibs-cbs-dados@2026.12.1
  - @sinete/rejeicoes@0.5.0

## 0.9.1

### Patch Changes

- b3c40a5: CBS de 2027: 10,4% (alíquota de referência de 10,5% fixada pela Resolução do Senado Federal nº 61/2026, DOU de 11/12/2026, menos 0,1 ponto percentual, LC 214/2025, art. 347). Nota com fato gerador em 2027 deixa de ser recusada com `ibscbs_aliquota_desconhecida`. A CBS de 2028 continua desconhecida, porque a resolução só vale para o exercício de 2027.
  
  Compra governamental: o redutor de 2027 passa de 0 para 39,7% (mesma resolução, art. 2º, e LC 214/2025, arts. 370 e 472). O 0 vinha da Calculadora da RFB, sem data de fim, e agora vale só até 31/12/2026. A nota de 2027 informa `gCompraGov.pRedutor` 39,7, e 0 passa a dar `ibscbs_redutor_divergente`. Limitação desta versão: com as regras padrão, a NF-e de compra governamental de 2027 com `tpEnteGov` 1 a 4 ainda é recusada (`ibscbs_regra_nt`, regras UB28-10, UB47-10 e UB66-10), porque o motor põe a redistribuição do art. 473 na alíquota efetiva e a NT 2025.002 v1.61 passou a pedi-la na nominal. Sem redutor fixado (2028 em diante), o cálculo é recusado com `ibscbs_classificacao_invalida` (`dados_incompletos`), mesmo com alíquota informada.
  
  Quem emitia com a CBS informada (`comAliquotasInformadas`) pode tirar a sobreposição. O `@sinete/ibs-cbs` e o `@sinete/nfe` passam a exigir o `@sinete/ibs-cbs-dados` 2026.12.0 ou mais novo.
- Updated dependencies [b3c40a5]
  - @sinete/ibs-cbs@0.2.3
  - @sinete/ibs-cbs-dados@2026.12.0
  - @sinete/nfe@0.6.2

## 0.9.0

### Minor Changes

- a593cbc: Raízes públicas complementares no conjunto de confiança TLS: a Root YR da geração Y da Let's Encrypt, que o Node 22 e o Ubuntu 22.04 ainda não embarcam. Desde dezembro de 2026 o `www.nfe.fazenda.gov.br` (recepção de eventos do Ambiente Nacional, onde vai a manifestação do destinatário) manda a cadeia YR2 sem a assinatura cruzada pela ISRG Root X1, e todo envio para ele falhava com `cadeia_servidor_nao_confiavel`. O `@sinete/cert` ganha `raizesPublicasComplementares()`, `pemTlsRaizesPublicas()` e `pemConfiancaTls()`, e o transporte de Node, Bun e Deno, o helper `sinete-signer` e o `doctor` passam a somar essas raízes.

### Patch Changes

- Updated dependencies [a593cbc]
  - @sinete/cert@0.3.0
  - @sinete/transport@0.4.1
  - @sinete/cli@0.2.4
  - @sinete/emissor@0.3.6

## 0.8.0

### Minor Changes

- 97630b8: `@sinete/mdfe`: `resolverEnvioSemResposta` devolve `divergente` quando a consulta da chave gravada responde 216 ou 600. Antes devolvia `indefinida`.
  
  A SEFAZ procura o MDF-e consultado pelo emitente, série e número (MOC MDF-e 3.00b, Visão Geral, item 4.3.5, regra G04) e responde 216 quando o cMDF da chave difere do registrado (G05) e 600 quando outra parte da chave difere (G06). Nos dois casos o número já tem outro MDF-e e os bytes gravados nunca serão autorizados, a mesma situação da 539 no envio e do 561, 562 e 613 da NF-e. Com `indefinida`, o integrador mandava tentar de novo mais tarde e a retomada repetia a consulta sem chegar a um desfecho. A tabela `cStat` do MDF-e ganha a classe `outroMdfeNoNumero`. No `@sinete/emissor`, a retomada desse caso passa de `pendente` (`consulta-indefinida`) para `divergente`, com o `cStat` da consulta; o `chaveRegistrada` vem quando o `xMotivo` do 600 traz a chave.

### Patch Changes

- Updated dependencies [97630b8]
  - @sinete/mdfe@0.6.0
  - @sinete/emissor@0.3.5

## 0.7.0

### Minor Changes

- caeab1e: A mensagem real da SEFAZ não se perde mais:

  - `@sinete/nfe`: evento rejeitado (CC-e, cancelamento, manifestação) volta como rejeição com o `cStat` e o `xMotivo` da SEFAZ, mesmo quando o `retEvento` da rejeição não repete chave, tipo e sequência (a SEFAZ-MT faz isso). Antes virava `resposta_invalida` "retEvento de outro evento". A conferência continua valendo para o evento registrado.
  - `@sinete/nfe`: rejeição da consulta do recibo volta como rejeição antes de conferir o `nRec`, que pode vir vazio nela.
  - `@sinete/nfe`: a CC-e manda `descEvento` e `xCondUso` na forma sem acento do enum do schema e110110. A SEFAZ-MT rejeita com 402 qualquer caractere acentuado no evento; a forma sem acento vale em todas as UFs.
  - `@sinete/nfe` e `@sinete/mdfe`: a resposta fora do formato esperado (outro retorno, sem `cStat` no lugar, corpo que não é XML) leva no `ErroRespostaInvalida` o `cStat` e o `xMotivo` que vierem nela, na mensagem e nos `detalhes`.
  - `@sinete/transport`: `lerMotivoDaSefaz(corpo)` lê o primeiro `cStat` e o `xMotivo` de uma resposta em qualquer elemento e namespace, mesmo sem XML bem formado.
- 3a855bc: Subpath novo `@sinete/da/evento` (e `sinete/da/evento`) com `daEvento(xml, opcoes)`: o documento auxiliar de qualquer evento registrado, por uma chamada só. A raiz escolhe a família (`procEventoNFe` ou `procEventoMDFe`) e o `tpEvento` os campos. Na NF-e e na NFC-e: CC-e (110110, o mesmo documento do `dacce`), cancelamento (110111, com o protocolo de autorização e a justificativa) e cancelamento por substituição (110112, também com a chave da NFC-e substituta). No MDF-e: cancelamento (110111), encerramento (110112, com a data, a UF e o código IBGE do município) e inclusão de condutor (110114, com o nome e o CPF). As opções `nfe` e `mdfe`, opcionais, dão o emitente e a linha do documento. O evento precisa trazer o retorno de registro do mesmo pedido (cStat 135, 136 ou 155 na NF-e; 135, 134 ou 136 no MDF-e). Tipo sem documento auxiliar, evento não registrado e documento de outra chave ou da outra família lançam `ErroDa` com `evento_incompativel`; outra raiz, `documento_inesperado`. O `dacce` não muda: o DACCE sai byte a byte igual.
- 58a6c3d: Opção `antesDeConectar` no transporte de Node e Bun (`TransporteNodeOpcoes`, entrada `node`): um gancho síncrono chamado a cada conexão nova, dentro do `createConnection` do Agent do próprio transporte, depois da política e de toda a preparação assíncrona e imediatamente antes de abrir o socket. Se ele lançar, nada vai para a rede e o `enviar` rejeita com o mesmo valor lançado, sem reclassificação. Um socket reaproveitado do pool (`manterConexao: true`, o padrão) não chama o gancho. Com a identidade `helper` a criação lança `ErroDeConfiguracao`, e no Deno o `criarTransporte` lança `ErroNaoSuportado`, em vez de ignorar a opção. O transporte continua sem aceitar `https.Agent` de fora.

### Patch Changes

- Updated dependencies [3a855bc]
- Updated dependencies [58a6c3d]
  - @sinete/da@0.4.0
  - @sinete/transport@0.4.0
  - @sinete/emissor@0.3.4
  - @sinete/cli@0.2.3
  - @sinete/mdfe@0.5.1
  - @sinete/nfe@0.6.1
  - @sinete/nfse@0.4.1

## 0.6.0

### Minor Changes

- 40ed7f6: MDF-e transportado no modal aquaviário (`infMDFeTransp`). `DadosMdfeAquaviario` aceita `descarregamentos[].mdfe` (`MdfeTransportado`: chave, `indReentrega`, `unidadesTransporte` no tipo `TUnidadeTransp` do leiaute e `perigosos`), e o `tot` ganha `qMDFe` pela contagem. `CamposMdfe` passa a ter um parâmetro de tipo para o descarregamento (`CamposMdfe<D extends Descarregamento = Descarregamento>`, com `DescarregamentoAquaviario` no aquaviário); quem usa `CamposMdfe` sem parâmetro não muda. O município que só tem MDF-e transportado deixa de ser recusado pela F26 (616), como o texto oficial da 616 já previa.
  
  O montador confere F43 (647, só no aquaviário, inclusive para quem passa `mdfe` sem tipos em outro modal), F44 (648, carregamento ou descarregamento no AM ou no AP), F45 (649, chave de MDF-e com DV e modelo 58) e F45a (520, chave anterior a 6 meses, NT 2024.001), com `origem: 'entrada'` e o caminho `descarregamentos[i].mdfe[j]`. `rotuloDoCaminho` rotula esses caminhos como os da NF-e e do CT-e (`Documento 1 do descarregamento 1, Chave de acesso`).
  
  O simulador confere F45 (649), F45a (520), F46 (655, MDF-e referenciado que ele não autorizou), F48 (657, cancelado) e F49 (658, modal que não é o rodoviário). Um teste que referenciava uma chave inventada e esperava 100 passa a receber 655.
- 5961eaf: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6) sob as regras da NFC-e que a NT 2026.002 v1.11 estende a ela (homologação desde 01/07/2026, produção desde 03/08/2026). O `montarNfe` passa a recusar na entrada, com o caminho do campo, `origem: 'entrada'` e a rejeição na mensagem, o que antes só a SEFAZ recusava: `dhSaiEnt` (B10-10, 705), `tpNF` 0 (B11-10, 706), `idDest` diferente de 1 (B11a-10, 707), `finNFe` diferente de 1 (B25-20, 715), `indFinal` 0 (B25a-10, 716), `indPres` fora de 1, 4 e 5 (B25b-20, 717), nota referenciada (BA01-10, 708), `emitente.IEST` (C18-10, 718), destinatário ausente na entrega a domicílio (E01-20, 787), os grupos de item, transporte, cobrança, compra e cana que a NFC-e não tem, e duas regras novas para a NFC-e e a Tipo 2: local de retirada (F01-10, 669) e item fora do total, `indTot` 0 (I17b-10, 774).
  
  Os padrões mudam na Tipo 2: sem `indPres`, sai 1 (era 9, que a SEFAZ recusa com 717); sem `idDest`, sai 1 mesmo com o consumidor em outra UF (era 2, recusado com 707). Em homologação, a descrição do primeiro item da Tipo 2 é a literal da I04-10, como na NFC-e. O local de entrega (G01-10, 670) não é conferido: a NT o marca como implementação futura. A mensagem das regras da NFC-e na Tipo 2 começa por "NF-e com DANFE Simplificado Tipo 2" em vez de "NFC-e".
  
  O simulador recusa a NF-e Tipo 2 com 706, 707, 715, 716 e 717, como a NFC-e.
- d878b71: O simulador segue a NT 2026.007 v1.10 para a NF-e sem IE do emitente (contribuinte exclusivo do IBS/CBS): a C17-10 foi excluída e a 229 deixa de sair. A NF-e sem IE é autorizada quando o simulador faz o papel da SVRS, decidido pela UF configurada nos dados de endpoints do `@sinete/transport`, inclusive de outra UF (sem 410 no lote nem 226 na B02-10), e a consulta e os eventos do emitente dela respondem ali (a P08-10 deixa de recusar com 250 o `cOrgao` da UF da chave); a exceção vale só no endpoint normal da SVRS, e a NF-e sem IE em contingência pela SVC recebe 166; fora da SVRS ela é recusada com 166 (C17-11). A NFC-e sem IE é recusada com 156 (C17-42) até o fim de 2032, como no montador: só quando a data local do `dhEmi` e o instante do recebimento caem antes de 2033. A IE zerada passa de 229 para 209.

### Patch Changes

- 91b1979: Documentação embarcada: no Bun, com o servidor em TLS 1.3, a recusa do certificado de cliente vencido ou revogado chega como `conexao_recusada`, porque o Bun não entrega o alerta TLS (Node e Deno entregam e classificam como `certificado_expirado` ou `certificado_revogado`). As páginas de `conexao_recusada`, `certificado_expirado` e `certificado_revogado` registram a ressalva.
- cab3b84: Rejeição 942 da NF-e no catálogo: "IE do local de retirada não cadastrada", modelo 55, regra 5AF15-10 da NT 2026.007 v1.10 (seção 5.8, consulta ao CCC com `tpEmis` diferente de 3). O gerador ignorava o código por estar fora da faixa nova da NT (156 a 188); é o código que a SEFAZ já usava para a mesma situação, e a regra irmã da entrega (5BG15-10) já estava no catálogo como 171.
- Updated dependencies [91b1979]
- Updated dependencies [40ed7f6]
- Updated dependencies [5961eaf]
- Updated dependencies [cab3b84]
  - @sinete/emissor@0.3.3
  - @sinete/mdfe@0.5.0
  - @sinete/nfe@0.6.0
  - @sinete/rejeicoes@0.4.1
  - @sinete/nfse@0.4.0

## 0.5.0

### Minor Changes

- e695076: DANFE A4 (retrato e paisagem) no leiaute da NT 2026.010 v1.00: bloco "Total do IBS/CBS/IS" com CBS, IBS UF, IBS município, IS e os quatro valores da monofasia (em branco sem `gMono`), CRT e área do Tipo de Regime de Apuração no quadro do emitente, e cClassTrib, base, alíquota e valor de IBS, CBS e IS por item. O quadro provisório da NT 2025.002 sai, e com ele o `vNFTot` do A4. Simplificado, etiqueta, Tipo 2 e NFC-e não mudam.
- 2b724ae: MDF-e do modal aéreo. `DadosMdfe` passa a ser a união `DadosMdfeRodoviario | DadosMdfeAereo` (com `CamposMdfe` para os campos comuns): quem passa `rodoviario` continua compilando, mas quem lê `dados.rodoviario` de um `DadosMdfe` precisa estreitar para `DadosMdfeRodoviario`. O grupo `aereo` (nac, matr, nVoo, cAerEmb, cAerDes, dVoo) monta `modal` 2, e o CT-e ganha `entregaParcial` (corte de voo, `infEntregaParcial`). As regras do Anexo I que só valem no rodoviário (percurso F90, seguro F91 a F93, produto predominante F54/F55 e as do veículo) deixam de valer no aéreo; F23 (705) recusa o carregamento posterior fora do rodoviário e F34 (702) a entrega parcial fora do aéreo. Entrada sem modal ou com dois vira ocorrência (`campo_obrigatorio` em `rodoviario`, `combinacao_invalida` em `aereo`), não exceção. `rotuloDoCaminho` ganha os rótulos do aéreo, e `infMDFe.infModal` sozinho passa de "Transporte rodoviário" para "Modal".
  
  No `@sinete/sefaz-sim`, a recepção do MDF-e aplica F23 (705) e F34 (702).
- 61b48f6: MDF-e do modal aquaviário, o último dos quatro. `DadosMdfe` ganha o caso `DadosMdfeAquaviario`, com o grupo `aquaviario` (irin, tpEmb, cEmbar, xEmbar, nViag, cPrtEmb, cPrtDest, prtTrans, tpNav, `terminaisCarregamento` e `terminaisDescarregamento` até 5, `comboio` até 30, `unidadesCargaVazias`, `unidadesTransporteVazias` e o `MMSI` opcional da NT 2025.001), que monta `modal` 3. Como nos outros modais, as regras do rodoviário não se aplicam, F23 (705) e F34 (702) seguem o modal. Lista acima do limite do leiaute é `campo_invalido` no grupo. O MDF-e transportado (`infMDFeTransp`, F43 a F49) fica para a #57. `rotuloDoCaminho` ganha os rótulos de terminais, comboio e unidades vazias.
  
  No `@sinete/sefaz-sim`, a recepção do MDF-e aplica F43 (647) e F44 (648) ao MDF-e transportado (`infMDFeTransp`).
- ae8028e: MDF-e do modal ferroviário. `DadosMdfe` ganha o caso `DadosMdfeFerroviario`, com o grupo `ferroviario` (`trem` com xPref, dhTrem, xOri e xDest; `vagoes` com pesoBC, pesoR, tpVag, serie, nVag, nSeq e TU), que monta `modal` 4; `qVag` sai da contagem dos vagões e os pesos saem com três casas. Como no aéreo, as regras do Anexo I que só valem no rodoviário não se aplicam, F23 (705) recusa o carregamento posterior e F34 (702) a entrega parcial do CT-e. Lista de vagões vazia é `campo_obrigatorio` em `ferroviario.vagoes`. `rotuloDoCaminho` ganha os rótulos do trem e dos vagões (`Vagão 2, Número do vagão`).
- 25eb579: `inutilizar` devolve no 563 o protocolo da faixa já inutilizada. Não existe consulta de inutilização na NF-e 4.00, então reenviar a mesma faixa depois de uma resposta perdida é o único caminho para guardar o `nProt` que valeu, e até aqui o desfecho só trazia `cStat` e `xMotivo`. O 563 continua `recusado` (a resposta não é a homologação e não monta `procInutNFe`); quando o `retInutNFe` traz `nProt`, o desfecho ganha `anterior: { nProt, retInutNFe }` (tipos novos `RecusadoInutilizacao` e `InutilizacaoAnterior`; `ResultadoInutilizacao` passa a usar o primeiro no caso `recusado`). Fonte: MOC 7.0 Visão Geral, tabela 5-12, regra I07.
  
  Mudança de comportamento: um 563 com `nProt` cuja faixa (`ano`, `CNPJ`, `mod`, `serie`, `nNFIni`, `nNFFin`) não é a pedida passa a lançar `ErroRespostaInvalida` (`resposta_invalida`), a mesma conferência que o 102 já fazia. Antes voltava como `recusado` 563, e quem lia o 563 como "a faixa já estava homologada" não tinha como notar que a resposta era de outra faixa. O 563 sem `nProt` e as demais rejeições seguem como `recusado`, sem `anterior`.
- adb6148: Tabela de CFOP do Portal da NF-e no `@sinete/validators` (`indicadoresCfop`, `TABELA_CFOP`; IT 2023.002 v2.10). Com ela, o `montarNfe` confere antes de assinar o CFOP de devolução fora da devolução (I08-144, rejeição 328) e o CST com destinatário não contribuinte (N12-70, rejeição 508, com as exceções da NT 2023.001 e da NT 2023.003), e o `@sinete/sefaz-sim` recusa os dois casos com o mesmo código.
- cc09d66: Contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). O `montarNfe` confere antes de assinar a nota sem IE do emitente: NFC-e até o fim de 2032 (rejeição 156), emitente sem CNPJ (157), IEST informada (158), ICMS no item fora da devolução e do `tpNFCredito` 03 (161) e item sem o grupo IBS/CBS (162); a falta de ICMS e ISSQN deixa de ser ocorrência nessa nota. O catálogo do `@sinete/rejeicoes` ganha as 30 rejeições novas da NT (156 a 188), e a `vigencia.json` do `@sinete/schemas` passa a citar a v1.10.
- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.
- f40a0aa: NF-e de contribuinte exclusivo do IBS/CBS (sem `emit/IE`) vai à SVRS, como pede a NT 2026.007 (regras C17-11 e 1P10-40). `autorizar`, `consultar` e o recibo consultado com a nota decidem pela própria NF-e; cancelamento, carta de correção, consulta pela chave e recibo sem a nota seguem a opção nova `contribuinteExclusivoIbsCbs` do cliente. Os eventos da série 890 a 919 e a NFC-e continuam no autorizador de antes.
- c3cbf86: `recuperarEventoRegistrado(cliente, chave, tpEvento, nSeqEvento = 1, opcoes?)` na NFS-e, como na NF-e e no MDF-e: depois de um pedido de evento sem resposta, ou recusado com E0840, consulta o evento na Sefin e devolve `{ registrado: true, evento }` ou `{ registrado: false }`, sem concluir pelo código do pedido (a E0840 também sai com a substituição vinculada). Falha de rede, resposta fora do contrato e `signal` cancelado lançam, como no `consultarEventos`. A sequência é parâmetro com padrão 1 porque a Sefin só atende a consulta com o tipo e a sequência, e o cancelamento é sempre a 1. Quem usava o `ClienteNfse` sem o emissor não tinha como recuperar um cancelamento cujo retorno se perdeu. O `@sinete/emissor` passa a usar a primitiva no cancelamento da NFS-e, com o mesmo desfecho de antes.
- dd913dd: `rotuloDoCaminho(caminho)` na NFS-e, como o da NF-e e o do MDF-e (ADR 0011): o caminho de uma ocorrência da DPS vira texto para quem preencheu a nota (`tomador.CNPJ` vira `Tomador, CNPJ`; `/DPS/infDPS/valores/vDedRed/documentos/docDedRed[2]/vDedutivelRedutivel` vira `Documento de dedução 2, Valor dedutível ou redutível`), com `Dados da DPS` quando nem o grupo nem o campo são conhecidos. Aceita os caminhos da `DadosDps`, os do documento montado com pontos e os do validador de XSD, que na DPS incluem a raiz `DPS`.
- dec66f5: Texto e tamanho conferidos na entrada do MDF-e e da DPS, como na NF-e (ADR 0011, revisão de 06/10). É quebra do `caminho`, da `origem` e do `code` dessas ocorrências:
  
  | Caso | Antes | Depois |
  |---|---|---|
  | MDF-e, texto fora do tipo do leiaute (longo, curto, espaço nas pontas, caractere fora do `TString`) | `schema`, `origem: 'montagem'`, caminho do XSD (`/infMDFe/emit/xNome`), mensagem do validador | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`emitente.xNome`), mensagem para quem preenche (`no máximo 60 caracteres (tem 61)`) |
  | MDF-e, caractere que o XML não representa | `campo_invalido`, `origem: 'montagem'`, caminho do documento montado (`infMDFe.prodPred.xProd`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`produtoPredominante.xProd`), em qualquer texto da entrada, inclusive os que a montagem transforma (`emitente.endereco.CEP`) |
  | DPS, texto fora do tipo do leiaute | `schema`, `origem: 'montagem'`, caminho do XSD (`/DPS/infDPS/subst/xMotivo`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`substituicao.xMotivo`), também dentro de prestador, tomador, intermediário e dos grupos do serviço (`tomador.end.xLgr`) |
  | DPS, caractere que o XML não representa | `caractere_invalido`, `origem: 'montagem'`, caminho `/` (o documento inteiro) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`ibsCbs.refNFSe[1]`) |
  
  O texto das opções do montador (o `respTec` das opções e o `verProc` do MDF-e, o `verAplic` da DPS) continua conferido na montagem, como antes, e os campos que a montagem transforma (telefone, CEP e placa no MDF-e; série e código de tributação nacional na DPS) seguem aceitos como antes.
  
  `@sinete/schemas` exporta o motor da conferência (`conferirTextos`, `CampoDeTexto`, `TextoRecusado`, `textoXmlValido` e `camposSemElemento`), que saiu do `@sinete/nfe`. Na NF-e, o comportamento é o mesmo; a única diferença é a mensagem de um tipo de formato (só dígitos, um código), que passa a ser `formato não aceito` em vez de apontar um caractere. `rotuloDoCaminho` do MDF-e e da NFS-e ganhou os campos novos (`Responsável técnico, Contato`, `Informações adicionais, Informações de interesse do fisco`, `IBS/CBS, NFS-e referenciada`).
- 30d6381: Dois códigos novos em `CodigoErroTransporte`: `certificado_expirado` (alerta TLS 45, `certificate_expired`) e `certificado_revogado` (alerta 44, `certificate_revoked`), com a mensagem e a dica de cada um, no transporte em processo e no helper `sinete-signer`. O alerta continua em `detalhes.alerta`.
  
  Caso novo de união aberta (ADR 0016, seção 2): `certificado_recusado` deixa de cobrir os alertas 44 e 45 e fica com os alertas 43, 46, 48 e 49. Quem comparava `code === 'certificado_recusado'` para dizer "certificado não aceito" passa a receber os dois códigos novos nesses casos; quem compara o prefixo `certificado_` não muda. O `certificado_expirado` é o mesmo `code` que o `@sinete/cert` já usa para o PFX vencido na abertura, e a página `docs/guia/erros/certificado_expirado.md` passa a cobrir os dois.

### Patch Changes

- 5416fca: Os reexports dos subpaths experimentais (`sinete/emissor/perfil`, `sinete/nfe/ibs-cbs`, `sinete/transport/signer`) passam a levar `@experimental` no comentário de módulo, herdado da fonte como pede o ADR 0016 (seção 5), e o README lista os três. O gerador lê a marca do comentário de módulo da fonte, e o `--check` falha se o README divergir.
- Updated dependencies [4ba29b8]
- Updated dependencies [e695076]
- Updated dependencies [1f07136]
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
- Updated dependencies [eb06ce6]
- Updated dependencies [dec66f5]
- Updated dependencies [30d6381]
  - @sinete/cert@0.2.2
  - @sinete/da@0.3.0
  - @sinete/ibs-cbs@0.2.2
  - @sinete/mdfe@0.4.0
  - @sinete/nfe@0.5.0
  - @sinete/validators@0.3.0
  - @sinete/rejeicoes@0.4.0
  - @sinete/schemas@0.3.0
  - @sinete/emissor@0.3.2
  - @sinete/nfse@0.4.0
  - @sinete/transport@0.3.0
  - @sinete/cli@0.2.2

## 0.4.0

### Minor Changes

- f3d43e3: **Quebra: alíquota de IBS/CBS desconhecida sai uma vez, no caminho do item.** Quando a calculadora padrão (`calculadoraIbsCbs`) não tem a alíquota da data do fato gerador (a CBS de 2027 antes da resolução do Senado, qualquer alíquota de 2029 em diante), o `montarNfe` devolvia a causa com o caminho da nota e, além dela, uma `ibscbs_calculo` por item classificado. Agora devolve uma ocorrência só. O `code` e a `origem` não mudam. Quem compara `caminho` ou conta ocorrências precisa conferir estes casos:
  
  | Ocorrência | Antes | Agora |
  |---|---|---|
  | alíquota desconhecida na data (`ibscbs_aliquota_desconhecida`, `origem: 'montagem'`) | `caminho: 'impostos.ibsCbs'` | `caminho: 'itens[n].impostos.ibsCbs'`, o primeiro item (pela ordem da nota) que precisa da alíquota; o item sem `gIBSCBS` (CST 410, por exemplo) não pede alíquota e é pulado |
  | grupo IBSCBS ausente depois de uma recusa explicada da calculadora (`ibscbs_calculo`, `origem: 'montagem'`, `itens[n].impostos.ibsCbs`) | uma por item classificado, depois da causa | não sai: a ocorrência da calculadora já diz a causa |
  
  Com N itens classificados, a nota recusada por alíquota desconhecida passa de 1 + N ocorrências para 1. O mesmo vale para as outras recusas da calculadora (`ibscbs_base_ausente`, `ibscbs_classificacao_invalida`, `ibscbs_nao_suportado`, calculadora própria que devolve `ocorrencias`): a `ibscbs_calculo` só sai quando a calculadora omite um item sem devolver nenhuma ocorrência.
  
  **Novo: a nota montada diz quais alíquotas vieram de quem integra.** `NfeMontada.aliquotasInformadas` lista, por item, o tributo, o valor e o motivo de cada alíquota do IBS/CBS que veio de `comAliquotasInformadas` em vez da tabela oficial do pacote; ausente quando todas foram oficiais. A montagem continua sem recusar a alíquota informada, em qualquer ambiente (ADR 0007, seção "Alíquotas"): é o caminho para emitir com uma alíquota já publicada que o pacote ainda não traz. A porta `CalculadoraIbsCbs` ganha o campo opcional `RespostaIbsCbs.aliquotasInformadas`, e o tipo `AliquotaIbsCbsInformada` é exportado. Calculadora própria que não o preencher continua funcionando.

### Patch Changes

- Updated dependencies [f3d43e3]
- Updated dependencies [f3d43e3]
  - @sinete/emissor@0.3.1
  - @sinete/nfe@0.4.0

## 0.3.0

### Minor Changes

- 23c1c08: **Quebra: `criarEmissor` e o perfil saem da raiz.** `criarEmissor`, `PerfilDocumento`, `ContingenciaDoPerfil`, `ContextoEmissor`, `ModoEnvio`, `ContingenciaAplicada`, `ContingenciaDosBytes`, `Sonda` e `SondaSvc` passam a sair por `@sinete/emissor/perfil` (e `sinete/emissor/perfil`), subpath experimental, fora da garantia de estabilidade (ADR 0016): um gancho novo do perfil pode mudar esses tipos em minor. Troque `import { criarEmissor } from '@sinete/emissor'` por `import { criarEmissor } from '@sinete/emissor/perfil'`. `criarEmissorNfe`, `criarEmissorMdfe` e `criarEmissorNfse` não mudam e seguem estáveis; `perfilNfe`, `perfilMdfe` e `perfilNfse` continuam nos subpaths de documento, marcados como experimentais.
  
  **`signal` no emissor** (ADR 0010, decisão 8). `EmitirOpcoes` e `RetomarOpcoes` ganham `signal` (`EnvioOpcoes`, exportado pela raiz, o mesmo formato do dos clientes), e `consultar`, `cancelar`, `cartaCorrecao` (NF-e), `encerrar` (MDF-e) e `pdfPorChave` (NFS-e, no tipo novo `PdfPorChaveOpcoes`) aceitam `opcoes?: EnvioOpcoes`. `RetomadaOpcoes.signal` para `retomarPendentes`. Contrato: abortado antes de os bytes serem gravados, `emitir` e `retomar` lançam o `ErroTransporte` com `code: 'cancelado'`, nada é gravado e a trava é solta; abortado depois, a requisição em curso é cancelada, o emissor não consulta nem reenvia, os bytes ficam, a trava é solta e o desfecho é `pendente` com `motivo: 'sem-resposta'` e o `cancelado` em `causa`, para `retomar`. Nos eventos, abortado antes da chamada lança; com o pedido em curso, `pendente` sem a consulta de recuperação. O abort não conta como falha do autorizador para a contingência automática, e as consultas de status da contingência recebem o mesmo `signal` (`ContingenciaDoPerfil.sondar` e `sondarSvc` ganham `opcoes?: EnvioOpcoes`): nenhuma começa depois do abort e a abortada não vale como resposta. Com o sinal disparado, a `causa` da pendência é sempre o `cancelado`; na retomada automática, a gravação abortada e as seguintes contam em `adiadas`. `PerfilDocumento.enviar` recebe o `signal` como quarto parâmetro opcional.
  
  **NFS-e: consulta indecisa é `pendente`.** Com o `resolverEnvioSemResposta` novo do `@sinete/nfse`, a DPS que consta como processada sem a NFS-e encontrada, a NFS-e de outra DPS e a E0014 sem a DPS na consulta voltam como `pendente` com `motivo: 'consulta-indefinida'` (e a E0014 em `anterior`), sem o reenvio que só voltaria E0014 de novo. Antes, o primeiro caso chegava como `resposta_invalida` e virava `pendente` com `motivo: 'sem-resposta'`.
- 23c1c08: `resolverEnvioSemResposta(cliente, mdfeAssinado, anterior?, opcoes?)` e `recuperarEventoRegistrado(cliente, chave, tpEvento, opcoes?)` aceitam `opcoes?: EnvioOpcoes` no fim e repassam o `signal` à consulta, como os métodos do `ClienteMdfe`. Compatível.
- 23c1c08: **Quebra: texto e tamanho dos campos conferidos na entrada** (ADR 0011, revisão de 01/10/2026). O `montarNfe` confere os textos da entrada antes de montar, e as ocorrências abaixo mudam de `caminho` e de `origem`; o texto fora do tipo do leiaute muda também de `code` e de `mensagem`. Quem compara `code` ou `caminho` (lista de códigos que vão para a tela, tabela de rótulos, lista de campos que a aplicação preenche) precisa conferir estes casos:
  
  | Ocorrência | Antes | Agora |
  |---|---|---|
  | caractere que o XML não representa (de controle, substituto solto), em qualquer texto da entrada | `code: 'campo_invalido'`, caminho do documento montado (`infNFe.ide.natOp`, `infNFe.det[0].prod.xProd`), `origem: 'montagem'`, `mensagem: 'texto com caractere não permitido em XML'` | `code: 'campo_invalido'`, caminho da entrada (`natOp`, `itens[0].produto.xProd`), `origem: 'entrada'`, `mensagem: 'caractere não aceito (símbolo ou caractere de controle)'` |
  | texto fora do tipo do leiaute (tamanho, espaço nas pontas, caractere fora do `TString`) nos campos listados abaixo | `code: 'schema'`, caminho do XSD (`/infNFe/ide/natOp`, `/infNFe/det[2]/prod/xProd`), `origem: 'montagem'`, `mensagem` do validador (`tamanho_maximo: tamanho máximo 60 (TString)`, `padrao: valor não casa com o pattern (TString)`) | `code: 'campo_invalido'`, caminho da entrada (`natOp`, `itens[1].produto.xProd`), `origem: 'entrada'`, uma ocorrência por regra violada, com `mensagem` para quem preenche o campo |
  
  As mensagens novas do texto fora do tipo: `no máximo 60 caracteres (tem 70)` (e `no mínimo`, `exatamente`, com o limite do PL), `sem espaço no começo nem no fim`, `caractere não aceito: “€”` (o primeiro caractere recusado, quando é visível), `caractere não aceito (símbolo ou caractere de controle)` (quando não é), `não pode ficar em branco` (só espaços) e, para o que o tipo recusa sem ser um desses casos, `formato não aceito`. A `mensagem` não é contrato (ADR 0016): o `code`, o `caminho` e a `origem` são.
  
  Campos conferidos na entrada: `natOp`; `emitente.xNome`, `xFant` e `endereco.xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`; `destinatario.xNome`, `email` e `endereco.xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`, `xPais`; `retirada` e `entrega` (`xNome`, `xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`, `email`); `itens[n].produto.cProd`, `xProd`, `uCom`, `uTrib`, `xPed`; `itens[n].infAdProd`; `transporte.transportador.xNome`, `xEnder`, `xMun`; `transporte.volumes[n].esp`, `marca`, `nVol`; `cobranca.fatura.nFat`; `cobranca.duplicatas[n].nDup`; `pagamento.detPag[n].xPag`; `informacoesAdicionais.infAdFisco`, `infCpl`, `obsCont[n].xTexto`, `obsFisco[n].xTexto`; `compra.xNEmp`, `xPed`, `xCont`.
  
  O limite vem do tipo do elemento no PL da montagem, não de uma tabela de números. Não mudam e continuam `schema` (ou `campo_invalido` com a mensagem antiga, no caractere fora do XML), com o caminho do XML e `origem: 'montagem'`: o nome do destinatário e, na NFC-e, a descrição do primeiro item em homologação (a montagem os troca pelas literais de teste), os grupos repassados no tipo do schema (`exporta`, `infIntermed`, `cana`, `agropecuario` e afins), as opções da montagem (o `respTec` das opções, o CSC, o QR Code) e os valores calculados. O grupo IBSCBS pronto (`itens[n].impostos.ibsCbs.grupo`) segue `schema` com `origem: 'entrada'`, como antes: é estrutura do leiaute montada pelo integrador, não texto digitado. O campo que já tem ocorrência de outra conferência da entrada não ganha a segunda.
  
  **`signal` nos resolvedores.** `resolverEnvioSemResposta(cliente, nfeAssinada, anterior?, opcoes?)` e `recuperarEventoRegistrado(cliente, chave, tpEvento, nSeqEvento?, opcoes?)` aceitam `opcoes?: EnvioOpcoes` no fim e repassam o `signal` à consulta. Compatível.
- 23c1c08: **Quebra: `resolverEnvioSemResposta` devolve `indefinida` em vez de lançar.** `ResolucaoEnvio` ganha o caso `{ acao: 'indefinida', motivo, chaveAcesso? }`, como o resolvedor da NF-e e do MDF-e: a consulta respondeu sem decidir. Sai quando a DPS consta como processada e a NFS-e da chave não é encontrada (antes, `ErroRespostaInvalida` "a NFS-e não foi encontrada"), quando a NFS-e da chave é de outra DPS (antes, `ErroRespostaInvalida` "não corresponde à DPS"), e quando o envio voltou E0014 e a consulta não acha a DPS (antes, `reenviar`, que voltaria E0014 de novo). Um `switch` sobre `acao` precisa do caso novo (ou de um `default`, ADR 0016). Erros do transporte e respostas fora do contrato da própria consulta continuam lançando.
  
  A assinatura passa a ser `resolverEnvioSemResposta(cliente, dpsAssinada, anterior?, opcoes?)`: `anterior` é o desfecho do envio (`ResultadoNfse<NfseGerada>`), usado para reconhecer a E0014, e `opcoes.signal` vai às consultas. Chamadas com dois argumentos continuam valendo.
  
  **`ClienteNfse.opcoes`** (aditivo): as opções da criação, com o mesmo formato de `ClienteNfe.opcoes` e `ClienteMdfe.opcoes`. `ambiente` e `parametros` continuam.
- 5547ca1: Campo opcional `orientacao` nas entradas do catálogo da NF-e e do MDF-e e no `DicaRejeicao`: texto para quem emite a nota (produtor, contador, atendente), em uma ou duas frases sem termo de integração, com o que aconteceu e o que mudar na nota, no cadastro ou junto à SEFAZ. `causaProvavel` e `comoCorrigir` continuam sendo o texto para quem integra. `dicaRejeicao`, `dicaRejeicaoMdfe` e os `completar*` passam a levar a `orientacao` quando a entrada tem.
  
  Entram 59 das 92 rejeições curadas da NF-e e 12 das 15 do MDF-e: só as que quem emite resolve na nota, no cadastro ou na SEFAZ. Falha do sistema emissor (schema, assinatura, certificado da conexão, chave e dígito, cálculo de totais e tributos, duplicidade por reenvio, consumo indevido) fica sem `orientacao`. O catálogo da NFS-e não muda.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.

### Patch Changes

- Updated dependencies [23c1c08]
- Updated dependencies [a3993e7]
- Updated dependencies [1864bb5]
- Updated dependencies [23c1c08]
- Updated dependencies [23c1c08]
- Updated dependencies [23c1c08]
- Updated dependencies [395f19c]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/emissor@0.3.0
  - @sinete/ibs-cbs@0.2.1
  - @sinete/nfe@0.3.0
  - @sinete/ibs-cbs-dados@2026.9.3
  - @sinete/mdfe@0.3.0
  - @sinete/nfse@0.3.0
  - @sinete/rejeicoes@0.3.0
  - @sinete/core@0.3.0
  - @sinete/cert@0.2.1
  - @sinete/cli@0.2.1
  - @sinete/da@0.2.1
  - @sinete/schemas@0.2.1
  - @sinete/transport@0.2.1
  - @sinete/validators@0.2.1

## 0.2.0

### Minor Changes

- 2bd9b9a: `NfeClient` e `MdfeClient` aceitam `signal` em todo método que vai à rede, no padrão do `NfseClient`. Na NF-e, `consultar`, `cancelar`, `cancelarPorSubstituicao`, `cartaCorrecao`, `manifestar`, `inutilizar` e `consultarCadastro` ganham `opcoes?: OpcoesEnvio` no fim, e `statusServico` (`StatusServicoOpcoes`) e `distribuicaoDFe` recebem o `signal` no objeto de opções que já tinham. No MDF-e, `statusServico`, `consultar`, `consultarNaoEncerrados` e os eventos ganham `opcoes?: OpcoesEnvio`, e `AutorizarOpcoes` passa a ser o mesmo tipo. Os dois pacotes exportam `OpcoesEnvio`. A mudança é compatível: o parâmetro novo é opcional.
- 2a46db6: Nomes da API pública em português (ADR 0015, fase 2). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `A1KeyStore` | `CertificadoA1` |
  | `KeyStore` | `Certificado` |
  | `OpenPfxOptions` | `AbrirPfxOpcoes` |
  | `TlsPemMaterial` | `MaterialTlsPem` |
  | `Validity` | `Validade` |
  | `openPfx` | `abrirPfx` |
  | `validityAt` | `validadeEm` |
  | `BuildChainOptions` | `MontarCadeiaOpcoes` |
  | `ChainResult` | `ResultadoCadeia` |
  | `ChainStatus` | `SituacaoCadeia` |
  | `buildChain` | `montarCadeia` |
  | `mayIssue` | `podeEmitir` |
  | `verifyIssuedBy` | `conferirEmitidoPor` |
  | `CertError` | `ErroCertificado` |
  | `CertErrorCode` | `CodigoErroCertificado` |
  | `CertificateInfo` | `CertificadoX509` |
  | `DistinguishedName` | `NomeDistinto` |
  | `DnAttribute` | `AtributoDoNome` |
  | `OtherPublicKey` | `OutraChavePublica` |
  | `RsaPublicKey` | `ChavePublicaRsa` |
  | `certificateToPem` | `pemDoCertificado` |
  | `fingerprintSha256` | `impressaoDigitalSha256` |
  | `namesMatch` | `nomesIguais` |
  | `parseCertificate` | `lerCertificado` |
  | `IcpBundleCertificate` | `CertificadoDoBundleIcp` |
  | `IcpBundleInfo` | `DescricaoBundleIcp` |
  | `icpBrasilCertificates` | `certificadosIcpBrasil` |
  | `icpBrasilTlsPem` | `pemTlsIcpBrasil` |
  | `IcpIdentity` | `IdentidadeIcp` |
  | `icpIdentity` | `identidadeIcp` |
  | `Pkcs12Contents` | `ConteudoPkcs12` |
  | `Pkcs12Reader` | `LeitorPkcs12` |
  | `forgePkcs12Reader` | `leitorPkcs12Forge` |
  | `legacyPasswordVariant` | `senhaNoFormatoLegado` |
  | `base64ToBytes` | `decodificarBase64` |
  | `bytesToBase64` | `codificarBase64` |
  | `derToPem` | `pemDoDer` |
  | `pemToDers` | `dersDoPem` |
  | `createA1Signer` | `criarAssinadorA1` |
  | `digestInfoOf` | `digestInfoDe` |
  | `digestSignerAsDataSigner` | `comoAssinadorDeDados` |
  | `encodeDigestInfo` | `codificarDigestInfo` |
  | `signBytes` | `assinarBytes` |
  | `verifyBytes` | `conferirBytes` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CertificadoA1` | `tlsPem.options.chain` | `tlsPem.opcoes.cadeia` |
  | `DescricaoBundleIcp` | `source.hashUrl` | `fonte.urlDoHash` |
  | `DescricaoBundleIcp` | `source.retrievedAt` | `fonte.coletadoEm` |
  | `DescricaoBundleIcp` | `source.zipCertificates` | `fonte.certificadosNoZip` |
  | `ErroCertificado` | `constructor.options` | `constructor.opcoes` |
  | `CertificadoA1` | `tlsPem.options` | `tlsPem.opcoes` |
  | `LeitorPkcs12` | `read.password` | `ler.senha` |
  | `CertificadoDoBundleIcp`, `CertificadoA1`, `Certificado` | `kind` | `tipo` |
  | `CertificadoDoBundleIcp` | `file` | `arquivo` |
  | `CertificadoDoBundleIcp` | `keyType` | `tipoDeChave` |
  | `CertificadoDoBundleIcp`, `DescricaoBundleIcp` | `source` | `fonte` |
  | `DescricaoBundleIcp` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoBundleIcp` | `version` | `versao` |
  | `DescricaoBundleIcp` | `excluded` | `excluidos` |
  | `MontarCadeiaOpcoes` | `intermediates` | `intermediarias` |
  | `MontarCadeiaOpcoes` | `anchors` | `ancoras` |
  | `MontarCadeiaOpcoes`, `AbrirPfxOpcoes`, `validadeEm` | `clock` | `relogio` |
  | `MontarCadeiaOpcoes` | `maxDepth` | `profundidadeMaxima` |
  | `ResultadoCadeia` | `status` | `situacao` |
  | `ResultadoCadeia` | `chain` | `cadeia` |
  | `ResultadoCadeia` | `anchor` | `ancora` |
  | `ResultadoCadeia` | `missingIssuer` | `emissorAusente` |
  | `ResultadoCadeia` | `expired` | `vencidos` |
  | `montarCadeia` | `leaf` | `folha` |
  | `montarCadeia`, `abrirPfx` | `options` | `opcoes` |
  | `podeEmitir`, `conferirEmitidoPor` | `issuer` | `emissor` |
  | `podeEmitir` | `below` | `abaixo` |
  | `IdentidadeIcp` | `source` | `origem` |
  | `CertificadoA1`, `Certificado`, `comoAssinadorDeDados`, `assinarBytes` | `signer` | `assinador` |
  | `Certificado` | `certificate` | `certificado` |
  | `Certificado` | `extraCertificates` | `certificadosExtras` |
  | `Certificado` | `identity` | `identidade` |
  | `Certificado` | `validity` | `validade` |
  | `AbrirPfxOpcoes`, `senhaNoFormatoLegado` | `password` | `senha` |
  | `AbrirPfxOpcoes` | `allowExpired` | `aceitarVencido` |
  | `AbrirPfxOpcoes` | `reader` | `leitor` |
  | `MaterialTlsPem` | `certChain` | `cadeia` |
  | `MaterialTlsPem` | `key` | `chave` |
  | `pemDoDer`, `dersDoPem` | `label` | `rotulo` |
  | `ConteudoPkcs12` | `privateKeys` | `chavesPrivadas` |
  | `ConteudoPkcs12` | `certificates` | `certificados` |
  | `LeitorPkcs12` | `name` | `nome` |
  | `LeitorPkcs12` | `read` | `ler` |
  | `criarAssinadorA1` | `certificateDer` | `certificadoDer` |
  | `digestInfoDe`, `assinarBytes`, `conferirBytes` | `data` | `dados` |
  | `conferirBytes` | `signature` | `assinatura` |
  | `CertificadoX509` | `unsupportedCriticalExtensions` | `extensoesCriticasNaoSuportadas` |
  | `CertificadoX509` | `ocspUrls` | `urlsOcsp` |
  | `CertificadoX509` | `caIssuersUrls` | `urlsCaIssuers` |
  | `CertificadoX509` | `crlUrls` | `urlsCrl` |
  | `CertificadoX509` | `publicKey` | `chavePublica` |
  | `NomeDistinto` | `text` | `texto` |
  | `NomeDistinto` | `attributes` | `atributos` |
  | `OutraChavePublica`, `ChavePublicaRsa` | `algorithm` | `algoritmo` |
  | `ChavePublicaRsa` | `modulusHex` | `moduloHex` |
  | `ChavePublicaRsa` | `exponentHex` | `expoenteHex` |
  | `SubjectAltNames` | `dnsNames` | `nomesDns` |
  | `SubjectAltNames` | `ipAddresses` | `enderecosIp` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CertificadoDoBundleIcp` | `'root'` | `'raiz'` |
  | `CertificadoDoBundleIcp` | `'intermediate'` | `'intermediaria'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/icp-brasil.json` | `file` | `arquivo` |
  | `data/icp-brasil.json` | `keyType` | `tipoDeChave` |
  | `data/icp-brasil.json` | `kind` | `tipo` |
  | `data/icp-brasil.json` | `source` | `fonte` |
  | `data/icp-brasil.json` | `seenOn` | `vistoEm` |
  | `data/icp-brasil.json` | `why` | `motivo` |
  | `data/icp-brasil.json` | `reason` | `motivo` |
  | `data/icp-brasil.json` | `hashUrl` | `urlDoHash` |
  | `data/icp-brasil.json` | `retrievedAt` | `coletadoEm` |
  | `data/icp-brasil.json` | `zipCertificates` | `certificadosNoZip` |
  | `data/icp-brasil.json` | `certificates` | `certificados` |
  | `data/icp-brasil.json` | `excluded` | `excluidos` |
  | `data/icp-brasil.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/icp-brasil.json` | `version` | `versao` |
  Também mudam nesta versão:
  
  - `name` de cada classe de erro é o nome novo da classe (`ErroCertificado`).
  - Chaves de `detalhes`: `certificates` → `certificados`.
  - `src/data/icp-brasil.json`: além das chaves, os valores de `tipo` passam a `raiz` e `intermediaria`, e `versaoDoFormato` sobe para 2.
  - Os campos do certificado com o nome da RFC 5280 (`subject`, `issuer`, `serialNumber`, `notBefore`, `notAfter`, `keyUsage`, `extKeyUsage`, `signatureAlgorithm`) ficam em inglês (exceção 1 do ADR 0015).
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - Flags do `doctor`: `--allow-expired` → `--aceitar-vencido` e `--ca` → `--ac`. Os comandos `doctor` e `agents-md` ficam (nome próprio).
  - Saída JSON do `doctor`: `checks` → `verificacoes`, `status` → `situacao`, `message` → `mensagem`, `details` → `detalhes`, e as chaves dos detalhes em português (`diasRestantes`, `cadeia`, `situacao`, `vencidos`, `desvioSegundos`, `fonte`, `protocolo`, `cifra`, `certificadoDoCliente`, `statusHttp`). `notBefore` e `notAfter` ficam, como na RFC 5280.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `upsertBloco` | `aplicarBloco` |
  | `upsertSkill` | `aplicarSkill` |
  | `CheckStatus` | `SituacaoDaVerificacao` |
  | `DoctorCheck` | `VerificacaoDoDoctor` |
  | `DoctorOptions` | `DoctorOpcoes` |
  | `DoctorReport` | `RelatorioDoDoctor` |
  | `formatCnpj` | `formatarCnpj` |
  | `maskCpf` | `mascararCpf` |
  | `maskCpfs` | `mascararCpfs` |
  | `parseHttpDate` | `lerDataHttp` |
  | `runDoctor` | `rodarDoctor` |
  | `openKeyStore` | `abrirCertificado` |
  | `CliIo` | `EntradaSaidaCli` |
  | `formatReport` | `formatarRelatorio` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `EntradaSaidaCli` | `out.line` | `saida.linha` |
  | `EntradaSaidaCli` | `err.line` | `erro.linha` |
  | `EntradaSaidaCli` | `promptPassword.question` | `pedirSenha.pergunta` |
  | `EntradaSaidaCli` | `readFile.path` | `lerArquivo.caminho` |
  | `EntradaSaidaCli` | `writeFile.path` | `gravarArquivo.caminho` |
  | `EntradaSaidaCli` | `writeFile.text` | `gravarArquivo.texto` |
  | `EntradaSaidaCli` | `doctor.options` | `doctor.opcoes` |
  | `VerificacaoDoDoctor` | `status` | `situacao` |
  | `VerificacaoDoDoctor` | `message` | `mensagem` |
  | `VerificacaoDoDoctor` | `details` | `detalhes` |
  | `DoctorOpcoes` | `password` | `senha` |
  | `DoctorOpcoes` | `extraChainPem` | `cadeiaAdicionalPem` |
  | `DoctorOpcoes` | `extraCaPem` | `acsAdicionaisPem` |
  | `DoctorOpcoes` | `allowExpired` | `aceitarVencido` |
  | `DoctorOpcoes` | `status` | `consultarStatus` |
  | `DoctorOpcoes` | `clockUrl` | `urlDoRelogio` |
  | `DoctorOpcoes` | `clock` | `relogio` |
  | `RelatorioDoDoctor` | `checks` | `verificacoes` |
  | `mascararCpfs` | `text` | `texto` |
  | `lerDataHttp` | `value` | `valor` |
  | `rodarDoctor` | `options` | `opcoes` |
  | `EntradaSaidaCli` | `out` | `saida` |
  | `EntradaSaidaCli` | `err` | `erro` |
  | `EntradaSaidaCli` | `promptPassword` | `pedirSenha` |
  | `EntradaSaidaCli` | `readFile` | `lerArquivo` |
  | `EntradaSaidaCli` | `writeFile` | `gravarArquivo` |
  | `formatarRelatorio` | `report` | `relatorio` |
- ae8ab90: Nomes da API pública em português (ADR 0015, fase 1). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `ambienteOfTpAmb` | `ambienteDoTpAmb` |
  | `isAmbiente` | `ehAmbiente` |
  | `tpAmbOf` | `tpAmbDoAmbiente` |
  | `Clock` | `Relogio` |
  | `Instant` | `InstanteInformado` |
  | `ManualClock` | `RelogioManual` |
  | `TimeContext` | `ContextoDeTempo` |
  | `fixedClock` | `relogioFixo` |
  | `formatDateTimeOffset` | `formatarDataHoraComFuso` |
  | `manualClock` | `relogioManual` |
  | `systemClock` | `relogioDoSistema` |
  | `timeContext` | `contextoDeTempo` |
  | `CoreErrorCode` | `CodigoErroCore` |
  | `ErrorDetails` | `DetalhesDoErro` |
  | `SefazErrorCode` | `CodigoErroSefaz` |
  | `SerializedError` | `ErroSerializado` |
  | `SineteErrorOptions` | `ErroSineteOpcoes` |
  | `ValidationIssue` | `Ocorrencia` |
  | `ConfigError` | `ErroDeConfiguracao` |
  | `isSineteError` | `ehErroSinete` |
  | `ProtocolError` | `ErroRespostaInvalida` |
  | `SefazError` | `ErroSefaz` |
  | `ServicoNaoOferecidoError` | `ErroServicoNaoOferecido` |
  | `SineteError` | `ErroSinete` |
  | `TimeoutError` | `ErroDeTempoEsgotado` |
  | `UnsupportedError` | `ErroNaoSuportado` |
  | `ValidationError` | `ErroDeValidacao` |
  | `LogEntry` | `EntradaDeLog` |
  | `LogFields` | `CamposDeLog` |
  | `LogLevel` | `NivelDeLog` |
  | `MemoryLogger` | `LoggerEmMemoria` |
  | `memoryLogger` | `loggerEmMemoria` |
  | `noopLogger` | `loggerSilencioso` |
  | `Authorized` | `Autorizado` |
  | `Denied` | `Denegado` |
  | `OutcomeHandlers` | `TratadoresDeResultado` |
  | `Pending` | `Pendente` |
  | `Rejected` | `Recusado` |
  | `RejectionHint` | `DicaRejeicao` |
  | `Result` | `Resultado` |
  | `SefazOutcome` | `ResultadoSefaz` |
  | `SefazOutcomeStatus` | `TipoResultadoSefaz` |
  | `SefazStatus` | `StatusSefaz` |
  | `authorized` | `criarAutorizado` |
  | `denied` | `criarDenegado` |
  | `pending` | `criarPendente` |
  | `rejected` | `criarRecusado` |
  | `isAuthorized` | `autorizado` |
  | `isDenied` | `denegado` |
  | `isPending` | `pendente` |
  | `isRejected` | `recusado` |
  | `isCStat` | `ehCStat` |
  | `matchOutcome` | `tratarResultado` |
  | `unwrapAuthorized` | `exigirAutorizado` |
  | `err` | `falha` |
  | `DataSigner` | `AssinadorDeDados` |
  | `DigestSigner` | `AssinadorDeDigest` |
  | `SignatureHash` | `HashDaAssinatura` |
  | `SignContext` | `ContextoDaAssinatura` |
  | `Signer` | `Assinador` |
  | `SignerKind` | `TipoAssinador` |
  | `DataSource` | `FonteDeDados` |
  | `UfInfo` | `UnidadeFederativa` |
  | `UfTableInfo` | `DescricaoTabelaUfs` |
  | `UF_TABLE` | `TABELA_UFS` |
  | `isCUf` | `ehCUf` |
  | `isUf` | `ehUf` |
  | `ufByCUf` | `ufPorCUf` |
  | `ufBySigla` | `ufPorSigla` |
  | `C14nOptions` | `C14nOpcoes` |
  | `escapeC14nAttribute` | `escaparAtributoC14n` |
  | `escapeC14nText` | `escaparTextoC14n` |
  | `VerifyExpectation` | `AssinaturaEsperada` |
  | `VerifyFailed` | `ConferenciaInvalida` |
  | `VerifyFailure` | `MotivoFalhaConferencia` |
  | `VerifyResult` | `ResultadoConferencia` |
  | `VerifySuccess` | `ConferenciaValida` |
  | `findSignatures` | `encontrarAssinaturas` |
  | `verifySignature` | `conferirAssinatura` |
  | `XMLDSIG_ALGORITHMS` | `ALGORITMOS_XMLDSIG` |
  | `base64Decode` | `decodificarBase64` |
  | `base64Encode` | `codificarBase64` |
  | `spkiFromCertificate` | `extrairSpki` |
  | `XmlErrorCode` | `CodigoErroXml` |
  | `XmlSignatureFailure` | `MotivoFalhaAssinaturaXml` |
  | `XmlError` | `ErroXml` |
  | `XmlSignatureError` | `ErroAssinaturaXml` |
  | `XmlAttribute` | `AtributoXml` |
  | `XmlDocument` | `DocumentoXml` |
  | `XmlElement` | `ElementoXml` |
  | `XmlNode` | `NoXml` |
  | `XmlProcessingInstruction` | `InstrucaoDeProcessamentoXml` |
  | `XmlText` | `TextoXml` |
  | `attributeOf` | `atributoDe` |
  | `childElements` | `elementosFilhos` |
  | `descendants` | `descendentes` |
  | `firstChild` | `primeiroFilho` |
  | `inScopeNamespaces` | `namespacesEmEscopo` |
  | `parseXml` | `lerXml` |
  | `textOf` | `textoDe` |
  | `PreparedSignature` | `AssinaturaPreparada` |
  | `PrepareOptions` | `PrepararAssinaturaOpcoes` |
  | `assembleSignature` | `montarAssinatura` |
  | `prepareSignature` | `prepararAssinatura` |
  | `SHA1_DIGEST_INFO_PREFIX` | `PREFIXO_DIGEST_INFO_SHA1` |
  | `signedInfoDigestInfo` | `digestInfoDoSignedInfo` |
  | `signPrepared` | `assinarPreparada` |
  | `signXml` | `assinarXml` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `Relogio` | `now` | `agora` |
  | `RelogioManual` | `set` | `ajustar` |
  | `RelogioManual` | `advance` | `avancar` |
  | `ErroSineteOpcoes` | `details` | `detalhes` |
  | `ErroSerializado` | `docs` | `pagina` |
  | `ErroSerializado` | `details` | `detalhes` |
  | `ErroSinete` | `details` | `detalhes` |
  | `ErroSinete` | `docs` | `pagina` |
  | `Ocorrencia` | `path` | `caminho` |
  | `Ocorrencia` | `message` | `mensagem` |
  | `ErroDeValidacao` | `issues` | `ocorrencias` |
  | `EntradaDeLog` | `level` | `nivel` |
  | `EntradaDeLog` | `msg` | `mensagem` |
  | `EntradaDeLog` | `fields` | `campos` |
  | `LoggerEmMemoria` | `entries` | `entradas` |
  | `LoggerEmMemoria` | `clear` | `limpar` |
  | `DicaRejeicao` | `probableCause` | `causaProvavel` |
  | `DicaRejeicao` | `suggestedFix` | `comoCorrigir` |
  | `DicaRejeicao` | `source` | `fonte` |
  | `ResultadoSefaz` | `status` | `tipo` |
  | `Autorizado`, `Denegado` | `value` | `valor` |
  | `Recusado` | `hint` | `dica` |
  | `Pendente` | `ref` | `referencia` |
  | `Pendente` | `retryAfterMs` | `aguardarMs` |
  | `criarPendente` (opções) | `ref` | `referencia` |
  | `criarPendente` (opções) | `retryAfterMs` | `aguardarMs` |
  | `TratadoresDeResultado` | `authorized` | `autorizado` |
  | `TratadoresDeResultado` | `rejected` | `recusado` |
  | `TratadoresDeResultado` | `denied` | `denegado` |
  | `TratadoresDeResultado` | `pending` | `pendente` |
  | `Resultado` | `value` | `valor` |
  | `Resultado` | `error` | `erro` |
  | `ok` (retorno) | `value` | `valor` |
  | `falha` (retorno) | `error` | `erro` |
  | `SignerBase` | `certificateDer` | `certificadoDer` |
  | `ContextoDaAssinatura` | `referenced` | `referenciado` |
  | `AssinadorDeDados`, `AssinadorDeDigest` | `kind` | `tipo` |
  | `AssinadorDeDados` | `sign` | `assinar` |
  | `AssinadorDeDigest` | `signDigestInfo` | `assinarDigestInfo` |
  | `FonteDeDados` | `title` | `titulo` |
  | `FonteDeDados` | `retrievedAt` | `coletadoEm` |
  | `DescricaoTabelaUfs` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoTabelaUfs` | `version` | `versao` |
  | `DescricaoTabelaUfs` | `sources` | `fontes` |
  | `C14nOpcoes` | `exclude` | `excluir` |
  | `AssinaturaEsperada` | `element` | `elemento` |
  | `ConferenciaValida` | `element` | `elemento` |
  | `ConferenciaValida` | `document` | `documento` |
  | `ConferenciaValida` | `certificateDer` | `certificadoDer` |
  | `ConferenciaValida` | `signatureAlgorithm` | `algoritmoDeAssinatura` |
  | `ConferenciaValida` | `digestAlgorithm` | `algoritmoDeDigest` |
  | `ConferenciaInvalida` | `failure` | `motivo` |
  | `ConferenciaInvalida` | `detail` | `detalhe` |
  | `ConferenciaInvalida` | `signedInfoValid` | `signedInfoValido` |
  | `ErroXml` | `offset` | `posicao` |
  | `ErroAssinaturaXml` | `reason` | `motivo` |
  | `AtributoXml`, `ElementoXml` | `name` | `nome` |
  | `AtributoXml`, `ElementoXml` | `prefix` | `prefixo` |
  | `AtributoXml`, `TextoXml` | `value` | `valor` |
  | `NoXml` | `type` | `tipo` |
  | `NoXml` | `start` | `inicio` |
  | `NoXml` | `end` | `fim` |
  | `ElementoXml`, `MutableElement` | `attributes` | `atributos` |
  | `ElementoXml`, `MutableElement` | `children` | `filhos` |
  | `ElementoXml` | `parent` | `pai` |
  | `ElementoXml` | `openEnd` | `fimDaAbertura` |
  | `ElementoXml` | `contentEnd` | `fimDoConteudo` |
  | `ElementoXml` | `selfClosing` | `autoFechado` |
  | `InstrucaoDeProcessamentoXml` | `target` | `alvo` |
  | `InstrucaoDeProcessamentoXml` | `data` | `dados` |
  | `DocumentoXml` | `source` | `texto` |
  | `DocumentoXml` | `root` | `raiz` |
  | `AssinaturaPreparada` | `template` | `modelo` |
  | `AssinaturaPreparada` | `placeholder` | `marcador` |
  | `AssinaturaPreparada` | `insertedAt` | `inseridaEm` |
  | `AssinaturaPreparada` | `referenced` | `referenciado` |
  | `PrepararAssinaturaOpcoes` | `certificateDer` | `certificadoDer` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ResultadoSefaz` | `'authorized'` | `'autorizado'` |
  | `ResultadoSefaz` | `'rejected'` | `'recusado'` |
  | `ResultadoSefaz` | `'denied'` | `'denegado'` |
  | `ResultadoSefaz` | `'pending'` | `'pendente'` |
  | `AssinadorDeDados` | `'data'` | `'dados'` |
  | `TipoAssinador` | `'data'` | `'dados'` |
  | `MotivoFalhaConferencia` | `'parse'` | `'leitura'` |
  | `NoXml` | `'element'` | `'elemento'` |
  | `NoXml` | `'text'` | `'texto'` |
  | `NoXml` | `'pi'` | `'instrucao'` |
  | `MotivoFalhaAssinaturaXml` | `'placeholder-no-documento'` | `'marcador-no-documento'` |
  | `MotivoFalhaAssinaturaXml` | `'placeholder-ausente'` | `'marcador-ausente'` |
  | `ErroSinete` | `'SineteError'` | `'ErroSinete'` |
  | `ErroDeConfiguracao` | `'ConfigError'` | `'ErroDeConfiguracao'` |
  | `ErroDeValidacao` | `'ValidationError'` | `'ErroDeValidacao'` |
  | `ErroNaoSuportado` | `'UnsupportedError'` | `'ErroNaoSuportado'` |
  | `ErroServicoNaoOferecido` | `'ServicoNaoOferecidoError'` | `'ErroServicoNaoOferecido'` |
  | `ErroDeTempoEsgotado` | `'TimeoutError'` | `'ErroDeTempoEsgotado'` |
  | `ErroRespostaInvalida` | `'ProtocolError'` | `'ErroRespostaInvalida'` |
  | `ErroSefaz` | `'SefazError'` | `'ErroSefaz'` |
  | `ErroXml` | `'XmlError'` | `'ErroXml'` |
  | `ErroAssinaturaXml` | `'XmlSignatureError'` | `'ErroAssinaturaXml'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/ufs.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/ufs.json` | `version` | `versao` |
  | `data/ufs.json` | `sources` | `fontes` |
  | `data/ufs.json` | `title` | `titulo` |
  | `data/ufs.json` | `retrievedAt` | `coletadoEm` |
  | `data/ie.json` | `title` | `titulo` |
  | `data/ie.json` | `retrievedAt` | `coletadoEm` |
  | `data/rejeicoes.json` | `title` | `titulo` |
  | `data/rejeicoes.json` | `retrievedAt` | `coletadoEm` |
  | `data/rejeicoes-mdfe.json` | `title` | `titulo` |
  | `data/rejeicoes-mdfe.json` | `retrievedAt` | `coletadoEm` |
  | `data/nfse-erros.json` | `title` | `titulo` |
  | `data/nfse-erros.json` | `retrievedAt` | `coletadoEm` |
  | `data/cstat.json` | `probableCause` | `causaProvavel` |
  | `data/cstat.json` | `suggestedFix` | `comoCorrigir` |
  | `data/cstat.json` | `source` | `fonte` |
  
  Também mudam nesta versão:
  
  - Chaves de `detalhes`: `issues` → `ocorrencias` (`ErroDeValidacao`), `reason` → `motivo` e `offset` → `posicao` (`ErroXml`, `ErroAssinaturaXml`), `instant` → `instante` (relógios), `offsetMinutes` → `deslocamentoMin` (`formatarDataHoraComFuso`), `status` → `tipo` (`ErroSefaz`).
  - A mensagem do `ErroXml` diz `(posição N)`.
  - Parâmetros: `criarAutorizado(resposta, valor)`, `criarRecusado(resposta, dica?)`, `criarDenegado(resposta, valor)`, `criarPendente(resposta, opcoes?)`, `tratarResultado(o, tratadores)`, `ok(valor)`, `falha(erro)`, `eh*(valor)`, `lerXml(texto)`, `relogioManual(inicio)`, `c14n(el, opcoes?)`, `assinarXml(xml, opcoes, assinador)`.
  - `src/data/ufs.json`: `notes` → `notas`.
  - `ProtocolError` virou `ErroRespostaInvalida` (o `code` continua `resposta_invalida`), e `SineteError.docs` virou `ErroSinete.pagina`. Os métodos e níveis do `Logger` (`debug`, `info`, `warn`, `error`, `child`) ficam em inglês (exceção 3 do ADR 0015).
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - O `name` do `ErroDa` passa a ser `'ErroDa'`.
  - `detalhes` dos erros: `ecc` → `nivelDeCorrecao` (QR Code grande demais) e `use` → `usar` (DANFE NFC-e de um modelo 55).
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `DanfeError` | `ErroDa` |
  | `DanfeErrorCode` | `CodigoErroDa` |
  | `QrEcc` | `NivelCorrecaoQr` |
  | `QrOptions` | `QrOpcoes` |
  | `qrMatrix` | `matrizQr` |
  | `BobinaOptions` | `BobinaOpcoes` |
  | `CommonOptions` | `DaOpcoes` |
  | `DacceOptions` | `DacceOpcoes` |
  | `DamdfeOptions` | `DamdfeOpcoes` |
  | `DanfeA4Options` | `DanfeA4Opcoes` |
  | `DanfseOptions` | `DanfseOpcoes` |
  | `SimplificadoOptions` | `SimplificadoOpcoes` |
  | `DanfceOptions` | `DanfceOpcoes` |
  | `DanfeOptions` | `DanfeOpcoes` |
  | `BarsOp` | `OpBarras` |
  | `Doc` | `Documento` |
  | `DocImage` | `ImagemDoDocumento` |
  | `FitStats` | `EstatisticasDeEncaixe` |
  | `FontName` | `NomeDaFonte` |
  | `ImageOp` | `OpImagem` |
  | `LineOp` | `OpLinha` |
  | `Page` | `Pagina` |
  | `QrOp` | `OpQr` |
  | `RectOp` | `OpRetangulo` |
  | `TextOp` | `OpTexto` |
  | `toHtml` | `gerarHtml` |
  | `toSvg` | `gerarSvg` |
  | `PdfOptions` | `PdfOpcoes` |
  | `toPdf` | `gerarPdf` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ErroDa` | `constructor.options` | `constructor.opcoes` |
  | `code128C` | `digits` | `digitos` |
  | `QrOpcoes` | `ecc` | `nivelDeCorrecao` |
  | `QrOpcoes` | `mask` | `mascara` |
  | `matrizQr` | `text` | `texto` |
  | `matrizQr`, `gerarPdf`, `danfe`, `danfce`, `damdfe` e mais 2 | `options` | `opcoes` |
  | `OpBarras` | `module` | `modulo` |
  | `OpBarras` | `widths` | `larguras` |
  | `Documento` | `title` | `titulo` |
  | `Documento` | `pages` | `paginas` |
  | `Documento` | `images` | `imagens` |
  | `Documento` | `stats` | `estatisticas` |
  | `ImagemDoDocumento` | `format` | `formato` |
  | `ImagemDoDocumento` | `width` | `largura` |
  | `ImagemDoDocumento` | `height` | `altura` |
  | `OpImagem` | `ref` | `imagem` |
  | `OpLinha`, `OpRetangulo` | `dash` | `tracejado` |
  | `OpLinha`, `OpTexto` | `gray` | `cinza` |
  | `OpQr`, `OpTexto` | `size` | `tamanho` |
  | `OpQr` | `modules` | `modulos` |
  | `OpRetangulo` | `stroke` | `contorno` |
  | `OpRetangulo` | `fill` | `preenchimento` |
  | `OpTexto` | `font` | `fonte` |
  | `OpTexto` | `rot` | `rotacao` |
  | `gerarHtml`, `gerarSvg`, `gerarPdf` | `doc` | `documento` |
  | `gerarSvg` | `page` | `pagina` |
  | `PdfOpcoes` | `compress` | `comprimir` |
  | `PdfOpcoes` | `info` | `informacoes` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `OpBarras` | `'bars'` | `'barras'` |
  | `OpImagem` | `'image'` | `'imagem'` |
  | `OpLinha` | `'line'` | `'linha'` |
  | `OpRetangulo` | `'rect'` | `'retangulo'` |
  | `OpTexto` | `'text'` | `'texto'` |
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
- 84080ad: O subpath `/bundled` passa a `/embarcado` (ADR 0015, fase 3): `@sinete/ibs-cbs-dados/embarcado` e `sinete/ibs-cbs-dados/embarcado`. Sem alias: quem importa o subpath antigo troca o caminho ao atualizar.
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
- 2a46db6: Nomes da API pública em português (ADR 0015, fase 2). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `ActorClassTribRecord` | `RegistroAtorClassTrib` |
  | `ActorGroupRecord` | `RegistroGrupoDeAtores` |
  | `ActorRecord` | `RegistroAtor` |
  | `ActorRole` | `PapelDoAtor` |
  | `AnnexRecord` | `RegistroAnexo` |
  | `ApplicabilityRecord` | `RegistroAplicabilidade` |
  | `ByTributo` | `PorTributo` |
  | `CbsTransferRecord` | `RegistroTransferenciaCbs` |
  | `ClassTribCredit` | `CreditoClassTrib` |
  | `ClassTribGroups` | `GruposClassTrib` |
  | `ClassTribLegal` | `BaseLegalClassTrib` |
  | `ClassTribRecord` | `RegistroClassTrib` |
  | `CredPresCalculation` | `CalculoCredPres` |
  | `CredPresGroups` | `GruposCredPres` |
  | `CredPresRates` | `AliquotasCredPres` |
  | `CredPresRecord` | `RegistroCredPres` |
  | `CstGroups` | `GruposCst` |
  | `CstRecord` | `RegistroCst` |
  | `DataSource` | `FonteDoDataset` |
  | `DatasetBundle` | `BundleDoDataset` |
  | `DatasetManifest` | `ManifestoDoDataset` |
  | `DatasetTables` | `TabelasDoDataset` |
  | `DfeLink` | `VinculoDfe` |
  | `DfeTypeRecord` | `RegistroTipoDfe` |
  | `Family` | `Familia` |
  | `FixedRateRecord` | `RegistroAliquotaFixa` |
  | `GovPurchaseReducerRecord` | `RegistroRedutorCompraGov` |
  | `Indicator` | `Indicador` |
  | `IsoDate` | `DataIso` |
  | `LegalBasis` | `BaseLegal` |
  | `NfseNbsRecord` | `RegistroNfseNbs` |
  | `Nomenclature` | `Nomenclatura` |
  | `PrefixException` | `ExcecaoDePrefixo` |
  | `RateKind` | `TipoDeAliquota` |
  | `ReductionRecord` | `RegistroReducao` |
  | `SourceId` | `IdDaFonte` |
  | `TableManifest` | `ManifestoDaTabela` |
  | `TableName` | `NomeDaTabela` |
  | `TreatmentExpressions` | `ExpressoesDoTratamento` |
  | `TreatmentFlags` | `IndicadoresDoTratamento` |
  | `TreatmentLink` | `VinculoTratamento` |
  | `TreatmentRecord` | `RegistroTratamento` |
  | `Validity` | `Vigencia` |
  | `ActorFilter` | `FiltroDeAtores` |
  | `ClassTribFilter` | `FiltroClassTrib` |
  | `CredPresInForce` | `CredPresVigente` |
  | `DATA_SCHEMA_VERSION` | `VERSAO_DO_FORMATO_DOS_DADOS` |
  | `IbsCbsDataset` | `DatasetIbsCbs` |
  | `TABLE_NAMES` | `NOMES_DAS_TABELAS` |
  | `TaxContent` | `ConteudoTributario` |
  | `contentVersionOf` | `versaoDoConteudo` |
  | `loadDataset` | `carregarDataset` |
  | `verifyDataset` | `conferirDataset` |
  | `Applicability` | `Aplicabilidade` |
  | `ApplicabilityResult` | `ResultadoAplicabilidade` |
  | `applicability` | `aplicabilidade` |
  | `canonicalJson` | `jsonCanonico` |
  | `canonicalTable` | `tabelaCanonica` |
  | `BRASILIA_OFFSET_MINUTES` | `DESLOCAMENTO_BRASILIA_MIN` |
  | `civilDate` | `dataCivil` |
  | `inForce` | `vigente` |
  | `isIsoDate` | `ehDataIso` |
  | `requireIsoDate` | `exigirDataIso` |
  | `ChangeKind` | `TipoDeMudanca` |
  | `DatasetDiff` | `DiferencaDeDatasets` |
  | `FieldChange` | `MudancaDeCampo` |
  | `RecordChange` | `MudancaDeRegistro` |
  | `TableDiff` | `DiferencaDeTabela` |
  | `changeKind` | `tipoDeMudanca` |
  | `diffDatasets` | `compararDatasets` |
  | `formatDiff` | `formatarDiferenca` |
  | `IbsCbsDataError` | `ErroDadosIbsCbs` |
  | `IbsCbsDataErrorCode` | `CodigoErroDadosIbsCbs` |
  | `BUNDLED_DATASET` | `DATASET_EMBARCADO` |
  | `bundledDataset` | `datasetEmbarcado` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `DatasetIbsCbs` | `at.date` | `em.data` |
  | `ConteudoTributario` | `cst.code` | `cst.codigo` |
  | `ConteudoTributario` | `cst.family` | `cst.familia` |
  | `ConteudoTributario` | `classTrib.code` | `classTrib.codigo` |
  | `ConteudoTributario` | `classTrib.family` | `classTrib.familia` |
  | `ConteudoTributario` | `classTribs.filter` | `classTribs.filtro` |
  | `ConteudoTributario` | `credPres.code` | `credPres.codigo` |
  | `ConteudoTributario` | `byActors.filter` | `porAtores.filtro` |
  | `DiferencaDeDatasets` | `from.dataVersion` | `de.versaoDosDados` |
  | `DiferencaDeDatasets` | `from.sources` | `de.fontes` |
  | `DiferencaDeDatasets` | `to.dataVersion` | `para.versaoDosDados` |
  | `DiferencaDeDatasets` | `to.sources` | `para.fontes` |
  | `ErroDadosIbsCbs` | `constructor.options` | `constructor.opcoes` |
  | `ResultadoAplicabilidade` | `result` | `resultado` |
  | `ResultadoAplicabilidade` | `matched` | `casou` |
  | `ResultadoAplicabilidade` | `excludedBy` | `excluidoPor` |
  | `aplicabilidade` | `links` | `vinculos` |
  | `aplicabilidade`, `RegistroClassTrib`, `RegistroCredPres`, `RegistroCst` | `code` | `codigo` |
  | `aplicabilidade`, `vigente`, `FonteDoDataset` | `date` | `data` |
  | `aplicabilidade` | `fullLength` | `tamanhoCompleto` |
  | `jsonCanonico`, `ehDataIso`, `exigirDataIso` | `value` | `valor` |
  | `tabelaCanonica`, `ManifestoDaTabela` | `records` | `registros` |
  | `FiltroDeAtores` | `supplier` | `fornecedor` |
  | `FiltroDeAtores` | `buyer` | `adquirente` |
  | `FiltroClassTrib`, `RegistroAplicabilidade`, `RegistroClassTrib`, `RegistroCst` | `family` | `familia` |
  | `CredPresVigente` | `record` | `registro` |
  | `DatasetIbsCbs`, `versaoDoConteudo`, `BundleDoDataset` | `manifest` | `manifesto` |
  | `DatasetIbsCbs`, `DiferencaDeDatasets`, `BundleDoDataset`, `ManifestoDoDataset` | `tables` | `tabelas` |
  | `DatasetIbsCbs` | `contentVersion` | `versaoDoConteudo` |
  | `DatasetIbsCbs` | `at` | `em` |
  | `ConteudoTributario` | `asOf` | `dataDeReferencia` |
  | `ConteudoTributario` | `cstOf` | `cstDe` |
  | `ConteudoTributario`, `VinculoTratamento` | `treatment` | `tratamento` |
  | `ConteudoTributario` | `reduction` | `reducao` |
  | `ConteudoTributario` | `fixedRate` | `aliquotaFixa` |
  | `ConteudoTributario` | `allowedIn` | `permitidoEm` |
  | `ConteudoTributario` | `applicableNcm` | `ncmAplicavel` |
  | `ConteudoTributario` | `applicableNbs` | `nbsAplicavel` |
  | `ConteudoTributario` | `byActors` | `porAtores` |
  | `ConteudoTributario`, `RegistroAtorClassTrib` | `actor` | `ator` |
  | `ConteudoTributario`, `RegistroAnexo`, `RegistroClassTrib` | `annex` | `anexo` |
  | `ConteudoTributario` | `dfeType` | `tipoDfe` |
  | `ConteudoTributario`, `TabelasDoDataset` | `govPurchaseReducer` | `redutorCompraGov` |
  | `ConteudoTributario` | `cbsTransferPercent` | `percentualTransferenciaCbs` |
  | `dataCivil` | `instant` | `instante` |
  | `dataCivil` | `offsetMinutes` | `deslocamentoMin` |
  | `vigente`, `RegistroAtorClassTrib`, `RegistroGrupoDeAtores`, `RegistroAtor`, `RegistroAnexo` e mais 14 | `validity` | `vigencia` |
  | `exigirDataIso` | `what` | `oQue` |
  | `DiferencaDeDatasets`, `MudancaDeCampo` | `from` | `de` |
  | `DiferencaDeDatasets`, `MudancaDeCampo` | `to` | `para` |
  | `DiferencaDeDatasets` | `schemaChanged` | `formatoMudou` |
  | `DiferencaDeDatasets` | `unchanged` | `inalteradas` |
  | `MudancaDeCampo`, `tipoDeMudanca` | `path` | `caminho` |
  | `MudancaDeCampo`, `FonteDoDataset` | `kind` | `tipo` |
  | `MudancaDeRegistro`, `RegistroAtorClassTrib`, `RegistroGrupoDeAtores`, `RegistroAtor`, `RegistroAnexo` e mais 9 | `key` | `chave` |
  | `MudancaDeRegistro` | `fields` | `campos` |
  | `DiferencaDeTabela` | `table` | `tabela` |
  | `DiferencaDeTabela` | `added` | `incluidos` |
  | `DiferencaDeTabela` | `removed` | `removidos` |
  | `DiferencaDeTabela` | `changed` | `alterados` |
  | `DiferencaDeTabela` | `kinds` | `tipos` |
  | `formatarDiferenca` | `diff` | `diferenca` |
  | `formatarDiferenca` | `limit` | `limite` |
  | `RegistroAtorClassTrib` | `role` | `papel` |
  | `RegistroAtorClassTrib`, `RegistroAplicabilidade`, `RegistroNfseNbs` | `classTribKey` | `chaveClassTrib` |
  | `RegistroGrupoDeAtores`, `RegistroAtor`, `RegistroAnexo`, `RegistroClassTrib`, `RegistroCredPres` e mais 3 | `description` | `descricao` |
  | `RegistroGrupoDeAtores`, `RegistroAtor` | `order` | `ordem` |
  | `RegistroAtor` | `group` | `grupo` |
  | `RegistroAnexo`, `BaseLegal` | `text` | `texto` |
  | `RegistroAplicabilidade`, `ExcecaoDePrefixo` | `prefix` | `prefixo` |
  | `RegistroAplicabilidade` | `annexItem` | `itemDoAnexo` |
  | `RegistroAplicabilidade` | `exceptions` | `excecoes` |
  | `RegistroTransferenciaCbs` | `percent` | `percentual` |
  | `CreditoClassTrib` | `buyerCbs` | `adquirenteCbs` |
  | `CreditoClassTrib` | `buyerIbs` | `adquirenteIbs` |
  | `CreditoClassTrib` | `presumedSupplier` | `presumidoFornecedor` |
  | `CreditoClassTrib` | `presumedBuyer` | `presumidoAdquirente` |
  | `CreditoClassTrib` | `priorOperation` | `operacaoAnterior` |
  | `BaseLegalClassTrib` | `link` | `url` |
  | `BaseLegalClassTrib` | `basis` | `fundamento` |
  | `RegistroClassTrib`, `ManifestoDaTabela` | `name` | `nome` |
  | `RegistroClassTrib` | `rateKind` | `tipoDeAliquota` |
  | `RegistroClassTrib` | `nomenclature` | `nomenclatura` |
  | `RegistroClassTrib` | `credit` | `credito` |
  | `RegistroClassTrib`, `RegistroCredPres`, `RegistroCst` | `groups` | `grupos` |
  | `RegistroClassTrib`, `TabelasDoDataset` | `treatments` | `tratamentos` |
  | `RegistroClassTrib` | `reductions` | `reducoes` |
  | `RegistroClassTrib` | `fixedRates` | `aliquotasFixas` |
  | `RegistroClassTrib` | `updatedAt` | `atualizadoEm` |
  | `RegistroClassTrib`, `RegistroCredPres`, `RegistroCst`, `ManifestoDoDataset` | `sources` | `fontes` |
  | `CalculoCredPres` | `impediment` | `impedimento` |
  | `RegistroCredPres` | `viaDocument` | `viaDocumento` |
  | `RegistroCredPres` | `viaEvent` | `viaEvento` |
  | `RegistroCredPres` | `deductsFromTax` | `deduzDoTributo` |
  | `RegistroCredPres` | `rates` | `aliquotas` |
  | `RegistroCredPres` | `referencedClassTrib` | `classTribReferenciado` |
  | `RegistroCredPres` | `calculation` | `calculo` |
  | `FonteDoDataset` | `title` | `titulo` |
  | `FonteDoDataset` | `version` | `versao` |
  | `FonteDoDataset` | `notes` | `notas` |
  | `ManifestoDoDataset` | `dataSchemaVersion` | `versaoDoFormato` |
  | `ManifestoDoDataset` | `dataVersion` | `versaoDosDados` |
  | `ManifestoDoDataset` | `knownAt` | `conhecidoEm` |
  | `ManifestoDoDataset` | `datasetSha256` | `sha256DoDataset` |
  | `TabelasDoDataset` | `ncmApplicability` | `aplicabilidadeNcm` |
  | `TabelasDoDataset` | `nbsApplicability` | `aplicabilidadeNbs` |
  | `TabelasDoDataset` | `annexes` | `anexos` |
  | `TabelasDoDataset` | `actorGroups` | `gruposDeAtores` |
  | `TabelasDoDataset` | `actors` | `atores` |
  | `TabelasDoDataset` | `actorClassTrib` | `atorClassTrib` |
  | `TabelasDoDataset` | `dfeTypes` | `tiposDfe` |
  | `TabelasDoDataset` | `cbsTransfer` | `transferenciaCbs` |
  | `RegistroAliquotaFixa` | `rate` | `aliquota` |
  | `BaseLegal` | `short` | `resumo` |
  | `BaseLegal` | `reference` | `referencia` |
  | `RegistroTratamento` | `expr` | `expressao` |
  | `RegistroTratamento` | `flags` | `indicadores` |
  | `Vigencia` | `from` | `inicio` |
  | `Vigencia` | `to` | `fim` |
  | `DiferencaDeDatasets` | `de.datasetSha256` | `de.sha256DoDataset` |
  | `DiferencaDeDatasets` | `para.datasetSha256` | `para.sha256DoDataset` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `Aplicabilidade` | `'yes'` | `'sim'` |
  | `Aplicabilidade` | `'no'` | `'nao'` |
  | `Aplicabilidade` | `'not-restricted'` | `'sem-restricao'` |
  | `Aplicabilidade` | `'incomplete'` | `'incompleta'` |
  | `Indicador` | `'required'` | `'obrigatorio'` |
  | `Indicador` | `'allowed'` | `'permitido'` |
  | `Indicador` | `'forbidden'` | `'vedado'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/classTrib.json`, `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json` e mais 10 | `validity` | `vigencia` |
  | `data/classTrib.json` | `rate` | `aliquota` |
  | `data/classTrib.json` | `treatment` | `tratamento` |
  | `data/classTrib.json` | `reference` | `referencia` |
  | `data/classTrib.json` | `short` | `resumo` |
  | `data/classTrib.json`, `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json` e mais 10 | `text` | `texto` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `from` | `inicio` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `to` | `fim` |
  | `data/classTrib.json` | `buyerCbs` | `adquirenteCbs` |
  | `data/classTrib.json` | `buyerIbs` | `adquirenteIbs` |
  | `data/classTrib.json` | `presumedBuyer` | `presumidoAdquirente` |
  | `data/classTrib.json` | `presumedSupplier` | `presumidoFornecedor` |
  | `data/classTrib.json` | `priorOperation` | `operacaoAnterior` |
  | `data/classTrib.json` | `basis` | `fundamento` |
  | `data/credPres.json` | `impediment` | `impedimento` |
  | `data/manifest.json` | `date` | `data` |
  | `data/manifest.json` | `kind` | `tipo` |
  | `data/manifest.json` | `notes` | `notas` |
  | `data/manifest.json` | `title` | `titulo` |
  | `data/manifest.json` | `version` | `versao` |
  | `data/manifest.json`, `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json` e mais 10 | `name` | `nome` |
  | `data/manifest.json` | `records` | `registros` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `key` | `chave` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `description` | `descricao` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `order` | `ordem` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `group` | `grupo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `annex` | `anexo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `percent` | `percentual` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `code` | `codigo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `family` | `familia` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `credit` | `credito` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `groups` | `grupos` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `fixedRates` | `aliquotasFixas` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `reductions` | `reducoes` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `treatments` | `tratamentos` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `rateKind` | `tipoDeAliquota` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `nomenclature` | `nomenclatura` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `updatedAt` | `atualizadoEm` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `sources` | `fontes` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `actor` | `ator` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `role` | `papel` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `classTribKey` | `chaveClassTrib` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `calculation` | `calculo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `deductsFromTax` | `deduzDoTributo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `rates` | `aliquotas` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `referencedClassTrib` | `classTribReferenciado` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `viaDocument` | `viaDocumento` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `viaEvent` | `viaEvento` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `annexItem` | `itemDoAnexo` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `exceptions` | `excecoes` |
  | `data/actorClassTrib.json`, `data/actorGroups.json`, `data/actors.json`, `data/annexes.json`, `data/cbsTransfer.json` e mais 10 | `prefix` | `prefixo` |
  | `data/manifest.json` | `dataSchemaVersion` | `versaoDoFormato` |
  | `data/manifest.json` | `dataVersion` | `versaoDosDados` |
  | `data/manifest.json` | `datasetSha256` | `sha256DoDataset` |
  | `data/manifest.json` | `knownAt` | `conhecidoEm` |
  | `data/manifest.json` | `tables` | `tabelas` |
  Arquivos de dados renomeados em `src/data/`:
  
  | Antigo | Novo |
  |---|---|
  | `treatments.json` | `tratamentos.json` |
  | `ncmApplicability.json` | `aplicabilidadeNcm.json` |
  | `nbsApplicability.json` | `aplicabilidadeNbs.json` |
  | `annexes.json` | `anexos.json` |
  | `actorGroups.json` | `gruposDeAtores.json` |
  | `actors.json` | `atores.json` |
  | `actorClassTrib.json` | `atorClassTrib.json` |
  | `dfeTypes.json` | `tiposDfe.json` |
  | `govPurchaseReducer.json` | `redutorCompraGov.json` |
  | `cbsTransfer.json` | `transferenciaCbs.json` |
  
  Também mudam nesta versão:
  
  - `VERSAO_DO_FORMATO_DOS_DADOS` (antes `DATA_SCHEMA_VERSION`) sobe para 2: um bundle da 0.1.x é recusado com `ibscbs_dados_versao_incompativel`. Os hashes do `manifest.json` foram recalculados sobre as chaves novas.
  - Os indicadores de grupo passam de `forbidden`, `required` e `allowed` para `vedado`, `obrigatorio` e `permitido`.
  - `name` de cada classe de erro é o nome novo da classe (`ErroDadosIbsCbs`).
  - Chaves de `detalhes`: `dataSchemaVersion` → `versaoDoFormato`, `supported` → `suportada`, `table` → `tabela`, `key` → `chave`, `missing` → `ausentes`, `extra` → `sobrando`, `expected` → `esperado`, `got` → `obtido`, `value` → `valor`.
- 2a46db6: Nomes da API pública em português (ADR 0015, fase 2). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `RateUnknownError` | `ErroAliquotaDesconhecida` |
  | `RatesDataError` | `ErroDadosDeAliquotas` |
  | `RATES_SCHEMA_VERSION` | `VERSAO_DO_FORMATO_DAS_ALIQUOTAS` |
  | `RATES_TABLE` | `TABELA_ALIQUOTAS` |
  | `isSimulated` | `ehSimulada` |
  | `officialRates` | `aliquotasOficiais` |
  | `requireRate` | `exigirAliquota` |
  | `withOverrides` | `comAliquotasInformadas` |
  | `IsoDate` | `DataIso` |
  | `NominalRates` | `AliquotasNominais` |
  | `Place` | `Local` |
  | `RATE_TRIBUTOS` | `TRIBUTOS_DAS_ALIQUOTAS` |
  | `Rate` | `Aliquota` |
  | `RateOverride` | `AliquotaInformada` |
  | `RateProvider` | `ProvedorDeAliquotas` |
  | `RateSource` | `FonteDaAliquota` |
  | `RateStatus` | `SituacaoDaAliquota` |
  | `RateTributo` | `TributoDaAliquota` |
  | `RatesTable` | `TabelaDeAliquotas` |
  | `ReferenceRateRecord` | `RegistroAliquotaDeReferencia` |
  | `StandardRateRecord` | `RegistroAliquotaPadrao` |
  | `Validity` | `Vigencia` |
  | `CalculateOptions` | `CalcularOpcoes` |
  | `calculate` | `calcular` |
  | `calculateAt` | `calcularEm` |
  | `ClassificationError` | `ErroClassificacao` |
  | `ClassificationReason` | `MotivoErroClassificacao` |
  | `ExpressionError` | `ErroExpressao` |
  | `UnsupportedRegime` | `RegimeNaoSuportado` |
  | `UnsupportedRegimeError` | `ErroRegimeNaoSuportado` |
  | `EXPRESSION_VARIABLES` | `VARIAVEIS_DAS_EXPRESSOES` |
  | `INTERNAL_SCALE` | `ESCALA_INTERNA` |
  | `Variables` | `Variaveis` |
  | `checkExpression` | `conferirExpressao` |
  | `evaluate` | `avaliar` |
  | `fromPercent` | `dePercentual` |
  | `money` | `dinheiro` |
  | `percent` | `percentual` |
  | `toPercent` | `paraPercentual` |
  | `GovValues` | `ValoresCompraGov` |
  | `REDISTRIBUTION_FROM` | `REDISTRIBUICAO_A_PARTIR_DE` |
  | `enteOf` | `enteDe` |
  | `redistribute` | `redistribuir` |
  | `AppliedRate` | `AliquotaAplicada` |
  | `ClassifiedItem` | `ItemClassificado` |
  | `ClassifiedOperation` | `OperacaoClassificada` |
  | `GovernmentPurchase` | `CompraGovernamental` |
  | `InformedRates` | `AliquotasInformadas` |
  | `OperationPlace` | `LocalDaOperacao` |
  | `PresumedCredit` | `CreditoPresumido` |
  | `PresumedCreditTributo` | `CreditoPresumidoTributo` |
  | `RateOrigin` | `OrigemDaAliquota` |
  | `RegularTaxation` | `TributacaoRegular` |
  | `TraceEntry` | `EntradaDoRastro` |
  | `ZfmPresumedCredit` | `CreditoPresumidoZfm` |
  | `ConstrainOptions` | `RestringirOpcoes` |
  | `ItemConstraints` | `RestricoesDoItem` |
  | `candidateOf` | `candidatoDe` |
  | `constrain` | `restringir` |
  | `constrainAt` | `restringirEm` |
  | `factDate` | `dataDoFato` |
  | `DEFAULT_RESOLVERS` | `RESOLVEDORES_PADRAO` |
  | `DetermineAtOptions` | `DeterminarEmOpcoes` |
  | `DetermineOptions` | `DeterminarOpcoes` |
  | `ItemInput` | `EntradaDoItem` |
  | `OperationInput` | `EntradaDaOperacao` |
  | `askUser` | `perguntarAoUsuario` |
  | `determine` | `determinar` |
  | `determineAt` | `determinarEm` |
  | `fromProfile` | `doPerfil` |
  | `questionId` | `idDaPergunta` |
  | `toClassified` | `paraClassificado` |
  | `uniqueCandidate` | `candidatoUnico` |
  | `DeterminationError` | `ErroDeterminacao` |
  | `DeterminationReason` | `MotivoErroDeterminacao` |
  | `ACTOR_RURAL_PRODUCER_NON_CONTRIBUTOR` | `ATOR_PRODUTOR_RURAL_NAO_CONTRIBUINTE` |
  | `LEGAL_RULES` | `REGRAS_LEGAIS` |
  | `AppliedRule` | `RegraAplicada` |
  | `Candidate` | `Candidato` |
  | `Determination` | `Determinacao` |
  | `Exclusion` | `Exclusao` |
  | `ExclusionReason` | `MotivoDaExclusao` |
  | `ItemDetermination` | `DeterminacaoDoItem` |
  | `ItemFacts` | `FatosDoItem` |
  | `ItemProfile` | `PerfilDoItem` |
  | `LegalOutcome` | `ResultadoRegraLegal` |
  | `LegalRule` | `RegraLegal` |
  | `LegalRuleContext` | `ContextoRegraLegal` |
  | `OperationFacts` | `FatosDaOperacao` |
  | `OperationKind` | `TipoDeOperacao` |
  | `PartyFacts` | `FatosDaParte` |
  | `Provenance` | `Procedencia` |
  | `Question` | `Pergunta` |
  | `QuestionOption` | `OpcaoDaPergunta` |
  | `ResolveContext` | `ContextoDoResolvedor` |
  | `Resolver` | `Resolvedor` |
  | `ResolverOutcome` | `ResultadoDoResolvedor` |
  | `NOT_IMPLEMENTED` | `NAO_IMPLEMENTADAS` |
  | `NT_TABLES` | `TABELAS_NT` |
  | `RULES` | `REGRAS` |
  | `Report` | `Relatar` |
  | `Rule` | `Regra` |
  | `RuleContext` | `ContextoDaRegra` |
  | `Activation` | `Ativacao` |
  | `NotImplemented` | `NaoImplementada` |
  | `NtTables` | `TabelasNt` |
  | `RuleMeta` | `DescricaoDaRegra` |
  | `RulesDocument` | `DocumentoDasRegras` |
  | `RulesItem` | `ItemDasRegras` |
  | `ValidationReport` | `RelatorioDeValidacao` |
  | `Violation` | `Violacao` |
  | `ValidateOptions` | `ValidarOpcoes` |
  | `documentFromRoc` | `documentoDoRoc` |
  | `isActive` | `ativa` |
  | `validate` | `validar` |
  | `ItemResult` | `ResultadoDoItem` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ProvedorDeAliquotas` | `nominal.date` | `nominal.data` |
  | `ProvedorDeAliquotas` | `nominal.place` | `nominal.local` |
  | `ProvedorDeAliquotas` | `reference.date` | `referencia.data` |
  | `ErroDadosDeAliquotas`, `ErroAliquotaDesconhecida`, `ErroClassificacao`, `ErroRegimeNaoSuportado`, `ErroDeterminacao` | `constructor.options` | `constructor.opcoes` |
  | `ErroAliquotaDesconhecida` | `constructor.date` | `constructor.data` |
  | `ErroClassificacao`, `ErroDeterminacao` | `constructor.reason` | `constructor.motivo` |
  | `calcularEm` | `options.rates` | `opcoes.aliquotas` |
  | `calcularEm` | `options.date` | `opcoes.data` |
  | `ErroExpressao` | `constructor.expression` | `constructor.expressao` |
  | `DeterminacaoDoItem` | `decided.candidate` | `decidido.candidato` |
  | `DeterminacaoDoItem` | `decided.provenance` | `decidido.procedencia` |
  | `RegraLegal` | `validity.from` | `vigencia.inicio` |
  | `RegraLegal` | `validity.to` | `vigencia.fim` |
  | `RegraLegal` | `apply.ctx` | `aplicar.contexto` |
  | `Resolvedor` | `resolve.ctx` | `resolver.contexto` |
  | `paraClassificado` | `item.candidate` | `item.candidato` |
  | `TabelasNt` | `source.title` | `fonte.titulo` |
  | `TabelasNt` | `source.version` | `fonte.versao` |
  | `TabelasNt` | `source.published` | `fonte.publicadaEm` |
  | `TabelasNt` | `cbsZeroExcludedNcm.prefixes` | `ncmExcluidosDaCbsZero.prefixos` |
  | `TabelasNt` | `cbsZeroExcludedNcm.allowedWithin` | `ncmExcluidosDaCbsZero.permitidoDentroDe` |
  | `TabelasNt` | `cbsZeroExcludedNcm.note` | `ncmExcluidosDaCbsZero.nota` |
  | `Regra` | `check.ctx` | `conferir.contexto` |
  | `Regra` | `check.report` | `conferir.relatar` |
  | `documentoDoRoc` | `ident.items` | `identificacao.itens` |
  | `Aliquota`, `RegistroAliquotaDeReferencia`, `AliquotaAplicada` | `status` | `situacao` |
  | `Aliquota`, `AliquotaInformada`, `AliquotaAplicada`, `dePercentual`, `dinheiro`, `percentual` | `value` | `valor` |
  | `Aliquota`, `TabelaDeAliquotas`, `RegistroAliquotaDeReferencia`, `RegistroAliquotaPadrao` | `sources` | `fontes` |
  | `Aliquota`, `RegistroAliquotaDeReferencia`, `RegraLegal`, `DescricaoDaRegra` | `note` | `nota` |
  | `Aliquota`, `AliquotaInformada`, `AliquotaAplicada`, `AliquotasInformadas`, `ErroClassificacao` e mais 3 | `reason` | `motivo` |
  | `Aliquota`, `AliquotaInformada`, `RegistroAliquotaDeReferencia`, `RegistroAliquotaPadrao`, `RegraLegal` | `validity` | `vigencia` |
  | `AliquotaInformada`, `OperacaoClassificada`, `EntradaDaOperacao` | `place` | `local` |
  | `AliquotaInformada` | `applies` | `aplicaA` |
  | `AliquotaInformada`, `RegraAplicada`, `Exclusao`, `RegraLegal`, `Procedencia` e mais 3 | `source` | `fonte` |
  | `ProvedorDeAliquotas`, `TabelaDeAliquotas` | `reference` | `referencia` |
  | `FonteDaAliquota`, `RegraLegal`, `DescricaoDaRegra` | `title` | `titulo` |
  | `FonteDaAliquota` | `version` | `versao` |
  | `FonteDaAliquota`, `ErroAliquotaDesconhecida`, `exigirAliquota`, `redistribuir` | `date` | `data` |
  | `TabelaDeAliquotas` | `schemaVersion` | `versaoDoFormato` |
  | `TabelaDeAliquotas` | `dataVersion` | `versaoDosDados` |
  | `TabelaDeAliquotas` | `knownAt` | `conhecidoEm` |
  | `TabelaDeAliquotas` | `standard` | `padrao` |
  | `RegistroAliquotaDeReferencia`, `RegistroAliquotaPadrao`, `exigirAliquota` | `rate` | `aliquota` |
  | `Vigencia` | `from` | `inicio` |
  | `Vigencia` | `to` | `fim` |
  | `ehSimulada`, `CalcularOpcoes`, `RocItem`, `ContextoDaRegra`, `ValidarOpcoes` | `rates` | `aliquotas` |
  | `comAliquotasInformadas` | `overrides` | `informadas` |
  | `AliquotaAplicada` | `origin` | `origem` |
  | `CalcularOpcoes`, `RestringirOpcoes`, `dataDoFato`, `ValidarOpcoes` | `time` | `tempo` |
  | `CalcularOpcoes`, `RestringirOpcoes`, `dataDoFato`, `ValidarOpcoes` | `utcOffsetMinutes` | `deslocamentoMin` |
  | `ItemClassificado` | `quantity` | `quantidade` |
  | `ItemClassificado` | `unit` | `unidade` |
  | `ItemClassificado` | `informedRates` | `aliquotasInformadas` |
  | `ItemClassificado` | `deferral` | `diferimento` |
  | `ItemClassificado` | `taxRefund` | `devolucaoDeTributo` |
  | `ItemClassificado` | `creditTransfer` | `transferenciaDeCredito` |
  | `ItemClassificado` | `competenceAdjustment` | `ajusteDeCompetencia` |
  | `ItemClassificado` | `creditReversal` | `estornoDeCredito` |
  | `ItemClassificado` | `presumedCredit` | `creditoPresumido` |
  | `ItemClassificado` | `zfmCredit` | `creditoZfm` |
  | `ItemClassificado` | `monophase` | `monofasia` |
  | `ItemClassificado` | `selectiveTax` | `impostoSeletivo` |
  | `OperacaoClassificada`, `EntradaDaOperacao` | `governmentPurchase` | `compraGovernamental` |
  | `OperacaoClassificada`, `Roc`, `Determinacao`, `FatosDaOperacao`, `DocumentoDasRegras` | `items` | `itens` |
  | `CreditoPresumido`, `ItemDasRegras` | `usedMovableGood` | `bemMovelUsado` |
  | `CreditoPresumidoTributo` | `conditional` | `condicional` |
  | `Roc`, `Determinacao`, `Procedencia` | `asOf` | `dataDeReferencia` |
  | `Roc`, `RocItem` | `simulated` | `simulado` |
  | `Roc`, `Determinacao`, `Procedencia` | `contentVersion` | `versaoDoConteudo` |
  | `Roc` | `ratesId` | `idDasAliquotas` |
  | `Roc` | `trace` | `rastro` |
  | `EntradaDoRastro` | `field` | `campo` |
  | `EntradaDoRastro` | `inputs` | `entradas` |
  | `EntradaDoRastro` | `result` | `resultado` |
  | `calcular`, `calcularEm`, `Pergunta`, `restringir`, `determinar` e mais 2 | `options` | `opcoes` |
  | `conferirExpressao`, `avaliar` | `expr` | `expressao` |
  | `ErroExpressao` | `expression` | `expressao` |
  | `avaliar` | `vars` | `variaveis` |
  | `redistribuir` | `values` | `valores` |
  | `redistribuir` | `transferFraction` | `fracaoTransferida` |
  | `paraPercentual` | `fraction` | `fracao` |
  | `RegraAplicada`, `Violacao`, `ativa` | `rule` | `regra` |
  | `RegraAplicada`, `ResultadoRegraLegal` | `codes` | `codigos` |
  | `RegraAplicada` | `conflict` | `conflito` |
  | `Candidato`, `Procedencia`, `Resolvedor` | `name` | `nome` |
  | `Candidato`, `FatosDoItem` | `description` | `descricao` |
  | `Candidato` | `link` | `url` |
  | `Candidato` | `requiresRegular` | `exigeRegular` |
  | `Determinacao` | `complete` | `completa` |
  | `DeterminarEmOpcoes`, `DeterminacaoDoItem`, `ValidarOpcoes` | `rules` | `regras` |
  | `DeterminarEmOpcoes` | `resolvers` | `resolvedores` |
  | `DeterminarEmOpcoes`, `ContextoDoResolvedor` | `answers` | `respostas` |
  | `DeterminarEmOpcoes`, `DeterminarOpcoes` | `clock` | `relogio` |
  | `Exclusao` | `detail` | `detalhe` |
  | `RestricoesDoItem`, `DeterminacaoDoItem`, `ContextoDoResolvedor` | `candidates` | `candidatos` |
  | `RestricoesDoItem`, `DeterminacaoDoItem` | `exclusions` | `exclusoes` |
  | `DeterminacaoDoItem` | `decided` | `decidido` |
  | `DeterminacaoDoItem` | `pending` | `pendente` |
  | `FatosDoItem`, `ResultadoRegraLegal`, `FatosDaOperacao`, `ResultadoDoResolvedor` | `kind` | `tipo` |
  | `FatosDoItem` | `referenced` | `referenciado` |
  | `FatosDoItem` | `profile` | `perfil` |
  | `PerfilDoItem` | `decidedBy` | `decididoPor` |
  | `RegraLegal` | `apply` | `aplicar` |
  | `ContextoRegraLegal`, `ContextoDoResolvedor`, `restringir`, `restringirEm`, `determinar`, `determinarEm` | `facts` | `fatos` |
  | `ContextoRegraLegal`, `ContextoDoResolvedor`, `candidatoDe`, `restringirEm`, `determinarEm`, `ContextoDaRegra` | `content` | `conteudo` |
  | `FatosDaOperacao` | `supplier` | `fornecedor` |
  | `FatosDaOperacao` | `buyer` | `adquirente` |
  | `FatosDaParte` | `actors` | `atores` |
  | `Procedencia` | `by` | `por` |
  | `Procedencia` | `at` | `em` |
  | `Procedencia`, `ResultadoDoResolvedor` | `confidence` | `confianca` |
  | `Procedencia`, `ResultadoDoResolvedor` | `evidence` | `evidencia` |
  | `Pergunta` | `text` | `texto` |
  | `OpcaoDaPergunta` | `label` | `rotulo` |
  | `Resolvedor` | `resolve` | `resolver` |
  | `ResultadoDoResolvedor` | `questions` | `perguntas` |
  | `TabelasNt` | `classTribByNoteType` | `classTribPorTipoDeNota` |
  | `TabelasNt` | `ratesByEmissionYear` | `aliquotasPorAnoDeEmissao` |
  | `TabelasNt` | `incentivizedAreas` | `areasIncentivadas` |
  | `TabelasNt` | `cbsZeroExcludedNcm` | `ncmExcluidosDaCbsZero` |
  | `Regra` | `check` | `conferir` |
  | `ContextoDaRegra`, `ativa`, `validar` | `doc` | `documento` |
  | `ContextoDaRegra`, `ativa` | `emission` | `emissao` |
  | `DescricaoDaRegra` | `activation` | `ativacao` |
  | `DocumentoDasRegras` | `referencedEmission` | `emissaoReferenciada` |
  | `DocumentoDasRegras` | `emitMun` | `munEmitente` |
  | `DocumentoDasRegras` | `destMun` | `munDestinatario` |
  | `ItemDasRegras` | `monophasicFuel` | `combustivelMonofasico` |
  | `ValidarOpcoes` | `ignoreActivation` | `ignorarAtivacao` |
  | `RelatorioDeValidacao` | `violations` | `violacoes` |
  | `RelatorioDeValidacao` | `evaluated` | `avaliadas` |
  | `RelatorioDeValidacao` | `inactive` | `inativas` |
  | `RelatorioDeValidacao` | `emissionDate` | `dataDaEmissao` |
  | `RelatorioDeValidacao` | `factDate` | `dataDoFato` |
  | `documentoDoRoc` | `ident` | `identificacao` |
  | `TabelasNt` | `tpNFDebito.code` | `tpNFDebito.codigo` |
  | `TabelasNt` | `tpNFDebito.description` | `tpNFDebito.descricao` |
  | `TabelasNt` | `tpNFCredito.code` | `tpNFCredito.codigo` |
  | `TabelasNt` | `tpNFCredito.description` | `tpNFCredito.descricao` |
  | `TabelasNt` | `aliquotasPorAnoDeEmissao.from` | `aliquotasPorAnoDeEmissao.inicio` |
  | `TabelasNt` | `aliquotasPorAnoDeEmissao.to` | `aliquotasPorAnoDeEmissao.fim` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `AliquotaInformada` | `'reference'` | `'referencia'` |
  | `AliquotaInformada` | `'both'` | `'ambas'` |
  | `SituacaoDaAliquota` | `'official'` | `'oficial'` |
  | `SituacaoDaAliquota` | `'user-provided'` | `'informada'` |
  | `SituacaoDaAliquota` | `'unknown'` | `'desconhecida'` |
  | `OrigemDaAliquota` | `'provider-nominal'` | `'provedor-nominal'` |
  | `OrigemDaAliquota` | `'provider-reference'` | `'provedor-referencia'` |
  | `OrigemDaAliquota` | `'dataset-fixed'` | `'dataset-fixa'` |
  | `OrigemDaAliquota` | `'informed'` | `'informada'` |
  | `OrigemDaAliquota` | `'no-rate'` | `'sem-aliquota'` |
  | `Procedencia` | `'rule'` | `'regra'` |
  | `Procedencia` | `'resolver'` | `'resolvedor'` |
  | `Procedencia` | `'user'` | `'usuario'` |
  | `ResultadoDoResolvedor` | `'decided'` | `'decidido'` |
  | `ResultadoDoResolvedor` | `'ask'` | `'perguntar'` |
  | `ResultadoDoResolvedor` | `'abstain'` | `'abster'` |
  | `ResultadoRegraLegal` | `'restrict'` | `'restringir'` |
  | `ResultadoRegraLegal` | `'none'` | `'nenhum'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `aliquotas/data/rates.json`, `validar/data/nt2025002.json` | `from` | `inicio` |
  | `aliquotas/data/rates.json`, `validar/data/nt2025002.json` | `to` | `fim` |
  | `aliquotas/data/rates.json`, `validar/data/nt2025002.json` | `note` | `nota` |
  | `aliquotas/data/rates.json` | `rate` | `aliquota` |
  | `aliquotas/data/rates.json` | `sources` | `fontes` |
  | `aliquotas/data/rates.json` | `status` | `situacao` |
  | `aliquotas/data/rates.json` | `validity` | `vigencia` |
  | `aliquotas/data/rates.json` | `date` | `data` |
  | `aliquotas/data/rates.json`, `validar/data/nt2025002.json` | `title` | `titulo` |
  | `aliquotas/data/rates.json`, `validar/data/nt2025002.json` | `version` | `versao` |
  | `validar/data/nt2025002.json` | `allowedWithin` | `permitidoDentroDe` |
  | `validar/data/nt2025002.json` | `prefixes` | `prefixos` |
  | `validar/data/nt2025002.json` | `published` | `publicadaEm` |
  | `validar/data/nt2025002.json` | `code` | `codigo` |
  | `validar/data/nt2025002.json` | `description` | `descricao` |
  | `aliquotas/data/rates.json` | `dataVersion` | `versaoDosDados` |
  | `aliquotas/data/rates.json` | `knownAt` | `conhecidoEm` |
  | `aliquotas/data/rates.json` | `reference` | `referencia` |
  | `aliquotas/data/rates.json` | `schemaVersion` | `versaoDoFormato` |
  | `aliquotas/data/rates.json` | `standard` | `padrao` |
  | `validar/data/nt2025002.json` | `cbsZeroExcludedNcm` | `ncmExcluidosDaCbsZero` |
  | `validar/data/nt2025002.json` | `classTribByNoteType` | `classTribPorTipoDeNota` |
  | `validar/data/nt2025002.json` | `incentivizedAreas` | `areasIncentivadas` |
  | `validar/data/nt2025002.json` | `ratesByEmissionYear` | `aliquotasPorAnoDeEmissao` |
  | `validar/data/nt2025002.json` | `source` | `fonte` |
  Também mudam nesta versão:
  
  - `src/aliquotas/data/rates.json`: além das chaves, `situacao` passa a `oficial` e `desconhecida`, e `VERSAO_DO_FORMATO_DAS_ALIQUOTAS` (antes `RATES_SCHEMA_VERSION`) sobe para 2.
  - Alíquota informada por `comAliquotasInformadas` sai com `situacao: 'informada'` (antes `status: 'user-provided'`), e a fonte dela é `'usuario'` (antes `'user'`).
  - `name` de cada classe de erro é o nome novo da classe (`ErroClassificacao`, `ErroDeterminacao`, `ErroAliquotaDesconhecida`...).
  - Chaves de `detalhes`: `reason` → `motivo`, `date` → `data`, `expression` → `expressao`.
  - `Candidato` e `BaseLegalClassTrib`: `link` → `url`.
  - Parâmetros: `dec(texto)`, `sum(valores)`.
  - `Decimal` e seus métodos, e o modo `'HALF_EVEN'`, ficam em inglês (exceção 3 do ADR 0015).
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - `montarMdfe` passa a ser assíncrona e devolve `Promise<ResultadoMontagemMdfe>`, como a `montarNfe` e a `montarDps` (ADR 0009, emenda de 30/set/2026). Quem chamava sem `await` passa a receber uma `Promise`.
  - O `Decimal` próprio do pacote fica em inglês (ADR 0015, exceção 3).
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `BuildMdfeOptions` | `MontarMdfeOpcoes` |
  | `BuildMdfeResult` | `ResultadoMontagemMdfe` |
  | `BuiltMdfe` | `MdfeMontado` |
  | `buildMdfe` | `montarMdfe` |
  | `signMdfe` | `assinarMdfe` |
  | `DecimalFormat` | `FormatoDecimal` |
  | `MdfeIssueCode` | `CodigoOcorrenciaMdfe` |
  | `MDFE_ISSUE_CODES` | `CODIGOS_OCORRENCIA_MDFE` |
  | `MdfeInput` | `DadosMdfe` |
  | `AutorizacaoOutcome` | `ResultadoAutorizacao` |
  | `ConsultaOutcome` | `ResultadoConsulta` |
  | `EventoOutcome` | `ResultadoEvento` |
  | `MdfeClient` | `ClienteMdfe` |
  | `MdfeClientOptions` | `ClienteMdfeOpcoes` |
  | `OpcoesEnvio` | `EnvioOpcoes` |
  | `createMdfeClient` | `criarClienteMdfe` |
  | `gunzipBase64` | `descomprimirGzipBase64` |
  | `gzipBase64` | `comprimirGzipBase64` |
  | `sliceElement` | `recortarElemento` |
  | `offsetDaUf` | `deslocamentoDaUf` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `pagamentosDoLeiaute` | `@retorno.issues` | `@retorno.ocorrencias` |
  | `MontarMdfeOpcoes` | `time` | `tempo` |
  | `MontarMdfeOpcoes`, `ClienteMdfeOpcoes` | `offsetMinutes` | `deslocamentoMin` |
  | `MontarMdfeOpcoes` | `random` | `aleatorio` |
  | `ResultadoMontagemMdfe` | `value` | `valor` |
  | `ResultadoMontagemMdfe` | `issues` | `ocorrencias` |
  | `assinaturaQrCode`, `assinarMdfe`, `ClienteMdfeOpcoes` | `signer` | `assinador` |
  | `montarMdfe` | `input` | `entrada` |
  | `montarMdfe`, `ClienteMdfe` | `options` | `opcoes` |
  | `comQrCode`, `assinarMdfe` | `built` | `manifesto` |
  | `comQrCode`, `qrCodeMdfe` | `sign` | `assinatura` |
  | `pagamentosDoLeiaute`, `rotuloDoCaminho` | `path` | `caminho` |
  | `FormatoDecimal` | `name` | `nome` |
  | `FormatoDecimal` | `intDigits` | `digitosInteiros` |
  | `FormatoDecimal` | `nonZero` | `naoNulo` |
  | `dec` | `input` | `valor` |
  | `sum` | `values` | `valores` |
  | `DocumentoAssinado`, `recortarElemento` | `doc` | `documento` |
  | `ClienteMdfeOpcoes` | `transport` | `transporte` |
  | `ClienteMdfeOpcoes` | `clock` | `relogio` |
  | `ResolucaoEnvio` | `outcome` | `resultado` |
  | `criarClienteMdfe` | `options` | `opcoesDoCliente` |
  | `comprimirGzipBase64` | `text` | `texto` |
  | `recuperarEventoRegistrado`, `resolverEnvioSemResposta` | `client` | `cliente` |
  | `recortarElemento` | `parentDefaultNs` | `nsPadraoDoPai` |
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - `recuperarEventoRegistrado(cliente, chave, tpEvento, nSeqEvento?)` aceita a sequência: com ela, devolve só o evento dessa sequência (a CC-e de um `nSeqEvento`); sem ela, continua o de maior sequência.
  - `DetalhePagamento.card` fica `card`: é o nome do grupo no leiaute (ADR 0015, exceção 1).
  - O `Decimal` próprio do pacote fica em inglês, como o do `@sinete/ibs-cbs` (ADR 0015, exceção 3).
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `BuildNfeOptions` | `MontarNfeOpcoes` |
  | `BuildNfeResult` | `ResultadoMontagemNfe` |
  | `BuiltNfe` | `NfeMontada` |
  | `buildNfe` | `montarNfe` |
  | `signNfe` | `assinarNfe` |
  | `DecimalFormat` | `FormatoDecimal` |
  | `formatDecimal` | `formatarDecimal` |
  | `formatProblem` | `problemaDeFormato` |
  | `NfeIssueCode` | `CodigoOcorrenciaNfe` |
  | `NFE_ISSUE_CODES` | `CODIGOS_OCORRENCIA_NFE` |
  | `NfeInput` | `DadosNfe` |
  | `IbsCbsCalculator` | `CalculadoraIbsCbs` |
  | `IbsCbsItemRequest` | `PedidoIbsCbsItem` |
  | `IbsCbsNotaRequest` | `PedidoIbsCbsNota` |
  | `IbsCbsResponse` | `RespostaIbsCbs` |
  | `IbsCbsCalculatorOptions` | `CalculadoraIbsCbsOpcoes` |
  | `ibsCbsCalculator` | `calculadoraIbsCbs` |
  | `AutorizacaoOutcome` | `ResultadoAutorizacao` |
  | `ConsultaOutcome` | `ResultadoConsulta` |
  | `EventoOutcome` | `ResultadoEvento` |
  | `InutilizacaoOutcome` | `ResultadoInutilizacao` |
  | `NfeClient` | `ClienteNfe` |
  | `NfeClientOptions` | `ClienteNfeOpcoes` |
  | `OpcoesEnvio` | `EnvioOpcoes` |
  | `Sleep` | `Espera` |
  | `createNfeClient` | `criarClienteNfe` |
  | `gunzipBase64` | `descomprimirGzipBase64` |
  | `sliceElement` | `recortarElemento` |
  | `formatDh` | `formatarDh` |
  | `offsetDaUf` | `deslocamentoDaUf` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CalculadoraIbsCbs` | `calcular.request` | `calcular.pedido` |
  | `CalculadoraIbsCbsOpcoes` | `regras.rules` | `regras.regras` |
  | `CalculadoraIbsCbsOpcoes` | `regras.ignoreActivation` | `regras.ignorarAtivacao` |
  | `MontarNfeOpcoes` | `time` | `tempo` |
  | `MontarNfeOpcoes`, `ClienteNfeOpcoes`, `formatarDh` | `offsetMinutes` | `deslocamentoMin` |
  | `MontarNfeOpcoes` | `random` | `aleatorio` |
  | `ResultadoMontagemNfe`, `formatarDecimal`, `problemaDeFormato` | `value` | `valor` |
  | `ResultadoMontagemNfe`, `RespostaIbsCbs` | `issues` | `ocorrencias` |
  | `assinaturaQrCode`, `comQrCode`, `assinarNfe` | `built` | `nota` |
  | `assinaturaQrCode`, `assinarNfe`, `ClienteNfeOpcoes` | `signer` | `assinador` |
  | `montarNfe` | `input` | `entrada` |
  | `montarNfe`, `calculadoraIbsCbs`, `ClienteNfe` | `options` | `opcoes` |
  | `dec` | `input` | `valor` |
  | `sum` | `values` | `valores` |
  | `FormatoDecimal` | `name` | `nome` |
  | `FormatoDecimal` | `minBelowOne` | `minimoAbaixoDeUm` |
  | `FormatoDecimal` | `nonZero` | `naoNulo` |
  | `FormatoDecimal` | `intDigits` | `digitosInteiros` |
  | `formatarDecimal`, `problemaDeFormato` | `format` | `formato` |
  | `formatarDecimal` | `mode` | `modo` |
  | `rotuloDoCaminho` | `path` | `caminho` |
  | `CalculadoraIbsCbsOpcoes` | `rates` | `aliquotas` |
  | `CalculadoraIbsCbsOpcoes` | `utcOffsetMinutes` | `deslocamentoMin` |
  | `ClienteNfeOpcoes` | `transport` | `transporte` |
  | `ClienteNfeOpcoes` | `clock` | `relogio` |
  | `ClienteNfeOpcoes` | `sleep` | `esperar` |
  | `ClienteNfeOpcoes` | `nfceEndpoint` | `endpointNfce` |
  | `criarClienteNfe` | `options` | `opcoesDoCliente` |
  | `DocumentoAssinado`, `recortarElemento` | `doc` | `documento` |
  | `recortarElemento` | `parentDefaultNs` | `nsPadraoDoPai` |
  | `recuperarEventoRegistrado`, `resolverEnvioSemResposta` | `client` | `cliente` |
  | `ResolucaoEnvio` | `outcome` | `resultado` |
  | `formatarDh` | `date` | `data` |
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - `montarDps` passa a ser assíncrona e devolve `Promise<ResultadoMontagemDps>`, como a `montarNfe` e a `montarMdfe` (ADR 0009, emenda de 30/set/2026). O `ErroDeConfiguracao` de um `verAplic` inválido vira rejeição da `Promise`.
  - `ttl` é traduzido: `validadeMs`, `validadeNaoEncontradoMs` e `validadeParametrosMs`.
  - `detalhes` do `ErroRespostaInvalida` de uma rejeição fora do formato do Anexo I: `httpStatus` → `statusHttp`.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `BuildDpsOptions` | `MontarDpsOpcoes` |
  | `BuildDpsResult` | `ResultadoMontagemDps` |
  | `buildDps` | `montarDps` |
  | `signDps` | `assinarDps` |
  | `NfseClient` | `ClienteNfse` |
  | `NfseClientOptions` | `ClienteNfseOpcoes` |
  | `OpcoesEnvio` | `EnvioOpcoes` |
  | `createNfseClient` | `criarClienteNfse` |
  | `parseChaveNfse` | `lerChaveNfse` |
  | `PedidoEventoOptions` | `PedidoEventoOpcoes` |
  | `PedidoEventoResult` | `ResultadoPedidoEvento` |
  | `buildPedidoAnaliseFiscal` | `montarPedidoAnaliseFiscal` |
  | `buildPedidoCancelamento` | `montarPedidoCancelamento` |
  | `signPedidoEvento` | `assinarPedidoEvento` |
  | `gunzipBase64` | `descomprimirGzipBase64` |
  | `gzipBase64` | `comprimirGzipBase64` |
  | `DpsInput` | `DadosDps` |
  | `ParametrosOptions` | `ParametrosOpcoes` |
  | `createParametrosMunicipais` | `criarParametrosMunicipais` |
  | `NfseMensagem` | `MensagemNfse` |
  | `NfseOutcome` | `ResultadoNfse` |
  | `NfseRejeicao` | `RejeicaoNfse` |
  | `formatValor` | `formatarValor` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `MontarDpsOpcoes` | `time` | `tempo` |
  | `MontarDpsOpcoes`, `PedidoEventoOpcoes` | `offsetMinutes` | `deslocamentoMin` |
  | `ResultadoMontagemDps`, `ResultadoPedidoEvento` | `value` | `valor` |
  | `ResultadoMontagemDps`, `ResultadoPedidoEvento`, `formatarValor` | `issues` | `ocorrencias` |
  | `montarDps` | `input` | `entrada` |
  | `montarDps`, `montarPedidoAnaliseFiscal`, `montarPedidoCancelamento` | `options` | `opcoes` |
  | `assinarDps`, `ClienteNfseOpcoes`, `assinarPedidoEvento` | `signer` | `assinador` |
  | `ClienteNfseOpcoes`, `ParametrosOpcoes` | `transport` | `transporte` |
  | `ClienteNfseOpcoes`, `PedidoEventoOpcoes`, `ParametrosOpcoes` | `clock` | `relogio` |
  | `ResolucaoEnvio` | `outcome` | `resultado` |
  | `criarClienteNfse` | `options` | `opcoesDoCliente` |
  | `resolverEnvioSemResposta` | `client` | `cliente` |
  | `inscricaoId` | `doc` | `documento` |
  | `comprimirGzipBase64` | `text` | `texto` |
  | `CacheParametros` | `get` | `obter` |
  | `CacheParametros` | `set` | `gravar` |
  | `CacheParametros` | `clear` | `limpar` |
  | `ParametrosOpcoes` | `ttlMs` | `validadeMs` |
  | `ParametrosOpcoes` | `ttlNaoEncontradoMs` | `validadeNaoEncontradoMs` |
  | `RejeicaoNfse` | `httpStatus` | `statusHttp` |
  | `formatarValor` | `path` | `caminho` |
  | `ClienteNfseOpcoes` | `ttlParametrosMs` | `validadeParametrosMs` |
- ae8ab90: Nomes da API pública em português (ADR 0015, fase 1). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `RejeicaoCategory` | `CategoriaRejeicao` |
  | `REJEICAO_CATEGORIES` | `CATEGORIAS_REJEICAO` |
  | `RejeicaoRule` | `RegraRejeicao` |
  | `RejeicaoSource` | `FonteRejeicao` |
  | `RejeicoesTableInfo` | `DescricaoTabelaRejeicoes` |
  | `REJEICOES_TABLE` | `TABELA_REJEICOES` |
  | `rejeicaoByCode` | `rejeicaoPorCodigo` |
  | `rejectionHint` | `dicaRejeicao` |
  | `enrichRejected` | `completarRecusado` |
  | `enrichOutcome` | `completarResultado` |
  | `REJEICOES_MDFE_TABLE` | `TABELA_REJEICOES_MDFE` |
  | `rejeicaoMdfeByCode` | `rejeicaoMdfePorCodigo` |
  | `rejectionHintMdfe` | `dicaRejeicaoMdfe` |
  | `enrichRejectedMdfe` | `completarRecusadoMdfe` |
  | `enrichOutcomeMdfe` | `completarResultadoMdfe` |
  | `NfseErrosTableInfo` | `DescricaoTabelaErrosNfse` |
  | `NFSE_ERROS_TABLE` | `TABELA_ERROS_NFSE` |
  | `nfseErroByCode` | `nfseErroPorCodigo` |
  | `nfseRejectionHint` | `dicaRejeicaoNfse` |
  | `enrichNfseRejected` | `completarRecusadoNfse` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `RegraRejeicao` | `doc` | `documento` |
  | `Rejeicao` | `code` | `codigo` |
  | `Rejeicao` | `effect` | `efeito` |
  | `Rejeicao` | `message` | `mensagem` |
  | `Rejeicao` | `messages` | `mensagens` |
  | `Rejeicao` | `source` | `fonte` |
  | `Rejeicao` | `rules` | `regras` |
  | `Rejeicao` | `category` | `categoria` |
  | `RejeicaoMdfe` | `code` | `codigo` |
  | `RejeicaoMdfe` | `effect` | `efeito` |
  | `RejeicaoMdfe` | `message` | `mensagem` |
  | `RejeicaoMdfe` | `messages` | `mensagens` |
  | `RejeicaoMdfe` | `source` | `fonte` |
  | `RejeicaoMdfe` | `rules` | `regras` |
  | `RejeicaoMdfe` | `category` | `categoria` |
  | `FonteRejeicao` | `citation` | `citacao` |
  | `DescricaoTabelaRejeicoes` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoTabelaRejeicoes` | `version` | `versao` |
  | `DescricaoTabelaRejeicoes` | `sources` | `fontes` |
  | `DescricaoTabelaErrosNfse` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoTabelaErrosNfse` | `version` | `versao` |
  | `DescricaoTabelaErrosNfse` | `sources` | `fontes` |
  | `NfseErroRegra` | `doc` | `documento` |
  | `NfseErro` | `code` | `codigo` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/rejeicoes.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/rejeicoes.json` | `version` | `versao` |
  | `data/rejeicoes.json` | `sources` | `fontes` |
  | `data/rejeicoes.json` | `citation` | `citacao` |
  | `data/rejeicoes.json` | `code` | `codigo` |
  | `data/rejeicoes.json` | `effect` | `efeito` |
  | `data/rejeicoes.json` | `message` | `mensagem` |
  | `data/rejeicoes.json` | `messages` | `mensagens` |
  | `data/rejeicoes.json` | `source` | `fonte` |
  | `data/rejeicoes.json` | `rules` | `regras` |
  | `data/rejeicoes.json` | `category` | `categoria` |
  | `data/rejeicoes.json` | `doc` | `documento` |
  | `data/rejeicoes-mdfe.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/rejeicoes-mdfe.json` | `version` | `versao` |
  | `data/rejeicoes-mdfe.json` | `sources` | `fontes` |
  | `data/rejeicoes-mdfe.json` | `citation` | `citacao` |
  | `data/rejeicoes-mdfe.json` | `code` | `codigo` |
  | `data/rejeicoes-mdfe.json` | `effect` | `efeito` |
  | `data/rejeicoes-mdfe.json` | `message` | `mensagem` |
  | `data/rejeicoes-mdfe.json` | `messages` | `mensagens` |
  | `data/rejeicoes-mdfe.json` | `source` | `fonte` |
  | `data/rejeicoes-mdfe.json` | `rules` | `regras` |
  | `data/rejeicoes-mdfe.json` | `category` | `categoria` |
  | `data/rejeicoes-mdfe.json` | `doc` | `documento` |
  | `data/nfse-erros.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/nfse-erros.json` | `version` | `versao` |
  | `data/nfse-erros.json` | `sources` | `fontes` |
  | `data/nfse-erros.json` | `citation` | `citacao` |
  | `data/nfse-erros.json` | `code` | `codigo` |
  | `data/nfse-erros.json` | `doc` | `documento` |
  
  Também mudam nesta versão:
  
  - Parâmetros: `nfseErroPorCodigo(codigo)`, `dicaRejeicaoNfse(codigo)` e `completar*(desfecho)`.
  - `src/data/*.json`: as chaves seguem a tabela acima, e `notes` e `generatedBy` do topo viraram `notas` e `geradoPor`.
- 2a46db6: Nomes da API pública em português (ADR 0015, fase 2). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar. Só o runtime muda: os tipos gerados dos XSD ficam com os nomes do schema.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `DecodeIssue` | `OcorrenciaDecodificacao` |
  | `DecodeIssueCode` | `CodigoOcorrenciaDecodificacao` |
  | `Decoded` | `Decodificado` |
  | `decode` | `decodificar` |
  | `decodeRoot` | `decodificarRaiz` |
  | `decodeXml` | `decodificarXml` |
  | `RootElement` | `ElementoRaiz` |
  | `SchemaModuleInfo` | `DescricaoModuloSchema` |
  | `SchemaPatch` | `AjusteDoSchema` |
  | `SchemaSource` | `FonteDoSchema` |
  | `ValueOf` | `ValorDe` |
  | `isComplexType` | `ehComplexType` |
  | `isElementParticle` | `ehElementParticle` |
  | `isWildcard` | `ehWildcard` |
  | `SchemaIssue` | `OcorrenciaSchema` |
  | `ValidationCode` | `CodigoValidacao` |
  | `assertValid` | `exigirValido` |
  | `checkSimple` | `conferirTipoSimples` |
  | `compareCalendar` | `compararCalendario` |
  | `compareDecimal` | `compararDecimal` |
  | `validate` | `validar` |
  | `validateRoot` | `validarRaiz` |
  | `serialize` | `serializar` |
  | `serializeRoot` | `serializarRaiz` |
  | `XsdRegexError` | `ErroRegexXsd` |
  | `compileXsdRegex` | `compilarRegexXsd` |
  | `xsdRegexToJs` | `regexXsdParaJs` |
  | `SchemasErrorCode` | `CodigoErroSchemas` |
  | `SerializeError` | `ErroSerializacao` |
  | `VigenciaError` | `ErroVigencia` |
  | `VigenciaEntry` | `EntradaDeVigencia` |
  | `Instant` | `Instante` |
  | `cmpInstant` | `compararInstantes` |
  | `validateElement` | `validarElemento` |
  | `decodeCT` | `decodificarComplexType` |
  | `decodeSimple` | `decodificarSimpleType` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ErroSerializacao` | `constructor.path` | `constructor.caminho` |
  | `ErroSerializacao`, `ErroVigencia` | `constructor.options` | `constructor.opcoes` |
  | `ErroRegexXsd` | `constructor.pattern` | `constructor.padrao` |
  | `decodificarXml`, `decodificarRaiz`, `serializarRaiz`, `exigirValido`, `validarRaiz` | `root` | `raiz` |
  | `ErroSerializacao`, `conferirTipoSimples` | `path` | `caminho` |
  | `Decodificado`, `serializar`, `serializarRaiz` | `value` | `valor` |
  | `Decodificado` | `issues` | `ocorrencias` |
  | `decodificar` | `source` | `texto` |
  | `decodificarRaiz` | `doc` | `documento` |
  | `ElementoRaiz`, `serializar` | `name` | `nome` |
  | `ElementoRaiz` | `type` | `tipo` |
  | `compilarRegexXsd`, `regexXsdParaJs` | `src` | `padrao` |
  | `serializar` | `inheritedNs` | `nsHerdado` |
  | `conferirTipoSimples` | `raw` | `bruto` |
  | `conferirTipoSimples` | `out` | `saida` |
  | `DescricaoModuloSchema` | `patches` | `ajustes` |
  Também mudam nesta versão:
  
  - Chaves de `detalhes`: `path` → `caminho` (`ErroSerializacao`), `pattern` → `padrao` (`ErroRegexXsd`).
  - Os módulos gerados descrevem cada raiz como `{ nome, ns, tipo }` e o módulo como `DescricaoModuloSchema`.
- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - Os JSON de dados (`status.json`, `mdfe-status.json`, `svc.json`) passam a `versaoDoFormato: 2`, com as chaves em português.
  - `NfseSim.clearFaults` → `limparFalhas`, como no `SefazSim`.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `CertCheck` | `ConferenciaDoCertificado` |
  | `CertIdentity` | `IdentidadeDoCertificado` |
  | `SignatureCheck` | `ConferenciaDaAssinatura` |
  | `SignatureCheckInput` | `EntradaConferenciaAssinatura` |
  | `checkAssinatura` | `conferirAssinaturaDoDocumento` |
  | `checkTransmissor` | `conferirTransmissor` |
  | `RequestContext` | `ContextoDoPedido` |
  | `Runtime` | `EstadoDeExecucao` |
  | `SimConfig` | `ConfiguracaoSim` |
  | `SimHandler` | `TratadorSim` |
  | `MotivoParams` | `ParametrosDoMotivo` |
  | `isDenegacao` | `ehDenegacao` |
  | `isResultado` | `ehResultado` |
  | `NfseSimOptions` | `NfseSimOpcoes` |
  | `NfseSimFaultTarget` | `AlvoDaFalhaNfseSim` |
  | `NfseSimFullOptions` | `NfseSimOpcoesCompletas` |
  | `NfseSimInspect` | `InspecaoNfseSim` |
  | `createNfseSim` | `criarNfseSim` |
  | `redirectNfseToSim` | `redirecionarNfseParaSim` |
  | `SyntheticPfxOptions` | `PfxSinteticoOpcoes` |
  | `syntheticPfx` | `pfxSintetico` |
  | `AutorizacaoContext` | `ContextoAutorizacao` |
  | `EventoContext` | `ContextoEvento` |
  | `EventoFacts` | `FatosEvento` |
  | `InutilizacaoContext` | `ContextoInutilizacao` |
  | `InutilizacaoFacts` | `FatosInutilizacao` |
  | `NfeFacts` | `FatosNfe` |
  | `SimRejection` | `RejeicaoSim` |
  | `SimRule` | `RegraSim` |
  | `SimRules` | `RegrasSim` |
  | `SimView` | `VisaoSim` |
  | `chaveRejection` | `rejeicaoDaChave` |
  | `DEFAULT_RULES` | `REGRAS_PADRAO` |
  | `firstRejection` | `primeiraRejeicao` |
  | `SefazSimServer` | `ServidorSefazSim` |
  | `SefazSimServerOptions` | `ServidorSefazSimOpcoes` |
  | `SimServer` | `ServidorSim` |
  | `startSefazSimServer` | `iniciarServidorSefazSim` |
  | `startSimServer` | `iniciarServidorSim` |
  | `ServiceDef` | `DefinicaoDeServico` |
  | `SimAutorizador` | `AutorizadorSim` |
  | `SimServico` | `ServicoSim` |
  | `isMdfeServico` | `ehServicoMdfe` |
  | `MDFE_SERVICES` | `SERVICOS_MDFE` |
  | `NFE_SERVICES` | `SERVICOS_NFE` |
  | `routeOf` | `rotaDe` |
  | `serviceDef` | `definicaoDoServico` |
  | `servicePath` | `caminhoDoServico` |
  | `soapAction` | `acaoSoap` |
  | `wsdlNamespace` | `namespaceDoWsdl` |
  | `FaultTarget` | `AlvoDaFalha` |
  | `SefazSimOptions` | `SefazSimOpcoes` |
  | `SimEffect` | `EfeitoSim` |
  | `SimFault` | `FalhaSim` |
  | `SimInspect` | `InspecaoSim` |
  | `SimRequest` | `PedidoSim` |
  | `SimResult` | `RespostaSim` |
  | `createSefazSim` | `criarSefazSim` |
  | `DistDoc` | `DocumentoDaDistribuicao` |
  | `EventoRecord` | `RegistroEvento` |
  | `InutilizacaoRecord` | `RegistroInutilizacao` |
  | `LoteRecord` | `RegistroLote` |
  | `MdfeEventoRecord` | `RegistroEventoMdfe` |
  | `MdfeRecord` | `RegistroMdfe` |
  | `NfeRecord` | `RegistroNfe` |
  | `PendingNfe` | `NfePendente` |
  | `SyntheticCertificate` | `CertificadoSintetico` |
  | `SyntheticCertificateOptions` | `CertificadoSinteticoOpcoes` |
  | `SyntheticRole` | `PapelSintetico` |
  | `syntheticCertificate` | `certificadoSintetico` |
  | `SimTransportOptions` | `TransporteSimOpcoes` |
  | `redirectToSim` | `redirecionarParaSim` |
  | `SIM_BASE_URL` | `URL_BASE_SIM` |
  | `simAutorizadorOf` | `autorizadorSimDe` |
  | `simTransport` | `transporteSim` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `NfseSim`, `SefazSim`, `TratadorSim` | `handle.request` | `atender.pedido` |
  | `NfseSim`, `SefazSim` | `injectFault.fault` | `injetarFalha.falha` |
  | `NfseSim`, `SefazSim` | `injectFault.target` | `injetarFalha.alvo` |
  | `SefazSim` | `url.baseUrl` | `url.urlBase` |
  | `RegraSim` | `check.ctx` | `conferir.contexto` |
  | `rotaDe` | `@retorno.def` | `@retorno.definicao` |
  | `ContextoAutorizacao`, `ContextoEvento`, `ContextoInutilizacao` | `view` | `visao` |
  | `ContextoAutorizacao`, `DpsFatos`, `ContextoEvento`, `EventoNfseFatos`, `ContextoInutilizacao` e mais 4 | `now` | `agora` |
  | `ConferenciaDoCertificado`, `ConferenciaDaAssinatura` | `identity` | `identidade` |
  | `IdentidadeDoCertificado` | `info` | `certificado` |
  | `DpsFatos`, `EventoNfseFatos`, `EstadoDeExecucao`, `SefazSim`, `VisaoSim` | `config` | `configuracao` |
  | `AlvoDaFalha`, `AlvoDaFalhaNfseSim` | `times` | `vezes` |
  | `RegistroLote` | `receivedAt` | `recebidoEm` |
  | `RegistroLote` | `availableAt` | `disponivelEm` |
  | `RegistroLote` | `pending` | `pendente` |
  | `RegistroLote` | `processedAt` | `processadoEm` |
  | `NfseSim`, `SefazSim`, `TratadorSim` | `handle` | `atender` |
  | `NfseSim`, `SefazSim` | `injectFault` | `injetarFalha` |
  | `NfseSim`, `SefazSim` | `inspect` | `inspecao` |
  | `NfseSimOpcoes`, `SefazSimOpcoes`, `ConfiguracaoSim`, `CertificadoSinteticoOpcoes` | `clock` | `relogio` |
  | `NfseSimOpcoes`, `CertificadoSintetico` | `signer` | `assinador` |
  | `NfePendente` | `emitenteKey` | `chaveDoEmitente` |
  | `ContextoDoPedido`, `acaoSoap`, `namespaceDoWsdl` | `def` | `definicao` |
  | `EstadoDeExecucao` | `state` | `estado` |
  | `SefazSim`, `PedidoSim`, `rotaDe` | `path` | `caminho` |
  | `SefazSim`, `NfseSim` | `clearFaults` | `limparFalhas` |
  | `SefazSim` | `setParalisacao` | `definirParalisacao` |
  | `SefazSim` | `setParalisacaoMdfe` | `definirParalisacaoMdfe` |
  | `SefazSim` | `setProtocoloSemDigVal` | `definirProtocoloSemDigVal` |
  | `SefazSim` | `setContingencia` | `definirContingencia` |
  | `SefazSim` | `setAtivacaoSvc` | `definirAtivacaoSvc` |
  | `SefazSim` | `settle` | `processarLotes` |
  | `SefazSimOpcoes`, `ConfiguracaoSim`, `rejeicaoDaChave` | `offsetMinutes` | `deslocamentoMin` |
  | `SefazSimOpcoes`, `ConfiguracaoSim`, `primeiraRejeicao` | `rules` | `regras` |
  | `DefinicaoDeServico` | `operation` | `operacao` |
  | `DefinicaoDeServico` | `style` | `estilo` |
  | `ConferenciaDaAssinatura` | `certificateDer` | `certificadoDer` |
  | `EntradaConferenciaAssinatura` | `doc` | `documento` |
  | `EntradaConferenciaAssinatura` | `element` | `elemento` |
  | `FalhaSim` | `kind` | `tipo` |
  | `FalhaSim` | `phase` | `fase` |
  | `RejeicaoSim`, `motivo`, `motivoMdfe`, `motivoRejeicao` | `params` | `parametros` |
  | `PedidoSim` | `method` | `metodo` |
  | `PedidoSim`, `RespostaSim` | `headers` | `cabecalhos` |
  | `PedidoSim`, `RespostaSim` | `body` | `corpo` |
  | `PedidoSim`, `TransporteSimOpcoes` | `clientCertificate` | `certificadoDoCliente` |
  | `RespostaSim` | `effect` | `efeito` |
  | `RespostaSim` | `delayMs` | `atrasoMs` |
  | `RegraSim` | `source` | `fonte` |
  | `RegraSim` | `check` | `conferir` |
  | `TransporteSimOpcoes` | `policy` | `politica` |
  | `TransporteSimOpcoes` | `rejectOn403` | `recusarEm403` |
  | `VisaoSim` | `nfeByNumero` | `nfePorNumero` |
  | `VisaoSim` | `pendenteByNumero` | `pendentePorNumero` |
  | `CertificadoSintetico` | `keyPem` | `chavePem` |
  | `CertificadoSintetico` | `tlsIdentity` | `identidadeTls` |
  | `CertificadoSintetico` | `signTbs` | `assinarTbs` |
  | `CertificadoSinteticoOpcoes` | `role` | `papel` |
  | `CertificadoSinteticoOpcoes` | `validDays` | `diasDeValidade` |
  | `CertificadoSinteticoOpcoes` | `issuer` | `emissor` |
  | `CertificadoSinteticoOpcoes` | `omitDocumentExtension` | `omitirExtensaoDoDocumento` |
  | `PfxSinteticoOpcoes` | `chain` | `cadeia` |
  | `conferirAssinaturaDoDocumento` | `input` | `entrada` |
  | `criarNfseSim`, `criarSefazSim`, `transporteSim`, `certificadoSintetico`, `pfxSintetico` e mais 2 | `options` | `opcoes` |
  | `primeiraRejeicao` | `ctx` | `contexto` |
  | `redirecionarNfseParaSim`, `redirecionarParaSim` | `transport` | `transporte` |
  | `redirecionarNfseParaSim`, `redirecionarParaSim`, `ServidorSim` | `baseUrl` | `urlBase` |
  | `pfxSintetico`, `ServidorSefazSimOpcoes` | `cert` | `certificado` |
  | `ServidorSefazSimOpcoes` | `key` | `chave` |
  | `ServidorSefazSimOpcoes` | `requestCert` | `pedirCertificado` |
  | `ServidorSefazSimOpcoes` | `hostname` | `host` |
  | `ServidorSefazSimOpcoes`, `ServidorSim` | `port` | `porta` |
  | `ServidorSim` | `close` | `fechar` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `EfeitoSim` | `'respond'` | `'responder'` |
  | `EfeitoSim` | `'drop'` | `'derrubar'` |
  | `EfeitoSim` | `'hang'` | `'travar'` |
  | `FalhaSim` | `'delay'` | `'atraso'` |
  | `FalhaSim` | `'drop'` | `'derrubar'` |
  | `FalhaSim` | `'hang'` | `'travar'` |
  | `FalhaSim` | `'before'` | `'antes'` |
  | `FalhaSim` | `'after'` | `'depois'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/mdfe-status.json`, `data/status.json`, `data/svc.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/mdfe-status.json`, `data/status.json`, `data/svc.json` | `source` | `fonte` |
  | `data/mdfe-status.json`, `data/status.json`, `data/svc.json` | `retrievedAt` | `coletadoEm` |
  | `data/mdfe-status.json`, `data/status.json`, `data/svc.json` | `note` | `nota` |
  | `data/mdfe-status.json`, `data/status.json`, `data/svc.json` | `codes` | `codigos` |
- 2a46db6: Nomes da API pública em português (ADR 0015, fase 2). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `AuditEvent` | `EventoDeAuditoria` |
  | `ExternalTlsHelper` | `HelperTlsExterno` |
  | `HelperHttpRequest` | `PedidoHttpDoHelper` |
  | `HostPolicy` | `PoliticaDeHosts` |
  | `PolicyRequest` | `PedidoParaPolitica` |
  | `TlsIdentity` | `IdentidadeTls` |
  | `TlsInfo` | `DescricaoTls` |
  | `TlsSignContext` | `ContextoAssinaturaTls` |
  | `TlsSigner` | `AssinadorTls` |
  | `Transport` | `Transporte` |
  | `TransportCapabilities` | `CapacidadesDoTransporte` |
  | `TransportOptions` | `TransporteOpcoes` |
  | `TransportRequest` | `PedidoTransporte` |
  | `TransportResponse` | `RespostaTransporte` |
  | `TransportRuntime` | `RuntimeDoTransporte` |
  | `PolicyError` | `ErroPolitica` |
  | `SignerError` | `ErroSigner` |
  | `SignerErrorCode` | `CodigoErroSigner` |
  | `TransportError` | `ErroTransporte` |
  | `TransportErrorCode` | `CodigoErroTransporte` |
  | `TransportUnsupportedError` | `ErroTransporteNaoSuportado` |
  | `ENDPOINT_DATA` | `DADOS_DE_ENDPOINTS` |
  | `EndpointDataInfo` | `DescricaoDadosDeEndpoints` |
  | `EndpointRef` | `EndpointResolvido` |
  | `NfceConsultaUrls` | `UrlsConsultaNfce` |
  | `NfceEndpointQuery` | `BuscaEndpointNfce` |
  | `NfeEndpointQuery` | `BuscaEndpointNfe` |
  | `TlsProfile` | `PerfilTls` |
  | `allEndpoints` | `todosOsEndpoints` |
  | `ambienteHosts` | `hostsDoAmbiente` |
  | `nfceConsultaUrls` | `urlsConsultaNfce` |
  | `tlsProfileForHost` | `perfilTlsDoHost` |
  | `tlsProfiles` | `perfisTls` |
  | `AllowlistPolicyOptions` | `PoliticaDeHostsPermitidosOpcoes` |
  | `allowlistPolicy` | `politicaDeHostsPermitidos` |
  | `allPolicies` | `todasAsPoliticas` |
  | `DENO_CAPABILITIES` | `CAPACIDADES_DENO` |
  | `DenoHttpApi` | `ApiHttpDeno` |
  | `DenoTransportOptions` | `TransporteDenoOpcoes` |
  | `createDenoTransport` | `criarTransporteDeno` |
  | `NodeTransportOptions` | `TransporteNodeOpcoes` |
  | `checkLocalCertificate` | `conferirCertificadoLocal` |
  | `createNodeTransport` | `criarTransporteNode` |
  | `CreateTransportOptions` | `CriarTransporteOpcoes` |
  | `createTransport` | `criarTransporte` |
  | `HelperFailureData` | `DadosDaFalhaDoHelper` |
  | `classifyHelperFailure` | `classificarFalhaDoHelper` |
  | `classifyTransportFailure` | `classificarFalhaDeTransporte` |
  | `http403Error` | `erroHttp403` |
  | `detectRuntime` | `detectarRuntime` |
  | `unsupportedReasons` | `motivosNaoSuportado` |
  | `pemIdentity` | `identidadePem` |
  | `soap12ContentType` | `contentTypeSoap12` |
  | `soap12Envelope` | `envelopeSoap12` |
  | `soapBody` | `lerBodySoap` |
  | `soapFault` | `lerSoapFault` |
  | `OpenPkcs11Options` | `AbrirPkcs11Opcoes` |
  | `OpenRemoteOptions` | `AbrirRemotoOpcoes` |
  | `SIGNER_PROTOCOL_VERSION` | `VERSAO_PROTOCOLO_SIGNER` |
  | `SignerChannel` | `CanalSigner` |
  | `SignerClientOptions` | `ClienteSignerOpcoes` |
  | `SignerConnection` | `ConexaoSigner` |
  | `SignerHello` | `HelloDoSigner` |
  | `SignerIdentity` | `IdentidadeSigner` |
  | `connectSignerChannel` | `conectarCanalSigner` |
  | `cryptoKeyTlsSigner` | `assinadorTlsDeCryptoKey` |
  | `digestTlsSigner` | `assinadorTlsDeDigest` |
  | `lineSplitter` | `divisorDeLinhas` |
  | `parseTlsTranscript` | `lerTranscricaoTls` |
  | `StartSignerOptions` | `IniciarSignerOpcoes` |
  | `connectSigner` | `conectarSigner` |
  | `startSigner` | `iniciarSigner` |
  | `toSineteError` | `paraErroSinete` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CanalSigner` | `onLine.listener.line` | `aoReceberLinha.ouvinte.linha` |
  | `CanalSigner` | `onClose.listener.reason` | `aoFechar.ouvinte.motivo` |
  | `IdentidadeSigner` | `resetPool.options.dropSessions` | `reiniciarPool.opcoes.descartarSessoes` |
  | `HelperTlsExterno` | `request.identity` | `enviar.identidade` |
  | `HelperTlsExterno` | `request.request` | `enviar.pedido` |
  | `PoliticaDeHosts` | `check.request` | `conferir.pedido` |
  | `AssinadorTls` | `sign.input` | `assinar.entrada` |
  | `AssinadorTls` | `sign.scheme` | `assinar.esquema` |
  | `AssinadorTls` | `sign.context` | `assinar.contexto` |
  | `Transporte` | `send.request` | `enviar.pedido` |
  | `TransporteOpcoes` | `audit.event` | `auditoria.evento` |
  | `ErroPolitica` | `constructor.details` | `constructor.detalhes` |
  | `identidadePem` | `options.chain` | `opcoes.cadeia` |
  | `ErroSigner`, `ErroTransporte`, `ErroTransporteNaoSuportado` | `constructor.options` | `constructor.opcoes` |
  | `envelopeSoap12` | `options.header` | `opcoes.cabecalho` |
  | `ErroTransporteNaoSuportado` | `constructor.reasons` | `constructor.motivos` |
  | `ErroTransporteNaoSuportado` | `constructor.alternative` | `constructor.alternativa` |
  | `conectarSigner` | `options.socketPath` | `opcoes.caminhoDoSocket` |
  | `CanalSigner` | `send.line` | `enviar.linha` |
  | `CanalSigner` | `onLine.listener` | `aoReceberLinha.ouvinte` |
  | `CanalSigner` | `onClose.listener` | `aoFechar.ouvinte` |
  | `ConexaoSigner` | `openRemote.options` | `abrirRemoto.opcoes` |
  | `ConexaoSigner` | `openPkcs11.options` | `abrirPkcs11.opcoes` |
  | `IdentidadeSigner` | `resetPool.options` | `reiniciarPool.opcoes` |
  | `certificadoAberto` | `options.signer` | `opcoes.assinador` |
  | `certificadoAberto` | `@retorno.signer` | `@retorno.assinador` |
  | `divisorDeLinhas` | `onLine.line` | `aoReceberLinha.linha` |
  | `divisorDeLinhas` | `@retorno.chunk` | `@retorno.pedaco` |
  | `lerTranscricaoTls` | `@retorno.serverCertificate` | `@retorno.certificadoDoServidor` |
  | `criarTransporte`, `politicaDeHostsPermitidos`, `criarTransporteDeno`, `identidadePem`, `envelopeSoap12` e mais 5 | `options` | `opcoes` |
  | `PoliticaDeHostsPermitidosOpcoes` | `ports` | `portas` |
  | `PoliticaDeHostsPermitidosOpcoes` | `requireTpAmbInBody` | `exigirTpAmbNoCorpo` |
  | `EventoDeAuditoria` | `path` | `caminho` |
  | `EventoDeAuditoria`, `PedidoHttpDoHelper`, `PedidoParaPolitica`, `PedidoTransporte` | `method` | `metodo` |
  | `EventoDeAuditoria` | `errorCode` | `codigoDoErro` |
  | `EventoDeAuditoria` | `durationMs` | `duracaoMs` |
  | `TransporteDenoOpcoes` | `unknownHosts` | `hostsDesconhecidos` |
  | `DescricaoDadosDeEndpoints` | `endpointsVersion` | `versaoDosEndpoints` |
  | `DescricaoDadosDeEndpoints` | `tlsProfilesVersion` | `versaoDosPerfisTls` |
  | `DescricaoDadosDeEndpoints` | `tlsProfilesSource` | `fonteDosPerfisTls` |
  | `EndpointResolvido`, `UrlsConsultaNfce` | `source` | `fonte` |
  | `HelperTlsExterno` | `protocolVersion` | `versaoDoProtocolo` |
  | `HelperTlsExterno` | `request` | `enviar` |
  | `HelperTlsExterno`, `Transporte`, `CanalSigner`, `IdentidadeSigner` | `close` | `fechar` |
  | `PedidoHttpDoHelper`, `PedidoTransporte`, `RespostaTransporte` | `headers` | `cabecalhos` |
  | `PedidoHttpDoHelper`, `PedidoParaPolitica`, `PedidoTransporte`, `RespostaTransporte`, `envelopeSoap12` | `body` | `corpo` |
  | `PoliticaDeHosts` | `check` | `conferir` |
  | `IdentidadeTls` | `kind` | `tipo` |
  | `IdentidadeTls` | `certChain` | `cadeia` |
  | `IdentidadeTls`, `assinadorTlsDeCryptoKey` | `key` | `chave` |
  | `IdentidadeTls`, `TransporteOpcoes`, `certificadoAberto` | `identity` | `identidade` |
  | `DescricaoTls` | `protocol` | `protocolo` |
  | `DescricaoTls`, `PerfilTls` | `cipher` | `cifra` |
  | `DescricaoTls` | `resumed` | `retomada` |
  | `DescricaoTls` | `clientCertificateLoaded` | `certificadoLocalCarregado` |
  | `DescricaoTls` | `signatures` | `assinaturas` |
  | `PerfilTls` | `uses` | `usos` |
  | `PerfilTls` | `tlsVersions` | `versoesTls` |
  | `PerfilTls` | `maxTls` | `tlsMaximo` |
  | `PerfilTls` | `keyExchange` | `trocaDeChaves` |
  | `PerfilTls` | `clientCert` | `certificadoDoCliente` |
  | `PerfilTls` | `clientCertEvidence` | `evidenciaDoCertificadoDoCliente` |
  | `PerfilTls` | `serverRoot` | `raizDoServidor` |
  | `PerfilTls` | `serverRootName` | `nomeDaRaizDoServidor` |
  | `PerfilTls` | `sessionResumption` | `retomadaDeSessao` |
  | `ContextoAssinaturaTls` | `purpose` | `finalidade` |
  | `ContextoAssinaturaTls` | `connectionId` | `idDaConexao` |
  | `AssinadorTls` | `certificateChain` | `cadeia` |
  | `AssinadorTls` | `sign` | `assinar` |
  | `Transporte`, `motivosNaoSuportado` | `capabilities` | `capacidades` |
  | `Transporte`, `CanalSigner` | `send` | `enviar` |
  | `CapacidadesDoTransporte` | `renegotiation` | `renegociacao` |
  | `CapacidadesDoTransporte` | `sigalgsControl` | `controleDeSigalgs` |
  | `CapacidadesDoTransporte` | `clientCertificateCheck` | `conferenciaDoCertificadoLocal` |
  | `TransporteOpcoes` | `policy` | `politica` |
  | `TransporteOpcoes`, `AbrirPkcs11Opcoes`, `AbrirRemotoOpcoes` | `additionalCa` | `acsAdicionais` |
  | `TransporteOpcoes` | `rejectOn403` | `recusarEm403` |
  | `TransporteOpcoes` | `audit` | `auditoria` |
  | `RespostaTransporte` | `text` | `texto` |
  | `todasAsPoliticas` | `policies` | `politicas` |
  | `classificarFalhaDoHelper` | `data` | `dados` |
  | `classificarFalhaDeTransporte` | `err` | `erro` |
  | `classificarFalhaDeTransporte` | `context` | `contexto` |
  | `mdfeEndpoint`, `nfceEndpoint`, `nfeEndpoint`, `nfseEndpoint` | `query` | `busca` |
  | `identidadePem` | `keyStore` | `certificado` |
  | `contentTypeSoap12` | `action` | `acao` |
  | `ErroTransporteNaoSuportado` | `reasons` | `motivos` |
  | `motivosNaoSuportado` | `profile` | `perfil` |
  | `TransporteNodeOpcoes` | `trust` | `confianca` |
  | `TransporteNodeOpcoes` | `keepAlive` | `manterConexao` |
  | `conferirCertificadoLocal` | `expectedLeaf` | `folhaEsperada` |
  | `AbrirPkcs11Opcoes` | `module` | `modulo` |
  | `AbrirPkcs11Opcoes` | `serial` | `numeroDeSerie` |
  | `AbrirPkcs11Opcoes` | `label` | `rotulo` |
  | `AbrirPkcs11Opcoes` | `keyId` | `idDaChave` |
  | `AbrirPkcs11Opcoes`, `IdentidadeSigner`, `assinadorTlsDeCryptoKey`, `assinadorTlsDeDigest` | `chain` | `cadeia` |
  | `AbrirRemotoOpcoes`, `assinadorTlsDeDigest` | `signer` | `assinador` |
  | `AbrirRemotoOpcoes` | `allowedHosts` | `hostsPermitidos` |
  | `AbrirRemotoOpcoes` | `signTimeoutMs` | `prazoDaAssinaturaMs` |
  | `CanalSigner`, `divisorDeLinhas` | `onLine` | `aoReceberLinha` |
  | `CanalSigner` | `onClose` | `aoFechar` |
  | `ClienteSignerOpcoes` | `client` | `cliente` |
  | `ClienteSignerOpcoes` | `controlTimeoutMs` | `prazoDeControleMs` |
  | `ConexaoSigner` | `openRemote` | `abrirRemoto` |
  | `ConexaoSigner` | `openPkcs11` | `abrirPkcs11` |
  | `ConexaoSigner` | `stats` | `estatisticas` |
  | `IdentidadeSigner` | `tlsIdentity` | `identidadeTls` |
  | `IdentidadeSigner` | `documentSigner` | `assinadorDeDocumentos` |
  | `IdentidadeSigner` | `resetPool` | `reiniciarPool` |
  | `conectarCanalSigner` | `channel` | `canal` |
  | `lerTranscricaoTls` | `transcript` | `transcricao` |
  | `IniciarSignerOpcoes` | `binary` | `binario` |
  | `IniciarSignerOpcoes` | `rootsFiles` | `arquivosDeRaizes` |
  | `IniciarSignerOpcoes` | `auditFile` | `arquivoDeAuditoria` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `TransporteDenoOpcoes` | `'allow'` | `'permitir'` |
  | `TransporteDenoOpcoes` | `'refuse'` | `'recusar'` |
  | `TransporteNodeOpcoes` | `'bundled'` | `'embarcada'` |
  | `TransporteNodeOpcoes` | `'system'` | `'sistema'` |
  | `PerfilTls` | `'renegotiation'` | `'renegociacao'` |
  | `RuntimeDoTransporte` | `'custom'` | `'personalizada'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/endpoints.json` | `authorizers` | `autorizadores` |
  | `data/endpoints.json` | `ufMap` | `mapaDeUfs` |
  | `data/endpoints.json` | `retrievedAt` | `coletadoEm` |
  | `data/endpoints.json`, `data/tls-profiles.json` | `source` | `fonte` |
  | `data/endpoints.json` | `consultasSource` | `fonteDasConsultas` |
  | `data/endpoints.json` | `sources` | `fontes` |
  | `data/endpoints.json` | `ufMapRule` | `regraDoMapaDeUfs` |
  | `data/endpoints.json` | `sourceUpdatedAt` | `fonteAtualizadaEm` |
  | `data/tls-profiles.json` | `cipher` | `cifra` |
  | `data/tls-profiles.json` | `clientCert` | `certificadoDoCliente` |
  | `data/tls-profiles.json` | `clientCertEvidence` | `evidenciaDoCertificadoDoCliente` |
  | `data/tls-profiles.json` | `keyExchange` | `trocaDeChaves` |
  | `data/tls-profiles.json` | `maxTls` | `tlsMaximo` |
  | `data/tls-profiles.json` | `serverRoot` | `raizDoServidor` |
  | `data/tls-profiles.json` | `serverRootName` | `nomeDaRaizDoServidor` |
  | `data/tls-profiles.json` | `sessionResumption` | `retomadaDeSessao` |
  | `data/tls-profiles.json` | `tlsVersions` | `versoesTls` |
  | `data/tls-profiles.json` | `uses` | `usos` |
  | `data/endpoints.json`, `data/tls-profiles.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/endpoints.json`, `data/tls-profiles.json` | `version` | `versao` |
  | `data/tls-profiles.json` | `probedAt` | `sondadoEm` |
  Também mudam nesta versão:
  
  - `name` de cada classe de erro é o nome novo da classe (`ErroTransporte`, `ErroSigner`, `ErroPolitica`, `ErroTransporteNaoSuportado`).
  - Chaves de `detalhes`: `reasons` → `motivos` e `alternative` → `alternativa` (`ErroTransporteNaoSuportado`), `alert` → `alerta`, `systemCode` → `codigoDoSistema`, `stage` → `etapa` e `helper` → `mensagemDoHelper` (falhas de rede e TLS), `source` → `fonte` (`servico_nao_oferecido`), `code` → `codigo` (`ErroSigner` com o código do helper).
  - `detectarRuntime()` devolve `'navegador'` onde antes devolvia `'browser'`.
  - Campos do log do helper: `line` → `linha`.
  - `src/data/endpoints.json` e `src/data/tls-profiles.json`: além das chaves, `certificadoDoCliente: 'renegotiation'` passa a `'renegociacao'`, e `versaoDoFormato` sobe para 2.
  - Os nomes do protocolo do helper `sinete-signer` no fio (métodos, campos, `stage`, `x509`, `mode`, `scheme`, `purpose`, `backend`) ficam como estão (exceção 1 do ADR 0015); `Signer` segue como nome próprio (`iniciarSigner`, `ErroSigner`).
- ae8ab90: Nomes da API pública em português (ADR 0015, fase 1). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `caepfCheckDigits` | `calcularDvCaepf` |
  | `formatCaepf` | `formatarCaepf` |
  | `isValidCaepf` | `caepfValido` |
  | `parseCaepf` | `lerCaepf` |
  | `ChaveAcessoParts` | `PartesChaveAcesso` |
  | `ChaveParseOptions` | `LerChaveAcessoOpcoes` |
  | `buildChaveAcesso` | `montarChaveAcesso` |
  | `chaveAcessoCheckDigit` | `calcularDvChaveAcesso` |
  | `formatChaveAcesso` | `formatarChaveAcesso` |
  | `isValidChaveAcesso` | `chaveAcessoValida` |
  | `parseChaveAcesso` | `lerChaveAcesso` |
  | `cnpjCheckDigits` | `calcularDvCnpj` |
  | `formatCnpj` | `formatarCnpj` |
  | `isAlphanumericCnpj` | `cnpjAlfanumerico` |
  | `isValidCnpj` | `cnpjValido` |
  | `parseCnpj` | `lerCnpj` |
  | `ParseOptions` | `LerOpcoes` |
  | `cpfCheckDigits` | `calcularDvCpf` |
  | `formatCpf` | `formatarCpf` |
  | `isValidCpf` | `cpfValido` |
  | `parseCpf` | `lerCpf` |
  | `IeCheck` | `CalculoDvIe` |
  | `IeParseOptions` | `LerIeOpcoes` |
  | `IeRange` | `FaixaIe` |
  | `IeTableInfo` | `DescricaoTabelaIe` |
  | `IeUfRule` | `RegraIeUf` |
  | `IeVariant` | `VarianteIe` |
  | `completeIe` | `completarIe` |
  | `formatIe` | `formatarIe` |
  | `IE_TABLE` | `TABELA_IE` |
  | `ieCheckDigits` | `calcularDvIe` |
  | `ieRule` | `regraIe` |
  | `isIeIsento` | `ieIsenta` |
  | `isValidIe` | `ieValida` |
  | `parseIe` | `lerIe` |
  | `ValidationIssueCode` | `CodigoOcorrencia` |
  | `VALIDATION_ISSUE_CODES` | `CODIGOS_OCORRENCIA` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ChaveAcesso` | `layout` | `leiaute` |
  | `LerChaveAcessoOpcoes` | `checkEmitente` | `conferirEmitente` |
  | `LerChaveAcessoOpcoes` | `clock` | `relogio` |
  | `LerChaveAcessoOpcoes` | `layout` | `leiaute` |
  | `CNPJ_ALFANUMERICO_VIGENCIA` | `source` | `fonte` |
  | `LerOpcoes` | `path` | `caminho` |
  | `FaixaIe` | `slice` | `posicoes` |
  | `FaixaIe` | `min` | `minimo` |
  | `FaixaIe` | `max` | `maximo` |
  | `FaixaIe` | `add` | `acrescimo` |
  | `FaixaIe` | `map` | `troca` |
  | `CalculoDvIe` | `at` | `posicao` |
  | `CalculoDvIe` | `over` | `posicoesSomadas` |
  | `CalculoDvIe` | `weights` | `pesos` |
  | `CalculoDvIe` | `mod` | `modulo` |
  | `CalculoDvIe` | `result` | `resultado` |
  | `CalculoDvIe` | `map` | `troca` |
  | `CalculoDvIe` | `digitSum` | `somarAlgarismos` |
  | `CalculoDvIe` | `times` | `multiplicador` |
  | `CalculoDvIe` | `add` | `acrescimo` |
  | `CalculoDvIe` | `ranges` | `faixas` |
  | `VarianteIe` | `length` | `tamanho` |
  | `VarianteIe` | `pattern` | `padrao` |
  | `VarianteIe` | `mask` | `mascara` |
  | `VarianteIe` | `legacy` | `legado` |
  | `VarianteIe` | `checks` | `digitosVerificadores` |
  | `RegraIeUf` | `sources` | `fontes` |
  | `RegraIeUf` | `notes` | `notas` |
  | `RegraIeUf` | `variants` | `variantes` |
  | `DescricaoTabelaIe` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoTabelaIe` | `version` | `versao` |
  | `DescricaoTabelaIe` | `sources` | `fontes` |
  | `InscricaoEstadual` | `kind` | `tipo` |
  | `InscricaoEstadual` | `value` | `valor` |
  | `InscricaoEstadual` | `formatted` | `formatada` |
  | `InscricaoEstadual` | `variant` | `variante` |
  | `InscricaoEstadual` | `legacy` | `legado` |
  | `LerIeOpcoes` | `allowIsento` | `aceitarIsento` |
  | `LerIeOpcoes` | `allowLegacy` | `aceitarLegado` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CalculoDvIe` | `'complement'` | `'complemento'` |
  | `CalculoDvIe` | `'remainder'` | `'resto'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/ie.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/ie.json` | `version` | `versao` |
  | `data/ie.json` | `sources` | `fontes` |
  | `data/ie.json` | `notes` | `notas` |
  | `data/ie.json` | `variants` | `variantes` |
  | `data/ie.json` | `length` | `tamanho` |
  | `data/ie.json` | `pattern` | `padrao` |
  | `data/ie.json` | `mask` | `mascara` |
  | `data/ie.json` | `legacy` | `legado` |
  | `data/ie.json` | `checks` | `digitosVerificadores` |
  | `data/ie.json` | `at` | `posicao` |
  | `data/ie.json` | `over` | `posicoesSomadas` |
  | `data/ie.json` | `weights` | `pesos` |
  | `data/ie.json` | `mod` | `modulo` |
  | `data/ie.json` | `result` | `resultado` |
  | `data/ie.json` | `map` | `troca` |
  | `data/ie.json` | `digitSum` | `somarAlgarismos` |
  | `data/ie.json` | `times` | `multiplicador` |
  | `data/ie.json` | `add` | `acrescimo` |
  | `data/ie.json` | `ranges` | `faixas` |
  | `data/ie.json` | `slice` | `posicoes` |
  | `data/ie.json` | `min` | `minimo` |
  | `data/ie.json` | `max` | `maximo` |
  
  Valores dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/ie.json` | `'complement'` | `'complemento'` |
  | `data/ie.json` | `'remainder'` | `'resto'` |
  
  Também mudam nesta versão:
  
  - Parâmetros: `lerX(entrada, opcoes?)`, `formatarX(valor)`, `calcularDvIe(valor, calculo)`, `montarChaveAcesso(partes)`, `completarIe(base, uf, idDaVariante?)`.
  - `src/data/ie.json`: as chaves seguem a tabela acima, e o `notes` do topo virou `notas`.

### Patch Changes

- Updated dependencies [4a3d258]
- Updated dependencies [2bd9b9a]
- Updated dependencies [2a46db6]
- Updated dependencies [84080ad]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [84080ad]
- Updated dependencies [84080ad]
- Updated dependencies [84080ad]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [d824983]
  - @sinete/validators@0.2.0
  - @sinete/nfe@0.2.0
  - @sinete/mdfe@0.2.0
  - @sinete/cert@0.2.0
  - @sinete/cli@0.2.0
  - @sinete/core@0.2.0
  - @sinete/da@0.2.0
  - @sinete/nfse@0.2.0
  - @sinete/emissor@0.2.0
  - @sinete/transport@0.2.0
  - @sinete/schemas@0.2.0
  - @sinete/ibs-cbs-dados@2026.9.2
  - @sinete/ibs-cbs@0.2.0
  - @sinete/rejeicoes@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [14defbd]
  - @sinete/transport@0.1.1

## 0.1.0

### Minor Changes

- 515861a: `sinete agents-md`: faz upsert do bloco do sinete no `AGENTS.md` do projeto, entre `<!-- BEGIN:sinete-agent-rules -->` e `<!-- END:sinete-agent-rules -->`, sem tocar no resto, e cria o `CLAUDE.md` com `@AGENTS.md` se não existir. O bloco manda o agente de código ler a documentação embarcada da versão instalada, dá as regras que evitam nota duplicada e um índice curto dos pacotes. `CliIo` ganha `writeFile` opcional (sem ela, o `agents-md` sai com código 2); `upsertBloco` e `BLOCO_AGENTS` estão exportados.
- 515861a: `sinete agents-md` também instala a skill `sinete` (`SKILL.md` no formato Agent Skills) em `.claude/skills/sinete/` (Claude Code) e `.agents/skills/sinete/` (Codex e outras ferramentas do padrão), como complemento do bloco do `AGENTS.md`: a skill manda o agente ler a documentação embarcada da versão instalada, sem duplicá-la. O comando a atualiza a cada execução enquanto ela traz a linha `<!-- sinete-skill: ... -->`; um `SKILL.md` que já existe sem a linha é do projeto e é mantido. `--sem-skill` não instala nem atualiza; `--imprimir` segue só mostrando o bloco. `upsertSkill`, `SKILL_SINETE`, `DIRETORIOS_SKILL` e `MARCADOR_SKILL` estão exportados.
- 515861a: `SineteError` ganha `docs`, o caminho da página do código na documentação embarcada (`erros/<code>.md`, relativo a `node_modules/sinete/docs/`), como propriedade própria e no `toJSON`; `paginaDoErro(code)` monta o caminho.
- 515861a: Novo subpath `@sinete/da/nfse` (e `sinete/da/nfse`): `danfse` gera o DANFSe v2 da NFS-e Nacional pela NT SE/CGNFS-e 008/2026 v1.02, em PDF e HTML, a partir do `NFSe` autorizado nos pacotes de esquemas 1.01 de 20260209 e de 20260727. A4 retrato numa página só, QR Code da consulta pública com a chave, "NFS-e SEM VALIDADE JURÍDICA" em produção restrita e marcas d'água de cancelada e substituída pelo evento registrado (`cancelamento`, `substituicao`) ou por `true`; canhoto opcional e `nomeMunicipio` para os endereços. O `TextOp` do modelo ganha `rgb`, opcional, para o texto em cor que a NT pede; os outros documentos não mudam.
- 515861a: Documentação embarcada: a contingência automática no guia de contingência, na NFC-e, na retomada e no store SQL (tabela e métodos para o PostgreSQL), e uma regra nova no bloco do `AGENTS.md`. A NF-e só vai à SVC ativada pela SEFAZ de origem (107 no status da SVC), e a NFC-e off-line não depende de ativação.
- 515861a: A documentação de uso vai no pacote, em `docs/` (`node_modules/sinete/docs/`, `node_modules/@sinete/emissor/docs/`): tutorial da primeira NF-e em homologação contra a SEFAZ simulada, guias de como fazer (store em SQL com a suíte de contrato, retomada, contingência, cancelamento, CC-e, MDF-e com encerramento, NFS-e, IBS/CBS, browser com transmissão no servidor, documentos auxiliares, ocorrências de validação), explicações, a referência gerada dos tipos, uma página por código de erro e o bloco do `AGENTS.md`.
- 515861a: Documentação embarcada: guia "Como emitir NFC-e" (regras do modelo 65, QR Code versões 2 e 3, contingência off-line), a contingência com a NFC-e off-line e o bloco do `AGENTS.md` com a NFC-e e os nomes novos do `sinete/nfe`.
- 515861a: O DANFSe passa a ser gerado localmente, pelo `@sinete/da/nfse`, porque a API de geração do ADN foi suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026) e responde 404.
  
  Mudança de API no emissor de NFS-e (`@sinete/emissor/nfse`): `pdf(chave)`, que pedia o PDF ao ADN e devolvia `Promise<Uint8Array | undefined>`, virou `pdf(nfse, opcoes?)`, que recebe o XML da NFS-e (o `proc` do desfecho autorizado), gera o DANFSe v2 sem ir à rede e devolve `Promise<Uint8Array>`. Novos: `pdfCancelado(nfse, evento, opcoes?)`, com a marca de cancelada ou substituída pelo evento registrado, e `pdfPorChave(chave, opcoes?)`, que consulta a NFS-e e os eventos de cancelamento na Sefin e gera com a marca (`undefined` se a Sefin não conhece a chave). A opção `da` aceita o módulo `@sinete/da/nfse`, como nos emissores de NF-e e MDF-e.
  
  Remoção no `@sinete/nfse`: o `NfseClient` não tem mais o `obterDanfse`. Quem o chamava gera o DANFSe com `danfse` de `@sinete/da/nfse` a partir do XML da NFS-e.
- 515861a: Ocorrências de validação classificadas pela fase em que nasceram (ADR 0011): `ValidationIssue.origem` é `entrada` quando a conferência foi sobre a entrada do domínio (o `path` é da entrada e corrigir o valor ali resolve) e `montagem` quando foi sobre o que o sinete produziu (XML contra o XSD e o PL, chave gerada, grupo IBS/CBS da calculadora, regras da NT). `buildNfe`, `buildMdfe` e `buildDps` sempre preenchem; o campo é opcional no tipo, então quem constrói ocorrências fora do sinete não quebra. A calculadora de IBS/CBS pode marcar a origem das próprias ocorrências; sem marca, entram como `montagem`.
  
  `rotuloDoCaminho(path)` no `@sinete/nfe` e no `@sinete/mdfe` dá o rótulo em português do caminho de uma ocorrência (`Item 2, Descrição do produto`, `Condutor 1, CPF`), para os caminhos da entrada e do documento montado, inclusive os do validador de XSD. O mecanismo fica no `@sinete/core` (`normalizarCaminho`, `criarRotuloDoCaminho`) para os outros documentos.
- 515861a: A API de geração do DANFSe do ADN, suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026), sai dos dados e do simulador. Mudança de API: `NfseApi` do `@sinete/transport` não tem mais `'danfse'`, e o `nfseEndpoint` não resolve mais essa base; no `@sinete/sefaz-sim`, `NFSE_SIM_PREFIXOS` perde a chave `danfse`, `NfseRota` perde a rota `'danfse'` e o `GET /danfse/{chave}` passa a responder 404. O DANFSe v2 sai do XML da NFS-e pelo `@sinete/da/nfse`.
- 515861a: Novo `sinete/emissor` com os subpaths `sinete/emissor/nfe`, `/mdfe`, `/nfse`, `/memoria` e `/contrato`, que reexportam o `@sinete/emissor`; os emissores de poucas linhas (`createNfeEmissor`, `createMdfeEmissor`, `createNfseEmissor`) estão lá, não em `sinete/nfe`, `sinete/mdfe` e `sinete/nfse`. Acompanha as renomeações do ADR 0009 nos clientes.
- 515861a: Primeira versão do guarda-chuva `sinete`: um pacote só, sem entrada raiz, com um subpath por entrada dos `@sinete/*` (`sinete/nfe`, `sinete/nfe/ibs-cbs`, `sinete/mdfe`, `sinete/nfse`, `sinete/da` e `sinete/da/nfe`, `/nfce`, `/mdfe`, `/cce`, `sinete/ibs-cbs` e os subpaths, `sinete/ibs-cbs-dados`, `sinete/validators`, `sinete/cert`, `sinete/transport`, `sinete/rejeicoes`, `sinete/schemas/...`, `sinete/core` e `sinete/core/xml`), cada um reexportando o pacote correspondente, e o bin `sinete` com a CLI. As versões dos `@sinete/*` vão fixadas, então cada versão do guarda-chuva é um conjunto testado junto. Sobe de `0.0.0`, o marcador já publicado no npm.
- 515861a: Novo subpath `@sinete/transport/signer` (e `sinete/transport/signer`): cliente do helper nativo `sinete-signer` para certificado A3 em token PKCS#11, A3 em nuvem de PSC, OpenBao Transit e `CryptoKey` não exportável. `startSigner` sobe o binário, `connectSigner` conecta no socket Unix, `connectSignerChannel` fala o protocolo sobre qualquer canal; `openRemote` aplica a política do dono da chave e `openPkcs11` devolve também o `documentSigner`, que assina XML pelo `dfe.sign` validado pelo helper; `certificadoAberto` monta o certificado que o `@sinete/emissor` aceita. Falhas do helper viram os `TransportError` de sempre (`classifyHelperFailure`) ou o novo `SignerError` (`signer_indisponivel`, `signer_protocolo`, `assinatura_tls_recusada`, `assinatura_tls_expirou`, `pkcs11_falhou`, `assinatura_documento_recusada`). `TlsInfo` ganha `signatures`.
  
  Mudança incompatível: `TlsIdentity` fica com `pem` e `helper`. Os tipos `external` e `pkcs11`, que só lançavam `UnsupportedError`, saíram; use `openRemote` e `openPkcs11`, que devolvem a identidade `helper`. `TlsSignContext.purpose` passa a ser `'tls12-client-certificate-verify'`, o valor do protocolo.

### Patch Changes

- 515861a: A documentação embarcada acompanha a API nova do emissor: guia de como emitir por vários emitentes no mesmo servidor (certificado aberto, pool com `chave`, `aoDecidir` e `jaGuardado` por chamada, entrada preparada), os desfechos `ja-guardado`, `anterior` e `situacaoPosterior` na retomada e na explicação dos bytes, e o bloco do `AGENTS.md` com a entrada preparada e o `abrirCertificado`.
- 515861a: Documentação embarcada: as regras do destinatário conferidas antes do envio, no guia das ocorrências de validação; o tutorial passa a informar o endereço do destinatário da NF-e (RV E05-10).
- 515861a: Documentação embarcada: a inutilização não existe na SVC e fica para o ambiente normal da UF, no guia de contingência.
- 515861a: A barreira da recusa repetida passa a contar (ADR 0012): a mesma recusa (mesmo conteúdo e mesmo `cStat`) volta à SEFAZ até o limite dentro da janela, e só a tentativa seguinte lança `RecusaRepetidaError`. Novo `recusaRepetida.limite`, 3 por padrão (a 4ª tentativa igual não sai); a janela conta desde a primeira recusa da sequência. Assim o reenvio depois de resolver a causa fora da nota (o credenciamento do emitente, 203) passa sem `reenviarRecusado`. Quebra para quem implementou o store: `registrarRecusa` recebe `janelaMs` e conta a sequência numa instrução atômica (mesma recusa dentro da janela soma 1, outra ou a janela vencida recomeça em 1), `recusaRecente` filtra pela primeira da sequência e `RecusaRegistrada` ganha `vezes` e `primeiraEm`; o guia `store-sql.md` traz a tabela com as colunas novas. `details` do erro ganha `primeiraEm`, `vezes` e `limite`. A suíte de contrato ganha os casos da conta.
- 515861a: Barreira da recusa repetida (ADR 0012): com um `TransmissaoStore` que implementa os novos métodos opcionais `registrarRecusa` e `recusaRecente`, o emissor lembra o SHA-256 dos bytes descartados por uma recusa da SEFAZ e lança `RecusaRepetidaError` (`recusa_repetida`), antes de gravar e sem ir à SEFAZ, quando a mesma `ref` montaria os mesmos bytes dentro da janela (1 hora por padrão, `recusaRepetida: { janelaMs }` ou `false`). Evita o bloqueio por consumo indevido (rejeição 656). A nota corrigida e a retomada de bytes gravados nunca são barradas; a recusa do serviço (108, 109, 999) não conta; `emitir(ref, entrada, { reenviarRecusado: true })` envia depois de uma correção fora da nota. O store em memória implementa os dois métodos; store com um só lança `ConfigError`. A suíte de contrato ganha três casos, incluídos por padrão: o adaptador sem os métodos passa `recusas: false`. `PerfilDocumento` ganha `transitorio` opcional.
  
  O emissor da NF-e confere o certificado antes de assinar: sem CNPJ nem CPF, `ConfigError` (rejeição 282); emitente de outro CNPJ-base ou CPF, `ValidationError` com `emitente_difere_do_certificado` (213, 227).
- 515861a: A montagem confere regras da SEFAZ que só dependem do documento e voltavam como rejeição (ADR 0012), com `origem: 'entrada'`: série de emitente CNPJ de 0 a 889 (RV C02-30 e B26-10, rejeições 503 e 244), CST 50 ou 51 com destinatário contribuinte isento fora das exceções (RV N12-80, 529), duplicata sem vencimento ou vencendo antes da emissão (Y09-20, 900) ou da parcela anterior (Y09-30, 850) e parcela única vencendo na emissão (NT 2025.001 v1.03, Y09-40, 853). Novo `conferirEmitenteDoCertificado` (RV F03 e F03A) e o código `emitente_difere_do_certificado`. O cliente recusa, antes de enviar, o autor explícito de cancelamento, cancelamento por substituição e CC-e diferente do emitente da chave (`autor_difere_do_emitente`, RV P12-44, 574).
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
  - @sinete/cli@0.1.0
  - @sinete/nfe@0.1.0
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
  - @sinete/da@0.1.0
  - @sinete/mdfe@0.1.0
  - @sinete/emissor@0.1.0
  - @sinete/nfse@0.1.0
  - @sinete/ibs-cbs-dados@2026.9.1
  - @sinete/ibs-cbs@0.1.0
  - @sinete/rejeicoes@0.1.0
  - @sinete/schemas@0.1.0
  - @sinete/validators@0.1.0
