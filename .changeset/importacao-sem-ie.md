---
"@sinete/nfe": patch
"sinete": patch
---

**Importação de quem emite sem IE pode levar ICMS.** A NT 2026.007 v1.12, publicada em 23/12/2026, abre a exceção na regra N01-10 para CFOP iniciado por 3. A montagem recusava essa nota com a 161 antes de assinar. Agora ela segue a data de cada ambiente: 11/01/2027 em homologação e 18/01/2027 em produção. Antes disso a ocorrência continua, porque a SEFAZ também recusa. O ICMS interestadual (`icmsUfDest`) segue vedado, menos na devolução e na nota de crédito de retorno.
