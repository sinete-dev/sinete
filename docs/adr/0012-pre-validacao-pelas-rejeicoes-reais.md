# ADR 0012: pré-validação guiada pelas rejeições reais e barreira da recusa repetida

- Status: aceito
- Data: 28/set/2026
- Complementa o [ADR 0010](0010-fronteira-emissor.md) (o que vai para o `@sinete/emissor`) e o [ADR 0011](0011-origem-e-rotulo-das-ocorrencias.md) (`origem` das ocorrências).

## Contexto

As rejeições reais de um integrador em produção, em 180 dias, dão a lista do que chega à SEFAZ e volta: 38 códigos distintos (37 da NF-e e um do MDF-e), com a contagem de cada um. O mais frequente, com folga, é o 656 (consumo indevido) no envio: o integrador reenviava a mesma nota rejeitada repetidas vezes, e a SEFAZ passou a bloquear o emitente. Os seguintes são o 203 (emissor não habilitado), no envio e nos eventos, e o 266 (série fora da faixa).

Para cada código há três respostas possíveis, e só uma delas é recusar antes de enviar:

- **(a) pré-validável**: a regra do MOC ou da NT decide só com o documento (e, no máximo, o certificado). O sinete confere antes de assinar e devolve a ocorrência com o caminho da entrada.
- **(b) depende da SEFAZ**: cadastro (emitente habilitado, IE ativa no CCC), estado de outros documentos (CT-e ou MDF-e vinculado, manifestação do destinatário) ou configuração da UF (regra facultativa, lista de UF que muda por versão da NT, tabela externa). Não dá para decidir antes; o que dá é a dica do catálogo (`@sinete/rejeicoes`) clara e com a fonte.
- **(c) serviço**: a recusa não é da nota (serviço paralisado, consumo indevido). O que importa é o comportamento do emissor.

## Critério da pré-validação

Recusar localmente uma nota que a SEFAZ aceitaria é pior que a rejeição: a pessoa fica sem emitir por um defeito do sinete. Então só entra em (a) a regra que cumpre as quatro condições:

1. aplicação obrigatória (`Obrig.`) no documento vigente, sem "a critério da UF" nem "implementação opcional";
2. o resultado sai só do documento, sem cadastro, sem tabela do Portal (CFOP, NCM) e sem lista de UF que a própria NT diz ser configuração de cada uma;
3. toda exceção da regra é decidível com o documento; a que não é faz a conferência não recusar, em vez de recusar;
4. quando o MOC é ambíguo (em que fuso a SEFAZ compara "a data de emissão"), a conferência recusa só o que é recusado em todas as leituras.

Regra sem fonte localizada no MOC 7.0 e nas NT vigentes não é pré-validada.

## Tabela

Fontes: MOC 7.0 Anexo I e Visão Geral, NT 2018.001 v1.10, NT 2019.001 v1.70, NT 2023.001 v1.60, NT 2023.003 v1.40, NT 2024.003 v1.10, NT 2025.001 v1.03, NT 2026.001 v1.02b (Portal da NF-e, coletadas em 28/09/2026), MOC MDF-e 3.00b. "Já coberto" é conferência que o sinete fazia antes deste ADR.

