---
'@sinete/nfe': patch
'sinete': patch
---

**Suba os pacotes juntos:** quem usa o `sinete` e também importa `@sinete/nfe` ou outro `@sinete/*` direto deve atualizar todos na mesma instalação. Com o `sinete` novo e o `@sinete/nfe` antigo, o projeto fica com duas cópias do `@sinete/nfe`, e a compilação falha porque o `DadosNfe` de uma não serve na outra.
