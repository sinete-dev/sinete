---
'@sinete/nfse': minor
'sinete': minor
---

Manifestação de quem não emitiu a NFS-e: confirmação e rejeição do prestador, do tomador e do intermediário (e202201, e202205, e203202, e203206, e204203 e e204207).

- `cliente.manifestar({ chave, autor, papel, manifestacao, cMotivo, xMotivo })` monta, assina e registra. `montarPedidoManifestacao` só monta e valida.
- A rejeição com o motivo 9 sem `xMotivo` é ocorrência antes do envio.
- `TIPOS_EVENTO` ganhou os seis códigos.

O passo a passo está em `docs/guia/como-fazer/nfse-manifestacao.md`, com um exemplo que roda contra o simulador.

Quem implementa a interface `ClienteNfse` à mão, em teste por exemplo, precisa acrescentar `manifestar`.

Nada foi conferido no ambiente real. O Anexo II diz que o ADN recebe esses eventos, e o manual da API da Sefin diz que ela os aceita. O sinete usa a rota da Sefin, a única documentada para contribuinte.
