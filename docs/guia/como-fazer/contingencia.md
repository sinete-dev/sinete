# Como emitir em contingência

Contingência é emitir quando o autorizador normal, o serviço que autoriza o documento fiscal, está indisponível. O sinete cobre três casos: a NF-e (Nota Fiscal eletrônica) na SVC (Sefaz Virtual de Contingência, SVC-AN ou SVC-RS, conforme o estado, identificado pela UF), o MDF-e (Manifesto Eletrônico de Documentos Fiscais) em contingência off-line e a NFC-e (Nota Fiscal de Consumidor eletrônica) em contingência off-line, descrita em [Como emitir NFC-e](nfce.md#contingência-off-line). A modalidade é escolhida na entrada ou nas opções de montagem. Na NF-e e na NFC-e, também pode ser escolhida pela [contingência automática](#contingência-automática).

Para a NF-e, o cliente também registra o [EPEC](#epec-da-nf-e) (Evento Prévio de Emissão em Contingência), que o emissor não usa sozinho. Há também a impressão em [formulário de segurança](#formulário-de-segurança-fs-da), o FS-DA. A NFC-e não tem SVC. As referências abaixo usam MOC para Manual de Orientação do Contribuinte e NT para Nota Técnica.

## NF-e na SVC

A NF-e em SVC é outro documento: a forma de emissão (`tpEmis` 6 para SVC-AN, 7 para SVC-RS; MOC 7.0, campo B22) faz parte da chave de acesso. A data e hora de entrada em contingência (`dhCont`) e a justificativa (`xJust`) ficam no XML, mas não compõem a chave. Com o emissor, a contingência vai na entrada, e o autorizador é determinado pela chave: a nota com `tpEmis` 6 vai à SVC-AN, com 7 à SVC-RS, sem opção adicional no emissor.

```ts
import { relogioManual } from 'sinete/core';
import { criarEmissorNfe } from 'sinete/emissor/nfe';
import { autorizadorContingencia } from 'sinete/nfe';

const clock = relogioManual('2026-09-26T10:00:00-03:00');
const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', relogio: clock, store, aoDecidir });

// Qual SVC atende a UF do emitente e o tpEmis que a nota leva.
const { autorizador, tpEmis } = autorizadorContingencia('SP', 'homologacao');
const d = await nfe.emitir('pedido-43', {
  ...nota,
  contingencia: {
    tpEmis,
    dhCont: new Date('2026-09-26T09:55:00-03:00'), // quando a contingência começou, com fuso
    xJust: 'SEFAZ da UF sem resposta desde as 9h55',
  },
});
console.log(autorizador, d.tipo);
```

- **O que já está gravado continua como está.** Um pedido com XML assinado gravado em emissão normal, por exemplo, porque a resposta se perdeu ou a SEFAZ (Secretaria da Fazenda) caiu durante o envio, é retomado com os mesmos bytes. A chamada a `emitir` com a mesma `ref`, o identificador do pedido no sistema do integrador, ignora a entrada nova enquanto essa gravação existir. A contingência só é aplicada na montagem de documentos novos. Não reassine um pendente em SVC com o mesmo número: se a SEFAZ da UF autorizou os bytes originais, você teria duas notas para o mesmo número.
- **Consulta e cancelamento no SVC.** A nota autorizada em SVC é consultada e cancelada na SVC que a autorizou, mesmo depois de o autorizador normal voltar (NT 2013.007). O cliente determina esse destino pela chave. A carta de correção vai sempre ao autorizador normal da UF.
- **Justificativa.** `xJust` deve ter de 15 a 256 caracteres. Informe `dhCont` como um `Date` e use fuso explícito ao construí-lo a partir de uma string. A entrada em contingência não pode ser posterior à emissão.
- **Serviços sem documento** (status do serviço, recibo consultado sem a nota) vão à SVC num cliente criado com `criarClienteNfe({ ..., contingencia: 'svc' })`; a emissão não precisa disso.
- **Inutilização só no ambiente normal.** A inutilização comunica que uma faixa de números não será usada. A SVC não oferece esse serviço (NT 2013.007 v1.03, item 04.5), e `inutilizar()` vai sempre ao autorizador normal da UF, mesmo no cliente com `contingencia: 'svc'`: se ele estiver parado, guarde a faixa e inutilize quando ele voltar. Acre e Bahia desligaram a inutilização em 11/11/2026 (NT 2023.002 v1.02, itens 2.5 e 5.1): nessas UFs, `inutilizar()` lança `servico_nao_oferecido` sem enviar nada. Em São Paulo a obrigação acabou em 01/11/2026, e o serviço segue disponível [até março de 2027](https://portal.fazenda.sp.gov.br/servicos/nfe).

Para verificar a disponibilidade antes de decidir, `nfe.cliente.statusServico()` devolve o `cStat`, o código de status da resposta do serviço: 107 significa em operação; 108, paralisado momentaneamente; 109, paralisado sem previsão (MOC 7.0, tabela 4.4.1). A consulta usa a UF das opções do emissor: crie-o com `uf: 'SP'`, por exemplo, porque a emissão não precisa dela e sem ela o status e a inutilização lançam `ErroDeConfiguracao`. A decisão de entrar em contingência é do emitente, mas a SVC só autoriza depois que a SEFAZ da UF a ativa manualmente, para uma parada programada ou não (NT 2013.007 v1.03, item 03).

Antes de mandar a nota à SVC, consulte o status nela, num cliente criado com `contingencia: 'svc'`: 107 indica a SVC ativada; 113, "SVC será desabilitada" na data e hora informadas em `xMotivo`, o texto que explica o status; 114, desabilitada pela SEFAZ de origem (item 04.7). Só entre com 107. A nota enviada à SVC sem ativação é recusada com 114 (item 04.1, regras C03.2 e GB02.2). Essa recusa não autoriza a nota nem consome seu número; o emissor descarta a gravação recusada. A exceção é o 114 no reenvio da mesma chamada, depois de um envio à SVC sem resposta: o primeiro envio ainda pode ser autorizado, e a nota fica `pendente`.

O cliente se cria com o mesmo certificado, e serve também ao EPEC e ao FS-DA, sem a opção `contingencia`:

```ts
import { relogioDoSistema } from 'sinete/core';
import { abrirCertificado } from 'sinete/emissor';
import { criarClienteNfe } from 'sinete/nfe';
import { criarTransporte, hostsDoAmbiente, politicaDeHostsPermitidos } from 'sinete/transport';

const { assinador, identidade, titular } = await abrirCertificado({ pfx, senha });
const transporte = criarTransporte({
  identidade,
  politica: politicaDeHostsPermitidos({ hosts: hostsDoAmbiente('homologacao'), tpAmb: '2' }),
});
const svc = criarClienteNfe({
  transporte,
  assinador,
  ambiente: 'homologacao',
  uf: 'SP',
  relogio: relogioDoSistema,
  contingencia: 'svc',
  ...(titular.cnpj === undefined ? {} : { autor: { CNPJ: titular.cnpj } }),
});
console.log((await svc.statusServico()).cStat); // 107: ativada
await transporte.fechar();
```

## EPEC da NF-e

O EPEC registra um resumo da nota no Ambiente Nacional quando a SEFAZ da UF não responde e a SVC não foi ativada (evento 110140, NT 2014.001 v1.41). A mercadoria circula com ele, e a nota completa é transmitida depois. O fluxo é do `sinete/nfe`: o emissor não o usa na contingência automática, e a gravação dos documentos fica com a sua aplicação.

```ts
import type { Assinador } from 'sinete/core';
import { relogioDoSistema } from 'sinete/core';
import type { ClienteNfe } from 'sinete/nfe';
import { assinarEpec, montarEpec } from 'sinete/nfe';

declare const cliente: ClienteNfe;
declare const assinador: Assinador;
declare const nfeAssinada: string; // montada com contingencia.tpEmis '4', assinada e já gravada
declare function gravarEpec(chave: string, xml: string): Promise<void>;

const epec = montarEpec(nfeAssinada, { relogio: relogioDoSistema });
if (!epec.ok) throw new Error(JSON.stringify(epec.ocorrencias));
const evento = await assinarEpec(epec.valor, assinador);
await gravarEpec(epec.valor.chave, evento);

const r = await cliente.registrarEpec(evento);
if (r.tipo === 'autorizado') {
  // 136: com o protocolo do evento, o DANFE já pode acompanhar a mercadoria.
  console.log(r.valor.nProt, r.valor.dhRegEvento);
} else if (r.tipo === 'recusado') {
  console.log(r.cStat, r.xMotivo, r.pendentes);
}

// Quando a SEFAZ da UF voltar, a mesma nota, sem nenhuma mudança:
const nota = await cliente.autorizar(nfeAssinada);
console.log(nota.tipo, nota.cStat);
```

- **A nota vem primeiro.** Os dados do evento saem do XML assinado, e a chave é a mesma. Grave os dois antes de enviar. Uma nota montada de novo é recusada com 467, 691 ou 692.
- **Pelo emissor também serve.** Sem resposta da UF, ou com a recusa 468 (a UF ainda não tem o EPEC), `emitir` devolve `pendente` e a nota fica no store. Leia o XML dela com `store.ler`, registre o EPEC a partir dele, como acima, e deixe a [retomada](retomada.md) transmitir. O emissor não registra o EPEC sozinho.
- **Rejeição da nota depois do EPEC.** A corrigida precisa ter a mesma chave e a mesma data. Veja abaixo como garantir isso no emissor.
- **Número novo.** Não use o número de uma nota já transmitida com outro `tpEmis`: ela pode ter sido autorizada.
- **Quem não pode.** Paraná e Paraíba não permitem EPEC desde 05/10/2026 (rejeição 121). A montagem recusa, e também a emissão há mais de um dia, a série fora de 0 a 889 e 920 a 969 e o emitente sem inscrição estadual.
- **Prazo da nota.** Transmita a nota assim que a SEFAZ voltar. O prazo legal é de 168 horas da emissão (`prazoContingencia`), e a UF pode dar menos. Um EPEC sem nota há mais de 168 horas do registro (`prazoConciliacaoEpec`) bloqueia novos EPEC do emitente: rejeição 142, com as chaves em `pendentes`.
- **468 logo depois do registro.** O Ambiente Nacional leva alguns minutos para compartilhar o EPEC com a UF. Espere e reenvie a mesma nota.
- **Sem resposta no registro.** Reenvie o mesmo evento. O 573 diz que a chave já tem um EPEC, mas não traz o protocolo. Ele vem de `recuperarEventoRegistrado(cliente, chave, '110140')`, que consulta a UF e por isso só responde quando ela volta.
- **Desistência.** Não existe cancelamento de EPEC: autorize a nota e cancele-a. O número também não pode ser inutilizado (rejeição 241).
- **Impressão.** O DANFE só vale depois do registro. Passe o protocolo do evento em `epec`, como em [Documentos auxiliares](documentos-auxiliares.md), e imprima ao menos duas vias: uma acompanha a mercadoria, a outra fica com o emitente.

### Nota rejeitada depois do EPEC

O EPEC só confere o resumo, então a nota completa ainda pode ser recusada. O que acontece depende do código, porque a nota já é um reenvio para o emissor:

- **Recusa do conteúdo da nota** (o desconto maior que o produto, 483, por exemplo): o desfecho é `recusado`, e o emissor descarta os bytes. Corrija como abaixo.
- **Qualquer outra** (NCM fora da tabela, conta de imposto, cadastro, IBS e CBS): o desfecho é `pendente`, e o XML fica no store. Chamar `emitir` com os dados corrigidos reenvia o XML antigo sem ler os dados novos, e o desfecho traz `entradaIgnorada: true`. Leve o caso ao atendimento logo, como em [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação), porque o prazo de 168 horas do EPEC continua correndo.

Por isso, confira as `ocorrencias` da montagem antes de registrar o EPEC. A nota corrigida precisa ter a **mesma chave** e a mesma data, senão volta com 691 ou 467. Sem `cNF` na entrada, a montagem sorteia outro. Por isso, fixe o `cNF` e a emissão antes do primeiro `emitir` e guarde os dois com a venda:

```ts
import { contextoDeTempo, relogioFixo } from 'sinete/core';

// cNF: 8 algarismos sorteados uma vez. emitidaEm: o instante da primeira emissão. Os dois ficam gravados na venda.
const montagem = { tempo: contextoDeTempo({ emissao: relogioFixo(venda.emitidaEm) }) };
const d = await nfe.emitir('venda-9', { nfe: { ...dados, cNF: venda.cNF }, montagem });
// `recusado`: corrija `dados` e chame de novo, com a mesma ref, o mesmo cNF e a mesma emissão.
```

Não mude o que o EPEC registrou: destinatário, UF, inscrições, tipo da nota e os valores total, do ICMS e do ICMS-ST (MOC 7.0 Anexo I, regra 2AB08-30).

## Formulário de segurança (FS-DA)

Sem SEFAZ, SVC nem Ambiente Nacional, a NF-e pode circular com o DANFE impresso em Formulário de Segurança para Impressão de Documento Auxiliar (Ajuste SINIEF 07/05, cláusula décima primeira, inciso III). Nada é enviado antes da impressão. O papel é especial, comprado de fornecedor credenciado. Em papel comum, o DANFE é irregular.

```ts
import type { Assinador } from 'sinete/core';
import { contextoDeTempo, relogioDoSistema } from 'sinete/core';
import { danfe, gerarPdf } from 'sinete/da/nfe';
import type { ClienteNfe, DadosNfe } from 'sinete/nfe';
import { assinarNfe, montarNfe } from 'sinete/nfe';

declare const cliente: ClienteNfe;
declare const assinador: Assinador;
declare const nota: DadosNfe;
declare const inicio: Date; // quando o problema começou
declare function gravarNota(chave: string, xml: string): Promise<void>;
declare function imprimir(pdf: Uint8Array): Promise<void>;

const montada = await montarNfe(
  { ...nota, contingencia: { tpEmis: '5', dhCont: inicio, xJust: 'SEFAZ da UF sem resposta' } },
  { tempo: contextoDeTempo({ emissao: relogioDoSistema }), ambiente: 'homologacao' },
);
if (!montada.ok) throw new Error(JSON.stringify(montada.ocorrencias));
const nfeAssinada = await assinarNfe(montada.valor, assinador);
await gravarNota(montada.valor.chave, nfeAssinada);
await imprimir(gerarPdf(danfe(nfeAssinada))); // no mínimo duas vias em FS-DA

// Quando a SEFAZ da UF voltar, a mesma nota, sem nenhuma mudança:
const r = await cliente.autorizar(nfeAssinada);
console.log(r.tipo, r.cStat);
```

- **Duas vias em FS-DA.** Uma acompanha a mercadoria e fica com o destinatário, a outra fica com o emitente. Vias a mais podem sair em papel comum.
- **O que o DANFE traz.** O segundo código de barras ("Dados da NF-e"), a frase obrigatória da contingência e o motivo com a data e a hora do início, tirados do XML.
- **Número novo.** O de uma nota já transmitida em emissão normal não pode ser reusado: ela pode ter sido autorizada.
- **Prazo.** Transmita assim que o problema acabar, no máximo 168 horas depois da emissão (`prazoContingencia`). A UF pode dar menos.
- **Rejeição na transmissão.** Corrija e monte de novo com o mesmo número e série, sem mudar o que determina o imposto, o remetente, o destinatário nem as datas. Se o DANFE mudar, imprima outro no mesmo tipo de papel e entregue-o ao destinatário.
- **FS-IA.** O formulário antigo usa `tpEmis` `'2'` e só vale para consumir estoque.

## MDF-e em contingência off-line

O MDF-e em contingência off-line (`tpEmis` 2) pode ser emitido sem autorização prévia da SEFAZ. O QR Code leva o parâmetro `sign` com a assinatura da chave de acesso, e o DAMDFE, o documento auxiliar do MDF-e, sai com "EMISSÃO EM CONTINGÊNCIA". O documento tem 168 horas a partir da emissão para ser transmitido com o mesmo `cMDF`, o código numérico que compõe a chave (MOC MDF-e, Visão Geral, item 11.1). A forma de emissão é uma opção da montagem, então use um emissor só para a contingência:

```ts
import { damdfe, gerarPdf } from 'sinete/da/mdfe';
import { criarEmissorMdfe } from 'sinete/emissor/mdfe';

const offline = await criarEmissorMdfe({
  pfx,
  senha,
  ambiente: 'homologacao',
  store,
  aoDecidir,
  montagem: { tpEmis: '2' },
});
const d = await offline.emitir('viagem-8', mdfe);
if (d.tipo === 'pendente' && d.podeImprimir) {
  // A autorização não foi confirmada: os bytes ficaram gravados e a viagem sai com o DAMDFE deles.
  const gravado = await store.ler('mdfe', 'viagem-8');
  if (gravado !== undefined) {
    await imprimir(gerarPdf(damdfe(gravado.xml)));
  }
}
```

**Guarde esse PDF: `podeImprimir` só é `true` na chamada que gravou o documento.** Em todo `retomar` e em todo novo `emitir` da mesma `ref` ele é `false`, mesmo sem recusa. Se a impressora falhar, reimprima o PDF guardado. Se uma tentativa for recusada antes de a viagem sair, não o use. Se o processo caiu antes de imprimir, espere a [retomada](retomada.md) resolver o documento.

O emissor tenta enviar na hora:

- **`autorizado`:** o MDF-e segue como qualquer outro, com o DAMDFE do `proc`.
- **`pendente` com `podeImprimir: true`:** a SEFAZ não respondeu (sem rede, tempo esgotado, ou HTTP 502, 503 ou 504 sem código dela), ou respondeu sem julgar o manifesto: serviço paralisado (108 e 109), consumo indevido (678) ou erro não catalogado (999). Imprima e libere a viagem. Os bytes ficam no `store`, e a [retomada](retomada.md) os transmite depois e mostra se o manifesto foi autorizado: a SEFAZ pode ter recusado, e a recusa ter se perdido no caminho.
- **`pendente` com `podeImprimir: false`:** não imprima nem libere a viagem. A SEFAZ recusou um segundo envio, respondeu algo que não deu para ler, ou o MDF-e já tinha sido gravado antes desta chamada. O `cStat`, quando vem, diz o que falta. Resolva e chame `retomar`.
- **`recusado`:** não libere a viagem. O XML saiu do store e o número está livre. Resolva a causa e emita de novo com a mesma `ref`. É o caso do MDF-e anterior ainda aberto (611, 462, 662 e 686), que você encerra antes, e da NF-e ou do CT-e que a SEFAZ ainda não tem (675 e 671).

**Com a viagem na estrada, a recusa vem no `retomar`.** Essas mesmas causas saem como `pendente`, com o `cStat`: resolva e chame `retomar` de novo, porque o mesmo XML ainda passa. Só a recusa do conteúdo do manifesto volta como `recusado`: corrija e emita de novo com o mesmo número, a mesma série e o mesmo tipo de emissão (Ajuste SINIEF 21/10, cláusula décima segunda, III). O DAMDFE que está na viagem só vale se o MDF-e dele for autorizado (§ 1º), então a **chave precisa ser a mesma**. Qualquer outra recusa (um cadastro, uma tabela) deixa o desfecho em `pendente` e prende o número, como em [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação).

Sem `cMDF` na entrada, a montagem sorteia outro, e a chave muda. Por isso, fixe o `cMDF` e a emissão antes do primeiro `emitir` e guarde os dois com a viagem:

```ts
import { contextoDeTempo, relogioFixo } from 'sinete/core';

// cMDF: 8 algarismos sorteados uma vez. emitidaEm: o instante da primeira emissão. Os dois ficam gravados na viagem.
const montagem = { tempo: contextoDeTempo({ emissao: relogioFixo(viagem.emitidaEm) }) };
const d = await offline.emitir('viagem-9', { mdfe: { ...mdfe, cMDF: viagem.cMDF }, montagem });
// `recusado` com a viagem na estrada: corrija o manifesto e chame de novo, com a mesma ref, o mesmo cMDF e a mesma emissão.
```

Se a correção mudar o que está impresso, ou se a chave mudou, troque o DAMDFE que está no veículo depois da autorização.

Retome dentro das 168 horas, que é o prazo do MOC para a transmissão. A função `prazoContingencia`, exportada por `sinete/mdfe`, calcula o vencimento a partir de um `Date` com o instante de emissão. Use a data e hora do campo `dhEmi` do XML gravado. Não use `gravado.assinadoEm` para esse cálculo: apesar do nome, esse campo registra o instante da gravação pelo relógio do banco, que pode diferir da emissão.

## Contingência automática

Com `contingencia: { automatica: true }`, o emissor de NF-e e NFC-e decide sozinho quando entrar e sair de contingência, conforme a decisão de arquitetura ADR 0013. Essa opção vem desligada por padrão: mudar o tipo de emissão muda o documento fiscal, e quem a habilita precisa estar preparado para notas com `tpEmis` 6, 7 ou 9.

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({
  pfx,
  senha,
  ambiente: 'producao',
  store,
  aoDecidir,
  contingencia: { automatica: true }, // limiteFalhas 3, janelaMs 5 min, sondaMs 5 min
  aoMudarContingencia: (m) => {
    const onde = `${m.escopo.uf} modelo ${m.escopo.modelo}`;
    if (m.tipo === 'entrou') alertar(`${onde} em contingência: ${m.motivo}`);
    else if (m.tipo === 'saiu') alertar(`${onde} de volta à emissão normal: ${m.motivo}`);
    else alertar(`${onde} sem autorizador e sem SVC, notas pendentes: ${m.motivo}`);
  },
});
```

- **Quando entra, na NF-e.** Depois de `limiteFalhas` falhas do autorizador normal em `janelaMs`, o emissor consulta o status na SVC da UF. Contam os desfechos pendentes por falta de resposta e as respostas 108 e 109 de serviço paralisado, inclusive na consulta que tenta resolver um envio sem resposta (MOC 7.0, tabela 4.4.1). A SVC só atende depois que a SEFAZ de origem a ativa (NT 2013.007 v1.03, itens 03 e 04.7): só com 107 o emissor entra em contingência. Com 114 (desabilitada), 113 (em desativação), outro código ou sem resposta, não entra. A nota que provocou a consulta mantém o desfecho do envio normal: pode ficar pendente por falta de resposta ou ser recusada com 108 ou 109. O callback `aoMudarContingencia` recebe `svc-indisponivel`, com um motivo que distingue SVC não ativada, em desativação ou indisponível e inclui o detalhe da consulta. A consulta só pode ser repetida após `sondaMs`; com o estado compartilhado no store, esse intervalo vale para todas as réplicas.
- **Quando entra, na NFC-e.** A NFC-e não tem SVC, e a contingência off-line não depende de ativação: é decisão do emitente (Ajuste SINIEF 19/16, cláusula décima primeira). Depois das mesmas falhas, o emissor consulta o status do autorizador normal da NFC-e. Com 107, não entra, pois a consulta indica que o serviço está em operação. Sem resposta ou com qualquer código diferente de 107, inclusive 108 e 109, entra.
- **Escopo.** A contingência vale para uma combinação de tipo de documento, modelo e UF (`escopo`), no ambiente do emissor. NF-e, modelo 55, e NFC-e, modelo 65, têm estados separados; não se trata do estado de uma nota individual.
- **O que muda.** A mudança só vale na montagem de notas novas. A NF-e sai com o `tpEmis` da SVC da UF (6 na SVC-AN, 7 na SVC-RS; MOC 7.0 Anexo I, B22-60) e é enviada a ela. A NFC-e sai off-line (`tpEmis` 9) e é gravada **sem envio**, com `pendente`, `motivo: 'contingencia'` e `podeImprimir: true`, para o caixa não esperar o tempo limite de resposta. O DANFC-e, o documento auxiliar da NFC-e, é gerado a partir dos bytes gravados, [com a mesma condição da NFC-e off-line](nfce.md#contingência-off-line). `dhCont` recebe o instante de entrada em contingência, limitado à data e hora de emissão da nota. `xJust` vem da opção de mesmo nome, com 15 a 256 caracteres (MOC 7.0 Anexo I, B29); o padrão é `SEFAZ autorizadora sem resposta: contingencia automatica`. A entrada que já traz `contingencia` não é alterada pela contingência automática.
- **O que nunca muda.** A nota com bytes gravados em emissão normal, pendente porque a UF não respondeu, é retomada com os mesmos bytes, pela consulta da chave no autorizador normal, mesmo com a contingência ativa. O número transmitido em emissão normal não pode ser reutilizado em contingência (Ajuste SINIEF 07/05, cláusula décima primeira, § 14; para a NFC-e, Ajuste SINIEF 19/16, cláusula décima primeira, § 2º; NT 2013.007, item 05.1). O autorizador normal pode ter autorizado a nota.
- **Quando volta.** Após cada intervalo de `sondaMs`, uma emissão nova ou a retomada de uma NFC-e off-line pode provocar uma consulta ao autorizador normal. Com 107, a contingência acaba. Não há uma consulta periódica independente dessas chamadas. Na NF-e, se o autorizador normal não está em operação, a mesma verificação consulta a SVC: 114 encerra a contingência imediatamente; 113 registra a data e hora de desativação informadas em `xMotivo`. A partir desse instante, a nota nova volta à emissão normal sem esperar outra consulta. Sem data e hora legíveis, ou com o instante já passado, a contingência acaba imediatamente. Se uma consulta posterior retorna 107 na SVC antes do encerramento, o horário de desativação registrado é apagado. A nota enviada à SVC que recebe 114 é recusada, sua gravação é descartada e a contingência acaba imediatamente. Se o 114 veio no reenvio, logo depois de um envio sem resposta, a nota fica `pendente` e a retomada consulta a chave. Outra falha de envio à SVC, por falta de resposta ou pelos códigos 108 e 109, provoca uma verificação imediata. Quando a contingência acaba, `aoMudarContingencia` recebe `saiu` com o motivo.
- **Entre processos.** Com os métodos de contingência no store ([store SQL](store-sql.md#contingência-automática-entre-processos-opcional)), as réplicas somam as falhas, veem o mesmo estado de contingência e compartilham o intervalo entre consultas à SVC. Só a réplica que efetiva a mudança de estado ou reserva a consulta emite o aviso correspondente. Sem esses métodos, o estado fica na memória de cada emissor.
- **NFC-e off-line depois da volta.** Com a contingência automática habilitada, a retomada (`retomar`, `retomarPendentes`) não envia a NFC-e off-line enquanto a contingência do escopo estiver ativa. O adiamento não conta como tentativa na retomada automática. Depois da volta, a nota é transmitida. O prazo é "até o primeiro dia útil subsequente contado a partir de sua emissão" (Ajuste SINIEF 19/16, cláusula décima primeira, § 1º, II, a); depois de 24 horas, a autorização recebe o código 150, "autorização fora de prazo" (MOC 7.0 Anexo I, B09-40). Execute o job de retomada com frequência. Se essa transmissão for rejeitada por algo que não seja só o conteúdo da nota (NCM fora da tabela, conta de imposto, IBS e CBS, cadastro), a nota fica `pendente` e o número fica preso: o store não diz se algum envio saiu antes. Veja [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação).

## Armadilhas

- **Trocar para SVC um documento pendente.** O pendente é resolvido pela consulta da chave original, nunca reassinado, também na contingência automática.
- **Nota presa na SVC.** A NF-e assinada para a SVC que ficou sem resposta continua pendente com esses bytes. A retomada a procura na SVC pela chave: se estiver autorizada, o documento é guardado; se não constar, os mesmos bytes são reenviados. Se esse reenvio receber 114 porque a SVC já foi desligada, a nota continua `pendente`, porque o primeiro envio ainda pode ter valido, e a retomada avisa com o motivo `reenvio-recusado`. O número fica preso, e o caso vai para o atendimento, como em [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação). O emissor nunca remonta a nota para o autorizador normal por conta própria, pois isso criaria outro documento com o mesmo número. Enquanto as consultas e os reenvios não produzirem um resultado conclusivo, a nota continua pendente, e a retomada automática alerta depois das tentativas previstas na política.
- **SVC não ativada.** Com o autorizador normal indisponível e a SVC sem ativação, não há onde autorizar a NF-e. As emissões continuam no ambiente normal: podem ficar pendentes por falta de resposta ou ser recusadas por serviço paralisado. O aviso `svc-indisponivel` pode se repetir nas novas consultas à SVC, provocadas por falhas após o intervalo de `sondaMs`. A ativação depende da SEFAZ da UF; para a NFC-e, a contingência off-line continua disponível. Não trate toda rejeição como indisponibilidade: corrigir uma nota recusada continua sendo necessário. Com a barreira de recusa repetida habilitada e os métodos correspondentes no store, três recusas definitivas iguais em uma hora barram, por padrão, a próxima emissão da mesma `ref` com o mesmo conteúdo, com `recusa_repetida`. Isso ajuda a evitar consumo indevido, código 656. As recusas transitórias 108, 109 e 114 não entram nessa contagem.
- **Prazo da contingência off-line.** A retomada automática seleciona gravações de até `idadeMaximaMs` (3 dias por padrão); o prazo do MDF-e off-line é de 168 horas (7 dias), contado da emissão. Se a SEFAZ ficar indisponível por mais de 3 dias, retome manualmente ou aumente a idade máxima para os MDF-e, respeitando o prazo de transmissão.
- **Relógio.** A data de emissão vem do relógio de emissão configurado na montagem ou no emissor. Na contingência automática, `dhCont` vem do instante registrado no estado de contingência, pelo relógio do banco quando o store o compartilha, e é limitado à data de emissão. Na contingência manual, `dhCont` vem da entrada. Com o relógio da máquina errado, a SEFAZ pode recusar a NF-e por emissão no futuro (703). Confira com `sinete doctor`.

## Veja também

- [Retomada](retomada.md).
- [MDF-e com encerramento](mdfe.md).
- [NFC-e, com a contingência off-line](nfce.md).
- [Por que o autorizador sai da chave](../explicacao/autorizador-pela-chave.md).