| cStat | Regra | Fonte | Classe | O que foi feito |
|---|---|---|---|---|
| 656 | mesma NF-e com mais de 30 rejeições iguais: bloqueio de até 1 hora do emitente em todas as requisições; limites parametrizáveis pela UF | Anexo I, item 4.3.1 (NT 2018.002) | c | barreira da recusa repetida no emissor (abaixo); dica revista |
| 203 | emitente não habilitado a emitir NF-e no cadastro da UF | Anexo I, RV 1C17-34 | b | dica nova: regularizar o credenciamento antes de reenviar |
| 266 | série não permitida no serviço: na inutilização, série 910 a 969; no EPEC, série fora de 0 a 889 e 920 a 969 | Visão Geral, RV I02a e P12-32 (NT 2018.001) | a | já coberto na inutilização (`inutilizacao_serie_cpf`); a série da emissão agora é conferida (503/244); dica nova |
| 217 | NF-e não consta na base da SEFAZ (consulta, eventos) | Visão Geral, RV J03 e H142 | b | já coberto no envio (o emissor reenvia os mesmos bytes quando a consulta diz 217); dica existente |
| 690 | cancelamento de NF-e com CT-e ou MDF-e autorizado | Visão Geral, RV 4P15-18 | b | dica nova |
| 502 | Id difere da chave formada pelos campos | Anexo I, RV A03-10 | a | já coberto: a chave é montada dos mesmos campos do XML; dica nova |
| 836 | animal vivo sem GTA, fora dos CFOP dispensados, nas UF e NCM da tabela 4.1; facultativa | NT 2024.003 v1.10, RV ZF05-10 | b | código entrou no catálogo (`adicionais`); dica nova |
| 108 | serviço paralisado momentaneamente | Anexo I, regra B03 | c | recusa descartada sem entrar na barreira da recusa repetida; dica nova |
| 617 | chave do evento ou da consulta com CNPJ/CPF zerado ou DV inválido | Visão Geral, RV P12-26 e J02e | a | já coberto: o cliente valida a chave (`parseChaveAcesso`) antes do pedido; dica nova |
| 781 | emitente não habilitado a emitir NFC-e | Anexo I, RV 1C17-38 | b | dica nova |
| 503 | emitente CNPJ com série fora de 0 a 909 | Anexo I, RV C02-30; NT 2026.001 v1.02b | a | novo: série de 0 a 889 para emitente CNPJ (`serie_invalida`) |
| 253 | DV da chave inválido | Anexo I, RV B23-10 | a | já coberto: DV calculado na montagem; dica nova |
| 210 | IE do destinatário inválida para a UF | Anexo I, RV E17-50 | a | já coberto (`parseIe`); dica existente |
| 230 | IE do emitente não cadastrada | Anexo I, RV 1C17-10 | b | dica existente |
| 232 | destinatário CNPJ sem IE, com IE ativa e obrigatória no CCC | Anexo I, RV 5E17-50 (NT 2019.001) | b | dica existente |
| 529 | CST 50 ou 51 com destinatário isento (indIEDest 2) | Anexo I, RV N12-80 | a | novo: `combinacao_invalida` no CST do item, fora das exceções 1 e 3; o CST 51 interno passa com destinatário CNPJ ou CPF (revisão abaixo) |
| 997 | emissão monitorada pela SEFAZ de MG | sem fonte no MOC nem nas NT | b | nada: sem fonte oficial, fica fora do catálogo |
| 972 | responsável técnico obrigatório na UF | Anexo I, RV ZD01-10 (NT 2018.005) | a | já coberto (`resp_tec_obrigatorio`, por UF em `resp-tec.json`); dica nova |
| 934 | ICMS desonerado e motivo exigidos pela UF | Anexo I, RV N12-90 e I05f-30; facultativa por UF e CST | b | dica nova |
| 282 | certificado sem CNPJ nem CPF nas extensões ICP-Brasil | Anexo I, regra A07 | a | novo, em parte: o emissor da NF-e recusa (`ConfigError`) o certificado em que não se acha CNPJ nem CPF; o certificado com o documento só no CN continua indo à SEFAZ |
| 900 | duplicata sem vencimento ou vencendo antes da emissão | Anexo I, RV Y09-20 | b | dica existente; a conferência local foi retirada, com a da Y09-30 (850) (revisão abaixo) |
| 306 | IE do destinatário não ativa no CCC | Anexo I, RV 5E17-46 | b | dica nova |
| 853 | parcela única vencendo na data de emissão | NT 2025.001 v1.03, RV Y09-40 (produção desde 01/09/2025) | a | novo; código entrou no catálogo (`adicionais`) |
| 114 | SVC não ativada para a UF, ou desabilitada pela SEFAZ de origem | NT 2013.007 v1.03 (SVC), item 04.1 (C03.2, GB02.2) e item 04.7 (K05.1); fora do MOC 7.0 (revisto em 28/09) | c | no catálogo do `@sinete/rejeicoes` desde 22/12/2026 (`adicionais`); a contingência automática só entra na SVC com 107 no status dela e sai com 114, e a recusa 114 é transitória para a barreira (ADR 0013, Revisão) |
| 213 | CNPJ-base do emitente difere do CNPJ-base do certificado | Anexo I, RV F03 | a | novo: `conferirEmitenteDoCertificado` no `@sinete/nfe`, chamado pelo emissor (e a F03A, 227, junto) |
| 528 | vICMS difere de vBC vezes pICMS | Anexo I, RV N17-20; facultativa | b | dica existente |
| 805 | destinatário isento em UF que não aceita isento | NT 2025.001 v1.03, RV E16a-30 e E16a-35 | b | dica nova; a lista de UF mudou três vezes entre as versões 1.01 e 1.03 e a NT a chama de configuração da UF |
| 508 | CST fora de 00, 20, 40, 41, 60 e 61 com não contribuinte | Anexo I, RV N12-70; NT 2023.001 v1.60 e NT 2023.003 v1.40 | a | dica nova; em 06/10/2026, com a Tabela CFOP versionada, virou conferência (seção abaixo) |
| 328 | CFOP de devolução em nota que não é de devolução | Anexo I, RV I08-144; NT 2025.002 v1.52 | a | dica nova; em 06/10/2026, com a Tabela CFOP versionada, virou conferência (seção abaixo) |
| 574 | autor do evento difere do emitente da chave | Visão Geral, RV P12-44 | a | novo: o cliente recusa o autor explícito de cancelamento, cancelamento por substituição e CC-e (`autor_difere_do_emitente`) |
| 244 | emissão pelo contribuinte com série fora de 0 a 889 e 920 a 969 | Anexo I, RV B26-10; NT 2026.001 v1.02b | a | novo, com o 503 |
| 209 | IE do emitente inválida para a UF | Anexo I, RV C17-20 | a | já coberto (`parseIe`); dica existente |
| 624 | IE do destinatário não vinculada ao CPF no CCC | Anexo I, RV 5E17-30 | b | dica nova |
| 402 | XML fora de UTF-8 | Anexo I, regra D03 | a | já coberto: o XML sai em UTF-8 da montagem ao transporte; dica nova |
| 519 | CFOP de saída em nota de entrada | Anexo I, RV I08-20; facultativa | b | dica nova |
| 481 | CRT diverge do cadastro | Anexo I, RV 7C21-10 | b | dica nova |
| 221 | cancelamento depois da Confirmação da Operação | Visão Geral, RV 4P15-14 | b | dica nova |
| 611 (MDF-e) | MDF-e não encerrado para a placa, o tipo de emitente e a UF de descarregamento | MOC MDF-e 3.00b Anexo I, RV F85 | b | dica existente |

Total: 15 em (a), 7 delas novas (503, 244, 529, 853, 213, 574, 282) e 8 já cobertas (266, 502, 253, 617, 209, 210, 972, 402); 20 em (b); 3 em (c) (656, 108, 114).

