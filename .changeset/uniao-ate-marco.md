---
'@sinete/ibs-cbs': patch
'@sinete/nfe': patch
'sinete': patch
---

**Venda à União em janeiro e fevereiro de 2027 (`tpEnteGov` 1): a CBS sai 10,4%, e não 10,5%.** A NT 2025.002 v1.62 (24/12/2026) só pede a soma da CBS com o IBS na alíquota da CBS para a nota emitida a partir de 01/03/2027 (UB56-20, exceção 6). Pelo texto dela, a nota que a 0.10.0 monta no regime padrão e no `'2027'` seria recusada com 1037. Agora cada tributo sai com a própria alíquota até 28/02/2027: CBS de 10,4% e IBS de 0,05% e 0,05%, com o redutor de 39,7%.

- Quem passou a usar `'misto'` nessa venda pode voltar ao padrão, com `pRedutor` `'39.7'`.
- **Vale o dia da emissão, como na NT,** e não o do fato gerador. `calcular` lê o dia em `tempo.emissao`, e `calcularEm` ganhou a opção `emissao`. A devolução e as outras notas que seguem a de origem repetem as alíquotas dela, pelo mês de emissão que está na chave referenciada. Uma nota só para vendas emitidas antes e depois de 01/03/2027 é recusada com `combinacao_invalida`: separe em duas.
- Estado, Distrito Federal, Município, consórcio público e Comitê Gestor não mudam.
