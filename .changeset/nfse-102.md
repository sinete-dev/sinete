---
'@sinete/transport': minor
'@sinete/nfse': minor
'@sinete/emissor': minor
'@sinete/da': minor
'@sinete/sefaz-sim': minor
'sinete': minor
---

NFS-e Nacional: leiaute 1.02 (NT SE/CGNFS-e 009), em produção desde 08/12/2026 em paralelo ao 1.01. O padrão continua o 1.01.

- `versaoLeiaute: '1.02'` no `montarDps`, no `criarClienteNfse`, nos pedidos de evento e no `criarEmissorNfse`. Em produção, o 1.02 vai para `sefin.nfse.gov.br/v2`. O envio e a retomada seguem a versão da própria DPS. Consulta, evento e PDF por chave de uma nota da outra versão recebem `versaoLeiaute` na chamada.
- **Ligue o 1.02 em dois passos:** primeiro atualize o pacote em todos os processos que usam o mesmo store, inclusive os jobs de retomada, e só depois, em outro deploy, passe `versaoLeiaute: '1.02'`. Um processo na release anterior retomaria a DPS 1.02 no endereço do 1.01 e poderia tratar como recusada, e descartar, uma nota que foi emitida. Para voltar a uma release anterior, volte antes a opção para o 1.01 e espere as DPS 1.02 pendentes terminarem.
- Na entrada, `valores.ajusteBC`, `indDest`, `destinatario`, `ibsCbs.bensMoveis` e `ibsCbs.condominios` são do 1.02, e `valores.deducaoReducao` e `ibsCbs.reembolsos`, do 1.01. O campo da outra versão volta como `campo_proibido`. `ibsCbs.cIndOp` passa a ser opcional no tipo, e a montagem o exige no 1.01.
- `NfseGerada.nfse` e `NfseConsultada.nfse` passam a ser `NfseLida`, a união das duas formas. Quem lê `valores.vDedRed`, `valores.vCalcDR` ou `IBSCBS.valores.gReeRepRes`, que só existem no 1.01, precisa conferir a `versao` antes, ou o TypeScript acusa erro.
- `lerChaveNfse` aceita letras nas 4 últimas posições do código numérico.
- Transporte: `versao` no `nfseEndpoint`.
- DANFSe: lê a NFS-e 1.02, com o total de ajustes do ISSQN e do IBS/CBS da NT 008 v1.03.01.
- Correção no emissor: a DPS de prestador com CNPJ alfanumérico lançava erro depois do envio, na emissão e na retomada, por causa das letras no Id.
