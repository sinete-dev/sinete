---
'@sinete/ibs-cbs': patch
'@sinete/nfe': patch
'@sinete/rejeicoes': patch
'sinete': patch
---

- `@sinete/ibs-cbs`: a data da perda em estoque (`dPerda`) anterior a 2027 deixa de ser recusada no cálculo. Quem a recusa é a regra UB118a-30, só a partir da data dela (22/02/2027 em homologação e 22/03/2027 em produção).
- `@sinete/rejeicoes`: `regras[].campo` aponta o dado que falta nas rejeições 864, 930, 932 e 1005.
- `@sinete/nfe`: a documentação da calculadora própria lista os campos novos do pedido, que ela precisa aplicar.
