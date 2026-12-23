# Como emitir um CT-e rodoviário

O caminho inteiro de um CT-e: montar, assinar, gravar, autorizar, guardar e imprimir o DACTE, o Documento Auxiliar do CT-e que acompanha a carga. Antes, [prepare o projeto](preparar.md). O programa desta página é `emitir.ts`.

## 1. Monte

```ts exemplos/emitir.ts
import { writeFile } from 'node:fs/promises';
import { assinarCte, montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const montagem = await montarCte(dados, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const { chave } = montagem.valor;
console.log('chave:', chave.length, 'dígitos, modelo', chave.slice(20, 22));
```

`montarCte` confere a entrada, calcula o que o leiaute permite calcular (o total da prestação, o valor do ICMS, o dígito da chave) e devolve o XML pronto para assinar. A chave de acesso tem 44 dígitos, e os dois do modelo ficam nas posições 21 e 22: `57` no CT-e e `67` no CT-e OS.

Se houver problema na entrada, `ok` é `false` e nada é lançado. Veja [como tratar as ocorrências](recusas.md).

## 2. Assine e grave antes de enviar

```ts exemplos/emitir.ts
const assinado = await assinarCte(montagem.valor, assinador);
await writeFile('cte-10.xml', assinado);
```

`assinarCte` põe o QR Code e a assinatura. **A partir daqui o texto não muda mais**: nada de formatar, reabrir e salvar por outra biblioteca, ou trocar um campo. Qualquer alteração invalida a assinatura.

Grave esses bytes antes de enviar, no banco da sua aplicação. Se a resposta se perder, são eles que você vai [consultar e reenviar](sem-resposta.md). Montar outro CT-e para o mesmo número cria um segundo documento.

## 3. Autorize e guarde o `cteProc`

```ts exemplos/emitir.ts
const r = await cliente.autorizar(assinado);
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
const { nProt, cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.tipo, r.cStat, nProt);
console.log('o cteProc tem os bytes assinados:', cteProc.includes(assinado));
await writeFile('cte-10-proc.xml', cteProc);
```

A autorização é síncrona: um CT-e por chamada, com a resposta na mesma conexão. `r.tipo` diz o que aconteceu:

| `tipo` | O que significa | O que fazer |
|---|---|---|
| `autorizado` | `cStat` 100, ou 150 no CT-e off-line transmitido fora do prazo | guarde o `cteProc` |
| `recusado` | a SEFAZ recusou, com `cStat` e `xMotivo` | [corrija e emita de novo](recusas.md) |

O envio que fica sem resposta lança um erro, em vez de devolver um `tipo`. [Ele pode ter chegado](sem-resposta.md).

O `cteProc` só falta quando o protocolo da SEFAZ não traz o resumo do conteúdo (`digVal`). Aí, use [`resolverEnvioSemResposta`](sem-resposta.md) com os bytes gravados, e não monte outro CT-e.

O `cteProc` é o documento fiscal: o CT-e assinado, byte a byte, com o protocolo de autorização. É ele que você guarda, entrega ao tomador e usa para o DACTE.

## 4. Imprima o DACTE

```ts exemplos/emitir.ts
const pdf = gerarPdf(dacte(cteProc));
await writeFile('dacte-10.pdf', pdf);
console.log('DACTE:', new TextDecoder().decode(pdf.slice(0, 4)));
```

`dacte` parte só do `cteProc`, então serve também para reimprimir um CT-e antigo, com o arquivo guardado. Se ele foi cancelado depois, passe o evento, como em [cancelar](cancelamento.md): o `cteProc` não sabe do cancelamento, e sem isso o DACTE sai como válido. Ele desenha o documento, e `gerarPdf` devolve os bytes do PDF. `gerarSvg` e `gerarHtml`, do mesmo módulo, dão os outros formatos. Em homologação, o DACTE sai com a marca de sem valor fiscal.

## O que o programa escreve

```text saída de emitir.ts
chave: 44 dígitos, modelo 57
autorizado 100 151260000000001
o cteProc tem os bytes assinados: true
DACTE: %PDF
```

## Armadilhas

- **Número repetido.** O sinete não controla a numeração. Reserve o `nCT` na mesma transação que grava os bytes assinados.
- **Nome dos participantes em homologação.** A SEFAZ exige um texto fixo no lugar da razão social do remetente, do destinatário, do expedidor e do recebedor, e o montador faz a troca sozinho. Por isso o DACTE de teste não mostra os nomes que você informou. No CT-e OS não há essa exigência, e o nome do tomador fica.
- **Transportador autônomo.** O emitente pode ser pessoa física, com `CPF` no lugar do `CNPJ` e série de 920 a 969.
- **Subcontratação e redespacho.** Informe `tpServ` (`1` subcontratação, `2` redespacho) e os CT-e de quem contratou em `transportesAnteriores`. O tomador tem de ser esse transportador, com o mesmo CNPJ-base (recusa 745).

## Veja também

- [Resolver um envio sem resposta](sem-resposta.md).
- [Informar IBS e CBS](ibs-cbs.md).
