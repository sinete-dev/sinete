# @sinete/ibs-cbs

## 0.3.1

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

## 0.3.0

### Minor Changes

- e9ff599: Grupos novos do IBS e da CBS na NT 2025.002 v1.61, no cálculo e na conferência.
  
  - `@sinete/nfe`: `ibsCbs.classificacao` aceita `gRedBC` (bem de capital usado), `gALCZFMCBS` (CBS zero na Zona Franca de Manaus e nas áreas de livre comércio), `indTransicao408` (transição do art. 408) e `gEstornoCred` com `dPerda` (perda em estoque). Antes, só o grupo `IBSCBS` pronto levava esses campos.
  - `@sinete/ibs-cbs/calcular`: `reducaoDaBase`, `areaIncentivada`, `transicaoArt408`, `estornoDeCredito.dPerda`, `creditoPresumido.declaracaoDePagamento` e `creditoPresumido.emitenteNaSuframa`. O texto da declaração está em `DECLARACAO_DE_PAGAMENTO`.
  - `@sinete/ibs-cbs/validar`: regras UB16a a UB16c, UB56a, UB66a, UB66c, UB66e, UB118a e UB122a, cada uma a partir da data dela.
  - Quem implementa uma calculadora própria recebe os campos novos em `PedidoIbsCbsItem`, e o município do destinatário em `PedidoIbsCbsNota.munDestinatario`, e precisa aplicá-los.
- 249c723: Confere a mistura de etanol na gasolina (cClassTrib 620004 e 620005) contra a tabela oficial da IT 2025.004 v1.20: UB14-30 e UB14-50 (rejeições 1043 e 1059) já, e a quantidade da diferença (UB89a-10, UB94a-10, UB99a-10 e UB104a-10, rejeições 1226, 1243, 1256 e 1271) a partir de 22/02/2027 em homologação e 22/03/2027 em produção. Na NF-e, basta o item ter o grupo `comb` com `cProdANP` e `pBio`. `misturaObrigatoria(cProdANP, dia)` devolve o percentual obrigatório. Uma calculadora própria recebe `comb` no pedido.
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
- 35d0c9b: `aliquotaDaCbsMonofasica(combustivel, dia)`: a alíquota da CBS por litro ou quilo dos oito combustíveis das Portarias MF nº 3.074 e nº 3.543/2026, para o `adRemCBS` da nota. A tabela em vigor a partir de 01/03/2027 é a da segunda. A de janeiro e fevereiro vem com o adiamento da cobrança pelo STF em `observacao`. A montagem não usa a tabela sozinha: a alíquota continua informada por quem emite. O IBS não está nas portarias.

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- 9462cdc: Compra governamental de 2027 na NF-e: a redistribuição do art. 473 da LC 214/2025 passa a ir na alíquota nominal, como pede a NT 2025.002 v1.61. Na compra da União, `pCBS` é a soma das alíquotas da CBS e do IBS, e `pIBSUF` e `pIBSMun` saem zerados. Na do Estado e do Distrito Federal, `pIBSUF` leva a soma do IBS, e na do Município, `pIBSMun`. Consórcio público e Comitê Gestor (`tpEnteGov` 5 e 6) deixam de ter redistribuição. Antes, só a alíquota efetiva era redistribuída, e a nota era recusada na montagem pela UB28-10, pela UB47-10 e pela UB66-10 (`ibscbs_regra_nt`).
  
  O `validar` segue a v1.61 na UB18-10, na UB37-10 e na UB56-20: a compra governamental tem a alíquota própria, e a regra não se aplica a nota complementar, a nota de crédito 01 nem a nota de débito 04 e 09. Na compra da União, uma classificação com percentual de redução diferente entre a CBS e o IBS (hoje só o 200025) é recusada com `ibscbs_classificacao_invalida` (`entrada_invalida`), porque a NT não diz como somar.
