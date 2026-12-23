# Como registrar a entrega

O comprovante de entrega é um evento do emitente que prova à SEFAZ que a carga chegou. Vale para o CT-e do modelo 57 já autorizado. O programa desta página é `comprovante-entrega.ts`.

```ts exemplos/comprovante-entrega.ts
import { hashDaEntrega } from '@sinete/cte';
import { chaveDaNfe, dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();
const { chave, nProt } = await autorizar(dados);
relogio.avancar(48 * 3_600_000); // dois dias depois, a carga chega

const imagem = new Uint8Array([1, 2, 3]); // no lugar da foto ou do canhoto digitalizado
const entrega = await cliente.comprovanteEntrega({
  chave,
  nProt,
  nSeqEvento: 1,
  dhEntrega: '2026-12-25T09:30:00-04:00',
  nDoc: '12345', // o documento de quem recebeu
  xNome: 'RECEBEDOR SINTETICO',
  hashEntrega: await hashDaEntrega(chave, imagem),
  dhHashEntrega: '2026-12-25T09:35:00-04:00',
  chNFe: [chaveDaNfe(1), chaveDaNfe(2)],
});
console.log('comprovante:', entrega.cStat);
if (entrega.tipo !== 'autorizado') throw new Error(entrega.cStat);
```

- **`dhEntrega` e `dhHashEntrega`** levam o fuso. Ficam entre a emissão do CT-e e o momento do envio.
- **`nDoc` e `xNome`** são o documento e o nome de quem recebeu.
- **`hashEntrega`** identifica a imagem da entrega (foto, canhoto ou assinatura na tela). `hashDaEntrega` o calcula da chave e dos bytes da imagem. A SEFAZ não confere o valor nem recebe a imagem: guarde-a você.
- **`chNFe`** traz as NF-e entregues. É obrigatório no serviço normal que relaciona NF-e, e vedado nos outros tipos de serviço.
- **`latitude` e `longitude`** são opcionais, em graus decimais com seis casas, como `'-15.601411'`.

O `procEventoCTe`, em `entrega.valor`, é o documento a guardar.

## Trocar ou desfazer

Só um comprovante vale por vez. Para corrigir, cancele o que está registrado, pelo protocolo dele, e envie outro com o `nSeqEvento` seguinte. O cancelamento tem a sua própria contagem: o segundo do mesmo CT-e também leva `2`. Se o segundo repetir o `1`, ele volta com 631, de duplicidade, e o comprovante continua valendo. Enquanto ele valer, a SEFAZ recusa cancelar o CT-e (862):

```ts exemplos/comprovante-entrega.ts
const cancelar = () => cliente.cancelar({ chave, nProt, xJust: 'Carga devolvida pelo destinatario' });
console.log('cancelar o CT-e:', (await cancelar()).cStat);

const nProtCE = String(entrega.valor.nProt);
const desfeito = await cliente.cancelarComprovanteEntrega({ chave, nProt, nProtCE, nSeqEvento: 1 });
console.log('cancelar o comprovante:', desfeito.cStat);
console.log('cancelar o CT-e:', (await cancelar()).cStat);
```

```text saída de comprovante-entrega.ts
comprovante: 135
cancelar o CT-e: 862
cancelar o comprovante: 135
cancelar o CT-e: 135
```

## Quando a entrega falha

Registre o insucesso com `cliente.insucessoEntrega`. O programa é `insucesso-entrega.ts`:

```ts exemplos/insucesso-entrega.ts
import { hashDaEntrega } from '@sinete/cte';
import { chaveDaNfe, dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, cliente, relogio } = await prepararSimulador();
const { chave, nProt } = await autorizar(dados);
relogio.avancar(48 * 3_600_000);

const imagem = new Uint8Array([1, 2, 3]); // a foto do portão fechado, por exemplo
const insucesso = await cliente.insucessoEntrega({
  chave,
  nProt,
  nSeqEvento: 1,
  dhTentativaEntrega: '2026-12-25T09:30:00-04:00',
  nTentativa: 1,
  tpMotivo: '4',
  xJustMotivo: 'Recebimento fechado no feriado',
  hashTentativaEntrega: await hashDaEntrega(chave, imagem),
  dhHashTentativaEntrega: '2026-12-25T09:35:00-04:00',
  chNFe: [chaveDaNfe(1), chaveDaNfe(2)],
});
console.log('insucesso:', insucesso.cStat);
if (insucesso.tipo !== 'autorizado') throw new Error(insucesso.cStat);

const nProtIE = String(insucesso.valor.nProt);
const desfeito = await cliente.cancelarInsucessoEntrega({ chave, nProt, nProtIE, nSeqEvento: 1 });
console.log('cancelar o insucesso:', desfeito.cStat);
```

```text saída de insucesso-entrega.ts
insucesso: 135
cancelar o insucesso: 135
```

- **`tpMotivo`**: `'1'` recebedor não encontrado, `'2'` recusa, `'3'` endereço inexistente ou `'4'` outros. No `'4'`, `xJustMotivo` é obrigatório, com 15 caracteres ou mais.
- **`nTentativa`** é o número da tentativa, e é opcional.
- **`chNFe`** segue a regra do comprovante. `nDoc` e `xNome` não existem aqui, porque ninguém recebeu.
- **A imagem** é opcional, e os nomes são outros: `hashTentativaEntrega` e `dhHashTentativaEntrega`. Sem conferência de tipos, `hashEntrega` é ignorado sem aviso, e o evento é registrado sem o hash.

Só um insucesso vale por vez (920). Antes de registrar o da tentativa seguinte, cancele o anterior com `cancelarInsucessoEntrega`, pelo protocolo dele em `nProtIE`, e use o `nSeqEvento` seguinte. Como no comprovante, os cancelamentos têm a sua própria contagem.

## Sem resposta

Se a conexão cair, o evento pode ter sido registrado. Não mande outro com o número seguinte. Pergunte à SEFAZ com `recuperarEventoRegistrado(cliente, chave, { tpEvento: '110180', nSeqEvento: 1 })`, de `@sinete/cte`. O `tpEvento` do insucesso é `'110190'`. O do cancelamento do comprovante é `'110181'`, e o do cancelamento do insucesso, `'110191'`.

- **`registrado: true`**: `evento` traz o `procEventoCTe` a guardar e o `nProt`, que o cancelamento pede. Confira nele que o conteúdo é o que você enviou.
- **`registrado: false`**: a consulta não mostrou o evento, ou não decidiu. Envie de novo com o mesmo `nSeqEvento`. A SEFAZ não registra dois.

## Veja também

- [Cancelar um CT-e](cancelamento.md).
- [Resolver um envio sem resposta](sem-resposta.md).
