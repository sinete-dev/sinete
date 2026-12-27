# Trocar o regime da virada

Em janeiro e fevereiro de 2027, a nota destaca a CBS e o IBS de 2027, como pede o comunicado conjunto do Comitê Gestor do IBS e da Receita Federal de 23/12/2026, e o sinete não soma os dois no total. Pela [NT 2025.002 v1.62](https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=jSbrC2dPO8M=), de 24/12/2026, a nota emitida até 28/02/2027 passa com as alíquotas de 2026 ou de 2027, e nenhuma rejeição da tabela abaixo deveria aparecer. Esta página é para o caso de a SEFAZ responder outra coisa. A troca é uma opção da montagem, `regimeDaVirada`, e **não precisa de versão nova do pacote**. O que cada regime faz está em [Janeiro e fevereiro de 2027](ibs-cbs.md#janeiro-e-fevereiro-de-2027).

A rejeição diz o que a SEFAZ aceita, não qual tributo é devido. O `'2027'` cobra do cliente CBS e IBS que, pelo comunicado, não têm incidência nem recolhimento até 28/02/2027, e a NT v1.62 diz que não devem ser cobrados nem repassados. Decida com a contabilidade antes de ligá-lo.

## O que a rejeição quer dizer

| Regime em uso | Rejeição | O que a SEFAZ está exigindo | Mude para |
|---|---|---|---|
| `'2027-sem-soma'` (padrão) | 1105 | IBS e CBS somados no `vItem` | `'2027'` |
| `'2027'` | 1105 | IBS e CBS fora do `vItem` | `'2027-sem-soma'` |
| `'2027-sem-soma'` ou `'2027'` | 1037 | a CBS de 2026: 0,9% | `'misto'` |
| `'2027-sem-soma'`, `'2027'` ou `'misto'` | 1026 ou 1036 | o IBS de 2026: 0,1% da UF e 0% do município | `'2026'` |
| `'2026'` | 1026 ou 1036 | o IBS de 2027: 0,05% da UF e 0,05% do município | `'2027-sem-soma'` |
| `'misto'` | 1037 | a CBS de 2027: 10,4% | `'2027-sem-soma'` |

- **1105** é o total do item (VB01-10 e VB01-20, NT 2026.008 v1.02). A regra ainda não tem data para começar. O texto dela manda somar IBS e CBS em 2027 e só abre exceção para 2025 e 2026. Se a SEFAZ a ligar sem mudar o texto, a nota do padrão é recusada, e a 1105 é o sinal de que ela passou a exigir a soma.
- **1026** é a alíquota do IBS da UF (UB18-10), **1036** a do município (UB37-10) e **1037** a da CBS (UB56-20), na NT 2025.002 v1.62.
- **A partir de 01/03/2027, a NT só aceita as alíquotas de 2027.** A operação de janeiro ou fevereiro emitida em março no `'2026'` ou no `'misto'` pode voltar com elas.
- **A SEFAZ pode devolver só a primeira.** Depois da troca, a nota pode voltar com outra rejeição da tabela.
- **Se o regime novo for recusado e o anterior também,** pare, confira os avisos da SEFAZ e o `cClassTrib` da nota, e não fique alternando.
- **Antes de enviar,** `virada.recusasPelaNt`, no resultado de `montarNfe`, lista as rejeições de alíquota que o texto da NT prevê para a nota, e o emissor as escreve no log. A 1105 não entra na lista, e nenhuma mudança que a SEFAZ faça sem nota técnica também.

## Venda a governo

- **O `gCompraGov.pRedutor` acompanha a CBS:** `'39.7'` no `'2027-sem-soma'` e no `'2027'`, `'0'` no `'2026'` e no `'misto'`. No item com `classificacao`, o valor do outro grupo é recusado na montagem com `ibscbs_redutor_divergente`. Com grupo pronto ou calculadora própria, o sinete não confere.
- **No `'2027-sem-soma'`, o preço contratado não muda.** No `'2027'`, o órgão paga também o IBS e a CBS, já com o redutor.
- **Até 28/02/2027, os quatro regimes passam pela NT v1.62,** também na venda à União (`tpEnteGov` 1). A soma do IBS na alíquota da CBS da União só começa na emissão de 01/03/2027.
- **Com `tpEnteGov` de 1 a 4** (União, Estado, Distrito Federal e Município), a NT não aplica a 1026 nem a 1036. Se a 1037 vier no `'2026'` ou no `'misto'`, mude para o `'2027-sem-soma'` e troque o `pRedutor`. Se vier no `'2027-sem-soma'`, faça o contrário, com o `'misto'` e o `pRedutor` `'0'`.

O grupo está explicado em [Venda a governo](ibs-cbs.md#venda-a-governo).

## Onde mudar

O regime é do emissor, em `montagem`. Leia-o da sua configuração, para trocar sem publicar o sistema de novo:

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';
import type { MontarNfeOpcoes } from 'sinete/nfe';

// '2027-sem-soma', '2027', '2026' ou 'misto'
const regimeDaVirada = (process.env.REGIME_DA_VIRADA ?? '2027-sem-soma') as NonNullable<MontarNfeOpcoes['regimeDaVirada']>;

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
- **Valor inválido lança erro** na emissão. Sem a opção, vale o `'2027-sem-soma'`.

Experimente numa nota antes de mudar todas. A opção da nota passa por cima da do emissor:

```ts
const d = await nfe.emitir('pedido-1', { nfe: dados, montagem: { regimeDaVirada: '2027' } });
```

Para ensaiar o seu código sem a SEFAZ, faça o simulador recusar com o código que quiser:

```ts
import { criarSefazSim, REGRAS_PADRAO } from '@sinete/sefaz-sim';
import { relogioManual } from 'sinete/core';

let recusa: string | undefined = '1105';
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

O simulador não confere alíquota nem a soma do item: sem essa regra, ele autoriza nos quatro regimes.

A produção pode exigir uma coisa e a homologação outra. O que vale para as suas vendas é a resposta da produção.

## As notas que já tinham saído

| Situação | O que fazer |
|---|---|
| `recusado` | o número está livre. Emita de novo com a mesma `ref` e o mesmo número, já no regime novo |
| `pendente` com 1026, 1036, 1037 ou 1105 | houve um envio sem resposta antes, e o número fica preso. O XML gravado não muda: `emitir` ignora o regime novo e avisa em `entradaIgnorada`. Siga [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação) |
| NFC-e off-line já impressa | a transmissão recusada fica `pendente`, pelo mesmo motivo. **Se a SEFAZ passou a recusar o regime, troque-o antes de vender off-line** |
| `autorizado` | não muda. Veja abaixo se o regime estava errado |

## O pagamento muda junto

No `'2027'`, IBS e CBS somam no total. Na alíquota geral, o cliente paga 10,5% a mais, e o caixa precisa cobrar o `vNFTot`. Na NFC-e, o sinete confere isso na montagem, antes do envio:

| O que acontece | Ocorrência no sinete | Rejeição que ela evita |
|---|---|---|
| pagamento abaixo do total novo | `pagamento_invalido` | 865 (YA03-10) |
| `vTroco` calculado pelo preço sem os tributos | `valor_divergente` | 869 (YA09-10) |
| pagamento acima do total e sem `vTroco` | nenhuma: o sinete preenche o troco | 866 (YA03-20) |

- **865, 866 ou 869 vindas da SEFAZ não pedem troca de regime.** Elas comparam o pagamento e o troco com o `vNFTot` da própria nota, sem refazer a soma. Se aparecerem, o XML foi montado ou alterado fora do sinete.
- **Na NF-e modelo 55,** a 865 ainda é implementação futura na NT. Acerte o `vPag` mesmo assim, ou use `pagamentoIgualTotal: true` quando o pagamento for um só.
- **No caminho de volta,** do `'2027'` para qualquer um dos outros, o total cai. Ajuste o preço cobrado no mesmo momento.

## Nota autorizada que cobrou IBS e CBS indevidos

A nota saiu no `'2027'`, o cliente pagou IBS e CBS por fora, e a contabilidade conclui que eles não eram devidos. A autorização não diz que o tributo é devido.

1. **Mude o regime primeiro,** para não emitir mais notas assim.
2. **Separe as notas.** Procure entre as emitidas desde 01/01/2027. Entra na lista a nota que cumpre as três condições:
   - **O fato gerador é de 01/01 a 28/02/2027.** Vale a data da operação, e não a da emissão: a nota de fevereiro emitida em março entra, e a emitida em fevereiro para uma entrega em março fica de fora.
   - **IBS e CBS estão no total:** o `vNFTot` é maior que o `vNF`, e a diferença é a soma do `vIBS` e do `vCBS` dos itens. No combustível monofásico, os valores são o `vTotIBSMonoItem` e o `vTotCBSMonoItem`. Se a nota traz Imposto Seletivo, desconte o `vIS`, que soma em qualquer regime. A alíquota sozinha não basta, porque a CBS de 10,4% também sai no `'2027-sem-soma'`. O `virada.regime` guardado com a nota ajuda, mas diz o regime escolhido, e não o que cada nota somou.
   - **Ela não é devolução nem retorno por recusa com `origemIbsCbs`.** Essa segue a nota de origem, e é a origem que se corrige. O complemento, a nota de multa e juros e a de redução de valores que repetem uma origem do `'2027'` somam os tributos neles mesmos: entram na lista e se resolvem junto com a nota de origem.
3. **Dentro do prazo de cancelamento, e sem circulação da mercadoria,** cancele, emita outra nota com outro número no regime certo e devolva a diferença ao cliente. **O prazo geral é de 24 horas na NF-e e de 30 minutos na NFC-e,** e a UF pode ter outro. Fora dele, a SEFAZ responde 501. Veja [Cancelar](cancelamento.md).
4. **Fora do prazo, leve à contabilidade.** Não achamos orientação oficial sobre a nota que cobrou IBS e CBS antes da data (conferido em 24/12/2026). A carta de correção não serve, porque não pode mudar valor de imposto. A NT prevê a nota de crédito 04 (redução de valores ou quantidades), que o sinete monta, mas nenhuma fonte que lemos diz que ela é o caminho aqui.
5. **Se a mercadoria voltar,** a devolução leva as alíquotas e o total da nota de origem, e não os do regime novo: `origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027' }`, com a chave dela em `referenciadas: [{ refNFe: chave }]`. Assim, o valor devolvido é o cobrado.

**A nota autorizada com a CBS de 0,9%,** nos regimes `'2026'` e `'misto'`, não cobrou nada a mais, mas destacou uma alíquota diferente da que o comunicado pede. Mude o regime e pergunte à contabilidade se as que já saíram precisam de correção.

## Veja também

- [Informar o IBS e a CBS](ibs-cbs.md).
- [Retomar documentos pendentes](retomada.md).
- [Emitir NFC-e](nfce.md).
