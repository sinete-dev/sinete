# Como migrar de outra biblioteca

Para quem já emite CT-e por outra biblioteca, ou por um sistema que usa o ACBr, e vai passar a usar o `@sinete/cte`. O leiaute e as regras são os mesmos. Muda quem calcula, quem guarda e o que acontece quando a SEFAZ não responde.

## O que muda de conceito

| Em muitos sistemas | No sinete |
|---|---|
| A entrada é um arquivo, como o INI da [ACBrLibCTe](https://acbr.sourceforge.io/ACBrLib/MetodosCTe.html), ou um componente que se preenche | A entrada é [um objeto TypeScript](preparar.md#2-os-dados-de-exemplo). Os campos têm o nome do leiaute, e os grupos, nome em português |
| O documento fica carregado no componente, e os métodos agem sobre ele | Não há documento carregado. Cada função recebe a entrada ou o XML e devolve o resultado |
| Montar, assinar, validar e enviar são chamadas que você ordena | `montarCte` já valida e devolve [todos os problemas de uma vez](recusas.md). `assinarCte` põe o QR Code e assina |
| Os cálculos são todos seus | A base e a alíquota são suas. O valor do ICMS, o total da prestação e os valores do IBS e da CBS saem delas quando você não os informa |
| A biblioteca grava os XML em pastas configuradas | O pacote não escolhe onde gravar. Você guarda o que ele devolve, ou entrega um [`store` ao emissor](sem-resposta.md#com-o-emissor) |
| A rejeição chega como erro ou como texto de retorno | [A rejeição é um resultado](recusas.md), com `cStat`, `xMotivo` e, nos códigos mais comuns, uma dica. Exceção é para o pedido que não teve resposta, a configuração errada e, no emissor, a entrada inválida |
| O certificado vem do repositório do Windows ou de um arquivo | O emissor recebe o conteúdo do PFX e a senha. Para cartão ou token, veja [certificado A3](../../../docs/guia/como-fazer/certificado-a3.md) |
| A forma de emissão é uma configuração | A contingência vai [na entrada de cada CT-e](contingencia.md), sempre com número novo |

## O que não procurar

- **Inutilização de numeração e envio em lote.** O MOC 4.00 não tem nenhum dos dois serviços. O envio é de um CT-e por vez, com a resposta na mesma chamada.
- **CT-e de anulação e denegação.** Também saíram na versão 4.00. A correção de valor é por [substituição](complementar-e-substituir.md).
- **EPEC e FS-DA.** A NT 2026.004 os encerra, com regras próprias para MG, e o sinete não os monta. No lugar deles há a [off-line](contingencia.md).
- **Distribuição de DF-e, envio por e-mail e emissão da GTV-e.** Não fazem parte do pacote.

## O que mapear na entrada

Pegue um CT-e autorizado de cada tipo que a empresa emite, monte o mesmo pelo sinete em homologação e compare os dois XML campo a campo. As diferenças costumam estar nestes pontos:

- **Tomador.** `tomador.papel` diz quem paga pelo nome (`remetente`, `destinatario`), sem o código do leiaute. O `indIEToma` é obrigatório.
- **Valores.** Vão como texto, com ponto decimal: `'4250.50'`. Assim não há arredondamento de número binário.
- **Modal.** É o grupo que você informa: `rodoviario`, `aereo` e os outros. Só o complementar e o [CT-e OS](cte-os.md) têm o campo `modal`, que é `rodoviario` quando você não informa.
- **Tipo do CT-e.** Também sai da entrada: `complementados` faz um complementar e `substituicao`, uma substituição.
- **Data de emissão.** Vem do relógio da montagem, não de um campo.
- **IBS e CBS.** Se o sistema antigo não os informava, [comece por eles](ibs-cbs.md): a homologação já os exige do regime normal.

## A virada

Faça por emitente e série: numa série, só um sistema emite por vez. O jeito mais seguro é o sinete começar em uma série nova, com o sistema antigo parado de emitir na dele.

1. **Resolva o que ficou sem resposta** no sistema antigo, com o XML assinado dele. A SEFAZ pode ter autorizado sem ele saber.
2. **Continue a numeração.** Na mesma série, o primeiro número é o seguinte ao último que o sistema antigo usou, inclusive em CT-e sem resposta.
3. **Leve os documentos.** O `cteProc` e os eventos de cada CT-e continuam sendo os documentos fiscais. O sinete não os importa: guarde os arquivos como estão.
4. **Leve o sequencial das cartas de correção.** A próxima carta de um CT-e antigo usa o `nSeqEvento` seguinte ao já registrado e repete as correções das anteriores, que você tira dos eventos guardados.

O programa é `migracao.ts`. Nele, a SEFAZ autorizou o CT-e 10 do sistema antigo, que não ficou sabendo:

```ts exemplos/migracao.ts
import { assinarCte, montarCte, resolverEnvioSemResposta } from '@sinete/cte';
import { criarEmissorCte } from '@sinete/cte/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, autorizar, cliente, gerarPfx, opcoes, relogio } = await prepararSimulador();

// O sistema antigo: o CT-e 9 está autorizado, e o 10 ficou sem resposta. Dele só existe o XML assinado.
const antigo = await autorizar({ ...dados, nCT: 9 });
const xmlDoAntigo = await assinar(10);
await cliente.autorizar(xmlDoAntigo); // a SEFAZ autorizou, e o sistema antigo não soube

// 1. Antes da virada, decida o que ficou sem resposta, com o XML do sistema antigo.
const resolucao = await resolverEnvioSemResposta(cliente, xmlDoAntigo);
console.log('CT-e 10 do sistema antigo:', resolucao.acao);

// 2. Depois da virada, a numeração continua de onde parou.
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store: criarMemoriaStore({ relogio }), // em produção, um TransmissaoStore sobre o seu banco
  aoDecidir: () => {}, // em produção, guarde o CT-e aqui
});
console.log('número 10 de novo:', (await emissor.emitir('viagem-50', { ...dados, nCT: 10 })).tipo);
console.log('número 11:', (await emissor.emitir('viagem-51', { ...dados, nCT: 11 })).tipo);

// 3. O CT-e do sistema antigo se cancela pela chave.
const cancelamento = await emissor.cancelar({ chave: antigo.chave, xJust: 'Carga recusada antes da coleta' });
console.log('cancelar o CT-e 9:', cancelamento.tipo);
await emissor.fechar();

async function assinar(nCT: number): Promise<string> {
  const montagem = await montarCte({ ...dados, nCT }, opcoes);
  if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
  return assinarCte(montagem.valor, assinador);
}
```

```text saída de migracao.ts
CT-e 10 do sistema antigo: concluida
número 10 de novo: divergente
número 11: autorizado
cancelar o CT-e 9: registrado
```

- **`concluida`** quer dizer que a SEFAZ tem aquele CT-e. O `cteProc` está em `resolucao.resultado.valor`. As outras ações estão em [resolver um envio sem resposta](sem-resposta.md#com-o-cliente).
- **`divergente`** é o que acontece quando o número já foi usado: a SEFAZ responde 539, e o emissor não troca o número sozinho. Os bytes ficam no store, sob aquela `ref`. Confira qual CT-e está registrado, acerte a sua numeração e emita com outra `ref`.
- **O cancelamento** precisa só da chave. Sem o `nProt`, o emissor o busca na consulta. Carta de correção e DACTE também servem ao CT-e 4.00 que outro sistema emitiu.

## Veja também

- [Preparar o projeto](preparar.md), para rodar o primeiro CT-e.
- [Roteiro de homologação](homologacao.md), antes de emitir de verdade.
