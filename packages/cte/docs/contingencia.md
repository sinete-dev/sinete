# Como emitir em contingência

Duas saídas para quando o CT-e não pode ser autorizado do jeito normal:

| | Off-line (`tpEmis` 2) | SVC (`tpEmis` 7 ou 8) |
|---|---|---|
| Quando | você está sem acesso à SEFAZ | a SEFAZ da UF parou e ligou a SEFAZ Virtual de Contingência (SVC) |
| Autorização | depois, na SEFAZ da UF, com os mesmos bytes | na hora, na SVC |
| A carga sai com | o DACTE de contingência, sem protocolo | o DACTE normal |
| Não serve para | o CT-e de substituição | o complementar e o de substituição |

**O número é sempre novo.** O CT-e que já foi enviado como normal pode ter sido autorizado, mesmo sem resposta, e o número dele não se reaproveita em contingência.

## O CT-e que ficou para trás

Vale para as três formas desta página, com o cliente ou com o emissor. Se um envio normal ficou sem resposta e você emitiu outro CT-e para a mesma carga, em contingência, **nunca mais transmita o primeiro**. Se ele não tinha chegado à SEFAZ, o reenvio o autoriza, e a carga fica com dois CT-e.

Quando a SEFAZ voltar, só consulte a chave dele, com `cliente.consultar(chave)`:

- **autorizado:** [cancele-o](cancelamento.md), porque a carga saiu com o outro;
- **217, não consta:** não faça nada.

Não use `resolverEnvioSemResposta` nem `retomar` para isso, porque o passo seguinte deles é reenviar. No emissor, emita o CT-e de contingência com outra `ref`: com a mesma, ele acha os bytes gravados, ignora a entrada nova e transmite o primeiro. E tire a `ref` antiga do job, com o `deveRetomar` do `retomarPendentes`.

## Off-line

O programa é `contingencia-offline.ts`.

```ts exemplos/contingencia-offline.ts
import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { assinarCte, montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, relogio } = await prepararSimulador();

/** Emite sem falar com a SEFAZ: assina, guarda os bytes e imprime. */
async function emitirOffline(nCT: number): Promise<string> {
  const entrada: DadosCte = {
    ...dados,
    nCT, // número novo, que nunca saiu como normal
    contingencia: { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso à internet na filial' },
  };
  const montagem = await montarCte(entrada, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  const assinado = await assinarCte(montagem.valor, assinador);
  await writeFile(`cte-${nCT}.xml`, assinado);
  await writeFile(`dacte-${nCT}.pdf`, gerarPdf(dacte(assinado)));
  console.log(`CT-e ${nCT}: tpEmis`, montagem.valor.chave.slice(34, 35));
  return assinado;
}
```

`dhCont` é a hora em que a contingência começou e `xJust`, o motivo, com pelo menos 15 caracteres. A chave leva o `2` na posição 35. O DACTE feito do CT-e assinado, ainda sem protocolo, sai com o texto "EMITIDO EM CONTINGÊNCIA OFF-LINE" nas observações gerais, e é ele que acompanha a carga. Em homologação, o que aparece em destaque é a marca de sem valor fiscal.

Quando o acesso voltar, transmita os bytes gravados:

```ts exemplos/contingencia-offline.ts
const noPrazo = await emitirOffline(20);
const atrasado = await emitirOffline(21);

relogio.avancar(3 * 3_600_000); // a internet voltou
console.log('dentro das 168 horas:', (await cliente.autorizar(noPrazo)).cStat);
relogio.avancar(168 * 3_600_000);
console.log('depois das 168 horas:', (await cliente.autorizar(atrasado)).cStat);
```

```text saída de contingencia-offline.ts
CT-e 20: tpEmis 2
CT-e 21: tpEmis 2
dentro das 168 horas: 100
depois das 168 horas: 150
```

