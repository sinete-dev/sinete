# Como informar o ICMS

O ICMS vai em `impostos.icms`, e a `CST` (código de situação tributária) define os outros campos. O programa desta página é `icms.ts`. Qual CST vale para cada prestação é decisão do fiscal da empresa: o sinete confere os campos e as contas, não o enquadramento.

| `CST` | Situação | Campos |
|---|---|---|
| `00` | tributação normal | `vBC` e `pICMS` |
| `20` | base de cálculo reduzida | `pRedBC`, `vBC` e `pICMS` |
| `40`, `41`, `51` | isento, não tributado e diferido | nenhum |
| `60` | cobrado por substituição tributária | `vBCSTRet` e `pICMSSTRet`. `vCred` é opcional. O CT-e OS não aceita esta CST |
| `90` | outros | `vBC` e `pICMS`. `pRedBC` e `vCred` são opcionais |
| `90` com `outraUF: true` | devido à UF de início, quando não é a do emitente | `vBC` e `pICMS`. `pRedBC` é opcional |
| `90` com `indSN: true` | emitente do Simples Nacional, com `emitente.CRT` `1`, e MEI, com `4` | nenhum |

`vBC` é a base que vale para a conta. Na CST 20, informe-a já reduzida, com o percentual da redução em `pRedBC`. O valor do imposto sai da base vezes a alíquota, então `vICMS` e `vICMSSTRet` são opcionais.

Fora da `00` e do Simples, `vICMSDeson` (valor desonerado) e `cBenef` (código do benefício fiscal da UF) são opcionais e vão juntos.

No Simples Nacional e no MEI, mude também o `CRT` do emitente, que nos dados de exemplo é `3`: a montagem não cruza os dois.

O `CRT` `2` é o do Simples que passou do sublimite de receita. Ele apura o ICMS fora do Simples, pelas normas do regime normal (Lei Complementar 123/2006, art. 20, § 1º), então use a CST da operação, com base, alíquota e valor. Com `indSN: true`, o CT-e seria autorizado sem o ICMS devido.

```ts exemplos/icms.ts
import type { Icms } from '@sinete/cte';
import { montarCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, opcoes } = await prepararSimulador();

const casos: Icms[] = [
  { CST: '00', vBC: '4250.50', pICMS: '12' },
  { CST: '20', pRedBC: '20', vBC: '3400.40', pICMS: '12' }, // a base já vai reduzida
  { CST: '40' },
  { CST: '60', vBCSTRet: '4250.50', pICMSSTRet: '12' },
];
for (const [i, icms] of casos.entries()) {
  const { cteProc } = await autorizar({ ...dados, nCT: 50 + i, impostos: { icms } });
  console.log(cteProc.match(/<ICMS>(.*?)<\/ICMS>/)?.[1]);
}

// De um formulário, a CST 60 pode chegar sem os valores do imposto retido.
```

O campo que falta volta como ocorrência da montagem, com o caminho na entrada:

```ts exemplos/icms.ts
const incompleto = { CST: '60' } as Icms;
const montagem = await montarCte({ ...dados, nCT: 60, impostos: { icms: incompleto } }, opcoes);
if (!montagem.ok) for (const o of montagem.ocorrencias) console.log(o.caminho, '|', o.mensagem);
```

```text saída de icms.ts
<ICMS00><CST>00</CST><vBC>4250.50</vBC><pICMS>12.00</pICMS><vICMS>510.06</vICMS></ICMS00>
<ICMS20><CST>20</CST><pRedBC>20.00</pRedBC><vBC>3400.40</vBC><pICMS>12.00</pICMS><vICMS>408.05</vICMS></ICMS20>
<ICMS45><CST>40</CST></ICMS45>
<ICMS60><CST>60</CST><vBCSTRet>4250.50</vBCSTRet><vICMSSTRet>510.06</vICMSSTRet><pICMSSTRet>12.00</pICMSSTRet></ICMS60>
impostos.icms.vBCSTRet | campo obrigatório
impostos.icms.pICMSSTRet | campo obrigatório
```

## Veja também

- [Informar IBS e CBS](ibs-cbs.md), que vão ao lado, em `impostos.ibsCbs`.
- [Tratar entrada errada e recusa](recusas.md).
