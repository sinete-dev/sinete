# @sinete/rejeicoes

## 0.5.1

### Patch Changes

- 5a17729: **NT 2025.002 v1.62 e NT 2026.011 v1.01, de 24/12/2026.** Nenhuma alíquota calculada muda.
  
  - **Alíquotas de 2026 até 28/02/2027.** A NT as aceita junto com as de 2027. `virada.recusasPelaNt` deixa de prever 1026, 1036 e 1037 para o `'2026'` e o `'misto'` na nota emitida até essa data, e o emissor deixa de avisar no log. Na emissão a partir de 01/03/2027, a previsão continua.
  - **Operação de dezembro emitida em janeiro ou fevereiro.** A montagem a recusava em todos os regimes menos o `'2026'`. Agora ela sai com as alíquotas de 2026 em qualquer regime.
  - **Combustível.** A UB95a-20 (1246) e a UB100-10 (1258) só começam em produção em 01/03/2027. A homologação já as confere.
  - **Cancelamento de evento.** `cancelarEvento` aceita o 110300 (P23-10).
  - **Catálogo.** As rejeições saem das versões novas das duas NT. As dicas da 1026, da 1036 e da 1037 trazem as datas da v1.62, e a 1361 fala em março de 2027.

## 0.5.0

### Minor Changes

- d6e0c4b: **NFS-e 1.02: o catálogo de erros é o do leiaute 1.02, e a montagem avisa da DPS sem IBS e CBS.**
  
  - **Catálogo por versão.** Vários códigos mudaram de sentido no 1.02, e outros são novos. `catalogo` e `dica` da rejeição seguem a versão do documento enviado. No `@sinete/rejeicoes/nfse`, `catalogoErrosNfse('1.02')` traz as consultas da versão. Alguns códigos têm um sentido na DPS e outro no evento: a rejeição de um evento traz o do evento, e `erroPorCodigo(codigo, 'evento')` faz o mesmo. Quem usa o 1.01 recebe o mesmo de antes.
  - **Aviso `ibs_cbs_ausente`.** A Sefin tem a regra E0855, que recusa a DPS sem o grupo do IBS e da CBS na competência a partir de 01/10/2026: no 1.02, e no 1.01 só na produção restrita. O `montarDps` não recusa. Ele devolve `avisos`, e o emissor escreve o aviso no log.
  - **Simples Nacional.** A regra não abre exceção, e o Ato Conjunto RFB/CGIBS nº 27/2026 só cobra o grupo a partir de 01/03/2027 de quem não optou pelo regime regular. O guia da NFS-e compara as datas e recomenda testar na produção restrita.
  - A ocorrência do destinatário com `indDest` 0 no 1.02 cita a E0908, o código certo nesse leiaute.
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
- d73e8b9: Catálogo de rejeições da NF-e e da NFC-e.
  
  - `regras[].campo`: o id do campo do leiaute que a regra confere (`C17` na regra `C17-20`). Regra de certificado, mensagem, lote, assinatura e evento fica sem ele, porque o id dela repete o de um campo com outro sentido (F03 no 213, B03 no 108, D03 no 402 e A07 no 282).
  - O 114 (SVC não ativada para a UF) entra no catálogo, com causa, correção e orientação.
  - A regra 1C03-10 passa do 935 para o 936, que é o código da mensagem dela na tabela 4.4.2 do MOC.
  - O 617, o 552 e, no MDF-e, o 709 (chave de acesso com CNPJ ou CPF inválido) passam de `cadastro` para `regra-negocio`.

### Patch Changes

