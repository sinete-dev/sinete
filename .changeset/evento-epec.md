---
'@sinete/nfe': minor
'@sinete/schemas': minor
'sinete': minor
---

EPEC da NF-e (evento 110140, NT 2014.001 v1.41).

- `montarEpec` monta e valida o evento a partir da NF-e já assinada com `contingencia.tpEmis: '4'`, com a chave e os dados dela. `assinarEpec` devolve a string final.
- Antes de assinar, recusa o que a NT recusa e dá para saber pelo documento: Paraná e Paraíba (121), série (266), emissão posterior ao evento ou há mais de um dia (577 e 228), destinatário por `idEstrangeiro` em operação interestadual (721), `tpEmis` diferente de 4 (484) e emitente sem inscrição estadual.
- `registrarEpec` do `ClienteNfe` envia o EPEC assinado ao Ambiente Nacional. A recusa por bloqueio do emitente (142) traz as chaves sem nota em `pendentes`, e `prazoConciliacaoEpec` calcula as 168 horas da nota.
- A consulta de uma chave que só tem o EPEC (124) continua `recusado` e agora traz o evento em `eventos`. `recuperarEventoRegistrado` o encontra, e `resolverEnvioSemResposta` responde `reenviar`, em vez de `indefinida`.
- Dicas para 124, 142, 467, 468, 691 e 692.
- `@sinete/schemas/nfe/evento-epec/PL_010d`, com o schema oficial do evento e o `chNFePend` do retorno.
