---
"@sinete/ibs-cbs": patch
"@sinete/nfe": patch
"sinete": patch
---

**Simples Nacional sem o regime regular: o grupo do IBS e da CBS só é cobrado a partir de 01/03/2027.** O `validar` do `@sinete/ibs-cbs` acusava a falta do grupo (UB12-10, rejeição 1115) desde 04/01/2027 para CRT 1 e 2. Essa data foi riscada da NT 2025.002 na v1.51, e o Ato Conjunto RFB/CGIBS nº 27, de 22/12/2026, fixou a obrigação em 01/03/2027.

- **Quem optou pelo regime regular** informa `tpRegimeIBSCBS: '1'`, e a falta do grupo é acusada desde 01/01/2027. O CRT não diz isso: sem o campo, a empresa é tratada como não optante.
- **A rejeição da SEFAZ é outra coisa.** Na NT v1.61, a 1115 é implementação futura em produção, sem data. O ato não muda a NT, e a SEFAZ pode ligar a rejeição quando publicar uma data.
- Nada muda para o regime normal (CRT 3) nem para o MEI.
