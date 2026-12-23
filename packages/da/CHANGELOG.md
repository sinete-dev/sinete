# @sinete/da

## 0.5.0

### Minor Changes

- fcbf9a2: `@sinete/da`: `daEvento` ganha a opção `nomeMunicipio`, a mesma do `danfse`. No encerramento do MDF-e (110112), o `evEncMDFe` só traz o código IBGE do município (`cMun`); com a opção, o documento mostra o nome que ela devolve em "MUNICÍPIO DO ENCERRAMENTO". Sem a opção, ou quando ela devolve `undefined`, a linha continua com o código IBGE, como antes.
- 4de919d: NFS-e Nacional: leiaute 1.02 (NT SE/CGNFS-e 009), em produção desde 08/12/2026 em paralelo ao 1.01. O padrão continua o 1.01.
  
  - `versaoLeiaute: '1.02'` no `montarDps`, no `criarClienteNfse`, nos pedidos de evento e no `criarEmissorNfse`. Em produção, o 1.02 vai para `sefin.nfse.gov.br/v2`. O envio e a retomada seguem a versão da própria DPS. Consulta, evento e PDF por chave de uma nota da outra versão recebem `versaoLeiaute` na chamada.
  - **Ligue o 1.02 em dois passos:** primeiro atualize o pacote em todos os processos que usam o mesmo store, inclusive os jobs de retomada, e só depois, em outro deploy, passe `versaoLeiaute: '1.02'`. Um processo na release anterior retomaria a DPS 1.02 no endereço do 1.01 e poderia tratar como recusada, e descartar, uma nota que foi emitida. Para voltar a uma release anterior, volte antes a opção para o 1.01 e espere as DPS 1.02 pendentes terminarem. A release anterior não cancela, não consulta nem gera o PDF das NFS-e já emitidas no 1.02: para elas, mantenha um processo na release nova.
  - Na entrada, `valores.ajusteBC`, `indDest`, `destinatario`, `ibsCbs.bensMoveis` e `ibsCbs.condominios` são do 1.02, e `valores.deducaoReducao` e `ibsCbs.reembolsos`, do 1.01. O campo da outra versão volta como `campo_proibido`. `ibsCbs.cIndOp` passa a ser opcional no tipo, e a montagem o exige no 1.01.
  - `NfseGerada.nfse` e `NfseConsultada.nfse` passam a ser `NfseLida`, a união das duas formas. Quem lê campos que mudaram de lugar precisa conferir a `versao`, e o código TypeScript que lia esses campos direto pode deixar de compilar. Vale mesmo sem ligar o 1.02.
  - `lerChaveNfse` aceita letras nas 4 últimas posições do código numérico.
  - Transporte: `versao` no `nfseEndpoint`.
  - DANFSe: lê a NFS-e 1.02, com o total de ajustes do ISSQN e do IBS/CBS da NT 008 v1.03.01.
  - Correção no emissor: a DPS de prestador com CNPJ alfanumérico lançava erro depois do envio, na emissão e na retomada, por causa das letras no Id.

### Patch Changes

- d1e0b4f: NF-e e NFC-e no PL_010i, o pacote em produção desde 14/12/2026 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008). O montador escolhe o PL pela data, sem mudança de quem usa.
  
  - Item: `vUnComLiq` e `vProdLiq` (o total `vProdLiqTot` é somado pelo montador), `nDPI`, `cAtivSN`, `identProd`, `gPagAntecipado`, mais de um `DFeReferenciado` e o `indRefPerda`, e `indBemMovelUsado` 2 e 3.
  - Emitente e destinatário: `tpRegimeIBSCBS`, `gIdentificacaoAdicional`, `gContranotaPR` e `cCIBObra`.
  - ICMS previsto no pagamento antecipado (`grupo: 'previstoPagtoAntecip'`), pagamentos vinculados (`gPgtoVinc`), `tpNFDebito` 09 e o total `gTribSN` do Simples Nacional.
  - Em `@sinete/ibs-cbs`, `transferenciaDeCredito` aceita `competApur`, que o PL_010i exige.
  - No objeto montado (`infNFe`), `det[].DFeReferenciado` agora é sempre uma lista. O XML com um só não muda.
  - Campo do PL_010i informado numa data de PL anterior volta como `campo_fora_do_pl`.
- Updated dependencies [d1e0b4f]
- Updated dependencies [c8de048]
- Updated dependencies [656075e]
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
