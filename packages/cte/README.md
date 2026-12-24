# @sinete/cte

CT-e 4.00, modelos 57 e 67 (CT-e OS). **Pacote privado, em construção:** não está no npm nem no guarda-chuva `sinete`, e publicá-lo é uma decisão à parte. O recorte, a ordem das entregas e o destino de cada parte estão no [ADR 0017](../../docs/adr/0017-cte.md).

Status: nada foi enviado à SEFAZ, nem em homologação.

## Schemas

Tipos e descritores gerados do `PL_CTe_400_NT2026.005 RTC SN_1.01` (em produção desde 14/12/2026) pelo `tools/xsd-codegen`, para uso com o runtime do `@sinete/schemas` (`serializar`, `decodificarXml`, `validarRaiz`).

| Subpath | Raízes |
| --- | --- |
| `@sinete/cte/schemas/4.00` | `CTe`, `cteProc`, `retCTe`, com o `infModal` ligado aos seis modais |
| `@sinete/cte/schemas/simplificado/4.00` | `CTeSimp`, `cteSimpProc`, `retCTeSimp`, com o `infModal` ligado aos três modais do Simplificado (rodoviário, aéreo e aquaviário) |
| `@sinete/cte/schemas/os/4.00` | `CTeOS`, `cteOSProc`, `retCTeOS` (modelo 67), com o `infModal` ligado ao rodoviário de outros serviços (`rodoOS`) |
| `@sinete/cte/schemas/eventos/4.00` | `eventoCTe`, `retEventoCTe`, `procEventoCTe`, com o `detEvento` ligado aos eventos do emitente e do tomador |
| `@sinete/cte/schemas/servicos/4.00` | `consStatServCTe`, `retConsStatServCTe`, `consSitCTe`, `retConsSitCTe` |

O XSD oficial deixa o `infModal` e o `detEvento` como `xs:any`, e a SEFAZ valida o conteúdo contra o schema do modal ou do evento numa segunda etapa. Aqui as duas etapas são uma só: o conteúdo é tipado e validado junto. A correspondência entre o elemento e o `modal` ou o `tpEvento` não é do schema, é regra de validação.

Na consulta de situação, o `protCTe` e o `procEventoCTe` do retorno vêm como XML bruto em `$any`, porque podem ser de qualquer versão.

## Montagem

`montarCte(dados, opcoes)` transforma a entrada do domínio no `<CTe>` canônico, já validado contra o schema, com a chave de acesso. Problema na entrada volta como lista de ocorrências, todas de uma vez, cada uma com o caminho do campo e, quando vem do MOC, a regra e o `cStat` que a SEFAZ devolveria. `rotuloDoCaminho` dá o nome do campo em português.

```ts sem-checagem
import { contextoDeTempo, relogioDoSistema } from '@sinete/core';
import { montarCte } from '@sinete/cte';

const r = await montarCte(dados, { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogioDoSistema }) });
if (r.ok) console.log(r.valor.chave);
else for (const o of r.ocorrencias) console.log(o.caminho, o.mensagem);
```

**O que monta hoje:** CT-e modelo 57 normal, complementar e de substituição, nos seis modais, em emissão normal ou em contingência, nos serviços normal, subcontratação, redespacho, redespacho intermediário e vinculado a multimodal.

**Documentos transportados:** um tipo só por CT-e, em `documentos`: `nfe`, `dce` (Declaração de Conteúdo eletrônica), `nf` em papel ou `outros`. O Simplificado só leva NF-e e CT-e anteriores. Se a DC-e existe e não está cancelada (377 a 379), só algumas UF conferem, e a montagem não tem como saber.

**Modal:** o grupo informado (`rodoviario`, `aereo`, `aquaviario`, `ferroviario`, `dutoviario` ou `multimodal`) define o `modal` do CT-e, e só um deles entra. O aéreo exige a origem e o destino em `complemento.fluxo`. Os contêineres do aquaviário só vão no redespacho intermediário e no serviço vinculado. O `tpServ` `'4'` exige `multimodais`, as chaves dos CT-e do operador, que tem de ser o tomador. As regras do grupo do modal conferidas são G027 a G032, G055 a G058, G070, G071 e G075 do Anexo I e, da NT 2025.001, 371 a 374 (dutoviário) e 759 (cabotagem). As G072 a G074, dos CT-e do multimodal, dependem da base da SEFAZ.

