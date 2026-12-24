# Como complementar e substituir um CT-e

Os dois corrigem o valor de um CT-e autorizado:

- **Complementar**: acrescenta o que faltou, de valor ou de imposto. O original continua valendo.
- **Substituição**: troca o original por outro, com a prestação inteira corrigida. Serve quando o valor saiu a mais, e depende do tomador.

## Complementar

O programa é `complementar.ts`.

```ts exemplos/complementar.ts
import type { DadosCteComplementar } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente } = await prepararSimulador();
const original = await autorizar(dados);

// Tudo o que se repete do original, sem a carga, os documentos e o grupo do modal.
const { carga: _carga, documentos: _documentos, rodoviario: _rodoviario, ...comuns } = dados;
const complementar: DadosCteComplementar = {
  ...comuns,
  nCT: 11,
  complementados: [original.chave],
  prestacao: { vTPrest: '100.00' }, // só o que faltou
  impostos: { icms: { CST: '00', vBC: '100.00', pICMS: '12' } },
};
const { chave, nProt, cteProc } = await autorizar(complementar);
console.log('tpCTe:', /<tpCTe>(\d)/.exec(cteProc)?.[1]);
```

O complementar repete os participantes, o tipo de serviço e as UFs do original, com número próprio. Ele não leva `carga`, `documentos` nem o grupo do modal: se o original não é rodoviário, informe `modal`, por exemplo `modal: 'aereo'`. `complementados` aceita de 1 a 10 CT-e do mesmo emitente, de até 12 meses (24 no ferroviário e no multimodal). No Simples Nacional, todos do mesmo mês (NT 2026.005).

Enquanto o complementar valer, o original não se cancela:

```ts exemplos/complementar.ts
const xJust = 'Prestacao nao realizada';
const cancelarOriginal = () => cliente.cancelar({ chave: original.chave, nProt: original.nProt, xJust });
console.log('cancelar o original:', (await cancelarOriginal()).cStat);
console.log('cancelar o complementar:', (await cliente.cancelar({ chave, nProt, xJust })).cStat);
console.log('cancelar o original:', (await cancelarOriginal()).cStat);
```

```text saída de complementar.ts
tpCTe: 1
cancelar o original: 660
cancelar o complementar: 135
cancelar o original: 135
```

O `autorizar` do simulador lança um erro se a resposta não for uma autorização. Chegar ao `tpCTe` já prova o 100.

## Substituição

O programa é `substituicao.ts`.

```ts exemplos/substituicao.ts
import { assinarCte, montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, autorizar, certificadoDe, cliente, clienteDe, opcoes } = await prepararSimulador();
const original = await autorizar(dados);

// A prestação inteira de novo, com o valor certo.
const montagem = await montarCte(
  {
    ...dados,
    nCT: 12,
    substituicao: { chave: original.chave },
    prestacao: { vTPrest: '4000.00' },
    impostos: { icms: { CST: '00', vBC: '4000.00', pICMS: '12' } },
  },
  opcoes,
);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const assinado = await assinarCte(montagem.valor, assinador);
console.log('sem o desacordo:', (await cliente.autorizar(assinado)).cStat);
```

`substituicao.chave` é a do CT-e que sai. O resto é a prestação inteira, e não a diferença. O remetente, o destinatário, o expedidor, o recebedor, a inscrição do emitente, as UFs de início e de fim, o `tpServ` e as NF-e têm de ser os mesmos do original. Se o tomador também muda, informe `alteraTomador: true`. Quando o novo é outro participante, basta trocar o `papel`. Quando ele vem à parte, em `tomador.outro`, o CNPJ-base tem de ser de um dos participantes do substituído, e a UF, a do tomador anterior (recusas 740 e 741).

A SEFAZ recusa com 739 porque falta a manifestação do tomador. **Quem a registra é o tomador do CT-e original**, mesmo quando a substituição troca o tomador, com o certificado dele, em até 45 dias da autorização. No CT-e normal, o tomador do exterior é dispensado. No Simplificado e no CT-e OS, não.

```ts exemplos/substituicao.ts
// Quem registra o desacordo é o tomador, no sistema dele e com o certificado dele.
const CNPJ = '11444777000161';
const doTomador = clienteDe(await certificadoDe(CNPJ));
const desacordo = await doTomador.prestacaoDesacordo({
  chave: original.chave,
  nSeqEvento: 1,
  tomador: { CNPJ },
  xObs: 'Valor da prestacao diferente do combinado',
});
console.log('desacordo:', desacordo.cStat);
```

Com o desacordo registrado, os mesmos bytes são autorizados:

```ts exemplos/substituicao.ts
console.log('com o desacordo:', (await cliente.autorizar(assinado)).cStat);
const { chave, nProt } = original;
const cancelamento = await cliente.cancelar({ chave, nProt, xJust: 'Prestacao nao realizada' });
console.log('cancelar o substituído:', cancelamento.cStat);
```

```text saída de substituicao.ts
sem o desacordo: 739
desacordo: 135
com o desacordo: 100
cancelar o substituído: 576
```

O CT-e novo sai em até 60 dias da autorização do original. O CT-e que já tem complementar em vigor não pode ser substituído (recusa 659): cancele o complementar antes. O substituído não aceita mais cancelamento, carta de correção nem complementar, e o de substituição não se cancela (recusa 574).

## Armadilhas

- **Depois de um envio sem resposta, o 570 pode ser do seu próprio CT-e.** O reenvio de uma substituição já autorizada volta com 570, e não com 204. [Consulte](sem-resposta.md) antes de concluir que outro CT-e tomou o lugar.
- **Contingência.** A substituição só sai na emissão normal. O complementar sai na normal e na off-line.

## Veja também

- [Cancelar](cancelamento.md).
- [Corrigir com carta de correção](carta-de-correcao.md).
