# Triagem das fontes oficiais

Registro de cada publicação que o vigia (`tools/fontes-oficiais`) acusou: o que ela muda, em que data vale e o que o sinete faz com ela. A regra é a do README do vigia: só vira código a publicação ativa em homologação, ou com a NT na versão que vai valer e tudo o que ela pede já publicado (schemas incluídos). O resto fica aqui com a data em que vira trabalho, e o `estado.json` registra que a publicação foi vista.

Uma seção por data, a mais recente primeiro. O teste do vigia (`tools/fontes-oficiais/test/triagem.test.ts`) confere que toda publicação da seção mais recente está no `estado.json`; as anteriores são histórico, e a versão que o portal substituir sai do estado no próximo `--gravar`.

Classes: **A** ativa em homologação (ou NT final com tudo publicado), vira trabalho agora; **B** com data futura, vira trabalho na data; **C** publicada sem data ou sem schema, espera; **D** não pede mudança no sinete.

## 24/12/2026

| Publicação | Tema | Classe | Homologação | Produção | O que o sinete faz |
|---|---|---|---|---|---|
| NT 2025.002 v1.62 | Adiamento da reforma para 01/03/2027 | A | imediato | imediato. UB95a-20 e UB100-10 em 01/03/2027 | Aceita as alíquotas de 2026 e de 2027 na emissão até 28/02/2027 (UB18-10, UB37-10 e UB56-20). Na venda à União, a CBS só leva a soma do IBS na emissão a partir de 01/03/2027. A B25-80 deixa o débito 06 levar PIS e Cofins até 28/02/2027: só catálogo, porque a montagem não confere essa regra |
| NT 2026.011 v1.01 | Eventos da reforma tributária | D | imediato | imediato | A P23-10 inclui o 110300 entre os eventos que o 110001 cancela. A 2P21-70 (1361) passa a olhar março de 2027: só catálogo, porque o sinete não registra o 211122 |
| IT 2026.002 v2.00 | Tabela de alíquotas da CBS | D | não se aplica | 01/01/2027 | Confirma a CBS de 10,4% em 2027, que o sinete já usa pela Resolução nº 61/2026 do Senado |
| IT 2026.005 v1.00 | Tabela do redutor de compras governamentais da CBS | D | não se aplica | 01/01/2027 | Confirma o redutor de 39,7% em 2027, que o sinete já usa pela mesma Resolução |
| IT 2027.001 v1.00 | Código de ajuste da NF3e, NFCom, NFAg e NFGas | D | até 28/12/2026 | 01/01/2027 | Nada: o sinete não emite esses documentos |

As outras publicações que o vigia lista nesta data (NT 2026.012, NT 2026.007 v1.12, IT 2025.002 v1.80 e os guias da NFS-e) ficam para a triagem delas, e por isso não entraram no `estado.json`.

## 22/12/2026 (issue #78)

Datas como o documento as dá, no histórico ou cronograma dele. Os Atos Técnicos Conjuntos RFB/CGIBS 10, 13, 14 e 16/2026 aprovam as versões que valem hoje.

