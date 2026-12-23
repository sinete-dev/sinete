# Como informar o IBS e a CBS

O IBS (Imposto sobre Bens e Serviços) e a CBS (Contribuição sobre Bens e Serviços) são os tributos da reforma tributária do consumo, previstos na Lei Complementar 214/2025. No sinete, cada documento trata deles conforme seu leiaute: na NF-e (Nota Fiscal Eletrônica), você classifica o item e o sinete calcula os grupos; na NFS-e Nacional (Nota Fiscal de Serviço Eletrônica), você informa a classificação e os indicadores da operação, e a Sefin Nacional, o serviço de autorização, calcula os tributos. Esta página cobre os dois documentos e explica como chegar à classificação a partir dos dados da operação.

## NF-e: classificar o item e deixar o sinete calcular

Cada item leva a classificação em `impostos.ibsCbs.classificacao`: o CST (Código de Situação Tributária), o `cClassTrib` (código de classificação tributária) do cadastro do item e a base de cálculo. Por padrão, a montagem (`montarNfe`, também usada pelo emissor) usa a calculadora do sinete. Ela consulta os dados do `@sinete/ibs-cbs-dados`, extraídos das fontes oficiais, incluindo a Calculadora da Receita Federal, e as alíquotas oficiais disponíveis para a data do fato gerador, o momento da operação que dá origem ao tributo. Antes de montar a nota, confere o resultado pelas regras de validação da Nota Técnica (NT) 2025.002 aplicáveis à data de emissão e ao ambiente.

```ts
import type { DadosNfe } from 'sinete/nfe';

const item: DadosNfe['itens'][number] = {
  produto: { cProd: '1', xProd: 'PARAFUSO', NCM: '73181500', CFOP: '5102', uCom: 'UN', qCom: '10', vUnCom: '1.00' },
  impostos: {
    icms: { CST: '00', orig: '0', pICMS: '18' },
    pis: { CST: '07' },
    cofins: { CST: '07' },
    ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '10.00' } },
  },
};
```

- **Base.** Nas regras usadas pelo sinete, a composição da base de cálculo (NT 2025.002, regra UB16-10) consta como "implementação futura, aguardando orientação normativa". Por isso, o sinete não presume uma base: sem `vBC` na classificação e sem a função `base` nas opções, o item gera a ocorrência `ibscbs_base_ausente`.
- **Base por função.** Para não repetir a conta em todo item, passe `base` na calculadora. Ela recebe os valores do item já calculados, como objetos `Decimal`, e os dados da nota. A função é usada quando a classificação não informa `vBC`:

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';
import { calculadoraIbsCbs } from 'sinete/nfe';

