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

**Em janeiro e fevereiro, o cliente não paga IBS e CBS.** A nota sai com CBS de 10,4% e IBS de 0,1%, com os redutores, como pede o [comunicado conjunto do Comitê Gestor do IBS e da Receita Federal de 23/12/2026](https://www.gov.br/fazenda/pt-br/canais_atendimento/imprensa/notas-conjuntas/comite-gestor-do-IBS-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria), e os dois ficam fora do `vItem` e do `vNFTot`. A 0.9.1 já destacava essas alíquotas, mas as somava no total desde 01/01/2027: uma venda de 100,00 na alíquota geral saía por 110,50. A soma agora começa em 01/03/2027, com a cobrança (STF, ADI 8.053, decisão de 21/12/2026, sujeita ao referendo do Plenário).

**Não somar é leitura do sinete, apoiada no comunicado, e não na NT.** O comunicado diz que o destaque é teste, "sem incidência ou recolhimento" até 28/02/2027, e não fala do total. Pesam contra a NT 2026.008 v1.02 (página 4: o `vItem` leva "o valor total do item, incluindo todos os tributos") e a NT 2025.002 v1.61 (grupo W34: IBS e CBS "devem ser adicionados ao valor total da NF"). Nenhuma regra em produção no período recusa o total sem a soma: a que a confere, VB01-10, não tem data. Nada disso foi provado com uma nota enviada à SEFAZ. Conferido em 24/12/2026.

**O regime de cada nota:**

| Valor | CBS | IBS da UF e do Município | Somam no `vNFTot` | `pRedutor` na venda a governo |
| --- | --- | --- | --- | --- |
| `'2027-sem-soma'` (padrão) | 10,4% | 0,05% e 0,05% | não | `'39.7'` |
| `'2027'` | 10,4% | 0,05% e 0,05% | sim | `'39.7'` |
| `'2026'` | 0,9% | 0,1% e 0% | não | `'0'` |
| `'misto'` | 0,9% | 0,05% e 0,05% | não | `'0'` |

**Se a SEFAZ recusar o regime, a troca é de configuração, sem versão nova.** O comunicado promete ajustar as normas técnicas. Mude `montagem.regimeDaVirada` e recrie o emissor:

| Regime em uso | Rejeição | Mude para |
| --- | --- | --- |
| `'2027-sem-soma'` | 1105: a SEFAZ passou a exigir a soma no item | `'2027'`, que cobra IBS e CBS do cliente: decida com a contabilidade |
| `'2027'` | 1105 | `'2027-sem-soma'` |
| `'2027-sem-soma'` ou `'2027'` | 1037 | `'misto'` |
| `'2027-sem-soma'`, `'2027'` ou `'misto'` | 1026 ou 1036 | `'2026'` |
| `'2026'` | 1026 ou 1036 | `'2027-sem-soma'` |
| `'misto'` | 1037 | `'2027-sem-soma'` |

A nota `recusado` sai de novo com o mesmo número. A que ficou `pendente` depois de um envio sem resposta não muda de regime. No `'2027'`, o caixa passa a cobrar o `vNFTot`, para não receber 865 nem 869. Na venda a governo, o `pRedutor` do outro grupo é recusado na montagem com `ibscbs_redutor_divergente`. A página nova do guia, `como-fazer/trocar-regime-da-virada.md`, traz o passo a passo e o que fazer com a nota já autorizada que cobrou os tributos.

- **`'2026'` e `'misto'` avisam.** Eles destacam uma alíquota diferente da que o comunicado pede, e a nota traz o aviso novo `regime_fora_do_comunicado`. Pelo texto da NT 2025.002 v1.61, a SEFAZ recusa a nota comum do `'2026'` com 1026, 1036 e 1037, e a do `'misto'` com 1037. `NfeMontada.virada` traz o regime usado e essas rejeições, `validar` as devolve em `recusasPelaNt`, e o emissor avisa no log.
- **Um valor só para a nota inteira:** cálculo, `vItem`, `vNFTot`, pagamento, troco, compra governamental, crédito presumido e regras da NT. Fora do período, nenhum valor muda nada.
- Na nota normal do período, um grupo com alíquotas que não são as do regime gera a ocorrência `ibscbs_regime_divergente`, venha ele pronto (`ibsCbs.grupo`), de uma calculadora própria ou de alíquota informada. Nas notas que aceitam `origemIbsCbs` e não a informam, só a CBS de 2027 no `'2026'` ou no `'misto'` é recusada. Uma calculadora própria precisa seguir `nota.regimeDaVirada`.
- **Devolução e retorno seguem a nota de origem** (LC 214/2025, art. 17). Informe a data e o regime dela em `origemIbsCbs`, campo novo de `DadosNfe`: `origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027-sem-soma' }`. O `regime` é obrigatório quando a origem é de 01/01 a 28/02/2027. Ele decide as alíquotas e se elas somam no total, seja qual for o regime de quem devolve. A nota que a 0.9.1 emitiu nesse período é do `'2027'`. Sem a origem, a devolução, o retorno, o complemento e as notas de multa e juros e de redução de valores emitidos a partir de 01/01/2027 trazem o aviso `devolucao_sem_origem`, também com grupo pronto, porque o total soma ou não os tributos pela data.
- **A nota de janeiro para operação de dezembro** só é montada com `regimeDaVirada: '2026'`, informado nela. A 0.9.1 já a recusava.
- A forma da CBS monofásica (CST 620) segue o regime: por unidade no padrão e no `'2027'`, e por percentual nos que mantêm a CBS de 2026, com UB95a-20 e UB100-10 em `recusasPelaNt`. `formasDaMonofasia` recebe o regime. No grupo pronto e no de uma calculadora própria, a outra forma da CBS gera `ibscbs_regime_divergente`.
- As dicas das rejeições 1026, 1036, 1037 e 1105 citam o regime.
- `calcular`, `calcularEm`, `validar`, `dataset.em` e os provedores de alíquota recebem o mesmo valor. Quem os chama direto precisa repetir o regime em todos.
- DANFSe: a linha de PIS e COFINS sai também em janeiro e fevereiro de 2027, porque os dois continuam até a CBS ser cobrada.
- **NFS-e:** quem calcula é a Sefin, e o `regimeDaVirada` não a alcança. O guia passa a dizer que, até 28/02/2027, se cobra pelo `vLiq`, porque a regra publicada soma IBS e CBS no `vTotNF`.
- **Imposto Seletivo:** o destaque começa em 01/03/2027. O sinete não o acrescenta sozinho em nenhuma data.