A faixa de série do emitente CNPJ considera a NT 2026.001 (PAA, produção em 05/10/2026): ela abre 980 a 989 na C02-30, mas mantém a B26-10 para a emissão pelo contribuinte e reserva 970 a 979 ao provedor. Juntas, as duas regras deixam 0 a 889 antes e depois da NT, e a conferência não muda na virada.

## Revisão pelas notas autorizadas (28/09/2026)

Antes de o integrador atualizar a versão, as regras novas foram aplicadas às NF-e autorizadas dele (cStat 100 e 150) e à paridade de 1.500 notas. Duas recusariam nota que a SEFAZ autorizou depois de setembro de 2025:

- **N12-80, CST 51 interno com destinatário CPF isento:** autorizado em produção por uma UF. A exceção 3 fala em destinatário CNPJ, mas deixa a aplicação a critério da UF; a conferência passa a liberar o CST 51 em qualquer operação interna, seja qual for o documento do destinatário.
- **Y09-20, parcela única vencendo dois meses antes da emissão:** autorizada em produção por outra UF em 2026. A aplicação da Y09-20 depende da UF, e a Y09-30 (850), do mesmo bloco e sem rejeição real na amostra, vai junto: as duas saem da conferência local e ficam para a SEFAZ.

As demais regras novas não recusariam nenhuma nota autorizada da amostra: série de emitente CNPJ fora de 0 a 889, Y09-40 depois da vigência, emitente diferente do certificado e autor de evento diferente do emitente da chave.

## Destinatário, grupo E (28/09/2026)

Em produção, uma NF-e com `indIEDest` 1 e sem IE voltou 232. O 232 é a regra do cadastro (5E17-50: destinatário CNPJ sem IE, com IE ativa e obrigatória no CCC); a regra do documento para o mesmo caso é a E17-20 (728: `indIEDest` 1 sem IE), e a UF que avalia o cadastro primeiro devolve o 232. A E17-20 o montador já conferia desde a primeira versão, com a citação errada (E17-10): montada pelo `buildNfe` desta versão, a nota seria recusada antes de assinar, com o caminho `destinatario.IE`. O lote revisou o grupo E inteiro do MOC 7.0 Anexo I pelo mesmo critério. As regras só da NFC-e (E01-20, E02-20, E05-20, E16a-10, E18-10) já eram conferidas pelo montador da NFC-e e ficam onde estão.

| Regra | cStat | Modelo | O que confere | Decisão |
|---|---|---|---|---|
| E01-10 | 719 | 55 | NF-e sem destinatário | já coberto |
| E02-10, E03-10 | 208, 237 | 55/65 | CNPJ e CPF com dígito inválido | já coberto (`parseCnpj`, `parseCpf`) |
| E03a-10 | 720 | 55 | exterior (`idDest` 3) sem `idEstrangeiro` | **entrou** |
| E03a-20 | 721 | 55 | `idEstrangeiro` fora do exterior sem consumidor final | **entrou** |
| E03a-30 | 925 | 55/65 | `idEstrangeiro` com IE | **entrou** |
| E03a-60 | 372 | 55/65 | `idEstrangeiro` com caractere fora de algarismos, letras e `:.+-/()` | **entrou** |
| E04-10 | 724 | 55 | NF-e sem o nome do destinatário, em produção | **entrou** (em homologação o montador põe o literal da E04-20) |
| E04-20 | 598 | 55/65 | nome em homologação | já coberto: o montador põe o literal |
| E05-10 | 726 | 55 | NF-e sem o endereço do destinatário | **entrou** |
| E10-10 | 274 | 55/65 | município inexistente | fora: depende da tabela de municípios do IBGE, que o repositório não tem |
| E10-20 | 275 | 55/65 | município de outra UF (as duas primeiras posições do código) | **entrou** |
| E10-30, E12-10 | 509, 727 | 55 | exterior com município 9999999 e UF EX | já coberto: o montador preenche |
| E12-30, E12-50 | 772 | 55 | interestadual com o destinatário na UF do emitente | **entrou**, com as exceções da regra (outro CNPJ, `UFCons` do combustível, UFs de entrega e retirada) |
| E12-40, E12-60 | 773 | 55 | interna com o destinatário em outra UF, sem consumidor final | **entrou**, com as exceções (`UFCons`, entrega e retirada) |
| E14-04 | 377 | 55/65 | país inexistente | fora: depende da tabela de países do BACEN |
| E14-10, E14-20 | 510, 511 | 55, 55/65 | país Brasil no exterior e estrangeiro fora dele | fora: facultativas |
| E14-30 | 926 | 55/65 | exterior com o país Brasil (1058, com ou sem zeros) | **entrou** |
| E16a-20 | 790 | 55 | exterior com destinatário contribuinte | **entrou** |
| E16a-30, E16a-35 | 805 | 55 | isento em UF que não aceita | fora (já na tabela acima): a lista de UFs é configuração de cada uma |
| E16a-40 | 696 | 55 | saída para não contribuinte sem consumidor final | **entrou** |
| E17-10 | 729 | 65 | NFC-e para o exterior com IE | fora: a NFC-e já é recusada antes pela B11a-10 (707, só operação interna) |
| E17-20 | 728 | 55 | contribuinte sem IE | já coberto; citação corrigida (era "E17-10") |
| E17-30 | 791 | 55 | isento com IE | já coberto; citação corrigida (era "E16a, nota 3") |
| E17-40 | 792 | 55 | exterior com IE | **entrou** |
| E17-50 | 210 | 55 | IE inválida para a UF | já coberto (`parseIe`) |
| E18-20 | 235 | 55 | ISUF com dígito inválido | fora: o MOC não traz o algoritmo, e sem fonte não se implementa |
| E18-30 | 251 | 55 | ISUF fora da área incentivada (AC, AM, RO, RR; no AP, Macapá e Santana) | **entrou**, com a área em `data/suframa.json` |
| 5E17-12 | 300 | 55 | IE com `indIEDest` 9 e tipo diferente de não contribuinte no CCC | fora: depende do cadastro e está como "implementação futura" (NT 2025.001 v1.03). IE com `indIEDest` 9 passa: há IE de não contribuinte |
| 5E17-10 a 5E17-80 | 232, 233, 234, 302, 303, 305, 306, 623, 624 | 55 | cadastro do destinatário no CCC | fora: dependem do cadastro; dicas revistas (232) ou existentes |

