---
'@sinete/nfe': minor
'sinete': minor
---

Crédito presumido do IBS e da CBS na classificação do item: `ibsCbs.classificacao.gCredPresOper` leva o código (`cCredPres`), a base e os percentuais, a condição suspensiva e a declaração de pagamento ao fornecedor. O sinete calcula os valores, deduz do IBS do item o que a tabela do governo manda deduzir e confere o grupo. Antes, só o grupo `IBSCBS` pronto levava o crédito. Sem o campo, a nota sai como antes.

Avisos novos: `credito_presumido_a_conferir` (devolução com crédito presumido e compra de bem usado com o crédito fora da condição suspensiva) e `icms_com_ibs_deduzido` (com `ibsCbsNaBaseDoIcms: true`, a base do ICMS leva o IBS já deduzido). São casos que nenhuma regra publicada resolve, e o valor não muda.

O `cCredPres` sozinho continua recusado com `ibscbs_nao_suportado`, e a mensagem aponta o campo novo. Quem implementa uma calculadora própria recebe `gCredPresOper` em `PedidoIbsCbsItem` e precisa aplicá-lo.
