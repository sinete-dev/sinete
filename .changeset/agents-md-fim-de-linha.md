---
'@sinete/cli': patch
'sinete': patch
---

**`sinete agents-md` mantém o fim de linha do arquivo.** Com o `AGENTS.md` ou o `SKILL.md` em CRLF, o comum no Windows, o comando dizia que atualizou um bloco já em dia e gravava em LF, o que misturava os dois fins de linha. Agora ele usa o fim de linha do arquivo e não grava quando só isso difere.