Todas as ocorrências novas vão no caminho da entrada (`destinatario...`, `idDest`, `indFinal`) com `origem: 'entrada'`, e cada código tem dica curada no `@sinete/rejeicoes`. As regras de idDest (E12) só recusam o `idDest` informado: o calculado pelo montador sai das UFs e nunca as contraria. Duas regras novas pegaram exemplos do próprio repositório: a E12-30 (um teste com destinatário de SP e `idDest` 2 explícito, corrigido para o RJ) e a E05-10 (o tutorial, as fixtures da smoke do `@sinete/nfe` e do `@sinete/emissor` e um teste do emissor montavam NF-e com destinatário sem endereço, que a SEFAZ recusaria com 726; ganharam o endereço).

Antes de fechar, as regras foram aplicadas às 3.615 NF-e autorizadas do corpus local (as próprias do integrador e a paridade), todas modelo 55: nenhuma seria recusada. O controle negativo (trocar o `idDest` de cada nota) faz a E12-30 a E12-60 dispararem em 3.435 delas, então a conferência roda sobre esse corpus. O corpus não tem destinatário no exterior, com ISUF nem NFC-e com destinatário: as regras E03a, E14-30, E16a-20, E17-40 e E18-30 se apoiam só no texto do MOC. A E12-30 recusa também o destinatário com CPF na UF do emitente com `idDest` 2 (o CPF difere do CNPJ do emitente em qualquer leitura da regra).

## Contribuinte exclusivo do IBS/CBS (06/10/2026)

A NT 2026.007 v1.10 (produção em 03/11/2026) cria a NF-e sem IE do emitente, autorizada só na SVRS, e 30 rejeições novas (156 a 188, que entraram no catálogo do `@sinete/rejeicoes` pela leitura das regras da NT). O roteamento (166 e 188) é do cliente da NF-e. Pelo critério acima:

| Regra | Rejeição | Classe | O que foi feito |
|---|---|---|---|
| C17-42: NFC-e sem IE, até o fim de 2032 | 156 | a | novo: `campo_obrigatorio` em `emitente.IE`; recusa só quando a data da emissão e a do fato gerador, no fuso local, em Brasília e em UTC, caem todas antes de 2033 |
| C17-43: NF-e sem IE e sem CNPJ do emitente | 157 | a | novo: `campo_obrigatorio` em `emitente.CNPJ` |
| C18-50: NF-e sem IE com IEST | 158 | a | novo: `combinacao_invalida` em `emitente.IEST` |
| N01-10: ICMS ou ICMSUFDest no item da NF-e sem IE, fora da devolução e do tpNFCredito 03 | 161 | a | novo: `grupo_vedado` em `itens[n].impostos.icms` ou `icmsUfDest`; a v1.12 (23/12/2026) libera o ICMS na importação (CFOP iniciado por 3), e a montagem segue a data de cada ambiente: 11/01/2027 em homologação e 18/01/2027 em produção |
| UB12-11: item sem IBSCBS na NF-e sem IE | 162 | a | novo: `campo_obrigatorio` em `itens[n].impostos.ibsCbs` para o item sem o grupo pronto e sem a classificação (o item classificado cujo cálculo falhou fica só com a ocorrência da calculadora, de montagem); a falta de ICMS e ISSQN, que a exceção 2 da B25-90 libera nessa nota, deixa de ser ocorrência |
| I08-191: CFOP fora da tabela do Portal (coluna indExcIBSCBS) | 159 | b | fora: depende da tabela de CFOP |
| 1C17-02, 1C17-04 | 163, 164 | b | fora: CCC |
| 5AF15, 5AF17, 5BG15, 5BG17 (locais de retirada e entrega) | 165, 167 a 169, 171, 173, 175 a 177 | b | fora: CCC |
| 12C02, 12C21, 12E02, 12F02, 12G02, 1P10-30, 1P10-32 | 170, 178 a 187 | b | fora: LCC-RFB |

As regras da NT de aplicação "exclusiva da SVRS" (157, 158, 161, 162) entram mesmo assim: a NF-e sem IE só é autorizada na SVRS (C17-11), então não há autorizador em que a nota recusada aqui passaria.

## Tabela CFOP: 328 e 508 (06/10/2026)

A Tabela de CFOP do Portal da NF-e (Documentos, Diversos; IT 2023.002 v2.10, publicada em 04/09/2026) entrou como dado no `@sinete/validators` (`indicadoresCfop`, `TABELA_CFOP`), gerada por `tools/cfop-data` da planilha oficial com o sha256 conferido. Com ela, duas regras da tabela acima passam a ser conferidas no `montarNfe` do modelo 55, com `combinacao_invalida` no caminho da entrada, e no `@sinete/sefaz-sim`:

