---
'@sinete/ibs-cbs': minor
'@sinete/nfe': minor
'@sinete/emissor': patch
'sinete': minor
---

Monofasia de combustíveis no IBS e na CBS (CST 620), que antes era recusada com `ibscbs_regime_nao_suportado`.

- `@sinete/nfe`: `ibsCbs.classificacao.gIBSCBSMono` recebe bases, quantidades e alíquotas com os nomes do leiaute, e a montagem calcula os valores, os totais e a diferença de mistura de biocombustível. As alíquotas são sempre informadas, porque o sinete não traz a tabela por produto, e saem em `aliquotasInformadas` com o `campo` novo. O `tributo` dela ganha o valor `IBS`, para a alíquota que não se divide entre UF e município. Quem implementa uma calculadora própria recebe o campo em `PedidoIbsCbsItem.gIBSCBSMono` e precisa devolver o grupo.
- `@sinete/ibs-cbs/calcular`: `ItemClassificado.monofasia`, o grupo `gIBSCBSMono` no item, `gMono` nos totais e `formasDaMonofasia`. O item da CST 620 sem `monofasia` agora falha com `ibscbs_classificacao_invalida`. O diferimento (620003) segue com `ibscbs_regime_nao_suportado`.
- `@sinete/ibs-cbs/validar`: regras UB13-39, UB85a a UB104 e W58-10 a W59d-10. Quem valida grupos prontos da CST 620 pode ver violações que antes não eram conferidas. Devolução e complemento só podem levar a CBS por percentual quando a nota de origem é anterior a 2027, e a data chega à calculadora em `PedidoIbsCbsNota.emissaoReferenciada`, tirada da chave referenciada. O `IBSCBSTot` pode vir sem `gIBS` e `gCBS`, como na nota só com itens monofásicos.
