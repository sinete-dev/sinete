---
'@sinete/nfe': minor
'sinete': minor
---

`montarNfe` lê o dia do fato gerador no fuso do `dhEmi`, o da UF do emitente, para as alíquotas de IBS e CBS, as regras da NT e o total da nota.

Antes, o cálculo usava o dia de Brasília. Uma nota do Amazonas emitida às 23h30 de 31/12/2026 saía com a CBS de 10,40% de 2027 e com os tributos no total. Agora sai com 0,90% e sem eles, como o documento datado de 2026. Muda só a última hora do dia, ou as duas últimas no Acre, de quem emite fora do horário de Brasília.

A NT não diz em que fuso a SEFAZ lê a data. O sinete segue a data escrita no documento. **Quem tem calculadora própria** precisa ler o dia no fuso de `PedidoIbsCbsNota.deslocamentoMin`, que é novo: o total da nota segue esse dia. O `deslocamentoMin` da `calculadoraIbsCbs` só vale para o pedido que não traz o fuso, e deixa de mudar o cálculo da nota do `montarNfe`.
