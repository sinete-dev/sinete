---
"@sinete/transport": minor
"@sinete/emissor": minor
"@sinete/sefaz-sim": minor
"sinete": minor
---

**A nota que não chegou a sair não prende mais o número.** Vale para a NF-e e a NFC-e, em Node e Bun, com certificado A1.

- **Sem mudar nada:** se a rede falha antes de a nota sair e a segunda tentativa, na mesma chamada, volta recusada, o desfecho é `recusado` e o número fica livre. Antes, saía `pendente`, com o número preso.
- **Com a opção nova `semEnvio: 'liberar'`:** se nada da nota saiu, o emissor apaga o XML e devolve `nao-enviado`. Chame `emitir` de novo com a mesma `ref`. Na NFC-e, isso evita a recusa 704 por atraso. Com essa opção, a retomada não envia a nota: quem tenta de novo é o seu código. O servidor com certificado não confiável, que faz `emitir` lançar, também sai como `nao-enviado`, com o erro em `causa`.
- **O padrão não muda:** sem a opção, a nota sem rede continua `pendente`, e a retomada a envia.

`@sinete/transport` ganha `envioNaoSaiu(erro, transporte)`, que diz se o erro prova que nada saiu, e `vincularRepasse`, para o transporte que embrulha outro sem repetir pedidos.
