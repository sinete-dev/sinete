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
