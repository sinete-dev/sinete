---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: o documento impresso antes da autorização passa de `recusado` para `pendente` quando o mesmo XML ainda pode ser autorizado.** Vale para a NFC-e off-line (`tpEmis` 9), a NF-e em formulário de segurança ou com EPEC (2, 4 e 5) e o MDF-e off-line (2).

Com a autorização em 108 ou 109, consumo indevido (656, ou 678 no MDF-e) ou erro não catalogado (999), `emitir` e `retomar` devolviam `recusado` e apagavam o XML assinado. Emitir de novo gerava outra chave, diferente da que está no papel. O defeito existe desde a 0.1.0. Agora o desfecho é `pendente`, com `motivo: 'consulta-indefinida'`, `cStat` e `xMotivo`, e o XML fica no store. A emissão normal e a SVC não mudam.

O que mudar no seu código:

```ts
// Antes: o 108 do documento off-line caía aqui, e o número era liberado
const d = await emissor.emitir(ref, entrada);
if (d.tipo === 'recusado') {
  await liberarNumero(ref);
  mostrarRejeicao(d.cStat, d.xMotivo);
}

// Depois: o 108 do documento off-line vem como pendente
const d = await emissor.emitir(ref, entrada);
if (d.tipo === 'pendente') {
  // Não libere o número nem emita outra nota: a retomada manda o mesmo XML.
  await marcarAguardando(ref, d.id, d.cStat);
} else if (d.tipo === 'recusado') {
  await liberarNumero(ref);
  mostrarRejeicao(d.cStat, d.xMotivo);
}
```

- Agende o `retomarPendentes`, ou chame `retomar(ref)`. `emitir` com a mesma `ref` também retoma, e ignora a entrada nova.
- Suba a faixa. Quem fixou `0.3.6` ou `^0.3.6` não recebe esta versão, porque em 0.x o `^` não passa para o minor seguinte.
- Enquanto estiver na 0.3.6, guarde uma cópia do XML antes do descarte e não emita de novo. Se o seu store é uma classe, ponha a cópia no `descartar` dela, porque o `...original` não leva os métodos:

```ts
const copias = new Map<string, RegistroTransmissao>(); // em produção, uma tabela
const store: TransmissaoStore = {
  ...original,
  async descartar(trava) {
    const r = await original.ler(trava.tipo, trava.ref);
    if (r !== undefined) copias.set(`${trava.tipo}:${trava.ref}`, r);
    await original.descartar(trava);
  },
};

// Quando o documento é off-line e vem `recusado` com 108, 109, 656 (678 no MDF-e) ou 999, e depois de cada retomarPendentes:
const copia = copias.get(`${tipo}:${ref}`);
const trava = await store.travar(tipo, ref, 60_000);
if (copia !== undefined && trava !== undefined) {
  await store.gravar(trava, { xml: copia.xml, id: copia.id, meta: copia.meta });
  await store.soltar(trava);
}
```

Fontes: MOC 7.0 Anexo I, regras B03 e B04, tabela 4.4.2 e item 4.3.1. MOC MDF-e 3.00b Visão Geral, regras B03 e B04, item 8.2 e item 11.1.
