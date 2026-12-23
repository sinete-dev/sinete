# Como resolver um envio sem resposta

A conexão caiu depois do envio, e não se sabe se a SEFAZ autorizou o CT-e. A regra é uma só: **nunca monte outro CT-e para o mesmo número**. Consulte a chave dos bytes que você gravou e, se ela não consta, reenvie os mesmos bytes.

Há dois jeitos de fazer isso. O emissor resolve sozinho, com um banco por trás, e é o recomendado para uma aplicação. O cliente dá os passos na mão, e serve para entender ou para quem já tem a própria camada de estado.

## Com o cliente

O programa é `sem-resposta.ts`.

```ts exemplos/sem-resposta.ts
import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { semResposta } from '@sinete/emissor';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

/** Autoriza os bytes já gravados. Nunca monta outro CT-e. */
async function transmitir(assinado: string, tentativas = 2): Promise<string> {
  const anterior = await cliente.autorizar(assinado).catch((erro: unknown) => {
    if (!semResposta(erro)) throw erro; // não chegou a sair: configuração, política de hosts
    return undefined;
  });
  if (anterior?.tipo === 'autorizado') return `autorizado ${anterior.cStat}`;
  // 204, 539 e 570 também se resolvem pela consulta. As outras recusas são definitivas.
  if (anterior !== undefined && !['204', '539', '570'].includes(anterior.cStat)) return `recusado ${anterior.cStat}`;

  const resolucao = await resolverEnvioSemResposta(cliente, assinado, anterior);
  console.log('consulta:', resolucao.acao);
  if (resolucao.acao === 'concluida') return `autorizado ${resolucao.resultado.cStat}`;
  if (resolucao.acao === 'reenviar' && tentativas > 1) return transmitir(resolucao.cteAssinado, tentativas - 1);
  return resolucao.acao;
}
```

`semResposta` separa o erro de um pedido que pode ter chegado do erro que com certeza não saiu da máquina, como uma configuração errada. Só o primeiro pede consulta.

`resolverEnvioSemResposta` consulta a chave e compara o resumo do conteúdo autorizado com o dos seus bytes. Siga a `acao`:

| `acao` | O que aconteceu | O que fazer |
|---|---|---|
| `concluida` | a SEFAZ tem este CT-e | guarde `resolucao.resultado.valor.cteProc`, quando `resultado.tipo` é `autorizado`. Confira `situacao`: ele pode já estar cancelado |
| `reenviar` | a chave não consta | envie `cteAssinado`, os mesmos bytes |
| `divergente` | o número é de outro CT-e, ou a chave tem outro conteúdo | não reenvie. Recupere o registrado, pela `chCTe` quando ela vier |
| `recusada` | o CT-e que este substituiria já foi substituído por outro | não reenvie |
| `sem-prova` | a chave consta, mas a resposta não prova que o conteúdo é o seu | não reenvie nem descarte. Alguém precisa olhar |
| `indefinida` | a consulta não decidiu, por exemplo com o serviço parado | tente mais tarde |

O mesmo vale para três recusas: 204 (a chave já foi autorizada), 539 (o número já foi autorizado com outra chave) e 570 (o CT-e a substituir já foi substituído). O programa provoca a queda nos dois momentos possíveis:

```ts exemplos/sem-resposta.ts
for (const [nCT, fase] of [
  [10, 'depois'], // a SEFAZ autorizou, e a resposta se perdeu
  [11, 'antes'], // o pedido não chegou à SEFAZ
] as const) {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  const assinado = await assinarCte(montagem.valor, assinador); // grave antes de enviar

  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  console.log(`CT-e ${nCT}:`, await transmitir(assinado));
}
console.log('registrados na SEFAZ:', sim.ctes().length);
```

```text saída de sem-resposta.ts
consulta: concluida
CT-e 10: autorizado 100
consulta: reenviar
CT-e 11: autorizado 100
registrados na SEFAZ: 2
```

Cada número tem um CT-e só na SEFAZ, nos dois casos.

## Com o emissor

`criarEmissorCte` grava os bytes antes de enviar, impede dois processos de transmitir o mesmo CT-e e retoma com o que gravou. O programa é `emissor.ts`.

