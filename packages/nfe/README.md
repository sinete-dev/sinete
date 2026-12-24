# @sinete/nfe

NF-e modelo 55 e NFC-e modelo 65: modelo de entrada tipado, montagem com totais em decimal exato e validação estrita antes de assinar, QR Code da NFC-e, assinatura por splice e os serviços da SEFAZ (autorização síncrona e assíncrona, consultas, eventos, inutilização, cadastro, contingência SVC e Distribuição DF-e).

Para emitir, retomar e cancelar com estado entre chamadas (bytes assinados gravados antes do envio, trava entre processos, retomada automática, cancelamento com recuperação, pool por certificado), use o emissor de NF-e do [`@sinete/emissor`](../emissor) (`@sinete/emissor/nfe`, ou `sinete/emissor/nfe` pelo guarda-chuva). Este pacote é o protocolo e as primitivas sem estado que ele usa (ADR 0010):

```ts
import { criarEmissorNfe } from '@sinete/emissor/nfe';

const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const desfecho = await nfe.emitir('pedido-42', nota);
```

Status: 0.x, com mudanças de API possíveis até a 1.0. Em produção desde setembro de 2026, num emissor em uso comercial: autorização, cancelamento, CC-e e consulta cadastro de NF-e. Em homologação: com um e-CNPJ do Simples sem IE, `statusServico` em todos os autorizadores e SVC, `consultarCadastro`, `distribuicaoDFe` e uma `autorizar` que parou na regra de negócio (166); com o e-CPF de um produtor rural do DF com IE, seis NF-e autorizadas na SVRS (cStat 100, CST 00, 20, 30, 40 e 70 com desoneração, IBS/CBS pela calculadora padrão, uma delas por transmissor terceiro), `consultar` (então `consultarProtocolo`), CC-e com sequência e cancelamento; veja [docs/validacao-homologacao.md](../../docs/validacao-homologacao.md). Ainda sem validação em ambiente real: inutilização, recibo assíncrono e NFC-e. No mais, os serviços foram testados com respostas SOAP sintéticas e de ponta a ponta contra o `@sinete/sefaz-sim` (abaixo), e o builder, com notas sintéticas e com uma checagem local contra um corpus de notas autorizadas.

## API completa

```ts
import { relogioDoSistema, contextoDeTempo } from '@sinete/core';
import { montarNfe, criarClienteNfe, assinarNfe } from '@sinete/nfe';

const r = await montarNfe(nota, { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogioDoSistema }) });
if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
const assinada = await assinarNfe(r.valor, signer); // grave esta string antes de enviar
const client = criarClienteNfe({ transporte: transport, assinador: signer, ambiente: 'homologacao', uf: 'SP', relogio: relogioDoSistema });
const desfecho = await client.autorizar(assinada);
if (desfecho.tipo === 'autorizado') guardar(desfecho.valor.nfeProc);
```

## Montagem (`montarNfe`)

A entrada (`DadosNfe`) usa os nomes do MOC nos campos e nomes em português nos grupos (`emitente`, `destinatario`, `itens`, `impostos.icms`, `transporte`, `cobranca`, `pagamento`). Valores aceitam `string`, `number`, `bigint` ou `Decimal`; prefira texto (`'12.34'`). Grupos raros (DI, rastro, veículo, medicamento, combustível, exportação, cana, agropecuário) vão como o tipo do `@sinete/schemas`, repassados.

