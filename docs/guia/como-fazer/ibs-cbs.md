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

- **Base.** Nas regras usadas pelo sinete, não há conta para a composição da base de cálculo: a que existia (UB16-10) foi removida pela NT 2026.008, que remete à legislação. Por isso, o sinete não presume uma base: sem `vBC` na classificação e sem a função `base` nas opções, o item gera a ocorrência `ibscbs_base_ausente`.
- **Base por função.** Para não repetir a conta em todo item, passe `base` na calculadora. Ela recebe os valores do item já calculados, como objetos `Decimal`, e os dados da nota. A função é usada quando a classificação não informa `vBC`:

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';
import { calculadoraIbsCbs } from 'sinete/nfe';

const ibsCbs = calculadoraIbsCbs({
  // Exemplo com ICMS e desconto. Frete, seguro, outras despesas e os outros tributos dependem da sua operação.
  base: (item) => item.vProd.minus(item.vDesc).minus(item.vICMS).toFixed(2),
});
const nfe = await criarEmissorNfe({ pfx, senha, ambiente: 'homologacao', store, aoDecidir, montagem: { ibsCbs } });
```

- **Datas.** A data do fato gerador determina os dados e as alíquotas; a data de emissão determina quais regras da NT já estão implantadas no ambiente. Os dois relógios vêm do `ContextoDeTempo`; sem fato gerador explícito, vale a data da emissão.
- **Janeiro e fevereiro de 2027.** As alíquotas dependem do regime escolhido em `regimeDaVirada`, explicado na [seção própria](#janeiro-e-fevereiro-de-2027).
- **Local da operação.** O sinete usa `cMunFGIBS`, o código do município do fato gerador informado na nota (campo B12a), quando consegue identificar sua unidade federativa (UF). Caso contrário, usa o destino da mercadoria: primeiro o endereço de entrega, depois o endereço do destinatário, conforme o critério de local da entrega da LC 214/2025, art. 11. Sem destino ou com destino no exterior, usa o município e a UF do emitente.
- **Alíquota não publicada.** Uma alíquota necessária ao cálculo que não está disponível no provedor nunca vira zero: a calculadora retorna a ocorrência `ibscbs_aliquota_desconhecida`, e a nota não é montada. Para simular, ou para emitir com uma alíquota já publicada que o pacote ainda não traz, informe as alíquotas (`calculadoraIbsCbs({ aliquotas })`, com `comAliquotasInformadas` do `sinete/nfe/ibs-cbs`). A montagem não recusa por isso; a nota montada traz em `aliquotasInformadas` cada alíquota que veio de fora da tabela oficial (item, tributo, valor e motivo), e o `@sinete/emissor` registra um aviso no log. No resultado do motor de cálculo avulso, `simulado` indica o uso de alíquotas informadas.
- **Grupo pronto.** Se outro sistema já calcula, mande o grupo do leiaute em `ibsCbs.grupo` no lugar da classificação; a calculadora não roda para esse item. Em janeiro e fevereiro de 2027, o total segue `regimeDaVirada`, e um grupo com alíquotas que não são as dele gera a ocorrência `ibscbs_regime_divergente`.
- **Bem de capital usado.** Com `indBemMovelUsado` 2 (venda) ou 3 (revenda) no produto, informe em `classificacao.gRedBC` a redução da base já apurada: `vRedBCIBS`, `vRedBCCBS` ou os dois. O `vBC` continua sendo a base cheia. O grupo passa a ser exigido em produção a partir de 22/03/2027.
- **Zona Franca de Manaus e áreas de livre comércio.** `classificacao.gALCZFMCBS` zera a CBS da operação entre empresas da mesma área e informa a que valeria fora dela. O emitente precisa do `ISUFEmit`. O campo é `{ tpALCZFMCBS: '1' }`. Na operação industrial com processo na Suframa, é `{ tpALCZFMCBS: '2', nProcSuframa }`.
- **Transição do art. 408.** `classificacao.indTransicao408: '1'` zera a CBS do fornecimento ainda tributado pelo PIS e pela Cofins.
- **Monofasia de combustíveis (CST 620).** Informe `classificacao.gIBSCBSMono` no lugar do `vBC`. Veja a seção seguinte.
- **Perda em estoque.** Na nota de débito 07, use a CST 410 e `vBC: '0'` (que não sai no XML). Com crédito de IBS e CBS a estornar, o `cClassTrib` é 410030, com `classificacao.gEstornoCred`: os valores estornados (`vIBSEstCred` e `vCBSEstCred`) e o dia da perda (`dPerda`, `AAAA-MM-DD`). Quando a perda só estorna ICMS, o `cClassTrib` é 410029, sem `gEstornoCred`, que a SEFAZ recusa nele a partir de 22/03/2027 (rejeição 1172).
- **Diferimento (CST 510 e 515).** Informe em `classificacao.gDif` o percentual de cada tributo. Veja [Diferimento](#diferimento).
- **Crédito presumido.** Informe em `classificacao.gCredPresOper` o código, a base e os percentuais. Veja [Crédito presumido](#crédito-presumido).
- **Transferência de crédito, ajuste de competência e saldo devedor da Zona Franca.** Veja [Grupos já apurados](#grupos-já-apurados).
- **Devolução de tributos (`gDevTrib`).** Não tem campo: a NT 2025.002 v1.61 não a permite na NF-e nem na NFC-e.

As ocorrências do IBS/CBS voltam como as outras da montagem: `ErroDeValidacao` no emissor e `ocorrencias` no `montarNfe`. As ocorrências de um item apontam para `itens[n].impostos.ibsCbs` ou seus campos, com índice iniciado em zero. Alíquota desconhecida sai uma vez só, no primeiro item que precisa dela. Há também ocorrências em outros caminhos: violações das regras de totalização apontam para `total.IBSCBSTot`. As violações das regras da NT usam o código `ibscbs_regra_nt`, com a identificação da regra, o código de rejeição e a fonte na mensagem. Elas saem com `origem: 'montagem'`, porque a conferência é sobre o grupo já calculado, mesmo quando a causa é um valor que você informou, como um `cClassTrib` que não cabe na nota. A exceção é o tipo da nota de débito (`tpNFDebito`), que sai com `entrada`. Se a sua tela filtra por `entrada`, inclua também esse código. Veja [como tratar as ocorrências de validação](ocorrencias-de-validacao.md).

## Simples Nacional: quando informar o grupo

A obrigação e a rejeição são coisas diferentes:

- **A obrigação** vem dos Atos Conjuntos RFB/CGIBS. A empresa do Simples Nacional que **não** optou pelo regime regular do IBS e da CBS passa a informar o grupo em **01/03/2027**. A data é do Ato nº 7/2026 (§ 1º, II), e o Ato nº 27, de 22/12/2026, a restringiu a quem não é optante. A que optou não tem esse prazo: informa desde 01/01/2027, quando a opção começa a valer. O MEI (CRT 4) não informa o grupo. O comunicado conjunto de 23/12/2026 confirma: o não optante não precisa destacar IBS e CBS até 28/02/2027.
- **A rejeição** pela falta do grupo (UB12-10, 1115) está na NT 2025.002 v1.61 como implementação futura em produção, sem data. A data antiga do Simples, 04/01/2027, foi riscada na v1.51. O Ato nº 27 não muda a NT, e a SEFAZ pode publicar uma data para a rejeição. Acompanhe a NT.

**O CRT não diz qual é o seu caso.** Ele é 1 ou 2 nos dois. Quem optou pelo regime regular informa `emitente.tpRegimeIBSCBS: '1'` (NT 2026.005). Confira a opção com o contador.

**A montagem não avisa quando falta o grupo.** O `montarNfe` e o emissor calculam o grupo dos itens que trazem `ibsCbs`, e deixam passar o item sem ele (a exceção é o emitente sem IE, regra UB12-11). Quem acusa a falta (UB12-10) é o `validar` do `@sinete/ibs-cbs`, chamado por você com o documento: desde 01/01/2027 com `tpRegimeIBSCBS: '1'`, e desde 01/03/2027 sem esse campo. Se você é optante e esquece o campo, nem ele acusa antes de março.

**Atenção nesta versão: não use `classificacao` para o emitente fora do regime regular.** O sinete ainda não olha o `CRT` para escolher os grupos. No `CRT` 1 e no 2 sem `tpRegimeIBSCBS`, e no MEI (`CRT` 4), a `classificacao` monta a tributação comum, e o comprador paga por ela. Nada avisa, e as NTs não trazem rejeição para o grupo errado, então a SEFAZ pode autorizar a nota. A versão seguinte resolve.

- **Quanto.** Na alíquota geral, 10,5% da base a mais no `vNFTot`: 10,4% de CBS e 0,1% de IBS. A CBS é a referência de 10,5% para 2027 ([Resolução do Senado nº 61/2026, art. 1º](https://www2.camara.leg.br/legin/fed/ressen/2026/resolucao-61-10-dezembro-2026-800467-publicacaooriginal-182479-pl.html)) menos 0,1 ponto ([LC 214/2025, art. 347](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm)). O IBS é 0,05% do estado e 0,05% do município (art. 344).
- **Desde quando.** Fato gerador a partir de 01/03/2027, ou de 01/01/2027 com `regimeDaVirada: '2027'`. Em 01/03 começam duas coisas: a obrigação de informar o grupo para quem é do Simples sem o regime regular ([Ato Conjunto RFB/CGIBS nº 4/2026, art. 1º, § 1º, na redação do nº 27](https://cgibs.gov.br/upload/arquivos/202612/23212123-ato-conjunto-rfb-cgibs-27pdf-261223-212048.pdf)) e a cobrança da CBS, pela decisão do STF na ADI 8.053.
- **O que não está confirmado.** A decisão do STF ainda depende do referendo do Plenário, e a data da cobrança pode mudar. Situação conferida em 24/12/2026.

O que informar em cada item, pela [NT 2026.005 v1.01](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=), item 2.3:

| Emitente | `impostos.ibsCbs` |
| --- | --- |
| `CRT` 1 sem o regime regular | `grupo` só com o `gTribSN`, com IBS e CBS |
| `CRT` 2 sem o regime regular | `grupo` com o `gIBSCBS`, com a CBS zerada, e o `gTribSN`, só com a CBS |
| MEI (`CRT` 4) | não informe |
| `CRT` 1 ou 2 com o regime regular | `classificacao`, como no regime normal, e `tpRegimeIBSCBS: '1'` no emitente |

```ts
import type { DadosNfe } from 'sinete/nfe';

