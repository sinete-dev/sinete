# @sinete/nfe

## 0.7.2

### Patch Changes

- 9adb2b4: A chave da Nota Fiscal Fácil (`tpEmis` 3) com emitente pessoa física é aceita em qualquer série. A NT 2021.002 v1.12 (item 2.1, RV BA02-30 e P12-26) põe o ano na série e identifica o emitente pelo 5º dígito do número (1 é CNPJ, 2 é CPF), e `lerChaveAcesso` exigia CNPJ de 0 a 909. Com isso, a consulta, a manifestação e a referência a essas notas eram recusadas com `chave_emitente_invalido` antes de chegar à SEFAZ. `cpf` e `cnpj` da chave lida seguem a mesma regra. Chave de `tpEmis` 3 anterior a abril de 2021 é do SCAN e continua pela série.
- 6a136f7: `rotuloDoCaminho` da NF-e nomeia todos os campos de texto conferidos na entrada. Faltavam o pedido de compra e o item dele, a informação adicional do produto, os volumes, a fatura e a duplicata, a descrição do pagamento, o endereço do transportador, o país, o processo da Suframa, o texto das observações e o grupo de compra. O erro num deles saía só com o grupo (`Item 1` em vez de `Item 1, Pedido de compra`), e quem preencheu a nota não sabia o que corrigir.
- Updated dependencies [9adb2b4]
  - @sinete/validators@0.3.2

## 0.7.1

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
  - @sinete/rejeicoes@0.5.1

## 0.7.0

### Minor Changes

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
- dea88cd: NF-e em formulário de segurança (FS-DA) e DANFE de contingência conforme o Ajuste SINIEF 07/05, cláusula décima primeira.
  
  - O DANFE com `tpEmis` 2, 4 e 5, em retrato, paisagem, Simplificado, Etiqueta e Tipo 2, imprime o motivo e o início da contingência e, enquanto a autorização está por vir, a frase obrigatória da forma de emissão. **O PDF dessas notas muda.** As outras formas de emissão saem iguais.
  - `prazoContingencia` do `@sinete/nfe`: 168 horas da emissão para transmitir a nota com EPEC ou em formulário de segurança.
  - Guia com o fluxo do FS-DA.
- dcd89b8: `montarNfe` lê o dia do fato gerador no fuso do `dhEmi`, o da UF do emitente, para as alíquotas de IBS e CBS, as regras da NT e o total da nota.
  
  Antes, o cálculo usava o dia de Brasília. Uma nota do Amazonas emitida às 23h30 de 31/12/2026 saía com a CBS de 10,40% de 2027 e com os tributos no total. Agora sai com 0,90% e sem eles, como o documento datado de 2026. Muda só a última hora do dia, ou as duas últimas no Acre, de quem emite fora do horário de Brasília.
  
  A NT não diz em que fuso a SEFAZ lê a data. O sinete segue a data escrita no documento. **Quem tem calculadora própria** precisa ler o dia no fuso de `PedidoIbsCbsNota.deslocamentoMin`, que é novo: o total da nota segue esse dia. O `deslocamentoMin` da `calculadoraIbsCbs` só vale para o pedido que não traz o fuso, e deixa de mudar o cálculo da nota do `montarNfe`.
