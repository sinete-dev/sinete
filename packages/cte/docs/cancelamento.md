# Como cancelar um CT-e

O cancelamento é um evento registrado sobre um CT-e autorizado, em até 168 horas da autorização. O programa desta página é `cancelamento.ts`.

## 1. Cancele e guarde o evento

```ts exemplos/cancelamento.ts
import { writeFile } from 'node:fs/promises';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();

const { chave, nProt, cteProc } = await autorizar(dados);
const r = await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
console.log('cancelamento:', r.cStat);
await writeFile('cte-10-cancelamento.xml', r.valor.procEventoCTe);
```

`chave` e `nProt` são os da autorização. `xJust` é a justificativa, de 15 a 255 caracteres. O evento registrado volta como `autorizado`, com o `cStat` 135, e o `procEventoCTe` é o documento a guardar ao lado do `cteProc`.

## 2. Confira a situação e imprima com a marca

```ts exemplos/cancelamento.ts
const consulta = await cliente.consultar(chave);
if (consulta.tipo === 'autorizado') console.log('situação:', consulta.valor.situacao);

await writeFile('dacte-10-cancelado.pdf', gerarPdf(dacte(cteProc, { cancelado: r.valor.procEventoCTe })));
```

`consultar` devolve `situacao: 'cancelado'`, e os eventos do CT-e em `eventos`. O DACTE cancelado sai com a marca, a data e o protocolo que estão no `procEventoCTe`.

## 3. Respeite o prazo

```ts exemplos/cancelamento.ts
const outro = await autorizar({ ...dados, nCT: 11 });
relogio.avancar(169 * 3_600_000);
const tarde = await cliente.cancelar({ chave: outro.chave, nProt: outro.nProt, xJust: 'Carga recusada na coleta' });
console.log('depois de 168 horas:', tarde.cStat);
```

```text saída de cancelamento.ts
cancelamento: 135
situação: cancelado
depois de 168 horas: 220
```

A recusa 220 é a do prazo. Depois dele, o caminho é o CT-e [de substituição](complementar-e-substituir.md).

## O que impede o cancelamento

| `cStat` | Motivo |
|---|---|
| 220 | passaram mais de 168 horas |
| 222 | o protocolo informado não é o do CT-e |
| 523 | já existe carta de correção |
| 528 | existe MDF-e autorizado para o CT-e |
| 574 | é um CT-e de substituição, que não se cancela |
| 576 | o CT-e já foi substituído |
| 660 | existe CT-e complementar em vigor: cancele o complementar antes |
| 862 | existe comprovante de entrega em vigor: cancele o comprovante antes |

O simulador não tem MDF-e, então não prova a 528.

## Sem resposta

O pedido de cancelamento também pode ficar sem resposta. `emissor.cancelar({ chave, xJust })`, do [emissor](sem-resposta.md), confirma pela consulta. O desfecho `registrado` com `recuperado: true` traz o evento que a SEFAZ já tinha. O `pendente` diz que ninguém sabe, e **o CT-e pode continuar autorizado**, com o prazo de 168 horas correndo: chame `cancelar` de novo, que não registra dois cancelamentos. Com o cliente, chame `recuperarEventoRegistrado(cliente, chave, { tpEvento: '110111', nSeqEvento: 1 })`, de `@sinete/cte`. Com `registrado: false`, a consulta não mostrou o evento ou não decidiu: peça o cancelamento de novo.

## Veja também

- [Corrigir com carta de correção](carta-de-correcao.md).