**O que ainda não monta:** compra governamental e a vinculação do pagamento (`pgtoVinc`, NT 2026.001), que a NT chama de preparatória e só passa a valer com o split payment, previsto para 2027.

**CT-e globalizado:** não monta nem vai montar. A NT 2026.004 (item 9) o veda, e a SEFAZ o recusa (rejeição 1085, em produção desde 14/12/2026).

As regras conferidas são as obrigatórias do MOC CT-e 4.00, Anexo I, com as mudanças das notas técnicas até a 2026.005, menos as que dependem do cadastro ou da base da SEFAZ. A existência do município na tabela do IBGE não é conferida, só se o código é da UF informada. No modelo 57, a soma dos componentes que difere do `vTPrest` informado e a base do ICMS maior que a prestação também passam: nenhuma regra do MOC as confere, e o valor é o que você informou. Também não é conferido o dígito da inscrição do substituto tributário em `emitente.IEST` (614), porque a regra não diz de que UF ela é. O da Suframa (235 e 1016) é, pelo cálculo do MOC da NF-e (8.4.3), porque o do CT-e manda conferir sem dizer como. O teto do valor da prestação (G046, rejeição 650) fica com a SEFAZ, que pode aumentá-lo para um contribuinte.

### Complementar e substituição

A finalidade (`tpCTe`) vem da entrada:

```ts sem-checagem
// Complementar: só o valor ou o imposto que faltou, com os mesmos participantes. Sem carga, documentos nem grupo do modal: de outro que não o rodoviário, informe `modal`.
await montarCte({ ...comuns, prestacao: { vTPrest: '100.00' }, impostos, complementados: [chave] }, opcoes);

// Substituição: a prestação inteira, corrigida.
await montarCte({ ...comuns, prestacao, impostos, carga, documentos, rodoviario, substituicao: { chave, alteraTomador: true } }, opcoes);
```

- **Complementar.** De 1 a 10 CT-e do mesmo emitente, com a chave de até 12 meses (24 no ferroviário e no multimodal). Quem está no Simples Nacional só junta CT-e do mesmo mês (NT 2026.005). O CT-e com complementar não pode ser cancelado enquanto o complementar valer.
- **Substituição.** O tomador registra antes a prestação em desacordo, exceto o do exterior, e o CT-e novo sai em até 60 dias da autorização do substituído. O CT-e de substituição não se cancela. O substituído não aceita mais complementar, cancelamento, carta de correção, registro do multimodal, desacordo nem crédito presumido. Para o comprovante e o insucesso de entrega o MOC não traz essa regra, e o simulador os aceita.
- **Contingência.** A SVC só autoriza o CT-e normal. A substituição também não sai na off-line.

O que depende do CT-e relacionado (participantes, UFs, tipo de serviço, NF-e, tomador e prazo) só a SEFAZ confere. O simulador confere também.

### CT-e OS

`montarCteOs` monta o modelo 67, com o `tpServ` 6 (pessoas), 7 (valores) ou 8 (excesso de bagagem), normal, complementar ou de substituição.

```ts sem-checagem
await montarCteOs(
  {
    ...comuns, // serie, nCT, CFOP, natOp, emitente e prestacao
    tpServ: '6',
    tomador: { ...empresa, indIEToma: '1' },
    inicio: cuiaba,
    fim: saoPaulo,
    percurso: ['MS'],
    servico: { xDescServ: 'FRETAMENTO CONTINUO', qCarga: '40' },
    rodoviario: { TAF, veiculo, fretamento: { tpFretamento: '2' } },
    impostos: { icms, federais: { vINSS: '0.00' } },
  },
  opcoes,
);
```