- 07db888: `montarNfe` recusa a venda interestadual a consumidor final não contribuinte sem o DIFAL (`icmsUfDest`), rejeição 694, e a IE do emitente `ISENTO`, rejeição 554. Antes, as duas notas eram montadas e a SEFAZ as rejeitava. As exceções da regra continuam passando: Simples Nacional, remessa e retorno, CST 40 e 41, combustível derivado de petróleo, entrega na UF do emitente e as demais do ADR 0012.
  
  A chave de `gCompraGov.refDFeAnt` e do `gPagAntecipado` do cabeçalho aceita espaços e pontuação, como a de `referenciadas`, e vai limpa para o XML.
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
- a9170b9: `montarNfe` passa a conferir as regras que a SEFAZ liga em 22/03/2027 (22/02 em homologação) nos grupos novos do leiaute: segundo documento do emitente e do destinatário, contranota de produtor rural, número da DPI, nota de perda em estoque e pagamento antecipado no item. Antes dessas datas, nada muda.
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
- 4260590: Perda no transporte e sucessão no `ClienteNfe` (NT 2026.011 v1.00):
  
  - `informarPerdaDoFornecedor` (112130) e `informarPerdaDoAdquirente` (211124), com os itens perdidos, roubados, furtados ou perecidos. **De 05/04/2027 em diante, a SEFAZ deve recusar os dois em produção (em homologação, desde 08/03/2027).** A NT 2026.011 v1.00 torna obrigatória a data da perda (`dPerda`, p. 14 e 28) e, no do fornecedor, a chave da nota de compra em cada estorno. O schema publicado ainda não tem esses campos, então o sinete não os envia. Os dois eventos vão pedir uma versão nova do sinete antes dessa data ([#269](https://github.com/sinete-dev/sinete/issues/269)).
  - `responderTransferenciaSucessao` (212110 e 212120), a resposta de uma sucessora à transferência de crédito de outra.
  
  O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos.
- f7da771: **A rejeição da NF-e diz se o lote já foi julgado.** `autorizar`, `consultarRecibo` e `aguardarRecibo` devolvem `loteProcessado: true` na recusa que veio no protocolo da nota. Sem o campo, a recusa é do pedido, e um lote recebido antes ainda pode estar na fila. O mesmo `cStat` (999, 215) sai nos dois casos.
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
- 15483c4: A nota de débito 09 (retorno por recusa parcial) aceita CFOP de devolução, como manda a exceção 2 da I08-144. Antes, `montarNfe` e o simulador a recusavam com a 328. E a nota de crédito ou de débito com o tipo errado é recusada antes do envio: débito que não é de saída (1162), falta do tipo (1164 e 1009), tipo fora da finalidade dele (1163 e 1139) e crédito 02 antes de 2029 (1145).

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- cfecf9d: A chave inválida no `gPagAntecipado` do cabeçalho, ou em `gCompraGov.refDFeAnt` na nota sem IBS e CBS, é recusada no caminho dela. Antes, a do `gPagAntecipado` com o dígito errado só era recusada pela SEFAZ. O item só com o ICMS previsto do pagamento antecipado não exige o DIFAL.
- 2aa87af: Documentação: nomes de API corrigidos nas páginas de erro (`respostas[id]`, `identidade`, `cadeia()`, `posicao`), estado do projeto nos README, que diziam que nada tinha ido à SEFAZ, prazos de cancelamento e cancelamento da NFC-e por substituição, e as versões das normas citadas. Nenhum comportamento muda.
  
  **ICMS que muda em 2027 e o sinete não calcula. Confira o seu cadastro:**
  
  - **Correntes de gasolina e de diesel:** entram na monofasia do ICMS em 01/03/2027 (Convênios ICMS 129/26 e 130/26).
  - **Faturamento direto de veículos:** percentuais novos da base do ICMS para as mercadorias do Anexo XXIV do Convênio ICMS 142/18 desde 01/01/2027 (Convênio ICMS 167/26).
- bec2ea0: Na internação da Zona Franca de Manaus, com `produto.nDPI` em qualquer item, o Imposto de Importação sai do `vII` e do `vNF` totais.
  
  É a exceção da W11-10 na NT 2025.002 v1.61, em produção desde 09/12/2026. Antes, o sinete somava o II, e a SEFAZ da UF que aplica a regra recusaria a nota com 601. O II continua no item e, na nota com IBS e CBS, no `vItem` e no `vNFTot`, porque a regra do `vItem` (VB01-10) não tem essa exceção. Nessa nota, o pagamento é conferido contra o `vNFTot`.
- 065f267: `semRespostaDaSefaz(status, corpo)` diz se um HTTP 502, 503 ou 504 veio só do balanceador, sem rastro da SEFAZ. Nos clientes da NF-e e do MDF-e, o `resposta_invalida` traz a resposta em `detalhes.semRespostaDaSefaz`. O emissor usa isso no `podeImprimir`.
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
- ed36047: Acre e Bahia desligaram a inutilização em 11/11/2026 (NT 2023.002 v1.02). A partir dessa data, `inutilizar()` nessas UFs lança `servico_nao_oferecido` antes de enviar, em vez de receber 998 ou HTTP 404. `inutilizacaoEncerrada(uf, ambiente)`, do `@sinete/transport`, traz a data e a fonte.
  
  Em São Paulo o pedido continua sendo enviado, e quem responde é a SEFAZ. A obrigação de inutilizar acabou em 01/11/2026 (Ajustes SINIEF 38/2026 e 40/2026), e a SEFAZ-SP orienta seguir com o número seguinte, sem pedido. A nota técnica marca o fim do serviço para 11/11/2026, mas a [SEFAZ-SP](https://portal.fazenda.sp.gov.br/servicos/nfe) avisa que ele segue disponível até março de 2027.
- bcbf33e: O log do envio com lote recebido (`nfe.autorizacao` com `cStat` 103) traz o `nRec`, e o da consulta do recibo (`nfe.recibo`) traz a `chNFe`. Assim dá para registrar que a nota passou por recibo também quando ela sai autorizada, denegada ou recusada.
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
- 3cdc59d: Acertos na NT 2025.002 v1.61.
  
  - `validar` com `ignorarAtivacao: true` não cobra mais o grupo `IBSCBS` do MEI (UB12-10). O MEI não informa o grupo (NT 2026.005 v1.01, item 2.3).
  - `calcular` aceita `estornoDeCredito` com o cClassTrib 410029 na nota de débito de perda em estoque, com o campo novo `tpNFDebito: '07'` na operação (em `calcular` e em `paraClassificado`). A UB116-10 só o veda nessa nota a partir de 22/03/2027.
  - `montarNfe` recusa a nota de débito 03 e 08 (B25.1-30, rejeição 1289) também quando os itens trazem o grupo `IBSCBS` pronto. Antes, a regra só rodava com item classificado para a calculadora.
- 90527eb: NFC-e com IBS e CBS somados no total (a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`): pagamento, troco e `pagamentoIgualTotal` passam a usar o `vNFTot`, que soma IBS, CBS e IS (NT 2025.002 v1.61, YA03-10, YA03-20 e YA09-10). Com o `vNF`, a SEFAZ recusaria a nota com 865 ou 869. Antes disso os dois totais são iguais e nada muda. Na NF-e, só `pagamentoIgualTotal` muda.
- 6a60a61: - `@sinete/ibs-cbs`: a data da perda em estoque (`dPerda`) anterior a 2027 deixa de ser recusada no cálculo. Quem a recusa é a regra UB118a-30, só a partir da data dela (22/02/2027 em homologação e 22/03/2027 em produção).
  - `@sinete/rejeicoes`: `regras[].campo` aponta o dado que falta nas rejeições 864, 930, 932 e 1005.
  - `@sinete/nfe`: a documentação da calculadora própria lista os campos novos do pedido, que ela precisa aplicar.
- fe7c2e7: A nota de débito de perda em estoque (07) que só estorna ICMS, com o cClassTrib 410029, sai sem o grupo `gEstornoCred`.
  
  A NT 2025.002 v1.60 deixou de exigir o grupo em toda nota 07 (UB116-20, rejeição 1173), em produção desde 14/12/2026. O sinete ainda exigia e recusava essa nota antes de enviar. O 410030 continua exigindo o grupo, pela tabela oficial.
  
  Quem informa `gEstornoCred` com o 410029 precisa tirar até 21/03/2027. A partir de 22/03/2027 (22/02 em homologação) a SEFAZ recusa com 1172 (UB116-10), e o `montarNfe` recusa antes.
- 8b03535: Documentação do preço a partir de 2027: `vUnCom` e `vProd` vão sem IBS, CBS e IS, que o montador soma no `vItem` e no `vNFTot` (NT 2026.008 v1.02): o IS desde 01/01/2027, e IBS e CBS desde 01/03/2027 no regime padrão da virada ou desde 01/01/2027 no regime `'2027'`. O guia traz um exemplo com números e avisa que o `vBC` do ICMS calculado pelo sinete não inclui IBS e CBS, embora os fiscos de São Paulo e do Paraná entendam que eles entram a partir de 2027. Quem precisa incluí-los usa a opção `ibsCbsNaBaseDoIcms`, também desta versão, na operação própria, ou informa o `vBC`, já reduzido, e o `vBCST`. A mensagem de `ibscbs_base_ausente` não fala mais em regra por publicar: a NT 2026.008 removeu a UB16-10. Nenhum cálculo muda.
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
- 290b6c0: Mensagens e comentários citam as versões atuais do Manual do DANFE NFC-e (6.1) e da NT SE/CGNFS-e 008/2026 (v1.03.01), com os mesmos itens. O exemplo do emissor no README do `@sinete/sefaz-sim` volta a compilar quando `decididas` é um `Map`.
- Updated dependencies [4a3c541]
- Updated dependencies [9ae4365]
- Updated dependencies [9462cdc]
- Updated dependencies [2aa87af]
- Updated dependencies [e2a23a2]
- Updated dependencies [a18c71a]
- Updated dependencies [a294ab4]
- Updated dependencies [c9dac89]
- Updated dependencies [1882d8a]
- Updated dependencies [065f267]
- Updated dependencies [63efd5d]
- Updated dependencies [22273c8]
- Updated dependencies [e9ff599]
- Updated dependencies [ed36047]
- Updated dependencies [249c723]
- Updated dependencies [3c981e2]
- Updated dependencies [7d87b62]
- Updated dependencies [d1e0b4f]
- Updated dependencies [d6e0c4b]
- Updated dependencies [4de919d]
- Updated dependencies [ac2a3a7]
- Updated dependencies [3cdc59d]
- Updated dependencies [6a60a61]
- Updated dependencies [4260590]
- Updated dependencies [fe7c2e7]
- Updated dependencies [8b03535]
- Updated dependencies [8e0d564]
- Updated dependencies [7e846e2]
- Updated dependencies [d73e8b9]
- Updated dependencies [7b830b6]
- Updated dependencies [883424a]
- Updated dependencies [c8de048]
- Updated dependencies [656075e]
- Updated dependencies [c87a9b7]
- Updated dependencies [3ed7157]
- Updated dependencies [35d0c9b]
- Updated dependencies [4e9e651]
- Updated dependencies [290b6c0]
  - @sinete/ibs-cbs@0.3.0
  - @sinete/validators@0.3.1
  - @sinete/core@0.4.0
  - @sinete/schemas@0.4.0
  - @sinete/transport@0.5.0
  - @sinete/ibs-cbs-dados@2026.12.1
  - @sinete/rejeicoes@0.5.0

## 0.6.2

### Patch Changes

- b3c40a5: CBS de 2027: 10,4% (alíquota de referência de 10,5% fixada pela Resolução do Senado Federal nº 61/2026, DOU de 11/12/2026, menos 0,1 ponto percentual, LC 214/2025, art. 347). Nota com fato gerador em 2027 deixa de ser recusada com `ibscbs_aliquota_desconhecida`. A CBS de 2028 continua desconhecida, porque a resolução só vale para o exercício de 2027.
  
  Compra governamental: o redutor de 2027 passa de 0 para 39,7% (mesma resolução, art. 2º, e LC 214/2025, arts. 370 e 472). O 0 vinha da Calculadora da RFB, sem data de fim, e agora vale só até 31/12/2026. A nota de 2027 informa `gCompraGov.pRedutor` 39,7, e 0 passa a dar `ibscbs_redutor_divergente`. Limitação desta versão: com as regras padrão, a NF-e de compra governamental de 2027 com `tpEnteGov` 1 a 4 ainda é recusada (`ibscbs_regra_nt`, regras UB28-10, UB47-10 e UB66-10), porque o motor põe a redistribuição do art. 473 na alíquota efetiva e a NT 2025.002 v1.61 passou a pedi-la na nominal. Sem redutor fixado (2028 em diante), o cálculo é recusado com `ibscbs_classificacao_invalida` (`dados_incompletos`), mesmo com alíquota informada.
  
  Quem emitia com a CBS informada (`comAliquotasInformadas`) pode tirar a sobreposição. O `@sinete/ibs-cbs` e o `@sinete/nfe` passam a exigir o `@sinete/ibs-cbs-dados` 2026.12.0 ou mais novo.
- Updated dependencies [b3c40a5]
  - @sinete/ibs-cbs@0.2.3
  - @sinete/ibs-cbs-dados@2026.12.0

## 0.6.1

### Patch Changes

- caeab1e: A mensagem real da SEFAZ não se perde mais:

  - `@sinete/nfe`: evento rejeitado (CC-e, cancelamento, manifestação) volta como rejeição com o `cStat` e o `xMotivo` da SEFAZ, mesmo quando o `retEvento` da rejeição não repete chave, tipo e sequência (a SEFAZ-MT faz isso). Antes virava `resposta_invalida` "retEvento de outro evento". A conferência continua valendo para o evento registrado.
  - `@sinete/nfe`: rejeição da consulta do recibo volta como rejeição antes de conferir o `nRec`, que pode vir vazio nela.
  - `@sinete/nfe`: a CC-e manda `descEvento` e `xCondUso` na forma sem acento do enum do schema e110110. A SEFAZ-MT rejeita com 402 qualquer caractere acentuado no evento; a forma sem acento vale em todas as UFs.
  - `@sinete/nfe` e `@sinete/mdfe`: a resposta fora do formato esperado (outro retorno, sem `cStat` no lugar, corpo que não é XML) leva no `ErroRespostaInvalida` o `cStat` e o `xMotivo` que vierem nela, na mensagem e nos `detalhes`.
  - `@sinete/transport`: `lerMotivoDaSefaz(corpo)` lê o primeiro `cStat` e o `xMotivo` de uma resposta em qualquer elemento e namespace, mesmo sem XML bem formado.
- Updated dependencies [58a6c3d]
  - @sinete/transport@0.4.0

## 0.6.0

### Minor Changes

- 5961eaf: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6) sob as regras da NFC-e que a NT 2026.002 v1.11 estende a ela (homologação desde 01/07/2026, produção desde 03/08/2026). O `montarNfe` passa a recusar na entrada, com o caminho do campo, `origem: 'entrada'` e a rejeição na mensagem, o que antes só a SEFAZ recusava: `dhSaiEnt` (B10-10, 705), `tpNF` 0 (B11-10, 706), `idDest` diferente de 1 (B11a-10, 707), `finNFe` diferente de 1 (B25-20, 715), `indFinal` 0 (B25a-10, 716), `indPres` fora de 1, 4 e 5 (B25b-20, 717), nota referenciada (BA01-10, 708), `emitente.IEST` (C18-10, 718), destinatário ausente na entrega a domicílio (E01-20, 787), os grupos de item, transporte, cobrança, compra e cana que a NFC-e não tem, e duas regras novas para a NFC-e e a Tipo 2: local de retirada (F01-10, 669) e item fora do total, `indTot` 0 (I17b-10, 774).
  
  Os padrões mudam na Tipo 2: sem `indPres`, sai 1 (era 9, que a SEFAZ recusa com 717); sem `idDest`, sai 1 mesmo com o consumidor em outra UF (era 2, recusado com 707). Em homologação, a descrição do primeiro item da Tipo 2 é a literal da I04-10, como na NFC-e. O local de entrega (G01-10, 670) não é conferido: a NT o marca como implementação futura. A mensagem das regras da NFC-e na Tipo 2 começa por "NF-e com DANFE Simplificado Tipo 2" em vez de "NFC-e".
  
  O simulador recusa a NF-e Tipo 2 com 706, 707, 715, 716 e 717, como a NFC-e.

### Patch Changes

- Updated dependencies [cab3b84]
  - @sinete/rejeicoes@0.4.1

## 0.5.0

### Minor Changes

- 25eb579: `inutilizar` devolve no 563 o protocolo da faixa já inutilizada. Não existe consulta de inutilização na NF-e 4.00, então reenviar a mesma faixa depois de uma resposta perdida é o único caminho para guardar o `nProt` que valeu, e até aqui o desfecho só trazia `cStat` e `xMotivo`. O 563 continua `recusado` (a resposta não é a homologação e não monta `procInutNFe`); quando o `retInutNFe` traz `nProt`, o desfecho ganha `anterior: { nProt, retInutNFe }` (tipos novos `RecusadoInutilizacao` e `InutilizacaoAnterior`; `ResultadoInutilizacao` passa a usar o primeiro no caso `recusado`). Fonte: MOC 7.0 Visão Geral, tabela 5-12, regra I07.
  
  Mudança de comportamento: um 563 com `nProt` cuja faixa (`ano`, `CNPJ`, `mod`, `serie`, `nNFIni`, `nNFFin`) não é a pedida passa a lançar `ErroRespostaInvalida` (`resposta_invalida`), a mesma conferência que o 102 já fazia. Antes voltava como `recusado` 563, e quem lia o 563 como "a faixa já estava homologada" não tinha como notar que a resposta era de outra faixa. O 563 sem `nProt` e as demais rejeições seguem como `recusado`, sem `anterior`.
- adb6148: Tabela de CFOP do Portal da NF-e no `@sinete/validators` (`indicadoresCfop`, `TABELA_CFOP`; IT 2023.002 v2.10). Com ela, o `montarNfe` confere antes de assinar o CFOP de devolução fora da devolução (I08-144, rejeição 328) e o CST com destinatário não contribuinte (N12-70, rejeição 508, com as exceções da NT 2023.001 e da NT 2023.003), e o `@sinete/sefaz-sim` recusa os dois casos com o mesmo código.
- cc09d66: Contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). O `montarNfe` confere antes de assinar a nota sem IE do emitente: NFC-e até o fim de 2032 (rejeição 156), emitente sem CNPJ (157), IEST informada (158), ICMS no item fora da devolução e do `tpNFCredito` 03 (161) e item sem o grupo IBS/CBS (162); a falta de ICMS e ISSQN deixa de ser ocorrência nessa nota. O catálogo do `@sinete/rejeicoes` ganha as 30 rejeições novas da NT (156 a 188), e a `vigencia.json` do `@sinete/schemas` passa a citar a v1.10.
- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.
- f40a0aa: NF-e de contribuinte exclusivo do IBS/CBS (sem `emit/IE`) vai à SVRS, como pede a NT 2026.007 (regras C17-11 e 1P10-40). `autorizar`, `consultar` e o recibo consultado com a nota decidem pela própria NF-e; cancelamento, carta de correção, consulta pela chave e recibo sem a nota seguem a opção nova `contribuinteExclusivoIbsCbs` do cliente. Os eventos da série 890 a 919 e a NFC-e continuam no autorizador de antes.

### Patch Changes

- dec66f5: Texto e tamanho conferidos na entrada do MDF-e e da DPS, como na NF-e (ADR 0011, revisão de 06/10). É quebra do `caminho`, da `origem` e do `code` dessas ocorrências:
  
  | Caso | Antes | Depois |
  |---|---|---|
  | MDF-e, texto fora do tipo do leiaute (longo, curto, espaço nas pontas, caractere fora do `TString`) | `schema`, `origem: 'montagem'`, caminho do XSD (`/infMDFe/emit/xNome`), mensagem do validador | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`emitente.xNome`), mensagem para quem preenche (`no máximo 60 caracteres (tem 61)`) |
  | MDF-e, caractere que o XML não representa | `campo_invalido`, `origem: 'montagem'`, caminho do documento montado (`infMDFe.prodPred.xProd`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`produtoPredominante.xProd`), em qualquer texto da entrada, inclusive os que a montagem transforma (`emitente.endereco.CEP`) |
  | DPS, texto fora do tipo do leiaute | `schema`, `origem: 'montagem'`, caminho do XSD (`/DPS/infDPS/subst/xMotivo`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`substituicao.xMotivo`), também dentro de prestador, tomador, intermediário e dos grupos do serviço (`tomador.end.xLgr`) |
  | DPS, caractere que o XML não representa | `caractere_invalido`, `origem: 'montagem'`, caminho `/` (o documento inteiro) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`ibsCbs.refNFSe[1]`) |
  
  O texto das opções do montador (o `respTec` das opções e o `verProc` do MDF-e, o `verAplic` da DPS) continua conferido na montagem, como antes, e os campos que a montagem transforma (telefone, CEP e placa no MDF-e; série e código de tributação nacional na DPS) seguem aceitos como antes.
  
  `@sinete/schemas` exporta o motor da conferência (`conferirTextos`, `CampoDeTexto`, `TextoRecusado`, `textoXmlValido` e `camposSemElemento`), que saiu do `@sinete/nfe`. Na NF-e, o comportamento é o mesmo; a única diferença é a mensagem de um tipo de formato (só dígitos, um código), que passa a ser `formato não aceito` em vez de apontar um caractere. `rotuloDoCaminho` do MDF-e e da NFS-e ganhou os campos novos (`Responsável técnico, Contato`, `Informações adicionais, Informações de interesse do fisco`, `IBS/CBS, NFS-e referenciada`).
- Updated dependencies [1f07136]
- Updated dependencies [adb6148]
- Updated dependencies [cc09d66]
- Updated dependencies [e6c8f28]
- Updated dependencies [eb06ce6]
- Updated dependencies [dec66f5]
- Updated dependencies [30d6381]
  - @sinete/ibs-cbs@0.2.2
  - @sinete/validators@0.3.0
  - @sinete/rejeicoes@0.4.0
  - @sinete/schemas@0.3.0
  - @sinete/transport@0.3.0

## 0.4.0

### Minor Changes

- f3d43e3: **Quebra: alíquota de IBS/CBS desconhecida sai uma vez, no caminho do item.** Quando a calculadora padrão (`calculadoraIbsCbs`) não tem a alíquota da data do fato gerador (a CBS de 2027 antes da resolução do Senado, qualquer alíquota de 2029 em diante), o `montarNfe` devolvia a causa com o caminho da nota e, além dela, uma `ibscbs_calculo` por item classificado. Agora devolve uma ocorrência só. O `code` e a `origem` não mudam. Quem compara `caminho` ou conta ocorrências precisa conferir estes casos:
  
  | Ocorrência | Antes | Agora |
  |---|---|---|
  | alíquota desconhecida na data (`ibscbs_aliquota_desconhecida`, `origem: 'montagem'`) | `caminho: 'impostos.ibsCbs'` | `caminho: 'itens[n].impostos.ibsCbs'`, o primeiro item (pela ordem da nota) que precisa da alíquota; o item sem `gIBSCBS` (CST 410, por exemplo) não pede alíquota e é pulado |
  | grupo IBSCBS ausente depois de uma recusa explicada da calculadora (`ibscbs_calculo`, `origem: 'montagem'`, `itens[n].impostos.ibsCbs`) | uma por item classificado, depois da causa | não sai: a ocorrência da calculadora já diz a causa |
  
  Com N itens classificados, a nota recusada por alíquota desconhecida passa de 1 + N ocorrências para 1. O mesmo vale para as outras recusas da calculadora (`ibscbs_base_ausente`, `ibscbs_classificacao_invalida`, `ibscbs_nao_suportado`, calculadora própria que devolve `ocorrencias`): a `ibscbs_calculo` só sai quando a calculadora omite um item sem devolver nenhuma ocorrência.
  
  **Novo: a nota montada diz quais alíquotas vieram de quem integra.** `NfeMontada.aliquotasInformadas` lista, por item, o tributo, o valor e o motivo de cada alíquota do IBS/CBS que veio de `comAliquotasInformadas` em vez da tabela oficial do pacote; ausente quando todas foram oficiais. A montagem continua sem recusar a alíquota informada, em qualquer ambiente (ADR 0007, seção "Alíquotas"): é o caminho para emitir com uma alíquota já publicada que o pacote ainda não traz. A porta `CalculadoraIbsCbs` ganha o campo opcional `RespostaIbsCbs.aliquotasInformadas`, e o tipo `AliquotaIbsCbsInformada` é exportado. Calculadora própria que não o preencher continua funcionando.

## 0.3.0

### Minor Changes

- 23c1c08: **Quebra: texto e tamanho dos campos conferidos na entrada** (ADR 0011, revisão de 01/10/2026). O `montarNfe` confere os textos da entrada antes de montar, e as ocorrências abaixo mudam de `caminho` e de `origem`; o texto fora do tipo do leiaute muda também de `code` e de `mensagem`. Quem compara `code` ou `caminho` (lista de códigos que vão para a tela, tabela de rótulos, lista de campos que a aplicação preenche) precisa conferir estes casos:
  
  | Ocorrência | Antes | Agora |
  |---|---|---|
  | caractere que o XML não representa (de controle, substituto solto), em qualquer texto da entrada | `code: 'campo_invalido'`, caminho do documento montado (`infNFe.ide.natOp`, `infNFe.det[0].prod.xProd`), `origem: 'montagem'`, `mensagem: 'texto com caractere não permitido em XML'` | `code: 'campo_invalido'`, caminho da entrada (`natOp`, `itens[0].produto.xProd`), `origem: 'entrada'`, `mensagem: 'caractere não aceito (símbolo ou caractere de controle)'` |
  | texto fora do tipo do leiaute (tamanho, espaço nas pontas, caractere fora do `TString`) nos campos listados abaixo | `code: 'schema'`, caminho do XSD (`/infNFe/ide/natOp`, `/infNFe/det[2]/prod/xProd`), `origem: 'montagem'`, `mensagem` do validador (`tamanho_maximo: tamanho máximo 60 (TString)`, `padrao: valor não casa com o pattern (TString)`) | `code: 'campo_invalido'`, caminho da entrada (`natOp`, `itens[1].produto.xProd`), `origem: 'entrada'`, uma ocorrência por regra violada, com `mensagem` para quem preenche o campo |
  
  As mensagens novas do texto fora do tipo: `no máximo 60 caracteres (tem 70)` (e `no mínimo`, `exatamente`, com o limite do PL), `sem espaço no começo nem no fim`, `caractere não aceito: “€”` (o primeiro caractere recusado, quando é visível), `caractere não aceito (símbolo ou caractere de controle)` (quando não é), `não pode ficar em branco` (só espaços) e, para o que o tipo recusa sem ser um desses casos, `formato não aceito`. A `mensagem` não é contrato (ADR 0016): o `code`, o `caminho` e a `origem` são.
  
  Campos conferidos na entrada: `natOp`; `emitente.xNome`, `xFant` e `endereco.xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`; `destinatario.xNome`, `email` e `endereco.xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`, `xPais`; `retirada` e `entrega` (`xNome`, `xLgr`, `nro`, `xCpl`, `xBairro`, `xMun`, `email`); `itens[n].produto.cProd`, `xProd`, `uCom`, `uTrib`, `xPed`; `itens[n].infAdProd`; `transporte.transportador.xNome`, `xEnder`, `xMun`; `transporte.volumes[n].esp`, `marca`, `nVol`; `cobranca.fatura.nFat`; `cobranca.duplicatas[n].nDup`; `pagamento.detPag[n].xPag`; `informacoesAdicionais.infAdFisco`, `infCpl`, `obsCont[n].xTexto`, `obsFisco[n].xTexto`; `compra.xNEmp`, `xPed`, `xCont`.
  
  O limite vem do tipo do elemento no PL da montagem, não de uma tabela de números. Não mudam e continuam `schema` (ou `campo_invalido` com a mensagem antiga, no caractere fora do XML), com o caminho do XML e `origem: 'montagem'`: o nome do destinatário e, na NFC-e, a descrição do primeiro item em homologação (a montagem os troca pelas literais de teste), os grupos repassados no tipo do schema (`exporta`, `infIntermed`, `cana`, `agropecuario` e afins), as opções da montagem (o `respTec` das opções, o CSC, o QR Code) e os valores calculados. O grupo IBSCBS pronto (`itens[n].impostos.ibsCbs.grupo`) segue `schema` com `origem: 'entrada'`, como antes: é estrutura do leiaute montada pelo integrador, não texto digitado. O campo que já tem ocorrência de outra conferência da entrada não ganha a segunda.
  
  **`signal` nos resolvedores.** `resolverEnvioSemResposta(cliente, nfeAssinada, anterior?, opcoes?)` e `recuperarEventoRegistrado(cliente, chave, tpEvento, nSeqEvento?, opcoes?)` aceitam `opcoes?: EnvioOpcoes` no fim e repassam o `signal` à consulta. Compatível.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.

### Patch Changes

- a3993e7: A dependência do `@sinete/ibs-cbs-dados` passa de `^2026.9.2` para `>=2026.9.2`: o pacote de dados tem versão de calendário, e a faixa com `^` não aceitaria o dataset de 2027 nos pacotes já publicados. A compatibilidade passa a ser conferida pelo formato: `calcular`, `validar`, `restringir` e `determinar` do `@sinete/ibs-cbs` recusam com `ibscbs_dados_versao_incompativel` um dataset cujo `versaoDoFormato` não é o que este motor lê, mesmo que o pacote de dados instalado aceite o formato dele (ADR 0016, seção 6).
- Updated dependencies [a3993e7]
- Updated dependencies [1864bb5]
- Updated dependencies [395f19c]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/ibs-cbs@0.2.1
  - @sinete/ibs-cbs-dados@2026.9.3
  - @sinete/rejeicoes@0.3.0
  - @sinete/core@0.3.0
  - @sinete/schemas@0.2.1
  - @sinete/transport@0.2.1
  - @sinete/validators@0.2.1

## 0.2.0

### Minor Changes

- 2bd9b9a: `NfeClient` e `MdfeClient` aceitam `signal` em todo método que vai à rede, no padrão do `NfseClient`. Na NF-e, `consultar`, `cancelar`, `cancelarPorSubstituicao`, `cartaCorrecao`, `manifestar`, `inutilizar` e `consultarCadastro` ganham `opcoes?: OpcoesEnvio` no fim, e `statusServico` (`StatusServicoOpcoes`) e `distribuicaoDFe` recebem o `signal` no objeto de opções que já tinham. No MDF-e, `statusServico`, `consultar`, `consultarNaoEncerrados` e os eventos ganham `opcoes?: OpcoesEnvio`, e `AutorizarOpcoes` passa a ser o mesmo tipo. Os dois pacotes exportam `OpcoesEnvio`. A mudança é compatível: o parâmetro novo é opcional.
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

### Patch Changes

- Updated dependencies [4a3d258]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [d824983]
  - @sinete/validators@0.2.0
  - @sinete/core@0.2.0
  - @sinete/transport@0.2.0
  - @sinete/schemas@0.2.0
  - @sinete/ibs-cbs-dados@2026.9.2
  - @sinete/ibs-cbs@0.2.0
  - @sinete/rejeicoes@0.2.0

## 0.1.0

### Minor Changes

- 515861a: `nfeAssinadaDoProc(xml)` e `mdfeAssinadoDoProc(xml)`: o documento assinado de dentro do `nfeProc` ou do `mdfeProc` guardado (ou o próprio documento), como fatia do texto. Os namespaces que a raiz herdava do envelope são declarados nela, porque `consultar`, `resolverEnvioSemResposta` e a retomada recusam raiz sem `xmlns` próprio; o C14N do elemento assinado não muda, então a assinatura confere dentro e fora do proc. Sem documento assinado, `ConfigError`.
- 515861a: Protocolo sem `digVal` (opcional no leiaute) deixa de prender a gravação. A denegação (110, 301, 302, 303) é decisão sobre a chave: na resposta do envio e na consulta, o emissor devolve `denegado`, definitivo, mesmo sem `digVal`, com `conteudo` (`confere`, `sem-digval` ou `difere`), os bytes gravados em `xml` e o `proc` só quando o `digVal` confere (`proc` passa a ser opcional no `DesfechoDenegado`). A autorização sem `digVal` nem na consulta vira `divergente` com `conteudo: 'sem-digval'`, com os bytes mantidos e alerta na primeira retomada, em vez de `pendente` para sempre; o mesmo vale para o MDF-e. No `@sinete/nfe` e no `@sinete/mdfe`, o `resolverEnvioSemResposta` ganha a ação `sem-prova` e, na NF-e, conclui a denegação com qualquer conteúdo, dizendo qual em `conteudo`. O `@sinete/sefaz-sim` ganha `setProtocoloSemDigVal` para reproduzir o caso.
- 515861a: O autorizador sai do documento e da chave, não das opções do cliente. `autorizar` vai à UF do cUF da NF-e assinada; `autorizar`, `consultar`, `cancelar`, `cancelarPorSubstituicao` e `consultarRecibo` com a nota seguem o tpEmis da chave (6 SVC-AN, 7 SVC-RS), seja qual for a contingência de agora; a CC-e vai sempre à UF. Antes, a nota assinada em SVC e retomada depois do fim da contingência ia à UF, e a nota normal enviada por um cliente em contingência ia ao SVC. O fuso dos eventos passa a ser o da UF da chave.
  
  `NfeClientOptions.uf` fica opcional: vale só para os serviços sem documento (status, inutilização, recibo sem a nota, `cUFAutor` padrão da distribuição), que lançam `ConfigError` sem ela. A nota em SVC sai da montagem (`NfeInput.contingencia`), e um cliente atende todas as UFs do certificado.
  
  Quebra: `NfeClientOptions.contingencia` deixa de valer para autorização, consulta e eventos.
- 515861a: Quebra: `NfeClient.consultarProtocolo` passa a se chamar `consultar`, com a mesma assinatura, o mesmo nome do MDF-e e da NFS-e. `AutorizarOpcoes` ganha `signal`. O emissor de poucas linhas (`createNfeEmissor`) está no `@sinete/emissor/nfe`, e o `@sinete/nfe` não tem mais o `@sinete/da` como peer dependency.
- 515861a: `IbsCbsNotaRequest` ganha `emissao`, o instante do `dhEmi`, para a calculadora saber quais regras de validação da NT 2025.002 já estão implantadas no ambiente.
- 515861a: IBS/CBS calculado por padrão: sem `options.ibsCbs`, o `buildNfe` usa o `ibsCbsCalculator()`, sobre o `@sinete/ibs-cbs`, com o dataset do `@sinete/ibs-cbs-dados` importado sob demanda (`import()` dinâmico na primeira nota classificada, `carregarDatasetEmbarcado()` para adiantar), as alíquotas oficiais e os grupos conferidos pelas regras da NT 2025.002. `ibsCbsCalculator(options)` troca dataset, alíquotas, base, regras e fuso; local da operação pelo `cMunFGIBS`, destino ou emitente (`localDaOperacao`). Base sem `vBC` (a UB16-10 ainda não tem regra), crédito presumido sem o grupo pronto, erro de classificação, regime não suportado, alíquota desconhecida e violação de regra voltam como ocorrências no caminho do item (`ibscbs_base_ausente`, `ibscbs_nao_suportado`, `ibscbs_redutor_divergente`, `ibscbs_regra_nt`). A porta `IbsCbsCalculator` continua para trocar a calculadora. Sai o código `ibscbs_sem_calculadora`. O subpath `@sinete/nfe/ibs-cbs` reexporta o motor e o leitor do dataset, para quem emite NF-e não precisar importar os pacotes do IBS/CBS.
- 515861a: Primeira versão do @sinete/nfe (NF-e modelo 55): modelo de entrada tipado, montagem no PL vigente com derivados e totais (ICMSTot, ISSQNtot, IBSCBSTot, vItem, vNFTot) em decimal exato e modo de arredondamento por família, chave e cNF, contingência, responsável técnico com hashCSRT, validação estrita contra o schema antes de assinar e assinatura por splice. Porta `IbsCbsCalculator` para o IBS/CBS. Serviços sobre o `@sinete/transport`: status, autorização síncrona e assíncrona com política de recibo, consulta protocolo, cancelamento, CC-e, manifestação no AN, cancelamento por substituição, inutilização, consulta cadastro, Distribuição DF-e com docZip e roteamento SVC-AN e SVC-RS, com `nfeProc` e `procEventoNFe` montados por splice e resolução de envio sem resposta (204, 217, 539).
- 515861a: Documento modelo 65 usa a tabela da NFC-e do `@sinete/transport` (a opção `nfceEndpoint` passa a sobrepor, e sem ela a operação não é mais recusada), sempre no autorizador normal, também com o cliente em contingência SVC. O cancelamento por substituição monta e valida o `detEvento` pelo schema oficial do e110112. A inutilização recusa emitente CPF e a série 910 a 969 antes de enviar (NT 2018.001 v1.10, itens 6.1 e 6.2), em vez de mandar `000` + CPF no campo CNPJ.
- 515861a: NFC-e (modelo 65) na montagem: padrões do modelo (`indPres` 1, `indFinal` 1, `tpImp` 4), destinatário opcional com as regras de entrega a domicílio e do limite de R$ 10.000,00, pagamento obrigatório com troco, grupos vedados, contingência off-line (`tpEmis` 9) e o `infNFeSupl` com o QR Code versão 3 (padrão) ou versão 2 com CSC, com os endereços por UF e ambiente em tabela versionada. Novos: `assinaturaQrCode`, `comQrCode`, `TipoPagamento.PAGAMENTO_POSTERIOR` (tPag 91), `urlsNfce`, `XPROD_HOMOLOGACAO_NFCE`, `NFCE_LIMITE_SEM_DESTINATARIO`, as opções `qrCode`, `urlQrCode` e `urlChave`, e `mod` e `nfce` no `BuiltNfe`. Códigos de ocorrência novos: `grupo_vedado`, `pagamento_invalido` e `qrcode_invalido`.
- 515861a: `BuildNfeOptions.pagamentoIgualTotal`: o `vPag` do único `detPag` passa a ser o `vNF` calculado na mesma montagem, sem montar a nota duas vezes para descobrir o total. Nenhum, mais de um `detPag` ou `tPag` 90 dão a ocorrência nova `pagamento_igual_total`. Serve também no emissor do `@sinete/emissor/nfe`, pela opção `montagem`.
- 515861a: Porta do IBS/CBS: `IbsCbsItemRequest` leva `vICMSUFDest` e `vFCPUFDest` (ICMS e FCP de partilha para a UF de destino, zero sem o grupo), para a função `base` da calculadora deduzi-los sem que quem emite os passe por fora. A classificação do item (`ClassificacaoIbsCbs`) e o pedido aceitam `gTribRegular: { CSTReg, cClassTribReg }`, que a calculadora padrão passa ao motor: os cClassTrib que exigem a tributação regular (550001 e afins) deixam de precisar do grupo pronto.
  
  Quebra: quem monta um `IbsCbsItemRequest` à mão (dublê de teste de uma calculadora) precisa dos dois campos novos.
- 515861a: A montagem confere regras da SEFAZ que só dependem do documento e voltavam como rejeição (ADR 0012), com `origem: 'entrada'`: série de emitente CNPJ de 0 a 889 (RV C02-30 e B26-10, rejeições 503 e 244), CST 50 ou 51 com destinatário contribuinte isento fora das exceções (RV N12-80, 529), duplicata sem vencimento ou vencendo antes da emissão (Y09-20, 900) ou da parcela anterior (Y09-30, 850) e parcela única vencendo na emissão (NT 2025.001 v1.03, Y09-40, 853). Novo `conferirEmitenteDoCertificado` (RV F03 e F03A) e o código `emitente_difere_do_certificado`. O cliente recusa, antes de enviar, o autor explícito de cancelamento, cancelamento por substituição e CC-e diferente do emitente da chave (`autor_difere_do_emitente`, RV P12-44, 574).
- 515861a: Pré-validação do destinatário (grupo E do MOC 7.0 Anexo I, ADR 0012): destinatário estrangeiro (E03a-10, E03a-20, E03a-30, E03a-60), nome em produção e endereço na NF-e (E04-10, E05-10), município da UF do destinatário (E10-20), `idDest` contra as UFs com as exceções da regra (E12-30 a E12-60), país no exterior (E14-30), indicador da IE no exterior e para não contribuinte (E16a-20, E16a-40), IE no exterior (E17-40) e Suframa fora da área incentivada (E18-30), com `origem: 'entrada'`; as citações da E17-20 e da E17-30 foram corrigidas. O catálogo ganhou dicas curadas para 720, 721, 925, 372, 724, 726, 275, 772, 773, 926, 790, 728, 792 e 251, e a do 232 foi revista.
- 515861a: `NfeClient.statusServico({ mod: '65' })` consulta o status do autorizador da NFC-e, que em várias UFs é outro host que o da NF-e.
- 515861a: Ocorrências de validação classificadas pela fase em que nasceram (ADR 0011): `ValidationIssue.origem` é `entrada` quando a conferência foi sobre a entrada do domínio (o `path` é da entrada e corrigir o valor ali resolve) e `montagem` quando foi sobre o que o sinete produziu (XML contra o XSD e o PL, chave gerada, grupo IBS/CBS da calculadora, regras da NT). `buildNfe`, `buildMdfe` e `buildDps` sempre preenchem; o campo é opcional no tipo, então quem constrói ocorrências fora do sinete não quebra. A calculadora de IBS/CBS pode marcar a origem das próprias ocorrências; sem marca, entram como `montagem`.
  
  `rotuloDoCaminho(path)` no `@sinete/nfe` e no `@sinete/mdfe` dá o rótulo em português do caminho de uma ocorrência (`Item 2, Descrição do produto`, `Condutor 1, CPF`), para os caminhos da entrada e do documento montado, inclusive os do validador de XSD. O mecanismo fica no `@sinete/core` (`normalizarCaminho`, `criarRotuloDoCaminho`) para os outros documentos.
- 515861a: `recuperarEventoRegistrado(client, chave, tpEvento)`: consulta a chave e devolve o evento que a SEFAZ registrou (o `procEventoNFe` ou `procEventoMDFe` da consulta, com `nProt`, `dhRegEvento` e o retorno), para o pedido de evento que ficou sem resposta ou voltou 573 ou 580 (no MDF-e, duplicidade de evento). Só dá o evento como registrado quando o retorno diz 135, 136 ou 155 (MDF-e: 135, 134 ou 136) para a mesma chave e o mesmo tipo no pedido e no retorno; entre vários do mesmo tipo, o de maior sequência. Nunca infere pelo `cStat` do pedido. `registrado: false` traz a consulta, que pode ter sido só indecisa.

### Patch Changes

- 515861a: A consulta cadastro do MT volta a funcionar. O MT pede a mensagem dentro do elemento da operação do WSDL (`<consultaCadastro><nfeDadosMsg>`) e respondia 215 (falha no schema) ao corpo só com `nfeDadosMsg`. O envelope por autorizador fica em `data/servicos.json` (`envelopeNoAutorizador`), com a fonte.
- 515861a: A pré-validação deixa de recusar o CST 51 em operação interna com destinatário CPF isento (RV N12-80, exceção 3 a critério da UF) e deixa de conferir localmente o vencimento das duplicatas pelas RV Y09-20 e Y09-30: as notas autorizadas de um integrador em produção mostraram UF que não aplica essas regras. A Y09-40 (853) continua.
- 515861a: `resolverEnvioSemResposta` devolve `divergente` quando a consulta da chave responde 561, 562 ou 613 (a numeração tem outra NF-e), com a chave registrada extraída do `xMotivo` quando vier. Antes o desfecho era `indefinida`, e a retomada de bytes cujo número já tinha outra chave só alertava depois de várias tentativas.
- 515861a: `sliceElement` só leva para a raiz da fatia os prefixos cuja declaração está fora dela: um prefixo declarado num ancestral e redeclarado dentro do recorte deixava de ganhar uma declaração a mais, que mudava o C14N inclusivo de um irmão assinado no envelope.
- 515861a: A consulta cadastro da SEFAZ-MG volta a funcionar. A MG devolve o `retConsCad` sem o namespace da NF-e (ele herda o do WSDL) e declara o namespace só nos filhos; o cliente recusava a resposta com `resposta_invalida`. Agora aceita o elemento de retorno fora do namespace quando todos os filhos estão no da NF-e, e registra `nfe.soap.retorno_fora_do_namespace` no log.
- 515861a: O `verProc` padrão da NF-e e do MDF-e, e o `verAplic` padrão da NFS-e (DPS e pedidos de evento), passam de `sinete` para `sinete <versão do pacote>`, montado pelo novo `formatarVerProc` do `@sinete/core` e cortado com segurança se passar dos 20 caracteres do leiaute. A versão de cada pacote é embutida no build (`src/versao-gerada.ts`, gerado a partir do `package.json` por `scripts/versao-gerada.ts`), nunca lida em runtime. `options.verProc`/`options.verAplic` informado continua prevalecendo, como antes.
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
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
  - @sinete/ibs-cbs-dados@2026.9.1
  - @sinete/ibs-cbs@0.1.0
  - @sinete/rejeicoes@0.1.0
  - @sinete/schemas@0.1.0
  - @sinete/validators@0.1.0
