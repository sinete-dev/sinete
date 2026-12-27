---
"@sinete/ibs-cbs-dados": patch
"@sinete/ibs-cbs": patch
"@sinete/nfe": patch
"sinete": patch
---

Tabela cClassTrib do IT 2025.002 v1.80, de 23/12/2026. A SEFAZ tem até 04/01/2027 para pô-la em produção.

- **Nove códigos novos, que as versões anteriores recusam com `cclasstrib_inexistente`:** 200057, 200058 e 200059 (automóvel para pessoa com deficiência ou com transtorno do espectro autista), 410038 (incorporação ao ativo imobilizado), 410039 (extração de bem mineral), 550030 e 550031 (permanência temporária), 820010 (contranota da compra de produtor rural contribuinte) e 510002 (só Duimp). Os oito primeiros valem na NF-e, e nenhum na NFC-e.
- **Documentos em que o código pode ser usado:** 550024 e 550025 passam a valer na NF-e, e 410029 na NFCom. Depois de 04/01/2027, 200015 sai da NFC-e, 200032 sai da DIR e 515001 sai da Duimp.
- **Quem vende automóvel com o 200015 para pessoa com deficiência** passa a usar um dos códigos novos. O 200015 ficou só com os motoristas profissionais (LC 214/2025, art. 149, I). `porAtores` já filtra assim: depois de 04/01/2027, o ator 19 recebe os três códigos novos, e não o 200015. A devolução de uma venda anterior continua com o 200015 da nota de origem, também em `determinar`.
- **Limite:** a Calculadora da RFB ainda não tem os nove códigos. O cálculo deles segue o de um código semelhante, da mesma CST, e o registro cita só o IT em `fontes`.
