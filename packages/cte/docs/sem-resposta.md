# Como resolver um envio sem resposta

A conexão caiu depois do envio, e não se sabe se a SEFAZ autorizou o CT-e. A regra é uma só: **nunca monte outro CT-e para o mesmo número**. Consulte a chave dos bytes que você gravou e, se ela não consta, reenvie os mesmos bytes.

A exceção é a carga que já saiu com outro CT-e, em contingência. Aí o primeiro [só se consulta, nunca se reenvia](contingencia.md#o-ct-e-que-ficou-para-trás).

Há dois jeitos de fazer isso. O emissor resolve sozinho, com um banco por trás, e é o recomendado para uma aplicação. O cliente dá os passos na mão, e serve para entender ou para quem já tem a própria camada de estado.

## Com o cliente

O programa é `sem-resposta.ts`.

```ts exemplos/sem-resposta.ts
import { writeFile } from 'node:fs/promises';
import type { ResultadoAutorizacao } from '@sinete/cte';
import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { semResposta } from '@sinete/emissor';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

/** Erro que deixa dúvida vira `undefined`. O pedido que nem saiu (configuração, política de hosts) continua lançando. */
const duvida = (erro: unknown): undefined => {
  if (!semResposta(erro)) throw erro;
};

/** Guarda o `cteProc`, o documento fiscal. Sem ele, a autorização não prova o conteúdo, e a consulta decide. */
async function guardar(r: ResultadoAutorizacao | undefined): Promise<string | undefined> {
  if (r?.tipo !== 'autorizado' || r.valor.cteProc === undefined) return undefined;
  await writeFile(`${r.valor.chCTe}-proc.xml`, r.valor.cteProc);
  return `autorizado ${r.cStat}`;
}

/** Envia bytes que a SEFAZ não tem: nunca saíram, ou a consulta acabou de dizer que não constam. Só aí a recusa vale. */
async function enviar(assinado: string, reenvios = 1): Promise<string> {
  const r = await cliente.autorizar(assinado).catch(duvida);
  const guardado = await guardar(r);
  if (guardado !== undefined) return guardado;
  // 204, 539 e 570 falam de um CT-e que já existe: a consulta decide, como no envio sem resposta.
  if (r?.tipo === 'recusado' && !['204', '539', '570'].includes(r.cStat)) return `recusado ${r.cStat}`;
  return retomar(assinado, r, reenvios);
}

/** Continua um envio que ficou sem decisão, na hora ou no dia seguinte. Começa sempre pela consulta. */
async function retomar(assinado: string, anterior?: ResultadoAutorizacao, reenvios = 1): Promise<string> {
  const resolucao = await resolverEnvioSemResposta(cliente, assinado, anterior).catch(duvida);
  console.log('consulta:', resolucao?.acao ?? 'sem resposta');
  if (resolucao?.acao === 'concluida') {
    const guardado = (await guardar(resolucao.resultado)) ?? 'sem-prova';
    return resolucao.situacao === 'cancelado' ? `${guardado}, e já cancelado` : guardado;
  }
  if (resolucao?.acao === 'reenviar' && reenvios > 0) return enviar(resolucao.cteAssinado, reenvios - 1);
  if (resolucao === undefined || ['reenviar', 'indefinida'].includes(resolucao.acao)) return 'pendente'; // tente mais tarde
  return resolucao.acao; // divergente, recusada ou sem-prova: não se repete, veja a tabela
}
```

`enviar` e `retomar` são separados de propósito. A recusa só vale quando a SEFAZ com certeza não tem aqueles bytes: no primeiro envio, ou logo depois de a consulta dizer que a chave não consta. Fora disso, ela não prova nada, porque a SEFAZ responde 108 (serviço parado), 228 (prazo) ou 678 (consumo indevido) antes de olhar se o CT-e já foi autorizado. Por isso, quem volta a um CT-e sem decisão chama `retomar`, nunca `enviar`.

`semResposta` separa o erro de um pedido que pode ter chegado do erro que com certeza não saiu da máquina, como uma configuração errada. Só o primeiro pede consulta.

`resolverEnvioSemResposta` consulta a chave e compara o resumo do conteúdo autorizado com o dos seus bytes. Siga a `acao`:

| `acao` | O que aconteceu | O que fazer |
|---|---|---|
| `concluida` | a SEFAZ tem este CT-e | guarde `resolucao.resultado.valor.cteProc`, quando `resultado.tipo` é `autorizado`. Confira `situacao`: ele pode já estar cancelado |
| `reenviar` | a chave não consta | envie `cteAssinado`, os mesmos bytes |
| `divergente` | o número é de outro CT-e, ou a chave tem outro conteúdo | não reenvie. Recupere o registrado, pela `chCTe` quando ela vier |
| `recusada` | o CT-e que este substituiria já foi substituído por outro | não reenvie |
| `sem-prova` | a chave consta, mas a resposta não prova que o conteúdo é o seu | não reenvie nem descarte. Alguém precisa olhar |
| `indefinida` | a consulta não decidiu, por exemplo com o serviço parado | chame `retomar` mais tarde |

O mesmo vale para três recusas: 204 (a chave já foi autorizada), 539 (o número já foi autorizado com outra chave) e 570 (o CT-e a substituir já foi substituído). O programa provoca a queda nos dois momentos possíveis e, no fim, também a da consulta:

```ts exemplos/sem-resposta.ts
async function gravar(nCT: number): Promise<string> {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  return assinarCte(montagem.valor, assinador); // no seu sistema, grave antes de devolver
}

// A SEFAZ autorizou, e a resposta se perdeu.
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
console.log('CT-e 10:', await enviar(await gravar(10)));

// O pedido não chegou à SEFAZ.
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeRecepcaoSincV4' });
console.log('CT-e 11:', await enviar(await gravar(11)));

// A SEFAZ autorizou, a resposta se perdeu, e a consulta também caiu. Mais tarde, `retomar`.
const assinado = await gravar(12);
sim.injetarFalha({ tipo: 'derrubar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
console.log('CT-e 12:', await enviar(assinado));
console.log('CT-e 12, mais tarde:', await retomar(assinado));

console.log('registrados na SEFAZ:', sim.ctes().length);
```

```text saída de sem-resposta.ts
consulta: concluida
CT-e 10: autorizado 100
consulta: reenviar
CT-e 11: autorizado 100
consulta: sem resposta
CT-e 12: pendente
consulta: concluida
CT-e 12, mais tarde: autorizado 100
registrados na SEFAZ: 3
```

Cada número tem um CT-e só na SEFAZ, nos três casos.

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

O primeiro desfecho é `pendente`: ninguém sabe ainda, e os bytes ficaram no store. `store.ler` devolve o registro de uma `ref`, e `store.listarPendentes`, os parados. O XML assinado está no campo `xml`. `retomar` consulta a chave com eles e conclui. Uma segunda chamada a `emitir('viagem-42', ...)` faria o mesmo, ignorando a entrada nova.

| `tipo` do desfecho | O que fazer |
|---|---|
| `autorizado` | nada: o `aoDecidir` já guardou. Se `situacaoAtual` vier `cancelado`, o CT-e foi autorizado e já está cancelado: o seu `aoDecidir` precisa guardá-lo assim |
| `ja-guardado` | nada: a função `jaGuardado`, que você pode passar a `criarEmissorCte` ao lado do `aoDecidir`, respondeu que o CT-e já está no seu sistema |
| `recusado` | mostrar o motivo, corrigir e emitir de novo com a mesma `ref`. Os bytes recusados saem do store, menos no 204 e no 539: ali eles ficam, e um novo `emitir` com a mesma `ref` os retransmite. Consulte a chave antes |
| `pendente` | chamar `retomar` mais tarde, ou deixar para o job. Se a carga já saiu com outro CT-e, [não retome](contingencia.md#o-ct-e-que-ficou-para-trás) |
| `divergente` | alguém precisa olhar. A SEFAZ tem outro CT-e no número ou, com `conteudo: 'sem-digval'`, a chave está autorizada, mas a resposta não prova que o conteúdo é o seu. Não emita outro antes de conferir |

A entrada que não passa na montagem lança `ErroDeValidacao`, com as [mesmas ocorrências](recusas.md) em `erro.ocorrencias`, antes de gravar qualquer coisa.

### O job que retoma os parados

Agende o `retomarPendentes`, do `@sinete/emissor`. O programa é `retomar-pendentes.ts`:

```ts exemplos/retomar-pendentes.ts
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { MontarCteOpcoes } from '@sinete/cte';
import { criarEmissorCte } from '@sinete/cte/emissor';
import type { EmissorRetomavel } from '@sinete/emissor';
import { retomarPendentes } from '@sinete/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const store = criarMemoriaStore({ relogio }); // em produção, um TransmissaoStore sobre o seu banco
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store,
  aoDecidir: (registro, desfecho) => console.log('guardar', registro.ref, desfecho.tipo),
});

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois', montagem: Partial<MontarCteOpcoes> = {}) {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { cte: { ...dados, nCT }, montagem })).tipo);
}

/** O job não avisa da recusa definitiva, que apaga os bytes. O `comAviso` a guarda para o job gravar. */
const recusas: { ref: string; cStat: string }[] = [];
const semAviso: EmissorRetomavel = emissor;
const comAviso: EmissorRetomavel = {
  async retomar(ref, opcoes) {
    const desfecho = await semAviso.retomar(ref, opcoes);
    if (desfecho?.tipo === 'recusado') recusas.push({ ref, cStat: desfecho.cStat });
    return desfecho;
  },
};

async function gravarRecusa(recusa: { ref: string; cStat: string }) {
  console.log('recusado:', recusa.ref, recusa.cStat); // aqui, grave no seu banco
}

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  const r = await retomarPendentes({
    store,
    usarEmissor: (_registro, retomar) => retomar(comAviso),
    aoAlertar: (registro) => console.log('avisar alguém:', registro.ref),
  });
  console.log('job:', JSON.stringify(r.desfechos));
  for (let recusa = recusas[0]; recusa !== undefined; recusa = recusas[0]) {
    await gravarRecusa(recusa); // se falhar, o job falha à vista e a recusa continua na fila
    recusas.shift();
  }
}

await emitirSemResposta(71, 'depois'); // a SEFAZ autorizou
await emitirSemResposta(72, 'antes'); // a SEFAZ não recebeu
await job();
await job(); // nada ficou parado

await emitirSemResposta(73, 'antes');
sim.definirParalisacao('108', 'MT');
for (let i = 0; i < 3; i++) await job(); // na terceira tentativa, o alerta
sim.definirParalisacao(undefined, 'MT');
relogio.avancar(3_600_000); // depois do alerta, uma tentativa por hora
await job();

// Este sai quase no fim das 168 horas, e a SEFAZ o recusa quando o job reenvia.
const tempo = contextoDeTempo({ emissao: relogioFixo(new Date(relogio.agora().getTime() - 167.9 * 3_600_000)) });
await emitirSemResposta(74, 'antes', { tempo });
await job();
await emissor.fechar();
```

```text saída de retomar-pendentes.ts
71 pendente
72 pendente
guardar viagem-71 autorizado
guardar viagem-72 autorizado
job: {"resolvida":2}
job: {}
73 pendente
job: {"sem-desfecho":1}
job: {"sem-desfecho":1}
avisar alguém: viagem-73
job: {"sem-desfecho":1}
guardar viagem-73 autorizado
job: {"resolvida":1}
74 pendente
job: {"resolvida":1}
recusado: viagem-74 228
```

- **`usarEmissor`** entrega o emissor de cada registro. Com um certificado só, é sempre o mesmo. Com vários emitentes, escolha pelo registro, como em [retomar documentos pendentes](../../../docs/guia/como-fazer/retomada.md).
- **O intervalo** precisa ser maior que 7 minutos. Depois desse tempo a execução não começa outra retomada, mas termina a que está em curso, então duas execuções ainda podem se encontrar. A trava do store impede o envio duplo. O job pega até 5 CT-e por vez, parados há pelo menos 5 minutos.
- **A recusa definitiva não chega a nenhum aviso do job.** Se a SEFAZ recusa o CT-e no reenvio, os bytes saem do store, a execução o conta como `resolvida`, e nem `aoDecidir` nem `aoAlertar` são chamados. Por isso o programa envolve o emissor com `comAviso`, que guarda a recusa numa fila, e o job a grava depois do `retomarPendentes`. Grave o `cStat` e o `xMotivo` no seu sistema, para alguém corrigir e emitir de novo. Não grave dentro do `comAviso`: os bytes já saíram do store, e um erro lançado ali some, também sem aviso.
- **A fila fica na memória.** Se o processo cair antes de gravar, a recusa se perde. Para achar esse caso, procure no seu sistema os CT-e ainda pendentes para os quais `emissor.retomar(ref)` devolve `undefined`: não há mais bytes no store, e o CT-e precisa que alguém o confira pela chave antes de emitir de novo.
- **`desfechos`** conta o resultado de cada retomada: `resolvida` teve uma resposta definitiva, autorizada ou recusada, e em `sem-desfecho` os bytes continuam no store: o CT-e está `pendente` ou `divergente`, ou a retomada lançou erro.
- **`aoAlertar`** é chamado na terceira tentativa sem desfecho e, para o `divergente`, já na primeira, porque tentar de novo não resolve. O segundo argumento diz o caso: o desfecho, ou o `erro` lançado. Dali em diante, o job tenta aquele CT-e uma vez por hora.
- **Depois de 3 dias da gravação, o CT-e sai do job sem alerta.** Ele continua no store, e `emissor.retomar(ref)` ainda o conclui. Mostre os antigos na sua tela com `store.listarPendentes`, passando um `idadeMaximaMs` maior, ou aumente o do job em `politica.idadeMaximaMs`.
- **Um store com vários documentos** precisa de um filtro: `deveRetomar: (r) => String(r.tipo) === 'cte'`. O tipo TypeScript `TipoDocumento` ainda não inclui `cte`.

## Armadilhas

- **Gerar outro número para "destravar".** Se o primeiro CT-e foi autorizado, a carga fica com dois.
- **Consultar em laço.** Mais de 10 consultas da mesma chave em uma hora podem dar o código 678 (MOC, Visão Geral, item 8.2). Espace as tentativas.

## Veja também

- [Emitir em contingência](contingencia.md), para quando a SEFAZ está fora.
- [Por que gravar os bytes antes do envio](../../../docs/guia/explicacao/bytes-antes-do-envio.md).
