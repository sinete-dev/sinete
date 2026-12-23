# Como baixar as NFS-e recebidas

O Ambiente de Dados Nacional (ADN) guarda as NFS-e e os eventos do padrão nacional e os distribui a quem figura neles como emitente, tomador ou intermediário. Cada documento recebe um NSU (número sequencial único) na fila do interessado, e a consulta devolve os que vêm depois do NSU informado. O sinete faz a consulta, abre os documentos e percorre a fila. O cursor, que é o último NSU já guardado, fica no banco da aplicação.

**O que não foi conferido.** A implementação segue o Manual de Contribuintes das APIs do ADN v1.1 (03/11/2026) e foi testada só contra o simulador. Nada foi enviado ao ADN. Os nomes dos campos da resposta vêm de uma cópia do Swagger publicada por terceiro, porque o oficial exige certificado. Veja no fim da página o que o manual não define.

## Sincronizar

O exemplo roda inteiro contra o simulador: emite uma nota, põe na fila um documento que o sinete não sabe ler, cancela a nota e baixa tudo como o tomador, por procuração.

```ts completo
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
import type { DocumentoDistribuidoNfse } from 'sinete/nfse';
import { sincronizarDistribuicao } from 'sinete/nfse';

const prestador = '11222333000181';
const tomador = '44555666000181';
const relogio = relogioManual('2026-09-26T10:00:00-03:00');
const ac = await certificadoSintetico({ relogio, papel: 'ac' });
const servidor = await certificadoSintetico({ relogio, papel: 'servidor', emissor: ac });
const titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: prestador, emissor: ac });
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
  distribuicao: { tamanhoDoLote: 2, procuracoes: [{ de: { CNPJ: tomador }, para: { CNPJ: prestador } }] },
});
const emissor = await criarEmissorNfse({
  pfx: pfxSintetico(titular, 'senha-de-teste', { cadeia: [ac] }),
  senha: 'senha-de-teste',
  ambiente: 'homologacao',
  relogio,
  store: criarMemoriaStore({ relogio }),
  aoDecidir: () => {},
  transporte: () => redirecionarNfseParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM),
});

const d = await emissor.emitir('servico-1', {
  serie: '1',
  nDPS: '1',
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
sim.distribuir({ interessado: { CNPJ: tomador }, tipoDocumento: 'TIPO_NOVO', xml: '<novo/>' });
await emissor.cancelar({ chave: d.protocolo.chaveAcesso, cMotivo: '1', xMotivo: 'Erro na emissão da nota' });

// Faz o papel do banco: os documentos e o cursor.
const banco = { ultNSU: '0', documentos: [] as DocumentoDistribuidoNfse[] };

const fim = await sincronizarDistribuicao(emissor.cliente, {
  ultNSU: banco.ultNSU,
  interessado: { CNPJ: tomador },
  aoReceber: async (lote) => {
    // Na aplicação, as duas gravações vão na mesma transação. De um `outro` sem `xml`, guarde `arquivoXml` e `motivo`.
    for (const doc of lote.documentos) {
      if (doc.tipo === 'nfse') console.log(doc.NSU, 'nota', doc.nfse.infNFSe.nNFSe);
      else if (doc.tipo === 'evento') console.log(doc.NSU, 'evento', doc.evento.tpEvento);
      else console.log(doc.NSU, 'guardar e avisar:', doc.motivo);
      banco.documentos.push(doc);
    }
    banco.ultNSU = lote.ultNSU;
  },
});
console.log(fim.motivo, fim.ultNSU, banco.documentos.length);
await emissor.fechar();
```

A saída tem uma linha por documento e termina com `fim 3 3`.

