# 0007. Dados RTC versionados e oráculo diferencial a partir da Calculadora offline

Status: aceita (spike S7, 25/set/2026; implementada no M1, 26/set/2026). O código do spike em `spikes/s7-calculadora/` é referência descartável; o que vale está em `tools/ibs-cbs-dados`, `tools/ibs-cbs-oraculo`, `packages/ibs-cbs` e `packages/ibs-cbs-dados` (seção "Implementação" no fim).

Revisão de 24/dez/2026 (NT 2025.002 v1.62, publicada no mesmo dia): a NT confirma a leitura abaixo. Até 28/02/2027 ela aceita as alíquotas de 2026 e as de 2027 e diz que IBS e CBS não devem compor o valor a pagar. O padrão não muda. `recusasPelaNt` deixa de listar a UB18-10, a UB37-10 e a UB56-20 na emissão até 28/02/2027, e a operação de antes de 2027 emitida até essa data passa com as alíquotas de 2026 em qualquer regime. `validar` continua exigindo as do regime escolhido na operação do próprio período, porque a nota calculada num regime e conferida em outro é erro de quem integra.

Revisão de 24/dez/2026 (padrão da virada): o comunicado conjunto do CGIBS e da Receita Federal de 23/12/2026 pede, desde 01/01/2027, o destaque com CBS de 10,4% e IBS de 0,1%, com os redutores, como teste e "sem incidência ou recolhimento" até 28/02/2027. O padrão deixa de ser o `'2026'` e passa ao quarto regime, `'2027-sem-soma'`: alíquotas, redutor e redistribuição de 2027, fora do `vItem` e do `vNFTot`. O comunicado não fala do total. Não somar é leitura nossa, apoiada em que o tributo não incide, e contraria a orientação de preenchimento da NT 2026.008 v1.02 (p. 4) e a nota do grupo W34 da NT 2025.002 v1.61. A única regra que confere a soma, a VB01-10 (1105), não tem data, e só ela mandaria trocar para o `'2027'`. O `'2026'` e o `'misto'` ficam como reserva, com o aviso `regime_fora_do_comunicado`. `dataDoRegime` diz a alíquota que a nota destaca, e não se o tributo já é cobrado: a linha de PIS e COFINS do DANFSe passou a olhar o `PERIODO_DA_VIRADA`. O CT-e não segue o regime sem soma, porque a regra 365 dele, em produção, exige a soma em 2027.

Revisão de 23/dez/2026 (regimes da virada, com o padrão trocado pela revisão acima): o STF, na ADI 8.053 (decisão de 21/12/2026, ad referendum do Plenário), manteve o regime de 31/12/2026 até 28/02/2027. A NT 2025.002 v1.61, anterior à decisão, ainda pede as alíquotas de 2027 em janeiro. O período tem três regimes nomeados e fechados, `'2026'` (padrão), `'2027'` e `'misto'`, definidos só em `packages/core/src/data/virada.json` (ano da CBS, ano do IBS e se somam no total). As tabelas seguem com as datas da lei. Quem consulta uma delas passa a data por `dataDoRegime`, que devolve 31/12/2026 para o tributo que o regime mantém em 2026. A opção é de `montarNfe`, e não da calculadora, para a nota não ter dois valores. O redutor e a redistribuição da compra governamental seguem o ano da CBS, e o `'misto'` não soma no total: as duas escolhas são inferência, porque nenhum texto publicado trata dessa combinação. O validador avalia as regras no regime escolhido e, na emissão dentro do período, repete a avaliação no regime `'2027'`, que é o texto da NT, para devolver a diferença em `recusasPelaNt`. O oráculo compara no regime `'2027'`, porque a Calculadora é anterior à decisão. Não passam pelo regime: as vigências de CST e cClassTrib, a data de entrada das regras da NT, a data mínima da perda (UB118a-30) e a data da nota referenciada.