| Publicação | Tema | Classe | Homologação | Produção | O que o sinete faz |
|---|---|---|---|---|---|
| NT 2025.002 v1.61 | RTC NF-e e NFC-e | A | schema até 07/12/2026. Regras novas em 22/02/2027 e 29/03/2027 (p. 5 e 6) | schema em 14/12/2026. Regras novas em 22/03/2027 e 26/04/2027 | PL_010i na emissão a partir de 14/12/2026 (#100 e #101). Validador do IBS/CBS e catálogo de rejeições em PR própria |
| NT 2026.005 v1.01 | Campos do Simples Nacional | A | até 26/10/2026 | 14/12/2026. Evento do Simples em "implementação futura" | Campos no PL_010i (#101). O evento não tem schema |
| NT 2026.006 v1.02 | Split payment: grupo YC e evento 110300 | A | até 26/10/2026 | 14/12/2026, com caráter preparatório | Grupo no PL_010i (#101). O evento 110300 não tem cliente no sinete |
| NT 2026.008 v1.02 | Valor líquido do produto | A | até 26/10/2026. NB01-30 em 01/02/2027 | 14/12/2026. NB01-30 em 01/03/2027 | Campos no PL_010i e conta da I11c-20 na montagem (#101) |
| NT 2026.007 v1.11 | Contribuinte exclusivo do IBS/CBS | D | até 26/10/2026 | 16/11/2026 | Só adia datas da v1.10, já implementada (#36) |
| NT 2023.002 v1.02 | Fim da inutilização em AC, BA e SP e do envio assíncrono | A | inutilização até 11/11/2026. Assíncrono até 01/02/2027 | inutilização em 11/11/2026. Assíncrono em 05/04/2027 | `inutilizar()` recusa antes de enviar em AC e BA (#105). Em SP envia, porque a SEFAZ-SP mantém o serviço até março de 2027. O envio do sinete já é síncrono por padrão |
| NT 2026.010 v1.10 | DANFE com valores comerciais, monofásica e Imposto Seletivo | A | não se aplica | até 01/2027 | Rever as colunas de valor e os totais do DANFE A4 no `@sinete/da`, em PR própria |
| NT 2026.011 v1.00 | Eventos da reforma tributária | B | 11/01/2027 (4 eventos) e 08/03/2027 (os demais) | 18/01/2027 e 05/04/2027 | O sinete registra o 211110 (`solicitarCreditoPresumido`), sem o `xDecPag`, que ainda não tem XSD, o 211130 (`informarImobilizacao`), o 112150 (`atualizarPrevisaoEntrega`), o 211128 (`responderNotaCredito`), o 112120 (`informarImportacaoNaoIsenta`), o 112140 (`informarFornecimentoNaoRealizado`), o 211140 (`solicitarCreditoCombustivel`), o 211150 (`solicitarCreditoAtividade`), o 112130 (`informarPerdaDoFornecedor`), o 211124 (`informarPerdaDoAdquirente`), o 212110 e o 212120 (`responderTransferenciaSucessao`) e o 110001 (`cancelarEvento`). Os outros eventos ainda não |
| NT 2026.013 v1.00 | Imposto Seletivo na NF-e e na NFC-e | C | 25/01/2027 | campos em 02/02/2027, regras em 15/03/2027 | O PL_010i v1.03 não traz os campos novos (`gInfAlcool`, `gRed`, tributação regular do IS). Vira trabalho com o PL |
| IT 2026.004 v1.00 | Tabelas cClassTribIS, CSTIS e NCM do Imposto Seletivo | C | 21/01/2027 | 02/02/2027 | Entra junto com a NT 2026.013, porque só as regras dela usam as tabelas |
| IT 2025.002 v1.71 | Tabelas cClassTrib e cCredPres | A | já vigente | já vigente | Tabelas atualizadas no `@sinete/ibs-cbs-dados` com a Calculadora V0074 (#102) |
| IT 2026.003 v1.00 | Tabela de códigos da NF-e ABI (imóveis) | D | não se aplica | não se aplica | O sinete não emite NF-e ABI |
| Ato Técnico Conjunto 10/2026, Ato Técnico Conjunto 13/2026, Ato Técnico Conjunto 14/2026, Ato Técnico Conjunto 16/2026 | Aprovação RFB/CGIBS das versões acima | D | não se aplica | na publicação no DOU | Confirmam quais versões valem |
| NFS-e NT 008 v1.03.01 | DANFSe v2.1 e DANFSe Especial v1.0 | A | não se aplica | na publicação | Leiaute v2.1 no `@sinete/da`, em PR própria. O DANFSe Especial (seção 3) entrou em seguida, para o item 99 |
| NFS-e NT 009 v1.02, Anexo VI v1.04.02 | Leiaute 1.02 da DPS | A | produção restrita no XSD 1.02 de 08/12/2026 | XSD 1.02 de 08/12/2026 | Leiaute 1.02 opcional no `@sinete/nfse` (#97 e #98). O 1.01 continua o padrão |
| NFS-e NT 010 v1.00 | NFS-e Via: `modPagamento` 6 (sem cobrança) e evento de manifestação do adquirente (203202 e 203204) | C | sem data | sem data | O sinete não emite NFS-e Via. Entra se um consumidor pedir |
| NFS-e NT 011 v1.00 | NFS-e Digi, leiaute preliminar | C | sem data | sem data ("será publicado no portal da NFS-e o cronograma") | Espera o cronograma e o XSD |

O Manual do DANFE NFC-e e QR Code 6.1 (dezembro/2026), aprovado pelo Ato 14/2026, permite os valores dos itens com os tributos incluídos e pede o bloco de IBS, CBS e IS depois do Valor a Pagar. Não dá data própria para essa parte. Classe A, junto com a NT 2026.010 v1.10.

O Manual de Contribuintes das APIs do ADN da NFS-e v1.1 (03/11/2026) muda a API de distribuição: consulta por CNPJ da mesma raiz ou por procuração, com os erros E2243 a E2247. Classe A: a consulta entrou no `@sinete/nfse` em 23/12/2026 (`distribuicaoDFe`, `distribuicaoEventos` e `sincronizarDistribuicao`), com a rota no simulador. O manual não define o tamanho do lote, o limite de consumo nem a espera depois do fim da fila, e nada foi conferido no ambiente real.

O que ficou sem conferir nesta triagem: os guias e manuais de uso do Emissor Nacional, do Painel Municipal e das APIs de municípios, o Anexo VIII v1.02.00 e o Anexo X da NFS-e Digi, só identificados pelo título.

## 06/10/2026 (issue #10)

Datas como o documento as dá, com a página ou seção. Todas as versões abaixo, exceto as da NFS-e, foram aprovadas pelo Ato Técnico Conjunto RFB/CGIBS 08/2026 (DOU de 01/10/2026), que inclui também a NT 2026.004 dos outros DF-e.

| Publicação | Tema | Classe | Homologação | Produção | O que o sinete faz |
|---|---|---|---|---|---|
| NT 2025.002 v1.52 | RTC NF-e e NFC-e | A | até 05/10/2026 (histórico, p. 6) | até 03/11/2026; VC02-14 passou de 05/10 para 03/11/2026 | Tirar a UB14-40, que a v1.52 removeu sem registrar no histórico: #34. UB16-10 segue "implementação futura" (p. 43). PL_010f inalterado |
| NT 2026.009 v1.00 | I08-140 (327): CFOP 1.949 e 2.949 em qualquer devolução | A | até 17/09/2026 (p. 3) | até 17/09/2026 | Corrigir a dica curada da 327: #35. O sinete não pré-valida a I08-140 |
| NT 2026.007 v1.10 | Contribuinte exclusivo do IBS/CBS, autorização na SVRS | A | v1.00 desde 01/09/2026; v1.10 até 05/10/2026 (p. 3) | 03/11/2026 | Roteamento para a SVRS, rejeições 156 a 188 no catálogo, pré-validação, `vigencia.json`: #36 |
| NT 2026.002 v1.11 | DANFE simplificado Tipo 2, autorização com alerta | A | regras da v1.10 desde 01/09/2026 | I08-180, BA02-35 e VC02-40 adiadas de 05/10 para 14/12/2026 (p. 3) | A v1.11 só adia e tira do texto a ZX01-10 (393). Lacuna anterior: NF-e com tpImp 6 sai sem QR Code: #37 |
| NT 2026.010 v1.00 | Leiaute do DANFE da reforma tributária | A (NT final, usa só o PL_010f) | não se aplica ("-", p. 3) | 01/12/2026 | Bloco do IBS/CBS/IS, CRT e campos por item no `@sinete/da`: #38 |
| IT 2025.002 v1.70 | Tabelas cClassTrib e cCredPres | B | até 16/10/2026 (p. 3) | até 16/10/2026 | Trocar o pin do `tools/ibs-cbs-dados` a partir de 16/10/2026: #39 |
| NT 2026.006 v1.00 | Split payment: grupo YC e evento 110300 | C | 05/10/2026 (p. 3) | 03/11/2026, sem preenchimento exigido em 2026 | Nenhum PL com `gPgtoVinc` nem o `e110300_v1.00.xsd` publicado em 06/10/2026, e o Ato Técnico 08/2026 não a inclui. Vira trabalho quando sair o PL |
| NT 2026.008 v1.00 | Valor líquido do produto (vUnComLiq, vProdLiq, grupo NB, vProdLiqTot) | C | 05/10/2026; NB01-30 em 01/02/2027 (p. 3) | 03/11/2026; NB01-30 em 01/03/2027 | Sem schema publicado. Remove a UB16-10 ("Regra removida", p. 8), que é a pendência que segura o `@sinete/ibs-cbs` na 1.0: quando o PL sair, a base do IBS/CBS deixa de esperar norma. Vira trabalho com o PL |
| NFS-e NT 009 v1.01, Anexo VI v1.04.01, Anexo VII v1.03.00 | Leiaute da reforma tributária na DPS | C | sem data ("será publicado no portal da NFS-e o cronograma", p. 3) | sem data | Muda o grupo IBS/CBS da DPS (finNFSe e destinatário para o `infDPS`, CST e cClassTrib em `trib`, ajuste de base, `gPgtoVinc`, condomínios). A produção restrita segue no XSD 1.01-20260727. Vira trabalho com o cronograma e o XSD. **Atualização de 22/12/2026:** a v1.02 entrou em produção em 08/12/2026, em endereço paralelo ao do 1.01, e o sinete a emite por opção: #92 |
| NT 2014.001 v1.41 | EPEC | D | 09/09/2026 (p. 4) | 05/10/2026 | Só corrige o número da rejeição da P14-20; a v1.40 vetou EPEC para PR e PB. `montarEpec` recusa PR e PB (`packages/nfe/src/data/epec.json`), e `registrarEpec` envia o evento |
| NT 2021.003 v1.50 | GTIN da construção civil (grupo V) | D | 01/04/2027 (p. 3) | 01/09/2027 | A SEFAZ confere no cadastro CCG; nada no sinete |
| IT 2025.004 v1.20 | Índice de mistura de biocombustível (pBio) | D | não se aplica | gasolina comum a 32% desde 01/08/2026 (p. 5) | Tabela em `packages/ibs-cbs/src/validar/data/mistura.json`, com o histórico. Confere a UB14-30, a UB14-50 e as quatro regras de quantidade |
| Ato Técnico Conjunto 08/2026 | Aprovação RFB/CGIBS das versões acima | D | não se aplica | em vigor desde 01/10/2026 | Confirma quais versões valem |

O que ficou sem conferir nesta triagem: as planilhas da IT 2025.002 v1.70 e dos Anexos VI e VII da NFS-e (só identificadas; o conteúdo entra pelo pipeline de dados na data), a comparação palavra a palavra da NFS-e NT 009 v1.01 com a v1.0, e se a SVRS de homologação já aceita os campos das NT 2026.006 e 2026.008 ou já atende cUF 35 (pede envio com certificado). A página da reforma tributária da NFS-e também lista uma NT SE/CGNFS-e 010 v1.00 (NFS-e Via e manifestação do adquirente, 02/10/2026) que o vigia não acusou: #40.
