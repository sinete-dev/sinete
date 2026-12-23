# @sinete/cte

CT-e 4.00, modelo 57. **Pacote privado, em construção:** não está no npm nem no guarda-chuva `sinete`, e publicá-lo é uma decisão à parte. O recorte, a ordem das entregas e o destino de cada parte estão no [ADR 0017](../../docs/adr/0017-cte.md).

Status: nada foi enviado à SEFAZ, nem em homologação.

## Schemas

Tipos e descritores gerados do `PL_CTe_400_NT2026.005 RTC SN_1.01` (em produção desde 14/12/2026) pelo `tools/xsd-codegen`, para uso com o runtime do `@sinete/schemas` (`serializar`, `decodificarXml`, `validarRaiz`).

| Subpath | Raízes |
| --- | --- |
| `@sinete/cte/schemas/4.00` | `CTe`, `cteProc`, `retCTe`, com o `infModal` ligado aos seis modais |
| `@sinete/cte/schemas/eventos/4.00` | `eventoCTe`, `retEventoCTe`, `procEventoCTe`, com o `detEvento` ligado aos eventos do emitente e do tomador |
| `@sinete/cte/schemas/servicos/4.00` | `consStatServCTe`, `retConsStatServCTe`, `consSitCTe`, `retConsSitCTe` |

O XSD oficial deixa o `infModal` e o `detEvento` como `xs:any`, e a SEFAZ valida o conteúdo contra o schema do modal ou do evento numa segunda etapa. Aqui as duas etapas são uma só: o conteúdo é tipado e validado junto. A correspondência entre o elemento e o `modal` ou o `tpEvento` não é do schema, é regra de validação.

Na consulta de situação, o `protCTe` e o `procEventoCTe` do retorno vêm como XML bruto em `$any`, porque podem ser de qualquer versão.

## Montagem

`montarCte(dados, opcoes)` transforma a entrada do domínio no `<CTe>` canônico, já validado contra o schema, com a chave de acesso. Problema na entrada volta como lista de ocorrências, todas de uma vez, cada uma com o caminho do campo e, quando vem do MOC, a regra e o `cStat` que a SEFAZ devolveria. `rotuloDoCaminho` dá o nome do campo em português.

```ts sem-checagem
import { contextoDeTempo, relogioDoSistema } from '@sinete/core';
import { montarCte } from '@sinete/cte';

const r = montarCte(dados, { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogioDoSistema }) });
if (r.ok) console.log(r.valor.chave);
else for (const o of r.ocorrencias) console.log(o.caminho, o.mensagem);
```

**O que monta hoje:** CT-e modelo 57 normal, modal rodoviário, emissão normal, nos serviços normal, subcontratação, redespacho e redespacho intermediário.

**O que ainda não monta:** IBS e CBS (sem eles, a SEFAZ recusa em homologação o CT-e de quem está obrigado), contingência, outros modais, serviço vinculado a multimodal, DC-e nos documentos transportados, CT-e globalizado, complementar, de substituição, Simplificado e OS.

As regras conferidas são as obrigatórias do MOC CT-e 4.00, Anexo I, com as mudanças das notas técnicas até a 2026.005, menos as que dependem do cadastro ou da base da SEFAZ. A existência do município na tabela do IBGE não é conferida, só se o código é da UF informada. O teto do valor da prestação (G046) é conferido, embora a SEFAZ possa aumentá-lo para um contribuinte.
