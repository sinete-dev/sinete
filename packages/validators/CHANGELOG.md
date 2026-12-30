# @sinete/validators

## 0.3.2

### Patch Changes

- 9adb2b4: A chave da Nota Fiscal Fácil (`tpEmis` 3) com emitente pessoa física é aceita em qualquer série. A NT 2021.002 v1.12 (item 2.1, RV BA02-30 e P12-26) põe o ano na série e identifica o emitente pelo 5º dígito do número (1 é CNPJ, 2 é CPF), e `lerChaveAcesso` exigia CNPJ de 0 a 909. Com isso, a consulta, a manifestação e a referência a essas notas eram recusadas com `chave_emitente_invalido` antes de chegar à SEFAZ. `cpf` e `cnpj` da chave lida seguem a mesma regra. Chave de `tpEmis` 3 anterior a abril de 2021 é do SCAN e continua pela série.

## 0.3.1

### Patch Changes

- 9ae4365: A chave de CT-e e de CT-e OS autorizado na SVC-SP (`tpEmis` 8) passa a ser aceita.
  
  - `@sinete/validators`: o `lerChaveAcesso` recusava o `tpEmis` 8 com `chave_tpemis_invalido` em qualquer modelo. Ele passa a valer nos modelos 57 e 67, e segue recusado nos outros.
  - `@sinete/mdfe`: o MDF-e que relaciona um CT-e desses monta, em vez de parar em `chave_invalida`.
- Updated dependencies [2aa87af]
- Updated dependencies [8e0d564]
  - @sinete/core@0.4.0

## 0.3.0

### Minor Changes

- adb6148: Tabela de CFOP do Portal da NF-e no `@sinete/validators` (`indicadoresCfop`, `TABELA_CFOP`; IT 2023.002 v2.10). Com ela, o `montarNfe` confere antes de assinar o CFOP de devolução fora da devolução (I08-144, rejeição 328) e o CST com destinatário não contribuinte (N12-70, rejeição 508, com as exceções da NT 2023.001 e da NT 2023.003), e o `@sinete/sefaz-sim` recusa os dois casos com o mesmo código.

### Patch Changes

- e6c8f28: NF-e com DANFE Simplificado Tipo 2 (`tpImp` 6, NT 2026.002 v1.11): o `montarNfe` gera o `infNFeSupl` com o QR Code versão 3 na URL da NFC-e da UF, recusa a versão 2 (672) e aceita a contingência off-line (`tpEmis` 9) nela; a chave de acesso passa a aceitar `tpEmis` 9 no modelo 55. O `@sinete/sefaz-sim` deixa de recusar o `infNFeSupl` da NF-e (393, que saiu da NT), exige o QR Code na NF-e Tipo 2 (394) e confere a versão (672). O catálogo do `@sinete/rejeicoes` ganha o 672 (ZX02-220), e o `campoVolatil` do emissor acompanha.

## 0.2.1

### Patch Changes

- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/core@0.3.0

## 0.2.0

### Minor Changes