- **I08-144 (328):** CFOP com `indDevol` em nota com `finNFe` diferente de 2 e 4, menos a nota de crédito 03, 04 e 06 (exceção da NT 2025.002 v1.52), em `itens[n].produto.CFOP`.
- **N12-70 (508):** destinatário não contribuinte (`indIEDest` 9) com CST fora de 00, 20, 40, 41, 60 e 61, em `itens[n].impostos.icms.CST`. O texto vigente é o da NT 2023.001 v1.60 e da NT 2023.003 v1.40, com nove exceções e uma observação do CE; todas ficam de fora: entrada, veículo novo em algum item, CST 50 e 51 na devolução, CST 50 com CFOP de retorno ou remessa (`indRetor`, `indRemes`) ou 5949 e 6949, CST 30 interestadual com combustível derivado de petróleo ou com energia elétrica (NCM 27160000), CST 51 com 5123, 5922, 6123 e 6922, e as de critério da UF (CST 10 e 02 internos, CST 90 com 5403 e 5405 no CE). A exceção 7 tem duas redações: a NT 2023.001 libera o CST 51 em qualquer operação interna, a NT 2023.003 só no retorno de depósito (5906 e 5907); pelo critério 4, a conferência não recusa o CST 51 interno. O CSOSN fica fora, porque a regra fala só do CST.

CFOP fora da tabela versionada nunca é recusado: não é devolução para a 328 e, com o CST 50, não se sabe se é retorno ou remessa. Os testes de grupos do ICMS do `@sinete/nfe` montavam CST 10, 30, 50, 70 e 90 para o consumidor final não contribuinte, que a SEFAZ recusaria com 508; passaram a usar um destinatário contribuinte.

## Tipo da nota de crédito e de débito (23/12/2026)

A leitura da NT 2025.002 v1.61 regra por regra, sem esperar a rejeição aparecer num integrador, mostrou que o `montarNfe` aceitava a nota de crédito e a de débito com o tipo errado. As seis regras abaixo cumprem as quatro condições do critério, são só do modelo 55 e moram em `packages/nfe/src/build/finalidade.ts`:

- crédito informa o tipo (B25.2-20, 1164); débito é de saída (B25-120, 1162) e informa o tipo (B25.1-20, 1009);
- `tpNFCredito` só no crédito (B25.2-10, 1163) e `tpNFDebito` só no débito (B25.1-10, 1139);
- crédito 02 só a partir de 2029 (B25.2-30, 1145). O ano é lido em UTC, o primeiro fuso a chegar a 2029.

A I08-144 (328) ganhou na v1.60 a exceção 2, da nota de débito 09, que a conferência de 06/10 não tinha: ela recusava uma nota válida.

A B25-110 (1161, crédito é de entrada) cumpre o critério e ainda não é conferida: entra em outra mudança.

## Grupos do item contra a finalidade (23/12/2026)

Da mesma leitura, quatro regras em `packages/nfe/src/build/grupos.ts`:

- **B25-90 (1002):** item sem ICMS e sem ISSQN. O montador já recusava o item sem nenhum imposto, e deixava passar o que só tinha IBS e CBS. Ficam de fora a nota de crédito, a de débito, o recebimento do pagamento por ente público (`tpOperGov` 2) e a NF-e sem IE (NT 2026.007).
- **UA01-10 (354):** `impostoDevol` fora da devolução, com as exceções da nota de crédito 03, 04 e 06 e da de débito 07 e 09. A complementar não é recusada: a regra não diz como trata o complemento de uma devolução.
- **NB01-10 e NB01-20 (1280):** ICMS previsto fora da nota de débito 06 e do recebimento antes do fornecimento (`tpOperGov` 4).
- **NB01-30 (1281):** a falta do ICMS previsto nesses dois casos, em produção a partir de 01/03/2027. A data está em `data/reforma.json`.

A B25-80 (1001, nota só de IBS e CBS com outro tributo) e a LA01-30 (1106, combustível sem o grupo `comb`) cumprem o critério e ainda não são conferidas: entram em outra mudança.

## Documentos referenciados (23/12/2026)

`packages/nfe/src/build/referencias.ts` confere o que dá para saber com o documento e a chave, sem consultar a nota referenciada:

- **No cabeçalho:** mais de um documento onde só cabe um (B25-40, 255), emitente ou UF diferente na complementar, no retorno e na redução (B25-50 e B25-60, 269 e 678), modelo diferente de 55 na nota de crédito (B25-100, 1003) e documento na nota de crédito 02 (B25-65, 1027).
- **No item:** referência também no cabeçalho (VC01-20, 1010), na NFC-e e na Tipo 2 (VC01-10, 708), na nota de crédito que não é a 06 (VC01-40, 1042), mais de um documento no mesmo item (VC02-30, 1130) e NFC-e na saída (VC02-40, 679).

**Só com IBS e CBS.** A NT avisa que as regras dela valem para o documento que tem esses campos. Por isso a devolução sem eles, que ainda pode citar várias notas no cabeçalho, não é recusada. A complementar é, porque o limite dela já era do MOC. A nota avulsa (séries 890 a 919) fica fora da comparação do emitente, porque a chave traz o CNPJ da SEFAZ.

**Números das regras.** A NT 2025.002 v1.61 traz dois números para as do item: VC01-10, VC01-20 e VC01-40 são as antigas VC02-04, VC02-05 e VC02-07, que o catálogo de rejeições ainda usa. A rejeição é a mesma.

**Fora daqui:** a referência que falta (254, 321 e 1038), que entra em outra mudança, a chave do CF-e, que o `@sinete/validators` ainda não lê, e tudo o que depende da nota referenciada.

## DIFAL ausente e IE do emitente ISENTO (23/12/2026)