- **PL por vigência.** O relógio de emissão e o ambiente escolhem o PL (`selecionarPl` do schemas). O objeto é montado na forma do PL mais novo e serializado com o descritor do vigente; campo que o PL vigente não conhece vira `campo_fora_do_pl` em vez de sumir.
- **Derivados.** Cada valor que tem conta no MOC é calculado quando falta (vProd, vICMS, FCP, ST por MVA com IPI na base, diferimento, crédito do Simples, IPI, PIS, COFINS, ISSQN, retenção do transporte, vLiq) e, quando vem, conferido contra a conta com a tolerância de R$ 0,01 da nota (*4) do Anexo I (`valor_divergente`). Na complementar e na de ajuste (finNFe 2 e 3) nada é conferido, e o vProd só é conferido na normal (RV I11).
- **ST do Simples.** Nos CSOSN 201, 202, 203 e no 900 sem ICMS próprio, a retenção abate o ICMS da operação própria: a alíquota interna ou interestadual sobre o valor dela (Resolução CGSN 140/2018, art. 28, §§ 2º e 3º). A alíquota não está na entrada, então informe `st.vICMSDeducaoST`, com `'0'` se não há o que abater, ou o `st.vICMSST` já calculado. Sem os dois, `campo_obrigatorio`. O `vICMSST` sem a dedução vai como veio, e só é recusado acima da retenção sem abatimento.
- **Bases.** Base de cálculo informada prevalece sem conferência; o padrão (valor da operação, reduzido por pRedBC) só vale quando ela falta. Na venda a consumidor final (`indFinal` 1), a base do ICMS próprio soma o IPI do item (LC 87/1996, art. 13, § 2º). Na partilha (`ICMSPart`), ela é o `pBCOp` aplicado ao valor da operação com o IPI (Convênio ICMS 51/00, cláusula segunda, § 1º), e a montagem pede o `icms.vBC` quando o percentual vem junto com `pRedBC` ou fica fora da faixa. Na importação (CFOP iniciado por 3), o valor da operação não serve, e a montagem pede com `campo_obrigatorio` o `icms.vBC`, o `ipi.vBC` quando há II ou IOF e, na ST por MVA, o `icms.st.vBCST`. O item com Imposto Seletivo também precisa do `icms.vBC` informado, porque o sinete ainda não soma o imposto à base (LC 87/1996, art. 13, § 1º, III). Com `pRedBC`, o `icms.vBC` informado chega já reduzido. Se IBS e CBS entram na base do ICMS, ele também já os traz: `ibsCbsNaBaseDoIcms` não soma nada ao `vBC` informado. Quando IBS e CBS somam no total, `ibsCbsNaBaseDoIcms` diz se eles entram na base do ICMS: sem a opção, ficam fora e a nota traz o aviso `icms_sem_ibs_cbs` em `avisos`. A base legal varia por UF e operação: na checagem do corpus, 4.474 bases de IPI e 157 de ICMS autorizadas eram diferentes do valor da operação.
- **Arredondamento.** Por família de campo, como dado (`src/data/arredondamento.json`): HALF_UP nos tributos atuais, HALF_EVEN no IBS/CBS (Calculadora da RFB). `opcoes.arredondamento` troca o modo de uma família.
- **Totais.** ICMSTot (W16-10 com as exceções do faturamento direto de veículos), ISSQNtot, IBSCBSTot (W35 a W59g, somando os grupos dos itens), vItem e vNFTot (VB01-10; IBS/CBS no vItem só com fato gerador a partir de 2027, `src/data/reforma.json`, e de 01/01 a 28/02/2027 só com `regimeDaVirada: '2027'`). O vICMSDeson só sai do vNF com `indDeduzDeson` 1; a exceção 3 da W16-10 aceita as duas formas, e notas antigas costumam deduzir sem o indicador.
- **Pagamento igual ao total.** Com `opcoes.pagamentoIgualTotal`, o `vPag` do único `detPag` é o total calculado na mesma montagem (o `vNFTot`, ou o `vNF` na nota sem IBS, CBS e IS), e o valor informado nele é ignorado; nenhum, mais de um `detPag` ou `tPag` 90 dão `pagamento_igual_total`.
- **Chave e cNF.** cNF aleatório (WebCrypto, injetável em `opcoes.aleatorio`) sorteado de novo até passar nas regras de emissão da chave (RV B03-10); cNF informado é conferido. Emitente CPF usa as séries 920 a 969.
- **Regras por UF como dado.** Fuso (`fusos.json`), exigência de responsável técnico e CSRT (`resp-tec.json`, hoje só PR com fonte), vedação da NF de produtor modelo 04 (`produtor-rural.json`). O hashCSRT é Base64(SHA-1(CSRT + chave)) (NT 2018.005); o CSRT nunca vai para o XML.
- **Homologação.** O nome do destinatário vira o literal da RV E04-20.
- **Validação estrita.** O XML canônico é validado contra o schema do PL vigente antes de devolver; qualquer problema volta como lista de `Ocorrencia` (`caminho`, `code`, `mensagem`, `origem`), nunca como exceção. Os códigos estão em `CODIGOS_OCORRENCIA_NFE`. `origem` é `entrada` quando a conferência foi sobre a `DadosNfe` (o caminho é dela) e `montagem` quando foi sobre o que o pacote produziu (schema e PL do XML, chave gerada, grupo IBS/CBS da calculadora); `rotuloDoCaminho(caminho)` dá o caminho em português para a tela (`Item 2, Descrição do produto`), nos dois formatos de caminho. Veja o [ADR 0011](../../docs/adr/0011-origem-e-rotulo-das-ocorrencias.md).
- **`verProc`.** Padrão `sinete <versão do @sinete/nfe>` (`formatarVerProc` do `@sinete/core`, cortado com segurança em 20 caracteres); `opcoes.verProc` sobrepõe.