- **Pessoas.** Exige tomador, início, fim, percurso entre UFs que não fazem divisa e, no rodoviário, o fretamento com o TAF da ANTT (entre UFs) ou o registro estadual (dentro da UF). Com tomador pessoa jurídica, o `vINSS` é obrigatório e pode ser zero.
- **Valores.** Exige tomador, fim e as GTV-e em `gtve`, cujos componentes somam o valor da prestação. Não leva o grupo `rodoviario`.
- **Excesso de bagagem.** Exige os documentos referenciados, em papel ou BP-e. O tomador é opcional.
- **IBS e CBS.** O município da alíquota é o de início para pessoas (LC 214/2025, art. 11, VI) e o de fim para valores (NT 2025.001, item 14). Para o excesso de bagagem as fontes não dizem: aqui ele segue o das pessoas, e isso não foi verificado.
- **Transmissão.** `assinarCte`, `criarClienteCte` e o emissor aceitam o CT-e OS, pelo serviço CTeRecepcaoOSV4. Ele aceita o cancelamento, a carta de correção, com a lista de campos vedados do modelo 67, e a prestação em desacordo.
- **O que fica de fora.** A GTV-e (modelo 64) é só relacionada, nunca emitida. O evento dela no CT-e OS (110170) foi revogado pela NT 2023.001 v1.03.

### CT-e Simplificado

Várias prestações para um tomador só, com uma UF de início e uma de fim (NT 2024.002). `montarCteSimplificado` devolve o `<CTeSimp>`, com `tpCTe` 5 ou, com `substituicao`, 6.

```ts sem-checagem
await montarCteSimplificado(
  {
    ...comuns, // serie, nCT, CFOP, natOp, emitente e rodoviario, aereo ou aquaviario
    ufInicio: 'MT',
    ufFim: 'SP',
    tomador: { ...empresa, papel: 'destinatario', indIEToma: '1' },
    carga: { vCarga: '150000.00', proPred: 'SOJA EM GRAOS', quantidades: [{ cUnid: '01', tpMed: '03', qCarga: '30000' }] },
    prestacoes: [
      { inicio: cuiaba, fim: saoPaulo, vPrest: '4000.00', nfe: [{ chave }], ibsCbs: ibsCbs1 },
      { inicio: cuiaba, fim: campinas, vPrest: '1050.50', nfe: [{ chave: outraChave }], ibsCbs: ibsCbs2 },
    ],
    impostos: { icms: { CST: '00', vBC: '5050.50', pICMS: '12' } },
  },
  opcoes,
);
```

- **Documentos.** O serviço normal relaciona as NF-e de cada prestação. A subcontratação e o redespacho relacionam os CT-e anteriores (`cteAnteriores`), emitidos pelo tomador. Com `nfeParciais`, a prestação do CT-e anterior é parcial.
- **Totais.** Saem da soma das prestações, inclusive o do IBS e da CBS. O ICMS é um só, do CT-e inteiro. O IBS e a CBS vão em cada prestação, pelo município de fim dela, e as prestações podem terminar em municípios diferentes (NT 2026.004, item 8).
- **Regras.** A ocorrência cita a regra e o `cStat` da NT 2024.002, que não têm a mesma numeração do Anexo I do MOC.

`assinarCte`, `autorizar`, `consultar` e `resolverEnvioSemResposta` recebem o Simplificado como recebem o normal: pela raiz do documento o cliente escolhe o serviço (`CTeRecepcaoSimpV4`), e o `cteProc` do protocolo é um `cteSimpProc`. Os eventos são os mesmos, pela chave.

- **Substituição.** O Simplificado só substitui outro Simplificado, depois da prestação em desacordo do tomador. Não existe CT-e complementar dele.
- **Cancelamento.** O MOC veda o cancelamento do CT-e de substituição só para o `tpCTe` 3, e a NT 2024.002 não trata do 6. O simulador aceita cancelar o 6 e recusa, com a 576, cancelar o Simplificado já substituído. O que a SEFAZ responde nos dois casos não foi verificado.
- **Carta de correção.** A lista de campos que ela não corrige é a do MOC, com os nomes de grupo do CT-e normal. A NT 2024.002 não traz a do Simplificado, então o que está em `det`, `toma` e `total` só a SEFAZ confere.

O emissor também recebe os três: com `prestacoes` na entrada, o CT-e é Simplificado, e com o `tpServ` de 6 a 8, é CT-e OS.

### IBS e CBS

```ts sem-checagem
impostos: {
  icms: { CST: '00', vBC: '4250.50', pICMS: '12' },
  ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '3740.44' },
}
```

As alíquotas e os valores saem do `@sinete/ibs-cbs`, pelo município de fim da prestação. A base é de quem emite: o sinete não presume uma. `opcoes.ibsCbs` troca o dataset ou as alíquotas.