- 2aa87af: Documentação: nomes de API corrigidos nas páginas de erro (`respostas[id]`, `identidade`, `cadeia()`, `posicao`), estado do projeto nos README, que diziam que nada tinha ido à SEFAZ, prazos de cancelamento e cancelamento da NFC-e por substituição, e as versões das normas citadas. Nenhum comportamento muda.
  
  **ICMS que muda em 2027 e o sinete não calcula. Confira o seu cadastro:**
  
  - **Correntes de gasolina e de diesel:** entram na monofasia do ICMS em 01/03/2027 (Convênios ICMS 129/26 e 130/26).
  - **Faturamento direto de veículos:** percentuais novos da base do ICMS para as mercadorias do Anexo XXIV do Convênio ICMS 142/18 desde 01/01/2027 (Convênio ICMS 167/26).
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
- 7d87b62: `NAO_IMPLEMENTADAS` diz a data das regras VB01-05, W60-05 e W60-10 (homologação em 29/03/2027 e produção em 26/04/2027) e as separa da VB01-10 e da VB01-20, que seguem como implementação futura na NT.
- 3cdc59d: Acertos na NT 2025.002 v1.61.
  
  - `validar` com `ignorarAtivacao: true` não cobra mais o grupo `IBSCBS` do MEI (UB12-10). O MEI não informa o grupo (NT 2026.005 v1.01, item 2.3).
  - `calcular` aceita `estornoDeCredito` com o cClassTrib 410029 na nota de débito de perda em estoque, com o campo novo `tpNFDebito: '07'` na operação (em `calcular` e em `paraClassificado`). A UB116-10 só o veda nessa nota a partir de 22/03/2027.
  - `montarNfe` recusa a nota de débito 03 e 08 (B25.1-30, rejeição 1289) também quando os itens trazem o grupo `IBSCBS` pronto. Antes, a regra só rodava com item classificado para a calculadora.
- 6a60a61: - `@sinete/ibs-cbs`: a data da perda em estoque (`dPerda`) anterior a 2027 deixa de ser recusada no cálculo. Quem a recusa é a regra UB118a-30, só a partir da data dela (22/02/2027 em homologação e 22/03/2027 em produção).
  - `@sinete/rejeicoes`: `regras[].campo` aponta o dado que falta nas rejeições 864, 930, 932 e 1005.
  - `@sinete/nfe`: a documentação da calculadora própria lista os campos novos do pedido, que ela precisa aplicar.
- fe7c2e7: A nota de débito de perda em estoque (07) que só estorna ICMS, com o cClassTrib 410029, sai sem o grupo `gEstornoCred`.
  
  A NT 2025.002 v1.60 deixou de exigir o grupo em toda nota 07 (UB116-20, rejeição 1173), em produção desde 14/12/2026. O sinete ainda exigia e recusava essa nota antes de enviar. O 410030 continua exigindo o grupo, pela tabela oficial.
  
  Quem informa `gEstornoCred` com o 410029 precisa tirar até 21/03/2027. A partir de 22/03/2027 (22/02 em homologação) a SEFAZ recusa com 1172 (UB116-10), e o `montarNfe` recusa antes.
- 8b03535: Documentação do preço a partir de 2027: `vUnCom` e `vProd` vão sem IBS, CBS e IS, que o montador soma no `vItem` e no `vNFTot` (NT 2026.008 v1.02): o IS desde 01/01/2027, e IBS e CBS desde 01/03/2027 no regime padrão da virada ou desde 01/01/2027 no regime `'2027'`. O guia traz um exemplo com números e avisa que o `vBC` do ICMS calculado pelo sinete não inclui IBS e CBS, embora os fiscos de São Paulo e do Paraná entendam que eles entram a partir de 2027. Quem precisa incluí-los usa a opção `ibsCbsNaBaseDoIcms`, também desta versão, na operação própria, ou informa o `vBC`, já reduzido, e o `vBCST`. A mensagem de `ibscbs_base_ausente` não fala mais em regra por publicar: a NT 2026.008 removeu a UB16-10. Nenhum cálculo muda.
- 4e9e651: Documentação da virada, depois de uma prova feita só com o guia. Nenhum comportamento muda.
  
  - **Página nova `como-fazer/atualizar-para-a-0-10.md`:** o que conferir ao sair da 0.9.1, com as datas e o que pode deixar de compilar.
  - **Seção nova "Venda a governo":** os campos de `gCompraGov`, o `pRedutor` por data e o que fazer com a 1037 em janeiro e fevereiro.
  - **Aviso ao Simples Nacional e ao MEI:** o que informar no lugar de `classificacao`, com exemplos.
  - Como fazer o simulador recusar com um código, para ensaiar a troca de regime.
  - A dica da rejeição 1037 cita também a alíquota de 2027.
