---
'@sinete/nfe': minor
'sinete': minor
---

NF-e: a conferência do regime do Simples Nacional não alcança mais a nota de entrada, que não é fornecimento de quem a emite (NT 2026.005 v1.01, item 2.3).

- **Importação** (`tpNF` 0 com CFOP 3xxx): o optante informa a tributação regular, porque o IBS e a CBS dela ficam fora do Simples (LC 123/2006, art. 13, § 1º, XII-A, "a"). Com ela, a nota sai sem recusa nem aviso. Com o `gTribSN`, ou sem a tributação regular, sai com o aviso `simples_entrada_a_conferir`.
- **Outras entradas do optante:** a NT não diz como preencher, e a diferença para a tabela vira o mesmo aviso. Seguem recusados o MEI com o grupo, o `gTribSN` em quem não o informa ou na CST 620, e a combinação de `CRT` e `tpRegimeIBSCBS` que não existe. As notas de crédito e de débito continuam conferidas pela tabela.
- **Devolução a outro emitente**, com o IBS e a CBS calculados e fato gerador a partir de 01/03/2027, traz o aviso `devolucao_a_conferir`: o regime do fornecedor não está na nota, e o item tem de repetir os grupos dela. Com o grupo pronto não há aviso.