O 100 e o 150 são autorizações, e os dois voltam como `autorizado`. O 150 diz que a transmissão passou de 168 horas da emissão (NT 2026.004). A recusa 228, de emissão com mais de 168 horas, não vale para a off-line: não monte outro CT-e. Ainda assim, transmita assim que puder. As regras de MG são próprias, e a NT não diz se a UF aceita a off-line. Confirme com a SEFAZ-MG.

### Com o emissor

O [emissor](sem-resposta.md) recebe a mesma `contingencia` na entrada, grava os bytes e tenta transmitir na hora. O programa é `contingencia-offline-emissor.ts`.

```ts exemplos/contingencia-offline-emissor.ts
import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { criarEmissorCte } from '@sinete/cte/emissor';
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

const entrada: DadosCte = {
  ...dados,
  nCT: 22,
  contingencia: { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso a internet na filial' },
};
```

Sem internet, o desfecho é `pendente`, e os bytes ficam no store. É deles que sai o DACTE:

```ts exemplos/contingencia-offline-emissor.ts
// Sem internet: nem a autorização nem a consulta saem.
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeRecepcaoSincV4' });
sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
const d = await emissor.emitir('viagem-22', entrada);
if (d.tipo !== 'pendente') throw new Error(`a SEFAZ respondeu: ${d.tipo}`);

const gravado = await store.ler('cte' as never, 'viagem-22'); // o tipo TipoDocumento ainda não inclui 'cte'
if (gravado === undefined) throw new Error('nada gravado');
await writeFile('dacte-22.pdf', gerarPdf(dacte(gravado.xml))); // vai com a carga
console.log('impresso, tpEmis', gravado.id[34]);

sim.definirParalisacao('108', 'MT'); // a internet voltou, e a SEFAZ está parada
console.log('com a SEFAZ parada:', (await emissor.retomar('viagem-22'))?.tipo);
sim.definirParalisacao(undefined, 'MT');
const fim = await emissor.retomar('viagem-22');
console.log('depois:', fim?.tipo, '| mesma chave:', fim?.id === gravado.id);
await emissor.fechar();
```

```text saída de contingencia-offline-emissor.ts
impresso, tpEmis 2
com a SEFAZ parada: pendente
guardar viagem-22 autorizado
depois: autorizado | mesma chave: true
```

O CT-e off-line já saiu com a carga, então o emissor também guarda os bytes quando a recusa não é do documento: serviço parado (108 e 109), consumo indevido (678), credenciamento, NF-e que ainda não chegou à SEFAZ, código desconhecido. O desfecho vem `pendente`, com o `cStat`, e `retomar` transmite o mesmo XML. Só a recusa que esse XML nunca vence volta como `recusado`, e aí os bytes saem do store. Por isso, **guarde uma cópia do XML que você imprimiu**.

No job, dê uma hora de espera à off-line, porque insistir num 678 pode prolongar o bloqueio. A política vale para a execução inteira, então são duas. Com `const offline = (r) => String(r.tipo) === 'cte' && r.id[34] === '2'`:

- uma chamada de `retomarPendentes` com `deveRetomar: offline` e `politica: { paradaHaMs: 60 * 60_000 }`;
- outra com `deveRetomar: (r) => !offline(r)` e a política padrão.

O job só pega o que foi gravado há até 3 dias. Se a falta de acesso puder durar mais, aumente `idadeMaximaMs` na execução da off-line.

### Se o off-line for recusado

A carga já saiu com o DACTE dele, então não troque o número. O MOC (Visão Geral, item 11.5.2) manda gerar o CT-e de novo com a mesma série e o mesmo número, corrigir o erro e pedir a autorização. Não podem mudar o valor, o imposto, o emitente, o tomador, o remetente, o destinatário nem a data de emissão. Passe também o código numérico da chave original, em `cCT: chave.slice(35, 43)`. Sem ele, o sinete sorteia outro, a chave muda e o DACTE que acompanha a carga deixa de valer. Com a mesma chave, imprima e entregue de novo só se a correção mudar o que está impresso.

