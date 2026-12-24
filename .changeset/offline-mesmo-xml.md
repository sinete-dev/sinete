---
"@sinete/emissor": minor
"sinete": minor
---

O documento impresso antes da autorização fica guardado em mais recusas, além das do serviço parado: as que o mesmo XML vence depois e que corrigir o documento não resolve. Na NF-e em formulário de segurança ou com EPEC, vale desde a primeira resposta. Na NFC-e e no MDF-e off-line, vale quando a recusa vem na retomada ou num segundo envio. Na primeira resposta deles, a recusa continua `recusado`, com o XML fora do store e o número livre, porque o papel só sai depois do `emitir`.

- NF-e e NFC-e: certificado de quem transmite (280 a 286), LCR fora do ar (296), UF do web service (410), hora adiantada (703 e 558), emitente não habilitado ou irregular na Receita (203, 781 e 179) e EPEC que a UF ainda não recebeu (468).
- MDF-e: certificado de quem transmite (280 a 286), LCR (296), compactação (244), hora adiantada (212), emitente não habilitado (203), MDF-e anterior aberto (462, 611, 662, 686 e 712), documento da carga fora da base (528, 655, 671 e 675) e erro não catalogado (999).

Nesses casos o desfecho passa de `recusado` para `pendente`, com `motivo: 'consulta-indefinida'` e o `cStat`. Alguns esperam uma ação, e o guia da retomada diz qual e como avisar quem resolve. A recusa que pede correção continua `recusado`. Esta mudança não alcança a emissão normal nem a SVC, que mudam em outra nota desta versão, a do 999.

Quem emite NFC-e ou MDF-e off-line precisa mudar a condição de imprimir para `podeImprimir`: veja a mudança que quebra, nesta versão.

Fontes: MOC 7.0 Anexo I; NT 2014.001 v1.41, item 5.1; NT 2026.007 v1.11, regra 12C02-20; MOC MDF-e 3.00b, Visão Geral e Anexo I; NT 2024.002 v1.01 do MDF-e, regra F36e.
