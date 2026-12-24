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

/** Envia os bytes. A recusa só é definitiva no primeiro envio deles: no reenvio, o anterior ainda pode ser autorizado. */
async function enviar(assinado: string, reenvio = false): Promise<string> {
  const r = await cliente.autorizar(assinado).catch(duvida);
  const guardado = await guardar(r);
  if (guardado !== undefined) return guardado;
  // Estes falam de um CT-e que já existe, e o 999 pode vir depois da autorização: a consulta decide.
  if (r?.tipo === 'recusado' && !['204', '205', '218', '539', '570', '999'].includes(r.cStat)) {
    return reenvio ? `pendente, com o reenvio recusado: ${r.cStat}` : `recusado ${r.cStat}`;
  }
  return retomar(assinado, r, !reenvio);
}

/** Continua um envio que ficou sem decisão, na hora ou no dia seguinte. Começa sempre pela consulta. */
async function retomar(assinado: string, anterior?: ResultadoAutorizacao, reenviar = true): Promise<string> {
  const resolucao = await resolverEnvioSemResposta(cliente, assinado, anterior).catch(duvida);
  console.log('consulta:', resolucao?.acao ?? 'sem resposta');
  if (resolucao?.acao === 'concluida') {
    const guardado = (await guardar(resolucao.resultado)) ?? 'sem-prova';
    return resolucao.situacao === 'cancelado' ? `${guardado}, e já cancelado` : guardado;
  }
  if (resolucao?.acao === 'reenviar' && reenviar) return enviar(resolucao.cteAssinado, true);
  if (resolucao === undefined || ['reenviar', 'indefinida'].includes(resolucao.acao)) return 'pendente'; // tente mais tarde
  return resolucao.acao; // divergente, recusada ou sem-prova: não se repete, veja a tabela
}
```

`enviar` e `retomar` são separados de propósito. Depois de um envio sem resposta, a recusa do reenvio pode não dizer nada do primeiro, nem logo depois de a consulta responder 217 (não consta): ele ainda pode ser autorizado, e a SEFAZ responde 108 (serviço parado) ou 678 (consumo indevido) antes de olhar o CT-e. [Só a recusa do conteúdo](#sem-o-emissor) vale para os dois. O programa não separa as duas: todo reenvio recusado fica `pendente`, e quem volta a um CT-e sem decisão chama `retomar`, nunca `enviar`.

Se o reenvio continua recusado, veja [se a dúvida não acaba](#se-a-dúvida-não-acaba).

`semResposta` separa o erro de um pedido que pode ter chegado do erro que com certeza não saiu da máquina, como uma configuração errada. Só o primeiro pede consulta.

`resolverEnvioSemResposta` consulta a chave e compara o resumo do conteúdo autorizado com o dos seus bytes. Siga a `acao`:

| `acao` | O que aconteceu | O que fazer |
|---|---|---|
| `concluida` | a SEFAZ tem este CT-e | guarde `resolucao.resultado.valor.cteProc`, quando `resultado.tipo` é `autorizado`. Confira `situacao`: ele pode já estar cancelado |
| `reenviar` | a chave não consta | envie `cteAssinado`, os mesmos bytes |
| `divergente` | o número é de outro CT-e, ou a chave tem outro conteúdo | não reenvie. Recupere o registrado, pela `chCTe` quando ela vier |
| `recusada` | o CT-e a substituir já foi substituído, e a chave deste não consta | não reenvie. Se algum envio dele ficou sem resposta, consulte de novo mais tarde |
| `sem-prova` | a chave consta, mas a resposta não prova que o conteúdo é o seu | não reenvie nem descarte. Alguém precisa olhar |
| `indefinida` | a consulta não decidiu, por exemplo com o serviço parado | chame `retomar` mais tarde |

O mesmo vale para seis recusas: 204 (a chave já foi autorizada), 205 (denegada), 218 (já cancelada), 539 (o número já foi autorizado com outra chave), 570 (o CT-e a substituir já foi substituído) e 999 (exceção, que pode vir depois da autorização). O programa provoca a queda nos dois momentos possíveis e, no fim, também a da consulta:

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
| `recusado` | mostrar o motivo, corrigir e emitir de novo com a mesma `ref`: o número está livre. Se houve um envio sem resposta antes, a recusa é do conteúdo e vale também para ele, porque os bytes são os mesmos. Duas exceções: com 108, 109 ou 114, espere ou emita em contingência com [outro `nCT`](contingencia.md), e o off-line que já saiu com a carga se refaz [com a mesma chave](contingencia.md#se-o-off-line-for-recusado). Os bytes saem do store |
| `pendente` | chamar `retomar` mais tarde, ou deixar para o job. Os bytes ficam no store, e um novo `emitir` com a mesma `ref` os retransmite. Com `naoConsta: true`, a consulta não achou a chave, e isso não libera o número: veja [se a dúvida não acaba](#se-a-dúvida-não-acaba). Se a carga já saiu com outro CT-e, [não retome](contingencia.md#o-ct-e-que-ficou-para-trás) |
| `divergente` | alguém precisa olhar. A SEFAZ tem outro CT-e no número ou, com `conteudo: 'sem-digval'`, a chave está autorizada, mas a resposta não prova que o conteúdo é o seu. Não emita outro antes de conferir |

A entrada que não passa na montagem lança `ErroDeValidacao`, com as [mesmas ocorrências](recusas.md) em `erro.ocorrencias`, antes de gravar qualquer coisa.

### O job que retoma os parados

Agende o `retomarPendentes`, do `@sinete/emissor`. O programa é `retomar-pendentes.ts`:

```ts exemplos/retomar-pendentes.ts
import { criarEmissorCte } from '@sinete/cte/emissor';
import type { ResumoRetomada } from '@sinete/emissor';
import { resumoParcial, retomarPendentes } from '@sinete/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const store = criarMemoriaStore({ relogio }); // em produção, um TransmissaoStore sobre o seu banco
const viagens = new Map<string, { chave: string; estado: string }>(); // em produção, a tabela do seu sistema
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store,
  aoDecidir: ({ ref, id }, desfecho) => {
    const cancelado = desfecho.tipo === 'autorizado' && desfecho.situacaoAtual === 'cancelado';
    viagens.set(ref, { chave: id, estado: cancelado ? 'cancelado' : desfecho.tipo });
    console.log('guardar', ref, desfecho.tipo);
  },
});

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois', entrada = dados) {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  const d = await emissor.emitir(`viagem-${nCT}`, { ...entrada, nCT });
  if (d.tipo !== 'autorizado') viagens.set(`viagem-${nCT}`, { chave: d.id, estado: d.tipo }); // o aoDecidir já gravou
  console.log(nCT, d.tipo);
}

