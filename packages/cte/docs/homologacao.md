# Roteiro de homologação do CT-e

O que falta provar contra a SEFAZ, em que ordem, e o que cada resposta indica. **Nada deste roteiro foi executado**: nenhum CT-e do sinete foi enviado, nem em homologação. Execute só com a autorização do dono do certificado.

## O que o simulador não prova

- **A conexão.** O certificado de cliente, a cadeia e a versão de TLS que cada servidor do CT-e aceita. Nenhum deles foi testado.
- **O envelope SOAP.** O namespace usado segue um exemplo do Manual de Orientação do Contribuinte (MOC, Visão Geral, item 3.4.1) com o nome do serviço da versão 4.00. A descrição oficial do serviço (WSDL) só abre com certificado, e não foi lida.
- **O cadastro.** Se a empresa está credenciada, se a inscrição é dela e se os participantes existem.
- **As regras do CT-e que o simulador não repete.** Ele confere assinatura, schema, chave, datas, QR Code, duplicidade, eventos e as relações entre CT-e. As de preenchimento, quem confere é a montagem.
- **As datas de cada autorizador.** MT, MS, MG, PR e SP têm ambiente próprio, e podem não ter implantado as notas técnicas de dezembro de 2026 no dia nacional.

## Antes de começar

1. **Credenciamento.** Peça à SEFAZ da UF do emitente a habilitação para CT-e em homologação. Cada UF tem o próprio procedimento.
2. **Certificado.** Um e-CNPJ A1 (arquivo PFX) do emitente, com o mesmo CNPJ-base, ou o e-CPF do emitente pessoa física.
3. **Numeração.** Uma série só para os testes e um registro do último número usado. O que foi autorizado não volta.
4. **Dados.** Emitente, inscrição e RNTRC verdadeiros. CNPJ de exemplo não passa do cadastro.
5. **Onde guardar.** Um diretório fora do repositório para o XML enviado, a resposta e a hora. São dados da empresa.

O programa muda em três pontos: o certificado de verdade no lugar do sintético, o transporte de verdade no lugar do simulador e o relógio do sistema no lugar do manual. Você passa o certificado, e o emissor usa os outros dois quando não recebe `relogio` nem `transporte`. Os dados também mudam: são os da empresa e, no regime normal, todo CT-e do roteiro leva o [IBS e a CBS](ibs-cbs.md). Salve como `homologacao.ts`:

```ts exemplos/homologacao.ts
import { writeFile } from 'node:fs/promises';
import type { DadosCte } from '@sinete/cte';
import { resolverEnvioSemResposta } from '@sinete/cte';
import type { EmissorCte, EmissorCteOpcoes } from '@sinete/cte/emissor';
import { criarEmissorCte } from '@sinete/cte/emissor';

type Empresa = Pick<EmissorCteOpcoes, 'pfx' | 'senha' | 'uf' | 'store' | 'aoDecidir'>;

/** O emissor contra a SEFAZ de homologação: sem `relogio` nem `transporte`, valem o do sistema e o mTLS com o PFX. */
export const abrirEmissor = (empresa: Empresa): Promise<EmissorCte> =>
  criarEmissorCte({ ...empresa, ambiente: 'homologacao' });

/** As etapas 1 a 5 do roteiro, com um pedido por etapa. Para na primeira que não der o esperado. */
export async function primeirasEtapas({ assinar, cliente }: EmissorCte, entrada: DadosCte): Promise<void> {
  const conferir = (etapa: number, r: { cStat: string; xMotivo: string }, esperado: string) => {
    console.log(etapa, r.cStat, r.xMotivo);
    if (r.cStat !== esperado) throw new Error(`etapa ${etapa}: esperado ${esperado}, veio ${r.cStat}`);
  };
  conferir(1, await cliente.statusServico(), '107');

  const { id: chave, xml } = await assinar(entrada); // monta e assina, sem rede
  await writeFile(`homologacao-${chave}.xml`, xml);
  conferir(2, await cliente.consultar(chave), '217');

  conferir(3, await cliente.autorizar(xml), '100');

  const consulta = await cliente.consultar(chave, xml);
  conferir(4, consulta, '100');
  const digValConfere = consulta.tipo === 'autorizado' && consulta.valor.digValConfere === true;
  console.log('digValConfere:', digValConfere);
  if (!digValConfere) throw new Error('etapa 4: o protocolo não prova o conteúdo enviado');

  conferir(5, await cliente.autorizar(xml), '204');
  const { acao } = await resolverEnvioSemResposta(cliente, xml);
  console.log('resolução:', acao);
  if (acao !== 'concluida') throw new Error(`etapa 5: esperado concluida, veio ${acao}`);
}
```

