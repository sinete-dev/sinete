---
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'sinete': minor
---

NF-e e NFC-e: os grupos de IBS e CBS são conferidos contra o regime do emitente (`CRT` e `tpRegimeIBSCBS`), pela NT 2026.005 v1.01, itens 2.1 a 2.4. O optante do Simples Nacional fora do regime regular que informava a classificação comum recebia, sem aviso, a nota com a tributação regular cheia, cobrada do comprador.

- **A partir de 01/03/2027** (Ato Conjunto RFB/CGIBS nº 27/2026), com fato gerador nessa data ou depois, `montarNfe` recusa antes de assinar: a combinação de `CRT` e `tpRegimeIBSCBS` que não existe, o MEI com `IBSCBS`, o `gTribSN` que falta ou sobra, o `gIBSCBS` no `CRT` 1, a falta dele no item tributado dos outros regimes com `gTribSN` e a CBS diferente de zero no `CRT` 2. As ocorrências são `campo_obrigatorio` e `combinacao_invalida`, sem código de rejeição, porque a NF-e não tem um para elas.
- **Antes dessa data a nota sai como hoje**, com o aviso novo `regime_ibs_cbs_divergente` em `NfeMontada.avisos` quando seria recusada em março. Antes do PL_010i não há aviso.
- **Outros avisos novos, a partir de 01/03/2027:** `simples_sem_atividade` (item do optante sem `cAtivSN`) e `simples_sem_grupo` (item sem tributação e sem o `gTribSN`).
- **Devolução e retorno por recusa** repetem os grupos da nota de origem e não são recusados pelo regime de quem emite. Quando a origem é uma venda do próprio emitente e os grupos não são os do regime dele, a nota sai com o aviso novo `simples_origem_divergente`.
- `gruposDoRegime`, `itemTributado` e `SIMPLES_OBRIGATORIO_DESDE`, em `@sinete/ibs-cbs`, trazem a tabela como dado.