const ibsCbs = calculadoraIbsCbs({ base: (item) => item.vProd.minus(item.vDesc).toFixed(2) });
const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir, montagem: { ibsCbs } });
```

- **Datas.** A data do fato gerador determina os dados e as alíquotas; a data de emissão determina quais regras da NT já estão implantadas no ambiente. Os dois relógios vêm do `ContextoDeTempo`; sem fato gerador explícito, vale a data da emissão.
- **Janeiro e fevereiro de 2027.** As alíquotas dependem do regime escolhido em `regimeDaVirada`, explicado na [seção própria](#janeiro-e-fevereiro-de-2027).
- **Local da operação.** O sinete usa `cMunFGIBS`, o código do município do fato gerador informado na nota (campo B12a), quando consegue identificar sua unidade federativa (UF). Caso contrário, usa o destino da mercadoria: primeiro o endereço de entrega, depois o endereço do destinatário, conforme o critério de local da entrega da LC 214/2025, art. 11. Sem destino ou com destino no exterior, usa o município e a UF do emitente.
- **Alíquota não publicada.** Uma alíquota necessária ao cálculo que não está disponível no provedor nunca vira zero: a calculadora retorna a ocorrência `ibscbs_aliquota_desconhecida`, e a nota não é montada. Para simular, ou para emitir com uma alíquota já publicada que o pacote ainda não traz, informe as alíquotas (`calculadoraIbsCbs({ aliquotas })`, com `comAliquotasInformadas` do `sinete/nfe/ibs-cbs`). A montagem não recusa por isso; a nota montada traz em `aliquotasInformadas` cada alíquota que veio de fora da tabela oficial (item, tributo, valor e motivo), e o `@sinete/emissor` registra um aviso no log. No resultado do motor de cálculo avulso, `simulado` indica o uso de alíquotas informadas.
- **Grupo pronto.** Se outro sistema já calcula, mande o grupo do leiaute em `ibsCbs.grupo` no lugar da classificação; a calculadora não roda para esse item. Em janeiro e fevereiro de 2027, o total segue `regimeDaVirada`, e um grupo com as alíquotas do outro regime gera a ocorrência `ibscbs_regime_divergente`.
- **Bem de capital usado.** Com `indBemMovelUsado` 2 (venda) ou 3 (revenda) no produto, informe em `classificacao.gRedBC` a redução da base já apurada. O `vBC` continua sendo a base cheia. O grupo passa a ser exigido em produção a partir de 22/03/2027.
- **Zona Franca de Manaus e áreas de livre comércio.** `classificacao.gALCZFMCBS` zera a CBS da operação entre empresas da mesma área e informa a que valeria fora dela. O emitente precisa do `ISUFEmit`.
- **Transição do art. 408.** `classificacao.indTransicao408: '1'` zera a CBS do fornecimento ainda tributado pelo PIS e pela Cofins.
- **Perda em estoque.** Na nota de débito 07, informe `classificacao.gEstornoCred` com os valores estornados e o dia da perda (`dPerda`).
- **Crédito presumido, diferimento e devolução de tributos.** Para informar esses valores, use o grupo pronto. A classificação aceita `cCredPres`, mas a calculadora padrão retorna `ibscbs_nao_suportado` quando ele é informado, pois precisa dos percentuais de crédito por tributo. A classificação não tem campos para informar percentuais de diferimento nem de devolução de tributos.

As ocorrências do IBS/CBS voltam como as outras da montagem: `ErroDeValidacao` no emissor e `ocorrencias` no `montarNfe`. As ocorrências de um item apontam para `itens[n].impostos.ibsCbs` ou seus campos, com índice iniciado em zero. Alíquota desconhecida sai uma vez só, no primeiro item que precisa dela. Há também ocorrências em outros caminhos: violações das regras de totalização apontam para `total.IBSCBSTot`. A propriedade `origem` vale `entrada` quando a ocorrência aponta um valor informado na nota e `montagem` quando decorre do cálculo ou dos dados usados pelo sinete. As violações das regras da NT usam o código `ibscbs_regra_nt`, com a identificação da regra, o código de rejeição e a fonte na mensagem. Veja [como tratar as ocorrências de validação](ocorrencias-de-validacao.md).

## Janeiro e fevereiro de 2027

A LC 214/2025 cobra a CBS e muda o IBS em 01/01/2027. Na ADI 8.053 (decisão de 21/12/2026, sujeita ao referendo do Plenário), o Supremo Tribunal Federal (STF) manteve o regime de 31/12/2026 até 28/02/2027, com a cobrança a partir de 01/03/2027. A NT 2025.002 v1.61 é anterior à decisão e ainda pede as alíquotas de 2027 em janeiro. Enquanto a NT não muda, quem emite escolhe o regime, num valor só:

| `regimeDaVirada` | CBS | IBS da UF e do Município | Somam no `vNFTot` | O que o texto da NT v1.61 recusa na nota comum |
| --- | --- | --- | --- | --- |
| `'2026'` (padrão) | 0,9% | 0,1% e 0% | não | 1026 (UB18-10), 1036 (UB37-10) e 1037 (UB56-20) |
| `'2027'` | 10,4% | 0,05% e 0,05% | sim | nada |
| `'misto'` | 0,9% | 0,05% e 0,05% | não | 1037 (UB56-20) |

O padrão segue a decisão do STF. Situação conferida em 23/12/2026.

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({
  pfx,
  senha,
  ambiente: 'producao',
  store,
  aoDecidir,
  montagem: { regimeDaVirada: 'misto' },
});
```

