# Como confirmar ou rejeitar uma NFS-e recebida

Quem está na NFS-e e não a emitiu pode registrar um evento que a confirma ou a rejeita. É a manifestação. Na nota emitida pelo prestador, quem se manifesta é o tomador ou o intermediário.

**O que não foi conferido.** Os códigos e as regras vêm do Anexo II (v1.01, de 22/01/2026, e v1.02, de 08/12/2026) e do XSD. O exemplo foi testado só contra o simulador, e nada foi enviado à Sefin nem ao ADN. As fontes divergem sobre quem recebe esse evento. Leia [Para onde o evento vai](#para-onde-o-evento-vai) antes de usar em produção.

## Confirmar e rejeitar

O exemplo roda inteiro contra o simulador: o prestador emite duas notas, e o tomador baixa as duas, confirma a primeira e rejeita a segunda.

```ts completo
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarNfseSim,
  pfxSintetico,
  redirecionarNfseParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import { relogioManual } from 'sinete/core';
import { criarMemoriaStore } from 'sinete/emissor/memoria';
import { criarEmissorNfse } from 'sinete/emissor/nfse';
import { sincronizarDistribuicao } from 'sinete/nfse';

const prestador = '11222333000181';
const tomador = '44555666000181';
const relogio = relogioManual('2026-09-26T10:00:00-03:00');
const ac = await certificadoSintetico({ relogio, papel: 'ac' });
const servidor = await certificadoSintetico({ relogio, papel: 'servidor', emissor: ac });
const sim = criarNfseSim({
  relogio,
  assinador: servidor.assinador,
  municipios: [
    {
      cMun: '3550308',
      nome: 'São Paulo',
      servicos: [{ codigo: '01.01.01', aliquotas: [{ aliquota: '2.00', inicio: '2026-01-01' }] }],
    },
  ],
});
const criar = (titular: CertificadoSintetico) =>
  criarEmissorNfse({
    pfx: pfxSintetico(titular, 'senha-de-teste', { cadeia: [ac] }),
    senha: 'senha-de-teste',
    ambiente: 'homologacao',
    relogio,
    store: criarMemoriaStore({ relogio }),
    aoDecidir: () => {},
    transporte: () => redirecionarNfseParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM),
  });
const doPrestador = await criar(await certificadoSintetico({ relogio, papel: 'titular', cnpj: prestador, emissor: ac }));
const doTomador = await criar(await certificadoSintetico({ relogio, papel: 'titular', cnpj: tomador, emissor: ac }));

for (const nDPS of ['1', '2']) {
  const d = await doPrestador.emitir(`servico-${nDPS}`, {
    serie: '1',
    nDPS,
    cLocEmi: '3550308',
    prestador: { CNPJ: prestador, regTrib: { opSimpNac: '3', regApTribSN: '1', regEspTrib: '0' } },
    tomador: { CNPJ: tomador, xNome: 'TOMADOR DE TESTE' },
    servico: {
      local: { cLocPrestacao: '3550308' },
      cTribNac: '01.01.01',
      xDescServ: 'Desenvolvimento de software sob encomenda',
      cNBS: '115021000',
    },
    valores: { vServ: '100.00' },
    tributacao: { issqn: { tribISSQN: '1', tpRetISSQN: '1' }, totTrib: { pTotTribSN: '6.00' } },
  });
  if (d.tipo !== 'autorizado') throw new Error(d.tipo);
}

const recebidas: { chave: string; versaoLeiaute: '1.01' | '1.02' }[] = [];
await sincronizarDistribuicao(doTomador.cliente, {
  ultNSU: '0',
  interessado: { CNPJ: tomador },
  aoReceber: (lote) => {
    for (const doc of lote.documentos) {
      if (doc.tipo !== 'nfse') continue;
      // Quem emitiu escolheu a versão do leiaute, e o evento vai no endereço dela.
      const versaoLeiaute = doc.nfse.versao === '1.02' ? '1.02' : '1.01';
      recebidas.push({ chave: doc.nfse.infNFSe.Id.slice(3), versaoLeiaute });
    }
  },
});
const [boa, estranha] = recebidas;
if (boa === undefined || estranha === undefined) throw new Error('faltou nota na fila');

const autor = { CNPJ: tomador };
const confirmacao = await doTomador.cliente.manifestar(
  { chave: boa.chave, autor, papel: 'tomador', manifestacao: 'confirmacao' },
  { versaoLeiaute: boa.versaoLeiaute },
);
console.log('confirmação', confirmacao.tipo);

const rejeicao = await doTomador.cliente.manifestar(
  {
    chave: estranha.chave,
    autor,
    papel: 'tomador',
    manifestacao: 'rejeicao',
    cMotivo: '9',
    xMotivo: 'Serviço contratado de outra empresa',
  },
  { versaoLeiaute: estranha.versaoLeiaute },
);
console.log('rejeição', rejeicao.tipo);
// Guarde o evento registrado como veio: `rejeicao.valor.xml`.

// A nota confirmada não aceita mais o cancelamento do prestador. A rejeitada aceita.
for (const { chave } of [boa, estranha]) {
  const c = await doPrestador.cliente.cancelar({
    chave,
    autor: { CNPJ: prestador },
    cMotivo: '1',
    xMotivo: 'Erro na emissão da nota',
  });
  console.log('cancelamento', c.tipo, c.cStat);
}
await doPrestador.fechar();
await doTomador.fechar();
```

A saída é:

```text
confirmação autorizado
rejeição autorizado
cancelamento recusado E0840
cancelamento autorizado 100
```

## A versão da nota

Quem se manifesta não escolheu o leiaute da nota. O 1.01 e o 1.02 têm endereços diferentes na produção da Sefin, e sem `versaoLeiaute` o sinete usa a versão configurada no cliente. Passe a versão da nota, que está em `nfse.versao`, no envio e na consulta, como no exemplo.

## Quem pode

`papel` diz em que parte da nota o autor está e escolhe o evento:

| `papel` | Confirmação | Rejeição |
| --- | --- | --- |
| `prestador` | 202201 | 202205 |
| `tomador` | 203202 | 203206 |
| `intermediario` | 204203 | 204207 |

- O autor é a inscrição que está na nota naquele papel. Outra inscrição é recusada com E0813 (CNPJ) ou E0816 (CPF).
- Quem emitiu a nota não se manifesta. O prestador só usa os eventos dele na nota que o tomador ou o intermediário emitiu.
- O certificado que assina é o do autor. O Anexo II não aceita procurador no campo do autor.

## Motivo da rejeição

| `cMotivo` | Significado |
| --- | --- |
| `1` | NFS-e em duplicidade |
| `2` | NFS-e já emitida pelo tomador |
| `3` | Não ocorrência do fato gerador |
| `4` | Erro na responsabilidade tributária |
| `5` | Erro no valor do serviço, nas deduções, no serviço prestado ou na data do fato gerador |
| `9` | Outros |

`xMotivo` tem de 15 a 255 caracteres e é obrigatório com o motivo 9. Sem ele, `manifestar` lança `ErroDeValidacao` antes de enviar.

## O que muda na nota

- **A rejeição não cancela a nota.** Ela registra a divergência, e a nota continua valendo na apuração. O cancelamento depende do emitente ou do município, segundo as [perguntas frequentes](https://www.gov.br/nfse/pt-br/perguntas-frequentes) do portal da NFS-e. Combine a correção com quem emitiu.
- **A confirmação impede o cancelamento** pelo emitente (E0840) e o pedido de análise fiscal para cancelar (E0848). Confirme só depois de conferir a nota.
- **A confirmação também impede a substituição.** O Anexo I a recusa com E0070, e com E0072 depois da confirmação tácita. A planilha de eventos do Anexo II diverge e a permite. O simulador segue o Anexo I.
- **Nota cancelada ou substituída** não recebe manifestação (E0861 na confirmação do tomador e E0866 na rejeição).
- **Mudar de ideia.** A planilha permite confirmar depois de rejeitar, e o contrário, mas a regra E1833 fala em um único evento por parte. O simulador recusa só a repetição do mesmo evento. No ambiente real, conte com uma manifestação só.

## Prazo

O prazo é definido pelo município, e os manuais não dizem qual é nem como consultá-lo. Quando ele vence sem manifestação, o sistema registra a confirmação tácita (205204), que também impede o cancelamento e a substituição pelo emitente. Se a nota estiver errada, não espere.

## Para onde o evento vai

- O Anexo II diz que quem recebe a manifestação é o ADN. A API do ADN para contribuintes, porém, só publica consultas.
- O manual da API da Sefin Nacional (v1.0, de 17/03/2025) diz que `POST /nfse/{chave}/eventos` aceita eventos dos não emitentes, e dá a confirmação do tomador como exemplo.

O sinete usa a rota da Sefin, a única documentada para contribuinte. Não foi conferido se ela aceita o evento, nem o que acontece com a nota gerada por município que tem emissor próprio. Se for recusado, a manifestação também pode ser feita à mão no Portal do Contribuinte, em NFS-e Recebidas.

## Sem resposta

Se a conexão cair depois do envio, `manifestar` lança `ErroTransporte`. Não conclua que o evento falhou. Consulte antes de repetir, com `recuperarEventoRegistrado(emissor.cliente, chave, '203202', 1, { versaoLeiaute })` de `sinete/nfse`, trocando o código pelo do evento enviado. Sem a versão certa, a consulta pode ir ao endereço errado e dizer que o evento não existe. Num reenvio, a recusa E1833 pode ser o seu próprio evento, já registrado: consulte do mesmo jeito. O evento também chega pela distribuição, na fila de todas as partes da nota.

## Veja também

- [Baixar as NFS-e recebidas](nfse-recebidas.md).
- [Emitir a NFS-e Nacional](nfse.md).
- Referência: [`@sinete/nfse`](../referencia/nfse.md) e [`@sinete/sefaz-sim`](../referencia/sefaz-sim.md).
