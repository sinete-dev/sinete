# @sinete/schemas

## 0.4.0

### Minor Changes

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
- c8de048: NFS-e Nacional: módulo `nfse/1.02-20261208` (NT SE/CGNFS-e 009), com DPS, NFS-e, pedido de evento e evento, e a família de vigência `nfse/1.02`. A família `nfse` continua escolhendo o 1.01.
- 656075e: NF-e e NFC-e: módulo `nfe/PL_010i`, do pacote PL_010i_v1.03 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008).

### Patch Changes

- Updated dependencies [2aa87af]
- Updated dependencies [8e0d564]
  - @sinete/core@0.4.0

## 0.3.0

### Minor Changes

- dec66f5: Texto e tamanho conferidos na entrada do MDF-e e da DPS, como na NF-e (ADR 0011, revisão de 06/10). É quebra do `caminho`, da `origem` e do `code` dessas ocorrências:
  
  | Caso | Antes | Depois |
  |---|---|---|
  | MDF-e, texto fora do tipo do leiaute (longo, curto, espaço nas pontas, caractere fora do `TString`) | `schema`, `origem: 'montagem'`, caminho do XSD (`/infMDFe/emit/xNome`), mensagem do validador | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`emitente.xNome`), mensagem para quem preenche (`no máximo 60 caracteres (tem 61)`) |
  | MDF-e, caractere que o XML não representa | `campo_invalido`, `origem: 'montagem'`, caminho do documento montado (`infMDFe.prodPred.xProd`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`produtoPredominante.xProd`), em qualquer texto da entrada, inclusive os que a montagem transforma (`emitente.endereco.CEP`) |
  | DPS, texto fora do tipo do leiaute | `schema`, `origem: 'montagem'`, caminho do XSD (`/DPS/infDPS/subst/xMotivo`) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`substituicao.xMotivo`), também dentro de prestador, tomador, intermediário e dos grupos do serviço (`tomador.end.xLgr`) |
  | DPS, caractere que o XML não representa | `caractere_invalido`, `origem: 'montagem'`, caminho `/` (o documento inteiro) | `campo_invalido`, `origem: 'entrada'`, caminho da entrada (`ibsCbs.refNFSe[1]`) |
  
  O texto das opções do montador (o `respTec` das opções e o `verProc` do MDF-e, o `verAplic` da DPS) continua conferido na montagem, como antes, e os campos que a montagem transforma (telefone, CEP e placa no MDF-e; série e código de tributação nacional na DPS) seguem aceitos como antes.
  
  `@sinete/schemas` exporta o motor da conferência (`conferirTextos`, `CampoDeTexto`, `TextoRecusado`, `textoXmlValido` e `camposSemElemento`), que saiu do `@sinete/nfe`. Na NF-e, o comportamento é o mesmo; a única diferença é a mensagem de um tipo de formato (só dígitos, um código), que passa a ser `formato não aceito` em vez de apontar um caractere. `rotuloDoCaminho` do MDF-e e da NFS-e ganhou os campos novos (`Responsável técnico, Contato`, `Informações adicionais, Informações de interesse do fisco`, `IBS/CBS, NFS-e referenciada`).

### Patch Changes

- cc09d66: Contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). O `montarNfe` confere antes de assinar a nota sem IE do emitente: NFC-e até o fim de 2032 (rejeição 156), emitente sem CNPJ (157), IEST informada (158), ICMS no item fora da devolução e do `tpNFCredito` 03 (161) e item sem o grupo IBS/CBS (162); a falta de ICMS e ISSQN deixa de ser ocorrência nessa nota. O catálogo do `@sinete/rejeicoes` ganha as 30 rejeições novas da NT (156 a 188), e a `vigencia.json` do `@sinete/schemas` passa a citar a v1.10.

## 0.2.1

### Patch Changes

- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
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

### Patch Changes

- d824983: `XsdRegexError` passa a estender `ErroNaoSuportado` (`code: 'nao_suportado'`, com o `pattern` em `detalhes`), como todo erro lançado pelo sinete. Antes estendia `Error` direto e escapava de `ehErroSinete`.
- Updated dependencies [ae8ab90]
  - @sinete/core@0.2.0

## 0.1.0

### Minor Changes

- 515861a: Novo módulo `nfe/evento-cancelamento-substituicao/PL_010d`: o evento 110112 (cancelamento por substituição da NFC-e) com o `detEvento` do e110112_v1.00.xsd oficial (Evento_CancSubst_v1.01, NT 2018.004) ligado ao envelope genérico do PL_010d, e a família `nfe/evento-cancelamento-substituicao` na tabela de vigências.
- 515861a: Primeira versão: módulos gerados dos XSD oficiais (NF-e PL_010f e PL_010e, MDF-e 3.00b, eventos, inutilização, consultas, status do serviço e distribuição de DF-e) com serializer canônico, decoder tolerante, validador estrito e tabela de vigências que escolhe o PL por data e ambiente.
- 515861a: MDF-e 3.00b: `retMDFe` (retorno da recepção síncrona) no `mdfe/3.00b` e dois módulos novos do mesmo pacote de liberação, `mdfe/eventos/3.00b` (`eventoMDFe`, `retEventoMDFe` e `procEventoMDFe`, com o `detEvento` ligado aos sete schemas de evento) e `mdfe/servicos/3.00b` (status, consulta situação e consulta não encerrados), com vigência na tabela.
- 515861a: Novos módulos `nfse/1.01-20260209` e `nfse/1.01-20260727`, gerados dos XSD oficiais da NFS-e Nacional (DPS, NFSe, pedRegEvento e evento) com sha256 conferido, e a família `nfse` na tabela de vigências.
  
  - **Correção do TSSerieDPS.** O XSD de 09/02/2026 declara `^0{0,4}\d{1,5}$`, e em regex de XSD `^` e `$` são literais. A correção vem registrada em `schema.patches`, com o pattern oficial, o usado e o motivo (tipo `SchemaPatch`).
  - **Assinatura.** A `ds:Signature` é opaca (`$any`).
  - **Classes de caracteres.** O tradutor de regex de XSD passa a aceitar `\S` e `\D` dentro de classe de caracteres positiva.

### Patch Changes

- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/core@0.1.0
