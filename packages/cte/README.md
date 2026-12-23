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

## Assinatura e transmissão

`assinarCte` acrescenta o QR Code da UF do emitente e assina. A string que ele devolve é a que vai para a SEFAZ e para o banco, sem outra alteração.

```ts sem-checagem
import { relogioDoSistema } from '@sinete/core';
import { assinarCte, criarClienteCte, cteHostsDoAmbiente, resolverEnvioSemResposta } from '@sinete/cte';
import { criarTransporte, politicaDeHostsPermitidos } from '@sinete/transport';

const transporte = criarTransporte({
  identidade,
  politica: politicaDeHostsPermitidos({ hosts: cteHostsDoAmbiente('homologacao'), tpAmb: '2' }),
});
const cliente = criarClienteCte({
  transporte,
  relogio: relogioDoSistema,
  assinador,
  ambiente: 'homologacao',
  uf: 'MT',
});

const xml = await assinarCte(montado, assinador);
await gravar(xml); // antes de enviar
const r = await cliente.autorizar(xml);
if (r.tipo === 'autorizado') await gravarProc(r.valor.cteProc);
```

- **Autorizador.** Sai da UF da chave. A chave com `tpEmis` 7 ou 8 vai à SVC da UF, na autorização e na consulta. `cteEndpoint` resolve os sete serviços publicados, inclusive os que o cliente ainda não chama.
- **Ambiente.** O CT-e vai compactado, onde a política de hosts do transporte não vê o `tpAmb`. O `autorizar` confere antes e lança `ErroPolitica` se o documento for de outro ambiente.
- **Envio sem resposta, 204 ou 539.** Chame `resolverEnvioSemResposta` com os mesmos bytes e siga a `acao`: `concluida`, `reenviar`, `divergente`, `sem-prova` ou `indefinida`. Nunca gere outro `cCT` para o mesmo número.
- **Rejeição.** Volta como `recusado`, com `cStat` e `xMotivo`, ainda sem dica.

**O que só a SEFAZ prova.** O namespace dos WSDL da versão 4.00 segue o exemplo do MOC (item 3.4.1), que traz o nome do serviço sem o `V4`, e os WSDL só abrem com certificado de cliente. O perfil TLS dos hosts do CT-e também não foi sondado.

## Eventos

```ts sem-checagem
await cliente.cancelar({ chave, nProt, xJust: 'Carga recusada antes da coleta' });
await cliente.cartaCorrecao({
  chave,
  nSeqEvento: 1,
  correcoes: [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }],
});
```

O registro volta como `autorizado` (135, 136 ou 134), com o `procEventoCTe` pronto para guardar. O pedido com campo errado lança `ErroDeValidacao` com todas as ocorrências, antes de assinar.

- **Cancelamento.** Até 168 horas da autorização. A SEFAZ recusa o do CT-e que já tem carta de correção, comprovante de entrega, MDF-e ou CT-e complementar.
- **Carta de correção.** Até 20 por CT-e. Os campos que ela não altera estão em `src/data/carta-correcao.json`, da NT 2024.001, e `campoVedadoNaCartaCorrecao` responde por um deles. A existência do grupo e do campo no leiaute não é conferida.
- **CT-e autorizado na SVC.** O cancelamento vai à SVC, que não aceita outro evento (rejeição 530). A carta de correção vai ao autorizador da UF, onde o CT-e chega por compartilhamento. O MOC não diz em quanto tempo.
- **Evento sem resposta, ou 631.** `recuperarEventoRegistrado(cliente, chave, { tpEvento, nSeqEvento })` consulta quem recebe o evento e devolve o que foi registrado com aquele sequencial. Compare o conteúdo com o que você enviou antes de dar o evento por seu: outro processo pode ter usado o mesmo número.

## Simulador

`@sinete/cte/sefaz-sim` é a SEFAZ simulada do CT-e, com estado e relógio injetado, para testes. Atende recepção, consulta, status e eventos nos seis autorizadores e nas duas SVC, e usa o transporte em processo e o servidor HTTPS do `@sinete/sefaz-sim`.

```ts sem-checagem
import { criarSefazSimCte, redirecionarCteParaSim } from '@sinete/cte/sefaz-sim';
import { transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';

const sim = criarSefazSimCte({ relogio });
const transporte = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente }), URL_BASE_SIM);
sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoSincV4' });
```

Confere certificado, compactação, schema, assinatura, chave, datas, QR Code e duplicidade. Não repete as regras de preenchimento que o `montarCte` já confere, nem as que dependem do cadastro da SEFAZ.