`assinarNfe` insere a `Signature` como último filho de `NFe` por splice. A string que ele devolve é a que vai para a SEFAZ e para o banco.

### ICMS que muda em 2027 e quem integra informa

O pacote não traz alíquota de ICMS nem percentual de base por operação. Estas mudanças entram pelo cadastro de quem integra (textos lidos no CONFAZ em 24/12/2026):

| Quem | O que muda no que você informa | Desde |
|---|---|---|
| Quem vende correntes de gasolina (inclusive nafta) e de diesel (inclusive gasóleo) | As correntes entram na tributação monofásica do ICMS: os itens passam aos CST monofásicos (02, 15, 53 e 61), com alíquota por unidade. No diesel, a base das correntes é a massa em quilogramas ([Convênio ICMS 129/26](https://www.confaz.fazenda.gov.br/legislacao/convenios/2026/CV129_26) e [130/26](https://www.confaz.fazenda.gov.br/legislacao/convenios/2026/CV130_26)) | 01/03/2027 |
| Montadora e importador, no faturamento direto ao consumidor com a concessionária em outra UF | As mercadorias do Anexo XXIV do Convênio ICMS 142/18 ganham percentuais próprios de base: 36,28%, 62,19% e 20,73%, conforme a origem, o destino e a alíquota de 4%. Informe a `vBC` já calculada. O Anexo XXV segue os percentuais anteriores ([Convênio ICMS 167/26](https://www.confaz.fazenda.gov.br/legislacao/convenios/2026/convenio-icms-167-26)) | 01/01/2027 |

## NFC-e (modelo 65)

`modelo: '65'` na entrada monta a NFC-e com as regras dela, conferidas antes de montar (MOC 7.0 Anexo I, regras de aplicação obrigatória do modelo 65; NT 2023.002 v1.02; NT 2025.001 v1.03; NT 2025.002 v1.61):

- **Padrões.** `indPres` 1, `indFinal` 1, `tpImp` 4 e `idDest` 1. Destinatário opcional, obrigatório na entrega a domicílio (`indPres` 4, com endereço e transportador) e acima de R$ 10.000,00 (W16-40). Em homologação, a descrição do primeiro item vira o literal da RV I04-10 (`XPROD_HOMOLOGACAO_NFCE`).
- **Pagamento obrigatório.** Sem `tPag` 14, 90 e 99; soma dos pagamentos não abaixo do total (salvo `tPag` 91, pagamento posterior, com valor zero); troco calculado quando falta (`vTroco`, YA03-20) e conferido quando vem (YA09-10); cartão e PIX com o grupo `card` (YA04-10).
- **Grupos vedados** (`grupo_vedado`): data de saída, previsão de entrega, notas referenciadas, compra governamental, IE-ST, Suframa, veículo, armamento, RECOPI, IPI, II, PIS-ST, COFINS-ST, ICMS da UF de destino, partilha e repasse do ICMS, devolução de tributos, cobrança, exportação, compra, cana e transporte fora da entrega a domicílio.
- **QR Code** (`infNFeSupl`). Padrão versão 3 (NT 2025.001, Manual de Padrões Técnicos do DANFE NFC-e e QR Code 6.1, item 4.4), sem CSC: `chave|3|tpAmb`. Com `opcoes.qrCode = { versao: '2', idCSC, CSC }`, o hash SHA-1 com o CSC da versão 2 (item 4.3); o CSC nunca vai para o XML, e o emitente pessoa física não usa a versão 2 (ZX02-222). O endereço do QR Code e o `urlChave` saem da UF, do ambiente e da data de emissão (`src/data/nfce-urls.json`, das tabelas do Portal Nacional da NFC-e); `opcoes.urlQrCode` e `opcoes.urlChave` sobrepõem (AM e MA publicam o endereço sem protocolo e pedem a opção).
- **Contingência off-line.** `contingencia: { tpEmis: '9', dhCont, xJust }`. O QR Code leva o dia da emissão, o `vNF` e, na versão 3, a identificação do destinatário e a assinatura RSA-SHA1 dos parâmetros com o certificado da nota; na versão 2, o `digVal` (o DigestValue da assinatura em hexadecimal). A nota é impressa com esse XML e transmitida depois, com os mesmos bytes.

### NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6)

A NT 2026.002 v1.11 dá à NF-e modelo 55 com `tpImp: '6'` o mesmo `infNFeSupl` da NFC-e: o QR Code é obrigatório (ZX02-10, rejeição 394), só na versão 3 (ZX02-220, rejeição 672; `opcoes.qrCode` com a versão 2 vira ocorrência de montagem em `qrCode.versao`) e com o endereço da NFC-e da UF (ZX02-20, observação 3), com as mesmas opções `urlQrCode` e `urlChave`. A contingência off-line (`tpEmis` 9) passa a valer para ela, com os oito parâmetros e a assinatura do QR Code; na NF-e com outro `tpImp` continua recusada (B22-10, rejeição 711). As regras da NFC-e que a NT estende à Tipo 2 são conferidas na montagem, com o caminho da entrada e a rejeição na mensagem: sem `dhSaiEnt` (B10-10, 705), só de saída (B11-10, 706), operação interna (B11a-10, 707), finalidade normal (B25-20, 715), consumidor final (B25a-10, 716), presencial ou entrega a domicílio (B25b-20, 717), sem nota referenciada (BA01-10, 708), sem IE de substituto (C18-10, 718), destinatário na entrega a domicílio (E01-20, 787), sem local de retirada (F01-10, 669), item no total (I17b-10, 774), os grupos vedados de item (veículo, arma, RECOPI, partilha e repasse do ICMS, ICMS da UF de destino, IPI, II, PIS-ST, COFINS-ST, devolução), o frete e o transporte (X02-10 a X22-10), cobrança (Y01-10, 760), compra (ZB01-10, 762) e cana (ZC01-10, 763); em homologação, a descrição do primeiro item é a literal da I04-10. Sem `indPres` e sem `idDest`, a Tipo 2 sai com 1 nos dois, como a NFC-e. O local de entrega (G01-10, 670) não é conferido: a NT o marca como implementação futura. As regras só da NFC-e (pagamento, tpImp 4 e 5, destinatário contribuinte, transportador, ISSQN, exportação) não valem para a Tipo 2.

`assinarNfe` acrescenta o `infNFeSupl` antes da `Signature`. Para assinar em três fases (A3, HSM), `assinaturaQrCode(nota, assinador)` e `comQrCode(nota, assinatura)` dão o texto que vai para o `prepararAssinatura` do `@sinete/core/xml`.

## IBS e CBS

O IBS/CBS é obrigatório na NF-e e na NFC-e do regime normal desde 03/08/2026 (Ato Conjunto RFB/CGIBS nº 4/2026, art. 1º, I e II). No Simples Nacional, a obrigação começa em 01/03/2027 para quem não optou pelo regime regular (Atos nº 7 e nº 27/2026, § 1º), e o MEI não informa o grupo (NT 2026.005). A recusa da SEFAZ pela falta dele é outra coisa: na NT 2025.002 v1.61, a UB12-10 (1115) vale em homologação para o CRT 3 desde 01/07/2026 e em produção é implementação futura, sem data. Por isso o cálculo vem no pacote. O item traz a classificação (`ibsCbs.classificacao`: CST, cClassTrib, vBC opcional e, nos cClassTrib que exigem ou permitem, a tributação regular em `gTribRegular: { CSTReg, cClassTribReg }`) e, sem `opcoes.ibsCbs`, o `montarNfe` calcula com o `calculadoraIbsCbs()`: o `@sinete/ibs-cbs/calcular` calcula, o `@sinete/ibs-cbs-dados` e o `@sinete/ibs-cbs/aliquotas` dão dados e alíquotas, e o `@sinete/ibs-cbs/validar` confere os grupos produzidos pelas regras da NT 2025.002 antes de a nota ser montada. Item com grupo pronto (`ibsCbs.grupo`) dispensa o cálculo.

```ts
import { montarNfe, calculadoraIbsCbs } from '@sinete/nfe';

// Padrão: dataset embarcado, alíquotas oficiais, regras implantadas na data de emissão.
const r = await montarNfe(nota, { ambiente: 'homologacao', tempo: time });
// item com impostos.ibsCbs.classificacao = { CST: '000', cClassTrib: '000001', vBC: '1000.00' }

// Com opções: base para item sem vBC, alíquotas informadas, dataset verificado em runtime.
const ibsCbs = calculadoraIbsCbs({ base: (item) => item.vProd.minus(item.vDesc).minus(item.vICMS).toFixed(2), aliquotas: minhasAliquotas });
const r2 = await montarNfe(nota, { ambiente: 'homologacao', tempo: time, ibsCbs });
```

### Custo no bundle

O dataset embarcado tem ~2 MB de JSON e é importado por `import()` dinâmico só na primeira nota com item classificado (`carregarDatasetEmbarcado()` adianta a carga; `calculadoraIbsCbs({ dataset })` com um dataset já carregado faz o cálculo síncrono). Bundle de browser minificado (`bun build --target=browser --minify`), medido ao juntar o antigo `@sinete/nfe-rtc` a este pacote:

| Uso | Antes | Depois |
|---|---|---|
| Só leitura de XML (`documentoAssinado`, `recortarElemento`, `descomprimirGzipBase64`) | 20,0 KiB | 20,0 KiB (20,2 sem code splitting) |
| Serviços (`criarClienteNfe`: eventos, Distribuição DF-e) | 375,9 KiB | 375,9 KiB (376,1 sem code splitting) |
| Emissão (`montarNfe`, `assinarNfe`) com IBS/CBS | 2.033,9 KiB num arquivo | com code splitting, 264,3 KiB na carga inicial (75,3 KiB gzip) e 1.770,3 KiB (109,1 KiB gzip) num chunk carregado na primeira nota classificada; sem code splitting, 2.034,3 KiB num arquivo |

O motor, as alíquotas e as regras (~63 KiB minificados) entram estaticamente em quem usa o `montarNfe`; quem não emite não os carrega.

### A porta `CalculadoraIbsCbs`

`opcoes.ibsCbs` troca a calculadora padrão, para testes com alíquotas fixas ou para quem calcula em outro lugar:

```ts
interface CalculadoraIbsCbs {
  calcular(pedido: { nota: PedidoIbsCbsNota; itens: readonly PedidoIbsCbsItem[] }): RespostaIbsCbs | Promise<RespostaIbsCbs>;
}
```

`PedidoIbsCbsNota` leva o instante do fato gerador e o da emissão, o fuso em que os dois são lidos (`deslocamentoMin`, o do `dhEmi`), ambiente, modelo, tpNF, finNFe, indFinal, indPres, UF, município e CRT do emitente, destino (entrega, depois destinatário), cMunFGIBS, compra governamental e o `regimeDaVirada`, que decide as alíquotas de 01/01 a 28/02/2027 e precisa ser seguido. `PedidoIbsCbsItem` leva nItem, CST, cClassTrib, NCM, CFOP, unidade e quantidade tributáveis e os valores do item já calculados (vProd, vDesc, vFrete, vSeg, vOutro, vICMS, vICMSST, vFCP, vFCPST, vIPI, vPIS, vCOFINS, vII, vISSQN, e o ICMS e o FCP de partilha para a UF de destino, vICMSUFDest e vFCPUFDest, zero sem o grupo) como `Decimal`, para a função `base` deduzir o que a composição de quem emite pedir; com `gTribRegular` quando a classificação traz. Leva também, quando informados, `gRedBC`, `gDif`, `gCredPresOper`, `indTransicao408`, `gALCZFMCBS`, `gEstornoCred`, `gTransfCred`, `gAjusteCompet`, `gCredPresIBSZFM` e `indBemMovelUsado`, e a nota, `munDestinatario`. **Uma calculadora própria precisa aplicar esses campos:** a montagem não confere se o grupo devolvido os contém. `RespostaIbsCbs` é `{ itens: { nItem, IBSCBS }[], ocorrencias?, recusasPelaNt? }`.

### O que a calculadora padrão decide

- **Base.** O motor recebe a base já apurada, e a SEFAZ não confere a composição dela (a NT 2026.008 removeu a UB16-10). A calculadora usa o `vBC` da classificação do item ou a função `base` das opções; sem as duas, o item vira ocorrência `ibscbs_base_ausente`, nunca uma base presumida.
- **Local da operação.** `cMunFGIBS` (campo B12a), senão o destino (entrega, depois destinatário; LC 214/2025, art. 11), senão o emitente. Destino no exterior cai no emitente. Exportado como `localDaOperacao`.
- **Diferimento.** `gDif: { pDifUF, pDifMun, pDifCBS }` leva o percentual de cada tributo, nas CST 510 e 515. Sem ele, vale o da tabela do governo para o `cClassTrib`. O `vDif` sai do tributo do item, do `vItem` e do `vNFTot`. O motor recusa diferimento com `gRedBC`, com `gALCZFMCBS` e, na compra governamental a partir de 2027, com percentuais diferentes entre os tributos: não há regra publicada.
- **Datas.** O dia é o do fuso do `dhEmi`, o da UF do emitente. O total da nota segue esse dia, então uma calculadora própria também precisa ler nele, e não no de Brasília. O fato gerador escolhe dados e alíquotas; a emissão escolhe as regras da NT implantadas no ambiente (`PedidoIbsCbsNota.emissao`).
- **Erros como ocorrências.** `ErroClassificacao`, `ErroRegimeNaoSuportado` e `ErroAliquotaDesconhecida` viram `Ocorrencia` no caminho do item (`itens[n].impostos.ibsCbs`), e cada violação das regras do `@sinete/ibs-cbs/validar`, `ibscbs_regra_nt` com a regra, a rejeição e a fonte. O `montarNfe` devolve `{ ok: false, ocorrencias }`. Outros erros propagam.
- **Crédito presumido.** `gCredPresOper` leva o código (`cCredPres`), a base e o percentual de cada tributo. O motor calcula os valores e confere quais grupos o código exige, e a UB122-12 recusa o código que só se apropria por evento. Nos códigos que a tabela manda deduzir (04, 07 e 11), o `vCredPres` do IBS sai do `vIBS` do item, e só dele. A CBS não tem dedução na regra dela. O `cCredPres` sozinho continua recusado com `ibscbs_nao_suportado`.
- **Crédito presumido por evento.** O crédito de quem compra com nota de outra empresa se pede com `solicitarCreditoPresumido` do `ClienteNfe` (evento 211110, NT 2026.011), que calcula os valores e envia à SVRS. Com `dataset`, confere o código com a tabela `cCredPres` antes de assinar. A declaração de pagamento (`xDecPag`) e o estorno (211118) ainda não têm XSD publicado.
- **Previsão de entrega e nota de crédito.** `atualizarPrevisaoEntrega` (112150) muda a data de previsão de entrega de uma nota autorizada, e `responderNotaCredito` (211128) diz se o destinatário concorda com o débito de uma nota de crédito. Os dois vão à SVRS.
- **Outros eventos por item.** `informarImportacaoNaoIsenta` (112120), `informarFornecimentoNaoRealizado` (112140), `solicitarCreditoCombustivel` (211140) e `solicitarCreditoAtividade` (211150), também na SVRS.
- **Perda no transporte e sucessão.** `informarPerdaDoFornecedor` (112130), `informarPerdaDoAdquirente` (211124) e `responderTransferenciaSucessao` (212110 e 212120). O leiaute da perda muda em 05/04/2027.
- **Imobilização e cancelamento de evento.** `informarImobilizacao` (211130) diz que itens comprados passaram ao ativo imobilizado, e `cancelarEvento` (110001) cancela esse evento e os outros da reforma que a NT 2026.011 deixa cancelar. Os dois vão à SVRS.
- **Grupos já apurados.** `gTransfCred` (CST 800), `gAjusteCompet` (811) e `gCredPresIBSZFM` (810) levam o período e os valores que quem emite apurou, sem `vBC`.
- **Devolução de tributos (`gDevTrib`).** Não tem campo na classificação: a NT 2025.002 v1.61 a veda nos três tributos da NF-e e da NFC-e (UB24-10, UB43-10 e UB62-10).

| Opção do `calculadoraIbsCbs` | Padrão | |
|---|---|---|
| `dataset` | o embarcado, importado sob demanda | um bundle verificado em runtime (`conferirDataset`), ou `datasetEmbarcado()` já carregado |
| `aliquotas` | `aliquotasOficiais()` | um provedor com alíquotas informadas |
| `base(item, nota)` | nenhum | base do item sem `vBC`, texto com até 2 casas |
| `regras` | as implantadas | `false` desliga; `{ regras, ignorarAtivacao }` troca a lista ou antecipa as futuras |
| `deslocamentoMin` | -180 | fuso do dia do fato gerador e da emissão, só para o pedido que não o traz. O do `montarNfe` traz o do `dhEmi`, que prevalece |

`test/rtc/e2e.test.ts` pega casos gravados da Calculadora offline da RFB (fixtures do oráculo do `@sinete/ibs-cbs/calcular`, só os sem divergência), monta a nota com a calculadora padrão, autoriza na `@sinete/sefaz-sim` por HTTPS com mTLS e confere cada campo dos grupos `IBSCBS` e do `IBSCBSTot` do `nfeProc` autorizado contra a saída gravada.

### Experimental: `@sinete/nfe/ibs-cbs`

O subpath `@sinete/nfe/ibs-cbs` reexporta o `@sinete/ibs-cbs` inteiro, cuja calculadora ainda não cobre a NT 2025.002 inteira: o Imposto Seletivo, por exemplo, não é calculado. Até o `@sinete/ibs-cbs` sair 1.0, o subpath é experimental ([ADR 0016](../../docs/adr/0016-politica-de-estabilidade.md), seção 5): pode mudar em minor, sempre com changeset. A raiz do `@sinete/nfe`, inclusive a calculadora padrão usada pelo `montarNfe`, segue a política de estabilidade.

## Serviços (`criarClienteNfe`)

`ClienteNfe` fala SOAP 1.2 sobre qualquer `Transporte` do `@sinete/transport`, com endpoints por UF e ambiente vindos dele. Cada operação devolve um `ResultadoSefaz` do core, com a rejeição enriquecida pelo `@sinete/rejeicoes`; o mapa de cStat é dado (`src/data/cstat.json`).

- `statusServico`, `autorizar` (síncrona por padrão; assíncrona devolve `pendente` com o recibo), `consultarRecibo` e `aguardarRecibo` (política de espera com teto e `AbortSignal`), `consultar` (consulta protocolo pela chave; com a NF-e assinada, confere o `digVal` e monta o `nfeProc`).
- Eventos: `cancelar`, `cartaCorrecao` (sequência informada), `manifestar` (sempre no Ambiente Nacional, cOrgao 91), `cancelarPorSubstituicao` (só NFC-e; `detEvento` do e110112 oficial, gerado no `@sinete/schemas`).
- `inutilizar` (Id com os zeros do leiaute; só emitente CNPJ: pela NT 2018.001 v1.10, item 6.1, a inutilização não se aplica ao emitente pessoa física, e a série 910 a 969 é recusada antes do envio, como a SEFAZ faz com 266; AC e BA desligaram o serviço em 11/11/2026, e nelas o pedido lança `servico_nao_oferecido` sem enviar, pela NT 2023.002 v1.02; em SP ele segue até março de 2027), `consultarCadastro`, `distribuicaoDFe` (distNSU, consNSU, consChNFe; descompacta o docZip com o `DecompressionStream` da plataforma).
- Autorizador: `autorizar` vai à UF do documento; `autorizar`, `consultar`, `cancelar` e o recibo consultado com a nota seguem o tpEmis da chave (6 SVC-AN, 7 SVC-RS), seja qual for a contingência de agora, porque o SVC só consulta e cancela a nota que ele autorizou (NT 2013.007); a CC-e vai sempre à UF. A NF-e sem `emit/IE` (contribuinte exclusivo do IBS/CBS, NT 2026.007) vai à SVRS em `autorizar`, `consultar` e no recibo consultado com a nota; cancelamento, CC-e, consulta pela chave e recibo sem a nota vão à SVRS com `contribuinteExclusivoIbsCbs: true` nas opções do cliente. Os eventos da série 890 a 919 ficam no autorizador da chave, e a NFC-e fica fora. `uf` e `contingencia: 'svc'` nas opções valem só para o que não parte de um documento (status, inutilização, recibo sem a nota, distribuição); sem `uf`, esses serviços lançam `ErroDeConfiguracao`. `autorizadorContingencia(uf, ambiente)` diz qual SVC e qual tpEmis a UF usa.
- NFC-e (modelo 65, pela chave ou pelo `mod`): endpoints da tabela da NFC-e do `@sinete/transport` (`nfceEndpoint`), que em várias UFs é outro host; `ClienteNfeOpcoes.endpointNfce` sobrepõe. A NFC-e não tem SVC: com o cliente em contingência, ela continua indo ao autorizador normal.
- Cancelamento: todo método que vai à rede aceita `signal` (`EnvioOpcoes`) no último parâmetro de opções. Em `statusServico`, `autorizar`, `consultarRecibo`, `aguardarRecibo` e `distribuicaoDFe`, ele fica no mesmo objeto das outras opções; nos demais, é um `opcoes?: EnvioOpcoes` a mais no fim. Abortar rejeita com `ErroTransporte` de `code: 'cancelado'` (com o transporte do `@sinete/transport`), e um pedido que já saiu pode ter sido processado: confirme por consulta antes de repetir.
- `nfeProc`, `procEventoNFe` e `procInutNFe` são montados por splice: o documento assinado entra byte a byte, nunca reserializado. O `nfeProc` só é montado quando chave e `digVal` do protocolo conferem com a NF-e assinada.

### EPEC

`montarEpec(nfeAssinada, { relogio })` monta o evento 110140 (NT 2014.001 v1.41) com os dados da NF-e já assinada com `tpEmis` 4, `assinarEpec` o assina e `registrarEpec(epecAssinado)` envia esses bytes ao Ambiente Nacional. O registro volta com 136 e o `procEventoNFe`. A nota continua sem autorização: quando a SEFAZ voltar, transmita os mesmos bytes dela com `autorizar`, até `prazoContingencia(dhEmi)`: 168 horas da emissão.

- Enquanto só o EPEC existe, `consultar` devolve `recusado` com 124 e o evento em `eventos`. `recuperarEventoRegistrado` o lê de lá, e `resolverEnvioSemResposta` responde `reenviar`.
- Sem resposta do Ambiente Nacional, reenvie o mesmo EPEC. O 573 diz que a chave já tem um EPEC registrado, sem o protocolo, que só vem da consulta à UF.
- `prazoConciliacaoEpec(dhRegEvento)` é outro limite: 168 horas depois do registro, um EPEC sem nota bloqueia novos EPEC do emitente. A recusa é 142, com as chaves em `pendentes`.
- 467, 468, 691 e 692 na autorização da nota vêm com a dica do que corrigir.

### Formulário de segurança (FS-DA)

A NF-e com `contingencia.tpEmis` `'5'` é montada, assinada e impressa no formulário antes da autorização, sem evento nem consulta. Quando a SEFAZ voltar, transmita os mesmos bytes com `autorizar`, até `prazoContingencia(dhEmi)`: 168 horas da emissão, também para a nota com EPEC. O DANFE dela é o do `@sinete/da`.

### Envio sem resposta

Grave a NF-e assinada antes de enviar e nunca a remonte depois de um envio: outro cNF ou outro dhEmi cria uma segunda nota para o mesmo número. Sem resposta (timeout, conexão caída), ou com 204 ou 539, chame `resolverEnvioSemResposta(client, assinada, desfecho?, { signal }?)`: `concluida` traz o protocolo e o `nfeProc` (na denegação, que é da chave, conclui também sem `digVal` ou com outro, e `conteudo` diz qual; o `nfeProc` só vem com `confere`), `reenviar` (217) pede para reenviar os mesmos bytes, `divergente` diz que existe outra nota para o número (539 com a chave extraída do xMotivo, ou digVal diferente), `sem-prova` diz que a chave está autorizada e o protocolo não traz o `digVal` para provar que é esta nota (não reenvie, não descarte, não guarde sem conferir) e `indefinida` pede nova tentativa mais tarde.

Pedido de evento sem resposta, ou respondido com 573, 580 ou 999, pode ter sido registrado; o `cStat` sozinho não prova que foi este evento. `recuperarEventoRegistrado(client, chave, tpEvento, nSeqEvento?, { signal }?)` consulta a chave e devolve o `procEventoNFe` que a SEFAZ tem (`registrado: true`, com `nProt`, `dhRegEvento` e o `retEvento`), ou `registrado: false` com a consulta, que pode ter sido só indecisa.

Quem guardou só o `nfeProc` tira dele a NF-e assinada com `nfeAssinadaDoProc(xml)`: a fatia sai com os bytes assinados e, quando a `NFe` herdava o `xmlns` do envelope (proc montado por outro emissor), com o namespace declarado na própria raiz, que é o que `consultar`, `resolverEnvioSemResposta` e `retomar` exigem. O C14N do `infNFe` não muda, então a assinatura confere dentro e fora do proc.

## Lacunas conhecidas

- Exigência de infRespTec e CSRT por UF só tem PR com fonte; as demais UFs estão no padrão opcional (`opcoes.exigencias` sobrepõe).
- O emissor não usa o EPEC nem o formulário de segurança sozinho: quem emite escolhe a forma e guarda os documentos.
- NFC-e: as listas de CFOP e CST aceitas (I08-150, N12-30, N12-40) têm exceções por UF que mudam a cada versão da NT 2023.003 e ficam com a SEFAZ; também ficam com ela as regras opcionais por UF (limite de valor da W16-30, endereço na W16-60, bandeira do cartão da YA06-10, tabelas de NCM e unidade). O QR Code versão 100 não é montado.

## Ponta a ponta contra a SEFAZ simulada

`test/e2e/sefaz-sim.test.ts` sobe o `@sinete/sefaz-sim` em HTTPS com mTLS (AC, e-CNPJ e certificado do servidor gerados na hora) e usa o `criarTransporte` real. O cliente resolve os endpoints pelos dados do transporte, como em produção; o `redirecionarParaSim` do simulador troca só a URL. Cobre status, autorização síncrona e assíncrona com recibo, envio sem resposta resolvido pelo `resolverEnvioSemResposta` (timeout, 204, 539 e 217), CC-e com sequência, cancelamento, manifestação no AN, distribuição ao destinatário, inutilização, consulta cadastro, contingência SVC-AN, transmissor terceiro e a rejeição 213 enriquecida pelo `@sinete/rejeicoes`. Roda no `bun run check`.

## Checagem local contra o corpus

`bun packages/nfe/test/golden/golden.ts` remonta a entrada de cada NF-e do corpus local (`~/.local/state/sinete/corpus`, nunca no repo) e roda o builder com os valores informados e com os derivados removidos. Grava só agregados em `~/.local/state/sinete/results/nfe-golden.json`. Não roda no CI.
