# Como emitir o CT-e Simplificado

O CT-e Simplificado reúne várias prestações para um tomador só, com uma UF de início e uma de fim (NT 2024.002). Serve quando há diversos remetentes ou destinatários e um só pagador. O programa desta página é `simplificado.ts`.

## 1. Monte com `montarCteSimplificado`

```ts exemplos/simplificado.ts
import { writeFile } from 'node:fs/promises';
import type { DadosCteSimplificado } from '@sinete/cte';
import { assinarCte, montarCteSimplificado } from '@sinete/cte';
import { dacte, gerarPdf } from '@sinete/cte/da';
import { chaveDaNfe, dados, destinatario, emitente } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { assinador, cliente, opcoes } = await prepararSimulador();

const inicio = { cMun: '5103403', xMun: 'CUIABA' };
const entrada: DadosCteSimplificado = {
  serie: dados.serie,
  nCT: 20,
  CFOP: dados.CFOP,
  natOp: dados.natOp,
  emitente,
  ufInicio: 'MT',
  ufFim: 'SP',
  tomador: { ...destinatario, papel: 'destinatario', indIEToma: '1' },
  carga: {
    vCarga: '150000.00',
    proPred: 'SOJA EM GRAOS',
    quantidades: [{ cUnid: '01', tpMed: '03', qCarga: '30000' }],
  },
  prestacoes: [
    {
      inicio,
      fim: { cMun: '3550308', xMun: 'SAO PAULO' },
      vPrest: '4000.00',
      nfe: [{ chave: chaveDaNfe(1) }],
    },
    {
      inicio,
      fim: { cMun: '3509502', xMun: 'CAMPINAS' },
      componentes: [
        { xNome: 'FRETE PESO', vComp: '1000.00' },
        { xNome: 'PEDAGIO', vComp: '50.50' },
      ],
      nfe: [{ chave: chaveDaNfe(2) }, { chave: chaveDaNfe(3) }],
    },
  ],
  impostos: { icms: { CST: '00', vBC: '5050.50', pICMS: '12' } },
  rodoviario: dados.rodoviario,
};
```

O que muda em relação ao [CT-e normal](emitir.md):

- **Não há remetente nem destinatário.** Só o tomador, com os dados completos e o `papel` dele na prestação.
- **Cada entrega é um item de `prestacoes`**, com os municípios, o valor (`vPrest` ou os `componentes`) e as NF-e dela.
- **O total sai da soma.** O ICMS é um só, sobre o total.
- **`tpMed` é um código** do leiaute, e não texto livre. `03` é o peso bruto aferido.
- **IBS e CBS vão em cada prestação**, em `ibsCbs`, e não em `impostos`. Informe em todas as prestações ou em nenhuma. Do emitente do regime normal (`CRT` 3), a montagem recusa o preenchimento parcial. Dos outros regimes ela aceita, e o total fica só com as prestações preenchidas.

## 2. Autorize e imprima

```ts exemplos/simplificado.ts
const montagem = await montarCteSimplificado(entrada, opcoes);
if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);

const { cteProc } = r.valor;
if (cteProc === undefined) throw new Error('protocolo sem o resumo do conteúdo: consulte a chave com o XML');
console.log(r.cStat, /^<\w+/.exec(cteProc)?.[0], '| total', /<vTPrest>([\d.]+)/.exec(cteProc)?.[1]);
await writeFile('dacte-simplificado.pdf', gerarPdf(dacte(cteProc)));
```

```text saída de simplificado.ts
100 <cteSimpProc | total 5050.50
```

`assinarCte`, `autorizar`, `consultar`, os eventos e `dacte` são os mesmos. O cliente vê que a raiz é `CTeSimp` e escolhe o serviço. O documento a guardar vem em `cteProc`, e a raiz dele é `cteSimpProc`.

## Armadilhas

- **Complementar.** Não existe para o Simplificado. Para corrigir valor, substitua por outro Simplificado, com `substituicao`, depois do [desacordo do tomador](complementar-e-substituir.md).
- **Modais.** Só rodoviário, aéreo e aquaviário.
- **Subcontratação e redespacho.** Com `tpServ` `1` ou `2`, cada prestação leva `cteAnteriores` no lugar de `nfe`.
- **UFs diferentes.** Todas as entregas terminam na mesma UF. Para outra, emita outro CT-e.

## Veja também

- [Informar IBS e CBS](ibs-cbs.md).