Revisão de 22/dez/2026 (V0074): o `codigo-fonte-backend.zip` voltou a publicar as migrações, agora em `sql/`, e o `.db` distribuído passou a sair com o `afterMigrate.sql`, que antecipa vigências para teste (o `versoes.txt` do pacote avisa). Ele recua para 01/01/2025 o que começa em 01/01/2026, adianta a troca da tabela de cIndOp de 07/12 para 01/11/2026 e o Imposto Seletivo de 2027 para 2026, e cria uma CBS de teste de 11,2% em novembro de 2026. O dataset sai das migrações sem esse script, e o extrator exige que as migrações com ele deem as mesmas tabelas do `.db` distribuído. Assim os dois caminhos independentes da decisão 3 voltam a valer. O contêiner do oráculo lê o banco reconstruído, com as datas legais, montado sobre o distribuído.

Revisão de 24/dez/2026 (IT 2025.002 v1.80): a tabela de cClassTrib de 23/12/2026 vale em produção até 04/01/2027, e a Calculadora corrente é a V0074, de 26/11. Até aqui um código que só o IT tinha fazia o extrator falhar, e o dataset não tinha como recebê-lo. Agora ele entra por `tools/ibs-cbs-dados/so-no-it.json`: tudo o que o IT publica vem do IT, e o tratamento do cálculo, a nomenclatura e o crédito vêm de um código semelhante da mesma CST, com o motivo escrito. O registro cita só o IT em `fontes`. As ligações por ator e por NCM também vêm da curadoria (`atores`, `ncmDe` e `restritos`), senão o código novo serviria a qualquer comprador. A comparação com a Calculadora tira tudo isso antes (`comoACalculadora`, em `tools/ibs-cbs-dados/src/como-a-calculadora.ts`). Os indicadores de DF-e que a v1.80 mudou seguem o IT (`segue: "it"` em `conflicts.json`), porque é a tabela que o autorizador usa: a ativação vale com o código, e a retirada vale depois de 04/01/2027. O oráculo não conhece esses códigos, então eles não têm conferência cruzada até a próxima Calculadora.

Revisão de 01/out/2026 (V0059): o `codigo-fonte-backend.zip` da V0058 em diante não publica mais as migrações Flyway e traz o próprio `calculadora-pro.db`, igual ao do rootfs. A decisão 3 (dois caminhos independentes) só vale até a V0057; daí em diante o segundo caminho confere os dois arquivos publicados entre si (`segundoCaminho` em `tools/ibs-cbs-dados/sources.json`), Perde-se a verificação de que a base distribuída é a que as migrações publicadas geram; continua a conferência do extrator contra a API `dados-abertos` do contêiner, feita pelo oráculo, que lê a mesma base.

Revisão de 26/set/2026 (ADR 0008): os pacotes `rtc-data`, `rtc-rates`, `rtc-engine`, `rtc-rules` e `rtc-determine` viraram `@sinete/ibs-cbs-dados` e `@sinete/ibs-cbs` (subpaths `/aliquotas`, `/calcular`, `/validar` e `/determinar`), e os códigos de erro `rtc_*` viraram `ibscbs_*`. O texto do spike abaixo mantém os nomes da época.

## Contexto

O desenho de IBS/CBS (`~/.local/state/novo-dfe/research/ibscbs-design.md`) propõe um pacote `rtc-data` só com dados oficiais versionados e um motor `rtc-engine` puro, testado contra a Calculadora de Tributos da RFB como oráculo. Duas perguntas abertas: se o módulo offline dá para rodar localmente fixado por hash, e se ele serve ao mesmo tempo de fonte reproduzível do dataset e de oráculo. O FAQ da Calculadora (v1.4, itens 3.1 a 3.4) diz que não há API pública de integração e que o caminho oficial é o módulo offline.

Ambiente: macOS arm64, Docker Desktop, Bun 1.4.2, sqlite3 do sistema.

## O que o artefato oficial é, de fato

