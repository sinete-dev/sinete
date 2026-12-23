---
'@sinete/nfe': minor
'@sinete/emissor': minor
'sinete': minor
---

Opção `ibsCbsNaBaseDoIcms` na montagem da NF-e e da NFC-e: diz se o IBS e a CBS entram na base do ICMS que o sinete calcula, na nota em que os dois somam no total. A regra é de cada estado, e a escolha é de quem emite.

**O que muda para quem integra:** o cálculo padrão continua sem IBS e CBS. A partir de quando eles somam no total, a nota montada sem a opção traz o aviso `icms_sem_ibs_cbs` em `avisos`, campo novo de `NfeMontada`, e o emissor o registra no log. Para resolver, informe `true` ou `false` na `montagem` de cada emitente. A nota não é recusada.

Com `true`, a redução de base, o diferimento e o FCP da operação própria partem da nova base. Ficam fora o `vBC` informado, a substituição tributária, o DIFAL, a partilha, o Simples Nacional, o ICMS monofásico e o Imposto Seletivo.
