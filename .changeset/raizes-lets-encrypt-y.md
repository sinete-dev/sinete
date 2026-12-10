---
"@sinete/cert": minor
"sinete": minor
"@sinete/transport": patch
"@sinete/cli": patch
---

Raízes públicas complementares no conjunto de confiança TLS: a geração Y da Let's Encrypt (Root YR e Root YE), que o Node 22 e o Ubuntu 22.04 ainda não embarcam. Desde dezembro de 2026 o `www.nfe.fazenda.gov.br` (recepção de eventos do Ambiente Nacional, onde vai a manifestação do destinatário) manda a cadeia YR2 sem a assinatura cruzada pela ISRG Root X1, e todo envio para ele falhava com `cadeia_servidor_nao_confiavel`. O `@sinete/cert` ganha `raizesPublicasComplementares()`, `pemTlsRaizesPublicas()` e `pemConfiancaTls()`, e o transporte de Node, Bun e Deno, o helper `sinete-signer` e o `doctor` passam a somar essas raízes.