- Página: `piloto-cbs.tributos.gov.br/servico/calculadora-consumo/calculadora/calculadora-offline` (SPA Angular). O botão chama `GET /api/calculadora/download/url?platform=default`, que devolve `https://obs-13820-calcpr-apr.obsv3.br-df-1.hcs.serpro.gov.br/calculadora.zip` (bucket OBS do Serpro, sem autenticação).
- `calculadora.zip`: 346.174.581 bytes, Last-Modified 10/09/2026, sha256 `f451c390...cb68e`. Hashes de tudo em `spikes/s7-calculadora/pin.json`.
- Conteúdo: `calculadora.tar.gz` (rootfs, não imagem OCI), **`codigo-fonte-backend.zip` e `codigo-fonte-simples-nacional.zip`** (Java 21, Spring Boot 3.5.7, com as migrações Flyway), `scripts-python-exemplo.zip`, scripts de instalação para Linux e Windows (WSL).
- O rootfs é Alpine 3.24.1 x86_64 com Temurin 21.0.12 (musl), três JARs (`api-regime-geral` na 8080, `api-split-payment-simplificado` na 8081, `api-simples-nacional` na 8082), nginx com a UI na 80, e o banco `calculadora/calculadora/db/calculadora-pro.db` (SQLite, 4,7 MB, aberto `mode=ro`).
- Instala com `docker import` (não `docker load`). Por isso **não existe digest de registry**: o Image ID muda a cada import (campo `created`). O que é estável é o `diff_id` da camada, que é o sha256 do tar descomprimido (`sha256:36c2a33a...ee6b`, conferido). Fixação correta: sha256 do zip + diff_id da camada + sha256 do `.db`.
- Versão: `/dados-abertos/versao` no offline devolve `versaoDb V0057` (03/09/2026, "Remoção de alíquotas da monofasia") e `versaoApp` igual ao nome de um branch (`demanda-5451861-cofis-43411-delete-aliquotas-ficticias`); a online devolve a mesma `V0057` com `versaoApp 1.5.1-b9fa97a7`. O próprio `/versao/status` do offline admite `aplicacaoAtualizada: false`. Ou seja, a base de dados é a mesma, o build do app não.
- Execução medida: `docker run -d --name sinete-s7-calc --platform linux/amd64 -p 127.0.0.1:18080:8080 ... -w /calculadora <img> bash start.sh`. API respondendo em 23 s sob emulação amd64 no Mac; 1,5 a 1,7 GiB de RAM com as três JVMs e 200 threads; imagem importada com 908 MB. Throughput sequencial do harness: 400 operações em 16,6 s (cerca de 40 ms por chamada, emulado). Não testei rodar só o `api-regime-geral.jar` numa JVM arm64 nativa, que deve cortar memória e tempo.
- Chamada de saída: só `/versao/status` consulta a online (`VERSAO_OFFLINE_URL`, padrão `consumo.tributos.gov.br/.../versao`). Nada no caminho de cálculo ou de dados abertos sai para a rede. Em CI, apontar a variável para um endereço inválido.
- Cuidados: o `3-desinstalar.sh` oficial faz `docker rm -vf $(docker ps -aq --filter name=calculadora)` e `docker rmi` por `reference=calculadora*`, que atinge qualquer contêiner ou imagem de outro projeto com "calculadora" no nome. O `2-executar.sh` publica a porta 80 do host. Não usar os scripts oficiais; subir com nome e portas próprios.

### Licença e termos

Não há arquivo LICENSE, NOTICE nem cabeçalho de licença no zip, nos fontes ou no `pom.xml`, e não achei termos de uso na página. O FAQ diz que "todo o código-fonte da Calculadora está disponível publicamente, podendo ser livremente utilizado e adaptado pelas empresas" (itens 3.1, 3.2, 4.3), o que é uma declaração de política, não uma licença. Consequência para o projeto: não redistribuir o zip, a imagem nem os JARs (que também embarcam dependências de terceiros com licenças próprias); o CI baixa da URL oficial e confere o sha256. O dataset `rtc-data` contém fatos normativos extraídos de tabelas públicas do governo, com proveniência explícita; isso é o que publicamos.

## Mapa da API (OpenAPI em `/api/api-docs`)

A API do offline é idêntica à da online, exceto pelo `/versao/status` a mais (diff dos dois OpenAPI: só `VersaoOfflineOutput`). Para cada necessidade:

| Necessidade | Endpoint | Observação |
|---|---|---|
| cClassTrib com semântica | `GET /dados-abertos/classificacoes-tributarias/cbs-ibs?data=` e `/cbs-ibs/class-trib/{c}` | tipoAliquota, nomenclatura, pRed por tributo, flags de crédito, DF-e aceitos, tpRBSN. **Sem vigência, sem ind_gCredPresOper, gMono*, gEstornoCred, anexo** |
| Validade por DF-e | `GET /classificacoes-tributarias/cbs-ibs/{siglaDfe}/{c}` | exigeGrupoTributacaoRegular, permiteDiferimento, possibilidadeCreditoPresumido (derivados de TRTR_IN_EXIGE_GRUPO_DESONERACAO, SITR_IND_GDIF, CLTR_IND_GCREDPRESOPER) |
| CST | `GET /situacoes-tributarias/cbs-ibs?data=&siglaDfe=` | só código, descrição e cClassTrib aninhados. **Os indicadores de grupo da CST (gIBSCBS, gRed, gDif, gTransfCred, gCredPresIBSZFM, gAjusteCompet) não saem na API** |
| NCM aplicável | `GET /classificacoes-tributarias/ncm-aplicavel?cClassTrib=&ncm=&dataOcorrenciaFatoGerador=` | só par a par; não há lista |
| NBS aplicável | `GET /nbs-aplicaveis?cClassTrib=&data=`, `/nbs-aplicavel`, `/nfse/situacoes-classificacoes-tributarias?nbs=` | |
| Alíquotas | `GET /aliquota-uniao`, `/aliquota-uf?codigoUf=`, `/aliquota-municipio?codigoMunicipio=` | 2026 = referência (CBS 0,9, IBS UF 0,1, Mun 0). Tabela ALIQUOTA_PADRAO por ente está vazia; 2027+ dá 404 |
| Reduções, redutor, transferências | `pRed` no cClassTrib; `/redutores-compra-governamental`; `/transferencias-cbs`, `/transferencias-ibs` | |
| Atores | `/ator/grupos`, `/classificacoes-tributarias/cbs-ibs/por-atores` | |
| Cálculo regime geral | `POST /calculadora/regime-geral` | resposta já no formato dos grupos do XML (ROC) |
| XML | `GET /xml/generate` lista tipos; `POST /xml/generate?tipo=nfe` recebe o ROC; `POST /xml/validate` | NF-e/NFC-e em **NT v1.36**, CT-e/BP-e em v1.14a. A NT vigente da NF-e é v1.51, então o XML gerado não serve de referência de leiaute |
| Simples Nacional | API separada na 8082 (`/calculadora/simples-nacional/atividades`) | fora do regime geral |

### Offline x online

Seis consultas de amostra (versão, lista de cClassTrib na data, CST por NF-e, alíquota da União, NCM aplicável, filtro por atores) devolveram respostas idênticas, ignorando `ambiente` e `versaoApp`. Não comparei `regime-geral` offline x online, para não usar a online como serviço de cálculo.

## Achado que muda o desenho do extrator

A API `dados-abertos` é uma projeção com perdas das tabelas: sem vigência (`dIniVig`/`dFimVig`), sem os indicadores de grupo da CST e parte dos da cClassTrib, sem lista de NCM aplicável. Reconstruir vigências por varredura de datas na API seria aproximado (granularidade da grade) e ainda não traria os indicadores. O SQLite embarcado tem tudo, com vigência explícita, e é pequeno.

Mais forte: **o SQLite é reconstruível a partir do código-fonte publicado no mesmo zip**. `scripts/rebuild-db.sh` aplica `beforeMigrate.sql` + `B0001` + `V0002..V00NN` com o sqlite3 do sistema. Para V0057, as 53 tabelas de conteúdo ficam idênticas às do `.db` embarcado (comparação por hash das linhas ordenadas, `scripts/dbcompare.sh`); só as datas de build em `VERSAO_BASE_DADO` diferem. Dois detalhes descobertos no caminho: o `.db` distribuído foi gerado **sem** o `afterMigrate-pro.sql` (que zeraria alíquotas de IS fictícias; o offline carrega IS ad valorem como 5,27%, 9,78% etc. a partir de 2027), e é preciso desligar a checagem de FK durante a reconstrução (o Flyway roda cada migração em transação, onde `PRAGMA foreign_keys` é ignorado). Isso também dá, de graça, qualquer versão anterior da base (V0056 etc.) para diff e regressão.

As regras de cálculo também são dados: `TRATAMENTO_TRIBUTARIO` tem 43 tratamentos com expressões (`aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)`, `baseCalculo*aliquotaEfetiva`, diferimento `tributoCalculado*1.00`...), avaliadas em JEXL com BigDecimal, 8 casas internas e **HALF_EVEN** no fim de cada expressão e na serialização (`ArredondamentoUtils`, citando LC 214 art. 349 §14).