- **Área incentivada.** `areaIncentivada: true` zera a CBS na ZFM ou numa ALC e informa a que valeria fora dela (NT 2026.002). Exige `emitente.ISUFEmit`, e a prestação, o emitente e o tomador pessoa jurídica na mesma área. No CT-e OS, só os dois últimos.
- **Sem `ibsCbs`** o CT-e é montado do mesmo jeito. A SEFAZ recusa em homologação o de quem está obrigado (rejeição 310). Em produção essa exigência ainda não tem data. No Simplificado de emitente do regime normal, informe em todas as prestações ou em nenhuma: o montador recusa o parcial, que sairia com o total de só uma parte.
- **Total do documento (`vTotDFe`).** Em 2026 é o valor da prestação. A partir de 2027 soma o IBS e a CBS, e o valor a receber, quando não informado, também.
- **Simples Nacional.** O `CRT` e o `tpRegimeIBSCBS` do emitente decidem quais grupos vão no CT-e (NT 2026.005). O `gTribSN` leva a alíquota efetiva da apuração de quem emite. O MEI não informa IBS nem CBS.

Nenhum desses grupos foi conferido pela SEFAZ.

### Pagamento antecipado, multa e juros

```ts sem-checagem
// O CT-e do pagamento, com o ICMS que incidirá na prestação no lugar da CST
{ pagamentoAntecipado: { tpPagAnt: '1' }, impostos: { icms: { vICMSPrevisto: '510.06' }, ibsCbs } }
// O CT-e da prestação já paga
{ pagamentoAntecipado: { tpPagAnt: '3', chaves: [chaveDoPagamento] } }
// O CT-e que cobra só a multa e os juros de outro
{ multaJuros: { chave }, impostos: { icms: { CST: '41' }, ibsCbs } }
```

O `vICMSPrevisto` é exigido no CT-e do pagamento a partir de 01/02/2027 em homologação e de 01/03/2027 em produção (NT 2026.004). Zero quando não haverá ICMS. O CT-e de multa e juros repete os dados do referenciado, e o IBS e a CBS são só os do acréscimo. A NT exige que ele seja normal (rejeição 1082) e do mesmo modal do referenciado (1083). O sinete não abate o pagamento: a base do IBS e da CBS é a que você informa.

### Contingência

`contingencia` na entrada emite o CT-e em contingência, sempre com **número novo**. O número de um CT-e que já saiu como normal não se reaproveita: consulte a chave dele antes de emitir outro, porque ele pode ter sido autorizado.

```ts sem-checagem
contingencia: { tpEmis: '2', dhCont: inicioDaParada, xJust: 'Sem acesso à internet na filial' }
contingencia: { tpEmis: cteTpEmisDaSvc('MT') }
```

