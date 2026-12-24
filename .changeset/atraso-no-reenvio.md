---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: a rejeição por atraso no reenvio não apaga mais o XML.** Um envio ficava sem resposta, ou na fila da SEFAZ (103), a consulta ainda não mostrava a nota, e o reenvio voltava com 228 (emissão muito atrasada) ou 704 (NFC-e atrasada). O emissor dizia `recusado`, apagava o XML e liberava o número, e a SEFAZ ainda podia autorizar o primeiro envio, que chegou no prazo. Agora o desfecho é `pendente`, com o código, e a retomada consulta de novo.

Vale para toda recusa que depende da hora do processamento ou da situação do emitente nela, só no reenvio depois de um envio sem veredito. Outra nota desta versão estende a regra a toda recusa que não seja do conteúdo, então a lista abaixo não é a completa:

- **NF-e e NFC-e:** 163, 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 463, 488, 504, 505, 569, 704, 797, 877, 977, 1160 e 1321.
- **MDF-e:** 228, 239, 291, 293, 294, 518, 519, 520, 525, 579, 682, 912 e 916.
- **NFS-e:** E0001, E0038, E0039, E0050, E0068, E0070, E0072, E0074, E0076, E0119, E0231 e E0289.

Estes são só os códigos do atraso e da situação do emitente. Nesta versão, qualquer recusa que não seja do conteúdo da nota também fica `pendente` no reenvio, como diz a mudança própria.

Na primeira resposta ao envio nada muda: `recusado`, com o número livre.

**O custo: o número da NFC-e atrasada fica preso.** A SEFAZ aceita a NFC-e em emissão normal com até 5 minutos de atraso. Se o envio se perdeu numa queda e a retomada só reenvia depois disso, a resposta é 704, e o emissor não sabe se o primeiro envio chegou. O número não se libera sozinho, a retomada avisa com `reenvio-recusado`, e o caso vai para o atendimento, com o passo a passo no guia da retomada.

**Quem emite NFC-e: ligue a contingência off-line para não cair nisso.** Passe `contingencia: { automatica: true }` ao `criarEmissorNfe`. Depois de três falhas seguidas em cinco minutos (ajuste em `limiteFalhas` e `janelaMs`), a nota nova sai com `tpEmis` 9, é impressa na hora e transmitida quando a SEFAZ volta, sem o limite de 5 minutos. As notas das primeiras falhas, antes da entrada, continuam em emissão normal e ainda podem ficar presas. Sem a opção, que vem desligada, toda NFC-e da queda corre esse risco. Quem controla a queda por conta própria monta a nota com `contingencia: { tpEmis: '9', dhCont, xJust }`. O guia da contingência tem o passo a passo.

**A NFC-e off-line da contingência automática entra na mesma regra.** Ela é gravada sem envio, e a primeira transmissão já é a da retomada. O store não registra se algum envio saiu, então uma recusa que depende do momento (569, ou 291 com o certificado da assinatura vencido durante a queda) também prende o número. O aviso `reenvio-recusado` sai igual, mesmo que nada tenha sido enviado antes.