- 6a60a61: - `@sinete/ibs-cbs`: a data da perda em estoque (`dPerda`) anterior a 2027 deixa de ser recusada no cálculo. Quem a recusa é a regra UB118a-30, só a partir da data dela (22/02/2027 em homologação e 22/03/2027 em produção).
  - `@sinete/rejeicoes`: `regras[].campo` aponta o dado que falta nas rejeições 864, 930, 932 e 1005.
  - `@sinete/nfe`: a documentação da calculadora própria lista os campos novos do pedido, que ela precisa aplicar.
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
- 7e846e2: `regras[].campo` aponta o dado que a regra acusa em mais 12 rejeições: 478, 525, 530, 559, 597, 599, 771, 806, 893, 946, 1110 e 1323. Na 806, por exemplo, é o CEST do item (`I05c`), e não o CST do ICMS que dispara a regra.
- 7b830b6: O catálogo do MDF-e passa a trazer as seis regras do Provedor de Assinatura e Autorização da NT 2024.002 v1.01: PAA01 (909), PAA02 (911), PAA03 (912), PAA04 (910), PAA05 (915) e PAA06 (914). A rejeição 915 ganha em `mensagens` o segundo texto oficial, "Emissão por PAA deve ser assinada pelo CNPJ do Provedor de Assinatura". A `mensagem` de cada código não muda.
- 883424a: O simulador recusa com 964 a NF-e normal em que a retenção do ICMS monofásico (CST 15) difere da conta, com o fator 0,3333 nos códigos ANP da regra (NT 2023.001 v1.60, N41-10 e N41-20). O 964 entra no catálogo de rejeições.
- 4e9e651: Documentação da virada, depois de uma prova feita só com o guia. Nenhum comportamento muda.
  
  - **Página nova `como-fazer/atualizar-para-a-0-10.md`:** o que conferir ao sair da 0.9.1, com as datas e o que pode deixar de compilar.
  - **Seção nova "Venda a governo":** os campos de `gCompraGov`, o `pRedutor` por data e o que fazer com a 1037 em janeiro e fevereiro.
  - **Aviso ao Simples Nacional e ao MEI:** o que informar no lugar de `classificacao`, com exemplos.
  - Como fazer o simulador recusar com um código, para ensaiar a troca de regime.
  - A dica da rejeição 1037 cita também a alíquota de 2027.
- Updated dependencies [2aa87af]
- Updated dependencies [8e0d564]
  - @sinete/core@0.4.0

## 0.4.1

### Patch Changes

- cab3b84: Rejeição 942 da NF-e no catálogo: "IE do local de retirada não cadastrada", modelo 55, regra 5AF15-10 da NT 2026.007 v1.10 (seção 5.8, consulta ao CCC com `tpEmis` diferente de 3). O gerador ignorava o código por estar fora da faixa nova da NT (156 a 188); é o código que a SEFAZ já usava para a mesma situação, e a regra irmã da entrega (5BG15-10) já estava no catálogo como 171.

## 0.4.0

### Minor Changes

- cc09d66: Contribuinte exclusivo do IBS/CBS (NT 2026.007 v1.10). O `montarNfe` confere antes de assinar a nota sem IE do emitente: NFC-e até o fim de 2032 (rejeição 156), emitente sem CNPJ (157), IEST informada (158), ICMS no item fora da devolução e do `tpNFCredito` 03 (161) e item sem o grupo IBS/CBS (162); a falta de ICMS e ISSQN deixa de ser ocorrência nessa nota. O catálogo do `@sinete/rejeicoes` ganha as 30 rejeições novas da NT (156 a 188), e a `vigencia.json` do `@sinete/schemas` passa a citar a v1.10.
- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.

### Patch Changes

- eb06ce6: Dica da rejeição 327 (RV I08-140) alinhada à NT 2026.009 v1.00 (homologação e produção até 17/09/2026) e à NT 2025.002 v1.52: os CFOP 1.949 e 2.949 passam a valer em qualquer devolução, sem a condição de destinatário não contribuinte que a dica ainda pedia, e a regra também cobre a nota de crédito de retorno por recusa na entrega (tpNFCredito 03 e 06). A `orientacao` para quem emite muda junto.

## 0.3.0

### Minor Changes

- 5547ca1: Campo opcional `orientacao` nas entradas do catálogo da NF-e e do MDF-e e no `DicaRejeicao`: texto para quem emite a nota (produtor, contador, atendente), em uma ou duas frases sem termo de integração, com o que aconteceu e o que mudar na nota, no cadastro ou junto à SEFAZ. `causaProvavel` e `comoCorrigir` continuam sendo o texto para quem integra. `dicaRejeicao`, `dicaRejeicaoMdfe` e os `completar*` passam a levar a `orientacao` quando a entrada tem.
  
  Entram 59 das 92 rejeições curadas da NF-e e 12 das 15 do MDF-e: só as que quem emite resolve na nota, no cadastro ou na SEFAZ. Falha do sistema emissor (schema, assinatura, certificado da conexão, chave e dígito, cálculo de totais e tributos, duplicidade por reenvio, consumo indevido) fica sem `orientacao`. O catálogo da NFS-e não muda.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.