- **NA01-20 (694):** venda interestadual a consumidor final não contribuinte sem `icmsUfDest`, em `itens[n].impostos.icmsUfDest`. O texto é o da NT 2025.002 v1.61, com doze exceções, todas fora da recusa: partilha do ICMS, devolução de nota anterior a 2016, CFOP de retorno ou de remessa, entrada, combustível derivado de petróleo, entrega na UF do emitente, CFOP 6552, 6922 e 6929, CST 40 e 41, finalidades 2, 3, 5 e 6, recebimento do pagamento por ente público e Simples Nacional (CRT 1 e 4). Passa também o item só com o ICMS previsto do pagamento antecipado (`previstoPagtoAntecip`), que a NT não cita. Na dúvida, não recusa: devolução sem chave legível, CFOP fora da tabela, item sem ICMS e emitente sem IE. A NF-e com DANFE Simplificado Tipo 2 também fica fora, porque nela o grupo é vedado (NA01-10, 807).
- **C17-30 (554):** `ISENTO` na IE do emitente, em `emitente.IE`. A exceção é a nota avulsa, séries 890 a 919, que a montagem já recusa pela série.

Os testes do `@sinete/nfe` montavam vendas para outra UF sem o DIFAL, que a SEFAZ recusaria. Passaram a informá-lo.

## Compra governamental, entrega e Suframa (23/12/2026)

`packages/nfe/src/build/compra-gov.ts` confere, na nota com IBS e CBS:

- **Nota anterior da compra governamental (BB05-10 a BB05-160 e BB05-180, 1195 a 1213 e 1215):** ausente ou presente conforme o `tpOperGov`, chave válida de modelo 55, sem repetição e do mesmo emitente. A chave igual à da própria nota (BB05-150), a existência e a situação dela ficam para a SEFAZ.
- **Previsão de entrega (B10a-20 a B10a-50, 1154 a 1157):** do dia da saída até três meses depois, só na nota normal e na devolução e com frete de quem emite. Quando o dia não existe no mês de chegada (30/11 mais três meses), vale a leitura que recusa menos.
- **Suframa:** inscrição do emitente fora dos municípios da área (C22-10, 1185) e subapuração do IBS fora dela (I05k-20, 1166). Os municípios estão em `data/suframa.json`. O dígito da inscrição (C22-20) não é conferido, porque a NT não traz o cálculo.
- **Nota de débito 03 com `nItem` (VC03-10, 1039).**

## Lote de 22/03/2027 (23/12/2026)

O segundo lote da NT 2025.002 v1.60 passa a conferir os grupos que o PL_010i trouxe. `packages/nfe/src/build/grupos-novos.ts` confere o que sai do documento, e só a partir da data da NT em cada ambiente, que está em `data/reforma.json` (22/02/2027 em homologação e 22/03/2027 em produção):

- **Segundo documento (C24, C25, E22 e E23, 1291 a 1294 e 1299 a 1302):** do mesmo tipo do primeiro, ou inválido.
- **Contranota de produtor (C26 e C27, 1295 a 1298):** NF-e normal de entrada, com a nota do destinatário quando o `cIndOpCN` é 1, 2 ou 3. Se a referenciada é de saída, só a SEFAZ sabe.
- **DPI (I07, 1303 a 1305):** fora da NFC-e, com o dígito certo e com o Imposto de Importação.
- **`DFeReferenciado` (VC01-60, VC02-60 e VC04, 1326, 1193 e 1331 e 1333 a 1335):** mais de um no item só na nota de débito 07, notas devolvidas do mesmo emitente, e `indRefPerda` com o tributo que ele estorna.
- **Pagamento antecipado no item (VD01 e VD03, 1146, 1338, 1339 e 1341).**
- **CFOP da devolução e do retorno (I08-140 e I08-141, 327 e 1179), em `rejeicoes.ts`:** as duas já existiam, e o lote as estendeu à nota de débito 09. São conferidas inteiras só a partir da data dele, para a devolução de hoje não mudar. A 1179 vale também sem IBS e CBS, porque o MEI não informa o grupo.

A data exige todas as leituras de fuso: a nota emitida na virada só é recusada quando seria recusada em qualquer uma.

## Lote de 26/04/2027 (24/12/2026)

O terceiro lote da NT 2025.002 v1.61, fora do grupo UB, segue o mesmo desenho e o mesmo arquivo, com a data própria em `data/reforma.json` (29/03/2027 em homologação e 26/04/2027 em produção):

- **Pagamento antecipado no cabeçalho (BC01-10, 1290):** deixa de ser aceito, e vai só no item.
- **Bem móvel usado na NFC-e (I17c-10, 1306).**
- **Nota de débito 07 (VC01-70, VC04-20, VC04-50 e VC04-60, 1327, 1332, 1336 e 1337):** todo documento do item com `indRefPerda`, e cada tributo do item com um documento que o estorne. Quando falta o indicador, só a 1332 é apontada, porque sem ele não se sabe o que o documento estorna. Com `gEstornoCred`, a 1327 e a 1336 recusam a mesma nota, e só a 1327 é apontada.

A 1290 e a 1306 só são conferidas na nota com IBS e CBS, porque a NT (p. 7) não executa as regras dela no documento sem esses campos. A nota de débito 07 é conferida também sem eles, como no lote de 22/03/2027.

Ficam para a SEFAZ a VC02-72 (1330), que depende do `tpNF` da nota referenciada, as que consultam a base de notas ou o cadastro (3VC02-10, 3VC02-20 e 5E17-100, 1343, 1344 e 1346) e a chave igual à da própria nota (VC02-02, 1328), como na BB05-150. A chave inválida (VC02-03, 1329) já é recusada em qualquer data.

