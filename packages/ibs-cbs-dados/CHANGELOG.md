# @sinete/ibs-cbs-dados

## 2026.12.1

### Patch Changes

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
- Updated dependencies [2aa87af]
- Updated dependencies [8e0d564]
  - @sinete/core@0.4.0

## 2026.12.0

### Patch Changes

- b3c40a5: CBS de 2027: 10,4% (alíquota de referência de 10,5% fixada pela Resolução do Senado Federal nº 61/2026, DOU de 11/12/2026, menos 0,1 ponto percentual, LC 214/2025, art. 347). Nota com fato gerador em 2027 deixa de ser recusada com `ibscbs_aliquota_desconhecida`. A CBS de 2028 continua desconhecida, porque a resolução só vale para o exercício de 2027.
  
  Compra governamental: o redutor de 2027 passa de 0 para 39,7% (mesma resolução, art. 2º, e LC 214/2025, arts. 370 e 472). O 0 vinha da Calculadora da RFB, sem data de fim, e agora vale só até 31/12/2026. A nota de 2027 informa `gCompraGov.pRedutor` 39,7, e 0 passa a dar `ibscbs_redutor_divergente`. Sem redutor fixado (2028 em diante), o cálculo é recusado com `ibscbs_classificacao_invalida` (`dados_incompletos`), mesmo com alíquota informada.
  
  Quem emitia com a CBS informada (`comAliquotasInformadas`) pode tirar a sobreposição. O `@sinete/ibs-cbs` e o `@sinete/nfe` passam a exigir o `@sinete/ibs-cbs-dados` 2026.12.0 ou mais novo.

## 2026.9.3

### Patch Changes

- 1864bb5: Dados da Calculadora offline da RFB V0059 (30/09/2026), no lugar da V0057. O mês dos dados continua setembro de 2026, então o `@sinete/ibs-cbs-dados` segue em `2026.9.x`.
  
  - NFS-e: a troca de vínculos NBS x cClassTrib x indicador de operação que a V0057 marcava para 01/10/2026 passa para 03/11/2026 (V0058). Entre 01/10 e 02/11/2026 valem os vínculos de antes; a partir de 03/11/2026, os novos (1.519 vínculos, entre eles os de 820001, 820002, 820003, 820006 e 820007).
  - Tratamento `032` (tributação em documento específico, CST 820): `possuiAjuste` passa a `false` (V0059, "Habilitação de 820 para NFSe"). A CST 820 não tem grupo IBS/CBS, então o cálculo do motor não muda.
  - CST, cClassTrib, crédito presumido, aplicabilidade de NCM e NBS, atores, redutor de compra governamental e transferência: só a fonte citada muda. Alíquotas: nenhuma mudança; a Calculadora continua sem alíquota de referência da CBS para 2027.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/core@0.3.0

## 2026.9.2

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
- 84080ad: O subpath `/bundled` passa a `/embarcado` (ADR 0015, fase 3): `@sinete/ibs-cbs-dados/embarcado` e `sinete/ibs-cbs-dados/embarcado`. Sem alias: quem importa o subpath antigo troca o caminho ao atualizar.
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

### Patch Changes

- Updated dependencies [ae8ab90]
  - @sinete/core@0.2.0

## 2026.9.1

### Patch Changes

- 515861a: Primeira versão do `@sinete/ibs-cbs-dados`: dataset do IBS/CBS (CST, cClassTrib com tratamentos, reduções, alíquotas fixas, vínculo com DF-e e fundamentação, cCredPres, aplicabilidade de NCM e NBS, anexos, atores, redutor de compras governamentais) extraído do SQLite da Calculadora offline V0057 e do IT 2025.002 v1.60, reproduzível por dois caminhos e fixado por hash, com `manifest.json` de proveniência, `verifyDataset`, visão por data de fato gerador (`TaxContent`) e diff semântico entre versões. Versionado por AAAA.M.patch do mês dos dados, independente do código.
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/core@0.1.0
