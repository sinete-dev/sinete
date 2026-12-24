# Como cancelar NF-e, MDF-e e NFS-e

Cancele pelo emissor do documento (`sinete/emissor/nfe`, `sinete/emissor/mdfe` ou `sinete/emissor/nfse`). O método `cancelar` devolve `registrado` quando a resposta confirma o registro do evento. Se o pedido ficar sem resposta ou receber um dos códigos descritos abaixo, o emissor tenta recuperar o evento por consulta: na SEFAZ (Secretaria da Fazenda), para NF-e e MDF-e, ou na Sefin Nacional (serviço autorizador da NFS-e). Nessa recuperação, só devolve `registrado` quando encontra o evento de cancelamento. O cliente de baixo nível (`criarClienteNfe().cancelar`) envia o pedido e interpreta a resposta, mas não faz essa recuperação; se você o usar diretamente, ela fica por sua conta.

Nos desfechos, `cStat` é o código de situação ou rejeição retornado pelo serviço, e `xMotivo` é a descrição correspondente.

## NF-e

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const d = await nfe.cancelar({ chave, xJust: 'Pedido cancelado pelo cliente antes do envio' });
switch (d.tipo) {
  case 'registrado':
    await guardarEvento(chave, d.procEvento); // procEventoNFe: o evento assinado com o retorno
    await guardarPdf(chave, await nfe.pdfCancelado(nfeProc, d.procEvento));
    break;
  case 'recusado':
    console.log(d.cStat, d.xMotivo, d.dica?.comoCorrigir);
    break;
  case 'pendente':
    break; // sem decisão: chame cancelar de novo mais tarde, com os mesmos dados
  default:
    // A união é aberta: um caso novo pode entrar numa versão minor. Trate como pendente até conhecê-lo.
    console.warn('desfecho de cancelamento não tratado', d);
}
```

- **`nProt` opcional.** Sem ele, o emissor consulta a chave e obtém o protocolo de autorização na consulta. Se encontrar o evento de cancelamento já registrado, como em um pedido anterior cuja resposta se perdeu, devolve esse evento com `recuperado: true`, sem enviar outro pedido. Se a consulta indicar cancelamento, mas não trouxer um evento legível, o resultado fica `pendente`. A chave que não consta (217) também fica `pendente`, porque a consulta pode estar atrasada. Com o `nProt` informado, o pedido sai sem essa consulta.
- **Sem resposta, 573, 580 ou 999.** O pedido que não teve resposta, ou que voltou com 573 (duplicidade de evento), 580 (o evento exige uma NF-e autorizada, resposta que também pode ocorrer para uma nota já cancelada) ou 999 (erro não catalogado, que pode vir depois do registro), pode ter sido registrado. Nesses casos, o emissor consulta a chave e só devolve `registrado`, com `recuperado: true`, se encontrar o evento de cancelamento correspondente. Os códigos são do Manual de Orientação do Contribuinte (MOC) 7.0, Anexo I. Nenhum deles comprova sozinho o cancelamento. Se a consulta mostra a nota autorizada sem o evento, ou nem encontra a nota, ela pode estar atrasada, e o desfecho é `pendente` com o código do pedido. Chame de novo com os mesmos dados: o emissor recupera o evento registrado, ou o registra se o primeiro pedido não valeu. A SEFAZ não registra dois.
- **Quando sai `recusado`.** Só com duas condições: a consulta respondeu com a situação da nota, sem o evento, e a recusa é do próprio pedido, como o prazo vencido (501). Se a consulta também é recusada, com qualquer código, ela não diz nada, e o desfecho é `pendente`. A recusa do serviço, como 108 (paralisado), 656 (consumo indevido; 678 no MDF-e) ou a do certificado de quem transmite, também sai `pendente`: ela não diz nada do evento.
- **O evento não passa pelo store.** A retomada não o procura, e nenhum alerta sai. Quem recebe `pendente` precisa guardar o pedido e chamar de novo, com os mesmos dados, até vir `registrado` ou `recusado`.
- **Quando parar de repetir.** Repetir não resolve três casos, e o desfecho traz o código para reconhecê-los. Com 101 na NF-e, na NFC-e ou no MDF-e, a consulta diz que o documento está cancelado, mas o evento não veio legível: trate-o como cancelado e busque o XML do evento no portal da SEFAZ. Com 217 ou 494, a SEFAZ não acha a chave: confira a chave e o ambiente. Com a recusa do certificado de quem transmite, troque o certificado. Em qualquer outro código, se o pedido segue `pendente` depois de um dia, ou antes se o prazo de cancelamento estiver perto do fim, consulte a chave no portal e leve o caso ao atendimento da SEFAZ, com o `cStat`, o `xMotivo` e a chave. Não trate a nota como válida nem como cancelada antes disso.
- **O que o emissor não distingue.** Ele não guarda o evento, então não sabe se um pedido é o primeiro ou a repetição. Se o primeiro pedido foi registrado sem você receber a resposta, a repetição volta com uma recusa de verdade, como 501, e a consulta ainda está atrasada, o desfecho é `recusado` com o evento registrado. Por isso, depois de um `pendente`, confirme um `recusado` com `consultar` mais tarde, antes de tratar a nota como válida.
- **Justificativa.** O campo `xJust` deve ter de 15 a 255 caracteres, conforme o tipo `TJust` do schema XML do evento, no Pacote de Liberação (PL) PL_010d. Ao montar um novo pedido, o cliente rejeita uma justificativa fora desses limites com `ErroDeValidacao`, antes do envio.
- **Autorizador.** O pedido vai ao autorizador identificado pela chave. A nota autorizada em contingência pela SVC (SEFAZ Virtual de Contingência), com `tpEmis` (tipo de emissão) 6 ou 7, é cancelada na SVC que a autorizou, mesmo que o serviço do estado já tenha voltado ao normal (Nota Técnica 2013.007).
- **Prazo.** A rejeição 501 indica que o prazo de cancelamento foi ultrapassado. A regra geral é de 24 horas depois da autorização (MOC 7.0, Visão Geral, regra 2P12-14). Na NFC-e, a NT 2018.004 v1.00 traz 30 minutos na mesma regra. A legislação do estado pode mudar o prazo, então confira o da sua UF. Se a SEFAZ devolver esse código, o desfecho será `recusado`; o sinete não confere o prazo antes do envio.

`pdfCancelado(nfeProc, procEventoNFe)` gera o DANFE (Documento Auxiliar da NF-e) com a marca "CANCELADA" e o protocolo do evento. Se o evento for de outra nota, o método lança um erro, e você decide se mantém o PDF antigo. A aplicação é responsável por guardar o PDF e o evento.

### NFC-e emitida em duplicidade

Quando a venda ficou com duas NFC-e autorizadas, porque a primeira não teve resposta e outra foi emitida em contingência no lugar, a primeira pode ser cancelada por substituição (evento 110112), com a chave da que ficou valendo. As condições são do MOC 7.0, Visão Geral, regras 2P12-18 e 5P31-10 a 5P31-44:

| Condição | Rejeição |
|---|---|
| até 168 horas da autorização da nota a cancelar. A UF pode reduzir o prazo | 501 |
| a substituta está autorizada e não foi cancelada | 912, 913 |
| a substituta foi emitida em contingência | 920 no Anexo I do MOC, 921 na Visão Geral. Trate as duas |
| a emissão das duas tem até 2 horas de diferença | 914 |
| mesmo total, mesmo ICMS, mesmo destinatário e os mesmos itens | 915 a 919 |

O emissor não tem esse método. Use `emissor.cliente.cancelarPorSubstituicao({ chave, nProt, xJust, chNFeRef, cOrgaoAutor, verAplic })`, em que `chNFeRef` é a chave da substituta, `cOrgaoAutor` é o código IBGE da UF e `verAplic` é a versão do seu sistema. O cliente não recupera o evento por consulta: sem resposta, consulte a chave com `emissor.consultar(chave)` antes de repetir.

## MDF-e

```ts
import { criarEmissorMdfe } from 'sinete/emissor/mdfe';

