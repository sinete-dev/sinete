---
'@sinete/core': minor
'@sinete/ibs-cbs-dados': patch
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'@sinete/emissor': patch
'@sinete/da': patch
'@sinete/rejeicoes': patch
'sinete': minor
---

Regime da CBS e do IBS de 01/01 a 28/02/2027, escolhido em `regimeDaVirada` no `montarNfe` (no emissor, em `montagem`). O padrão mudou.

**Quem vende a governo: o redutor de janeiro e fevereiro mudou.** A nota da 0.9.1 mandava informar `gCompraGov.pRedutor` 39,7 na nota de 2027. No padrão novo, esse valor é recusado na montagem com `ibscbs_redutor_divergente`. Informe pelo regime da nota:

| Fato gerador | `'2026'` (padrão) e `'misto'` | `'2027'` |
| --- | --- | --- |
| 01/01 a 28/02/2027 | `'0'` | `'39.7'` |
| 01/03 a 31/12/2027 | `'39.7'` | `'39.7'` |

**Se a SEFAZ recusar o regime, a troca é de configuração, sem versão nova.** Mude `montagem.regimeDaVirada` e recrie o emissor:

| Regime em uso | Rejeição | Mude para |
| --- | --- | --- |
| `'2026'` | 1026 ou 1036 | `'misto'` |
| `'misto'` | 1037 | `'2027'`, que cobra a CBS de 10,4% do cliente: decida com a contabilidade |
| `'misto'` ou `'2027'` | 1026 ou 1036 | `'2026'` |
| `'2027'` | 1037 | `'misto'` |
| `'2026'` ou `'misto'`, na venda a governo com `tpEnteGov` de 1 a 4 | 1037 | `'2027'`, com `pRedutor` 39,7. A 1026 e a 1036 não se aplicam a ela |

A nota `recusado` sai de novo com o mesmo número. A que ficou `pendente` depois de um envio sem resposta não muda de regime. No `'2027'`, o caixa passa a cobrar o `vNFTot`, para não receber 865 nem 869. A página nova do guia, `como-fazer/trocar-regime-da-virada.md`, traz o passo a passo e o que fazer com a nota já autorizada no regime errado.

**O regime de cada nota:**

| Valor | CBS | IBS da UF e do Município | Somam no `vNFTot` |
| --- | --- | --- | --- |
| `'2026'` (padrão) | 0,9% | 0,1% e 0% | não |
| `'2027'` | 10,4% | 0,05% e 0,05% | sim |
| `'misto'` | 0,9% | 0,05% e 0,05% | não |

- **O padrão segue o STF.** Na ADI 8.053 (decisão de 21/12/2026, sujeita ao referendo do Plenário), o regime de 31/12/2026 continua até 28/02/2027. Antes, o pacote aplicava as alíquotas de 2027 desde 01/01.
- **A NT 2025.002 v1.61 ainda pede as alíquotas de 2027 em janeiro.** Pelo texto dela, a SEFAZ recusa a nota comum do regime `'2026'` com 1026, 1036 e 1037, e a do `'misto'` com 1037. `NfeMontada.virada` traz o regime usado e essas rejeições, `validar` as devolve em `recusasPelaNt`, e o emissor avisa no log. Conferido em 23/12/2026.
- **Um valor só para a nota inteira:** cálculo, `vItem`, `vNFTot`, pagamento, troco, compra governamental, crédito presumido e regras da NT. Fora do período, nenhum valor muda nada.
- Na nota normal do período, um grupo com alíquotas de outro regime gera a ocorrência `ibscbs_regime_divergente`, venha ele pronto (`ibsCbs.grupo`), de uma calculadora própria ou de alíquota informada. Nas notas que aceitam `origemIbsCbs` e não a informam, só a CBS de 2027 num regime que não soma é recusada. Uma calculadora própria precisa seguir `nota.regimeDaVirada`.
- **Devolução e retorno seguem a nota de origem** (LC 214/2025, art. 17). Informe a data e o regime dela em `origemIbsCbs`, campo novo de `DadosNfe`: `origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027' }`. O `regime` é obrigatório quando a origem é de 01/01 a 28/02/2027. Ele decide as alíquotas e se elas somam no total, seja qual for o regime de quem devolve. Sem ele, a devolução, o retorno, o complemento e as notas de multa e juros e de redução de valores emitidos a partir de 01/01/2027 trazem o aviso `devolucao_sem_origem`, também com grupo pronto, porque o total soma ou não os tributos pela data.
- A forma da CBS monofásica (CST 620) segue o regime: por percentual nos que mantêm a CBS de 2026, com UB95a-20 e UB100-10 em `recusasPelaNt`, e por unidade no `'2027'`. `formasDaMonofasia` recebe o regime. No grupo pronto e no de uma calculadora própria, a forma da CBS de outro regime gera `ibscbs_regime_divergente`.
- As dicas das rejeições 1026, 1036 e 1037 citam o regime.
- `calcular`, `calcularEm`, `validar`, `dataset.em` e os provedores de alíquota recebem o mesmo valor. Quem os chama direto precisa repetir o regime em todos.
- DANFSe: a linha de PIS e COFINS sai também em janeiro e fevereiro de 2027.
