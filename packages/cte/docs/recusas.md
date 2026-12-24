# Como tratar entrada errada e recusa da SEFAZ

Um CT-e pode parar em dois lugares. A montagem acusa o que está errado na entrada, antes de assinar. A SEFAZ recusa o que só ela sabe conferir. Nos dois casos o sinete devolve um valor, e não uma exceção. O programa desta página é `recusas.ts`.

## 1. Mostre as ocorrências da montagem

```ts exemplos/recusas.ts
import type { DadosCte } from '@sinete/cte';
import { assinarCte, montarCte, rotuloDoCaminho } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, certificadoDe, cliente, opcoes } = await prepararSimulador();

const incompleto: DadosCte = { ...dados, CFOP: 'FRETE', carga: { ...dados.carga, quantidades: [] } };
const montagem = await montarCte(incompleto, opcoes);
if (!montagem.ok) {
  for (const o of montagem.ocorrencias) console.log(`${o.caminho} | ${rotuloDoCaminho(o.caminho)} | ${o.mensagem}`);
}
```

Todas as ocorrências vêm de uma vez. Cada uma tem:

- **`caminho`**: o campo na sua entrada (`carga.quantidades`), para marcar no formulário;
- **`mensagem`**: o que está errado. Quando a regra é da SEFAZ, termina com a regra do Manual de Orientação do Contribuinte (MOC) e o código que ela devolveria;
- **`code`**: um código estável, para o seu programa decidir. Não decida pelo texto da mensagem;
- **`origem`**: `entrada` quando quem preenche corrige, e outro valor quando o problema não está no que a pessoa digitou.

`rotuloDoCaminho` dá o nome em português, para mostrar a quem preenche. Num grupo, como `carga.quantidades`, ele dá o nome da seção (`Carga`), e a mensagem diz o que falta nela.

## 2. Trate a recusa

```ts exemplos/recusas.ts
const correta = await montarCte(dados, opcoes);
if (!correta.ok) throw new Error(JSON.stringify(correta.ocorrencias));

// Assinado, por engano, com o certificado de outra empresa.
const outraEmpresa = await certificadoDe('11444777000161');
const r = await cliente.autorizar(await assinarCte(correta.valor, outraEmpresa.assinador));
if (r.tipo === 'recusado') {
  console.log(r.cStat, r.xMotivo);
  console.log('como corrigir:', r.dica?.comoCorrigir);
}
```

`cStat` é o código da SEFAZ e `xMotivo`, a mensagem dela. `dica` traz a causa provável (`causaProvavel`), a correção (`comoCorrigir`) e, em alguns códigos, uma `orientacao` sem termo técnico, para mostrar ao usuário. Nem todo código tem dica: trate o `undefined`.

## 3. Corrija e envie de novo

```ts exemplos/recusas.ts
const denovo = await cliente.autorizar(await assinarCte(correta.valor, assinador));
console.log('com o certificado certo:', denovo.tipo, denovo.cStat);
```

O CT-e recusado no primeiro envio não existe na SEFAZ, e o número dele continua livre. Aqui bastou assinar de novo, porque o erro era do certificado. Quando o erro está num campo, corrija a entrada, monte e assine outra vez, com o mesmo `nCT`.

Há três exceções:

- **Os mesmos bytes já tinham saído, sem resposta.** A recusa pode não provar que o CT-e não existe: ele pode ter sido autorizado da outra vez. [Consulte a chave](sem-resposta.md). Se ela não consta, isso também não prova: [não emita outro](sem-resposta.md#se-a-dúvida-não-acaba).
- **204, 205, 218, 539 e 570** falam de um CT-e que já existe, e o **999** pode vir depois da autorização. [Consulte antes de qualquer coisa](sem-resposta.md).
- **108 e 109** dizem que o serviço está parado. A nova emissão pode sair pela contingência, que não reaproveita o número de um CT-e já enviado como normal. Por isso, [use outro `nCT`](contingencia.md).

## O que o programa escreve

```text saída de recusas.ts
CFOP | CFOP | FRETE não é CFOP de transporte aceito no CT-e (G049, rejeição 676)
carga.quantidades | Carga | informe ao menos uma quantidade da carga
213 Rejeição: CNPJ-Base do Emitente difere do CNPJ-Base do Certificado Digital
como corrigir: Assine com o certificado da matriz ou de uma filial do emitente.
com o certificado certo: autorizado 100
```

## Armadilhas

- **Reenviar o mesmo CT-e recusado.** A recusa se repete, e depois de 30 iguais a SEFAZ pode bloquear a empresa por uma hora com o código 678 (MOC, Visão Geral, item 8.2).
- **Tratar a falha de rede como recusa.** A recusa é a resposta da SEFAZ. Sem resposta, ninguém sabe se o CT-e foi autorizado.

## Veja também

- [Resolver um envio sem resposta](sem-resposta.md).
- [Roteiro de homologação](homologacao.md), com os códigos que o simulador não produz.
