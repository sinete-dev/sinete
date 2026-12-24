---
'@sinete/emissor': minor
'sinete': minor
---

**`incluirCondutor` no emissor do MDF-e.** A inclusão de condutor (110114) ganha a recuperação que o `encerrar` já tinha: sem resposta, ou com 631 ou 999, o emissor consulta a chave e só diz `registrado` quando acha o mesmo `nSeqEvento` com o mesmo condutor. Antes o evento só saía pelo `cliente`, e quem perdia a resposta tinha de escrever a consulta.