Para manter a data, leia o `dhEmi` do XML gravado e use o relógio parado nele: `const tempo = contextoDeTempo({ emissao: relogioFixo(dhEmi) })`, de `@sinete/core`. No `montarCte`, ele vai nas opções, em `tempo`. No emissor, a entrada vira `{ cte: { ...dados, nCT, cCT, contingencia }, montagem: { tempo } }`. `contingencia` repete o `dhCont` e o `xJust`, também lidos do XML: `dhCont: new Date(texto)`. O XML não guarda os milissegundos, e um `dhCont` vindo do seu sistema pode ficar depois do `dhEmi`, o que a montagem recusa.

Se o emissor deixou o CT-e `pendente` e o erro é mesmo de dado, como uma chave de NF-e errada, tire a gravação do store antes de emitir o corrigido com a mesma `ref`. Uma retomada pode ter autorizado o CT-e sem a resposta chegar, e descartar nesse momento perde o XML do documento que vale. O `emissor.descartar`, do [guia de retomada](../../../docs/guia/como-fazer/retomada.md), não existe no emissor do CT-e. Use o programa `refazer-offline.ts`. O CT-e 24 não chegou à SEFAZ, e o 25 foi autorizado sem a resposta chegar:

```ts exemplos/refazer-offline.ts
import { writeFile } from 'node:fs/promises';
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import { CTE_NS } from '@sinete/cte';
import type { EntradaCte } from '@sinete/cte/emissor';
import { criarEmissorCte } from '@sinete/cte/emissor';
import type { RegistroTransmissao } from '@sinete/emissor';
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
const tipo = 'cte' as never; // o tipo TipoDocumento ainda não inclui cte

/** A entrada corrigida, com a chave, a data e a contingência do XML que saiu com a carga. */
function corrigir(xml: string, corrigidos: typeof dados): EntradaCte {
  const infCte = primeiroFilho(lerXml(xml).raiz, 'infCte', CTE_NS) as ElementoXml;
  const ide = primeiroFilho(infCte, 'ide', CTE_NS) as ElementoXml;
  const campo = (nome: string) => textoDe(primeiroFilho(ide, nome, CTE_NS) as ElementoXml);
  const cte = {
    ...corrigidos,
    serie: campo('serie'),
    nCT: campo('nCT'),
    cCT: campo('cCT'),
    contingencia: { tpEmis: '2', dhCont: new Date(campo('dhCont')), xJust: campo('xJust') },
  } as const;
  return { cte, montagem: { tempo: contextoDeTempo({ emissao: relogioFixo(new Date(campo('dhEmi'))) }) } };
}

async function refazerOffline(ref: string, corrigidos: typeof dados): Promise<string> {
  const trava = await store.travar(tipo, ref, 60_000);
  if (trava === undefined) return 'em transmissão, tente mais tarde';
  let entrada: EntradaCte | undefined;
  let meta: RegistroTransmissao['meta'] = {};
  try {
    const gravado = await store.ler(tipo, ref);
    if (gravado === undefined) return 'nada gravado';
    meta = gravado.meta; // o que você guardou com o CT-e, como o emitente
    const correcao = corrigir(gravado.xml, corrigidos);
    await emissor.assinar(correcao); // a entrada inválida lança aqui, antes de apagar qualquer coisa
    const consulta = await emissor.cliente.consultar(gravado.id);
    if (consulta.cStat === '217') {
      await writeFile(`${ref}-${gravado.gravacao}.xml`, gravado.xml); // a cópia vem antes do descarte
      await store.descartar(trava);
      entrada = correcao;
    } else if (['216', '600'].includes(consulta.cStat)) {
      return `${consulta.cStat}, outro CT-e usa este número: confira a numeração`; // esperar não resolve
    } else if (consulta.tipo !== 'autorizado') {
      return `${consulta.cStat}, tente mais tarde`; // não diz se consta: não descarte nem retome
    }
  } finally {
    await store.soltar(trava);
  }
  const desfecho = entrada === undefined ? await emissor.retomar(ref) : await emissor.emitir(ref, entrada, { meta });
  return `${desfecho?.tipo} ${entrada === undefined ? 'o original' : 'o corrigido'}`;
}

const contingencia = { tpEmis: '2', dhCont: relogio.agora(), xJust: 'Sem acesso à internet na filial' } as const;
for (const nCT of [24, 25]) {
  // O 24 não chegou à SEFAZ. O 25 foi autorizado, e a resposta se perdeu. Nos dois, a consulta também caiu.
  sim.injetarFalha({ tipo: 'derrubar', fase: nCT === 24 ? 'antes' : 'depois' }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  console.log(nCT, (await emissor.emitir(`viagem-${nCT}`, { ...dados, nCT, contingencia })).tipo);
}
relogio.avancar(3_600_000);

const impressa = (await store.ler(tipo, 'viagem-24'))?.id as string; // a chave do DACTE que está com a carga
const corrigidos = { ...dados, complemento: { xObs: 'Corrigido' } };
sim.definirParalisacao('108', 'MT');
console.log('viagem-24:', await refazerOffline('viagem-24', corrigidos));
sim.definirParalisacao(undefined, 'MT');
console.log('viagem-24:', await refazerOffline('viagem-24', corrigidos));
console.log('viagem-25:', await refazerOffline('viagem-25', corrigidos));

console.log('a chave impressa vale:', sim.cte(impressa) !== undefined);
await emissor.fechar();
```

