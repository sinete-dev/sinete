# Como informar IBS e CBS no CT-e

O Imposto sobre Bens e Serviços (IBS) e a Contribuição sobre Bens e Serviços (CBS) vão em `impostos.ibsCbs`. Você informa a classificação e a base. O sinete calcula as alíquotas e os valores, pela data e pelo município de fim da prestação. No [CT-e OS](cte-os.md) de pessoas, o município é o de início (LC 214/2025, art. 11, VI). No excesso de bagagem, o sinete segue a mesma regra, mas as fontes não dizem qual vale: confirme com a contabilidade. O programa desta página é `ibs-cbs.ts`.

Sem `ibsCbs`, o CT-e é montado do mesmo jeito. Em homologação, a SEFAZ recusa com o código 310 o CT-e do regime normal (`CRT` 3) que não traz o grupo. Em produção, essa exigência ainda não tem data (NT 2026.002).

## Regime normal

```ts exemplos/ibs-cbs.ts
import type { DadosCte } from '@sinete/cte';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar } = await prepararSimulador();

const campo = (xml: string, nome: string) => new RegExp(`<${nome}>([^<]+)`).exec(xml)?.[1];

const regimeNormal: DadosCte = {
  ...dados,
  impostos: {
    ...dados.impostos,
    ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '3740.44' },
  },
};
const normal = await autorizar(regimeNormal);
for (const nome of ['pIBSUF', 'vIBS', 'pCBS', 'vCBS', 'vTotDFe']) console.log(nome, campo(normal.cteProc, nome));
```

- **`CST` e `cClassTrib`** são os códigos da classificação tributária. `000` com `000001` é a tributação integral.
- **`vBC`** é a base, já apurada por você. O sinete não presume uma: o exemplo usa um valor já sem o ICMS, só para ilustrar. Confirme a base com a contabilidade.

As alíquotas de 2026 são 0,10% de IBS e 0,90% de CBS. O total do documento (`vTotDFe`) é o valor da prestação em 2026. A partir de 2027, soma o IBS e a CBS.

## Simples Nacional

```ts exemplos/ibs-cbs.ts
const simplesNacional: DadosCte = {
  ...dados,
  nCT: 11,
  emitente: { ...dados.emitente, CRT: '1' },
  impostos: {
    icms: { CST: '90', indSN: true },
    ibsCbs: {
      CST: '000',
      cClassTrib: '000001',
      gTribSN: { gIBSSN: { pIBSSN: '1.5' }, gCBSSN: { pCBSSN: '0.123' } }, // a alíquota efetiva da sua apuração
    },
  },
};
const simples = await autorizar(simplesNacional);
for (const nome of ['vIBSSN', 'vCBSSN', 'vTotDFe']) console.log(nome, campo(simples.cteProc, nome));
console.log('leva o gIBSCBS:', simples.cteProc.includes('<gIBSCBS>'));
```

```text saída de ibs-cbs.ts
pIBSUF 0.10
vIBS 3.74
pCBS 0.90
vCBS 33.66
vTotDFe 4250.50
vIBSSN 63.76
vCBSSN 5.23
vTotDFe 4250.50
leva o gIBSCBS: false
```

O optante do Simples recolhe o IBS e a CBS dentro do regime. Ele não informa base nem alíquota oficial: informa em `gTribSN` a alíquota efetiva da própria apuração, e o valor sai dela sobre o total da prestação (NT 2026.005). Com `CRT` 1, o ICMS também muda, para `{ CST: '90', indSN: true }`. Com `CRT` 2, ele segue as [CST do regime normal](icms.md).

O que cada emitente informa depende do `CRT` e do `tpRegimeIBSCBS`, em `emitente`:

| Emitente | `CRT` | `tpRegimeIBSCBS` | `vBC` | `gTribSN` |
|---|---|---|---|---|
| Simples Nacional | `1` | não informe | não | `gIBSSN` e `gCBSSN` |
| Simples, com IBS e CBS no regime regular | `1` | `1` | sim | não |
| Simples com excesso de sublimite | `2` | não informe | sim (a CBS sai zerada) | `gCBSSN` |
| Excesso de sublimite, com o regime regular | `2` | `1` | sim | não |
| Regime normal | `3` | não informe | sim | não |
| Regime normal, com a opção pelo Simples pendente | `3` | `2` | sim | `gIBSSN` e `gCBSSN` |
| Regime normal, pendente com excesso de sublimite | `3` | `3` | sim | `gCBSSN` |
| Regime normal, pendente com o regime regular | `3` | `4` | sim | não |
| MEI | `4` | não informe | não | não |

O MEI não informa `ibsCbs`, e o ICMS dele é o mesmo do Simples, `{ CST: '90', indSN: true }`. O `vBC` vale para a classificação que tem tributação: numa imune ou isenta, ele sai, e o `gTribSN` da tabela continua obrigatório. A combinação errada volta como ocorrência na montagem, com o código da SEFAZ.

## Armadilhas

- **CT-e Simplificado.** O `ibsCbs` vai em cada item de `prestacoes`, e não em `impostos`.
- **Alíquota desconhecida.** Para uma data sem alíquota publicada, a montagem devolve a ocorrência `aliquota_desconhecida`, e nunca calcula com zero.

## Veja também

- [Roteiro de homologação](homologacao.md): nenhum desses grupos foi conferido pela SEFAZ.
