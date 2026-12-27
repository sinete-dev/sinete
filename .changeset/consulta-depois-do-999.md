---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: decida pelo desfecho (`tipo`), nunca pelo `cStat`.** O mesmo código pode vir agora em `autorizado`, `recusado` ou `pendente`. Só o `recusado` libera o número. Vale para a NF-e, a NFC-e e o MDF-e, inclusive em emissão normal.

Dois casos apagavam o XML de um documento que a SEFAZ ainda podia autorizar, e um terceiro dizia `recusado` de um documento que ela provavelmente tem:

- **999 (erro não catalogado) na resposta do envio.** A exceção pode vir depois de a SEFAZ gravar a autorização. Agora o emissor consulta a chave na hora. Autorizada, o desfecho é `autorizado`. Se não consta, é `pendente`, com o 999 em `cStat`, porque a consulta feita na hora pode não ver uma autorização recém-gravada. Se a consulta não decide, é `pendente`, com o 999 em `anterior`.
- **Recusa do serviço no reenvio.** O envio fica sem resposta, a consulta diz que a chave não consta e o reenvio volta com um código que não é da nota. O primeiro envio ainda pode ser processado. Agora é `pendente`, com o `cStat` da recusa.
- **Duplicidade que ninguém resolve.** O reenvio volta com 204 ou 539 e a consulta ainda não mostra a chave. Era `recusado`, com os bytes guardados. Agora é `pendente`, com o mesmo `cStat`. Com isso, `recusado` sempre vem com o XML descartado.

O que mudar no seu código:

```ts
// Antes: o número saía pelo código
const d = await emissor.emitir(ref, entrada);
if ('cStat' in d && ['108', '109', '656', '999'].includes(d.cStat ?? '')) {
  await liberarNumero(ref);
}

// Depois: o número sai pelo tipo
const d = await emissor.emitir(ref, entrada);
if (d.tipo === 'recusado') {
  await liberarNumero(ref);
} else if (d.tipo === 'pendente') {
  // Não libere o número nem emita outra nota: a retomada resolve com o mesmo XML.
  await marcarAguardando(ref, d.id, d.cStat);
}
```

Códigos que podem vir em `pendente` nesta versão, somando as outras mudanças dela. **Não copie a tabela para um `if`:** no reenvio, segura todo código que não esteja na lista do conteúdo, inclusive os desconhecidos. A NFS-e segue a mesma regra no reenvio, com os códigos dela.

| Situação | NF-e e NFC-e | MDF-e |
| --- | --- | --- |
| Primeira resposta em emissão normal ou SVC | 999, se a consulta não acha a chave | 999, se a consulta não acha a chave |
| Reenvio depois de um envio sem resposta, em qualquer forma de emissão | 108, 109, 114, 179, 203, 280 a 286, 296, 410, 468, 558, 656, 703, 781, 999 | 108, 109, 203, 212, 244, 280 a 286, 296, 462, 528, 611, 655, 662, 671, 675, 678, 686, 712, 999 |
| Reenvio recusado por atraso ou pela situação do emitente naquela hora, em qualquer forma de emissão | 163, 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 463, 488, 504, 505, 569, 704, 797, 877, 977, 1160, 1321 | 228, 239, 291, 293, 294, 518, 519, 520, 525, 579, 682, 912, 916 |
| Reenvio com qualquer outra recusa que não seja do conteúdo da nota (veja a mudança própria), em qualquer forma de emissão | os demais, inclusive um código que o pacote não conhece | os demais, inclusive um código que o pacote não conhece |
| Reenvio com duplicidade, e a consulta não mostra a chave | 204, 539 | 204, 539 |
| NFC-e e MDF-e off-line | no primeiro envio, 108, 109, 656 e 999. No reenvio e na retomada, qualquer código fora da lista do conteúdo | no primeiro envio, 108, 109, 678 e 999. No reenvio e na retomada, o mesmo |
| Formulário de segurança e EPEC | no primeiro envio, 108 a 999 da segunda linha. No reenvio, qualquer código fora da lista do conteúdo | não há |
| Consulta do recibo recusada, depois do 103 | 106, 108, 109, 214, 215, 223, 239, 243, 248, 252, 280 a 286, 296, 402, 404, 410, 516, 517, 553, 587, 588, 656, 999 | não há |

Não copie a tabela para um `if`: a lista de códigos não é fechada. Decida pelo `tipo` do desfecho. A NFS-e segue a mesma regra no reenvio, com os códigos dela.

- O 114 fica pendente no reenvio, na mesma chamada ou na retomada, e no formulário de segurança e no EPEC. Na primeira resposta, continua `recusado`.
- Quando a consulta da chave não decide, o `cStat` é o dela, e pode ser outro.
- Em emissão normal, 108, 109 e 656 (678 no MDF-e) na primeira resposta continuam `recusado`: a SEFAZ recusa antes de processar a nota.
- **O custo do 999: o número fica preso.** Quando o 999 vem sempre, a retomada não libera o número, e `emitir` com a mesma `ref` reenvia o XML gravado e ignora a entrada corrigida. O emissor não o libera, porque o 217 não prova que a nota não existe: o caso vai para o atendimento, como diz o guia da retomada.
- **O alerta diz por quê.** `aoAlertar` recebe um quarto argumento, `aviso`, com `motivo` (`999-repetido`, `reenvio-recusado`, `divergente` ou `sem-desfecho`) e `mensagem`. O `999-repetido` alerta na segunda vez, se o store implementa `recusaRecente`. Quem usa os três argumentos de antes não muda nada.

Fontes: MOC 7.0 Anexo I, tabela 4.4.2, itens 4.3.1 e 4.3.4 e regras B03 e B04.
