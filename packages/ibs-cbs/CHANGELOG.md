# @sinete/ibs-cbs

## 0.3.0

### Minor Changes

- d1e0b4f: NF-e e NFC-e no PL_010i, o pacote em produção desde 14/12/2026 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008). O montador escolhe o PL pela data, sem mudança de quem usa.
  
  - Item: `vUnComLiq` e `vProdLiq` (o total `vProdLiqTot` é somado pelo montador), `nDPI`, `cAtivSN`, `identProd`, `gPagAntecipado`, mais de um `DFeReferenciado` e o `indRefPerda`, e `indBemMovelUsado` 2 e 3.
  - Emitente e destinatário: `tpRegimeIBSCBS`, `gIdentificacaoAdicional`, `gContranotaPR` e `cCIBObra`.
  - ICMS previsto no pagamento antecipado (`grupo: 'previstoPagtoAntecip'`), pagamentos vinculados (`gPgtoVinc`), `tpNFDebito` 09 e o total `gTribSN` do Simples Nacional.
  - Em `@sinete/ibs-cbs`, `transferenciaDeCredito` aceita `competApur`, que o PL_010i exige.
  - No objeto montado (`infNFe`), `det[].DFeReferenciado` agora é sempre uma lista. O XML com um só não muda.
  - Campo do PL_010i informado numa data de PL anterior volta como `campo_fora_do_pl`.

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- 9462cdc: Compra governamental de 2027 e 2028 na NF-e: a redistribuição do art. 473 da LC 214/2025 passa a ir na alíquota nominal, como pede a NT 2025.002 v1.61. Na compra da União, `pCBS` é a soma das alíquotas da CBS e do IBS, e `pIBSUF` e `pIBSMun` saem zerados. Na do Estado e do Distrito Federal, `pIBSUF` leva a soma do IBS, e na do Município, `pIBSMun`. Consórcio público e Comitê Gestor (`tpEnteGov` 5 e 6) deixam de ter redistribuição. Antes, só a alíquota efetiva era redistribuída, e a nota era recusada na montagem pela UB28-10, pela UB47-10 e pela UB66-10 (`ibscbs_regra_nt`).
  
  O `validar` segue a v1.61 na UB18-10, na UB37-10 e na UB56-20: a compra governamental tem a alíquota própria, e a regra não se aplica a nota complementar, a nota de crédito 01 nem a nota de débito 04 e 09. Na compra da União, uma classificação com percentual de redução diferente entre a CBS e o IBS (hoje só o 200025) é recusada com `ibscbs_classificacao_invalida` (`entrada_invalida`), porque a NT não diz como somar. O `NAO_IMPLEMENTADAS` lista a UB18-20 e a UB37-20, que conferem a nominal do IBS nesses casos e só entram em homologação em 29/03/2027.
  
  A regra já vale para os dois anos, mas a nota de 2028 continua recusada na montagem até o Senado fixar a alíquota da CBS e o redutor de compras governamentais daquele ano. A de 2027 passa a montar.
- 63efd5d: Tabelas do IBS e da CBS no IT 2025.002 v1.71 (cClassTrib, 30/10/2026) e v1.70 (cCredPres), com a Calculadora offline da RFB V0074 (26/11/2026) no lugar da V0059.
  
  - Nove cClassTrib novos: 000006, 200055, 200056, 400003, 400004, 550026, 550027, 550028 e 550029.
  - Documentos em que o código pode ser usado: 410022, 410023, 410024 e 410025 passam a valer na NF-e. 200001 sai do CT-e OS, 550021 sai da Duimp, e 410028 e 410034 deixam de valer em qualquer documento. 410003, 410037 e 410999 entram na DIR, e 200012 e 200033 saem.
  - 410014 não permite mais `gCredPresOper`. Os `cCredPres` 01 e 03 não se apropriam mais pela nota, só por evento.
  - NFS-e: a troca de vínculos NBS x cClassTrib x indicador de operação que a V0059 marcava para 03/11/2026 passa para 07/12/2026. Entre 03/11 e 06/12/2026 valem os vínculos de antes. Dos vínculos novos, 3.084 só mudaram de data ou não mudaram, 112 saíram e 196 entraram (a maioria troca o indicador 020201 pelo 020202 na redução de 200045 e 200046).
  - Campos novos: `tpDoacao` no cClassTrib (se o `indDoacao` é vedado, obrigatório ou só da doação tributada), e `exigeDeclaracaoDePagamento` e `modelos` no `cCredPres`.
  - A Calculadora V0074 é distribuída com vigências antecipadas para teste. O dataset usa as datas legais, reconstruídas das migrações que a própria RFB publica.
- Updated dependencies [63efd5d]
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
