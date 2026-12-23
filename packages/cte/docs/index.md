# Guia do CT-e no sinete

Como emitir, consultar, corrigir e cancelar o Conhecimento de Transporte Eletrônico (CT-e) com o `@sinete/cte`, uma tarefa por página. Os programas das páginas são os arquivos de [`exemplos/`](../exemplos), e rodam contra uma SEFAZ simulada, sem rede e sem certificado de verdade.

**O pacote é privado e está em construção.** Ele não está no npm, e nenhum documento dele foi enviado à Secretaria da Fazenda (SEFAZ), nem em homologação. O que só a SEFAZ prova está no [roteiro de homologação](homologacao.md).

## Comece aqui

1. [Preparar o projeto](preparar.md): resolver os pacotes, os dados de exemplo e o simulador.
2. [Emitir um CT-e rodoviário](emitir.md): montar, assinar, autorizar e imprimir o DACTE.
3. [Tratar entrada errada e recusa](recusas.md): as ocorrências da montagem e a rejeição da SEFAZ.

Já emite por outra biblioteca? Leia também [migrar de outra biblioteca](migrar.md).

## Depois do envio

- [Resolver um envio sem resposta](sem-resposta.md): a consulta, o reenvio dos mesmos bytes e o emissor, que faz isso sozinho.
- [Cancelar](cancelamento.md).
- [Corrigir com carta de correção](carta-de-correcao.md).
- [Registrar a entrega](comprovante-entrega.md) e o insucesso na entrega.
- Imprimir de novo um CT-e antigo: [o passo 4 da emissão](emitir.md#4-imprima-o-dacte) parte do `cteProc` guardado. O cancelado precisa também do [evento](cancelamento.md).
- [Emitir em contingência](contingencia.md): off-line e pela SEFAZ Virtual de Contingência.

## Outros CT-e

- [Complementar e substituir](complementar-e-substituir.md).
- [Emitir por outro modal](outros-modais.md): aéreo, aquaviário, ferroviário, dutoviário e multimodal.
- [Emitir o CT-e Simplificado](simplificado.md): várias prestações para um tomador.
- [Emitir o CT-e OS](cte-os.md): pessoas, valores e excesso de bagagem.
- [Informar o ICMS](icms.md): isento, reduzido, substituição tributária e Simples Nacional.
- [Informar IBS e CBS](ibs-cbs.md): no regime normal e no Simples Nacional.

## Antes de produção

- [Roteiro de homologação](homologacao.md): o que testar, em que ordem e o que cada código indica.

O [README do pacote](../README.md) descreve cada opção e a fonte de cada regra.