## Decisão

1. **Fonte do `rtc-data`: o SQLite do artefato oficial fixado por hash**, extraído por `src/extract.ts` para JSON normalizado (chaves ordenadas, decimais como string, sem timestamp dentro das tabelas) com `manifest.json` (fonte, versaoDb, dataVersaoDb, versaoApp, URL, sha256 do zip, do tar.gz e do `.db`, diff_id, sha256 e contagem por arquivo). A data de coleta vai em `collected.json`, fora do hash. Tabelas da v1 do schema: `cst`, `classTrib` (com tratamentos, reduções, alíquotas fixas, DF-e e fundamentação, todos com vigência), `treatments` (expressões), `rates`, `ncmApplicability`, `nbsApplicability`, `nfseNbsClassTrib`, `actors`, `dfeTypes`.
2. **A API do container vira verificação cruzada**, não fonte: `src/crosscheck.ts` projeta o dataset em sete datas de 2026 a 2033 e compara com a API. Resultado: 0 divergências em cClassTrib (164 códigos em 01/01/2026, 161 depois) e CST em todas as datas.
3. **Build reproduzível do dataset por dois caminhos independentes**: SQLite embarcado e SQLite reconstruído das migrações Flyway produzem o mesmo `datasetSha256` (`75d1fbbb...`, e extrações repetidas também). No CI, os dois caminhos rodam e a divergência falha o build.
4. **Oráculo: o mesmo container, fixado**, com o harness diferencial e um ledger de divergências conhecidas versionado.
5. **A online só é usada para detectar versão nova** (`/dados-abertos/versao`, uma chamada por dia) e para a URL de download. Nenhuma dependência de produção nem de CI na online.

## Evidência do harness (`src/oracle/`)

- Gerador determinístico (seed) de operações válidas pelo próprio dataset: cClassTrib vigente e habilitado para o modelo (NF-e 55 ou NFS-e 91), NCM que passa na regra de aplicabilidade, NBS do vínculo NFS-e (`nfseNbsClassTrib`), sem NCM sujeito a IS em 2027+, alíquotas nominais informadas em 2027 e 2028, 30% das bases em bordas de meio centavo, 5% com compra governamental. Pesos maiores para os códigos de produtor rural (000001, 200003, 200014, 200034, 200036, 200038, 410001, 410002, 410004, 410014, 510001, 515001, 550001) e de serviços (011001, 200029, 200040, 200043, 410027, 410999).
- `calculate()` ingênuo (`engine.ts`): avalia as expressões do `treatments` com ponto fixo BigInt, 8 casas HALF_EVEN por expressão, e aplica os indicadores da CST. Não trata monofasia, ajustes, tributação regular, alíquota uniforme setorial nem compra governamental.
- Regra de aplicabilidade NCM reimplementada a partir do dataset (`applicableNcm`, espelhando a tabela-verdade de `NcmAplicavelService`: exceção vigente só é superada por outro vínculo vigente sem nenhuma exceção vigente): **3.000 de 3.000** pares concordam com `/ncm-aplicavel`. Primeira versão errou 20 por um problema de schema: há códigos cClassTrib iguais nas famílias CBS/IBS e IS, e a chave precisa da família.

Resultado, 2 seeds de 400 operações (800 no total):

| | Seed 7 | Seed 99 |
|---|---|---|
| Recusadas pelo oráculo, previstas no ledger (8xx e 620 "não implementado") | 15 | 10 |
| Recusadas fora do ledger | 0 | 2 (NBS fora do anexo: o gerador não aplica ainda a regra de `nbsApplicability` na NFS-e) |
| Fora do escopo do motor ingênuo (tributação regular, uniforme setorial) | 35 | 50 |
| Comparadas | 350 | 338 |
| Concordância, tolerância 0,01 | 345 (98,6%) | 334 (98,8%) |
| Divergências não explicadas pelo ledger | 0 | 0 |
| Igualdade exata ao centavo, motor HALF_EVEN | 345 | 334 |
| Igualdade exata ao centavo, variante HALF_UP | 330 | 317 |