- **Transação.** Grave os documentos e `lote.ultNSU` juntos. O próximo lote só é pedido depois que `aoReceber` termina, e um erro dela interrompe o laço. Se o processo cair, a próxima rodada recomeça do cursor gravado e recebe só o que faltou.
- **Como terminou.** `motivo` é `fim` (não há mais documentos), `limite` (chegou a `maxLotes`) ou `recusado`, com a recusa do ADN em `recusa.cStat` e `recusa.xMotivo`. Falha de rede e resposta fora do contrato são exceção, inclusive um HTTP 429, e o que já foi gravado continua valendo.
- **Um processo por interessado.** O sinete não trava a fila. Dois processos com o mesmo cursor baixam os mesmos documentos.

## Documentos do lote

- **`nfse`**: `xml` é a nota como veio e `nfse`, sua leitura. São lidas as versões 1.00, 1.01 e 1.02 do leiaute. Guarde o `xml`, sem reserializar.
- **`evento`**: cancelamento (`101101`), substituição (`105102`), manifestação (`203202`, por exemplo) e os outros, com o código em `evento.tpEvento` e a nota em `evento.chaveAcesso`. A NFS-e não muda depois de emitida: o cancelamento chega como evento, com outro NSU.
- **`outro`**: o que o sinete não sabe ler, como um tipo ou uma versão nova do leiaute, um arquivo que não abre ou uma chave que não confere. O lote continua e o cursor passa por ele. Guarde `xml`, ou `arquivoXml` quando não há `xml`, e o `motivo`, para reler depois de atualizar o pacote.

A assinatura dos documentos não é conferida. Para isso, use `conferirAssinatura` de `sinete/core/xml`.

## De quem são os documentos

`interessado` é o CNPJ ou o CPF consultado, e o certificado do canal é o de quem consulta:

- **O próprio titular do certificado.** O manual diz que, sem `interessado`, vale o titular. Informe mesmo assim: um terceiro relatou que o ADN de produção recusa a consulta sem o CNPJ, com HTTP 400 e a lista de erros vazia.
- **Outro CNPJ com a mesma base**, como uma filial. Não precisa de procuração. Cada CNPJ é uma consulta própria, então guarde um cursor para cada um.
- **Outra inscrição.** Precisa de procuração para o titular do certificado, cadastrada por quem outorga no Portal de Serviços da Receita Federal. Sem ela, a recusa é E2245.

`tipoConsulta`, no lote, diz como o ADN autorizou: `InscricaoCertificado`, `CnpjBase` ou `Procuracao`.

## Consultas avulsas

- `emissor.cliente.distribuicaoDFe({ ultNSU }, { interessado })` faz uma consulta só. Fim da fila é `autorizado` com `documentos` vazio.
- `emissor.cliente.distribuicaoDFe({ NSU }, { interessado })` pede um documento só, para reler um que faltou.
- `emissor.cliente.distribuicaoEventos(chave)` traz todos os eventos de uma NFS-e. Se a nota não referencia o titular do certificado, a recusa é E2241.

## O que o manual não define

- **Tamanho do lote.** Não conclua que a fila acabou porque vieram poucos documentos: só o lote vazio diz isso.
- **Limite de consumo e espera depois do fim da fila.** O manual dos municípios (v2.1, 23/11/2026), que é de outra API, pede no mínimo uma hora depois do fim da fila. Na falta de regra própria, é um intervalo prudente.
- **CNPJ com letras** na consulta, e o que `{ NSU }` devolve: o Swagger diz que o NSU é exclusivo, e o E2230 fala do NSU informado. Confira o `NSU` do documento recebido.

O código do fim da fila também diverge entre as fontes: E2220 no manual e E2215 no Anexo IV (v1.00, 16/12/2026). O sinete aceita os dois.

## Veja também

- [Confirmar ou rejeitar uma NFS-e recebida](nfse-manifestacao.md).
- [Emitir a NFS-e Nacional](nfse.md).
- [Cancelamento](cancelamento.md).
- Referência: [`@sinete/nfse`](../referencia/nfse.md) e [`@sinete/sefaz-sim`](../referencia/sefaz-sim.md).