/** Os bytes das recusadas já saíram do store, e nenhum outro gancho avisa. Na `incerta`, o descarte falhou. */
function registrar(resumo?: ResumoRetomada) {
  for (const { ref, id, cStat, incerta } of resumo?.recusadas ?? []) {
    // Enquanto o lote rodava, o corrigido pode ter sido autorizado com a mesma ref. Fora isso, grave sempre,
    // mesmo sem linha na tabela: o processo pode ter caído antes de gravá-la.
    if (['autorizado', 'cancelado'].includes(viagens.get(ref)?.estado ?? '')) continue;
    viagens.set(ref, { chave: id, estado: incerta ? 'conferir' : `recusado ${cStat}` });
  }
}

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  try {
    const r = await retomarPendentes({
      store,
      usarEmissor: (_registro, retomar) => retomar(emissor),
      aoAlertar: ({ ref }, ultimo, _tentativas, aviso) => {
        if ('erro' in ultimo) console.log('avisar:', ref, 'a retomada lançou', String(ultimo.erro));
        else console.log('avisar:', ref, aviso?.motivo, ultimo.tipo, 'cStat' in ultimo ? ultimo.cStat : '');
      },
    });
    registrar(r);
    console.log('job:', JSON.stringify(r.desfechos));
  } catch (erro) {
    registrar(resumoParcial(erro)); // o banco ou o seu aoAlertar falhou no meio: guarde o que já saiu
    throw erro;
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

// O emitente deste não é o dono do certificado: a SEFAZ recusa o conteúdo quando o job reenvia.
const { IE, xNome, CRT, endereco } = dados.emitente;
const outraEmpresa = { CNPJ: '11444777000161', IE, xNome, CRT, endereco };
await emitirSemResposta(74, 'antes', { ...dados, emitente: outraEmpresa });
await job();
for (const [ref, { estado }] of viagens) console.log(ref, estado);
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
avisar: viagem-73 sem-desfecho pendente 108
job: {"sem-desfecho":1}
guardar viagem-73 autorizado
job: {"resolvida":1}
74 pendente
job: {"recusada":1}
viagem-71 autorizado
viagem-72 autorizado
viagem-73 autorizado
viagem-74 recusado 213
```

- **`usarEmissor`** entrega o emissor de cada registro. Com um certificado só, é sempre o mesmo. Com vários emitentes, escolha pelo registro, como em [retomar documentos pendentes](../../../docs/guia/como-fazer/retomada.md).
- **O intervalo** precisa ser maior que 7 minutos. Depois desse tempo a execução não começa outra retomada, mas termina a que está em curso, então duas execuções ainda podem se encontrar. A trava do store impede o envio duplo. O job pega até 5 CT-e por vez, parados há pelo menos 5 minutos.
- **`recusadas`** lista os CT-e que a SEFAZ recusou de vez, com `ref`, `id` (a chave), `meta`, `cStat` e `xMotivo`. Grave a lista inteira no seu sistema antes de qualquer outra chamada, mesmo o CT-e que o seu sistema não conhece: o processo pode ter caído antes de você gravar a viagem. Só não marque por cima de um já autorizado, porque o corrigido pode ter saído com aquela `ref` enquanto o lote rodava. Nem `aoDecidir` nem `aoAlertar` são chamados para eles. No programa, é o 74. O job só reenvia o que já tinha ficado sem decisão, e o emissor só devolve `recusado` nesse caso quando a recusa é do conteúdo, que vale também para o primeiro envio, porque os bytes são os mesmos. O número está livre: corrija e emita de novo com a mesma `ref`, ou, se for um off-line que já saiu com a carga, [com a mesma chave](contingencia.md#se-o-off-line-for-recusado). A recusa que não diz nada do primeiro envio, como a 228 (prazo), fica em `sem-desfecho`, com os bytes no store. Com `incerta: true`, o banco falhou no descarte, e os bytes podem continuar lá: não libere o número por ela, consulte a chave antes. Se `retomarPendentes` lançar, `resumoParcial(erro)` devolve a lista até ali. Se o processo morrer antes de você ler a lista, ela se perde: trate como dúvida o CT-e que o seu sistema tem como pendente e que não está mais no store.
- **`desfechos`** conta o resultado de cada retomada. Em `resolvida`, o CT-e foi guardado, ou a gravação já tinha saído. Em `recusada`, a SEFAZ recusou. Em `sem-desfecho`, os bytes continuam no store: o CT-e está `pendente` ou `divergente`, ou a retomada lançou erro.
- **`aoAlertar`** é chamado na terceira tentativa sem desfecho e, para o `divergente`, já na primeira, porque tentar de novo não resolve. Depois dele, o job tenta aquele CT-e uma vez por hora. **Ele vem uma vez só por gravação:** se o motivo mudar depois, não há outro alerta, então mostre também os parados na sua tela. O quarto argumento traz um `motivo` e uma `mensagem`, mas no CT-e eles não dizem que o número está preso. Decida pelo segundo argumento:

| Segundo argumento | O que fazer |
|---|---|
| `erro` | a retomada lançou: pode ser o seu `aoDecidir`, o banco ou a configuração. Corrija, porque o CT-e pode já estar autorizado e sem ser guardado |
| `divergente` | alguém precisa olhar, como na tabela do emissor |
| `pendente` sem `cStat`, ou com 108 ou 109 | espere a SEFAZ voltar |
| `pendente` com 678 | espere uma hora |
| `pendente` com 203 ou 230 | confira a inscrição e o credenciamento do emitente na SEFAZ. Se o cadastro estava errado, acerte-o e chame `emissor.retomar(ref)`: o mesmo XML passa |
| `pendente` com 280 a 286 | troque o certificado de quem transmite, ou espere, se a falha é da lista de revogados (LCR) |
| `pendente` com 661 | espere a NF-e chegar à base da SEFAZ. Se a chave da NF-e está errada no CT-e, siga [se a dúvida não acaba](#se-a-dúvida-não-acaba) |
| `pendente` com 114, 204, 205, 218, 228 ou 570, ou com o 999 que se repete | siga [se a dúvida não acaba](#se-a-dúvida-não-acaba) |
| `pendente` com outro `cStat` | veja a [causa da recusa](recusas.md). Se ela está no próprio CT-e, siga [se a dúvida não acaba](#se-a-dúvida-não-acaba) |

- **`adiadas`** conta os que ficaram para outra execução porque o prazo desta acabou ou porque a recusa se repetiu. Os que não couberam no lote só aparecem em `candidatas`. Com `registrarRecusa` e `recusaRecente` no store, o CT-e recusado passa a ser tentado a cada 8 horas depois de 10 tentativas, contadas também as que ficaram sem resposta.
- **Depois de 3 dias da gravação, o CT-e sai do job sem alerta.** Ele continua no store, e `emissor.retomar(ref)` ainda o conclui. Mostre os antigos na sua tela com `store.listarPendentes`, passando um `idadeMaximaMs` maior, ou aumente o do job em `politica.idadeMaximaMs`.
- **Se a carga já saiu com outro CT-e, tire o antigo do job** com `deveRetomar`, e não chame `emissor.retomar` para ele: os dois transmitem, e a carga ficaria com dois CT-e. Veja [o CT-e que ficou para trás](contingencia.md#o-ct-e-que-ficou-para-trás).
- **Um store com vários documentos** precisa de um filtro: `deveRetomar: (r) => String(r.tipo) === 'cte'`. O tipo TypeScript `TipoDocumento` ainda não inclui `cte`.

## Se a dúvida não acaba

Um envio ficou sem resposta, a consulta responde 217 e o reenvio volta com uma recusa que não diz nada do primeiro, como a 228 (prazo) ou a 114 (SVC desligada). **Nenhum 217 libera o número, nem repetido:** o primeiro envio ainda pode ser autorizado. No emissor, esse caso é o `pendente`, e o XML fica no store.

1. Guarde uma cópia do XML, com a chave, o `cStat` e o `xMotivo`. Não apague a gravação do store.
2. Não emita outro CT-e para a mesma prestação.
3. Consulte a chave em mais de um momento. Se ela aparece, chame `retomar`: o CT-e que existe é guardado.
4. Se ela não aparece, fale com o suporte da SEFAZ e com o contador. São eles que dizem o que fazer com o número.

### Sem o emissor

A recusa do conteúdo, como a do CFOP (676), encerra a dúvida e libera o número: os bytes são os mesmos, então ela vale para todos os envios. Ela aponta um valor escrito no próprio CT-e, que estaria errado em qualquer dia e com qualquer cadastro. **Se você não tem certeza de que é esse o caso, há dúvida.** Mantêm a dúvida, porque podem ter vindo depois de o primeiro envio ser autorizado:

- o serviço, a SVC e o consumo indevido (108, 109, 114, 678);
- o prazo, a versão do leiaute e o certificado, tanto o de quem transmite quanto o da assinatura (228, 239, 280 a 286, 291, 293, 294, 296);
- o cadastro e a base da SEFAZ (203, 230, 231, 661);
- outro documento cancelado, substituído ou complementado (570, 652);
- qualquer código que você não conheça.

São exemplos, e não a lista toda. O emissor traz a classificação de cada código e separa as duas sozinho. O `sem-resposta.ts`, mais simples, deixa toda recusa do reenvio como `pendente`.

Para saber se algum envio ficou sem resposta, anote cada um **antes** de ele sair:

- **Feche a anotação**, com o `cStat` recebido, só quando o corpo da resposta é o retorno da recepção, legível e com esse código.
- **Deixe aberta** em todo o resto: queda, erro HTTP, falha SOAP, corpo ilegível ou cortado, e o processo que morreu no meio do envio.

Sem uma recusa do conteúdo, há dúvida quando uma anotação ficou aberta ou não existe, mesmo que um envio posterior tenha sido respondido. Também há quando algum envio, não só o último, voltou com 204, 205, 218, 539, 570 ou 999: a SEFAZ pode ter o CT-e.

## Armadilhas

- **Gerar outro número para "destravar".** Se o primeiro CT-e foi autorizado, a carga fica com dois.
- **Consultar em laço.** Mais de 10 consultas da mesma chave em uma hora podem dar o código 678 (MOC, Visão Geral, item 8.2). Espace as tentativas.

## Veja também

- [Emitir em contingência](contingencia.md), para quando a SEFAZ está fora.
- [Por que gravar os bytes antes do envio](../../../docs/guia/explicacao/bytes-antes-do-envio.md).
