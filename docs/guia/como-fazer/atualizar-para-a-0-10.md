# Atualizar da 0.9 para a 0.10

O que conferir no seu código ao passar do `sinete` 0.9.1 para o 0.10. A lista completa, com cada código de rejeição, está no [CHANGELOG](https://github.com/sinete-dev/sinete/blob/main/packages/sinete/CHANGELOG.md).

**Suba a faixa e os pacotes juntos.** Quem fixou `^0.9.1` não recebe a 0.10. Se você também importa `@sinete/*` direto, atualize todos na mesma instalação: com duas cópias do `@sinete/nfe`, a compilação falha.

**Atualize todos os processos que usam o mesmo store antes de voltar a emitir,** inclusive os de retomada. Um processo na 0.9.1 pode pegar a nota que o novo deixou `pendente`, tratar a resposta como `recusado` e apagar o XML, sem alerta. As tabelas são as mesmas, então nada impede as duas versões de rodarem juntas.

**Não volte para a 0.9.1 com notas pendentes no store.** O caminho seguro é resolver os pendentes na 0.10 antes. Se precisar voltar com algum, pare a emissão e a retomada e guarde uma cópia dos XML. Na 0.9.1, não religue a retomada nem chame `emitir` com essas `ref` enquanto elas estiverem no store, e não libere o número delas por um `recusado`: siga [o pendente que espera uma ação](retomada.md#o-pendente-que-espera-uma-ação).

## Antes de 01/01/2027

- **As alíquotas de janeiro e fevereiro mudaram.** O padrão segue a decisão do STF: CBS de 0,9% e IBS de 0,1%, sem somar no total. O texto publicado da NT ainda pede as de 2027, e a SEFAZ pode recusar. Deixe `regimeDaVirada` na sua configuração, para trocar sem publicar de novo. Veja [Trocar o regime da virada](trocar-regime-da-virada.md).
- **Venda a governo.** O `gCompraGov.pRedutor` de janeiro e fevereiro passa a `'0'` no regime padrão. O 39,7 é recusado na montagem. Veja [Venda a governo](ibs-cbs.md#venda-a-governo).
- **Devolução.** A partir de 01/01/2027, informe `origemIbsCbs`, com a data e o regime da nota de origem. Veja [Devolução e retorno](ibs-cbs.md#devolução-e-retorno-alíquotas-da-nota-de-origem).

## Antes de 01/03/2027

- **Simples Nacional sem o regime regular e MEI: não use `classificacao`.** Ela monta a tributação comum, e o comprador paga por ela, sem aviso. Informe o grupo pronto, ou nenhum no MEI. Veja [o que informar em cada caso](ibs-cbs.md#simples-nacional-quando-informar-o-grupo).
- **O caixa cobra o `vNFTot`.** IBS e CBS passam a somar no total. Na NFC-e, o pagamento e o troco são conferidos contra ele.
- **ICMS.** A nota sem `ibsCbsNaBaseDoIcms` traz o aviso `icms_sem_ibs_cbs`. A escolha é sua, com a contabilidade. Veja [IBS e CBS na base do ICMS](ibs-cbs.md#ibs-e-cbs-na-base-do-icms).

## Desfechos do emissor

- **Decida pelo `tipo`, nunca pelo `cStat`.** Só o `recusado` libera o número. Muitas respostas que saíam `recusado` agora saem `pendente`, porque a SEFAZ ainda pode ter ou autorizar a nota: o 999, a recusa na consulta do recibo e, no reenvio de uma nota sem resposta, toda recusa que não é do conteúdo.
- **Serviço parado (108 e 109) e consumo indevido (656) dependem do caso.** Na primeira resposta de uma emissão normal, continuam `recusado`: nada fica no store, a retomada não acha a nota, e você precisa emitir de novo. Saem `pendente` no reenvio de uma nota sem resposta, na consulta do recibo e no documento impresso antes da autorização, como a NFC-e off-line.
- **A exceção é o 206 da NF-e.** O desfecho é `recusado`, mas o número está inutilizado: emita com outro.
- **Cancelamento, carta de correção e encerramento também saem `pendente`** quando o evento pode estar registrado. A retomada não procura eventos: repita o pedido com os mesmos dados. Veja [Cancelar](cancelamento.md).
- **Agende a retomada,** se ainda não o fez. É ela que resolve a nota `pendente`. Veja [Retomar documentos pendentes](retomada.md).
- **`entradaIgnorada: true`** diz que o `emitir` usou o XML já gravado, e não a entrada que você passou.
- **Trate `reenvio-recusado` no `aoAlertar`.** O número preso fica mais comum depois de uma queda, e esse aviso pede uma pessoa. Na NFC-e, a contingência off-line automática evita parte dos casos. Veja [Emitir em contingência](contingencia.md).
- **Confira as recusas antigas.** Na 0.9.1, o emissor dizia `recusado` em casos que a SEFAZ podia ter registrado. Consulte a chave das notas recusadas com 999, das recusadas na consulta do recibo (106, 108, 109 e 656, por exemplo) e das recusadas no reenvio depois de um envio sem resposta. Faça o mesmo com cancelamento, carta de correção e encerramento recusados com 999, 573, 580 ou 631, e com o cancelamento de NFS-e recusado com E0840. O 217 (não consta) não prova que a nota não existe.

## O que pode deixar de compilar ou contar diferente

| Onde | Antes | Agora |
| --- | --- | --- |
| Contagem do `retomarPendentes` | `resolvida` incluía as recusadas | há `recusada` à parte, e `encerradas` traz a soma |
| `switch` exaustivo em `DesfechoRetomada` | sem `recusada` | acrescente o caso `recusada` |
| `NfeMontada.infNFe`, em `det[]` | `DFeReferenciado?.chaveAcesso` | `DFeReferenciado?.[0]?.chaveAcesso` |
| Grupo `IBSCBS` pronto com `gTransfCred` | `{ vIBS, vCBS }` | `{ competApur: '2026-12', vIBS, vCBS }` |
| `switch` exaustivo na união `Icms` | sem o caso novo | acrescente `grupo: 'previstoPagtoAntecip'` |
| `NfseGerada.nfse` e `NfseConsultada.nfse` | a forma do leiaute 1.01 | a união do 1.01 com o 1.02: teste a presença do campo |

## NFS-e no leiaute 1.02

O padrão continua o 1.01. Para ligar o 1.02, atualize primeiro o pacote em todos os processos que usam o mesmo store, inclusive os de retomada. Só depois, em outro deploy, passe `versaoLeiaute: '1.02'`. Um processo antigo poderia descartar uma nota que a Sefin aceitou.

## ICMS-ST do Simples Nacional

Vale para os CSOSN 201, 202, 203 e para o 900 com substituição tributária e sem ICMS próprio. Até a 0.9.1, quando faltava `st.vICMSDeducaoST`, a retenção calculada saía sem abater o ICMS da operação própria, maior do que o devido. Agora a montagem recusa com `campo_obrigatorio` até você informar a dedução ou a retenção.

```diff
 // 15,00 com MVA de 40% e alíquota de 18%: 21,00 × 18% = 3,78.
 icms: {
   CSOSN: '202',
   orig: '0',
-  st: { modBCST: '4', pMVAST: '40', pICMSST: '18' }, // vICMSST 3.78
+  // 15,00 × 18%, a alíquota da operação própria
+  st: { modBCST: '4', pMVAST: '40', pICMSST: '18', vICMSDeducaoST: '2.70' }, // vICMSST 1.08
 }
```

- **A dedução** é a alíquota interna ou interestadual sobre o valor da operação própria (Resolução CGSN 140/2018, art. 28, §§ 2º e 3º). O sinete não tem como saber qual alíquota vale para o produto. Sem nada a abater, informe `'0'`.
- **Se você já calcula a retenção,** informe `st.vICMSST`. Ela vai como veio, e só é recusada quando passa da retenção sem abatimento.
- **Na 0.9.1,** informe `st.vICMSDeducaoST`. O campo já existe e dá o mesmo resultado.

## Quando informar o `vBC`

**Nestes casos, sem o `vBC` informado, o valor sai errado.** A 0.10 não muda isso, a montagem não avisa, e não achamos regra da SEFAZ que confira a base. Vale também para a 0.9.1.

| Caso | O que informar | Sem informar |
| --- | --- | --- |
| Venda a consumidor final com IPI | `icms.vBC` com o IPI do item (LC 87/1996, art. 13, § 2º) | a base e o `vICMS` saem menores |
| Importação com II | `ipi.vBC` com o II e os encargos cambiais (Decreto 7.212/2010, art. 190, I, "a") | o `vIPI` e o `vNF` saem menores |
| Importação | `icms.vBC` com II, IPI, IOF, PIS e Cofins da importação, os outros tributos e despesas aduaneiras e o próprio ICMS (LC 87/1996, art. 13, V e § 1º) | a base e o `vICMS` saem menores |
| Partilha do ICMS (`ICMSPart`) com `pBCOp` menor que 100 | `icms.vBC` com o `pBCOp` aplicado ao valor da operação com o IPI, sem aplicar o `pRedBC` de novo (Convênio ICMS 51/00, cláusula segunda, § 1º) | sem `pRedBC`, o `vICMS` sai maior e o `vICMSST` calculado, menor. Com `pRedBC`, pode ser o contrário |

Num item de 15,00 com IPI de 1,50, vendido a consumidor final:

```diff
-icms: { CST: '00', orig: '0', pICMS: '18' } // vBC 15.00, vICMS 2.70
+icms: { CST: '00', orig: '0', pICMS: '18', vBC: '16.50' } // vICMS 2.97
```

- **Com `pRedBC`,** o `vBC` informado chega já reduzido: o sinete não o reduz de novo.
- **Quando IBS e CBS entram na base do ICMS,** some os dois no `vBC` que você informa. Com o `vBC` informado, `ibsCbsNaBaseDoIcms: true` não os acrescenta, e o aviso `icms_sem_ibs_cbs` não vem.
- **Item com Imposto Seletivo** também precisa do `vBC` informado. Veja [Informar o IBS e a CBS](ibs-cbs.md).
- **Na venda a contribuinte que vai revender ou industrializar,** o IPI fica fora da base, e o `vBC` pode ficar de fora da entrada.

## Depois da 0.10: a base com IPI e a da importação

A partir da versão seguinte à 0.10, sem o `vBC` informado:

- **Venda a consumidor final com IPI:** a base do ICMS próprio passa a somar o IPI do item, ou o devolvido (`impostoDevol`) na devolução, e o `vICMS` aumenta (LC 87/1996, art. 13, § 2º).
- **`vICMS` informado sem `vBC` nessa venda:** passa a ser recusado com `valor_divergente`, porque a conta agora usa a base com o IPI. Vale também para `vICMSOp`, `vFCP` e `vICMSST`. Informe o `vBC` ou corrija os valores.
- **Partilha do ICMS (`ICMSPart`), do faturamento direto de veículos:** a base do ICMS próprio passa a ser o `pBCOp` aplicado ao valor da operação com o IPI (Convênio ICMS 51/00, cláusula segunda, § 1º, e NT 2009/005). Com os percentuais do convênio e sem `pRedBC`, o `vICMS` diminui e o `vICMSST` calculado aumenta. O IPI entra também com destinatário contribuinte. O `vICMS` ou o `vICMSST` informado pela conta antiga, sem `vBC`, passa a ser recusado com `valor_divergente`. Quando o `pBCOp` menor que 100 vem com `pRedBC`, ou é zero ou maior que 100, a montagem pede o `icms.vBC` com `campo_obrigatorio`.
- **Importação (CFOP 3xxx) com ICMS ou IPI por alíquota:** a montagem recusa com `campo_obrigatorio` até você informar `icms.vBC` e, quando há II ou IOF, `ipi.vBC`.
- **Importação com ST por MVA:** pede também `icms.st.vBCST`, mesmo sem ICMS próprio (CST 30 e CSOSN 201, 202 e 203).
- **Devolução com ST por MVA:** o IPI devolvido (`impostoDevol`) entra no `vBCST`, como entrou na venda. O `vICMSST` e o `vNF` aumentam. Na devolução de nota emitida antes com outra base, informe o `st.vBCST` de origem. O `vICMSST` ou o `vFCPST` informado pela conta antiga, sem `vBCST`, passa a ser recusado com `valor_divergente`. No Simples sem `st.vICMSDeducaoST`, não há recusa: o `vICMSST` informado segue como veio, e é você quem precisa recalculá-lo.
- **Devolução de nota emitida antes desta mudança:** informe o `icms.vBC` da nota de origem. Sem ele, a devolução a consumidor final soma o IPI e estorna mais ICMS do que a venda destacou.

Quem já informa todas essas bases não precisa mudar nada.

## Veja também

- [Informar o IBS e a CBS](ibs-cbs.md).
- [Trocar o regime da virada](trocar-regime-da-virada.md).
