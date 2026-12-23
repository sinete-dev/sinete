---
'@sinete/mdfe': patch
'sinete': patch
---

`pagamentoOperacao` avisa no logger (`mdfe.campo_fora_do_evento`) quando recebe `indAltoDesemp`. O leiaute do evento 110116 não tem o campo, e o pacote o deixava de fora sem dizer.
