---
"@sinete/rejeicoes": minor
"@sinete/nfse": minor
"@sinete/emissor": minor
"sinete": minor
---

**NFS-e 1.02: o catálogo de erros é o do leiaute 1.02, e a montagem avisa da DPS sem IBS e CBS.**

- **Catálogo por versão.** Vários códigos mudaram de sentido no 1.02, e outros são novos. `catalogo` e `dica` da rejeição seguem a versão do documento enviado. No `@sinete/rejeicoes/nfse`, `catalogoErrosNfse('1.02')` traz as consultas da versão. Alguns códigos têm um sentido na DPS e outro no evento: a rejeição de um evento traz o do evento, e `erroPorCodigo(codigo, 'evento')` faz o mesmo. Quem usa o 1.01 recebe o mesmo de antes.
- **Aviso `ibs_cbs_ausente`.** A Sefin tem a regra E0855, que recusa a DPS sem o grupo do IBS e da CBS na competência a partir de 01/10/2026: no 1.02, e no 1.01 só na produção restrita. O `montarDps` não recusa. Ele devolve `avisos`, e o emissor escreve o aviso no log.
- **Simples Nacional.** A regra não abre exceção, e o Ato Conjunto RFB/CGIBS nº 27/2026 só cobra o grupo a partir de 01/03/2027 de quem não optou pelo regime regular. O guia da NFS-e compara as datas e recomenda testar na produção restrita.
- A ocorrência do destinatário com `indDest` 0 no 1.02 cita a E0908, o código certo nesse leiaute.
