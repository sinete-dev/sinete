---
'@sinete/nfe': minor
'sinete': minor
---

Diferimento do IBS e da CBS na classificação do item: `ibsCbs.classificacao.gDif` leva o percentual de cada tributo (`pDifUF`, `pDifMun` e `pDifCBS`), nas CST 510 e 515. Antes, só o grupo `IBSCBS` pronto permitia um percentual diferente do da tabela do governo. Sem o campo, a nota sai como antes.

Aviso novo `icms_com_ibs_cbs_diferido`: com `ibsCbsNaBaseDoIcms: true`, a base do ICMS calculada leva o IBS e a CBS já sem o valor diferido, e não há fonte que diga se ele também entra. O valor não muda.

Quem implementa uma calculadora própria recebe `gDif` em `PedidoIbsCbsItem` e precisa aplicá-lo.
