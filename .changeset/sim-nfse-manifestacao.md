---
'@sinete/sefaz-sim': minor
---

A NFS-e simulada aceita a confirmação e a rejeição de quem não emitiu a nota, com as regras do Anexo II: autor no papel certo (E0813 e E0816), repetição (E1833), nota já cancelada ou substituída (E0860 a E0868), motivo 9 sem descrição (E1944, E1949 e E1954), e cancelamento, análise fiscal e substituição recusados depois da confirmação (E0840, E0848 e E0070). O evento entra na fila da distribuição do ADN. `NfseRegistro` ganhou `partes`, com a inscrição de cada parte da nota.
