# @sinete/sefaz-sim

## 0.5.1

### Patch Changes

- 9adb2b4: A chave da Nota Fiscal Fácil (`tpEmis` 3) com emitente pessoa física é aceita em qualquer série. A NT 2021.002 v1.12 (item 2.1, RV BA02-30 e P12-26) põe o ano na série e identifica o emitente pelo 5º dígito do número (1 é CNPJ, 2 é CPF), e `lerChaveAcesso` exigia CNPJ de 0 a 909. Com isso, a consulta, a manifestação e a referência a essas notas eram recusadas com `chave_emitente_invalido` antes de chegar à SEFAZ. `cpf` e `cnpj` da chave lida seguem a mesma regra. Chave de `tpEmis` 3 anterior a abril de 2021 é do SCAN e continua pela série.
- Updated dependencies [9adb2b4]
  - @sinete/validators@0.3.2

## 0.5.0

### Minor Changes

- e2a23a2: Solicitação de apropriação de crédito presumido do IBS e da CBS por evento (211110, NT 2026.011 v1.00).
  
  - `solicitarCreditoPresumido` do `ClienteNfe` monta, assina e envia o evento à SVRS, para qualquer UF. Leva a chave da nota, quem solicita e, por item, o código, a base e os percentuais. Os valores são calculados.
  - Antes de assinar, recusa NFC-e, item repetido e número fora do formato. Com `dataset`, confere cada código com a tabela `cCredPres`: se existe, se é de evento e quais tributos exige ou veda.
  - O padrão do `cOrgao` é a UF de quem solicita, e `cOrgao` no pedido o troca. A NT não diz qual é o código, e nada foi conferido na SEFAZ.
  - Fica de fora a declaração de pagamento ao fornecedor (`xDecPag`), que a NT traz para 05/04/2027 e o XSD publicado ainda não tem.
  - `@sinete/schemas/nfe/evento-credito-presumido/PL_010d`, com o schema oficial.
  - O simulador registra o evento e aplica 491, 574, 575, 1347, 1358 e 1359. Não confere a tabela `cCredPres`.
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
- 4260590: Perda no transporte e sucessão no `ClienteNfe` (NT 2026.011 v1.00):
  
  - `informarPerdaDoFornecedor` (112130) e `informarPerdaDoAdquirente` (211124), com os itens perdidos, roubados, furtados ou perecidos. **De 05/04/2027 em diante, a SEFAZ deve recusar os dois em produção (em homologação, desde 08/03/2027).** A NT 2026.011 v1.00 torna obrigatória a data da perda (`dPerda`, p. 14 e 28) e, no do fornecedor, a chave da nota de compra em cada estorno. O schema publicado ainda não tem esses campos, então o sinete não os envia. Os dois eventos vão pedir uma versão nova do sinete antes dessa data ([#269](https://github.com/sinete-dev/sinete/issues/269)).
  - `responderTransferenciaSucessao` (212110 e 212120), a resposta de uma sucessora à transferência de crédito de outra.
  
  O `@sinete/schemas` ganha os quatro schemas oficiais, e o simulador registra os eventos.
- 0883326: A distribuição do ADN na NFS-e simulada (`criarNfseSim`): `GET /adn/contribuintes/DFe/{NSU}` e `GET /adn/contribuintes/NFSe/{chave}/Eventos`. Notas e eventos entram na fila do prestador, do tomador e do intermediário. A opção `distribuicao` define o tamanho do lote, as procurações e o código do fim da fila, `sim.distribuir` põe na fila um documento de fora e `sim.recusarDistribuicao` força um erro do manual.
- 87648c4: A NFS-e simulada aceita a confirmação e a rejeição de quem não emitiu a nota, com as regras do Anexo II: autor no papel certo (E0813 e E0816), repetição (E1833), nota já cancelada ou substituída (E0860 a E0868), motivo 9 sem descrição (E1944, E1949 e E1954), e cancelamento, análise fiscal e substituição recusados depois da confirmação (E0840, E0848 e E0070). O evento entra na fila da distribuição do ADN. `NfseRegistro` ganhou `partes`, com a inscrição de cada parte da nota.
- 15483c4: A nota de débito 09 (retorno por recusa parcial) aceita CFOP de devolução, como manda a exceção 2 da I08-144. Antes, `montarNfe` e o simulador a recusavam com a 328. E a nota de crédito ou de débito com o tipo errado é recusada antes do envio: débito que não é de saída (1162), falta do tipo (1164 e 1009), tipo fora da finalidade dele (1163 e 1139) e crédito 02 antes de 2029 (1145).

### Patch Changes

- 4a3c541: Acertos no PL_010i, na NFS-e 1.02 e no simulador.
  
  - `@sinete/nfe`: o grupo `IBSCBS` pronto é conferido pelo PL da data de emissão, e não sempre pelo PL_010i. A transferência de crédito com data de PL anterior volta a montar sem o `competApur`. O `vUnComLiq` malformado dá uma ocorrência só. `DfeReferenciado`, `IcmsPrevistoPagtoAntecip` e `IdentificacaoAdicional` passam a ser exportados.
  - `@sinete/nfse`: o dígito verificador do CNPJ ou CPF do `destinatario` é conferido na montagem, como o do prestador e o do tomador (`documento_invalido`).
  - `@sinete/sefaz-sim`: a DPS 1.02 sem o grupo `trib`, que o leiaute aceita, é emitida em vez de lançar erro.
  - `@sinete/ibs-cbs`: o README corrige o efeito do arredondamento da alíquota efetiva na compra governamental de 2027.
- 0815149: Correções achadas ao seguir cada guia do zero, num projeto vazio.
  
  - Os guias passam a trazer o que faltava: o cliente da SVC a partir do PFX, os campos de `gEstornoCred`, um exemplo de mistura de biocombustível, o adaptador em SQLite e o que chega em `aoAlertar`. Também corrigem nomes errados (`fechar()`, `ocorrencias`, `procEvento`).
  - `@sinete/nfe`: o erro de UF ausente diz onde informá-la no emissor. A documentação de `responderTransferenciaSucessao` avisa que a numeração do evento é comum às sucessoras.
  - `@sinete/sefaz-sim`: no fim da fila, a distribuição da NFS-e devolve o `TipoConsulta` do acesso usado, e não sempre `InscricaoCertificado`.
- de57e53: MDF-e: o pagamento da operação (110116) compara as parcelas com a emissão do MDF-e, como manda a K13 do MOC, e não mais com o dia do evento.
  
  - O cliente recusava antes do envio uma parcela já vencida que a SEFAZ aceita. `pagamentoOperacao` aceita `dataEmissao`, e sem ela confere só o mês da chave.
  - O simulador segue a mesma regra, e responde 218 e 609 com o protocolo e a data do cancelamento ou do encerramento.
- 883424a: O simulador recusa com 964 a NF-e normal em que a retenção do ICMS monofásico (CST 15) difere da conta, com o fator 0,3333 nos códigos ANP da regra (NT 2023.001 v1.60, N41-10 e N41-20). O 964 entra no catálogo de rejeições.
- 290b6c0: Mensagens e comentários citam as versões atuais do Manual do DANFE NFC-e (6.1) e da NT SE/CGNFS-e 008/2026 (v1.03.01), com os mesmos itens. O exemplo do emissor no README do `@sinete/sefaz-sim` volta a compilar quando `decididas` é um `Map`.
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
  - @sinete/cert@0.3.1
  - @sinete/schemas@0.4.0
  - @sinete/transport@0.5.0
  - @sinete/rejeicoes@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies [a593cbc]
  - @sinete/cert@0.3.0
  - @sinete/transport@0.4.1

## 0.4.1

### Patch Changes

- Updated dependencies [58a6c3d]
  - @sinete/transport@0.4.0

## 0.4.0

### Minor Changes

- 40ed7f6: MDF-e transportado no modal aquaviário (`infMDFeTransp`). `DadosMdfeAquaviario` aceita `descarregamentos[].mdfe` (`MdfeTransportado`: chave, `indReentrega`, `unidadesTransporte` no tipo `TUnidadeTransp` do leiaute e `perigosos`), e o `tot` ganha `qMDFe` pela contagem. `CamposMdfe` passa a ter um parâmetro de tipo para o descarregamento (`CamposMdfe<D extends Descarregamento = Descarregamento>`, com `DescarregamentoAquaviario` no aquaviário); quem usa `CamposMdfe` sem parâmetro não muda. O município que só tem MDF-e transportado deixa de ser recusado pela F26 (616), como o texto oficial da 616 já previa.
  
  O montador confere F43 (647, só no aquaviário, inclusive para quem passa `mdfe` sem tipos em outro modal), F44 (648, carregamento ou descarregamento no AM ou no AP), F45 (649, chave de MDF-e com DV e modelo 58) e F45a (520, chave anterior a 6 meses, NT 2024.001), com `origem: 'entrada'` e o caminho `descarregamentos[i].mdfe[j]`. `rotuloDoCaminho` rotula esses caminhos como os da NF-e e do CT-e (`Documento 1 do descarregamento 1, Chave de acesso`).
  
  O simulador confere F45 (649), F45a (520), F46 (655, MDF-e referenciado que ele não autorizou), F48 (657, cancelado) e F49 (658, modal que não é o rodoviário). Um teste que referenciava uma chave inventada e esperava 100 passa a receber 655.
- 5961eaf: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6) sob as regras da NFC-e que a NT 2026.002 v1.11 estende a ela (homologação desde 01/07/2026, produção desde 03/08/2026). O `montarNfe` passa a recusar na entrada, com o caminho do campo, `origem: 'entrada'` e a rejeição na mensagem, o que antes só a SEFAZ recusava: `dhSaiEnt` (B10-10, 705), `tpNF` 0 (B11-10, 706), `idDest` diferente de 1 (B11a-10, 707), `finNFe` diferente de 1 (B25-20, 715), `indFinal` 0 (B25a-10, 716), `indPres` fora de 1, 4 e 5 (B25b-20, 717), nota referenciada (BA01-10, 708), `emitente.IEST` (C18-10, 718), destinatário ausente na entrega a domicílio (E01-20, 787), os grupos de item, transporte, cobrança, compra e cana que a NFC-e não tem, e duas regras novas para a NFC-e e a Tipo 2: local de retirada (F01-10, 669) e item fora do total, `indTot` 0 (I17b-10, 774).
  
  Os padrões mudam na Tipo 2: sem `indPres`, sai 1 (era 9, que a SEFAZ recusa com 717); sem `idDest`, sai 1 mesmo com o consumidor em outra UF (era 2, recusado com 707). Em homologação, a descrição do primeiro item da Tipo 2 é a literal da I04-10, como na NFC-e. O local de entrega (G01-10, 670) não é conferido: a NT o marca como implementação futura. A mensagem das regras da NFC-e na Tipo 2 começa por "NF-e com DANFE Simplificado Tipo 2" em vez de "NFC-e".
  
  O simulador recusa a NF-e Tipo 2 com 706, 707, 715, 716 e 717, como a NFC-e.
- d878b71: O simulador segue a NT 2026.007 v1.10 para a NF-e sem IE do emitente (contribuinte exclusivo do IBS/CBS): a C17-10 foi excluída e a 229 deixa de sair. A NF-e sem IE é autorizada quando o simulador faz o papel da SVRS, decidido pela UF configurada nos dados de endpoints do `@sinete/transport`, inclusive de outra UF (sem 410 no lote nem 226 na B02-10), e a consulta e os eventos do emitente dela respondem ali (a P08-10 deixa de recusar com 250 o `cOrgao` da UF da chave); a exceção vale só no endpoint normal da SVRS, e a NF-e sem IE em contingência pela SVC recebe 166; fora da SVRS ela é recusada com 166 (C17-11). A NFC-e sem IE é recusada com 156 (C17-42) até o fim de 2032, como no montador: só quando a data local do `dhEmi` e o instante do recebimento caem antes de 2033. A IE zerada passa de 229 para 209.

### Patch Changes

- Updated dependencies [cab3b84]
  - @sinete/rejeicoes@0.4.1

## 0.3.0

### Minor Changes

- 2b724ae: MDF-e do modal aéreo. `DadosMdfe` passa a ser a união `DadosMdfeRodoviario | DadosMdfeAereo` (com `CamposMdfe` para os campos comuns): quem passa `rodoviario` continua compilando, mas quem lê `dados.rodoviario` de um `DadosMdfe` precisa estreitar para `DadosMdfeRodoviario`. O grupo `aereo` (nac, matr, nVoo, cAerEmb, cAerDes, dVoo) monta `modal` 2, e o CT-e ganha `entregaParcial` (corte de voo, `infEntregaParcial`). As regras do Anexo I que só valem no rodoviário (percurso F90, seguro F91 a F93, produto predominante F54/F55 e as do veículo) deixam de valer no aéreo; F23 (705) recusa o carregamento posterior fora do rodoviário e F34 (702) a entrega parcial fora do aéreo. Entrada sem modal ou com dois vira ocorrência (`campo_obrigatorio` em `rodoviario`, `combinacao_invalida` em `aereo`), não exceção. `rotuloDoCaminho` ganha os rótulos do aéreo, e `infMDFe.infModal` sozinho passa de "Transporte rodoviário" para "Modal".
  
  No `@sinete/sefaz-sim`, a recepção do MDF-e aplica F23 (705) e F34 (702).
- 61b48f6: MDF-e do modal aquaviário, o último dos quatro. `DadosMdfe` ganha o caso `DadosMdfeAquaviario`, com o grupo `aquaviario` (irin, tpEmb, cEmbar, xEmbar, nViag, cPrtEmb, cPrtDest, prtTrans, tpNav, `terminaisCarregamento` e `terminaisDescarregamento` até 5, `comboio` até 30, `unidadesCargaVazias`, `unidadesTransporteVazias` e o `MMSI` opcional da NT 2025.001), que monta `modal` 3. Como nos outros modais, as regras do rodoviário não se aplicam, F23 (705) e F34 (702) seguem o modal. Lista acima do limite do leiaute é `campo_invalido` no grupo. O MDF-e transportado (`infMDFeTransp`, F43 a F49) fica para a #57. `rotuloDoCaminho` ganha os rótulos de terminais, comboio e unidades vazias.
  
  No `@sinete/sefaz-sim`, a recepção do MDF-e aplica F43 (647) e F44 (648) ao MDF-e transportado (`infMDFeTransp`).
- adb6148: Tabela de CFOP do Portal da NF-e no `@sinete/validators` (`indicadoresCfop`, `TABELA_CFOP`; IT 2023.002 v2.10). Com ela, o `montarNfe` confere antes de assinar o CFOP de devolução fora da devolução (I08-144, rejeição 328) e o CST com destinatário não contribuinte (N12-70, rejeição 508, com as exceções da NT 2023.001 e da NT 2023.003), e o `@sinete/sefaz-sim` recusa os dois casos com o mesmo código.
- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.

### Patch Changes

- Updated dependencies [4ba29b8]
- Updated dependencies [adb6148]
- Updated dependencies [cc09d66]
- Updated dependencies [e6c8f28]
- Updated dependencies [eb06ce6]
- Updated dependencies [dec66f5]
- Updated dependencies [30d6381]
  - @sinete/cert@0.2.2
  - @sinete/validators@0.3.0
  - @sinete/rejeicoes@0.4.0
  - @sinete/schemas@0.3.0
  - @sinete/transport@0.3.0

## 0.2.1

### Patch Changes

- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [395f19c]
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/rejeicoes@0.3.0
  - @sinete/core@0.3.0
  - @sinete/cert@0.2.1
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

### Patch Changes

- Updated dependencies [4a3d258]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [d824983]
  - @sinete/validators@0.2.0
  - @sinete/cert@0.2.0
  - @sinete/core@0.2.0
  - @sinete/transport@0.2.0
  - @sinete/schemas@0.2.0
  - @sinete/rejeicoes@0.2.0

## 0.1.0

### Minor Changes

- 515861a: Protocolo sem `digVal` (opcional no leiaute) deixa de prender a gravação. A denegação (110, 301, 302, 303) é decisão sobre a chave: na resposta do envio e na consulta, o emissor devolve `denegado`, definitivo, mesmo sem `digVal`, com `conteudo` (`confere`, `sem-digval` ou `difere`), os bytes gravados em `xml` e o `proc` só quando o `digVal` confere (`proc` passa a ser opcional no `DesfechoDenegado`). A autorização sem `digVal` nem na consulta vira `divergente` com `conteudo: 'sem-digval'`, com os bytes mantidos e alerta na primeira retomada, em vez de `pendente` para sempre; o mesmo vale para o MDF-e. No `@sinete/nfe` e no `@sinete/mdfe`, o `resolverEnvioSemResposta` ganha a ação `sem-prova` e, na NF-e, conclui a denegação com qualquer conteúdo, dizendo qual em `conteudo`. O `@sinete/sefaz-sim` ganha `setProtocoloSemDigVal` para reproduzir o caso.
- 515861a: A API de geração do DANFSe do ADN, suspensa em 03/08/2026 (NT SE/CGNFS-e 008/2026), sai dos dados e do simulador. Mudança de API: `NfseApi` do `@sinete/transport` não tem mais `'danfse'`, e o `nfseEndpoint` não resolve mais essa base; no `@sinete/sefaz-sim`, `NFSE_SIM_PREFIXOS` perde a chave `danfse`, `NfseRota` perde a rota `'danfse'` e o `GET /danfse/{chave}` passa a responder 404. O DANFSe v2 sai do XML da NFS-e pelo `@sinete/da/nfse`.
- 515861a: Ativação da SVC por UF (NT 2013.007 v1.03): `setAtivacaoSvc(ativacao, uf?)` com `ativa` (107 no status da SVC), `desativando` até uma hora (113, com a data e a hora no `xMotivo`, e a autorização ainda aceita) ou `inativa` (114 no status e na autorização, regras C03.2, GB02.2 e K05.1). Com a SVC desligada, o simulador responde 114 em vez de HTTP 503, e o retorno e a consulta da SVC continuam atendendo. `setContingencia` segue ligando a UF em 108 com a SVC ativada, e desfaz o ajuste por UF.
- 515861a: Primeira versão do @sinete/sefaz-sim: SEFAZ simulada com estado e relógio injetado para testes. Atende os web services da NF-e 4.00 com os nomes reais dos WSDL (status, autorização síncrona e assíncrona com recibo, consulta de recibo e de protocolo, eventos de cancelamento, cancelamento por substituição, CC-e e manifestação no AN, inutilização, consulta cadastro e distribuição de DF-e com docZip), valida na ordem da SEFAZ (schema oficial, assinatura, certificado do transmissor e regras de negócio plugáveis com a origem no MOC 7.0), gera protocolos e recibos determinísticos, simula paralisação, contingência SVC, atraso, queda e falta de resposta depois de processar, e roda em processo (`simTransport`) ou como servidor HTTPS com mTLS (`startSefazSimServer`). Traz certificados sintéticos (AC, e-CNPJ, e-CPF e servidor) gerados na hora.
- 515861a: Novo `redirectToSim(transport, baseUrl)`: envolve um `Transport` e manda ao simulador os pedidos que um cliente de documento resolveu pelos dados de endpoints (NF-e e NFC-e), trocando só a URL pelo caminho do autorizador simulado (`simAutorizadorOf`), e recusa pedido sem endpoint. O 110112 passa a ser validado pelo e110112 oficial (só `tpAutor` 1; outro autor é 493), e a inutilização ganha a regra I02a da NT 2018.001 (266 para série 910 a 969).
- 515861a: MDF-e 3.00b no simulador: `MDFeStatusServico`, `MDFeRecepcaoSinc` (área de dados em GZip e Base64), `MDFeConsulta`, `MDFeConsNaoEnc` e `MDFeRecepcaoEvento` (cancelamento, encerramento, inclusão de condutor, inclusão de DF-e e pagamento da operação), com estado próprio e as regras do MOC do MDF-e: duplicidade (204 e 539), não encerrados (611, 686, 462, 662), prazo de cancelamento, encerramento e cancelamento que mudam a situação, contingência off-line e emissão normal atrasada (228), QR Code e as regras J e K dos eventos. Novas opções `prazoCancelamentoMdfeHoras`, `tamanhoMaximoMdfe` e `regrasMdfeDesligadas`, `setParalisacaoMdfe`, `inspect.mdfe`, `MDFE_SERVICES`; o `redirectToSim` passa a aceitar os pedidos do MDF-e. Também as regras da NT 2024.001 (518, 519, 523 e o encerramento pelo transportador terceiro, J09 e K11), com a área de dados compactada lida aos pedaços e recusada com 214 ao passar do limite.
- 515861a: Autorização da NFC-e (modelo 65): regras da identificação (706, 709, 710, 711, 715 a 717), do QR Code (393, 394, 396 a 398, 444, 445, 474, 583, com a assinatura da versão 3 off-line conferida), lote de uma NFC-e só (126) e rejeição 781 no lugar da denegação.
- 515861a: A consulta de eventos da NFS-e simulada segue a Sefin real (produção restrita, 28/09/2026): 405 em `GET /sefin/nfse/{chave}/eventos`, 404 com página HTML em `.../eventos/{tipo}`, 200 em `.../eventos/{tipo}/{seq}` com `eventos[]` (`chaveAcesso`, `tipoEvento`, `numeroPedidoRegistroEvento`, `dataHoraRecebimento`, `arquivoXml` em base64 do gzip em base64) e 404 com `{}` sem o evento. `EventoNfseRegistro` ganha `recebidoEm`.
- 515861a: NFS-e Nacional simulada (`createNfseSim`): Sefin e ADN com estado e relógio injetado, atendidos pelo `simTransport` em processo e pelo novo `startSimServer` genérico em HTTPS com mTLS. `redirectNfseToSim` troca a base de cada API pelo simulador.
  
  - **Recepção.** Na ordem do Anexo I: certificado do canal, base64, gzip, declaração UTF-8, prefixo de namespace e schema do leiaute vigente, depois a assinatura (E0714 a E0718).
  - **Regras de negócio como dado** (`NFSE_REGRAS_PADRAO`), com a fonte na planilha: E0006, E0015, E0037, E0038, E1270, E0014, E0042, E0046, E0312, E0617 e, nos eventos, E1845, E1831, E0840 e E0822.
  - **NFS-e gerada.** Traz a DPS embutida byte a byte e a assinatura da Sefin simulada.
  - **Substituição.** Registra o e105102 na NFS-e substituída.
  - **Outras rotas.** Cancelamento e análise fiscal, consultas, parametrização municipal e um DANFSe de teste.
  - **Falhas injetáveis por rota.**
- 515861a: Novo `syntheticPfx(certificado, senha, { chain })`: o PFX de um certificado sintético (PBE com 3DES, a AC como intermediária), para testar quem recebe o certificado como arquivo e senha, como os emissores do `@sinete/emissor`. O node-forge entra como dependência, o mesmo leitor do `@sinete/cert`.

### Patch Changes

- 515861a: A consulta cadastro do MT no simulador segue o MT de verdade: exige `nfeDadosMsg` dentro de `consultaCadastro` e responde com `consultaCadastroResult` dentro de `nfeResultMsg`. As outras UFs aceitam as duas formas e respondem na forma recebida.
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
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
  - @sinete/rejeicoes@0.1.0
  - @sinete/schemas@0.1.0
  - @sinete/validators@0.1.0
