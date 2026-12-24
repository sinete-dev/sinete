# Como emitir o CT-e OS

O CT-e para Outros Serviços (CT-e OS, modelo 67) documenta o transporte de pessoas, de valores e o excesso de bagagem. O programa desta página é `cte-os.ts`, com um fretamento de pessoas.

## 1. Monte com `montarCteOs`

```ts exemplos/cte-os.ts
import { writeFile } from 'node:fs/promises';
import type { DadosCteOs } from '@sinete/cte';
import { assinarCte, montarCteOs } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados, destinatario, emitente } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const entrada: DadosCteOs = {
  serie: dados.serie,
  nCT: 30,
  CFOP: '6357',
  natOp: dados.natOp,
  tpServ: '6', // transporte de pessoas
  emitente,
  tomador: { ...destinatario, indIEToma: '1' },
  inicio: dados.inicio,
  fim: dados.fim,
  percurso: ['MS'],
  prestacao: { vTPrest: '3000.00' },
  servico: { xDescServ: 'FRETAMENTO CONTINUO', qCarga: '40' }, // 40 passageiros
  rodoviario: {
    TAF: '123456789012',
    veiculo: { placa: 'AAA0A00', UF: 'MT' },
    fretamento: { tpFretamento: '2' },
  },
  impostos: { icms: { CST: '00', vBC: '3000.00', pICMS: '12' }, federais: { vINSS: '330.00' } },
};
```

`tpServ` define o serviço, e cada um tem as próprias exigências no modal rodoviário, que é o padrão:

| `tpServ` | Serviço | Exige |
|---|---|---|
| `6` | pessoas | `tomador`, `inicio`, `fim`, `percurso` entre UFs que não fazem divisa, e `rodoviario` com o `fretamento` |
| `7` | valores | `tomador`, `fim` e as GTV-e (Guias de Transporte de Valores Eletrônicas) em `gtve`, cuja soma é o valor da prestação. Não leva `rodoviario` |
| `8` | excesso de bagagem | os `documentos` referenciados e `rodoviario`, com `TAF` ou `NroRegEstadual`. Com `ibsCbs`, também `inicio`. O `tomador` é opcional |

Para outro modal, informe `modal` (`aereo`, `aquaviario` ou `ferroviario`) e deixe `rodoviario` de fora: a montagem recusa o grupo. O `percurso` também só é obrigatório no rodoviário.

Sem o grupo rodoviário, o `TAF` e o `NroRegEstadual` não vão. O `federais.vINSS` só é exigido no transporte de pessoas.

No transporte de pessoas, `servico.qCarga` é o número de passageiros. `TAF` é o termo de autorização de fretamento da ANTT, para a viagem entre UFs. Dentro da UF, use `NroRegEstadual`, o registro na agência estadual. O fretamento é contínuo (`tpFretamento: '2'`) ou eventual (`'1'`, com a data da viagem em `dhViagem`). Com tomador pessoa jurídica, `federais.vINSS` é obrigatório, e pode ser zero.

Cada item de `gtve` tem a `chave` e os `componentes`, com `tpComp` (por exemplo, `1` custódia ou `2` embarque) e `vComp`. Cada item de `documentos` é a `chave` de um bilhete eletrônico (BP-e) do mesmo emitente, ou um documento em papel, com `nDoc` e `dEmi` (`AAAA-MM-DD`).

## 2. Autorize e imprima

```ts exemplos/cte-os.ts
const montagem = await montarCteOs(entrada, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);

const { chCTe, cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.cStat, /^<\w+/.exec(cteProc)?.[0], '| modelo', chCTe.slice(20, 22));
await writeFile('dacte-os.pdf', gerarPdf(dacte(cteProc)));
```

```text saída de cte-os.ts
100 <cteOSProc | modelo 67
```

A assinatura, a autorização, os eventos e o DACTE usam as mesmas funções do modelo 57. O documento a guardar vem em `cteProc`, e a raiz dele é `cteOSProc`.

## Armadilhas

- **GTV-e.** O sinete a relaciona pela chave, mas não a emite.
- **Comprovante de entrega e registro do multimodal.** São eventos só do modelo 57.

## Veja também

- [Cancelar](cancelamento.md) e [corrigir com carta de correção](carta-de-correcao.md), que valem também para o modelo 67.