- Updated dependencies [2aa87af]
- Updated dependencies [63efd5d]
- Updated dependencies [22273c8]
- Updated dependencies [8e0d564]
  - @sinete/core@0.4.0
  - @sinete/ibs-cbs-dados@2026.12.1

## 0.2.3

### Patch Changes

- b3c40a5: CBS de 2027: 10,4% (alíquota de referência de 10,5% fixada pela Resolução do Senado Federal nº 61/2026, DOU de 11/12/2026, menos 0,1 ponto percentual, LC 214/2025, art. 347). Nota com fato gerador em 2027 deixa de ser recusada com `ibscbs_aliquota_desconhecida`. A CBS de 2028 continua desconhecida, porque a resolução só vale para o exercício de 2027.
  
  Compra governamental: o redutor de 2027 passa de 0 para 39,7% (mesma resolução, art. 2º, e LC 214/2025, arts. 370 e 472). O 0 vinha da Calculadora da RFB, sem data de fim, e agora vale só até 31/12/2026. A nota de 2027 informa `gCompraGov.pRedutor` 39,7, e 0 passa a dar `ibscbs_redutor_divergente`. Limitação desta versão: com as regras padrão, a NF-e de compra governamental de 2027 com `tpEnteGov` 1 a 4 ainda é recusada (`ibscbs_regra_nt`, regras UB28-10, UB47-10 e UB66-10), porque o motor põe a redistribuição do art. 473 na alíquota efetiva e a NT 2025.002 v1.61 passou a pedi-la na nominal. Sem redutor fixado (2028 em diante), o cálculo é recusado com `ibscbs_classificacao_invalida` (`dados_incompletos`), mesmo com alíquota informada.
  
  Quem emitia com a CBS informada (`comAliquotasInformadas`) pode tirar a sobreposição. O `@sinete/ibs-cbs` e o `@sinete/nfe` passam a exigir o `@sinete/ibs-cbs-dados` 2026.12.0 ou mais novo.
- Updated dependencies [b3c40a5]
  - @sinete/ibs-cbs-dados@2026.12.0

## 0.2.2

### Patch Changes

- 1f07136: `validar` deixa de aplicar a UB14-40 (cClassTrib 620005 só em nota de crédito, rejeição 1057), que a NT 2025.002 v1.52 removeu: a tabela de regras do grupo UB14 passa da UB14-30 para a UB14-50, e o histórico de alterações da NT não registra a remoção. Com a regra, o pacote recusava localmente uma nota que a SEFAZ aceita na v1.52 (homologação até 05/10/2026, produção até 03/11/2026). A rejeição 1057 continua no catálogo do `@sinete/rejeicoes`, porque a produção pode aplicá-la até a v1.52 entrar. As regras do validador passam a citar a v1.52 (as demais regras implementadas têm o mesmo código de rejeição nas duas versões), e a faixa da monofasia não suportada passa a `UB85a-10 a UB104`, como a v1.52 a numera.

## 0.2.1

### Patch Changes

