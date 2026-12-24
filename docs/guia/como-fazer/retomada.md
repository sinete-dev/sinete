# Como retomar documentos pendentes

Um documento fica pendente quando o emissor do sinete grava os bytes assinados, mas ainda não obtém uma decisão do serviço autorizador. Isso pode acontecer porque o envio ou a consulta ficou sem resposta (`motivo: 'sem-resposta'`), porque a consulta respondeu sem decidir, por exemplo com o serviço paralisado (`consulta-indefinida`), ou porque o lote foi recebido, mas a consulta do recibo continuou indicando processamento até o fim da espera (`lote-em-processamento`, só NF-e, a Nota Fiscal Eletrônica). Há também a NFC-e, Nota Fiscal de Consumidor Eletrônica, gravada off-line sem envio pela [contingência automática](contingencia.md#contingência-automática) (`contingencia`). Enquanto ela permanece nesse estado, a retomada automática adia o envio sem contar tentativa nem gerar alerta.

O processo também pode ter caído no meio da transmissão. Em todos esses casos, os bytes continuam no `TransmissaoStore`, a interface que guarda as transmissões. Retomar é continuar com eles: consultar a chave e, se o documento não consta na SEFAZ, a Secretaria da Fazenda, reenviar os mesmos bytes. Na NFS-e Nacional, a Nota Fiscal de Serviço Eletrônica, a consulta parte do identificador da DPS, a Declaração de Prestação de Serviços enviada para gerar a nota. Retomar nunca monta o documento de novo.

Há três jeitos de retomar, e os três usam a mesma trava, então podem conviver.

## 1. O usuário tenta de novo

`emitir(ref, entrada)` com uma `ref` que já tem bytes gravados retoma com eles e ignora a entrada. É o que acontece quando a pessoa clica em "emitir" de novo no mesmo pedido. Não há nada a fazer além de usar sempre a mesma `ref` para o mesmo documento.

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const desfecho = await nfe.emitir(pedido.id, nota); // com bytes gravados para pedido.id, `nota` é ignorada
```

## 2. O seu código retoma um documento

`retomar(ref)` retoma pelos bytes gravados e devolve o desfecho, ou `undefined` se não há nada gravado para a `ref`. Não recebe entrada. Assim como `emitir`, exige uma função `aoDecidir` para guardar o documento decidido, definida no emissor ou nas opções da chamada.

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const desfecho = await nfe.retomar('pedido-42');
if (desfecho === undefined) console.log('nada gravado para pedido-42');
else if (desfecho.tipo === 'pendente') console.log('ainda sem decisão:', desfecho.motivo);
```

## 3. Um job retoma tudo o que ficou parado

`retomarPendentes` roda uma execução da retomada automática: seleciona no store as gravações paradas, sem trava em vigor e dentro da idade máxima, obtém o emissor do certificado de cada uma e chama `retomar`. O agendamento é seu (cron, fila, timer). Use um intervalo maior que `prazoMs`, de 7 minutos por padrão, para reduzir a sobreposição entre execuções. Esse prazo impede o início de novas retomadas, mas não interrompe uma que já começou; por isso, o intervalo sozinho não garante que as execuções nunca se sobreponham.

```ts
import { ehErroSinete } from 'sinete/core';
import { criarPoolDeEmissores, retomarPendentes } from 'sinete/emissor';
import { criarEmissorNfe } from 'sinete/emissor/nfe';

// Um emissor por certificado, reaproveitado entre emissões e retomadas.
const pool = criarPoolDeEmissores({
  criar: (cert) => criarEmissorNfe({ ...cert, ambiente: 'producao', store, aoDecidir }),
});

const resumo = await retomarPendentes({
  store,
  usarEmissor: async (registro, fn) => pool.usar(await certificadoDoEmitente(registro.meta), fn),
  aoAlertar: (registro, ultimo, tentativas, aviso) =>
    filaDeAlertas.gravar({
      motivo: aviso?.motivo,
      mensagem: aviso?.mensagem,
      ref: registro.ref,
      id: registro.id,
      ultimo: 'erro' in ultimo && !ehErroSinete(ultimo.erro) ? { erro: String(ultimo.erro) } : ultimo,
      tentativas,
    }),
  deveRetomar: (registro) => registro.tipo === 'nfe',
  // aoDecidir e jaGuardado: opcionais, passados a cada retomar (senão, valem os do emissor)
});
// Recusadas de vez: os bytes já saíram do store, e nenhum outro gancho avisa.
for (const r of resumo.recusadas) {
  if (r.incerta) await conferirDepois(r.tipo, r.ref, r.id);
  else await marcarRecusada(r.tipo, r.ref, r.id, r.cStat, r.xMotivo);
}
console.log(resumo.candidatas, resumo.desfechos, resumo.alertas, resumo.adiadas);
```

- `usarEmissor` recebe o registro gravado (com o `meta` que você passou em `emitir(ref, entrada, { meta })`) e disponibiliza o emissor do certificado certo durante a função recebida. O emissor precisa usar o mesmo `store`. Guarde no `meta` o que você precisa para achar o certificado (o id do emitente, não a senha).
- O quarto argumento do `aoAlertar`, `aviso`, traz o `motivo` e uma `mensagem` que diz o que fazer. `999-repetido` é o que mais importa: a SEFAZ devolve sempre o 999 (erro não catalogado), a consulta não mostra o documento, e **o número fica preso até uma pessoa decidir**. Ele alerta uma vez por gravação, na primeira execução que encontra a recusa repetida, mesmo que o alerta comum já tenha saído e que parte das tentativas tenha sido à mão, se o store guarda as recusas (`registrarRecusa` e `recusaRecente`). Se não guarda, alerta na primeira recusa dessas a partir das `alertarDepoisDe` tentativas, a mensagem avisa que pode ter sido a primeira, e um job que sobe um processo novo a cada execução repete o aviso, no máximo uma vez por `intervaloDepoisDoAlertaMs` (1 hora por padrão, até 24 avisos por dia), até a nota sair da retomada. Implemente os dois métodos para o aviso sair uma vez só. `reenvio-recusado` é o mesmo aperto com outra causa: o reenvio volta com uma recusa que não prova que o primeiro envio também seria recusado, como 228 ou 704 (emissão atrasada), 291 (certificado da assinatura vencido), 305 (destinatário bloqueado), 778 (NCM fora da tabela), 114 (a SVC foi desligada), E0046 (a nota substituída já está cancelada) ou um código que o pacote não conhece. O que fazer está em [o pendente que espera uma ação](#o-pendente-que-espera-uma-ação).
- `aoAlertar` é obrigatório e é chamado uma vez por gravação, e mais uma se o número ficar preso (`999-repetido`, `reenvio-recusado`) depois do primeiro alerta: depois de `alertarDepoisDe` tentativas sem desfecho (3 por padrão), ou já na primeira quando o desfecho é `divergente`, porque tentar de novo não resolve a divergência. `ultimo` é o desfecho da última tentativa ou `{ erro }`, quando ela lançou, inclusive de dentro do `usarEmissor`: o erro conta como tentativa sem desfecho e não para o job. O erro do sinete vai inteiro para o JSON, com `code` e detalhes. Um `Error` comum vira `{}`, por isso o exemplo grava o texto dele. O alerta é marcado no store antes da chamada. Para entregar o alerta com novas tentativas, grave-o numa fila do próprio banco dentro do `aoAlertar` e entregue de lá. Se o próprio `aoAlertar` lançar um erro, a execução é interrompida e a marcação não é desfeita; essa falha precisa ser acompanhada pela aplicação.
- `aoDecidir` e `jaGuardado`, quando passados, substituem os do emissor em cada retomada. `jaGuardado` verifica se o documento já foi salvo no seu sistema. O emissor do pool pode não ter `aoDecidir` próprio, desde que a função seja passada à retomada (veja [vários emitentes](varios-emitentes.md)).
- `resumo.recusadas` lista as recusas definitivas da execução: `tipo`, `ref`, `id` (a chave), `meta`, `cStat` e `xMotivo`. **Leia essa lista.** Na recusa, o `aoDecidir` e o `aoAlertar` não rodam, e sem ela o seu sistema continua mostrando o documento como pendente. O número está livre: corrija e emita de novo com a mesma `ref`. Há duas exceções. Na 206 da NF-e o número está inutilizado, e a nota sai com outro. Na que vem com `incerta: true`, o banco falhou no descarte, e não se sabe se os bytes saíram. Ela também entra em `desfechos.recusada` e em `encerradas`, então um painel que conta recusas filtra a lista. Não a marque como recusada. Se os bytes ficaram, uma próxima execução retoma o documento. Se ele não está mais no store, consulte a chave antes de liberar o número. Nas outras, compare a chave: marque como recusado só se o documento do seu sistema ainda tem a chave `r.id` e está pendente. A lista chega no fim do lote, e nesse meio tempo alguém pode ter emitido a nota corrigida com a mesma `ref`. Se `retomarPendentes` lançar (o seu `aoAlertar` falhou, o banco caiu), `resumoParcial(erro)`, de `sinete/emissor`, traz a lista até ali. Se o processo cair no meio da execução, ela se perde, então trate como recusado ou nunca enviado o documento que o seu sistema tem como pendente e que não está mais no store.
- `deveRetomar` é o seu filtro (uma configuração por emitente, por exemplo). O que ele recusa não conta no lote.
- Você pode retomar NF-e e NFC-e (`tipo: 'nfe'`), MDF-e, o Manifesto Eletrônico de Documentos Fiscais (`tipo: 'mdfe'`), e NFS-e Nacional (`tipo: 'nfse'`). O `tipo` do registro diz qual emissor disponibilizar.

A política (`politica`, com os padrões definidos em `POLITICA_RETOMADA_PADRAO`) seleciona gravações de até `idadeMaximaMs` (3 dias), paradas há pelo menos `paradaHaMs` (5 minutos). Cada execução retoma um `lote` de até 5 gravações, priorizando as nunca tentadas, e não inicia novas retomadas depois de `prazoMs` (7 minutos). O alerta ocorre depois de `alertarDepoisDe` (3) tentativas sem desfecho, salvo o caso `divergente`, que alerta na primeira. Depois do alerta, há no máximo uma tentativa por `intervaloDepoisDoAlertaMs` (1 hora).

A idade máxima é finita de propósito: uma gravação de dias atrás pode corresponder a uma operação para a qual outro documento já foi emitido, e autorizá-la automaticamente seria uma surpresa. Ela continua gravada e ainda pode ser retomada por `emitir` ou `retomar`.

## O que fazer com cada desfecho da retomada

O campo `cStat` é o código de status retornado pelo serviço autorizador. O `digVal` é o resumo criptográfico informado no protocolo para conferir se o conteúdo registrado corresponde aos bytes gravados. O campo `proc`, quando presente, reúne o documento e seu protocolo.

| Desfecho | O que aconteceu | O que fazer |
|---|---|---|
| `autorizado`, `denegado` | o `aoDecidir` já guardou o documento; os bytes saíram do store | não reenviar. Em `autorizado`, `situacaoAtual` informa se o documento já foi cancelado ou encerrado fora deste fluxo; guarde essa situação também. Com `situacaoPosterior: 'divergente'`, esse caso vem como `divergente`. A denegação, que impede o uso do número e só ocorre na NF-e, é definitiva mesmo com o protocolo sem `digVal` (`conteudo: 'sem-digval'`) ou com outro conteúdo na chave (`conteudo: 'difere'`); nesses dois casos, não há `proc`. Com `difere`, alguém precisa ser informado de que o conteúdo registrado é outro, mas a retomada não volta à gravação |
| `ja-guardado` | o `jaGuardado` disse que o documento destes bytes já está no seu sistema; não houve consulta nem envio ao serviço autorizador e os bytes saíram do store | nada |
| `recusado` | o serviço autorizador recusou; os bytes foram descartados | mostrar a rejeição e deixar a pessoa corrigir e emitir de novo com a mesma `ref` |
| `pendente` | ainda sem decisão; os bytes ficam. Inclui a recusa que o mesmo XML pode vencer depois, num documento já gravado antes desta tentativa (veja [o pendente que espera uma ação](#o-pendente-que-espera-uma-ação)). `anterior` traz a recusa que levou à consulta quando ela não decidiu, como as duplicidades 204 e 539 e a 635 (nota na fila de processamento) na NF-e ou E0014 na NFS-e. Na NFS-e, inclui a E0008 (relógio adiantado) as E1200 a E1209 e a E0715 (certificados) no reenvio | aguardar a próxima execução, e não imprimir: em toda retomada, `podeImprimir` é `false`. Se `anterior` estiver presente, mostrar também essa recusa |
| `divergente` | o serviço autorizador tem outro documento no número desses bytes, ou a chave está autorizada e nem a resposta nem a consulta trazem o `digVal` (`conteudo: 'sem-digval'`). Também pode indicar documento já cancelado ou encerrado, com a opção `situacaoPosterior: 'divergente'` | alguém precisa analisar: o alerta sai na primeira tentativa da retomada automática, e ela ainda tenta uma vez por intervalo, espaçada depois de 10 rejeições, até a idade máxima; veja [o que fazer com `divergente`](../explicacao/bytes-antes-do-envio.md) |

No resumo, `candidatas` conta todas as gravações encontradas pela seleção, inclusive as que ficaram fora do lote. As processadas entram em `desfechos` como `resolvida` (o documento foi guardado, ou a gravação já tinha saído ou sido substituída), `recusada` (a SEFAZ recusou e os bytes saíram), `sem-desfecho` (os bytes continuam gravados e conta uma tentativa), `ocupada` (outro processo tinha ou assumiu a trava, ou outra execução já tentou a gravação; não conta tentativa), `sem-bytes` (os bytes já não estavam disponíveis quando conferidos) ou `ignorada` (o `deveRetomar` recusou). `alertas` conta os alertas emitidos. `adiadas` conta as retomadas adiadas pelo prazo da execução, porque a NFC-e continua em contingência off-line ou porque a mesma rejeição se repetiu e a próxima tentativa ainda espera; estas não contam tentativa nem geram alerta.

## O pendente que espera uma ação

O `cStat` do `pendente` diz o que falta. Isso vale para a NF-e em formulário de segurança ou com EPEC desde a primeira resposta, para a NFC-e e o MDF-e off-line na retomada e em todo segundo envio, e para qualquer documento cujo reenvio foi recusado depois de um envio sem resposta. A NFC-e e o MDF-e off-line recusados na primeira resposta voltam como `recusado`, com o número livre, salvo 108, 109, 999 e o consumo indevido:

| `cStat` | O que falta |
|---|---|
| 108, 109, 999, 286, 296 | esperar o serviço. O 999 que se repete pode vir da própria nota, e aí o número fica preso: veja abaixo |
| 656 (678 no MDF-e) | esperar o fim do bloqueio, de até uma hora |
| 703 e 558 (212 no MDF-e) | esperar a hora de emissão, que saiu adiantada, e acertar o relógio |
| 280 a 285 | trocar o certificado de quem transmite |
| 410 (244 no MDF-e) | conferir o endereço configurado ou a transmissão |
| 203, 781, 179 | regularizar o emitente na SEFAZ ou na Receita |
| 164, 240, 257 (NF-e), 682, 912 e 916 (MDF-e), E0038, E0039, E0119, E0231 e E0289 (NFS-e), no reenvio | regularizar o emitente, ou esperar o convênio do município. O primeiro envio ainda pode valer |
| 504, 797, 877, 1160 e 1321 (NF-e), no reenvio | uma pessoa decidir: a data da nota está adiante da que a SEFAZ aceita. Se faltam dias, espere e chame `retomar(ref)`. Se a data foi digitada errada, leve ao atendimento, como abaixo |
| 163, 228, 239, 291, 293, 294, 317, 322, 376, 463, 488, 505, 569, 704 e 977 (NF-e e NFC-e), 228, 239, 291, 293, 294, 518, 519, 520, 525 e 579 (MDF-e), E0001, E0050, E0068, E0070, E0072, E0074 e E0076 (NFS-e), no reenvio | uma pessoa decidir: o reenvio chegou tarde ou com a situação mudada, mas o primeiro envio pode ter chegado antes. Leve ao atendimento, como abaixo |
| 114 (NF-e em SVC) e E0046 (NFS-e que substitui outra) | uma pessoa decidir: esperar não resolve. Leve ao atendimento, como abaixo |
| 468 | registrar o EPEC, ou esperar a UF recebê-lo |
| 462, 611, 662, 686, 712 (MDF-e) | encerrar o MDF-e anterior, ou incluir os documentos nele |
| 528, 655, 671, 675 (MDF-e) | autorizar antes o documento da carga, ou esperar a SEFAZ recebê-lo |
| qualquer outro código, no reenvio | uma pessoa decidir: a recusa não prova que o primeiro envio também seria recusado. Leve ao atendimento, como abaixo |

**Depois de um envio sem resposta, só uma recusa do conteúdo da nota libera o número.** É a que compara campos do próprio documento, como o desconto maior que o produto (483) ou o CPF com dígito errado (237): o primeiro envio levou os mesmos bytes e recebe a mesma. O desfecho é `recusado`, o XML sai do store, e você corrige e emite de novo. Com todas as outras, inclusive erro de NCM, de conta de imposto, de cadastro do destinatário, de documento referenciado e de IBS e CBS, o desfecho é `pendente` e o número fica preso. Na primeira resposta, sem envio anterior em dúvida, a rejeição continua `recusado`, com o número livre, salvo as exceções do começo desta seção. A 206 da NF-e também é `recusado`, mas o número está inutilizado e não serve para outra nota: emita com outro.

Quando falta uma ação, avise quem resolve e deixe a retomada continuar. **Não tire o documento da retomada:** se um envio anterior ficou sem resposta, ele ainda pode ser autorizado, e só a consulta descobre.

Mais de 30 rejeições iguais do mesmo documento podem bloquear todas as emissões do emitente por até uma hora (MOC 7.0 Anexo I, item 4.3.1; MOC MDF-e, item 8.2). Com `registrarRecusa` e `recusaRecente` [no store](store-sql.md#lembrar-recusas-opcional), o `retomarPendentes` se contém sozinho: depois de 10 rejeições, tenta o documento a cada 8 horas, o que dá até 30 envios em 168 horas, e conta as esperas em `adiadas`. O serviço paralisado (108 e 109) não entra nessa conta. `emitir` e `retomar(ref)` enviam na hora, então os cliques somam. Sem os dois métodos no store, a retomada repete de hora em hora e passa das 30 em pouco mais de um dia: implemente os dois.

Não dependa do `aoAlertar` para o aviso: ele é chamado uma vez por gravação, e a vez pode ter ido para um 108 durante a queda. Olhe o desfecho de cada tentativa no `usarEmissor`, e também o do primeiro `emitir`:

```ts
import { type EmissorRetomavel, retomarPendentes } from 'sinete/emissor';

const ESPERAM_ACAO: Partial<Record<string, readonly string[]>> = {
  nfe: ['164', '179', '203', '240', '257', '468', '781'], // NF-e e NFC-e
  mdfe: ['203', '462', '528', '611', '655', '662', '671', '675', '682', '686', '712', '912', '916'],
  nfse: ['E0038', 'E0039', 'E0119', 'E0231', 'E0289'],
};

const resumo = await retomarPendentes({
  store,
  usarEmissor: async (registro, fn) =>
    pool.usar(await certificadoDoEmitente(registro.meta), (emissor: EmissorRetomavel) =>
      fn({
        retomar: async (ref, opcoes) => {
          const d = await emissor.retomar(ref, opcoes);
          if (d?.tipo === 'pendente' && d.cStat && ESPERAM_ACAO[registro.tipo]?.includes(d.cStat)) {
            await avisarQuemResolve(registro.tipo, ref, d.cStat);
          }
          return d;
        },
      }),
    ),
  aoAlertar,
});
// Leia `resumo.recusadas`, como no primeiro exemplo: a recusa definitiva não passa pelo `avisarQuemResolve`.
```

`avisarQuemResolve` avisa uma vez por documento e código, porque a retomada passa ali a cada tentativa. Guarde a marca pelo par `tipo` e `ref`, como no store: um MDF-e e uma nota podem ter a mesma `ref`. Depois da ação, chame `emissor.retomar(ref)`. Não espere pela execução seguinte: a retomada automática ignora a gravação com mais de `idadeMaximaMs` (3 dias por padrão), e o documento ficaria sem autorização. Os bytes continuam no store, e `retomar` funciona em qualquer idade. O prazo legal de transmissão continua correndo enquanto a ação não acontece (veja `prazoContingencia`).

Se o erro está no próprio documento (a chave errada de uma NF-e da carga, por exemplo, ou o 999 que se repete), a retomada nunca vai resolver. A recusa que não é da nota, como o 203 no reenvio de um envio sem resposta, também prende o número até a causa ser resolvida. Enquanto houver bytes gravados, `emitir` reenvia esses bytes e ignora a entrada corrigida. O desfecho diz isso com `entradaIgnorada: true`: mostre a quem está emitindo que a correção não foi usada.

**Depois que a nota pode ter saído, o emissor não libera esse número, e nenhum código seu deve apagar o XML para liberá-lo.** O 217 (não consta) não prova que a nota não existe: um envio que ficou sem resposta pode ser autorizado depois da consulta, e apagar o XML de uma nota autorizada não tem volta. Leve o caso ao atendimento, com uma pessoa que decide:

1. Guarde uma cópia do XML, com a chave (o `id` da DPS, na NFS-e), o `cStat`, o `xMotivo` e o `nRec`, se houver.
2. Confira o documento no portal da SEFAZ ou da NFS-e, em mais de um momento.
3. Se ele aparece, chame `retomar(ref)`: o emissor guarda o documento que existe. Não emita outro.
4. Se ele não aparece, mantenha o XML no store e fale com o suporte da SEFAZ ou da Sefin, com a chave e o recibo, e com o contador. São eles que dizem o que fazer com o número. Emitir a mesma venda com outro número antes disso pode deixar duas notas para ela.

## Sem rede: emitir de novo em vez de guardar

Quando a internet cai antes de a nota sair, o padrão é guardar o XML e devolver `pendente`: a retomada envia quando a rede volta. Na NFC-e isso tem um limite, porque a SEFAZ recusa com 704 a nota normal que chega mais de 5 minutos depois da emissão, e o número fica preso.

`semEnvio: 'liberar'` troca esse comportamento. Se há prova de que nada da nota saiu, o emissor apaga o XML e devolve `nao-enviado`, com o erro em `causa`:

```ts
const emissor = await criarEmissorNfe({ ...opcoes, semEnvio: 'liberar' });
const d = await emissor.emitir(ref, entrada);
if (d.tipo === 'nao-enviado') avisar('Sem conexão. A nota não foi enviada: tente de novo.');
```

O número está livre. Chame `emitir` de novo com a mesma `ref`, e a nota sai com a hora nova.

- **Ninguém envia essa nota sozinho.** O XML saiu do store, então a retomada não a encontra. Só use `'liberar'` se a sua tela ou o seu job tentar de novo.
- **A prova é a conexão que não se completou:** nome que não resolve, conexão recusada, queda ou prazo antes do fim do handshake, servidor com certificado não confiável. Se a conexão se completou, a nota pode ter chegado, e o desfecho é `pendente`, como sempre.
- **O servidor não confiável deixa de lançar.** Sem a opção, `emitir` lança o erro e o XML fica. Com ela, o desfecho é `nao-enviado`, com o mesmo erro em `causa`. Leia a `causa`: se é o certificado, tentar de novo não resolve.
- **Vale só no `emitir` que gravou o XML.** `retomar`, `retomarPendentes` e o `emitir` que reaproveita o XML não sabem o que as chamadas anteriores enviaram, e não liberam nada.
- **Vale só na NF-e e na NFC-e, com certificado A1, em Node e Bun.** No Deno, com o `sinete-signer`, com transporte próprio ou embrulhado, no MDF-e e na NFS-e, o desfecho continua `pendente`.
- **Nunca vale para a nota que pode já estar impressa:** NFC-e off-line, formulário de segurança e EPEC.

## Armadilhas

- **Remontar para "tentar de novo".** Chamar `montarNfe` remonta o documento; chamar `emitir` com outra `ref` permite uma nova montagem e transmissão, mesmo para o mesmo pedido e número fiscal. A `ref` é o id estável do documento no seu sistema.
- **Apagar os bytes pendentes à mão** para destravar a tela. O documento pode estar autorizado no serviço autorizador; apagar os bytes não cancela a autorização e impede a retomada. Na NF-e e no MDF-e, `emissor.consultar(id)` consulta pela chave de acesso. Na NFS-e, o `id` gravado identifica a DPS, não a chave da nota: `emissor.cliente.consultarDps(id)` permite obter a chave para consultar a NFS-e. Se a DPS saiu numa versão do leiaute diferente da configurada no emissor, passe a versão dela, `consultarDps(id, { versaoLeiaute: '1.01' })`: cada versão tem o próprio endereço em produção, e a nota pode não aparecer no outro. Consultar não substitui guardar o documento no seu sistema.
- **Retomada sem `aoDecidir` idempotente.** Se o processo cair entre guardar o documento e apagar os bytes, a retomada decide de novo e chama o `aoDecidir` outra vez com o mesmo documento. O `jaGuardado` evita essa segunda decisão quando identifica o documento salvo, mas não dispensa uma gravação idempotente, como um upsert, que insere ou atualiza sem duplicar o registro.
- **Abortar e descartar os bytes.** Com `signal` em `emitir` ou `retomar`, o abort depois de gravar devolve `pendente` com `motivo: 'sem-resposta'` e mantém os bytes: o pedido pode ter chegado. A exceção é `semEnvio: 'liberar'`: o abort antes de qualquer byte sair apaga o XML e devolve `nao-enviado`, e nenhum job envia essa nota depois. Antes de gravar, lança o erro `cancelado` e nada fica. No desligamento do processo, passe o mesmo `signal` ao `retomarPendentes`: nenhuma retomada nova começa, e as gravações que ficaram contam em `adiadas`, sem tentativa nem alerta.
- **Agendar mais de uma execução ao mesmo tempo** não produz documento duplicado, pois a trava impede transmissões simultâneas dos mesmos bytes, mas pode gerar consultas extras. Use um intervalo maior que `prazoMs` e, se precisar impedir qualquer sobreposição, controle também a execução no agendador.
- **Reemitir a mesma nota recusada sem corrigir a causa.** Com `registrarRecusa` e `recusaRecente` implementados no store e a barreira `recusaRepetida` habilitada, três recusas definitivas iguais em uma hora barram, por padrão, a próxima emissão da mesma `ref` com o mesmo conteúdo. O emissor lança `ErroRecusaRepetida` antes de gravar e enviar. Essa proteção ajuda a evitar a rejeição 656, de consumo indevido; mudar apenas campos que variam automaticamente na montagem pode não liberar o envio. Corrija a causa da rejeição antes de tentar novamente.

## Veja também

- [Como implementar o `TransmissaoStore`](store-sql.md).
- [Como emitir por vários emitentes no mesmo servidor](varios-emitentes.md).
- [Por que gravar os bytes antes do envio](../explicacao/bytes-antes-do-envio.md).
- Referência: [`@sinete/emissor`](../referencia/emissor.md).
