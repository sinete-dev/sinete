---
"@sinete/nfse": minor
"sinete": minor
---

**`consultarDps` e `resolverEnvioSemResposta` aceitam `ausenciaConfirmada: true`.** Sem ela, qualquer 404 vale como "a DPS não gerou NFS-e", inclusive a página de erro de uma rota fora do ar. Isso basta para reenviar os mesmos bytes, porque a Sefin recusa a DPS que já gerou NFS-e, mas não para apagar a DPS nem para liberar o número. Com ela, o 404 só vale com o corpo vazio ou em JSON, e outro corpo lança `ErroRespostaInvalida`. O `emissor.descartar` da NFS-e já a usa.