Todas as operações divergentes têm compra governamental: com `gCompraGov` a Calculadora emite `gRed` com `pRedAliq 0` mesmo em CST sem gRed e, em 2027 e 2028, zera o IBS e soma os 0,1 ponto percentual à CBS (ex.: CBS nominal 9,25 com redução de 60% sai com efetiva 3,74 = 9,35 x 0,4). Essa regra está em Java, não no banco. Sem compra governamental, a concordância é 100%.

A diferença entre HALF_UP e HALF_EVEN (5% das operações) é invisível com a tolerância de 0,01 da NT. O harness precisa das duas medidas: tolerância 0,01 para conformidade e igualdade exata para detectar regressão de arredondamento.

## Ledger de divergências conhecidas

`src/oracle/ledger.json`, versionado junto do teste e amarrado à versão do oráculo (versaoDb e sha256 do zip). Cada entrada tem `id`, `kind` (engine-gap, oracle-refuses, oracle-trust, oracle-gap), um `match` (campo, cClassTrib, compra governamental, texto de erro do oráculo), motivo, fonte e `expectHits`. Regras: divergência fora do ledger falha; entrada com `expectHits` que não disparou falha (força limpeza quando o oráculo ou o motor mudam). Entradas atuais: compra governamental (regra em código), 8xx e 620 recusados pelo oráculo, IBS em NF-e não validado pelo CGIBS (FAQ 2.1: concordância não prova correção, o segundo oráculo são as RV da NT e a homologação SEFAZ), crédito presumido fora da entrada do `/regime-geral` (sem cCredPres, FAQ 4.2), Simples numa API separada. Monofasia já aparece como recusa desde V0057 (alíquotas removidas).

## Diff entre versões

`src/diff.ts` compara dois datasets por `key` estável (família, código, início de vigência), com caminho de cada campo alterado e classificação da mudança (fim de vigência, início de vigência alterado, indicador de grupo, DF-e, redução/alíquota, expressão de cálculo, texto). Com a V0056 reconstruída das migrações, o diff V0056 para V0057 dá exatamente o que a descrição oficial diz: 18 alíquotas ad rem de monofasia removidas (CBS, IBS UF e IBS Mun para 6 NCM de combustíveis), nenhuma outra tabela alterada. Esse relatório é o corpo do PR de atualização do pacote.

## Consequências

- O extrator lê um schema interno do Serpro, que pode mudar sem aviso. Mitigação: o crosscheck contra a API em várias datas e o build pelos dois caminhos (embarcado e Flyway) quebram na hora, e o schema do nosso JSON é versionado (`dataSchemaVersion`).
- Os valores vêm de colunas `REAL` do SQLite; convertemos pela menor representação decimal do double. Para percentuais com até 4 casas isso é exato na prática; um valor que não caiba vira divergência no crosscheck.
- A imagem é amd64: em Mac arm64 roda emulada (23 s de subida, cerca de 40 ms por chamada). Suficiente para CI e para centenas de milhares de consultas locais. Rodar só o JAR do regime geral numa JVM nativa é a otimização óbvia, não testada.
- O oráculo é um build de branch (`versaoApp` diferente da online) sobre a mesma base. O harness registra `versaoApp` no manifest e trata troca de build como troca de oráculo.
- O XML gerado pela Calculadora está em NT v1.36; a comparação de leiaute fica desligada por gate de versão, como já previa o desenho.
- Regras que vivem em código na Calculadora e não em dado (compra governamental 2027/2028, exceções como o 510001 tratado como "Padrão", o `aliquotaInformada` prevalecendo sobre expressões fixas) precisam ser reimplementadas no `rtc-engine` com fonte legal, e são exatamente o que o harness vai apontar.

## Pendências técnicas

- Aplicar a regra de `nbsApplicability` no gerador e reimplementar `applicable()` para NBS (2 recusas em 800).
- Cobrir tributação regular (gTribRegular) e compra governamental no motor, tirando as entradas do ledger.
- Medir a JVM nativa arm64 só com o `api-regime-geral.jar`.
- Juntar a tabela do IT 2025.002 (planilha) ao dataset e falhar o build em conflito IT x Calculadora, como no desenho §1.2.

## Implementação (M1)

O que mudou do spike para o código mantido:

- **Extrator** em `tools/ibs-cbs-dados/extract.ts`, com os dois caminhos (SQLite embarcado e Flyway) e `--check`. Juntou as planilhas do IT 2025.002 v1.60 (cClassTrib e cCredPres) e do IT 2026.002 (alíquotas da CBS), também fixadas por hash; conflito IT x Calculadora fora de `tools/ibs-cbs-dados/conflicts.json` falha o build, e entrada que deixou de divergir também (20 entradas revisadas, nenhuma com efeito em cálculo ou XML). O dataset ganhou `nbsApplicability`, `annexes`, `actorGroups`, `actorClassTrib`, `govPurchaseReducer` e `cbsTransfer`, e perdeu `rates`, que foi para o `@sinete/ibs-cbs/aliquotas` (cadência de lei, não de Calculadora). Versão do pacote pelo mês dos dados (`AAAA.M.patch`). `tools/ibs-cbs-dados/diff.ts` é a linha de comando do diff semântico.
- **Aplicabilidade de NBS** reimplementada como a de NCM e conferida contra `/nbs-aplicavel` (pendência do spike resolvida).
- **Motor** em `@sinete/ibs-cbs/calcular`: tributação regular, compra governamental (redutor e redistribuição do art. 473 a partir de 2027), alíquota uniforme setorial e fixa, diferimento, devolução de tributos, crédito presumido, estorno, transferência, ajuste de competência e crédito presumido da ZFM. Imposto Seletivo e alíquotas combinadas lançam `UnsupportedRegimeError`. A monofasia entrou em dez/2026, com as contas da NT 2025.002 v1.61 e alíquotas informadas, sem oráculo: a Calculadora ainda a recusa. Os totais somam os valores de 2 casas (regras W da NT), não os internos.
- **Oráculo** em `tools/ibs-cbs-oraculo`: contêiner com nome único e porta livre em `127.0.0.1`, removido pelo nome; imagem conferida pelo `diff_id`; comparação campo a campo sem tolerância; conferência do dataset contra `dados-abertos` no mesmo passo. Workflow `.github/workflows/ibs-cbs-oraculo.yml` manual e semanal, fora do CI padrão. Os testes unitários usam fixtures gravadas pelo oráculo (`--record`), sintéticas.
- **Ledger** com `kind` `engine-choice` (o motor segue a NT onde a Calculadora não segue), `oracle-gap` (a Calculadora não calcula o grupo), `oracle-refuses` (a Calculadora recusa a entrada). As entradas de compra governamental do spike saíram: o motor reproduz a regra. Resultado com 800 operações (semente 11): 606 iguais, 11 recusadas pelos dois, 183 explicadas pelo ledger, 0 sem explicação; dataset sem diferença.
- **Segundo oráculo** em `@sinete/ibs-cbs/validar`: as regras da NT 2025.002 (v1.61 desde 22/dez/2026) como funções puras; o teste do pacote passa todo caso gravado do oráculo pelo motor e pelas regras.
- **Ligação com a NF-e** no próprio `@sinete/nfe` (`ibsCbsCalculator`, a calculadora padrão do `buildNfe`), não num pacote à parte. Um `@sinete/nfe-rtc` opcional chegou a existir e saiu antes de ser publicado: o grupo IBS/CBS é obrigatório (regime normal desde 03/08/2026; Simples Nacional sem o regime regular a partir de 01/03/2027, pelos Atos Conjuntos RFB/CGIBS nº 7 e nº 27/2026; o MEI não o informa), então quase nenhum emissor dispensa o motor. A data da UB12-10 no `validar` é a dessa obrigação, e não a da rejeição 1115: a NT 2025.002 riscou as datas de produção na v1.51 e a deixou como implementação futura. O custo do dataset (~2 MB de JSON) fica com quem emite: o `@sinete/nfe` o importa por `import()` dinâmico na primeira nota classificada, e bundles que só leem XML, eventos ou Distribuição DF-e não o levam (números no README do `@sinete/nfe`). A porta `IbsCbsCalculator` continua como ponto de troca, para testes e para quem calcula fora do sinete.

### Pontos em que a NT e a Calculadora não fecham