## A barreira da recusa repetida (656)

A regra do consumo indevido conta a mesma NF-e com a mesma rejeição. Reenviar a mesma nota depois de uma rejeição que só depende dela dá sempre a mesma rejeição; depois de uma que depende do cadastro da SEFAZ (203, 230), pode passar, se a causa foi resolvida fora da nota. O emissor conta as recusas iguais e barra o reenvio só a partir de um limite:

- **O que é lembrado.** Quando o desfecho é `recusado` e os bytes são descartados, o emissor registra no store o SHA-256 do conteúdo da nota, o `cStat` e o `xMotivo`, por `tipo` e `ref`. O store conta a sequência: a mesma recusa (mesmo conteúdo e mesmo `cStat`, como na regra) dentro da janela desde a primeira dela soma 1; outra recusa, ou a janela vencida, recomeça em 1. Não entra a recusa do serviço (`transitorio` em `src/data/cstat.json`: 108, 109 e 999 na NF-e; 108 e 109 no MDF-e), nem a que mantém os bytes (duplicidade, lote em processamento), que não é descarte.
- **Onde barra.** Em `emitir`, com a trava, depois de montar e assinar e antes de gravar: se a sequência da janela chegou ao limite e o conteúdo montado tem o mesmo SHA-256, lança `RecusaRepetidaError` (`recusa_repetida`), sem gravar e sem ir à SEFAZ. A janela padrão é 1 hora, a da regra, contada desde a primeira recusa da sequência; o limite padrão é 3, então a 4ª tentativa igual não sai. Os dois são configuráveis (`recusaRepetida: { janelaMs, limite }`).
- **O que não barra.** A mesma nota abaixo do limite. A nota corrigida, que tem outro conteúdo e recomeça a conta. A retomada de bytes gravados (`retomar`, `retomarPendentes`, o `emitir` que acha bytes), que nunca passa pela barreira: o envio sem resposta continua sendo resolvido pela consulta e pelo reenvio dos mesmos bytes. E o reenvio pedido com `reenviarRecusado: true`, para depois de corrigir uma causa fora da nota (o credenciamento do emitente, 203) quando a conta já chegou ao limite.
- **Conteúdo, não bytes.** A primeira versão comparava os bytes e não via o integrador que remonta a nota a cada clique com a hora de agora: cada tentativa sai com bytes novos. O conteúdo comparado é o XML assinado sem o que muda sozinho entre duas montagens da mesma nota (`PerfilDocumento.conteudoParaRecusa`): na NF-e, `dhEmi`, `dhSaiEnt`, `cNF`, `cDV`, o `Id` e o `hashCSRT` que saem da chave, a assinatura e o `infNFeSupl`; no MDF-e, `dhEmi`, `cMDF`, `cDV`, `Id`, assinatura e `infMDFeSupl`; na DPS, `dhEmi` e assinatura. A exceção é a recusa que se corrige justamente num desses campos (`campoVolatil` em `src/data/cstat.json`): todo código do catálogo do `@sinete/rejeicoes` cuja mensagem fala de data, hora, prazo, vencimento, entrega, competência, validade, chave de acesso, código numérico, dígito verificador, assinatura, certificado, QR Code, CSRT ou hash, pela expressão em `campoVolatilPadrao`, com um teste que mantém a lista em sincronia com o catálogo. A lista por expressão, e não caso a caso, porque cada revisão achava mais um código (228, 978, 1154); classificar a mais só enfraquece a barreira, classificar a menos barraria uma correção: para ela a barreira compara os bytes, e a nota remontada com a data certa vai à SEFAZ. A comparação é só para a barreira: o XML enviado nunca é reserializado.

### Por que 3 recusas, e não 1 nem 30

A primeira versão barrava já o segundo envio igual. Isso partia de que a mesma nota volta sempre com a mesma rejeição, o que não vale para a rejeição de cadastro: o emitente que se credencia na SEFAZ (203) ou acerta a IE (230) e clica de novo com a mesma nota recebia `recusa_repetida`, a menos que o integrador tivesse ligado `reenviarRecusado` a uma ação da pessoa, o que quase nenhum faz. Ligá-lo em todo reenvio desliga a barreira.

- **1 (barrar o primeiro reenvio).** Protege ao máximo, mas trata como erro o fluxo normal de corrigir o cadastro e tentar de novo, e empurra o integrador para o `reenviarRecusado` automático.
- **30 (o limite da regra).** Não protege: a UF pode baixar o limite (a regra diz que ele é parametrizável), e cada envio igual acima de poucos só consome a cota sem chance de resultado diferente.
- **3 (escolhida).** Deixa passar o clique repetido e o reenvio depois de resolver a causa fora da nota, com uma tentativa de folga, e para o job que reenvia em laço na 4ª tentativa da hora: um décimo do limite da regra, com margem se a UF o baixar. A janela conta desde a primeira recusa da sequência, como a regra conta as rejeições numa hora: a cada hora, no máximo 3 envios iguais saem, e passada a hora a conta recomeça.

O número é um padrão, não um dado da regra: quem conhece o limite da sua UF ajusta `limite`, e `limite: 1` reproduz a barreira da primeira versão.

### Onde fica a memória: métodos opcionais do `TransmissaoStore`

A memória precisa valer entre processos (o job de retomada e o clique da pessoa em servidores diferentes), então fica no banco do integrador, pelo store. As alternativas:

