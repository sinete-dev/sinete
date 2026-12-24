---
"@sinete/emissor": minor
"sinete": minor
---

O documento impresso antes da autorização (NFC-e e MDF-e off-line, NF-e em formulário de segurança ou com EPEC) fica guardado em mais recusas, além das do serviço parado. Entram as que o mesmo XML vence depois e que corrigir o documento não resolve:

- NF-e e NFC-e: certificado de quem transmite (280 a 286), LCR fora do ar (296), UF do web service (410), hora adiantada (703 e 558), emitente não habilitado ou irregular na Receita (203, 781 e 179) e EPEC que a UF ainda não recebeu (468).
- MDF-e: certificado de quem transmite (280 a 286), LCR (296), compactação (244), hora adiantada (212), emitente não habilitado (203), MDF-e anterior aberto (462, 611, 662, 686 e 712), documento da carga fora da base (528, 655, 671 e 675) e erro não catalogado (999).

Nesses casos o desfecho passa de `recusado` para `pendente`, com `motivo: 'consulta-indefinida'` e o `cStat`. Alguns esperam uma ação, e o guia da retomada diz qual e como avisar quem resolve. A recusa que pede correção continua `recusado`. Esta mudança não alcança a emissão normal nem a SVC, que mudam em outra nota desta versão, a do 999.

**Quem emite NFC-e ou MDF-e off-line precisa mudar o código que imprime.** O guia da 0.9.1 imprimia em todo `pendente`. O mesmo código compila nesta versão e passa a entregar o DANFC-e, ou a liberar a viagem, do documento que a SEFAZ acabou de recusar com um dos códigos acima. Imprima só quando a SEFAZ não respondeu ou não processou, e nenhuma tentativa anterior foi recusada:

```ts
// Consumo indevido: 656 na NFC-e, 678 no MDF-e
const semServico = ['108', '109', '999', modelo === 'MDF-e' ? '678' : '656'];
const cStat = d.tipo === 'pendente' ? (d.anterior?.cStat ?? d.cStat) : undefined;
if (cStat !== undefined && !semServico.includes(cStat)) await guardarRecusa(tipo, ref, cStat); // no seu banco
const podeImprimir = d.tipo === 'pendente' && (await lerRecusa(tipo, ref)) === undefined;
```

Guarde a recusa de toda tentativa, a do `emitir`, a do `retomar` e a do job de retomada. Numa nova tentativa sem rede, ou com 108, o desfecho não conta a recusa anterior. Apague a marca quando o desfecho deixar de ser `pendente`.

Nos outros códigos, resolva a causa e chame `retomar` antes de entregar a nota ou liberar a viagem.

Fontes: MOC 7.0 Anexo I; NT 2014.001 v1.41, item 5.1; NT 2026.007 v1.11, regra 12C02-20; MOC MDF-e 3.00b, Visão Geral e Anexo I; NT 2024.002 v1.01 do MDF-e, regra F36e.