- **O valor vale para a nota inteira.** Cálculo, `vItem`, `vNFTot`, pagamento, troco, compra governamental, crédito presumido e regras da NT usam o mesmo regime. Fora de 01/01 a 28/02/2027, ele não muda nada.
- **O `'misto'` existe por causa do texto das regras.** A UB18-10 e a UB37-10 trazem escrito o percentual do IBS de 2027. A UB56-20 só pede a alíquota "vigente" da CBS, e a vigente até 28/02/2027 é a de 0,9%, pela decisão. Se a SEFAZ atualizar só a tabela da CBS, essa é a combinação que passa.
- **O `'misto'` não soma os tributos no total.** É interpretação do sinete: a CBS ainda não é cobrada, e nenhuma regra da NT confere a soma nesse período.
- **A montagem não recusa pelo regime.** O resultado traz `virada`, com o regime usado e, em `recusasPelaNt`, as rejeições que o texto da NT prevê. O emissor avisa no log. Os itens com grupo pronto não são conferidos e saem em `itensNaoConferidos`. Com `recusasPelaNt` vazio, a nota ainda pode ser recusada por outro motivo.
- **Devolução e complemento.** Com o regime `'2027'`, o grupo pronto pode repetir as alíquotas de 2026 da nota de origem. Para devolver uma nota de janeiro emitida no regime `'2027'`, passe `'2027'` também na devolução.
- **Calculadora própria.** Ela recebe o regime em `nota.regimeDaVirada` e precisa segui-lo. Grupo com alíquotas de outro regime gera a ocorrência `ibscbs_regime_divergente`.
- **Operação de fevereiro emitida em março.** O regime vale pelo fato gerador. A NT olha a emissão, e a recusa prevista sai em `recusasPelaNt`.
- **Operação de dezembro emitida em janeiro.** O cálculo usa as alíquotas de 2026, e só o regime `'2026'` monta a nota. Nos outros dois, a montagem recusa, como a NT.
- **Combustível com tributação monofásica.** O grupo pronto só com `gIBSCBSMono` não é comparado com o regime, porque não traz alíquota percentual. Confira que ele foi calculado no regime escolhido, ou o total sai diferente do grupo.
- **Imposto Seletivo.** O regime não trata dele. O `vIS` informado soma no total desde 01/01/2027, pela NT, embora a decisão do STF também adie a cobrança. Não informe o grupo antes de 01/03/2027.
- **Pagamento.** No regime `'2027'`, o total da NFC-e inclui IBS e CBS desde 01/01, e o caixa precisa cobrar esse valor.
- **Uso avulso.** `calcular`, `validar`, `dataset.em` e os provedores de alíquota recebem o regime à parte. Passe o mesmo valor em todos.
- **Prévia.** `montarNfe` fora do emissor não conhece as opções dele. Repita `regimeDaVirada`, ou a prévia sai diferente da nota.

## Chegar ao CST e ao `cClassTrib`

Se o cadastro do item não tem a classificação, `determinar` (em `sinete/nfe/ibs-cbs`) elimina candidatos com base nos dados oficiais e nas regras legais implementadas. Quando essas regras não determinam a classificação, consulta resolvedores, funções que podem usar o cadastro do item, uma pergunta ao usuário ou uma fila de revisão. Por padrão, tenta a classificação do cadastro, escolhe se restou um único candidato ou retorna uma pergunta com as opções restantes. Cada decisão registra sua proveniência: quem decidiu, quando e com qual versão dos dados.