```text saída de refazer-offline.ts
24 pendente
25 pendente
viagem-24: 108, tente mais tarde
guardar viagem-24 autorizado
viagem-24: autorizado o corrigido
guardar viagem-25 autorizado
viagem-25: autorizado o original
a chave impressa vale: true
```

`refazerOffline` pega a trava antes de tudo, para nenhuma retomada transmitir no meio, e assina a correção antes de apagar o original, para a entrada inválida falhar sem perder nada. Depois, a consulta decide:

- **217, não consta:** guarda uma cópia do XML original, descarta os bytes e emite o corrigido.
- **Autorizado:** o CT-e que vale é o original, e `retomar` o conclui. A correção não vai.
- **216 ou 600:** outro CT-e já usa o número, com outra chave. Esperar não resolve: alguém precisa conferir a numeração.
- **Qualquer outra resposta, ou nenhuma:** nada muda. Não chame `retomar`, que poderia transmitir o XML errado.

Se o processo cair depois do descarte, ou se o corrigido voltar `recusado`, não há mais bytes no store: chame `emissor.emitir(ref, corrigir(copia, corrigidos), { meta })` com a cópia. O programa grava nela só o XML: guarde o `meta` junto. Dois cuidados que o programa não toma por você:

- **Espere 5 minutos depois do último envio.** A consulta pode ainda não mostrar um CT-e que acabou de chegar.
- **Não descarte se algum envio voltou com 204 ou 539.** A SEFAZ disse que tem um CT-e com essa chave ou esse número, e o 217 de agora não desmente. Confira a chave no portal da SEFAZ.

## SVC

O programa é `contingencia-svc.ts`.

```ts exemplos/contingencia-svc.ts
import { assinarCte, cteTpEmisDaSvc, montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes, sim } = await prepararSimulador();

const tpEmis = cteTpEmisDaSvc('MT');
console.log('tpEmis da SVC de MT:', tpEmis, '| de RS:', cteTpEmisDaSvc('RS'));

const montagem = await montarCte({ ...dados, nCT: 30, contingencia: { tpEmis } }, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const assinado = await assinarCte(montagem.valor, assinador);
```

`cteTpEmisDaSvc` dá o `tpEmis` da SVC de cada UF: `7` para quem usa a SVC-RS e `8` para quem usa a SVC-SP. O cliente escolhe o endereço pela chave, na autorização e na consulta.

