---
'@sinete/nfe': patch
'@sinete/transport': patch
'@sinete/sefaz-sim': patch
'@sinete/emissor': patch
'sinete': patch
---

Correções achadas ao seguir cada guia do zero, num projeto vazio.

- Os guias passam a trazer o que faltava: o cliente da SVC a partir do PFX, os campos de `gRedBC`, `gALCZFMCBS` e `gEstornoCred`, um exemplo de mistura de biocombustível, o adaptador em SQLite e o que chega em `aoAlertar`. Também corrigem nomes errados (`fechar()`, `ocorrencias`, `procEvento`).
- `@sinete/nfe`: o erro de UF ausente diz onde informá-la no emissor. A documentação de `responderTransferenciaSucessao` avisa que a numeração do evento é comum às sucessoras.
- `@sinete/transport`: o erro `signer_indisponivel` cita a opção pelo nome certo, `binario`.
- `@sinete/sefaz-sim`: no fim da fila, a distribuição da NFS-e devolve o `TipoConsulta` do acesso usado, e não sempre `InscricaoCertificado`.
