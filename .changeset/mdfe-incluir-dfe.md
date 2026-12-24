---
'@sinete/emissor': minor
'sinete': minor
---

**`incluirDFe` no emissor do MDF-e.** A inclusão de DF-e (110115), do MDF-e de carregamento posterior, ganha a recuperação que o `encerrar` e o `incluirCondutor` já têm: sem resposta, ou com 631 ou 999, o emissor consulta a chave e só diz `registrado` quando acha o mesmo `nSeqEvento` com os mesmos municípios e as mesmas NF-e. Antes o evento só saía pelo `cliente`, e quem perdia a resposta tinha de escrever a consulta.