- a3993e7: A dependência do `@sinete/ibs-cbs-dados` passa de `^2026.9.2` para `>=2026.9.2`: o pacote de dados tem versão de calendário, e a faixa com `^` não aceitaria o dataset de 2027 nos pacotes já publicados. A compatibilidade passa a ser conferida pelo formato: `calcular`, `validar`, `restringir` e `determinar` do `@sinete/ibs-cbs` recusam com `ibscbs_dados_versao_incompativel` um dataset cujo `versaoDoFormato` não é o que este motor lê, mesmo que o pacote de dados instalado aceite o formato dele (ADR 0016, seção 6).
- 1864bb5: Dados da Calculadora offline da RFB V0059 (30/09/2026), no lugar da V0057. O mês dos dados continua setembro de 2026, então o `@sinete/ibs-cbs-dados` segue em `2026.9.x`.
  
  - NFS-e: a troca de vínculos NBS x cClassTrib x indicador de operação que a V0057 marcava para 01/10/2026 passa para 03/11/2026 (V0058). Entre 01/10 e 02/11/2026 valem os vínculos de antes; a partir de 03/11/2026, os novos (1.519 vínculos, entre eles os de 820001, 820002, 820003, 820006 e 820007).
  - Tratamento `032` (tributação em documento específico, CST 820): `possuiAjuste` passa a `false` (V0059, "Habilitação de 820 para NFSe"). A CST 820 não tem grupo IBS/CBS, então o cálculo do motor não muda.
  - CST, cClassTrib, crédito presumido, aplicabilidade de NCM e NBS, atores, redutor de compra governamental e transferência: só a fonte citada muda. Alíquotas: nenhuma mudança; a Calculadora continua sem alíquota de referência da CBS para 2027.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [1864bb5]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/ibs-cbs-dados@2026.9.3
  - @sinete/core@0.3.0

## 0.2.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [84080ad]
- Updated dependencies [2a46db6]
  - @sinete/core@0.2.0
  - @sinete/ibs-cbs-dados@2026.9.2

## 0.1.0

### Minor Changes

- 515861a: Primeira versão do `@sinete/ibs-cbs`, o motor do IBS e da CBS agnóstico de documento, com a raiz reexportando tudo e um subpath por parte:
  
  - `@sinete/ibs-cbs/aliquotas`: alíquotas nominais e de referência do IBS e da CBS por data de fato gerador, cada uma `official` (com dispositivo legal e fonte), `user-provided` (com motivo) ou `unknown`, e `RateUnknownError` em vez de zero quando a alíquota ainda não foi publicada. 2026 com as alíquotas de teste; IBS de 0,05% + 0,05% em 2027 e 2028 pela LC 214/2025; CBS de 2027 em diante desconhecida.
  - `@sinete/ibs-cbs/calcular`: cálculo puro e determinístico do IBS e da CBS a partir de CST e cClassTrib, com as expressões de tratamento do dataset, 8 casas internas e HALF_EVEN como a Calculadora da RFB, saída nos grupos da NT 2025.002 (`gIBSCBS`, `gRed`, `gDif`, `gDevTrib`, `gTribRegular`, `gTribCompraGov`, crédito presumido, estorno, transferência, ajuste de competência) e totais `IBSCBSTot`, compra governamental com a redistribuição do art. 473, alíquotas simuladas marcadas e erros tipados; monofasia, Imposto Seletivo e alíquotas combinadas lançam `UnsupportedRegimeError`.
  - `@sinete/ibs-cbs/validar`: regras de validação da NT 2025.002-RTC v1.51 para NF-e e NFC-e (UB12-10 a UB133-10 e somas W) como funções puras com id, cStat, modelos, implantação por ambiente e fonte, `validate` com os dois relógios e `documentFromRoc` para conferir a saída do `@sinete/ibs-cbs/calcular`.
  - `@sinete/ibs-cbs/determinar`: `constrain` reduz os cClassTrib de cada item pelas restrições oficiais (vigência, DF-e, tipo de nota, nomenclatura, anexos de NCM e NBS, atores) com o motivo e a fonte de cada exclusão; `determine` soma regras legais com fonte, respostas do usuário e resolvedores assíncronos plugáveis, e devolve cada decisão com proveniência; `toClassified` monta a entrada do `@sinete/ibs-cbs/calcular`.

### Patch Changes

- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/core@0.1.0
  - @sinete/ibs-cbs-dados@2026.9.1
