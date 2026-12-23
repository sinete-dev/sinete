---
"@sinete/ibs-cbs-dados": patch
"@sinete/ibs-cbs": patch
"@sinete/nfe": patch
"sinete": patch
---

Tabelas do IBS e da CBS no IT 2025.002 v1.71 (cClassTrib, 30/10/2026) e v1.70 (cCredPres), com a Calculadora offline da RFB V0074 (26/11/2026) no lugar da V0059.

- Nove cClassTrib novos: 000006, 200055, 200056, 400003, 400004, 550026, 550027, 550028 e 550029.
- Documentos em que o código pode ser usado: 410022, 410023, 410024 e 410025 passam a valer na NF-e. 200001 sai do CT-e OS, 550021 sai da Duimp, e 410028 e 410034 deixam de valer em qualquer documento. 410003, 410037 e 410999 entram na DIR, e 200012 e 200033 saem.
- 410014 não permite mais `gCredPresOper`. Os `cCredPres` 01 e 03 não se apropriam mais pela nota, só por evento.
- NFS-e: a troca de vínculos NBS x cClassTrib x indicador de operação que a V0059 marcava para 03/11/2026 passa para 07/12/2026. Entre 03/11 e 06/12/2026 valem os vínculos de antes. Dos vínculos novos, 3.084 só mudaram de data ou não mudaram, 112 saíram e 196 entraram (a maioria troca o indicador 020201 pelo 020202 na redução de 200045 e 200046).
- Campos novos: `tpDoacao` no cClassTrib (se o `indDoacao` é vedado, obrigatório ou só da doação tributada), e `exigeDeclaracaoDePagamento` e `modelos` no `cCredPres`.
- A Calculadora V0074 é distribuída com vigências antecipadas para teste. O dataset usa as datas legais, reconstruídas das migrações que a própria RFB publica.