### Patch Changes

- 395f19c: Curadoria (`causaProvavel`, `comoCorrigir` e `referencia`) para quatro rejeições frequentes de produtor rural e de quem opera com benefício fiscal de ICMS: 327 (CFOP que não é de devolução em nota de devolução, RV I08-140), 930 (CST com benefício fiscal sem `cBenef`, RV N12-84 e N12-85), 931 (`cBenef` que não corresponde ao CST, RV I05f-20, N12-88 e N12-94) e 946 (`cBenef` inexistente ou fora de vigência na UF, RV N12-98), todas conferidas no texto do MOC 7.0 Anexo I. O catálogo passa a ter 92 códigos com curadoria.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/core@0.3.0

## 0.2.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [ae8ab90]
  - @sinete/core@0.2.0

## 0.1.0

### Minor Changes

- 515861a: Causa provável e correção para mais 29 códigos, escolhidos pelas rejeições reais de um integrador em produção (entre eles 203, 266, 108, 503, 244, 529, 900, 853, 574, 690, 221 e 805), e dica do 656 revista. Os códigos 853 (NT 2025.001 v1.03, RV Y09-40) e 836 (NT 2024.003 v1.10, RV ZF05-10) entram no catálogo pelas `adicionais` da curadoria, com as duas NT em `REJEICOES_TABLE.sources`.
- 515861a: Primeira versão: catálogo de 814 rejeições e denegações da NF-e e da NFC-e (MOC 7.0 Anexo I e NT 2025.002 v1.40) com mensagem oficial, regra de origem, categoria e diagnóstico curado dos códigos mais comuns, e enriquecimento do desfecho `rejected` do core.
- 515861a: Catálogo do MDF-e (modelo 58) numa entrada própria, `@sinete/rejeicoes/mdfe`: 217 códigos das regras de validação do MOC MDF-e 3.00b (Anexo I e Visão Geral) e das NT 2024.001 v1.02, 2024.002 v1.01, 2025.001 v1.03 e 2026.001 v1.00, com mensagem oficial, regra de origem e curadoria de causa e correção nos bloqueios mais comuns (não encerrados, duplicidade, percurso, prazo de cancelamento). Os códigos colidem com os da NF-e com outro significado, por isso o catálogo é separado.
- 515861a: Catálogo com os códigos que só as tabelas de mensagens da NT 2025.001 v1.03 e da NT 2023.002 v1.01 trazem: QR Code da NFC-e versão 3 (444, 445, 474, 583), lote com mais de uma NFC-e (126, 961), processo de emissão (957) e os demais da NT 2025.001 (300, 452, 797), com a regra de validação e os modelos de cada um.
- 515861a: Novo subpath `@sinete/rejeicoes/nfse`: catálogo dos 496 códigos de erro da NFS-e Nacional (`E0312`, `E1229`...) gerado das planilhas oficiais do Anexo I v1.01 (20260209) e do Anexo II v1.01 (20260122), com sha256 conferido. Cada código traz a mensagem oficial, o nível (1 leiaute, 2 geral, 3 parametrização municipal), as regras de origem com aba, linha e caminho do campo, a categoria e, nos mais comuns, causa provável e correção. `nfseErroByCode`, `NFSE_ERROS`, `NFSE_ERROS_TABLE`, `nfseRejectionHint` e `enrichNfseRejected`.

### Patch Changes

- 515861a: Pré-validação do destinatário (grupo E do MOC 7.0 Anexo I, ADR 0012): destinatário estrangeiro (E03a-10, E03a-20, E03a-30, E03a-60), nome em produção e endereço na NF-e (E04-10, E05-10), município da UF do destinatário (E10-20), `idDest` contra as UFs com as exceções da regra (E12-30 a E12-60), país no exterior (E14-30), indicador da IE no exterior e para não contribuinte (E16a-20, E16a-40), IE no exterior (E17-40) e Suframa fora da área incentivada (E18-30), com `origem: 'entrada'`; as citações da E17-20 e da E17-30 foram corrigidas. O catálogo ganhou dicas curadas para 720, 721, 925, 372, 724, 726, 275, 772, 773, 926, 790, 728, 792 e 251, e a do 232 foi revista.
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/core@0.1.0
