# Trocar o regime da virada

Em janeiro e fevereiro de 2027, a SEFAZ pode recusar a nota pela alíquota da CBS ou do IBS, ou aceitar a de um regime e, dias depois, passar a aceitar a de outro. A troca é uma opção da montagem, `regimeDaVirada`, e **não precisa de versão nova do pacote**. O que cada regime faz está em [Janeiro e fevereiro de 2027](ibs-cbs.md#janeiro-e-fevereiro-de-2027).

A rejeição diz qual alíquota a SEFAZ aceita, não qual tributo é devido. O `'2027'` cobra do cliente CBS e IBS que a decisão do STF na ADI 8.053 adiou para 01/03/2027. Decida com a contabilidade antes de ligá-lo.

## O que a rejeição quer dizer

| Regime em uso | Rejeição | O que a SEFAZ está exigindo | Mude para |
|---|---|---|---|
| `'2026'` (padrão) | 1026 ou 1036 | o IBS de 2027: 0,05% da UF e 0,05% do município | `'misto'` |
| `'misto'` | 1037 | a CBS de 2027: 10,4% | `'2027'` |
| `'2026'`, na [venda a governo](#venda-a-governo) | 1037, sem 1026 nem 1036 | a CBS de 2027 | `'2027'` |
| `'misto'` ou `'2027'` | 1026 ou 1036 | o IBS de 2026: 0,1% da UF e 0% do município | `'2026'` |
| `'2027'` | 1037 | a CBS de 2026: 0,9% | `'misto'` |

- **1026** é a alíquota do IBS da UF (UB18-10), **1036** a do município (UB37-10) e **1037** a da CBS (UB56-20), na NT 2025.002 v1.61.
- **A SEFAZ pode devolver só a primeira.** No `'2026'`, a 1026 não diz nada sobre a CBS. Pelo texto publicado da NT, o `'misto'` também é recusado, com 1037.
- **1037 no `'2026'`, sem 1026 nem 1036, fora da venda a governo,** não tem regime que resolva: a SEFAZ quer o IBS de 2026 com a CBS de 2027. O mesmo vale se o regime novo for recusado e o anterior também. Pare, confira os avisos da SEFAZ e o `cClassTrib` da nota, e não fique alternando.
- **Antes de enviar,** `virada.recusasPelaNt`, no resultado de `montarNfe`, lista as rejeições que o texto da NT prevê para a nota, e o emissor as escreve no log. A lista não conhece mudança que a SEFAZ faça sem nota técnica.

## Venda a governo

- **A 1037 vem sozinha, e o `'misto'` não ajuda.** Com `tpEnteGov` de 1 a 4 (União, Estado, Distrito Federal e Município), a NT não aplica a 1026 nem a 1036. Tanto o `'2026'` quanto o `'misto'` levam a CBS de 0,9% e caem na 1037.
- **O regime que o texto da NT aceita é o `'2027'`,** que cobra a CBS do órgão. Decida com a contabilidade antes, porque o preço contratado muda.
- **Mude também o `gCompraGov.pRedutor`:** `'0'` no `'2026'` e no `'misto'`, `'39.7'` no `'2027'`. No item com `classificacao`, o valor do outro regime é recusado na montagem com `ibscbs_redutor_divergente`. Com grupo pronto ou calculadora própria, o sinete não confere.
- **Com `tpEnteGov` 5 e 6** (consórcio público e Comitê Gestor), vale a tabela da venda comum, com o `pRedutor` acima.

O grupo está explicado em [Venda a governo](ibs-cbs.md#venda-a-governo).

## Onde mudar

O regime é do emissor, em `montagem`. Leia-o da sua configuração, para trocar sem publicar o sistema de novo:

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';
import type { MontarNfeOpcoes } from 'sinete/nfe';

// '2026', 'misto' ou '2027'
const regimeDaVirada = (process.env.REGIME_DA_VIRADA ?? '2026') as NonNullable<MontarNfeOpcoes['regimeDaVirada']>;

const nfe = await criarEmissorNfe({
  pfx,
  senha,
  ambiente: 'producao',
  store,
  aoDecidir,
  montagem: { regimeDaVirada },
});
```

- **O emissor guarda a opção quando é criado.** Depois de mudar a configuração, reinicie os processos, ou feche e recrie os emissores, inclusive os do [conjunto por emitente](varios-emitentes.md).
- **Quem monta fora do emissor muda também lá:** `montarNfe`, `calcular`, `validar`, a prévia do valor a cobrar e a calculadora própria.
- **Valor inválido lança erro** na emissão. Sem a opção, vale o `'2026'`.

Experimente numa nota antes de mudar todas. A opção da nota passa por cima da do emissor:

```ts
const d = await nfe.emitir('pedido-1', { nfe: dados, montagem: { regimeDaVirada: 'misto' } });
```

Para ensaiar o seu código sem a SEFAZ, faça o simulador recusar com o código que quiser:

```ts
import { criarSefazSim, REGRAS_PADRAO } from '@sinete/sefaz-sim';
import { relogioManual } from 'sinete/core';

let recusa: string | undefined = '1026';
const sim = criarSefazSim({
  relogio: relogioManual('2027-01-04T12:00:00-03:00'),
  regras: {
    ...REGRAS_PADRAO,
    autorizacao: [
      { id: 'ENSAIO', fonte: 'ensaio da troca de regime', conferir: () => (recusa ? { cStat: recusa } : undefined) },
      ...REGRAS_PADRAO.autorizacao,
    ],
  },
});
// Depois de trocar o regime, `recusa = undefined` volta a autorizar.
```

O simulador não confere alíquota: sem essa regra, ele autoriza nos três regimes.

A produção pode exigir uma coisa e a homologação outra. O que vale para as suas vendas é a resposta da produção.

## As notas que já tinham saído

| Situação | O que fazer |
|---|---|
| `recusado` | o número está livre. Emita de novo com a mesma `ref` e o mesmo número, já no regime novo |
| `pendente` com 1026, 1036 ou 1037 | houve um envio sem resposta antes, e o número fica preso. O XML gravado não muda: `emitir` ignora o regime novo e avisa em `entradaIgnorada`. Siga [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação) |
| NFC-e off-line já impressa | a transmissão recusada fica `pendente`, pelo mesmo motivo. **Se a SEFAZ passou a recusar o regime, troque-o antes de vender off-line** |
| `autorizado` | não muda. Veja abaixo se o regime estava errado |

## O pagamento muda junto

No `'2027'`, IBS e CBS somam no total. Na alíquota geral, o cliente paga 10,5% a mais, e o caixa precisa cobrar o `vNFTot`. Na NFC-e, o sinete confere isso na montagem, antes do envio:

| O que acontece | Ocorrência no sinete | Rejeição que ela evita |
|---|---|---|
| pagamento abaixo do total novo | `pagamento_invalido` | 865 (YA03-10) |
| `vTroco` calculado pelo preço sem os tributos | `valor_divergente` | 869 (YA09-10) |
| pagamento acima do total e sem `vTroco` | nenhuma: o sinete preenche o troco | 866 (YA03-20) |

- **865, 866 ou 869 vindas da SEFAZ não pedem troca de regime.** Elas comparam campos da própria nota. Se aparecerem, o XML foi montado ou alterado fora do sinete.
- **Na NF-e modelo 55,** a 865 ainda é implementação futura na NT. Acerte o `vPag` mesmo assim, ou use `pagamentoIgualTotal: true` quando o pagamento for um só.
- **No caminho de volta,** do `'2027'` para o `'2026'`, o total cai. Ajuste o preço cobrado no mesmo momento.

## Nota autorizada com CBS de 10,4% e regime errado

A nota saiu no `'2027'`, o cliente pagou IBS e CBS por fora, e a contabilidade conclui que o certo era o `'2026'` ou o `'misto'`. A autorização não diz que a alíquota é devida.

1. **Mude o regime primeiro,** para não emitir mais notas assim.
2. **Separe as notas.** Procure entre as emitidas desde 01/01/2027. Entra na lista a nota que cumpre as três condições:
   - **O fato gerador é de 01/01 a 28/02/2027.** Vale a data da operação, e não a da emissão: a nota de fevereiro emitida em março entra, e a emitida em fevereiro para uma entrega em março fica de fora.
   - **O XML traz a CBS de 2027:** `pCBS` de 10,40, `pCBS` de 10,50 na venda à União, ou o grupo `gCBSMonoAdRem` no combustível da monofasia. O `virada.regime` sozinho não basta, porque ele diz o regime escolhido, e não a alíquota de cada nota.
   - **Ela não é devolução nem retorno por recusa com `origemIbsCbs`.** Essa segue a nota de origem, e é a origem que se corrige. O complemento, a nota de multa e juros e a de redução de valores que repetem uma origem do `'2027'` levam a CBS de 10,4% neles mesmos: entram na lista e se resolvem junto com a nota de origem.
3. **Dentro do prazo de cancelamento, e sem circulação da mercadoria,** cancele, emita outra nota com outro número no regime certo e devolva a diferença ao cliente. **O prazo geral é de 24 horas na NF-e e de 30 minutos na NFC-e,** e a UF pode ter outro. Fora dele, a SEFAZ responde 501. Veja [Cancelar](cancelamento.md).
4. **Fora do prazo, leve à contabilidade.** Não achamos orientação oficial sobre a nota emitida com a CBS de 2027 antes da cobrança (conferido em 24/12/2026). A carta de correção não serve, porque não pode mudar valor de imposto. A NT prevê a nota de crédito 04 (redução de valores ou quantidades), que o sinete monta, mas nenhuma fonte que lemos diz que ela é o caminho aqui.
5. **Se a mercadoria voltar,** a devolução leva as alíquotas da nota de origem, e não as do regime novo: `origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027' }`, com a chave dela em `referenciadas: [{ refNFe: chave }]`. Assim, o valor devolvido é o cobrado.

No caso inverso, a nota autorizada com CBS de 0,9% quando o certo era 10,4%, valem os mesmos passos. Fora do prazo, o complemento do imposto também é decisão da contabilidade.

## Veja também

- [Informar o IBS e a CBS](ibs-cbs.md).
- [Retomar documentos pendentes](retomada.md).
- [Emitir NFC-e](nfce.md).