1. **Métodos obrigatórios no `TransmissaoStore`.** Quebraria todo adaptador SQL já escrito por um recurso que não protege contra nota duplicada. A trava e a gravação são obrigatórias porque o erro delas produz documento em dobro; a barreira só evita uma rejeição que a SEFAZ daria de qualquer jeito.
2. **Memória no processo do emissor.** Não vale entre processos nem sobrevive a reinício, que é justamente o cenário do reenvio em laço por um job.
3. **Métodos opcionais, juntos (escolhida).** `registrarRecusa` e `recusaRecente` entram no `TransmissaoStore` como opcionais. Com os dois, a barreira liga por padrão; sem nenhum, o emissor funciona como antes; com um só, `createEmissor` lança `ConfigError`. O adaptador em memória implementa os dois. A suíte de contrato ganhou quatro casos (outro processo vê a recusa e a janela vence pelo relógio do banco; a mesma recusa conta, inclusive de dois processos ao mesmo tempo; outro conteúdo, outro `cStat` ou a janela vencida recomeçam a conta; a recusa sobrevive a `soltar` e `descartar`), incluídos por padrão: quem roda a suíte num adaptador sem os métodos vê o motivo na falha e passa `recusas: false` para pular. A janela é uma duração comparada com o relógio do banco, como os prazos da trava, e vai como parâmetro nos dois métodos; a conta é feita pelo banco numa instrução só, para dois processos que registram juntos não perderem uma recusa. O guia `store-sql.md` traz a tabela e os dois métodos para o PostgreSQL, conferidos com os 18 casos no PGlite.

A falha ao registrar a recusa (o banco fora do ar logo depois do descarte) só gera um aviso no log: o desfecho vale, e a SEFAZ continua a juíza.

## A recusa que fica pendente (23/12/2026)

A barreira só olha a emissão nova. Desde o ADR 0010, ajustes 9 e 10, há recusa que mantém os bytes, e quem a repete é a retomada automática.

**A conta.** O MOC permite o bloqueio com mais de 30 rejeições iguais da mesma nota e não dá janela de tempo (Anexo I, item 4.3.1, e item 8.2 da Visão Geral do MDF-e). Com a política padrão, são 3 tentativas até o alerta e uma por hora depois: cerca de 75 em 3 dias. Com a idade máxima de 7 dias, o prazo da contingência, o teste contra o simulador deu 171. O bloqueio é do emitente inteiro.

**A decisão.** O emissor registra no mesmo `registrarRecusa`, com o resumo dos bytes, toda rejeição que deixou os bytes gravados: a pendente, a divergente (539, 562) e a duplicidade que a consulta não resolveu. Depois de 10, o `retomarPendentes` só tenta o documento 8 horas depois da última. São até 30 envios em 168 horas.

- **Sem API nova.** Vale para o store que já tem os dois métodos opcionais. Sem eles, nada muda. Com `recusaRepetida: false` a barreira do `emitir` fica desligada, e a conta destas rejeições continua desde 23/12/2026. O guia manda implementar os dois, e não tirar o documento da retomada: um envio anterior ainda pode ser autorizado.
- **Não para de vez.** Parar deixaria o papel sem autorização e sem aviso. O documento da carga que ainda não chegou à SEFAZ se resolve sozinho, por exemplo.
- **Qual conta.** A maior entre as rejeições iguais seguidas e as tentativas da gravação (`tentativas`). Um 999 no meio recomeça a primeira, e a limpeza da tabela de recusas a apaga. O guia mandava limpar com um dia, e quem segue assim continua protegido na política padrão. A limpeza recomendada passou a 30 dias. As tentativas incluem as de uma queda, então a rejeição que passa sozinha em até uma hora (656, 703, 999) usa só a primeira conta: um 999 na volta do serviço não segura a nota.
- **O que não conta.** O serviço paralisado (108 e 109): a retomada precisa voltar logo que ele volta. A falta de resposta também não.
- **O que não espera.** `emitir` e `retomar(ref)` são pedidos de alguém, quase sempre depois da ação, e enviam na hora. Os cliques somam na conta da SEFAZ, e a folga para eles é a da política padrão de 3 dias, que fica perto de 20 envios.
- **O limite é preferencial.** O MOC deixa a UF ajustar as 30. Os números daqui ficam no código, em `recusa-pendente.ts`.

## Consequências

- `@sinete/nfe`: `buildNfe` passa a recusar série de emitente CNPJ fora de 0 a 889, CST 50 e 51 com destinatário isento, duplicata sem vencimento ou vencendo antes da emissão ou da parcela anterior, e parcela única vencendo na emissão. Novo `conferirEmitenteDoCertificado` e o código `emitente_difere_do_certificado` em `NFE_ISSUE_CODES`. O cliente recusa autor explícito de evento do emitente diferente do emitente da chave.
- `@sinete/emissor`: `RecusaRepetidaError`, `OpcoesEmissor.recusaRepetida` (`janelaMs`, `limite`), `OpcoesEmitir.reenviarRecusado`, `PerfilDocumento.transitorio` (opcional), os métodos opcionais do store e os tipos `Recusa` e `RecusaRegistrada`; `casosDoContrato` ganha `recusas`. O emissor da NF-e confere o certificado contra o emitente antes de assinar.
- `@sinete/rejeicoes`: dicas para 29 códigos a mais; 853 e 836 entram no catálogo pelas `adicionais` da curadoria, com a NT de origem em `sources.json` e a linha da regra conferida no PDF.
- A próxima leva de rejeições reais segue o mesmo caminho: classificar pela tabela acima e pré-validar só o que passa no critério.

## Pendências

- O 282 com o documento só no CN do certificado: o `@sinete/cert` sabe de onde veio o documento (`source`), mas recusar por isso depende de confirmar que nenhuma SEFAZ aceita esse certificado.
