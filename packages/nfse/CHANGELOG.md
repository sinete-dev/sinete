# @sinete/nfse

## 0.5.0

### Minor Changes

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

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- 2aa87af: Documentação: nomes de API corrigidos nas páginas de erro (`respostas[id]`, `identidade`, `cadeia()`, `posicao`), estado do projeto nos README, que diziam que nada tinha ido à SEFAZ, prazos de cancelamento e cancelamento da NFC-e por substituição, e as versões das normas citadas. Nenhum comportamento muda.
  
  **ICMS que muda em 2027 e o sinete não calcula. Confira o seu cadastro:**
  
  - **Correntes de gasolina e de diesel:** entram na monofasia do ICMS em 01/03/2027 (Convênios ICMS 129/26 e 130/26).
  - **Faturamento direto de veículos:** percentuais novos da base do ICMS para as mercadorias do Anexo XXIV do Convênio ICMS 142/18 desde 01/01/2027 (Convênio ICMS 167/26).
- 7a86550: O comentário de `distribuicaoDFe`, `distribuicaoEventos`, `sincronizarDistribuicao` e dos tipos de resposta diz que os nomes dos campos vêm de uma cópia do Swagger publicada por terceiro, que nada foi conferido no ambiente real do ADN e que a leitura pode falhar, ou devolver o documento como `outro` sem conteúdo, se o serviço responder diferente.
- Updated dependencies [9ae4365]
- Updated dependencies [2aa87af]
- Updated dependencies [e2a23a2]
- Updated dependencies [a18c71a]
- Updated dependencies [a294ab4]
- Updated dependencies [c9dac89]
- Updated dependencies [1882d8a]
- Updated dependencies [065f267]
- Updated dependencies [ed36047]
- Updated dependencies [d1e0b4f]
- Updated dependencies [d6e0c4b]
- Updated dependencies [4de919d]
- Updated dependencies [ac2a3a7]
- Updated dependencies [6a60a61]
- Updated dependencies [4260590]
- Updated dependencies [8e0d564]
- Updated dependencies [7e846e2]
- Updated dependencies [d73e8b9]
- Updated dependencies [7b830b6]
- Updated dependencies [883424a]
- Updated dependencies [c8de048]
- Updated dependencies [656075e]
- Updated dependencies [c87a9b7]
- Updated dependencies [4e9e651]
- Updated dependencies [290b6c0]
  - @sinete/validators@0.3.1
  - @sinete/core@0.4.0
  - @sinete/schemas@0.4.0
  - @sinete/transport@0.5.0
  - @sinete/rejeicoes@0.5.0

## 0.4.1

### Patch Changes

- Updated dependencies [58a6c3d]
  - @sinete/transport@0.4.0

## 0.4.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [adb6148]
- Updated dependencies [cc09d66]
- Updated dependencies [e6c8f28]
- Updated dependencies [eb06ce6]
- Updated dependencies [dec66f5]
- Updated dependencies [30d6381]
  - @sinete/validators@0.3.0
  - @sinete/rejeicoes@0.4.0
  - @sinete/schemas@0.3.0
  - @sinete/transport@0.3.0

## 0.3.0

### Minor Changes

- 23c1c08: **Quebra: `resolverEnvioSemResposta` devolve `indefinida` em vez de lançar.** `ResolucaoEnvio` ganha o caso `{ acao: 'indefinida', motivo, chaveAcesso? }`, como o resolvedor da NF-e e do MDF-e: a consulta respondeu sem decidir. Sai quando a DPS consta como processada e a NFS-e da chave não é encontrada (antes, `ErroRespostaInvalida` "a NFS-e não foi encontrada"), quando a NFS-e da chave é de outra DPS (antes, `ErroRespostaInvalida` "não corresponde à DPS"), e quando o envio voltou E0014 e a consulta não acha a DPS (antes, `reenviar`, que voltaria E0014 de novo). Um `switch` sobre `acao` precisa do caso novo (ou de um `default`, ADR 0016). Erros do transporte e respostas fora do contrato da própria consulta continuam lançando.
  
  A assinatura passa a ser `resolverEnvioSemResposta(cliente, dpsAssinada, anterior?, opcoes?)`: `anterior` é o desfecho do envio (`ResultadoNfse<NfseGerada>`), usado para reconhecer a E0014, e `opcoes.signal` vai às consultas. Chamadas com dois argumentos continuam valendo.
  
  **`ClienteNfse.opcoes`** (aditivo): as opções da criação, com o mesmo formato de `ClienteNfe.opcoes` e `ClienteMdfe.opcoes`. `ambiente` e `parametros` continuam.
- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.

### Patch Changes

- Updated dependencies [395f19c]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/rejeicoes@0.3.0
  - @sinete/core@0.3.0
  - @sinete/schemas@0.2.1
  - @sinete/transport@0.2.1
  - @sinete/validators@0.2.1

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

### Patch Changes

- Updated dependencies [4a3d258]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [d824983]
  - @sinete/validators@0.2.0
  - @sinete/core@0.2.0
  - @sinete/transport@0.2.0
  - @sinete/schemas@0.2.0
  - @sinete/rejeicoes@0.2.0

