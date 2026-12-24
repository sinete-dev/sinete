---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: o documento impresso antes da autorização passa de `recusado` para `pendente` quando o mesmo XML ainda pode ser autorizado.** Vale para a NFC-e off-line (`tpEmis` 9), a NF-e em formulário de segurança ou com EPEC (2, 4 e 5) e o MDF-e off-line (2).

Com a autorização em 108 ou 109, consumo indevido (656, ou 678 no MDF-e) ou erro não catalogado (999), `emitir` e `retomar` devolviam `recusado` e apagavam o XML assinado. Emitir de novo gerava outra chave, diferente da que está no papel. O defeito existe desde a 0.1.0. Agora o desfecho é `pendente`, com `motivo: 'consulta-indefinida'`, `cStat` e `xMotivo`, e o XML fica no store. Esta mudança não alcança a emissão normal nem a SVC, que mudam em outra nota desta versão, a do 999.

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
- Suba a faixa. Em 0.x, o `^` não passa para o minor seguinte: quem fixou `0.9.1` ou `^0.9.1` do `sinete`, ou `0.3.6` ou `^0.3.6` do `@sinete/emissor`, não recebe esta versão.
- Enquanto estiver no `sinete` 0.9.1 ou no `@sinete/emissor` 0.3.6, guarde uma cópia do XML antes do descarte e não emita de novo. Se o seu store é uma classe, ponha a cópia no `descartar` dela, porque o `...original` não leva os métodos:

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

const PARADO = { nfe: ['108', '109', '656', '999'], mdfe: ['108', '109', '678', '999'] };
const IMPRESSO = { nfe: ['2', '4', '5', '9'], mdfe: ['2'] }; // tpEmis, o 35º dígito da chave

// Chame com o desfecho de todo emitir e de todo retomar.
async function devolverBytes(tipo: 'nfe' | 'mdfe', ref: string, d: Desfecho | undefined) {
  const chave = `${tipo}:${ref}`;
  const copia = copias.get(chave);
  if (copia === undefined) return;
  if (d?.tipo === 'recusado' && PARADO[tipo].includes(d.cStat) && IMPRESSO[tipo].includes(copia.id.charAt(34))) {
    const trava = await store.travar(tipo, ref, 60_000);
    if (trava === undefined) throw new Error(`${chave} está em uso: tente devolver a cópia de novo`);
    try {
      await store.gravar(trava, { xml: copia.xml, id: copia.id, meta: copia.meta });
    } finally {
      await store.soltar(trava);
    }
  }
  copias.delete(chave);
}

// Na retomada automática, o desfecho só aparece dentro do usarEmissor. O resumo conta a cópia devolvida como `resolvida`,
// sem alerta, e a próxima execução tenta de novo:
const usarEmissor: RetomadaOpcoes['usarEmissor'] = (registro, fn) =>
  pool.usar(certificadoDe(registro), (emissor: EmissorRetomavel) =>
    fn({
      retomar: async (ref, opcoes) => {
        const d = await emissor.retomar(ref, opcoes);
        await devolverBytes(registro.tipo as 'nfe' | 'mdfe', ref, d);
        return d;
      },
    }),
  );
```

Fontes: MOC 7.0 Anexo I, regras B03 e B04, tabela 4.4.2 e item 4.3.1. MOC MDF-e 3.00b Visão Geral, regras B03 e B04, item 8.2 e item 11.1.