- ae8ab90: Nomes da API pública em português (ADR 0015, fase 1). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `caepfCheckDigits` | `calcularDvCaepf` |
  | `formatCaepf` | `formatarCaepf` |
  | `isValidCaepf` | `caepfValido` |
  | `parseCaepf` | `lerCaepf` |
  | `ChaveAcessoParts` | `PartesChaveAcesso` |
  | `ChaveParseOptions` | `LerChaveAcessoOpcoes` |
  | `buildChaveAcesso` | `montarChaveAcesso` |
  | `chaveAcessoCheckDigit` | `calcularDvChaveAcesso` |
  | `formatChaveAcesso` | `formatarChaveAcesso` |
  | `isValidChaveAcesso` | `chaveAcessoValida` |
  | `parseChaveAcesso` | `lerChaveAcesso` |
  | `cnpjCheckDigits` | `calcularDvCnpj` |
  | `formatCnpj` | `formatarCnpj` |
  | `isAlphanumericCnpj` | `cnpjAlfanumerico` |
  | `isValidCnpj` | `cnpjValido` |
  | `parseCnpj` | `lerCnpj` |
  | `ParseOptions` | `LerOpcoes` |
  | `cpfCheckDigits` | `calcularDvCpf` |
  | `formatCpf` | `formatarCpf` |
  | `isValidCpf` | `cpfValido` |
  | `parseCpf` | `lerCpf` |
  | `IeCheck` | `CalculoDvIe` |
  | `IeParseOptions` | `LerIeOpcoes` |
  | `IeRange` | `FaixaIe` |
  | `IeTableInfo` | `DescricaoTabelaIe` |
  | `IeUfRule` | `RegraIeUf` |
  | `IeVariant` | `VarianteIe` |
  | `completeIe` | `completarIe` |
  | `formatIe` | `formatarIe` |
  | `IE_TABLE` | `TABELA_IE` |
  | `ieCheckDigits` | `calcularDvIe` |
  | `ieRule` | `regraIe` |
  | `isIeIsento` | `ieIsenta` |
  | `isValidIe` | `ieValida` |
  | `parseIe` | `lerIe` |
  | `ValidationIssueCode` | `CodigoOcorrencia` |
  | `VALIDATION_ISSUE_CODES` | `CODIGOS_OCORRENCIA` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `ChaveAcesso` | `layout` | `leiaute` |
  | `LerChaveAcessoOpcoes` | `checkEmitente` | `conferirEmitente` |
  | `LerChaveAcessoOpcoes` | `clock` | `relogio` |
  | `LerChaveAcessoOpcoes` | `layout` | `leiaute` |
  | `CNPJ_ALFANUMERICO_VIGENCIA` | `source` | `fonte` |
  | `LerOpcoes` | `path` | `caminho` |
  | `FaixaIe` | `slice` | `posicoes` |
  | `FaixaIe` | `min` | `minimo` |
  | `FaixaIe` | `max` | `maximo` |
  | `FaixaIe` | `add` | `acrescimo` |
  | `FaixaIe` | `map` | `troca` |
  | `CalculoDvIe` | `at` | `posicao` |
  | `CalculoDvIe` | `over` | `posicoesSomadas` |
  | `CalculoDvIe` | `weights` | `pesos` |
  | `CalculoDvIe` | `mod` | `modulo` |
  | `CalculoDvIe` | `result` | `resultado` |
  | `CalculoDvIe` | `map` | `troca` |
  | `CalculoDvIe` | `digitSum` | `somarAlgarismos` |
  | `CalculoDvIe` | `times` | `multiplicador` |
  | `CalculoDvIe` | `add` | `acrescimo` |
  | `CalculoDvIe` | `ranges` | `faixas` |
  | `VarianteIe` | `length` | `tamanho` |
  | `VarianteIe` | `pattern` | `padrao` |
  | `VarianteIe` | `mask` | `mascara` |
  | `VarianteIe` | `legacy` | `legado` |
  | `VarianteIe` | `checks` | `digitosVerificadores` |
  | `RegraIeUf` | `sources` | `fontes` |
  | `RegraIeUf` | `notes` | `notas` |
  | `RegraIeUf` | `variants` | `variantes` |
  | `DescricaoTabelaIe` | `schemaVersion` | `versaoDoFormato` |
  | `DescricaoTabelaIe` | `version` | `versao` |
  | `DescricaoTabelaIe` | `sources` | `fontes` |
  | `InscricaoEstadual` | `kind` | `tipo` |
  | `InscricaoEstadual` | `value` | `valor` |
  | `InscricaoEstadual` | `formatted` | `formatada` |
  | `InscricaoEstadual` | `variant` | `variante` |
  | `InscricaoEstadual` | `legacy` | `legado` |
  | `LerIeOpcoes` | `allowIsento` | `aceitarIsento` |
  | `LerIeOpcoes` | `allowLegacy` | `aceitarLegado` |
  
  Valores de união literal e textos:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `CalculoDvIe` | `'complement'` | `'complemento'` |
  | `CalculoDvIe` | `'remainder'` | `'resto'` |
  
  Chaves dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/ie.json` | `schemaVersion` | `versaoDoFormato` |
  | `data/ie.json` | `version` | `versao` |
  | `data/ie.json` | `sources` | `fontes` |
  | `data/ie.json` | `notes` | `notas` |
  | `data/ie.json` | `variants` | `variantes` |
  | `data/ie.json` | `length` | `tamanho` |
  | `data/ie.json` | `pattern` | `padrao` |
  | `data/ie.json` | `mask` | `mascara` |
  | `data/ie.json` | `legacy` | `legado` |
  | `data/ie.json` | `checks` | `digitosVerificadores` |
  | `data/ie.json` | `at` | `posicao` |
  | `data/ie.json` | `over` | `posicoesSomadas` |
  | `data/ie.json` | `weights` | `pesos` |
  | `data/ie.json` | `mod` | `modulo` |
  | `data/ie.json` | `result` | `resultado` |
  | `data/ie.json` | `map` | `troca` |
  | `data/ie.json` | `digitSum` | `somarAlgarismos` |
  | `data/ie.json` | `times` | `multiplicador` |
  | `data/ie.json` | `add` | `acrescimo` |
  | `data/ie.json` | `ranges` | `faixas` |
  | `data/ie.json` | `slice` | `posicoes` |
  | `data/ie.json` | `min` | `minimo` |
  | `data/ie.json` | `max` | `maximo` |
  
  Valores dos JSON de dados:
  
  | Arquivo | Antigo | Novo |
  |---|---|---|
  | `data/ie.json` | `'complement'` | `'complemento'` |
  | `data/ie.json` | `'remainder'` | `'resto'` |
  
  Também mudam nesta versão:
  
  - Parâmetros: `lerX(entrada, opcoes?)`, `formatarX(valor)`, `calcularDvIe(valor, calculo)`, `montarChaveAcesso(partes)`, `completarIe(base, uf, idDaVariante?)`.
  - `src/data/ie.json`: as chaves seguem a tabela acima, e o `notes` do topo virou `notas`.

### Patch Changes

- 4a3d258: `lerChaveAcesso` decide pela série quando as 14 posições do emitente formam ao mesmo tempo um CNPJ válido e `000` seguido de um CPF válido (cerca de 1,4% dos CPFs): nas séries de pessoa física (910 a 969) devolve só o `cpf`, nas de CNPJ só o `cnpj`. Antes devolvia os dois, e o cliente da NF-e tomava o CNPJ como autor dos eventos do emitente, recusando o cancelamento e a CC-e de um produtor pessoa física com `autor_difere_do_emitente` (P12-44).
- Updated dependencies [ae8ab90]
  - @sinete/core@0.2.0

## 0.1.0

### Minor Changes

- 515861a: Primeira versão: CPF, CNPJ numérico e alfanumérico, CAEPF, chave de acesso com CNPJ alfanumérico e inscrição estadual das 27 UFs com regras por UF em dados versionados.
- 515861a: `parseChaveAcesso` no modo emissão aceita a NFC-e de emitente pessoa física nas séries 920 a 969 (NT 2023.002 v1.01, itens 2.1 e 4.1) e recusa a faixa 910 a 919, que é da NFA-e emitida no site do Fisco. Antes, toda NFC-e com CPF na chave era recusada pela RV C02a-04 do MOC 7.0, que a NT substituiu.

### Patch Changes

- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/core@0.1.0