## 0.1.0

### Minor Changes

- 515861a: O DANFSe passa a ser gerado localmente, pelo `@sinete/da/nfse`, porque a API de geração do ADN foi suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026) e responde 404.
  
  Mudança de API no emissor de NFS-e (`@sinete/emissor/nfse`): `pdf(chave)`, que pedia o PDF ao ADN e devolvia `Promise<Uint8Array | undefined>`, virou `pdf(nfse, opcoes?)`, que recebe o XML da NFS-e (o `proc` do desfecho autorizado), gera o DANFSe v2 sem ir à rede e devolve `Promise<Uint8Array>`. Novos: `pdfCancelado(nfse, evento, opcoes?)`, com a marca de cancelada ou substituída pelo evento registrado, e `pdfPorChave(chave, opcoes?)`, que consulta a NFS-e e os eventos de cancelamento na Sefin e gera com a marca (`undefined` se a Sefin não conhece a chave). A opção `da` aceita o módulo `@sinete/da/nfse`, como nos emissores de NF-e e MDF-e.
  
  Remoção no `@sinete/nfse`: o `NfseClient` não tem mais o `obterDanfse`. Quem o chamava gera o DANFSe com `danfse` de `@sinete/da/nfse` a partir do XML da NFS-e.
- 515861a: Quebra, para os verbos serem os mesmos da NF-e e do MDF-e: `NfseClient.emitir` passa a `autorizar` e `consultarNfse` a `consultar`, com as mesmas assinaturas; `resolverEmissaoSemResposta` passa a `resolverEnvioSemResposta`, e o resultado (`ResolucaoEnvio`, antes `ResolucaoEmissao`) usa `acao` em vez de `situacao`, traz o `outcome` na conclusão, a `dpsAssinada` no reenvio e o caso novo `divergente`, quando a NFS-e do Id tem outra DPS (DigestValue diferente dos bytes gravados). O emissor de poucas linhas (`createNfseEmissor`) está no `@sinete/emissor/nfse`.
- 515861a: Quebra, pelo que a Sefin real respondeu na produção restrita em 28/09/2026: `consultarEventos(chave, filtro)` exige `{ tpEvento, nSeqEvento }` (tipo `FiltroEventos`, exportado), porque a Sefin responde 405 sem o tipo e 404 sem a sequência; sem os dois, `ConfigError` antes do envio. A resposta real traz `eventos[].arquivoXml` em base64 do gzip em base64, que o cliente agora decodifica nas duas camadas (os campos `...XmlGZipB64` continuam lidos como reserva). O 404 do caminho completo, com qualquer corpo, é lista vazia; item sem documento, resposta 200 sem eventos e evento de outra NFS-e são `ProtocolError`.
- 515861a: Primeira versão do `@sinete/nfse`, NFS-e Nacional (leiaute 1.01). Traz:
  
  - a DPS tipada (`DpsInput`) com prestador, tomador, intermediário, serviço (cTribNac e NBS), valores, ISSQN e a classificação do IBS/CBS da NT 004;
  - `buildDps`, que monta com validação estrita no XSD vigente e já inclui a declaração UTF-8 exigida pela Sefin (E1229), e `signDps`, que assina por splice;
  - os pedidos de cancelamento e de análise fiscal;
  - o cliente REST com mTLS do próprio emitente (`createNfseClient`): emissão síncrona e substituição, consultas por chave e por Id da DPS, registro e consulta de eventos e DANFSe do ADN;
  - parâmetros municipais (convênio, alíquotas, histórico, regimes especiais, retenções e benefício) com cache trocável;
  - `resolverEmissaoSemResposta`, para envio sem resposta.
  
  A rejeição é desfecho (`NfseRejeicao`, com todos os códigos e a dica do catálogo do `@sinete/rejeicoes/nfse`), não exceção.
- 515861a: Ocorrências de validação classificadas pela fase em que nasceram (ADR 0011): `ValidationIssue.origem` é `entrada` quando a conferência foi sobre a entrada do domínio (o `path` é da entrada e corrigir o valor ali resolve) e `montagem` quando foi sobre o que o sinete produziu (XML contra o XSD e o PL, chave gerada, grupo IBS/CBS da calculadora, regras da NT). `buildNfe`, `buildMdfe` e `buildDps` sempre preenchem; o campo é opcional no tipo, então quem constrói ocorrências fora do sinete não quebra. A calculadora de IBS/CBS pode marcar a origem das próprias ocorrências; sem marca, entram como `montagem`.
  
  `rotuloDoCaminho(path)` no `@sinete/nfe` e no `@sinete/mdfe` dá o rótulo em português do caminho de uma ocorrência (`Item 2, Descrição do produto`, `Condutor 1, CPF`), para os caminhos da entrada e do documento montado, inclusive os do validador de XSD. O mecanismo fica no `@sinete/core` (`normalizarCaminho`, `criarRotuloDoCaminho`) para os outros documentos.

### Patch Changes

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
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
  - @sinete/rejeicoes@0.1.0
  - @sinete/schemas@0.1.0
  - @sinete/validators@0.1.0
