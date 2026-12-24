---
"@sinete/emissor": minor
"sinete": minor
---

**MUDANÇA QUE QUEBRA, sem erro de compilação: quem emite NFC-e ou MDF-e off-line precisa mudar o código que decide imprimir.** O código antigo compila igual, mas `pendente` agora inclui recusas da SEFAZ que o mesmo XML pode vencer depois, como o emitente não habilitado (781) na NFC-e e o MDF-e anterior aberto (611). Sem a mudança, você entrega o DANFC-e, ou libera a viagem, de um documento que a SEFAZ acabou de recusar.

```ts
// Antes (0.9), imprimia em todo `pendente`:
// if (d.tipo === 'pendente') await imprimirOffLine();

// Agora: só no primeiro `emitir` da `ref`, e só se a SEFAZ não respondeu ou não processou
const codigos = ['108', '109', '999', d.documento === 'mdfe' ? '678' : '656']; // 678 e 656: consumo indevido
const cStat = d.tipo === 'pendente' ? (d.anterior?.cStat ?? d.cStat) : undefined;
if (d.tipo === 'pendente' && !d.entradaIgnorada && (cStat === undefined || codigos.includes(cStat))) {
  await imprimirOffLine();
}
```

Nos outros códigos, resolva a causa e chame `retomar` antes de entregar a nota ou liberar a viagem. Guarde o PDF: a segunda via sai dele, e não de outro `emitir`. Com `entradaIgnorada`, já havia bytes gravados, e uma recusa anterior pode não aparecer no desfecho, porque sem rede o `cStat` vem vazio.