type IbsCbs = NonNullable<DadosNfe['itens'][number]['impostos']['ibsCbs']>;

// Os percentuais do Simples são só um exemplo. Os seus vêm da contabilidade.
// O IBS do `crt2` é o de fatos geradores a partir de 01/03/2027.
const crt1: IbsCbs = {
  grupo: {
    CST: '000',
    cClassTrib: '000001',
    gTribSN: { gIBSSN: { pIBSSN: '0.10', vIBSSN: '0.10' }, gCBSSN: { pCBSSN: '1.00', vCBSSN: '1.00' } },
  },
};
const crt2: IbsCbs = {
  grupo: {
    CST: '000',
    cClassTrib: '000001',
    gIBSCBS: {
      vBC: '100.00',
      gIBSUF: { pIBSUF: '0.05', vIBSUF: '0.05' },
      gIBSMun: { pIBSMun: '0.05', vIBSMun: '0.05' },
      vIBS: '0.10',
      gCBS: { pCBS: '0.00', vCBS: '0.00' },
    },
    gTribSN: { gCBSSN: { pCBSSN: '1.00', vCBSSN: '1.00' } },
  },
};
```

- **`CRT` 2 em janeiro e fevereiro de 2027.** O destaque não é obrigatório até 28/02/2027. Se você informar o grupo, o IBS dele segue o regime: 0,05% da UF e 0,05% do município no padrão, no `'2027'` e no `'misto'`, 0,1% e 0% no `'2026'`. Trocado, a montagem recusa com `ibscbs_regime_divergente`.
- **O total.** O `gTribSN` não soma: a nota do `CRT` 1 fica com o preço da mercadoria. A do `CRT` 2 soma só o IBS, a partir de 01/03/2027, ou de 01/01/2027 no `'2027'`. Confira o `vNFTot` antes de emitir a primeira.
- **O sinete não confere as contas do `gTribSN`.** As alíquotas efetivas e os valores são seus.
- **Três casos seguem outra regra.** O combustível da monofasia (CST 620) não leva `gTribSN`. A devolução e o retorno por recusa repetem os grupos da nota de origem (item 2.4 da NT). Na venda à União, o `pIBSSN` é zero e o `pCBSSN` leva a soma das duas alíquotas efetivas.

Antes da data, informar o grupo continua permitido. Quem informa passa pelas regras de alíquota (1026, 1036 e 1037), que olham a data da emissão: até 28/02/2027 a NT aceita as alíquotas de 2026 e as de 2027. Na nota emitida a partir de 01/03/2027, a de 2026 pode ser recusada.

## Diferimento

As CST 510 e 515 exigem o grupo de diferimento nos três tributos. O percentual é seu:

```ts
import type { ClassificacaoIbsCbs } from 'sinete/nfe';

// Os percentuais são só um exemplo.
const classificacao: ClassificacaoIbsCbs = {
  CST: '510',
  cClassTrib: '510001',
  vBC: '1000.00',
  gDif: { pDifUF: '100', pDifMun: '100', pDifCBS: '60' },
};
```

- **Os três são obrigatórios.** Use zero no tributo sem diferimento.
- **Sem `gDif`, vale a tabela do governo.** Ela traz 100% para os dois `cClassTrib` com diferimento, o 510001 e o 515001. Nenhuma regra da SEFAZ compara o percentual informado com o dela.
- **O que o comprador paga.** O valor diferido sai do tributo do item, do `vItem` e do `vNFTot`. A cobrança é conferida contra esse total.
- **Base do ICMS.** Com `ibsCbsNaBaseDoIcms: true`, entra na base só o que ficou por pagar na nota. Não encontramos documento oficial que diga se o valor diferido também entra, e a nota traz o aviso `icms_com_ibs_cbs_diferido`. Se no seu estado ele entra, informe o `vBC` do ICMS.
- **Compra governamental.** O redutor reduz a alíquota antes do diferimento. A partir de 2027, os tributos são redistribuídos entre os entes, e os três percentuais têm de ser iguais.
- **O que é recusado.** Diferimento em CST que não o tem, com redução da base (`gRedBC`) ou com CBS zero em área incentivada (`gALCZFMCBS`). Para os dois últimos não há regra publicada.
- **Devolução de mercadoria.** Repita o `gDif` da nota de origem.

## Crédito presumido

O grupo é do crédito que **quem emite a nota** aproveita. O de quem compra com nota de outra empresa se pede por evento (veja [Crédito presumido por evento](#crédito-presumido-por-evento)). O sinete não diz quem tem direito nem qual percentual usar. Ele calcula os valores e confere o grupo com a tabela `cCredPres` do governo.

```ts
import type { ClassificacaoIbsCbs } from 'sinete/nfe';

