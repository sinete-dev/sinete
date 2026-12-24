---
"@sinete/emissor": minor
"sinete": minor
---

**Mudança que pede atenção: a rejeição por atraso no reenvio não apaga mais o XML.** Um envio ficava sem resposta, ou na fila da SEFAZ (103), a consulta ainda não mostrava a nota, e o reenvio voltava com 228 (emissão muito atrasada) ou 704 (NFC-e atrasada). O emissor dizia `recusado`, apagava o XML e liberava o número, e a SEFAZ ainda podia autorizar o primeiro envio, que chegou no prazo. Agora o desfecho é `pendente`, com o código, e a retomada consulta de novo.

Vale para toda recusa que depende da hora do processamento ou da situação do emitente nela, só no reenvio depois de um envio sem veredito:

- **NF-e e NFC-e:** 164, 228, 239, 240, 257, 291, 293, 294, 317, 322, 376, 504, 505, 569, 704, 877 e 1321.
- **MDF-e:** 228, 239, 291, 293, 294, 518, 519, 520 e 916.
- **NFS-e:** E0001, E0038 e E0050.

Na primeira resposta ao envio nada muda: `recusado`, com o número livre.

**O custo: o número da NFC-e atrasada fica preso.** A SEFAZ aceita a NFC-e em emissão normal com até 5 minutos de atraso. Se o envio se perdeu numa queda e a retomada só reenvia depois disso, a resposta é 704, e o emissor não sabe se o primeiro envio chegou. O número não se libera sozinho, a retomada avisa com `reenvio-recusado`, e o caso vai para o atendimento, com o passo a passo no guia da retomada.