- **Off-line (`tpEmis` 2).** Assine, imprima e transmita depois ao autorizador da UF, com o mesmo XML. O `assinarCte` põe o `sign` no QR Code. Depois de 168 horas da emissão a SEFAZ autoriza com o `cStat` 150, que também volta como `autorizado`. No emissor, a recusa que o mesmo XML pode vencer depois deixa o off-line `pendente`, com os bytes guardados, e o `retomar` o transmite de novo: serviço parado, certificado de quem transmite, credenciamento, inscrição não cadastrada, NF-e que ainda não está na base, código fora do catálogo. No consumo indevido (678), espere uma hora antes de retomar. A `retomarPendentes` tentaria de novo em 5 minutos, e repetir pode prolongar o bloqueio. A política vale para a execução toda, então separe os CT-e off-line pelo tipo e pelo `tpEmis` da chave. Com `const offline = (r) => String(r.tipo) === 'cte' && r.id[34] === '2'`, uma execução leva `deveRetomar: offline` e `politica: { paradaHaMs: 60 * 60_000 }`, e a outra leva `deveRetomar: (r) => !offline(r)`, com a política padrão. Na primeira transmissão, a recusa que só outro XML resolve volta como `recusado` e descarta os bytes. No `retomar`, só a do conteúdo. O corrigido sai com o mesmo número e a mesma série, sem mudar valor, participantes nem data de emissão (MOC, item 11.5.2), e só quando [a recusa é do conteúdo](docs/contingencia.md#se-o-off-line-for-recusado), que no emissor é o `recusado`. Se a pendência vem de um dado errado, não apague a gravação: siga [o off-line preso](docs/contingencia.md#o-off-line-preso).
- **SVC (`tpEmis` 7 na SVC-RS, 8 na SVC-SP).** Só autoriza enquanto a SEFAZ de origem a mantém ativa. O cliente escolhe o destino pela chave.

O EPEC e o FS-DA não são montados (NT 2026.004). A regra é a mesma em todas as UF: a v1.02 da NT riscou as exceções de MG, inclusive a do FS-DA, e o RICMS/MG segue o Ajuste SINIEF 09/07 (Anexo V, art. 98).

## Assinatura e transmissão

`assinarCte` acrescenta o QR Code da UF do emitente e assina. A string que ele devolve é a que vai para a SEFAZ e para o banco, sem outra alteração.

```ts sem-checagem
import { relogioDoSistema } from '@sinete/core';
import { assinarCte, criarClienteCte, cteHostsDoAmbiente, resolverEnvioSemResposta } from '@sinete/cte';
import { criarTransporte, politicaDeHostsPermitidos } from '@sinete/transport';

const transporte = criarTransporte({
  identidade,
  politica: politicaDeHostsPermitidos({ hosts: cteHostsDoAmbiente('homologacao'), tpAmb: '2' }),
});
const cliente = criarClienteCte({
  transporte,
  relogio: relogioDoSistema,
  assinador,
  ambiente: 'homologacao',
  uf: 'MT',
});

const xml = await assinarCte(montado, assinador);
await gravar(xml); // antes de enviar
const r = await cliente.autorizar(xml);
if (r.tipo === 'autorizado') await gravarProc(r.valor.cteProc);
```

- **Autorizador.** Sai da UF da chave. A chave com `tpEmis` 7 ou 8 vai à SVC da UF, na autorização e na consulta. `cteEndpoint` resolve os sete serviços publicados, inclusive os que o cliente ainda não chama.
- **Ambiente.** O CT-e vai compactado, onde a política de hosts do transporte não vê o `tpAmb`. O `autorizar` confere antes e lança `ErroPolitica` se o documento for de outro ambiente.
- **Envio sem resposta, 204, 205, 218, 539 ou 999, e 570 na substituição.** Chame `resolverEnvioSemResposta` com os mesmos bytes e siga a `acao`: `concluida`, `reenviar`, `recusada`, `divergente`, `sem-prova` ou `indefinida`. Nunca gere outro `cCT` para o mesmo número. O 570 também é a resposta ao reenvio de uma substituição já autorizada: se a chave não consta, a `acao` é `recusada`. Se algum envio desses bytes ficou sem resposta, guarde o XML e consulte de novo, porque o primeiro ainda pode ser autorizado.
- **Rejeição.** Volta como `recusado`, com `cStat`, `xMotivo` e, nos códigos mais comuns, a `dica` do [catálogo](#rejeições).

**O que só a SEFAZ prova.** Tudo aqui foi testado contra o simulador, que é nosso. Falta provar:

- **A conexão.** O namespace dos WSDL da versão 4.00 segue o exemplo do MOC (item 3.4.1), que traz o nome do serviço sem o `V4`, e os WSDL só abrem com certificado de cliente. O perfil TLS dos hosts do CT-e não foi sondado.
- **As datas de cada autorizador.** As das notas técnicas são as do texto nacional.
- **IBS e CBS.** Nenhum grupo foi conferido pela SEFAZ. No CT-e OS de excesso de bagagem, o município da alíquota é escolha nossa.
- **Multa e juros.** A NT 2026.004 não diz se a SEFAZ dispensa a idade das chaves (930), a data da viagem (838) e a CST da cabotagem (759). A montagem não barra nenhuma das três.
- **Off-line em MG.** Pela NT vale como nas outras UF, mas nenhum foi autorizado lá.
- **SVC.** O MOC não diz em que fuso vem a hora do 113, nem se a consulta atende com a SVC desligada.
- **Simplificado.** O cancelamento do CT-e de substituição (`tpCTe` 6) e a carta de correção do que está em `det`, `toma` e `total`.
- **Eventos.** A resposta da SVRS ao crédito presumido de outra UF, e o prazo para um CT-e da SVC chegar à UF.

## Eventos

```ts sem-checagem
await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
await cliente.cartaCorrecao({
  chave,
  nSeqEvento: 1,
  correcoes: [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }],
});
```

O registro volta como `autorizado` (135, 136 ou 134), com o `procEventoCTe` pronto para guardar. O pedido com campo errado lança `ErroDeValidacao` com todas as ocorrências, antes de assinar.

- **Cancelamento.** Até 168 horas da autorização. A SEFAZ recusa o do CT-e que já tem carta de correção, comprovante de entrega, MDF-e ou CT-e complementar.
- **Carta de correção.** Até 20 por CT-e. Os campos que ela não altera estão em `src/data/carta-correcao.json`, da NT 2024.001, e `campoVedadoNaCartaCorrecao` responde por um deles. A existência do grupo e do campo no leiaute não é conferida: a regra é facultativa, e cada UF decide se recusa (rejeição 525).
- **Comprovante de entrega e insucesso na entrega.** Um em vigor por CT-e: para trocar, cancele o anterior com `cancelarComprovanteEntrega` ou `cancelarInsucessoEntrega`. As NF-e entregues são obrigatórias no serviço normal e vedadas nos outros. `hashDaEntrega` calcula o hash da imagem.
- **Registro do multimodal.** `registroMultimodal` acrescenta ao CT-e do modal multimodal, do operador, o serviço que não aponta para ele em `multimodais`. Até 20 por CT-e.
- **Prestação em desacordo.** É do tomador, em até 45 dias da autorização, com o certificado e o assinador dele. `cancelarPrestacaoDesacordo` desfaz.
- **Crédito presumido.** `apropriacaoCreditoPresumido` é do tomador do CT-e de transportador autônomo ou MEI, e `estornoCreditoPresumido` desfaz (NT 2026.004, homologação em 01/02/2027 e produção em 01/03/2027). Só a SVRS recebe, de qualquer UF. Com `declaraPagamento: true`, o evento leva a declaração legal de que o transportador já foi pago: só passe depois de confirmar o pagamento. A resposta da SVRS a um CT-e de outra UF não foi verificada, nem se a consulta na UF mostra o evento: `recuperarEventoRegistrado` pergunta à UF e depois à SVRS. Se nenhuma mostrar, repita com o mesmo `nSeqEvento`, nunca com o seguinte, que registraria outra apropriação.
- **CT-e autorizado na SVC.** O cancelamento vai à SVC, que não aceita outro evento (rejeição 530). Os outros eventos vão ao autorizador da UF, onde o CT-e chega por compartilhamento. O MOC não diz em quanto tempo.
- **Evento sem resposta, ou 631.** `recuperarEventoRegistrado(cliente, chave, { tpEvento, nSeqEvento })` consulta quem recebe o evento e devolve o que foi registrado com aquele sequencial. Compare o conteúdo com o que você enviou antes de dar o evento por seu: outro processo pode ter usado o mesmo número.

## Emissor

`@sinete/cte/emissor` junta tudo com estado: grava os bytes assinados antes do envio, trava o CT-e entre processos e retoma sempre com os mesmos bytes. É o motor do `@sinete/emissor`, com o mesmo `TransmissaoStore`, os mesmos desfechos e o mesmo `retomarPendentes`.

```ts sem-checagem
import { criarEmissorCte } from '@sinete/cte/emissor';

const emissor = await criarEmissorCte({
  pfx,
  senha,
  ambiente: 'homologacao',
  uf: 'MT',
  store,
  aoDecidir: async (registro, desfecho) => guardar(registro.ref, desfecho),
});
const d = await emissor.emitir('viagem-42', dados);
if (d.tipo === 'pendente') await agendarRetomada('viagem-42'); // emissor.retomar('viagem-42')
```

- **`cancelar` e `cartaCorrecao`** confirmam pela consulta o pedido que ficou sem resposta e devolvem o evento com `recuperado: true`. `recusado` só sai quando a consulta responde sem o evento e a recusa é do próprio pedido, como a do prazo (220). O resto é `pendente`, porque a SEFAZ pode ter registrado o evento: serviço fora ou limite de consultas (108, 114, 678), exceção (999), consulta recusada (217 inclusive) e consulta que ainda não mostra o evento que a recusa diz existir (218, 631). Repita o mesmo pedido até sair `registrado` ou `recusado`. Um limite: se um pedido anterior foi registrado e a consulta está atrasada, a repetição recusada por outro motivo sai `recusado`. Antes de agir sobre ela, consulte a chave de novo. O `cancelar` sem `nProt` o tira da consulta. Os outros eventos estão em `emissor.cliente`.
- **Hosts.** O emissor troca a política de hosts do transporte pela do CT-e. A função `transporte` recebe a política já trocada.
- **Reenvio recusado.** Depois de um envio sem resposta, o emissor consulta a chave e reenvia os mesmos bytes. Só a recusa do conteúdo, como o CFOP (676), volta como `recusado` e libera o número, porque valeria também para o primeiro envio. As outras não dizem nada dele, e o desfecho é `pendente`, com o `cStat`, `naoConsta: true` e os bytes guardados: serviço ou SVC fora (108, 114), cadastro e base da SEFAZ (230, 231, 661), prazo (228), certificado da assinatura vencido (291), documento referenciado cancelado (652), CT-e já substituído (570), chave já registrada (204, 205, 218) e exceção (999). O 204, o 205, o 218 e o 999 seguram o XML já no primeiro envio. O 539, em que o número é de outra chave, volta como `divergente`, também com os bytes. Não apague a gravação por causa de um 217: a consulta não prova que o primeiro envio se perdeu. Se a pendência não sai, o emissor não libera o número. Mantenha o XML e [leve o caso ao atendimento](docs/contingencia.md#o-off-line-preso).
- **Contingência.** Vai na entrada (`contingencia`), ou liga sozinha com `contingencia: { automatica: true }` nas opções do emissor. Depois de 3 falhas da SEFAZ da UF em 5 minutos, ele pergunta à SVC da UF, e o CT-e novo sai por ela se estiver ligada. Volta quando a SEFAZ da UF responde 107 ou a SVC é desligada. `aoMudarContingencia` avisa cada mudança. O CT-e pendente fica com os mesmos bytes, e o recusado com 108 ou 109 volta a ser emitido com **outro `nCT`**: o emissor não troca o número sozinho, e o que já saiu como normal não se reaproveita na SVC. `sondaMs` vai até 15 minutos. O complementar e o de substituição não vão à SVC, e a off-line nunca entra sozinha.
- **Tipos.** O `documento` do desfecho e o `tipo` do registro valem `'cte'` em runtime, mas o tipo público ainda não tem esse caso (ADR 0017). O `ehTransitorio` do `@sinete/emissor` não atende o CT-e: use `ehTransitorioCte`.

## DACTE

`@sinete/cte/da` desenha o DACTE dos seis modais em A4 retrato (MOC CT-e 4.00, Anexo II), a partir do XML autorizado, e reexporta os renderizadores do `@sinete/da`.

```ts sem-checagem
import { dacte, gerarPdf } from '@sinete/cte/da';

const pdf = gerarPdf(dacte(cteProc, { logo }));
```

- **Nada some.** Documentos originários, componentes, observações e veículos novos que não cabem na primeira folha continuam nas seguintes, com o cabeçalho repetido. O texto que não cabe no campo dele sai inteiro nas observações gerais, com o nome do campo. O que ainda assim ficar cortado é contado em `estatisticas.cortados`.
- **Simplificado.** Nem o MOC nem a NT 2024.002 trazem um modelo de DACTE para ele. O `dacte` usa o do Anexo II com o que o documento tem: sai o quadro de remetente e destinatário, entra o papel do tomador e entra a tabela das prestações. Cada documento originário diz de qual prestação é, e os componentes do valor saem somados pelo nome.
- **CT-e OS.** O mesmo `dacte` desenha o DACTE OS (Anexo II, item 6), com o percurso, o serviço, o seguro e o veículo. O modelo não tem lugar para os documentos referenciados, as GTV-e e os tributos federais: os dois primeiros saem numa tabela, só quando existem, e o último, nas observações.
- **Situação.** Sem protocolo, o DACTE sai com a marca "SEM VALOR FISCAL". Em homologação sai com a mesma marca, e o aviso do Anexo II (item 2.20) vai no campo do protocolo, abaixo da chave. Na off-line, sai com "EMITIDO EM CONTINGÊNCIA OFF-LINE" (Ajuste SINIEF 09/07, cláusula décima terceira).
- **Cancelamento.** Passe o `procEventoCTe` em `cancelado`. O evento de outro CT-e, ou não registrado, lança `ErroDa` com `evento_incompativel`. Com `true`, a marca sai sem protocolo.
- **IBS e CBS.** O modelo oficial não tem quadro para eles. Os valores saem nas observações gerais.
- **Fora do modelo.** O DACTE mostra o que o Anexo II prevê, e uma parte do CT-e fica só no XML, sem contar em `cortados`. Se um destes dados precisa estar no papel, escreva em `complemento.xObs`:
  - **cobrança e tributos:** a fatura e as duplicatas, a partilha do ICMS com a UF de fim, os tributos aproximados (`vTotTrib`), o ICMS desonerado com o `cBenef`, o crédito outorgado ou presumido (`vCred`), o valor líquido (`vTPrestLiq`) e, do IBS e da CBS, tudo o que não seja a classificação, a base, os valores totais e os do Simples Nacional: as alíquotas, a parte do estado e a do município, a redução, o diferimento, a devolução, a tributação regular, o estorno de crédito e a indicação de doação. No Simplificado, saem os valores de cada prestação, sem a classificação nem a base
  - **prazo e serviço:** o município de envio, a previsão de entrega, a rota (`xRota`), a origem e o destino do cálculo do frete, os dados da retirada e as características do transporte e do serviço (o modal aéreo tem campo para a data prevista, a retirada e a característica do serviço), e o indicador do pagamento antecipado (`tpPagAnt`). As chaves dele e o ICMS previsto saem
  - **documentos originários:** a data, os valores, o CFOP, o peso, o PIN da Suframa, o pedido, o romaneio e a previsão de entrega de cada um (no CT-e OS, a data e o valor saem), e as unidades de transporte e de carga, com os lacres
  - **rodoviário e ferroviário:** as ordens de coleta, o nome, a IE, a UF e o tipo do dono do veículo no CT-e OS, e o endereço das ferrovias
  - **pessoas e carga:** quem emitiu (`xEmi`), o nome fantasia, o e-mail, a IE de substituto do emitente (`IEST`), o nome, a IE e a UF do emitente dos documentos anteriores, a inscrição na Suframa do tomador do Simplificado que não é o destinatário, o valor averbado da carga e o tipo da medida (`tpMed`) dos volumes e da cubagem, que saem só com o número
  - **finalidade e contingência:** a troca do tomador na substituição, e a data, a hora e o motivo da contingência
- **Canhoto.** `canhoto: false` tira o canhoto, que não é obrigatório.

A assinatura do XML não é conferida: o DACTE mostra o que está nele.

## Rejeições

`@sinete/cte/rejeicoes` é o catálogo de rejeições do CT-e, gerado das regras de validação do MOC 4.00 e das NT posteriores (`tools/rejeicoes-data/cte.ts`), com a fonte de cada código. Os mais comuns têm causa provável, correção e, quando a solução está na mão de quem emite, uma orientação sem termo técnico. O cliente e o emissor já devolvem essa `dica` no desfecho `recusado`.

O `src/data/matriz-regras.json` diz, para cada regra do catálogo, quem a confere: o montador, o simulador ou ninguém, com o motivo.

```ts sem-checagem
import { rejeicaoCtePorCodigo } from '@sinete/cte/rejeicoes';

rejeicaoCtePorCodigo('523')?.mensagem; // 'Vedado cancelamento quando existir evento Carta de Correção'
```

O CT-e não tem tabela consolidada de rejeições. O catálogo é a união das regras publicadas, então um código que a SEFAZ use sem regra escrita não está nele, e uma regra do MOC que uma NT revogou continua.

## Simulador

`@sinete/cte/sefaz-sim` é a SEFAZ simulada do CT-e, com estado e relógio injetado, para testes. Atende recepção, consulta, status e eventos nos seis autorizadores e nas duas SVC, e usa o transporte em processo e o servidor HTTPS do `@sinete/sefaz-sim`.

```ts sem-checagem
import { criarSefazSimCte, redirecionarCteParaSim } from '@sinete/cte/sefaz-sim';
import { transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';

const sim = criarSefazSimCte({ relogio });
const transporte = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente }), URL_BASE_SIM);
sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
```

Confere certificado, compactação, schema, assinatura, chave, datas, QR Code e duplicidade. Não repete as regras de preenchimento que o `montarCte` já confere, nem as que dependem do cadastro da SEFAZ.
