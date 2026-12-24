---
'@sinete/nfe': minor
'sinete': minor
---

**Informe o `vBC` na venda a consumidor final com IPI e na importação: sem ele, o valor sai errado.** O cálculo não mudou nesta versão, e a 0.9.1 tem o mesmo problema. A montagem não avisa, e não achamos regra da SEFAZ que confira a base.

- **Venda a consumidor final com IPI:** a base do ICMS soma o IPI (LC 87/1996, art. 13, § 2º). Num item de 15,00 com IPI de 1,50, informe `icms.vBC` 16,50. Sem ele sai 15,00, e o `vICMS` fica menor.
- **Importação:** a base do IPI soma o II (Decreto 7.212/2010, art. 190, I, "a"), e a do ICMS soma II, IPI, IOF, PIS e Cofins da importação, os outros tributos e despesas aduaneiras e o próprio ICMS (LC 87/1996, art. 13, V). Informe `ipi.vBC` e `icms.vBC`. Sem o `ipi.vBC`, o `vIPI` e o `vNF` saem menores.
- **Se IBS e CBS entram na base do ICMS,** o `vBC` informado já tem de trazê-los. `ibsCbsNaBaseDoIcms: true` não os soma a ele.
