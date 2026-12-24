# Como confirmar o serviço de transporte e alterar o pagamento no MDF-e

Dois eventos do MDF-e tratam do contrato entre quem transporta e quem contrata:

| Evento | Quem registra | Método do cliente |
| --- | --- | --- |
| 110117, confirmação do serviço de transporte | o contratante, com o certificado dele | `confirmarServicoTransporte` |
| 110118, alteração do pagamento do serviço | o emitente do MDF-e | `alterarPagamentoServico` |

Os dois só valem no modal rodoviário e não mudam a situação do MDF-e. O encerramento na chegada continua obrigatório.

**O que não foi conferido.** As regras vêm do Manual de Orientação do Contribuinte (MOC MDF-e 3.00b, Visão Geral, itens 6.6 e 6.7) e do XSD. O exemplo foi testado só contra o simulador, e nada foi enviado à SEFAZ.

## Alterar e confirmar

O exemplo roda inteiro contra o simulador: a transportadora emite o MDF-e com o frete a prazo, muda as parcelas, e o contratante confirma o serviço.

```ts completo
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  pfxSintetico,
  redirecionarParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import { relogioManual } from 'sinete/core';
import { criarEmissorMdfe } from 'sinete/emissor/mdfe';
import { criarMemoriaStore } from 'sinete/emissor/memoria';
import type { PagamentoFrete } from 'sinete/mdfe';
import { montarChaveAcesso } from 'sinete/validators';

const transportadora = '11222333000181';
const contratante = '44555666000181';
const relogio = relogioManual('2026-09-26T10:00:00-04:00');
const sim = criarSefazSim({ relogio, uf: 'MT' });
const ac = await certificadoSintetico({ relogio, papel: 'ac' });
const criar = (titular: CertificadoSintetico) =>
  criarEmissorMdfe({
    pfx: pfxSintetico(titular, 'senha-de-teste', { cadeia: [ac] }),
    senha: 'senha-de-teste',
    ambiente: 'homologacao',
    relogio,
    store: criarMemoriaStore({ relogio }),
    aoDecidir: () => {},
    transporte: () => redirecionarParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM),
  });
const daTransportadora = await criar(
  await certificadoSintetico({ relogio, papel: 'titular', cnpj: transportadora, emissor: ac }),
);
const doContratante = await criar(
  await certificadoSintetico({ relogio, papel: 'titular', cnpj: contratante, emissor: ac }),
);

const pagamento: PagamentoFrete = {
  CNPJ: contratante,
  componentes: [{ tpComp: '04', vComp: '4000.00' }],
  indPag: '1',
  parcelas: [{ dVenc: '2026-10-10', vParcela: '4000.00' }],
  banco: { PIX: 'pix-de-teste@exemplo.invalid' },
};
const d = await daTransportadora.emitir('viagem-7', {
  tpEmit: '1', // prestador de serviço de transporte
  serie: 1,
  nMDF: 7,
  emitente: {
    CNPJ: transportadora,
    IE: '00130000019',
    xNome: 'TRANSPORTADORA DE TESTE',
    endereco: { xLgr: 'RODOVIA DE TESTE', nro: 'KM 10', xBairro: 'CENTRO', cMun: '5103403', xMun: 'CUIABA', UF: 'MT' },
  },
  ufIni: 'MT',
  ufFim: 'GO',
  carregamento: [{ cMun: '5103403', xMun: 'CUIABA' }],
  rodoviario: {
    RNTRC: '12345678',
    ciot: [{ CIOT: '123456789012', CNPJ: transportadora }],
    contratantes: [{ CNPJ: contratante, xNome: 'CONTRATANTE DE TESTE' }],
    pagamentos: [pagamento],
    tracao: {
      placa: 'ABC1D23',
      tara: 12000,
      capKG: 40000,
      condutores: [{ xNome: 'CONDUTOR DE TESTE', CPF: '52998224725' }],
      tpRod: '01',
      tpCar: '02',
      UF: 'MT',
    },
  },
  descarregamentos: [
    {
      cMun: '5208707',
      xMun: 'GOIANIA',
      cte: [
        {
          chave: montarChaveAcesso({
            cUF: '51',
            aamm: '2609',
            emitente: transportadora,
            mod: '57',
            serie: 1,
            nNF: 1,
            tpEmis: '1',
            cNF: '10000001',
          }),
        },
      ],
    },
  ],
  seguros: [
    {
      responsavel: { respSeg: '1' },
      seguradora: { xSeg: 'SEGURADORA DE TESTE', CNPJ: contratante },
      nApol: 'APOLICE-1',
      nAver: ['AVERBACAO-1'],
    },
  ],
  produtoPredominante: {
    tpCarga: '05',
    xProd: 'CARGA GERAL',
    NCM: '84713012',
    lotacao: {
      carregamento: { latitude: '-15.600000', longitude: '-56.100000' },
      descarregamento: { latitude: '-16.680000', longitude: '-49.260000' },
    },
  },
  totais: { vCarga: '90000.00', cUnid: '01', qCarga: '28000' },
});
if (d.tipo !== 'autorizado') throw new Error(d.tipo);
const mdfe = { chave: d.id, nProt: d.protocolo.nProt ?? '' };

const alteracao = await daTransportadora.cliente.alterarPagamentoServico({
  ...mdfe,
  nSeqEvento: 1,
  dataEmissao: '2026-09-26',
  pagamento: {
    ...pagamento,
    parcelas: [
      { dVenc: '2026-10-10', vParcela: '1000.00' },
      { dVenc: '2026-11-10', vParcela: '3000.00' },
    ],
  },
});
console.log('alteração', alteracao.tipo);

// Só quem está no MDF-e como contratante confirma. A transportadora é recusada.
for (const [emissor, CNPJ] of [
  [daTransportadora, transportadora],
  [doContratante, contratante],
] as const) {
  const c = await emissor.cliente.confirmarServicoTransporte({ ...mdfe, nSeqEvento: 1, contratante: { CNPJ } });
  console.log('confirmação', c.tipo, c.cStat);
  // Guarde o evento registrado como veio: `c.valor.procEventoMDFe`.
}
await daTransportadora.fechar();
await doContratante.fechar();
```