```ts
import { relogioFixo, contextoDeTempo } from 'sinete/core';
import { carregarDatasetEmbarcado } from 'sinete/nfe';
import { determinar, idDaPergunta } from 'sinete/nfe/ibs-cbs';

const opts = {
  dataset: await carregarDatasetEmbarcado(),
  tempo: contextoDeTempo({ emissao: relogioFixo('2026-10-10T12:00:00-03:00') }),
};
const fatos = { modelo: 55, tipo: 'venda', itens: [{ n: 1, ncm: '10063021', descricao: 'arroz' }] } as const;

const primeira = await determinar(fatos, opts);
console.log(primeira.itens[0]?.pendente); // pergunta com os cClassTrib possíveis

const decidida = await determinar(fatos, { ...opts, respostas: { [idDaPergunta(1)]: '200003' } });
console.log(decidida.itens[0]?.decidido?.procedencia); // quem decidiu, quando e com que versão dos dados
```

Um fato desconhecido não exclui candidatos por si só: sem NCM (Nomenclatura Comum do Mercosul, o código de classificação da mercadoria), a aplicabilidade pelo anexo correspondente da LC 214/2025 não é conferida. Quando uma regra legal exige códigos que os dados oficiais já excluíram, o resultado registra um conflito e deixa o item sem candidato. A regra não ignora a restrição para escolher uma classificação.

## NFS-e Nacional: só a classificação

Na DPS (Declaração de Prestação de Serviços, enviada para gerar a NFS-e), o grupo `ibsCbs` leva a classificação e os indicadores da operação. Também permite informar, quando aplicáveis, o código de crédito presumido, a classificação da tributação regular e os percentuais de diferimento, que adiam parte do recolhimento. A base, as alíquotas e os valores do IBS estadual e municipal e da CBS são calculados pela Sefin e vêm na NFS-e gerada (NT SE/CGNFS-e 004). O sinete não calcula esses tributos na NFS-e.

```ts
import type { DadosDps } from 'sinete/nfse';

const ibsCbs: DadosDps['ibsCbs'] = {
  cIndOp: '100301', // código indicador da operação (Anexo C, 6 dígitos)
  indDest: '0', // o destinatário é o próprio tomador
  classificacao: { CST: '000', cClassTrib: '000001' },
};
```

O grupo está presente nos dois pacotes de esquemas XML da NFS-e usados pelo sinete: `nfse/1.01-20260209` e `nfse/1.01-20260727`. O sinete escolhe o pacote pela data de emissão e pelo ambiente, conforme sua tabela de vigências. No leiaute 1.02 (`versaoLeiaute: '1.02'`), a entrada é a mesma, e o sinete grava a finalidade e o destinatário no lugar novo.

## Outros documentos e uso avulso

O motor (`sinete/ibs-cbs` ou `@sinete/ibs-cbs`) calcula sem depender da montagem de um documento específico: recebe uma operação classificada e devolve os grupos `IBSCBS` dos itens e o total `IBSCBSTot`. A saída segue os nomes dos grupos da NT 2025.002, e o modelo do documento informado na entrada é usado para conferir se o `cClassTrib` pode ser aplicado. Serve a sistemas de gestão (ERP) e de ponto de venda (PDV) que simulam carga tributária ou conferem uma nota recebida sem emitir, além de poder apoiar integrações com outros documentos da reforma. Veja a [referência do `@sinete/ibs-cbs`](../referencia/ibs-cbs.md).

## Armadilhas

- **Base presumida por conta própria.** Como a composição da base pela UB16-10 não está implementada nas regras usadas pelo sinete, você precisa fornecer a base; documente de onde ela vem no seu sistema.
- **Relógio único.** Reprocessar uma nota antiga com o relógio de hoje pode trocar os dados e as alíquotas aplicáveis. Passe o fato gerador da operação (`contextoDeTempo({ emissao, fatoGerador })`).
- **Dataset trocado sem verificação.** Para carregar um novo conjunto de dados sem atualizar o pacote, verifique o pacote de dados com `conferirDataset` antes de chamar `carregarDataset`. A verificação confere os hashes das tabelas e do conjunto contra o manifesto.

## Veja também

- [Emitir a NFS-e](nfse.md).
- Referência: [`@sinete/nfe`](../referencia/nfe.md), [`@sinete/ibs-cbs`](../referencia/ibs-cbs.md) e [`@sinete/ibs-cbs-dados`](../referencia/ibs-cbs-dados.md).
