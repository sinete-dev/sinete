---
'@sinete/schemas': minor
'@sinete/nfe': minor
'@sinete/ibs-cbs': minor
'@sinete/sefaz-sim': minor
'@sinete/da': patch
'@sinete/emissor': patch
'sinete': minor
---

NF-e e NFC-e no PL_010i, o pacote em produção desde 14/12/2026 (NT 2025.002 v1.60, NT 2026.005, NT 2026.006 e NT 2026.008). O montador escolhe o PL pela data, sem mudança de quem usa.

- Item: `vUnComLiq` e `vProdLiq` (o total `vProdLiqTot` é somado pelo montador), `nDPI`, `cAtivSN`, `identProd`, `gPagAntecipado`, mais de um `DFeReferenciado` e o `indRefPerda`, e `indBemMovelUsado` 2 e 3.
- Emitente e destinatário: `tpRegimeIBSCBS`, `gIdentificacaoAdicional`, `gContranotaPR` e `cCIBObra`.
- ICMS previsto no pagamento antecipado (`grupo: 'previstoPagtoAntecip'`), pagamentos vinculados (`gPgtoVinc`), `tpNFDebito` 09 e o total `gTribSN` do Simples Nacional.
- Em `@sinete/ibs-cbs`, `transferenciaDeCredito` aceita `competApur`, que o PL_010i exige.
- No objeto montado (`infNFe`), `det[].DFeReferenciado` agora é sempre uma lista. O XML com um só não muda.
- Campo do PL_010i informado numa data de PL anterior volta como `campo_fora_do_pl`.