A saída é:

```text
alteração autorizado
confirmação recusado 748
confirmação autorizado 135
```

## O sequencial do evento

Os dois aceitam de 1 a 99 em `nSeqEvento`, contados à parte em cada tipo.

- **Na alteração**, cada mudança usa o número seguinte.
- **Na confirmação, o número é um só para todos os contratantes do MDF-e.** Se outro já usou o 1, a SEFAZ responde 631 (duplicidade de evento). O 631 também vem quando a sua própria confirmação já foi registrada e a resposta se perdeu, ou voltou 999. Antes de usar o número seguinte, procure a sua com `recuperarEventoRegistrado` e `autor`, como em [Sem resposta](#sem-resposta): o catálogo de regras do MOC não tem uma que barre a segunda confirmação do mesmo contratante.

## A alteração do pagamento

- **Mande o pagamento inteiro**, com componentes, parcelas e dados bancários, e não só o que mudou.
- **Um contratante por evento.** O MOC aceita um grupo de pagamento por evento, e o XSD aceita vários. O sinete segue o MOC, que cabe nos dois. Com dois contratantes, mande dois eventos.
- **As regras do pagamento são as do MDF-e:** componentes somam o contrato, parcelas mais adiantamento também, e nenhuma parcela vence antes da anterior. O que não bate vira `ErroDeValidacao` antes do envio, com o caminho do campo.
- **Data das parcelas.** Nenhuma pode ser anterior à emissão do MDF-e (736), e uma já vencida é aceita. Informe em `dataEmissao` o dia do `dhEmi`. Sem ele, o sinete só confere o mês, que está na chave.
- **Quem o MOC não confere.** Nenhuma regra exige que o contratante do pagamento esteja entre os do MDF-e. Confira antes de enviar.
- `indAltoDesemp`, do pagamento no MDF-e, não existe no evento, e o sinete recusa.

O pagamento da operação do transportador autônomo agregado é outro evento, o 110116 (`pagamentoOperacao`).

## A confirmação do serviço

- `contratante` é um dos CNPJ ou CPF informados em `rodoviario.contratantes`, e o certificado do cliente é o dele. Contratante estrangeiro, informado por `idEstrangeiro`, não tem como assinar.
- O MDF-e cancelado não aceita (218). O encerrado aceita: o MOC não tem regra contra.
- O contratante precisa da chave e do protocolo do MDF-e. Peça o `mdfeProc` à transportadora.

## Sem resposta

Se a conexão cair depois do envio, o método lança `ErroTransporte`, e o evento pode ter sido registrado. O mesmo vale para o desfecho `recusado` com 999 (erro não catalogado), que pode vir depois do registro. Consulte antes de repetir. O MDF-e pode ter vários eventos do mesmo tipo, então diga qual é o seu:

```ts
import { recuperarEventoRegistrado } from 'sinete/mdfe';

const r = await recuperarEventoRegistrado(emissor.cliente, chave, '110117', { autor: { CNPJ: cnpjDoContratante } });
if (r.registrado) await guardarEvento(chave, r.evento.procEventoMDFe);
```

Na alteração, use `'110118'` e `nSeqEvento`, e **confira se o evento encontrado é o seu**. Todas as alterações do MDF-e saem do mesmo emitente e dividem a mesma sequência, então outro processo pode ter usado o número com outro pagamento. Compare o `infPag` de `r.evento.procEventoMDFe` (contratante, valores, parcelas e banco) com o que você enviou. Se for diferente, a sua alteração não foi registrada: envie de novo com o próximo número. Para não chegar a isso, numere as alterações de cada MDF-e num lugar só.

`registrado: false` diz que a consulta não mostrou o evento, e não que ele não existe: consulte de novo antes de reenviar.

## Veja também

- [Emitir e encerrar um MDF-e](mdfe.md).
- Referência: [`@sinete/mdfe`](../referencia/mdfe.md) e [`@sinete/sefaz-sim`](../referencia/sefaz-sim.md).
