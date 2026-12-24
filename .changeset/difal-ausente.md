---
"@sinete/nfe": minor
"sinete": minor
---

`montarNfe` recusa a venda interestadual a consumidor final não contribuinte sem o DIFAL (`icmsUfDest`), rejeição 694, e a IE do emitente `ISENTO`, rejeição 554. Antes, as duas notas eram montadas e a SEFAZ as rejeitava. As exceções da regra continuam passando: Simples Nacional, remessa e retorno, CST 40 e 41, combustível derivado de petróleo, entrega na UF do emitente e as demais do ADR 0012.

A chave de `gCompraGov.refDFeAnt` e do `gPagAntecipado` do cabeçalho aceita espaços e pontuação, como a de `referenciadas`, e vai limpa para o XML.