// Revenda de bem móvel usado, com `indBemMovelUsado: '1'` no produto. Os percentuais são só um exemplo.
const classificacao: ClassificacaoIbsCbs = {
  CST: '000',
  cClassTrib: '000001',
  vBC: '1000.00',
  gCredPresOper: {
    cCredPres: '04',
    vBCCredPres: '600.00',
    gIBSCredPres: { pCredPres: '0.10' },
    gCBSCredPres: { pCredPres: '10.40' },
    declaracaoDePagamento: true,
  },
};
```

Os códigos que podem ir na nota, todos a partir de fatos geradores de 01/01/2027:

| `cCredPres` | Crédito | Tributos | Deduz do `vIBS` | Condição |
| --- | --- | --- | --- | --- |
| 04 | bem móvel usado comprado de pessoa física | IBS e CBS | sim | `indBemMovelUsado: '1'` e declaração de pagamento |
| 05 e 06 | regime automotivo | CBS | não | `cClassTrib` 000003 ou 000004 |
| 07 | importação para revenda na Zona Franca de Manaus | IBS | sim | `ISUFEmit` no emitente |
| 10 | indústria incentivada na Zona Franca de Manaus | CBS | não | `ISUFEmit` no emitente |
| 11 | importação para revenda em área de livre comércio | IBS | sim | `ISUFEmit` no emitente |
| 13 | indústria em área de livre comércio | CBS | não | `ISUFEmit` no emitente |

- **Códigos só por evento.** 01, 02, 03, 08, 09 e 12 são recusados na nota (UB122-12, rejeição 1368).
- **O que o comprador paga.** A dedução diminui o `vIBS` do item, o `vItem` e o `vNFTot`. A CBS não diminui: a regra dela (UB67-10) não tem dedução de crédito. Se o crédito passa do IBS do item, a nota é recusada.
- **Declaração de pagamento.** `declaracaoDePagamento: true` põe no XML o texto oficial em que você declara já ter pagado o fornecedor. O sinete nunca a inclui sozinho. A SEFAZ passa a recusar a falta dela em produção em 26/04/2027.
- **Compra de bem usado.** Na nota de entrada, `condicional: true` no tributo leva o valor a `vCredPresCondSus`, o crédito que só se usa na revenda. A CBS aceita desde 2027 e o IBS só em 2033 (UB126-10). Até lá, a tabela exige o grupo do IBS e a regra não aceita a condição suspensiva nele. As fontes não dizem que percentual usar nesse caso, então confirme com a contabilidade. A nota de entrada com crédito fora da condição suspensiva traz o aviso `credito_presumido_a_conferir`.
- **Devolução de mercadoria.** Nenhuma regra diz se a nota de devolução repete o crédito da origem, e o estorno tem evento próprio (211114, NT 2026.011). O sinete monta a nota como você informar, com o aviso `credito_presumido_a_conferir`.
- **Base do ICMS.** Com `ibsCbsNaBaseDoIcms: true`, entra na base o IBS já deduzido, com o aviso `icms_com_ibs_deduzido`. Se no seu estado o valor deduzido também entra, informe o `vBC` do ICMS.
- **Compra governamental.** A dedução é sobre o IBS que fica no item. Na venda à União emitida a partir de 01/03/2027 não sobra IBS, e o crédito que deduz é recusado. Até 28/02/2027, ficam 0,05% e 0,05%, com o redutor.
- **Zona Franca, saldo devedor.** O crédito do art. 450 sobre o saldo devedor do IBS (`gCredPresIBSZFM`) é outro grupo. Veja [Grupos já apurados](#grupos-já-apurados).

## Crédito presumido por evento

Quem compra com direito a crédito presumido dos códigos 01, 03, 08, 09 e 12 o pede num evento sobre a nota de compra (211110, NT 2026.011). O certificado e o `autor` são os de quem compra. Em 2027 e 2028 só cabem o 01 e o 03. Pela tabela do governo, os códigos 08, 09 e 12 começam em 01/01/2029, e o IBS do 03 também.

```ts
import { carregarDatasetEmbarcado, criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com `uf` e `autor` de quem compra
declare const chave: string; // a da nota de compra autorizada

const cliente = criarClienteNfe(opcoes);
// Os percentuais são só um exemplo.
const r = await cliente.solicitarCreditoPresumido({
  chave,
  tpAutor: '2',
  itens: [
    { nItem: 1, cCredPres: '01', vBCCredPres: '1000.00', gIBSCredPres: { pCredPres: '1.50' }, gCBSCredPres: { pCredPres: '2.25' } },
  ],
  dataset: await carregarDatasetEmbarcado(),
});
if (r.tipo === 'autorizado') console.log(r.valor.procEventoNFe); // guarde este texto
else console.log(r.cStat, r.xMotivo);
```

- **Quem pede.** `tpAutor: '2'` é o destinatário, na nota de saída do fornecedor. `tpAutor: '1'` é o emitente, na nota de entrada que ele mesmo emitiu, como na compra de produtor rural. Trocado, o pedido é recusado, e o código varia: 1347, 575 ou 213. Com `'1'`, o evento sai em nome do emitente da nota, e o seu certificado não serve.
- **Não tem cancelamento.** O estorno é outro evento (211118), que entra em produção em 05/04/2027 e o sinete ainda não tem. Confira os valores antes de enviar.
- **Mais de um pedido na mesma nota.** Cada um leva o `nSeqEvento` seguinte e soma aos anteriores. Numere num lugar só.
- **Sem resposta.** O cliente lança `ErroTransporte`, e não um desfecho `pendente` como o emissor. Guarde o evento assinado com `aoAssinar`, que o recebe antes do envio, e reenvie com o mesmo `nSeqEvento`. O reenvio assina outro evento, então guarde cada um sem trocar o anterior: o registrado pode ser o primeiro. O 573 quer dizer que esse número já está registrado, e vem sem o protocolo. O 999 (erro não catalogado) pode vir depois do registro, e o cliente o devolve como `recusado`: trate-o como resposta perdida. Nunca passe ao número seguinte por causa de uma resposta perdida: o crédito sairia pedido duas vezes. `recuperarEventoRegistrado` não serve aqui, porque a consulta da chave só devolve cancelamento, carta de correção e EPEC, e a NT não diz se este evento aparece nela.
- **Código 02.** É do frete do transportador autônomo. A tabela o admite no CT-e e na NFS-e, e não na NF-e.
- **`dataset`.** Com ele, o código é conferido com a tabela `cCredPres` antes de assinar, no mês de emissão da nota. O que ainda não valia para nenhum dos dois tributos é recusado, como o 01 numa nota de 2026. Sem ele, quem confere é a SEFAZ.
- **Declaração de pagamento.** A NT traz o `xDecPag` também neste evento, para 05/04/2027, e a partir daí a SEFAZ recusa os códigos 01 e 03 sem ela (1325). O XSD publicado ainda não tem o campo, e o sinete não o escreve.
- **O que não foi conferido.** Nada foi enviado à SEFAZ. A NT não diz qual `cOrgao` usar neste evento. O padrão é a UF de quem pede, e `cOrgao` no pedido o troca, se a recusa for 250 ou 657.

## Grupos já apurados

Três classificações não têm base nem alíquota. O item leva só o valor que você já apurou e o período de apuração (`competApur`, `AAAA-MM`), sem `vBC`:

| Campo em `classificacao` | CST | Nota | Valores |
| --- | --- | --- | --- |
| `gTransfCred`, transferência de crédito | 800 | 800002 na de débito 01, 800001 na de débito 05 e na de crédito 05 | `vIBS` e `vCBS` |
| `gAjusteCompet`, ajuste de competência | 811 | 811001 na de débito 02. As de débito 03 e 08, dos outros dois códigos, seguem bloqueadas pela NT (rejeição 1289) | `vIBS` e `vCBS` |
| `gCredPresIBSZFM`, crédito sobre o saldo devedor do IBS na Zona Franca (LC 214/2025, art. 450) | 810 | 810001 na de crédito 02, que só existe a partir de 2029 (rejeição 1145) | `tpCredPresIBSZFM` e `vCredPresIBSZFM` |

```ts
import type { ClassificacaoIbsCbs } from 'sinete/nfe';

export const transferencia: ClassificacaoIbsCbs = {
  CST: '800',
  cClassTrib: '800002',
  gTransfCred: { competApur: '2027-04', vIBS: '1.00', vCBS: '9.00' },
};
```

O sinete confere o grupo com a CST e o tipo da nota, e recusa a transferência e o ajuste com os dois valores zerados. Ele não apura o crédito nem diz quem tem direito.

## Previsão de entrega e nota de crédito

São dois eventos da NT 2026.011 que não se cancelam. Para corrigir, envie outro com o `nSeqEvento` seguinte, que substitui o anterior.

O emitente muda a data de previsão de entrega (`dPrevEntrega`) de uma nota já autorizada, para tirar o débito do mês previsto antes:

```ts
import { criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com o certificado de quem emitiu a nota
declare const chave: string;

const r = await criarClienteNfe(opcoes).atualizarPrevisaoEntrega({ chave, dPrevEntrega: '2027-05-20' });
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
```

- **Prazo.** A data vai do dia da emissão até 3 meses depois. O sinete recusa antes do envio só o que o mês da chave já prova, e o resto volta da SEFAZ com 1154 ou 1155.
- **Mês já lançado.** A NT diz que a nova data é desconsiderada se o débito já foi lançado na apuração. O evento é registrado do mesmo jeito.

O destinatário de uma nota de crédito do tipo 01 (multa e juros) ou 04 (redução de valores ou quantidades) diz se concorda com o débito lançado na apuração dele:

```ts
import { criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com `uf` e `autor` do destinatário
declare const chave: string; // a da nota de crédito

const r = await criarClienteNfe(opcoes).responderNotaCredito({ chave, aceita: true });
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
```

- **Outro tipo de nota** volta com 1353.
- **O que não foi conferido.** Nada foi enviado à SEFAZ, e vale para os dois a dúvida do `cOrgao` do crédito presumido.

## Imobilização de item

Quem compra um bem e o integra ao ativo imobilizado informa isso num evento sobre a nota de compra (211130, NT 2026.011). É dele que a administração tributária conta o prazo do pedido de ressarcimento do crédito (LC 214/2025, art. 40, I).

```ts
import { criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com `uf` e `autor` de quem compra
declare const chave: string; // a da nota de compra autorizada

const cliente = criarClienteNfe(opcoes);
const r = await cliente.informarImobilizacao({
  chave,
  itens: [{ nItem: 1, vIBS: '1.00', vCBS: '9.00', qImobilizado: '1', uImobilizado: 'UN' }],
});
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
const { nProt } = r.valor; // guarde o protocolo e o número do evento: o cancelamento pede os dois

// Só se foi engano:
if (nProt !== undefined) await cliente.cancelarEvento({ chave, tpEvento: '211130', nSeqEvento: 1, nProt });
```

- **Os valores são seus.** `vIBS` e `vCBS` são os da parte imobilizada. Nenhuma regra da NT os compara com a nota, e o sinete também não.
- **Mais de uma vez na mesma nota.** Cada evento leva o `nSeqEvento` seguinte. Sem resposta, vale o mesmo do crédito presumido: guarde o evento com `aoAssinar` e reenvie com o mesmo número.
- **Cancelar.** Só quem registrou o evento cancela, com o número, o protocolo e a UF dele. `cancelarEvento` serve aos eventos da reforma que admitem cancelamento. A nota se cancela com `cancelar`, e a solicitação de crédito presumido não se cancela.
- **O que não foi conferido.** Nada foi enviado à SEFAZ, e vale aqui a mesma dúvida do `cOrgao` do crédito presumido.

## Outros eventos por item

Mais quatro eventos da NT 2026.011 levam valores por item da nota. O uso é o mesmo da imobilização, com os campos do leiaute de cada um:

| Método | Evento | Quem informa | Item, além de `nItem` | Cancela |
| --- | --- | --- | --- | --- |
| `informarImportacaoNaoIsenta` | 112120, importação em área incentivada que não virou isenção | emitente da nota de importação | `vIBS`, `vCBS`, `qtde`, `unidade` | sim |
| `informarFornecimentoNaoRealizado` | 112140, fornecimento pago antes e não realizado | emitente da nota de débito 06 | `vIBS`, `vCBS`, `qNaoFornecida`, `uNaoFornecida` | sim |
| `solicitarCreditoCombustivel` | 211140, combustível consumido por empresa da cadeia | destinatário | `vIBS`, `vCBS`, `qComb`, `uComb` | não |
| `solicitarCreditoAtividade` | 211150, crédito que depende da atividade de quem compra | destinatário | `vCredIBS`, `vCredCBS` | não |

```ts
import { criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com `uf` e `autor` de quem compra
declare const chave: string; // a da nota de compra autorizada

const r = await criarClienteNfe(opcoes).solicitarCreditoAtividade({
  chave,
  itens: [{ nItem: 1, vCredIBS: 0, vCredCBS: '9.00' }],
});
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
```

- **Combustível.** Até o fim de 2028, o `vIBS` é zero. Com valor maior, a SEFAZ recusa com 1357.
- **Sem cancelamento.** Os estornos dos dois pedidos de crédito (211144 e 211154) ainda não têm schema publicado. Confira os valores antes de enviar.
- **NFC-e.** O 211150 aceita a chave de uma NFC-e. O sinete a envia ao mesmo endereço da SVRS, o que não foi conferido.
- **Descrição do evento.** A NT dá 05/04/2027 como a data dos textos novos de `descEvento` do 112120, do 112140, do 211140 e do 211150. O schema oficial de 21/12/2026 já só aceita os novos, e é ele que o sinete segue. Se a SEFAZ os aceita antes da data, não foi conferido.

## Perda no transporte

A mercadoria perdida, roubada, furtada ou perecida antes da entrega se informa por evento, na SVRS. Quem informa é quem contratou o transporte:

| Método | Evento | Frete | Quem informa |
| --- | --- | --- | --- |
| `informarPerdaDoFornecedor` | 112130 | CIF, por conta de quem vende | emitente |
| `informarPerdaDoAdquirente` | 211124 | FOB, por conta de quem compra | destinatário |

```ts
import { criarClienteNfe } from 'sinete/nfe';
import type { ClienteNfeOpcoes } from 'sinete/nfe';

declare const opcoes: ClienteNfeOpcoes; // com o certificado de quem emitiu a nota
declare const chave: string;

const r = await criarClienteNfe(opcoes).informarPerdaDoFornecedor({
  chave,
  itens: [
    {
      nItem: 1,
      vIBS: '0.10',
      vCBS: '0.90',
      qPerecimento: 2,
      uPerecimento: 'UN',
      gEstornoCred: { vIBS: '0.05', vCBS: '0.45' }, // crédito das compras, a estornar
    },
  ],
});
if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
```

- **Valores.** `vIBS` e `vCBS` são os da nota, na parte da quantidade perdida. O `gEstornoCred` só existe no evento do fornecedor e leva o crédito que ele tomou na compra. Sem crédito, informe zero.
- **Leiaute até abril.** Em 05/04/2027 os dois eventos passam a pedir a data da perda, e o do fornecedor também a chave da nota de compra. O schema novo ainda não foi publicado, e o sinete não tem esses campos.
- **Cancelar.** `cancelarEvento`, como na imobilização.

## Transferência de crédito na sucessão

Quando uma empresa é sucedida por várias, a nota de transferência de crédito de uma sucessora depende da resposta das outras. `responderTransferenciaSucessao` registra essa resposta: `tributo: 'IBS'` (212110) ou `tributo: 'CBS'` (212120), com `aceita: true` ou `false`. Cada tributo tem a própria resposta. Uma nova substitui a anterior e leva o `nSeqEvento` seguinte. O evento não se cancela.

A numeração é da nota e do tributo, comum a todas as sucessoras, porque o autor não entra no `Id` do evento. Se duas respondem à mesma nota, a segunda usa o número 2. O 573 pode ser a resposta de outra sucessora, com o valor contrário: confira de quem é antes de dar a sua por registrada. A NT não diz se a resposta de uma sucessora substitui a da outra, então confirme com a SVRS antes de depender das duas.

## Monofasia de combustíveis

Na CST 620, IBS e CBS vão em `classificacao.gIBSCBSMono`, com os nomes do leiaute. Você informa bases, quantidades e alíquotas. O sinete calcula os valores e os totais, e confere quais grupos o `cClassTrib` exige.

```ts
import type { ClassificacaoIbsCbs } from 'sinete/nfe';

// As alíquotas são só um exemplo.
const classificacao: ClassificacaoIbsCbs = {
  CST: '620',
  cClassTrib: '620001',
  gIBSCBSMono: {
    gIBSMonoAdValorem: { gMonoPadrao: { vBCMono: '6000.00', pAliqMonoUF: '0.05', pAliqMonoMun: '0.05' } },
    // Sem qBCMono, vale o qTrib do item.
    gCBSMonoAdRem: { gMonoPadrao: { adRemCBS: '0.8404' } },
  },
};
```

- **As alíquotas são suas.** O sinete não escolhe a alíquota pelo produto, e um engano nela não é acusado. Confira-a com a contabilidade. A nota montada lista cada uma em `aliquotasInformadas`, e o emissor registra um aviso no log.
- **Tabela oficial da CBS.** `aliquotaDaCbsMonofasica(combustivel, dia)`, de `sinete/ibs-cbs`, devolve o `adRemCBS`, a unidade e a portaria. A partir de 01/03/2027 vale o anexo da [Portaria MF 3.543/2026](https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/154804): 0,8404 por litro de gasolina e 0,3771 por litro de diesel, por exemplo.
  - **Janeiro e fevereiro de 2027.** A [Portaria MF 3.074/2026](https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/154060) traz outra tabela, com efeitos a partir de 08/01/2027. O STF adiou a cobrança da CBS para 01/03/2027 (ADI 8.053, decisão sujeita ao referendo do Plenário), e a função avisa em `observacao`.
  - **Biodiesel e GLP.** Até 28/02/2027, a tabela não vale para o biodiesel com matéria-prima da agricultura familiar nem para o GLP doméstico em recipientes de até 13 kg. A `descricao` traz a exceção. O anexo de março não repete essas exceções.
  - **Volume.** O litro da tabela é o do volume convertido a 20 °C. A conversão é de quem emite.
  - **IBS.** As portarias não o tratam. Informe a alíquota dele.
- **Percentual ou valor por unidade.** Depende do ano da emissão. Na CBS há uma exceção: a devolução, o retorno e o complemento de nota emitida antes de 2027 podem repetir o percentual dela. A NT não prevê o mesmo para o IBS na passagem para 2029. Em homologação, a CBS por unidade já é aceita em 2026, para teste. Em produção, não.

| Emissão | IBS | CBS |
| --- | --- | --- |
| 2026 | percentual (`gIBSMonoAdValorem`) | percentual (`gCBSMonoAdValorem`) |
| 2027 e 2028 | percentual (`gIBSMonoAdValorem`) | por unidade (`gCBSMonoAdRem`) |
| a partir de 2029 | por unidade (`gIBSMonoAdRem`) | por unidade (`gCBSMonoAdRem`) |

De 01/01 a 28/02/2027, a CBS segue o `regimeDaVirada`: por unidade no padrão e no `'2027'`, por percentual no `'2026'` e no `'misto'`. As duas regras que exigem a forma por unidade (UB95a-20 e UB100-10) só começam em produção em 01/03/2027 (NT 2025.002 v1.62). A homologação já as confere, e lá a nota montada por percentual as lista em `virada.recusasPelaNt`.

- **Mistura de biocombustível (620004 e 620005).** Informe `mistura` com o percentual do produto (`pBio`) e o obrigatório (`pBioObrig`). O sinete calcula a quantidade da diferença a partir do `qTrib`. Tire o `pBioObrig` da tabela oficial (IT 2025.004) com `misturaObrigatoria(cProdANP, dia)`, de `sinete/ibs-cbs`: desde 01/08/2026, 32% na gasolina comum e 25% na premium.
  - **Grupos.** Em cada tributo vão o retido (`gMonoRet`) e a diferença (`gpBioDiferenca`), no lugar do `gMonoPadrao`. Veja o exemplo abaixo.
  - **O que é conferido.** Só o item com `comb.cProdANP` e `comb.pBio`, e com produto da tabela. O lado da mistura (acima no 620004, abaixo no 620005) já é conferido no modelo 55. A quantidade da diferença só a partir de 22/02/2027 em homologação e 22/03/2027 em produção. Antes disso, um `pBioObrig` desatualizado sai na nota sem aviso.
- **`cClassTrib` sem grupo monofásico (620007).** Mande `gIBSCBSMono: {}`.
- **Compra governamental.** O redutor não é aplicado às alíquotas da monofasia. Informe-as já reduzidas, se for o caso.
- **Diferimento (620003).** O leiaute não tem grupo para ele, e o sinete recusa com [`ibscbs_regime_nao_suportado`](../erros/ibscbs_regime_nao_suportado.md).
- **Total da nota.** O imposto devido e o retido somam no `vNFTot` quando IBS e CBS são cobrados. O retido em etapa anterior e a diferença de mistura não somam.

Um item de gasolina com mais etanol que o obrigatório, em 2027:

```ts
import type { ClassificacaoIbsCbs } from 'sinete/nfe';

// Os valores e as alíquotas são só um exemplo.
const comMistura: ClassificacaoIbsCbs = {
  CST: '620',
  cClassTrib: '620004',
  gIBSCBSMono: {
    gIBSMonoAdValorem: {
      gMonoRet: { vIBSMonoRet: '6.00' },
      gpBioDiferenca: { vRefBioComb: '3.50', pAliqIBSBioComb: '0.10' },
    },
    gCBSMonoAdRem: { gMonoRet: { vCBSMonoRet: '700.00' }, gpBioDiferenca: { adRemCBSBioComb: '0.2418' } },
    mistura: { pBio: '34', pBioObrig: '32' },
  },
};
```

## O preço do item quando IBS e CBS somam no total

Em 2026, IBS e CBS são destacados e não mudam o total. Quando passam a ser cobrados, em 01/03/2027, eles somam por fora: `vUnCom` e `vProd` vão **sem IBS, CBS e IS**, e o sinete soma os três no `vItem` e no `vNFTot`. O `vNF` continua sem eles. Quem cadastra o preço de venda já com os tributos precisa retirá-los antes de montar a nota. O sinete não tem como saber qual dos dois preços recebeu.

Exemplo de um item vendido por 15,00 ao consumidor, com ICMS de 18%, CBS de 10,4% e IBS de 0,1%:

| Campo | Valor | De onde vem |
| --- | --- | --- |
| `vUnCom` e `vProd` | 13,82 | 15,00 menos IBS e CBS |
| `vBC` do IBS e da CBS | 11,12 | `vProd` menos o ICMS |
| IBS e CBS | 1,18 | 1,16 de CBS, 0,01 de IBS da UF e 0,01 do Município |
| `vNF` | 13,82 | sem IBS e CBS |
| `vItem` e `vNFTot` | 15,00 | o que o cliente paga |
| `vBC` do ICMS | 15,00 | com `ibsCbsNaBaseDoIcms: true` |

- **Preço cheio em `vUnCom`.** Com 15,00 no `vUnCom`, o total passaria de 15,00, porque os tributos somariam de novo. Na NFC-e paga com 15,00, a montagem recusa com `pagamento_invalido`. Na NF-e, a nota sai com o total maior.
- **Fatura e duplicatas.** O sinete não altera a `cobranca` informada. O cliente deve o `vNFTot`, então a fatura calculada pelo `vNF` deixa IBS e CBS sem cobrar. Nenhuma regra da SEFAZ liga os dois valores: o MOC só confere a fatura contra ela mesma e contra a soma das parcelas (Y05-10, Y06-10 e Y10-10). Por isso a nota sai, com o aviso `cobranca_difere_do_total`. Com entrada, cobrança parcial ou retenção, a diferença pode estar certa.
- **DANFE.** O documento mostra os preços já com os tributos, como o cliente os vê, e o XML continua sem eles (NT 2026.010, itens 4.8 a 4.13).
- **`vUnComLiq` e `vProdLiq`.** São outro valor: o preço sem tributo nenhum, nem o ICMS. São opcionais por enquanto.
- **Base do ICMS.** Sem escolha sua, o sinete a calcula sem IBS e CBS e devolve um aviso. Veja [IBS e CBS na base do ICMS](#ibs-e-cbs-na-base-do-icms).

A fonte é a NT 2026.008 v1.02 (novembro de 2026): na introdução, `vProd` é o valor "desconsiderados os valores de IBS, CBS e IS", e as regras VB01-10 e VB01-20 somam `vIBS`, `vCBS` e `vIS`. A primeira versão dela dizia que `vProd` conteria os tributos. Na v1.02 esse trecho aparece riscado, mas a NT 2025.002 v1.61 ainda o repete ao transcrever as duas regras. Elas ainda não têm data para começar a valer.

## Janeiro e fevereiro de 2027

A nota destaca as alíquotas de 2027, e o cliente ainda não paga por elas. A cobrança começaria em 01/01/2027 (LC 214/2025), e o Supremo Tribunal Federal (STF) a adiou para 01/03/2027 na ADI 8.053 (decisão de 21/12/2026, sujeita ao referendo do Plenário). Em 23/12/2026, o Comitê Gestor do IBS e a Receita Federal publicaram um [comunicado conjunto](https://www.gov.br/fazenda/pt-br/canais_atendimento/imprensa/notas-conjuntas/comite-gestor-do-IBS-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria): desde 01/01/2027, o destaque leva CBS de 10,4% e IBS de 0,1%, com os redutores, como teste e "sem incidência ou recolhimento" até 28/02/2027. O regime é escolhido num valor só:

| `regimeDaVirada` | CBS | IBS da UF e do Município | Somam no `vNFTot` |
| --- | --- | --- | --- |
| `'2027-sem-soma'` (padrão) | 10,4% | 0,05% e 0,05% | não |
| `'2027'` | 10,4% | 0,05% e 0,05% | sim |
| `'2026'` | 0,9% | 0,1% e 0% | não |
| `'misto'` | 0,9% | 0,05% e 0,05% | não |

**As alíquotas dos quatro passam.** A [NT 2025.002 v1.62](https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=jSbrC2dPO8M=), de 24/12/2026, aceita as de 2026 e as de 2027 na nota emitida até 28/02/2027.

**A NT manda não somar.** Pela observação 2 do cronograma da v1.62, até 28/02/2027 os valores de IBS e CBS "não devem compor o valor a pagar, nem ser cobrados ou repassados ao adquirente". É o que o padrão faz, e o `'2027'` contraria esse texto. Outras partes das normas ainda não acompanharam:

- **O leiaute e a regra do total.** A NT 2026.008 v1.02 diz, na página 4, que o `vItem` leva "o valor total do item, incluindo todos os tributos", e a NT 2025.002 v1.62, no grupo W34, que IBS e CBS "devem ser adicionados ao valor total da NF". A regra que confere a soma (VB01-10, rejeição 1105) só abre exceção para 2025 e 2026, e ainda não tem data para começar.
- **Nenhuma regra em produção em janeiro e fevereiro recusa o total sem a soma.** Se a 1105 aparecer, a SEFAZ passou a exigi-la. Só o `'2027'` soma, e ele cobra os tributos do cliente.

Nada disso foi provado com uma nota enviada à SEFAZ. Situação conferida em 24/12/2026. As normas ainda podem mudar, então deixe a opção na sua configuração. Se a SEFAZ recusar a nota com 1026, 1036, 1037 ou 1105, veja [como trocar o regime](trocar-regime-da-virada.md).

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({
  pfx,
  senha,
  ambiente: 'producao',
  store,
  aoDecidir,
  montagem: { regimeDaVirada: '2027' },
});
```

- **O valor vale para a nota inteira.** Cálculo, `vItem`, `vNFTot`, pagamento, troco, compra governamental, crédito presumido e regras da NT usam o mesmo regime. Fora de 01/01 a 28/02/2027, ele não muda nada.
- **O `'2026'` e o `'misto'` ficam como reserva.** Eles destacam uma alíquota diferente da que o comunicado pede, e a nota montada traz o aviso `regime_fora_do_comunicado`. A NT v1.62 aceita os dois até 28/02/2027. Servem se a SEFAZ recusar a CBS de 10,4%.
- **PIS e COFINS continuam até 28/02/2027,** em qualquer regime. O destaque da CBS de 10,4% não os substitui antes da cobrança.
- **A montagem não recusa pelo regime.** O resultado traz `virada`, com o regime usado e, em `recusasPelaNt`, as rejeições de alíquota que o texto da NT prevê. Na emissão até 28/02/2027, a lista só traz a forma da CBS do combustível em homologação. O emissor avisa no log. Os itens com grupo pronto não são conferidos e saem em `itensNaoConferidos`. Com `recusasPelaNt` vazio, a nota ainda pode ser recusada por outro motivo.
- **Devolução.** Ela segue a nota de origem, e não o regime de quem emite. Veja [Devolução e retorno](#devolução-e-retorno-alíquotas-da-nota-de-origem).
- **Calculadora própria.** Ela recebe o regime em `nota.regimeDaVirada` e precisa segui-lo. Grupo com alíquotas de outro regime gera a ocorrência `ibscbs_regime_divergente`.
- **Operação de fevereiro emitida em março.** O regime vale pelo fato gerador. A NT olha a emissão, e a partir de 01/03/2027 só aceita as alíquotas de 2027: no `'2026'` e no `'misto'`, a recusa prevista sai em `recusasPelaNt`.
- **Operação de dezembro emitida em janeiro.** O cálculo usa as alíquotas de 2026, em qualquer regime, e a NT as aceita na emissão até 28/02/2027. A partir de 01/03/2027, a montagem recusa a nota, como a NT.
- **Combustível com tributação monofásica.** No grupo pronto, a montagem compara só a forma da CBS com o regime: `gCBSMonoAdValorem` com a CBS de 2026, `gCBSMonoAdRem` com a de 2027. A forma trocada gera `ibscbs_regime_divergente`. Os valores e o IBS monofásico não são comparados, e quem calcula precisa conferi-los.
- **Imposto Seletivo.** O destaque dele só começa em 01/03/2027, pelo comunicado. Não informe o grupo antes. O sinete não calcula o Imposto Seletivo nem o acrescenta: ele só sai se você o informar, e o `vIS` informado soma no total desde 01/01/2027, em qualquer regime.
- **Nota de fevereiro para operação de março.** Vale o fato gerador: IBS e CBS somam no total, porque a operação já é cobrada. A de fevereiro emitida em março fica sem a soma, no padrão.
- **Pagamento.** No padrão, o caixa cobra o preço sem os tributos, e o pagamento e o troco são conferidos contra o mesmo `vNFTot`. No regime `'2027'`, o total da NFC-e inclui IBS e CBS desde 01/01, e o caixa precisa cobrar esse valor.
- **Uso avulso.** `calcular`, `validar`, `dataset.em` e os provedores de alíquota recebem o regime à parte. Passe o mesmo valor em todos.
- **Prévia.** `montarNfe` fora do emissor não conhece as opções dele. Repita `regimeDaVirada`, ou a prévia sai diferente da nota.

## Venda a governo

A venda à administração pública direta, a autarquia ou a fundação pública leva o grupo `gCompraGov` na nota:

```ts
import type { DadosNfe } from 'sinete/nfe';

declare const venda: DadosNfe; // com o órgão em `destinatario`

const nota: DadosNfe = {
  ...venda,
  gCompraGov: { tpEnteGov: '1', pRedutor: '39.7', tpOperGov: '1' }, // à União, em 02/03/2027
};
```

- **`tpEnteGov`**, quem compra: 1 União, 2 Estado, 3 Distrito Federal, 4 Município, 5 consórcio público e 6 Comitê Gestor do IBS.
- **`tpOperGov`**, a operação: 1 fornecimento com pagamento posterior, 2 recebimento do pagamento com fornecimento já feito, 3 fornecimento com pagamento já feito e 4 recebimento do pagamento com fornecimento posterior. O 2 e o 3 exigem em `refDFeAnt` a chave da nota anterior, uma só no 2.
- **`pRedutor`**, a redução das alíquotas, é conferido pela data do fato gerador e pelo regime. No item com `classificacao`, o valor errado gera a ocorrência `ibscbs_redutor_divergente`. Com `ibsCbs.grupo` ou calculadora própria, ele vai para o XML sem conferência:

| Fato gerador | `pRedutor` |
| --- | --- |
| até 31/12/2026 | `'0'` |
| 01/01 a 28/02/2027, no `'2026'` e no `'misto'` | `'0'` |
| 01/01 a 28/02/2027, no padrão e no `'2027'` | `'39.7'` |
| 01/03 a 31/12/2027 | `'39.7'` |

- **Com 39,7, o total sobe menos.** Na alíquota geral, IBS e CBS somam 6,33% da base no `vNFTot`, e não 10,5%. Em janeiro e fevereiro, no padrão, os dois são destacados com o redutor e o total não sobe.
- **As alíquotas do XML mudam de lugar.** Na venda à União emitida a partir de 01/03/2027, a CBS sai 10,50% e o IBS, zero. Até 28/02/2027, cada tributo sai com a própria alíquota (NT 2025.002 v1.62, UB56-20). A Estado e Distrito Federal, o IBS inteiro sai na UF. A Município, no município. Com `tpEnteGov` 5 e 6, nada muda de lugar.
- **O sinete não descobre que o comprador é público.** Sem `gCompraGov`, a nota sai como uma venda comum, sem aviso.
- **Só na NF-e.** A NFC-e com `gCompraGov` é recusada (BB01-10, rejeição 1006).
- **Se a SEFAZ recusar em janeiro ou fevereiro com 1037,** veja [a troca de regime na venda a governo](trocar-regime-da-virada.md#venda-a-governo).

Fontes: LC 214/2025, arts. 370, 472 e 473, Resolução do Senado nº 61/2026, art. 2º, e NT 2025.002 v1.61, grupo BB, e v1.62, UB56-20.

## Devolução e retorno: alíquotas da nota de origem

A devolução usa as alíquotas da operação original (LC 214/2025, art. 17). Informe na nota a data e o regime da origem:

```ts
import type { DadosNfe } from 'sinete/nfe';

declare const chaveDeOrigem: string;
declare const devolucao: Omit<DadosNfe, 'origemIbsCbs' | 'referenciadas'>; // `finNFe: '4'`

const nota: DadosNfe = {
  ...devolucao,
  referenciadas: [{ refNFe: chaveDeOrigem }],
  origemIbsCbs: { fatoGerador: '2027-01-10', regime: '2027' },
};
```

- **De onde vem o regime.** Se a nota de origem é sua, é o `virada.regime` guardado com ela. Se é do fornecedor, leia o XML. Com CBS de 10,4%, olhe o total: se o `vNFTot` traz IBS e CBS somados, é `'2027'`, e se não traz, é `'2027-sem-soma'`. Com CBS de 0,9%, o IBS da UF de 0,1% é `'2026'` e o de 0,05% é `'misto'`.
- **Quando o regime é obrigatório.** Só com `fatoGerador` de 01/01 a 28/02/2027, porque o mesmo dia admite os quatro. Fora desse período, basta a data.
- **O total segue a origem.** Se IBS e CBS somaram no total da nota original, somam no da devolução, para que o valor devolvido seja o cobrado. É interpretação do sinete: o artigo só fala da alíquota, e a regra da NT que confere a soma (VB01-10) ainda não tem data.
- **Onde vale.** Devolução (`finNFe` 4), complementar (`finNFe` 2), notas de crédito 01, 03, 04 e 06 e notas de débito 04 e 09. São as que a NT 2025.002 v1.61 deixa fora da conferência de alíquota (exceção 2 da UB18-10, da UB37-10 e da UB56-20), então ela não as recusa por repetir a origem.
- **Sem a origem.** Qualquer nota da lista acima emitida a partir de 01/01/2027 é calculada pela data e pelo regime de quem emite, e traz o aviso `devolucao_sem_origem`. O complemento, em março, de uma venda de janeiro sairia com IBS e CBS somados no total, embora a venda não os tenha cobrado, e a SEFAZ não recusa. A devolução, em janeiro, de uma compra de dezembro sairia com CBS de 10,4%, e a compra teve 0,9%. Com grupo pronto, as alíquotas são as que você informou, mas os tributos somam ou não no total pela data e pelo regime de quem emite, e o aviso vem do mesmo jeito.
- **Venda à União.** A soma na CBS depende do mês de emissão da venda, que o sinete lê na chave de `referenciadas`. Sem a chave, vale o `fatoGerador`. Vendas emitidas até 28/02/2027 e depois não cabem na mesma nota, e a montagem recusa a mistura com `combinacao_invalida`.
- **Uma origem por nota.** Itens de notas com regimes diferentes vão em devoluções separadas.

## IBS e CBS na base do ICMS

Quando IBS e CBS passam a ser cobrados, os dois podem entrar ou não na base do ICMS. A lei federal não diz isso com todas as letras, a regra é de cada estado, e há ações na Justiça. **A escolha é de quem emite**, com a contabilidade dele. O sinete recebe a escolha numa opção da montagem:

```ts
import { criarEmissorNfe } from 'sinete/emissor/nfe';

const nfe = await criarEmissorNfe({
  pfx,
  senha,
  ambiente: 'producao',
  store,
  aoDecidir,
  montagem: { ibsCbsNaBaseDoIcms: true },
});
```

| `ibsCbsNaBaseDoIcms` | Base do ICMS que o sinete calcula | Aviso |
| --- | --- | --- |
| `true` | valor da operação mais o IBS e a CBS do item | só com substituição tributária, com IBS e CBS diferidos ou com crédito presumido deduzido, veja abaixo |
| `false` | valor da operação | não |
| não informada | valor da operação | `icms_sem_ibs_cbs` |

O valor da operação é `vProd` mais frete, seguro e outras despesas, menos o desconto. Ele não serve de base na venda a consumidor final com IPI nem na importação: nesses casos, sem o `vBC` informado, o valor sai errado. Veja [Quando informar o `vBC`](atualizar-para-a-0-10.md#quando-informar-o-vbc).

- **Quando vale.** Só na nota em que IBS e CBS somam no `vItem` e no `vNFTot`: a partir de 01/03/2027, ou de 01/01/2027 no regime `'2027'`. Antes disso, a opção não muda nada e não há aviso.
- **O aviso não recusa a nota.** Ele vem em `avisos` na nota montada, com os números dos itens, e o emissor o registra no log. Não aparece no item sem ICMS próprio, nem no item com `vBC` informado, em que a base já é escolha sua.
- **O preço não muda.** O sinete não altera o `vProd`. Como o ICMS faz parte do preço, quem inclui IBS e CBS na base e quer manter o que recebe precisa recalcular o `vProd`. A conta que o Paraná publica: soma-se IBS e CBS ao preço sem tributos, e divide-se o resultado por 1 menos a alíquota do ICMS. O que se obtém é a base do ICMS, e o `vProd` é ela menos IBS e CBS.
- **Base do IBS e da CBS.** Ela não inclui o ICMS. Se você usa a função `base` da calculadora, o sinete repete o cálculo até os dois valores fecharem entre si, e a função roda mais de uma vez. O arredondamento pode deixar um centavo de diferença. Se você informa o `vBC` da classificação, desconte dele o ICMS já com a nova base.
- **Vários emitentes.** Informe a opção na `montagem` de cada emissor ou na de cada nota (`{ nfe, montagem }`).

O que a opção alcança, e o que fica fora:

| Caso | Com `true` |
| --- | --- |
| Redução de base (`pRedBC`) | a redução é aplicada sobre a base já com IBS e CBS |
| Diferimento (CST 51 e 90) | `vICMSOp` e `vICMSDif` partem da nova base |
| IBS e CBS diferidos (CST 510 e 515) | entra na base só o que não foi diferido, com o aviso `icms_com_ibs_cbs_diferido`. Se o diferido também entra no seu estado, informe o `vBC` |
| Crédito presumido deduzido (códigos 04, 07 e 11) | entra na base o IBS já deduzido, com o aviso `icms_com_ibs_deduzido` |
| FCP da operação própria | usa a mesma base do ICMS |
| `vBC` informado | fica como veio, e precisa chegar já reduzido |
| Substituição tributária | fora. A base da ST por MVA continua sem IBS e CBS, e o `vICMSST` diminui, porque o ICMS próprio abatido é maior. Quando é o sinete que calcula a retenção, a nota traz o aviso `icms_st_menor_com_ibs_cbs`. Confira a regra do seu estado. Se IBS e CBS entram na base da ST, informe o `vBCST`. Se a dedução deve ser a de antes, informe o `vICMSDeducaoST`. No FCP da ST, que não tem campo de dedução, informe o `vBCFCPST`. Se o valor calculado está certo, repita-o em `vICMSST` e em `vFCPST`, e o aviso não vem. Fora da MVA (pauta e lista de preços, por exemplo), informe os dois também depois de ajustar o `vBCST` |
| DIFAL e FCP da UF de destino (`icmsUfDest`) | fora. Todos os valores do grupo são informados por você |
| Imposto Seletivo | fora. A Lei Kandir o inclui na base do ICMS desde 01/01/2027 (art. 13, § 1º, III, acrescentado pela LC 227/2026), e o sinete ainda não o soma. No item com IS, informe o `vBC` |
| Simples Nacional (CSOSN), partilha (`ICMSPart`) e ICMS monofásico | fora |

O que as Fazendas já publicaram, conferido em 23/12/2026. A lista ajuda na conversa com a contabilidade e não muda o cálculo. Estado ausente significa que não encontramos documento oficial, e não que ele deixe os tributos fora:

| UF | O que diz | Documento |
| --- | --- | --- |
| AL | incluem, menos em 2026 | [Instrução Normativa SEF 90/2025](https://diario.imprensaoficial.al.gov.br/apinova/api/editions/viewPdf/51247), de 30/12/2025 |
| DF | incluem a partir de 2027 | [Aviso da Subsecretaria da Receita](https://www.sinj.df.gov.br/sinj/TextoArquivoDiario.aspx?id_file=cda5e732-d004-391a-a8a4-4ade6cc28092), DODF de 02/03/2026, página 106 |
| PE | incluem como regra, menos em 2026 | [Resolução de Consulta 10/2026](https://www.sefaz.pe.gov.br/Legislacao/Tributaria/Documents/Legislacao/Resolu%C3%A7%C3%B5es%20de%20Consulta/2026/RC010_2026.pdf) |
| PR | incluem a partir de 2027, com exemplo de cálculo para o regime normal | [Pergunta 2854](https://atendimento.fazenda.pr.gov.br/sacsefa/portal/assuntosReferente/56), que cita a Consulta 48/2026 |
| RO | incluem a partir de 2027, em resposta que não vale como consulta formal | [Pedido de informação ao Estado](https://esic.cge.ro.gov.br/Pedido/Detalhes/a40064e8-0e69-460b-bfbc-9645f820abd6), respondido em 11/12/2025 |
| SC | incluem a partir de 2027, a depender do Projeto de Lei Complementar 16/2025 | [Ofício GABS/SEF 596/2026 e Informação GETRI 113/2026](https://portalelegis.alesc.sc.gov.br/documentos/4jbbg), de julho de 2026 |
| SP | incluem quando forem exigíveis | Respostas à Consulta [33083/2026](https://legislacao.fazenda.sp.gov.br/Paginas/RC33083_2026.aspx), de 04/02/2026, e [40123/2026](https://legislacao.fazenda.sp.gov.br/Paginas/RC40123_2026.aspx), de 06/11/2026 |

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

O grupo está presente nos três pacotes de esquemas XML da NFS-e usados pelo sinete: `nfse/1.01-20260209`, `nfse/1.01-20260727` e `nfse/1.02-20261208`. O sinete escolhe o pacote pela versão do leiaute, pela data de emissão e pelo ambiente, conforme sua tabela de vigências. No leiaute 1.02 (`versaoLeiaute: '1.02'`), a entrada é a mesma, e o sinete grava a finalidade e o destinatário no lugar novo. A Sefin pode recusar a DPS sem o grupo (E0855), e a montagem avisa: veja [quando informar](nfse.md#ibs-e-cbs).

## Outros documentos e uso avulso

O motor (`sinete/ibs-cbs` ou `@sinete/ibs-cbs`) calcula sem depender da montagem de um documento específico: recebe uma operação classificada e devolve os grupos `IBSCBS` dos itens e o total `IBSCBSTot`. A saída segue os nomes dos grupos da NT 2025.002, e o modelo do documento informado na entrada é usado para conferir se o `cClassTrib` pode ser aplicado. Serve a sistemas de gestão (ERP) e de ponto de venda (PDV) que simulam carga tributária ou conferem uma nota recebida sem emitir, além de poder apoiar integrações com outros documentos da reforma. Veja a [referência do `@sinete/ibs-cbs`](../referencia/ibs-cbs.md).

## Armadilhas

- **Base presumida por conta própria.** A SEFAZ não confere a composição da base: a NT 2026.008 removeu a regra que faria isso (UB16-10). Você fornece o `vBC` conforme a legislação da operação, e o sinete não o presume. Documente de onde ele vem no seu sistema.
- **Relógio único.** Reprocessar uma nota antiga com o relógio de hoje pode trocar os dados e as alíquotas aplicáveis. Passe o fato gerador da operação (`contextoDeTempo({ emissao, fatoGerador })`).
- **Dataset trocado sem verificação.** Para carregar um novo conjunto de dados sem atualizar o pacote, verifique o pacote de dados com `conferirDataset` antes de chamar `carregarDataset`. A verificação confere os hashes das tabelas e do conjunto contra o manifesto.

## Veja também

- [Emitir a NFS-e](nfse.md).
- Referência: [`@sinete/nfe`](../referencia/nfe.md), [`@sinete/ibs-cbs`](../referencia/ibs-cbs.md) e [`@sinete/ibs-cbs-dados`](../referencia/ibs-cbs-dados.md).
