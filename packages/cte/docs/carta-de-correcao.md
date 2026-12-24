# Como corrigir um CT-e com carta de correção

A carta de correção conserta um dado que não muda o valor do imposto, os participantes nem a data. O programa desta página é `carta-de-correcao.ts`.

## 1. Envie a correção

```ts exemplos/carta-de-correcao.ts
import { ErroDeValidacao } from '@sinete/core';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente } = await prepararSimulador();

const { chave, nProt } = await autorizar(dados);
const carta = await cliente.cartaCorrecao({
  chave,
  nSeqEvento: 1,
  correcoes: [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }],
});
console.log('carta 1:', carta.cStat);
```

Cada correção diz o grupo e o campo pelo nome do leiaute oficial, e o valor novo inteiro. `compl` é o grupo dos dados complementares e `xObs`, a observação. Se o campo está numa lista, informe a posição em `nroItemAlterado`, a partir de 1. Para achar os nomes, abra o `cteProc`: `campoAlterado` é o elemento com o dado errado, e `grupoAlterado`, o elemento que o contém. O leiaute completo está no Anexo I do Manual de Orientação do Contribuinte (MOC). A placa do veículo não tem campo próprio no CT-e rodoviário 4.00: ela vai no MDF-e e no CT-e OS.

`nSeqEvento` numera as cartas do CT-e, de 1 a 20. A última é a que vale, e precisa repetir em `correcoes` tudo o que as anteriores corrigiram (Ajuste SINIEF 09/07, cláusula décima sexta, § 4º). O sinete não confere isso: guarde as correções já registradas e mande todas de novo, com a nova. O registro volta como `autorizado` com o `cStat` 135, e o `procEventoCTe` é o documento a guardar.

## 2. O que a carta não corrige

```ts exemplos/carta-de-correcao.ts
try {
  await cliente.cartaCorrecao({
    chave,
    nSeqEvento: 2,
    correcoes: [{ grupoAlterado: 'vPrest', campoAlterado: 'vTPrest', valorAlterado: '4300.00' }],
  });
} catch (erro) {
  if (!(erro instanceof ErroDeValidacao)) throw erro;
  for (const o of erro.ocorrencias) console.log(o.caminho, '|', o.mensagem);
}
```

O campo vedado lança `ErroDeValidacao` antes de assinar. É um erro, e não um `recusado`, porque nada foi enviado. A lista inclui o valor da prestação, a base e a alíquota do ICMS, o CNPJ e a inscrição do emitente, do remetente, do destinatário e do tomador informado à parte, o CFOP, o município de início e as NF-e (NT 2024.001). `campoVedadoNaCartaCorrecao('vPrest', 'vTPrest')` de `@sinete/cte`, responde por um campo, para a sua tela não oferecê-lo. No CT-e OS, passe `'67'` como terceiro argumento: a lista é outra.

O caminho depende do erro:

- **Valor ou imposto a menos:** o CT-e [complementar](complementar-e-substituir.md).
- **Valor ou imposto a mais, ou CFOP:** o de [substituição](complementar-e-substituir.md). O complementar não conserta o CFOP do original. Dentro de 168 horas, cancelar e emitir outro também resolve.
- **Remetente, destinatário ou NF-e:** [cancele](cancelamento.md) em até 168 horas e emita outro CT-e, com outro número. A substituição exige que eles sejam os mesmos (recusas 511, 512 e 734).
- **Tomador:** no modelo 57, a [substituição com `alteraTomador`](complementar-e-substituir.md), quando o tomador certo é outro participante do CT-e. Fora disso, e sempre no CT-e OS, cancele em até 168 horas e emita outro.

## 3. Depois da carta, não se cancela

```ts exemplos/carta-de-correcao.ts
const cancelamento = await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
console.log('cancelar depois da carta:', cancelamento.cStat);
```

```text saída de carta-de-correcao.ts
carta 1: 135
correcoes[0].campoAlterado | vPrest/vTPrest não pode ser alterado por carta de correção (O02, rejeição 681)
cancelar depois da carta: 523
```

A recusa 523 é definitiva. Se há chance de o CT-e ser cancelado, decida antes de mandar a carta.

## Armadilhas

- **Repetir a carta sem resposta com o número seguinte.** Pode registrar duas. Use `emissor.cartaCorrecao`, do [emissor](sem-resposta.md), que confirma pela consulta e compara as correções.
- **Nome de campo errado.** O sinete confere se o campo é vedado, mas não se ele existe no leiaute. Só a SEFAZ acusa.

## Veja também

- [Cancelar](cancelamento.md).
