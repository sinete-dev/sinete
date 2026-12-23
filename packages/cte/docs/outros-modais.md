# Como emitir um CT-e por outro modal

O modal vem do grupo que você informa. Troque `rodoviario` por um dos outros cinco, um só por CT-e. Tudo o mais, da assinatura ao DACTE, é igual ao [rodoviário](emitir.md).

| Grupo | `modal` | O que ele exige além do grupo |
|---|---|---|
| `rodoviario` | 01 | |
| `aereo` | 02 | a origem e o destino em `complemento.fluxo`, pela sigla do aeroporto |
| `aquaviario` | 03 | os contêineres, só no redespacho intermediário e no serviço vinculado a multimodal |
| `ferroviario` | 04 | `trafegoMutuo`, quando `tpTraf` é `1` |
| `dutoviario` | 05 | `carga.vCarga` é opcional. O gasoduto (`classDuto: '1'`) exige `tpContratacao`: `0` ponto a ponto, com `codPontoEntrada` e `codPontoSaida`; `1` capacidade de entrada, com `codPontoEntrada`; `2` capacidade de saída, com `codPontoSaida` |
| `multimodal` | 06 | o número do certificado do operador, em `COTM` |

## Exemplo: aéreo

O programa é `aereo.ts`.

```ts exemplos/aereo.ts
import { writeFile } from 'node:fs/promises';
import type { Aereo, DadosCte } from '@sinete/cte';
import { montarCte } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { autorizar, opcoes } = await prepararSimulador();

const { rodoviario: _rodoviario, ...semModal } = dados;
const aereo: Aereo = {
  nOCA: '95712345675',
  dPrevAereo: '2026-12-24',
  xDime: '0100X0080X0060',
  tarifa: { CL: 'G', cTar: '100', vTar: '12.5' },
};

const semFluxo = await montarCte({ ...semModal, aereo }, opcoes);
if (!semFluxo.ok) for (const o of semFluxo.ocorrencias) console.log(o.caminho, '|', o.mensagem);
```

`nOCA` é o número do conhecimento aéreo e `dPrevAereo`, a data prevista da entrega. `tarifa.CL` é a classe: `M` mínima, `G` geral ou `E` específica. Sem as dimensões em `xDime`, informe a cubagem em `carga.quantidades`.

A primeira montagem falha de propósito: o fluxo é obrigatório no aéreo. Com ele, o CT-e é autorizado:

```ts exemplos/aereo.ts
const entrada: DadosCte = {
  ...semModal,
  aereo,
  complemento: { fluxo: { xOrig: 'CGB', passagens: ['BSB'], xDest: 'GRU' } },
};
const { cteProc } = await autorizar(entrada);
console.log('modal:', /<modal>(\d+)/.exec(cteProc)?.[1]);
await writeFile('dacte-aereo.pdf', gerarPdf(dacte(cteProc)));
```

```text saída de aereo.ts
complemento.fluxo.xOrig | o modal aéreo exige a sigla do aeroporto de origem e do de destino
complemento.fluxo.xDest | o modal aéreo exige a sigla do aeroporto de origem e do de destino
modal: 02
```

## Os outros grupos

Estes são os campos obrigatórios. Os opcionais e a explicação de cada código estão nos tipos `Aquaviario`, `Ferroviario`, `Dutoviario` e `Multimodal`, exportados por `@sinete/cte`, e o editor os mostra ao preencher.

| Grupo | Campos obrigatórios |
|---|---|
| `aquaviario` | `vPrest` (base do adicional de frete da Marinha Mercante, AFRMM), `vAFRMM`, `xNavio`, `direc` (`N`, `L`, `S` ou `O`) e `irin`, o identificador do navio, de até 10 caracteres |
| `ferroviario` | `tpTraf` (`0` próprio, `1` mútuo, `2` rodoferroviário, `3` rodoviário) e `fluxo`, o número do contrato com o cliente, de até 10 caracteres. O tráfego mútuo exige também `trafegoMutuo`, com `respFat` (quem fatura) e `ferrEmi` (quem emite), `1` ferrovia de origem ou `2` de destino, e `vFrete`. Se a de origem fatura, é ela quem emite. Se a de destino fatura, informe `chCTeFerroOrigem`, a chave do CT-e da ferrovia de origem |
| `dutoviario` | `dIni` e `dFim`, as datas da prestação |
| `multimodal` | `COTM` e `indNegociavel` (`0` não negociável, `1` negociável) |

**Confira estes campos antes de montar.** Quando falta um deles, a ocorrência pode citar só o grupo, com `filhos fora da ordem, faltando ou sobrando`, sem dizer qual. Em TypeScript, o compilador acusa o campo pelo nome.

O serviço de um trecho dentro de um transporte multimodal usa `tpServ: '4'` e as chaves dos CT-e do operador em `multimodais`. O tomador dele é o operador, `expedidor` e `recebedor` são obrigatórios, e o CT-e não leva `documentos`.

## Veja também

- [Emitir o CT-e Simplificado](simplificado.md), nos modais rodoviário, aéreo e aquaviário.