Passe o conteúdo do arquivo PFX em `pfx`, a senha, a `uf` do emitente, o seu `store` e o `aoDecidir`. Leia a senha de um cofre ou do ambiente, nunca do código.

`primeirasEtapas(emissor, entrada)` faz as etapas 1 a 5 da tabela abaixo e serve de modelo para as outras. `emissor.assinar` monta e assina sem rede, e `emissor.cliente` tem os mesmos serviços das outras páginas. Os dois aceitam também o [Simplificado](simplificado.md) e o [CT-e OS](cte-os.md), e a [off-line](contingencia.md) vai na entrada, em `contingencia`.

Dois controles já vêm ligados: o transporte só fala com os endereços de homologação do CT-e, e o documento de produção é recusado antes de sair da máquina (`ErroPolitica`).

## A ordem

Só avance quando a etapa der o esperado. Uma falha cedo explica as seguintes.

| # | Teste | O que prova | Esperado |
|---|---|---|---|
| 1 | `statusServico()` | TLS, certificado, endereço e envelope SOAP | 107 |
| 2 | `consultar` a chave de um CT-e montado e não enviado | leitura da chave e o serviço de consulta | 217 |
| 3 | CT-e normal rodoviário, com `ibsCbs` | compactação, schema, assinatura, QR Code e cadastro | 100 |
| 4 | `consultar(chave, xml)` desse CT-e | o protocolo e o resumo do conteúdo | 100 e `digValConfere: true` |
| 5 | Os mesmos bytes outra vez | que o reenvio é seguro | 204, e `resolverEnvioSemResposta` devolve `concluida` |
| 6 | Ler o QR Code do DACTE com o celular | o endereço do QR Code da UF | a página da SEFAZ com o CT-e |
| 7 | Carta de correção em `compl`, `xObs` | envelope e assinatura de evento | 135 |
| 8 | Outro CT-e, e o cancelamento dele | o cancelamento | 135, e a consulta diz `cancelado` |
| 9 | CT-e com cada tributação que a empresa usa | ICMS, IBS e CBS do caso real | 100 |
| 10 | Complementar do CT-e da etapa 3 | a relação entre CT-e | 100 |
| 11 | Off-line, transmitido em seguida | a assinatura no QR Code | 100 |
| 12 | Substituição de um CT-e sem complementar (com ele, a recusa é a 659) | o desacordo, com o certificado do tomador | 100 |
| 13 | Os outros modais, o Simplificado e o CT-e OS, se a empresa usa | os serviços próprios e as regras deles | 100 |
| 14 | `statusServico({ contingencia: 'svc' })` | o endereço da SVC | 107 ou 113 com a SVC ligada, 114 desligada |

A etapa 14 não emite pela SVC: a autorização por lá depende de a SEFAZ da UF ligá-la. Entre uma consulta de status e outra, espere 3 minutos.

Depois de cada etapa, guarde o `cStat`, o `xMotivo`, o XML enviado e a resposta. Um 100 na etapa 3 numa UF não prova as outras: repita as etapas 1 a 5 para cada autorizador que a empresa usa.

## O que cada resposta indica

### Sem `cStat`: a conversa não chegou à regra

| O que aparece | Causa provável | Próximo passo |
|---|---|---|
| erro com `code` de certificado ou de TLS | o servidor não aceitou o certificado, ou a cadeia dele não é conhecida | veja a página do código em [erros](../../../docs/guia/erros/index.md) |
| `ErroPolitica` | documento de outro ambiente, ou endereço fora da lista | confira o `ambiente` do emissor e o da montagem |
| `ErroRespostaInvalida` com "SOAP fault" | o servidor não reconheceu a operação: o suspeito é o namespace do envelope | guarde a resposta inteira e registre o autorizador. É defeito do sinete, e não dos seus dados |
| tempo esgotado na autorização | o CT-e pode ter chegado | [consulte a chave](sem-resposta.md), sem montar outro |

### Conexão, certificado e assinatura

