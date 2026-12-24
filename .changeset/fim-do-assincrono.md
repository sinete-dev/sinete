---
"@sinete/nfe": patch
"@sinete/sefaz-sim": patch
"sinete": patch
---

A SEFAZ deixa de aceitar a autorização assíncrona (`indSinc` 0) em 05/04/2027 em produção, e até 01/02/2027 em homologação, e passa a recusá-la com 129 (NT 2023.002 v1.02). A partir dessas datas, `autorizar(xml, { sincrono: false })` envia síncrono e registra o aviso `nfe.autorizacao.assincrono_encerrado` no logger, em vez de receber a recusa.

O retorno tem os mesmos tipos: quem tratava `pendente` com o recibo recebe o desfecho direto. Até a data, nada muda. O padrão já era síncrono.

O `@sinete/sefaz-sim` recusa o `indSinc` 0 com 129 a partir das mesmas datas, pelo relógio.
