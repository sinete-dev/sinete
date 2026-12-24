---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: depois de um envio sem resposta, só a recusa do conteúdo da nota libera o número.** Vale para NF-e, NFC-e, MDF-e e NFS-e. O envio ficava sem resposta, a consulta ainda não mostrava a nota, e o reenvio voltava com uma rejeição que podia não valer para o primeiro envio: destinatário bloqueado, nota referenciada cancelada, tabela que a SEFAZ trocou, código que o pacote não conhece. O emissor dizia `recusado`, apagava o XML e liberava o número, e a SEFAZ podia ter autorizado o primeiro envio. Agora o desfecho é `pendente`, com o código, e a retomada consulta de novo.

| O reenvio volta com | Exemplos | Desfecho |
| --- | --- | --- |
| Recusa do conteúdo, que compara só campos do próprio documento | 483 (desconto maior que o produto), 237 (CPF do destinatário inválido), E0431 (desconto maior que o serviço) | `recusado`, com o número livre |
| Qualquer outra | 305, 778, 225, 532, 1041, 673 no MDF-e, E0240 na NFS-e, código novo | `pendente`, com o XML guardado |

**Na primeira resposta ao envio nada muda:** toda rejeição que era `recusado` continua, com o número livre.

**206 da NF-e: `recusado`, mas o número não fica livre.** Ele está inutilizado e não serve para outra nota. O XML sai do store, porque a SEFAZ não inutiliza número já autorizado, e a nota sai com outro número.

**O custo: o número preso fica mais comum depois de uma queda.** Antes, um erro de NCM, de conta de imposto ou de IBS e CBS no reenvio liberava o número para a nota corrigida. Agora `emitir` com a mesma `ref` reenvia o XML gravado, ignora a correção e diz isso em `entradaIgnorada`. O que fazer:

- **Trate `reenvio-recusado` no `aoAlertar`.** O aviso agora sai para todos esses códigos, inclusive os desconhecidos, na segunda recusa.
- **Leve o caso ao atendimento.** Não apague o XML para liberar o número: a consulta que não acha a chave não prova que o envio se perdeu. O guia da retomada tem o passo a passo, com o que conferir no portal e o que levar ao suporte da SEFAZ e ao contador.
- **NFC-e: ligue a contingência off-line.** Com `contingencia: { automatica: true }` no `criarEmissorNfe`, a venda feita durante a queda sai com `tpEmis` 9, é impressa na hora e não fica à espera da resposta de um envio. Sem ela, toda nota da queda corre o risco.
- **Valide antes de emitir.** A NFC-e que a contingência automática gravou sem enviar é transmitida pela retomada, e o store não diz se algum envio saiu antes. Se essa transmissão for rejeitada por NCM, cadastro, conta de imposto ou IBS e CBS, o número também fica preso. O mesmo vale para o EPEC, o formulário de segurança, a NFC-e com `tpEmis` 9 manual e o MDF-e off-line, quando são transmitidos por `retomar`. Isso acontece mesmo que a SEFAZ tenha respondido a todos os envios (108 no primeiro, por exemplo, e a rejeição no segundo). As `ocorrencias` da montagem pegam boa parte desses erros antes da venda.

Nada muda no store: nenhum método, coluna ou migration. **Por isso, nada impede a 0.9.1 e esta versão de rodarem no mesmo banco, e a 0.9.1 apaga XML que esta guarda.** A retomada antiga trata a recusa como final, apaga o XML e conta como `resolvida`, sem alerta. Atualize todos os processos que usam o mesmo store, inclusive os jobs de retomada, antes de voltar a emitir. Não volte para a 0.9.1 com pendentes no store. O caminho seguro é resolver os pendentes nesta versão antes. Se precisar voltar com algum, pare a emissão e a retomada e guarde uma cópia dos XML. Na 0.9.1, não religue a retomada nem chame `emitir` ou `retomar` com essas `ref`, e não libere o número delas por um `recusado`. Volte a esta versão para resolvê-las.
