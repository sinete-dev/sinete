# @sinete/da

## 0.5.0

### Minor Changes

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

### Patch Changes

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
- Updated dependencies [e2a23a2]
- Updated dependencies [a18c71a]
- Updated dependencies [a294ab4]
- Updated dependencies [c9dac89]
- Updated dependencies [1882d8a]
- Updated dependencies [d1e0b4f]
- Updated dependencies [4260590]
- Updated dependencies [8e0d564]
- Updated dependencies [c8de048]
- Updated dependencies [656075e]
  - @sinete/core@0.4.0
  - @sinete/schemas@0.4.0

## 0.4.0

### Minor Changes

- 3a855bc: Subpath novo `@sinete/da/evento` (e `sinete/da/evento`) com `daEvento(xml, opcoes)`: o documento auxiliar de qualquer evento registrado, por uma chamada só. A raiz escolhe a família (`procEventoNFe` ou `procEventoMDFe`) e o `tpEvento` os campos. Na NF-e e na NFC-e: CC-e (110110, o mesmo documento do `dacce`), cancelamento (110111, com o protocolo de autorização e a justificativa) e cancelamento por substituição (110112, também com a chave da NFC-e substituta). No MDF-e: cancelamento (110111), encerramento (110112, com a data, a UF e o código IBGE do município) e inclusão de condutor (110114, com o nome e o CPF). As opções `nfe` e `mdfe`, opcionais, dão o emitente e a linha do documento. O evento precisa trazer o retorno de registro do mesmo pedido (cStat 135, 136 ou 155 na NF-e; 135, 134 ou 136 no MDF-e). Tipo sem documento auxiliar, evento não registrado e documento de outra chave ou da outra família lançam `ErroDa` com `evento_incompativel`; outra raiz, `documento_inesperado`. O `dacce` não muda: o DACCE sai byte a byte igual.

## 0.3.0

### Minor Changes

- e695076: DANFE A4 (retrato e paisagem) no leiaute da NT 2026.010 v1.00: bloco "Total do IBS/CBS/IS" com CBS, IBS UF, IBS município, IS e os quatro valores da monofasia (em branco sem `gMono`), CRT e área do Tipo de Regime de Apuração no quadro do emitente, e cClassTrib, base, alíquota e valor de IBS, CBS e IS por item. O quadro provisório da NT 2025.002 sai, e com ele o `vNFTot` do A4. Simplificado, etiqueta, Tipo 2 e NFC-e não mudam.

### Patch Changes

- Updated dependencies [cc09d66]
- Updated dependencies [dec66f5]
  - @sinete/schemas@0.3.0

## 0.2.1

### Patch Changes

- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/core@0.3.0
  - @sinete/schemas@0.2.1

## 0.2.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
- Updated dependencies [d824983]
  - @sinete/core@0.2.0
  - @sinete/schemas@0.2.0

## 0.1.0

### Minor Changes

- 515861a: O `cancelado` do `damdfe` aceita o `procEventoMDFe` do cancelamento (110111), lido pelo schema de eventos do MDF-e: o protocolo e a data do evento vão ao carimbo, como o `procEventoNFe` no `cancelamento` do `danfe`. Evento de outro MDF-e, de outro tipo ou sem retorno registrado (135, 134 ou 136) é `evento_incompativel`. O objeto `{ nProt, dhRegEvento }` e o `true` continuam valendo, com a mesma saída.
- 515861a: Primeira versão do `@sinete/da` (documentos auxiliares), com um subpath por documento (`/nfe`, `/nfce`, `/mdfe`, `/cce`) e o comum na raiz: DANFE retrato e paisagem (com canhoto, fatura, ISSQN, quadro de IBS/CBS/IS, contingência FS-DA e EPEC), DANFE Simplificado, Etiqueta e Simplificado Tipo 2, DANFE NFC-e, DACCE e DAMDFE, a partir do XML autorizado lido pelo `@sinete/schemas`, em PDF determinístico e HTML/SVG, com logotipo PNG/JPEG, marcas de homologação, contingência e cancelamento, CODE-128C e QR Code próprios.
- 515861a: Marca os documentos sem valor fiscal em todos os formatos do DANFE e no DAMDFE: "SEM VALOR FISCAL" quando falta o protocolo de autorização na emissão normal (prévia, XML sem protocolo, SVC sem protocolo, EPEC sem o registro do evento) e "DENEGADA", com o motivo da tabela 4.4.3 do MOC e o protocolo de denegação, nos cStat 110, 301, 302 e 303. A contingência com a autorização por vir continua valendo e passa a ser marcada com "EMITIDA EM CONTINGÊNCIA" ("EMISSÃO EM CONTINGÊNCIA" no DAMDFE), e o protocolo só aparece como de autorização quando o cStat é 100 ou 150.
- 515861a: Novo subpath `@sinete/da/nfse` (e `sinete/da/nfse`): `danfse` gera o DANFSe v2 da NFS-e Nacional pela NT SE/CGNFS-e 008/2026 v1.02, em PDF e HTML, a partir do `NFSe` autorizado nos pacotes de esquemas 1.01 de 20260209 e de 20260727. A4 retrato numa página só, QR Code da consulta pública com a chave, "NFS-e SEM VALIDADE JURÍDICA" em produção restrita e marcas d'água de cancelada e substituída pelo evento registrado (`cancelamento`, `substituicao`) ou por `true`; canhoto opcional e `nomeMunicipio` para os endereços. O `TextOp` do modelo ganha `rgb`, opcional, para o texto em cor que a NT pede; os outros documentos não mudam.

### Patch Changes

- 515861a: A NF-e e a NFC-e cujo `protNFe` traz cStat de cancelamento (101, 151 ou o 155 do evento fora de prazo), como gravam os sistemas que importam a nota, saem com o carimbo "CANCELADA" e o número do protocolo no campo do protocolo de autorização, e não mais como "SEM VALOR FISCAL". O `procEventoNFe` de cancelamento, quando passado, continua prevalecendo no carimbo, com o protocolo do evento. No DAMDFE, o `protMDFe` com cStat 101 sai "CANCELADO" e o 132 (encerrado) sai como autorizado, com o protocolo e sem marca.
- 515861a: DANFE NFC-e e DANFE Simplificado Tipo 2 de emitente pessoa física: o cabeçalho diz "CPF:" no lugar de "CNPJ:" (Manual de Padrões Técnicos do DANFE NFC-e e QR Code 6.0, 3.1.1). A saída com emitente CNPJ não muda.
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
  - @sinete/core@0.1.0
  - @sinete/schemas@0.1.0