```ts exemplos/contingencia-svc.ts
console.log('SVC desligada:', (await cliente.autorizar(assinado)).cStat);

sim.definirSvc('MT', true); // na vida real, quem liga é a SEFAZ da UF
const status = await cliente.statusServico({ contingencia: 'svc' });
console.log('status da SVC:', status.cStat);
console.log('SVC ligada:', (await cliente.autorizar(assinado)).cStat);
```

```text saída de contingencia-svc.ts
tpEmis da SVC de MT: 7 | de RS: 8
SVC desligada: 114
status da SVC: 107
SVC ligada: 100
```

O 114 diz que a SEFAZ da UF não ligou a SVC. Confira com `statusServico({ contingencia: 'svc' })` antes de emitir: 107 ou 113 é a SVC em operação. Quem liga e desliga é a SEFAZ da UF, nunca você.

## SVC automática, pelo emissor

O [emissor](sem-resposta.md) pode entrar na SVC e sair dela sozinho. O programa é `contingencia-automatica.ts`.

```ts exemplos/contingencia-automatica.ts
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
  aoDecidir: async (registro, desfecho) => console.log('guardar', registro.ref, desfecho.tipo),
  contingencia: { automatica: true },
  aoMudarContingencia: (mudanca) => console.log('contingência:', mudanca.tipo, mudanca.escopo.uf),
  relogio, // só no simulador
  transporte, // só no simulador
});
```

Com `automatica: true`, depois de 3 falhas da SEFAZ da UF em 5 minutos o emissor pergunta à SVC. Se ela está ligada, o CT-e novo sai por lá, até a SEFAZ voltar. O programa simula a parada e a volta:

```ts exemplos/contingencia-automatica.ts
sim.definirParalisacao('108', 'MT'); // a SEFAZ-MT parou
sim.definirSvc('MT', true); // e ligou a SVC

let nCT = 40;
const emitir = async (ref: string) => {
  const d = await emissor.emitir(ref, { ...dados, nCT });
  nCT += 1; // o número que saiu como normal não volta na SVC
  console.log(ref, d.tipo, 'cStat' in d ? d.cStat : '', 'tpEmis', d.id.slice(34, 35));
};

for (const ref of ['viagem-1', 'viagem-2', 'viagem-3']) await emitir(ref);
await emitir('viagem-1');

sim.definirParalisacao(undefined, 'MT'); // a SEFAZ-MT voltou
relogio.avancar(5 * 60_000);
await emitir('viagem-2');
await emissor.fechar();
```

```text saída de contingencia-automatica.ts
viagem-1 recusado 108 tpEmis 1
viagem-2 recusado 108 tpEmis 1
contingência: entrou MT
viagem-3 recusado 108 tpEmis 1
guardar viagem-1 autorizado
viagem-1 autorizado 100 tpEmis 7
contingência: saiu MT
guardar viagem-2 autorizado
viagem-2 autorizado 100 tpEmis 1
```

O emissor muda o `tpEmis`, mas **não troca o número**. A cada nova emissão depois de um 108 ou 109, passe outro `nCT`, como o exemplo faz: ela pode sair pela SVC, que não reaproveita o número de um CT-e já enviado como normal. O envio que ficou `pendente` por falta de resposta também conta como falha: se você emitir outro CT-e para aquela carga, ele [fica para trás](#o-ct-e-que-ficou-para-trás). A off-line nunca entra sozinha.

## Armadilhas

- **Trocar o `tpEmis` de um CT-e pronto.** Ele está na chave e na assinatura. Contingência é um CT-e novo.
- **Eventos na SVC.** Ela só aceita o cancelamento (recusa 530 nos outros). A carta de correção de um CT-e autorizado na SVC vai à SEFAZ da UF, e o cliente já manda para lá.

## Veja também

- [Resolver um envio sem resposta](sem-resposta.md).