```ts exemplos/emissor.ts
import { criarEmissorCte } from '@sinete/cte/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const { pfx, senha, transporte } = await gerarPfx();

const emissor = await criarEmissorCte({
  pfx,
  senha,
  ambiente: 'homologacao',
  uf: 'MT',
  store: criarMemoriaStore({ relogio }), // em produção, um TransmissaoStore sobre o seu banco
  aoDecidir: async (registro, desfecho) => {
    console.log('guardar', registro.ref, desfecho.tipo); // idempotente: pode rodar de novo depois de uma queda
  },
  relogio, // só no simulador
  transporte, // só no simulador
});
```

- **`store`** guarda os bytes e a trava. O de memória serve só para teste: se o processo cair, os bytes somem. Em produção, implemente o `TransmissaoStore` no seu banco, como em [o store em SQL](../../../docs/guia/como-fazer/store-sql.md).
- **`aoDecidir`** recebe o CT-e decidido, para você guardar. O `cteProc` está em `desfecho.proc`. Ele pode rodar duas vezes para o mesmo CT-e, depois de uma queda, então grave por `ref`.
- **`ref`**, o primeiro argumento de `emitir`, é o identificador do CT-e no seu sistema. Use sempre o mesmo para o mesmo CT-e.

O programa derruba a autorização e também a consulta, que é o pior caso:

```ts exemplos/emissor.ts
// A SEFAZ autoriza, a resposta se perde, e a consulta também cai.
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
const primeiro = await emissor.emitir('viagem-42', dados);
console.log(primeiro.tipo, primeiro.tipo === 'pendente' ? primeiro.motivo : '');

const retomado = await emissor.retomar('viagem-42');
console.log(retomado?.tipo, 'mesma chave:', retomado?.id === primeiro.id);
console.log('registrados na SEFAZ:', sim.ctes().length);
await emissor.fechar();
```

```text saída de emissor.ts
pendente sem-resposta
guardar viagem-42 autorizado
autorizado mesma chave: true
registrados na SEFAZ: 1
```

O primeiro desfecho é `pendente`: ninguém sabe ainda, e os bytes ficaram no store. Quem os lista é o `store.listarPendentes`, com o XML assinado no campo `xml` de cada registro. `retomar` consulta a chave com eles e conclui. Uma segunda chamada a `emitir('viagem-42', ...)` faria o mesmo, ignorando a entrada nova.

| `tipo` do desfecho | O que fazer |
|---|---|
| `autorizado` | nada: o `aoDecidir` já guardou |
| `ja-guardado` | nada: a função `jaGuardado`, que você pode passar a `criarEmissorCte` ao lado do `aoDecidir`, respondeu que o CT-e já está no seu sistema |
| `recusado` | mostrar o motivo, corrigir e emitir de novo com a mesma `ref` |
| `pendente` | chamar `retomar` mais tarde, ou deixar para o job |
| `divergente` | alguém precisa olhar: a SEFAZ tem outro CT-e no número |

Para retomar tudo o que ficou parado, agende o `retomarPendentes` do `@sinete/emissor`, como em [retomar documentos pendentes](../../../docs/guia/como-fazer/retomada.md). Os registros do CT-e têm o `tipo` `cte`, que as páginas gerais ainda não listam e o tipo TypeScript `TipoDocumento` ainda não inclui.

A entrada que não passa na montagem lança `ErroDeValidacao`, com as [mesmas ocorrências](recusas.md) em `erro.ocorrencias`, antes de gravar qualquer coisa.

## Armadilhas

- **Gerar outro número para "destravar".** Se o primeiro CT-e foi autorizado, a carga fica com dois.
- **Consultar em laço.** Mais de 10 consultas da mesma chave em uma hora podem dar o código 678 (MOC, Visão Geral, item 8.2). Espace as tentativas.

## Veja também

- [Emitir em contingência](contingencia.md), para quando a SEFAZ está fora.
- [Por que gravar os bytes antes do envio](../../../docs/guia/explicacao/bytes-antes-do-envio.md).
