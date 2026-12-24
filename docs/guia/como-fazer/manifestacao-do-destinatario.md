# Como registrar a manifestação do destinatário na NF-e

O destinatário de uma Nota Fiscal Eletrônica (NF-e) diz à Secretaria da Fazenda (SEFAZ) se reconhece a operação por meio de um evento, registrado no Ambiente Nacional. São quatro tipos: a ciência, que só diz que o destinatário viu a nota, e três conclusivos, a confirmação da operação, o desconhecimento da operação e a operação não realizada.

## Enviar

Crie o cliente com o certificado e o CNPJ do destinatário. A manifestação está no `sinete/nfe`, porque quem a faz não é o emissor da nota.

```ts
const r = await cliente.manifestar({ chave, tipo: 'confirmacao' });
if (r.tipo === 'autorizado') await guardarEvento(chave, r.valor);
else console.log(r.cStat, r.xMotivo);
```

- **Tipos.** `ciencia`, `confirmacao`, `desconhecimento` e `nao-realizada`. O último exige `xJust`, de 15 a 255 caracteres.
- **Ciência.** É opcional e não encerra a obrigação de manifestar. Não cabe depois de uma manifestação conclusiva: a SEFAZ recusa com 655.
- **Efeito no emitente.** Enquanto a manifestação mais recente for a confirmação, o cancelamento da nota pelo emitente volta com 221.

## Prazos

| Evento | Prazo | Fonte |
| --- | --- | --- |
| Ciência | 10 dias da autorização da nota | Ajuste SINIEF 7/05, cláusula décima quinta-C, § 4º |
| Primeira manifestação conclusiva | 90 dias da autorização da nota, fora os casos do Anexo II do Ajuste | mesma cláusula, caput e § 1º |
| Mudança da manifestação | 30 dias da primeira manifestação | mesma cláusula, § 3º |

Fora do prazo, a SEFAZ recusa com 596 (NT 2020.001 v1.60, regra H03). A NT não diz se essa regra confere também os 30 dias da mudança. O sinete não calcula os prazos.

## Mudar a manifestação

Cada manifestação conclusiva pode ser registrada até duas vezes por nota, e vale o registro mais recente (Ajuste SINIEF 7/05, cláusula décima quinta-C, § 2º). O `nSeqEvento` conta os registros **de cada tipo**, não as mudanças da nota:

```ts
await cliente.manifestar({ chave, tipo: 'confirmacao' });
// Primeiro desconhecimento desta nota: a sequência dele é 1.
await cliente.manifestar({ chave, tipo: 'desconhecimento' });
// Segunda confirmação: a sequência é 2.
await cliente.manifestar({ chave, tipo: 'confirmacao', nSeqEvento: 2 });
```

Sem `nSeqEvento`, vale 1. O sinete lança `ErroDeConfiguracao` antes do envio se o valor não for 1 ou 2, e também se for 2 na ciência. Guarde quais tipos e sequências já foram registrados em cada nota: a consulta da chave não devolve as manifestações (MOC 7.0, Visão Geral, leiaute `retConsSitNFe`).

## Quando o pedido fica sem resposta

Repita com o mesmo tipo e a **mesma** sequência. Se o primeiro pedido chegou, a SEFAZ responde 573 (duplicidade de evento), que aqui quer dizer que essa sequência já está registrada.

Não suba para 2 por causa de um 573. O segundo registro do tipo seria gasto com uma repetição, e não sobraria outro para uma mudança de verdade.

## Veja também

- [Cancelamento](cancelamento.md).
- Referência: [`@sinete/nfe`](../referencia/nfe.md).