- Compra governamental a partir de 2027: a fórmula de `pAliqEfet` da NT (UB28-10, UB47-10, UB66-10) não inclui a redistribuição do art. 473 da LC 214/2025; a Calculadora e o motor incluem. O `@sinete/ibs-cbs/validar` acusa esses casos, com nota na regra. Revisão de 22/dez/2026: a NT 2025.002 v1.60, em produção desde 14/12/2026, resolveu 2027 e 2028 pela alíquota nominal (UB56-20, exceção 6, UB18-10 e UB37-10, e depois UB18-20 e UB37-20). O motor passa a seguir a NT na NF-e desses anos e diverge da Calculadora V0059, com duas entradas no ledger. O valor do tributo de cada item da União, dos Estados, do Distrito Federal e dos Municípios só muda no arredondamento da quarta casa; o de consórcio público e Comitê Gestor deixa de ser redistribuído. De 2029 em diante nada muda.
- 200022 e 200024 (tributação regular obrigatória, CST 200 com `gRed` obrigatório): a NT exige `gRed` com o `pRedAliq` da tabela (UB26-20, UB27-10 e análogas); a Calculadora não emite o grupo fora da compra governamental e emite `pRedAliq` 0 dentro dela. O motor segue a NT (`gRed` com o percentual da tabela e alíquota efetiva zero), e a diferença está no ledger (`gred-na-tributacao-regular`).

### Alíquotas

2026 com as alíquotas de teste da LC 214/2025 (CBS 0,9%, IBS da UF 0,1%, municipal 0%). Em 2027 e 2028 o IBS da UF e o municipal são 0,05% cada, fixados na própria LC 214/2025 (art. 344), então entram como `official`; a CBS desses anos é a alíquota de referência do Senado reduzida em 0,1 ponto percentual (art. 347) e fica `unknown` até a resolução. De 2029 em diante tudo é `unknown`. Alíquota desconhecida nunca vira zero: o motor lança `RateUnknownError`, salvo alíquota informada com motivo, que marca o cálculo como simulado.

Revisão de 22/dez/2026: a Resolução do Senado Federal nº 61/2026 (DOU de 11/12/2026) fixou, só para o exercício de 2027, a alíquota de referência da CBS em 10,5% e o redutor das compras governamentais em 39,7%. A CBS de 2027 passa a `oficial`, com 10,4% (art. 347), e a de 2028 continua `desconhecida`. O redutor deixa de vir da Calculadora, que traz 0 sem data de fim, e passa a curadoria com fonte legal (`tools/ibs-cbs-dados/redutor.json`), porque os arts. 370 e 472 mandam reduzir a partir de 2027 e o 0 faria a compra governamental sair sem a redução. Ano sem redutor fixado fica fora da tabela, e o motor recusa a compra governamental (`dados_incompletos`) em vez de calcular. O oráculo e as respostas gravadas da Calculadora usam o redutor dela, para comparar o resto da conta. A URL oficial da Calculadora passou a servir a V0074, cuja descrição é "vigências antecipadas para testes" (CBS de referência de 11,3% desde 01/11/2026): o `.db` dela não serve de fonte direta, e a revisão da V0074, no começo deste ADR, diz como o dataset passou a sair das migrações. Quando o zip do pin sai do ar, `tools/ibs-cbs-dados/curadoria.ts` refaz as tabelas curadas sem o zip.

Alíquota informada em produção (decisão de 01/out/2026). A montagem da NF-e aceita a alíquota informada (`comAliquotasInformadas`) em qualquer ambiente e não a recusa nem a transforma em ocorrência: depois da resolução do Senado, a alíquota é lei antes de o pacote publicar a versão com ela, e quem emite precisa poder usá-la nesse intervalo. Uma ocorrência de aviso não serve, porque toda ocorrência da montagem recusa a nota (ADR 0011) e um nível não bloqueante seria um contrato novo para todo integrador. O que a montagem faz é dizer de onde a alíquota veio: `NfeMontada.aliquotasInformadas` lista, por item, tributo, valor e motivo de cada alíquota fora da tabela oficial (ausente quando todas são oficiais), a porta `CalculadoraIbsCbs` repassa isso em `RespostaIbsCbs.aliquotasInformadas`, e o `@sinete/emissor`, que não devolve a nota montada, registra um aviso no log com a chave. A responsabilidade pelo valor informado é de quem o informou; a marca existe para auditar e para trocar pela versão oficial do pacote assim que ela sair.
