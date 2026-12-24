---
"@sinete/ibs-cbs": minor
"@sinete/nfe": patch
"sinete": patch
---

**Simples Nacional sem o regime regular: o grupo do IBS e da CBS só é cobrado a partir de 01/03/2027.** O `validar` do `@sinete/ibs-cbs` acusava a falta do grupo (UB12-10, rejeição 1115) desde 04/01/2027 para CRT 1 e 2. Essa data vinha do cronograma antigo da NT 2025.002, foi riscada na v1.51 e já estava superada: o Ato Conjunto RFB/CGIBS nº 7, de novembro, pôs a obrigação do Simples Nacional na NF-e em 01/03/2027. O Ato nº 27, de 22/12/2026, manteve a data e a restringiu a quem não optou pelo regime regular.

- **Quem optou pelo regime regular** informa `tpRegimeIBSCBS: '1'`, e a falta do grupo é acusada desde 01/01/2027. O CRT não diz isso: sem o campo, a empresa é tratada como não optante.
- **A rejeição da SEFAZ é outra coisa.** Na NT v1.61, a 1115 é implementação futura em produção, sem data. O ato não muda a NT, e a SEFAZ pode ligar a rejeição quando publicar uma data.
- **A montagem continua sem acusar a falta.** O `montarNfe` e o emissor não chamam essa regra para o item sem `ibsCbs`. Só o `validar` chamado por você a confere.
- **`Ativacao` ganhou `regimeRegular`,** opcional: diz se a data vale para quem optou pelo regime regular ou para quem não optou. A UB12-10 traz as duas no `REGRAS`, e o relatório a lista em `inativas` antes da data.
- **As regras de alíquota são outras** (1026, 1036 e 1037). Elas olham o ano da emissão, e não a data da obrigação: quem informa o grupo em 2027 com a alíquota de 2026 pode ser recusado desde 01/01/2027.
- Nada muda para o regime normal (CRT 3) nem para o MEI.