| `cStat` | Indica | Próximo passo |
|---|---|---|
| 280, 281, 283, 284, 285, 286 | o certificado da conexão: inválido, vencido, cadeia, revogado, fora da ICP-Brasil ou lista de revogados inacessível | troque ou renove o certificado. No 286, tente mais tarde |
| 290, 291 | o certificado da assinatura: inválido ou vencido | o mesmo |
| 213 | o certificado que assinou é de outra empresa | assine com o do emitente |
| 297, 298 | a assinatura não confere, ou está fora do padrão | veja se algo alterou o XML depois do `assinarCte`. Se não, é defeito do sinete |

### Formato

| `cStat` | Indica | Próximo passo |
|---|---|---|
| 215 | o XML não passou no schema da SEFAZ | a montagem já validou contra o schema de dezembro de 2026. Ou o XML mudou depois, ou o autorizador usa outra versão. Compare com o arquivo gravado e registre a UF |
| 580 | o mesmo, no grupo do modal | o mesmo |
| 244 | a área de dados não foi descompactada | defeito do sinete: guarde a requisição |
| 252 | o ambiente do documento não é o do servidor | confira o `ambiente` da montagem |
| 850 a 855 | QR Code ausente, com endereço, chave ou assinatura diferente | o endereço previsto pela UF pode ter mudado: registre a UF e o texto |

### Cadastro

| `cStat` | Indica | Próximo passo |
|---|---|---|
| 203 | emitente não habilitado para CT-e | peça o credenciamento. O documento não muda |
| 230, 231 | inscrição do emitente fora do cadastro, ou de outro CNPJ | confira a inscrição e a UF do estabelecimento |

### Regras e duplicidade

| `cStat` | Indica | Próximo passo |
|---|---|---|
| 310 | falta o grupo do IBS e da CBS | [informe `ibsCbs`](ibs-cbs.md). Em homologação ele é exigido do regime normal (`CRT` 3) |
| 204 | este mesmo CT-e já foi autorizado | consulte com o XML e guarde o `cteProc` |
| 539 | o número já foi autorizado com outra chave | não reenvie. A chave autorizada vem no `xMotivo`: recupere aquele CT-e. Para outra prestação, use outro número |
| 212 | a data de emissão está no futuro para a SEFAZ | confira o relógio da máquina e monte de novo. No CT-e off-line, depende. Recusado na primeira resposta, ele volta como `recusado`: não o imprima e emita de novo. Se já foi impresso, não monte outro: o mesmo XML passa quando a hora chega, e no emissor ele fica `pendente` até a retomada. |
| 228 | a emissão tem mais de 168 horas | se há [dúvida sobre algum envio](sem-resposta.md#se-a-dúvida-não-acaba) deste CT-e, não monte outro: a SEFAZ confere a data antes de ver se ele já foi autorizado. Se não há, confira o relógio da máquina e monte de novo. Não se aplica ao CT-e off-line |
| 678 | consumo indevido: a mesma requisição se repetiu demais | pare tudo e espere uma hora. Corrija a rejeição que se repetia antes de voltar. A reincidência pode virar bloqueio permanente |
| 108, 109 | serviço parado, por pouco tempo ou sem previsão | espere. Se durar, veja a [contingência](contingencia.md) |

Outro código: procure em `@sinete/cte/rejeicoes`, com `rejeicaoCtePorCodigo('523')`. Se a montagem deixou passar uma regra que a SEFAZ recusou, registre o código, o texto e o trecho do XML: pode ser uma regra a acrescentar.

## Limites que derrubam o teste

Os limites de referência do MOC (Visão Geral, item 8.2), que cada autorizador pode mudar:

- mais de 30 recusas iguais na autorização, ou 20 em eventos;
- mais de 10 consultas da mesma chave em uma hora;
- mais de 60 envios repetidos em 5 minutos nos outros serviços.

Passou do limite, tudo volta com 678 por até uma hora. Por isso, nada de laço de tentativa no programa de teste: uma recusa, uma análise, um novo envio.

## Quando dar por homologado

As etapas 1 a 8 com o esperado, e as seguintes que a empresa usa, em cada autorizador dela. Falta então o que homologação não mostra: em produção, o servidor, o credenciamento e as datas de algumas regras são outros. A primeira emissão real pede alguém acompanhando.
