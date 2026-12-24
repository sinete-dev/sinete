# tools/ibs-cbs-dados

Gera o dataset do `@sinete/ibs-cbs-dados` (`packages/ibs-cbs-dados/src/data/`) e a tabela do `@sinete/ibs-cbs/aliquotas` (`packages/ibs-cbs/src/aliquotas/data/rates.json`) a partir do módulo offline da Calculadora da RFB e das planilhas do IT, e compara versões. Workspace privado, nunca publicado. Decisão e evidência em `docs/adr/0007-rtc-dados-e-oraculo.md`.

## Uso

```sh
bun tools/ibs-cbs-dados/extract.ts                   # baixa (ou lê do cache), confere os hashes e grava os JSON
bun tools/ibs-cbs-dados/extract.ts --check           # não grava; falha se o gerado diferir do versionado
bun tools/ibs-cbs-dados/extract.ts --check --verify-layer   # também confere o diff_id da camada da imagem do oráculo
bun tools/ibs-cbs-dados/curadoria.ts [--check]       # refaz só as tabelas curadas e o manifesto, sem o zip da Calculadora
bun tools/ibs-cbs-dados/diff.ts                      # diff semântico: git:HEAD x árvore de trabalho
bun tools/ibs-cbs-dados/diff.ts git:main packages/ibs-cbs-dados/src/data --json
```

Requer `unzip`, `tar`, `gunzip`, `shasum` e `sqlite3`. O cache fica em `$SINETE_IBS_CBS_CACHE` (padrão `~/.cache/sinete/ibs-cbs`); `--calculadora-zip` e `--it-*` apontam para arquivos já baixados.

## Fontes fixadas

`sources.json` fixa a Calculadora (URL, sha256 do zip, do `calculadora.tar.gz`, do `codigo-fonte-backend.zip` e do `.db`, `diff_id` da camada, `versaoDb`, `versaoApp` e o `segundoCaminho`) e as planilhas do IT 2025.002 (cClassTrib e cCredPres) e do IT 2026.002 (alíquotas da CBS). Arquivo com hash diferente falha. Trocar de versão é mudar `sources.json` no mesmo commit que os JSON gerados, com a saída do `diff.ts` no PR. O `diff_id` é `sha256:` mais o sha256 do `calculadora.tar.gz` descomprimido (`gunzip -c calculadora.tar.gz | shasum -a 256`), e o `versaoApp` é o `info.app.version` do `application-offline.yml` de dentro do `api-regime-geral.jar`, o mesmo que o `/dados-abertos/versao` do contêiner devolve. Junto com o pin, o `calculadora` de `tools/ibs-cbs-oraculo/ledger.json` muda e as fixtures do oráculo são regravadas (`--record`), porque os testes conferem a versão delas. O zip, a imagem e os JARs nunca entram no repo.

## Método

1. Extrai as tabelas do SQLite embarcado e, por um segundo caminho, de um SQLite reconstruído das migrações Flyway do código-fonte do mesmo zip. Os dois precisam dar os mesmos JSON (`--skip-flyway` pula, só para desenvolvimento). Desde a V0058 o `codigo-fonte-backend.zip` não traz mais as migrações, só o próprio `.db`; o pin diz isso em `segundoCaminho` (`db-do-codigo-fonte`), e o segundo caminho passa a conferir que o `.db` do código-fonte é o mesmo do rootfs, o que não é uma reconstrução independente. A V0074 voltou a trazer as migrações, mas o `.db` distribuído sai com vigências antecipadas para teste pelo `afterMigrate.sql` (`migracoes-com-antecipacao`): o dataset sai das migrações sem esse script, e as migrações com ele têm de dar o `.db` distribuído. Ao trocar de versão, leia o `versoes.txt` do zip e o `afterMigrate.sql`.
2. Junta as planilhas do IT e confronta com a Calculadora: divergência fora de `conflicts.json` falha, e entrada de `conflicts.json` que deixou de divergir também. Em conflito o dataset segue a Calculadora; cada entrada diz por que isso não muda cálculo nem XML. As exceções existem porque o IT costuma sair antes da Calculadora: a entrada com `segue: "it"` (indicador de DF-e que o IT mudou depois) usa o valor do IT, e o código que só o IT tem entra por `so-no-it.json`, com o tratamento do cálculo de um código semelhante e o motivo. O extrator falha quando a Calculadora passa a trazer o código, para a entrada sair.
3. Grava JSON canônico (chaves ordenadas, decimais como string), formatado pelo Biome do repo, com `manifest.json` (fontes, hashes, `sha256DoDataset` sobre o JSON canônico). A formatação não muda os hashes.
4. `rates.json` é a curadoria das alíquotas com fonte legal (as de teste de 2026, o IBS de 2027 e 2028 da LC 214/2025, a CBS de 2027 da Resolução do Senado 61/2026, o resto `desconhecida`).
5. `redutor.json` é a curadoria do redutor de compras governamentais (LC 214/2025, arts. 370 e 472), no lugar da linha da Calculadora, que traz 0 sem data de fim. Ano sem redutor fixado fica fora. Se uma Calculadora nova trouxer valor diferente de 0 que contrarie a curadoria, o extrator falha.

O `curadoria.ts` grava os passos 4 e 5 com o mesmo código do extrator, sobre as outras tabelas versionadas (que ele confere contra os hashes do manifesto). Existe porque a URL oficial só guarda a Calculadora corrente: sem o zip fixado no cache, uma resolução do Senado não teria como entrar.

`diff.ts` lê cada lado de um diretório ou de `git:<ref>` e usa o `compararDatasets` do pacote: registros incluídos, removidos e alterados por tabela, com o tipo da mudança.