const mdfe = await criarEmissorMdfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const d = await mdfe.cancelar({ chave, xJust: 'Viagem cancelada antes da saida' });
if (d.tipo === 'registrado') await guardarEvento(chave, d.procEvento); // procEventoMDFe
```

O cancelamento do MDF-e (Manifesto Eletrônico de Documentos Fiscais) segue o mesmo fluxo de recuperação da NF-e, mas o código de duplicidade que aciona a consulta é 631, em vez de 573 ou 580. O 999 vale igual. O prazo geral é de 24 horas depois da autorização (MOC MDF-e 3.00b, regra K04, rejeição 220). A regra prevê exceção para MDF-e com carregamento posterior sem evento de inclusão de documentos fiscais eletrônicos. O MDF-e de uma viagem realizada deve ser encerrado; ultrapassar o prazo não transforma o encerramento em alternativa para cancelar uma viagem que não ocorreu. Veja [MDF-e com encerramento](mdfe.md).

## NFS-e Nacional

A NFS-e (Nota Fiscal de Serviço Eletrônica) Nacional usa a Sefin Nacional para registrar e consultar o cancelamento.

```ts
import { criarEmissorNfse } from 'sinete/emissor/nfse';

const nfse = await criarEmissorNfse({ pfx, senha, ambiente: 'homologacao', store, aoDecidir });
const d = await nfse.cancelar({ chave, cMotivo: '1', xMotivo: 'Erro na emissao do valor do servico' });
if (d.tipo === 'recusado') console.log(d.cStat, d.xMotivo); // código E da Sefin, por exemplo E0822
```

- `cMotivo` é o código de justificativa do evento de cancelamento, representado pelo grupo XML `e101101` (`TSCodJustCanc` do schema: `1` erro na emissão, `2` serviço não prestado, `9` outros). O campo `xMotivo` descreve a justificativa e deve ter de 15 a 255 caracteres. O autor, se não for informado, é o titular do certificado.
- **Nota da outra versão do leiaute.** Se a nota saiu numa versão diferente da configurada no emissor, passe a versão dela no segundo argumento: `nfse.cancelar(pedido, { versaoLeiaute: '1.01' })`. Repita a mesma opção ao tentar de novo.
- **Sem resposta ou E0840.** O pedido que não teve resposta, ou que voltou com E0840 (evento já vinculado à NFS-e que impede o cancelamento, Anexo II da NFS-e Nacional v1.01, aba RN EVENTO_PED.REG.EVENTO) ou E0802 (o id do evento já existe), pode ter sido registrado. Isso pode acontecer quando a resposta do primeiro pedido se perde e você tenta de novo. O emissor consulta o evento de cancelamento na Sefin, com tipo 101101 e sequência 1. Se o encontrar para a mesma chave, devolve `registrado` com `recuperado: true` e o XML do evento registrado em `procEvento` e `evento.xml`. Quando a consulta foi motivada por E0840, `bruto` traz essa rejeição. Se a consulta terminar sem encontrar o evento, o pedido sem resposta fica `pendente`, e a E0802 também, porque diz que o próprio cancelamento já existe. Na E0840, o emissor consulta os outros eventos que impedem o cancelamento, como a substituição (`e105102`) e a confirmação do tomador. Se um deles aparece, o desfecho é `recusado`. Se nenhum aparece, a consulta pode estar atrasada, e o desfecho é `pendente`. O bloqueio por ofício (`e305102`) não entra nessa consulta: se a E0840 se repete por dias, confira a nota no portal da NFS-e. Com outra rejeição, o emissor também procura o evento de cancelamento antes de dizer `recusado`, e confere se a Sefin acha a nota. Se a consulta ficar sem resposta, trouxer uma página de erro ou não achar a nota, o resultado será `pendente`, com o código da rejeição em `cStat`.
- A Sefin recusa o cancelamento fora do prazo configurado pelo município com E0822 (Anexo II da NFS-e Nacional, v1.01). Fora do prazo, o caminho é a solicitação de análise fiscal (`e101103`), pelo método `nfse.cliente.solicitarAnaliseFiscal`. Essa solicitação pede uma análise; seu registro não confirma o cancelamento.
- Para trocar uma NFS-e por outra, por exemplo por valor ou tomador incorreto, use a substituição (`nfse.substituir`). Quando a emissão substituta é autorizada, a Sefin gera a nova nota e cancela a anterior na mesma operação. Veja [NFS-e](nfse.md).

Com o desfecho `registrado`, `nfse.pdfCancelado(xmlNfse, d.procEvento)` gera localmente o DANFSe v2.1 (Documento Auxiliar da NFS-e), por meio de `@sinete/da/nfse`, com a marca "CANCELADA". O primeiro argumento é o XML da NFS-e, e o segundo é o XML do evento registrado. Para um evento de cancelamento por substituição (`e105102`), a marca é "SUBSTITUÍDA". Um evento de outra nota ou de tipo incompatível causa erro `evento_incompativel`. A aplicação é responsável por guardar o PDF e o evento.

## Armadilhas

- **Concluir pelo `cStat`.** Tratar 573, 580, 631 ou E0840 como confirmação de cancelamento pode marcar como cancelado um documento sem que o evento correspondente tenha sido confirmado. Use o desfecho do emissor.
- **Pedido pendente descartado.** `pendente` significa que ainda não foi possível confirmar o resultado: chame `cancelar` de novo mais tarde, com os mesmos dados. Para NF-e e MDF-e, o emissor consulta antes do envio quando `nProt` não foi informado. Para NFS-e, a recuperação ocorre depois de um pedido sem resposta, de E0840 ou de E0802. Uma nova tentativa pode reenviar o pedido; use o desfecho para saber se o evento foi registrado ou recuperado.
- **Guardar só o PDF.** O XML do evento registrado é devolvido em `procEvento`: `procEventoNFe` para NF-e, `procEventoMDFe` para MDF-e e o XML do evento para NFS-e. Guarde-o junto do `proc`, o XML do documento autorizado.

## Veja também

- [Carta de correção](carta-de-correcao.md).
- [Documentos auxiliares](documentos-auxiliares.md).
- Referência: [`@sinete/emissor`](../referencia/emissor.md).
