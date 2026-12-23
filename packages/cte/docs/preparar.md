# Como preparar um projeto para o CT-e

O `@sinete/cte` é privado: não está no npm nem no pacote `sinete`. Por enquanto, ele se usa a partir de uma cópia do monorepo. Esta página liga um projeto vazio a essa cópia e cria os dois arquivos que todas as outras páginas usam.

## 1. Construa o monorepo e ligue o projeto a ele

Você precisa do Bun na versão 1.4.2 ou mais nova. Dentro da cópia do monorepo:

```sh
bun install
bun run build
```

Numa pasta vazia, fora do monorepo, aponte `node_modules/@sinete` para a pasta `packages` dele. Troque `/caminho/do/sinete` pelo caminho da sua cópia:

```sh
mkdir -p meu-cte/node_modules
cd meu-cte
ln -s /caminho/do/sinete/packages node_modules/@sinete
echo '{ "type": "module" }' > package.json
```

O nome de cada pasta de `packages` é o nome do pacote, então `@sinete/cte`, `@sinete/core` e os outros passam a resolver. Se você atualizar o monorepo, rode o build de novo.

O Bun roda TypeScript sem conferir os tipos. Para o editor conferi-los e mostrar os campos, ligue também os tipos do Bun:

```sh
ln -s /caminho/do/sinete/node_modules/@types node_modules/@types
```

E crie um `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "es2022",
    "lib": ["es2023", "dom"],
    "module": "preserve",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "types": ["bun"],
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  }
}
```

Para conferir os tipos fora do editor, rode `/caminho/do/sinete/node_modules/.bin/tsc --noEmit -p .` na pasta do projeto.

Algumas páginas apontam para o guia geral do sinete, que importa de `sinete/...`. Aqui, troque por `@sinete/...`: `sinete/emissor` vira `@sinete/emissor`.

## 2. Os dados de exemplo

Crie `dados.ts`. É a prestação que as páginas usam: uma transportadora do regime normal leva soja de Cuiabá a São Paulo, e o destinatário paga o frete.

```ts exemplos/dados.ts
import type {
  Carga,
  DadosComunsCte,
  Destinatario,
  Documentos,
  EmitenteOs,
  EnderecoEmitente,
  EnderecoParticipante,
  Rodoviario,
} from '@sinete/cte';
import { montarChaveAcesso } from '@sinete/validators';

export const cuiaba: EnderecoEmitente = {
  xLgr: 'AVENIDA FICTICIA',
  nro: '100',
  xBairro: 'CENTRO',
  cMun: '5103403',
  xMun: 'CUIABA',
  UF: 'MT',
};
export const saoPaulo: EnderecoParticipante = { ...cuiaba, cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' };

/** O tipo é o do CT-e OS, que só aceita pessoa jurídica: assim os mesmos dados servem aos dois modelos. */
export const emitente: EmitenteOs = {
  CNPJ: '11222333000181',
  IE: '00130000019',
  xNome: 'TRANSPORTADORA SINTETICA LTDA',
  CRT: '3',
  endereco: cuiaba,
};
export const destinatario: Destinatario = {
  CNPJ: '11444777000161',
  IE: '110042490000',
  xNome: 'INDUSTRIA SINTETICA LTDA',
  endereco: saoPaulo,
};

/** Chave de uma NF-e de exemplo. No seu sistema, ela vem da nota do embarcador. */
export const chaveDaNfe = (numero: number): string =>
  montarChaveAcesso({
    cUF: '51',
    aamm: '2612',
    emitente: '11222333000181',
    mod: '55',
    serie: 1,
    nNF: numero,
    tpEmis: '1',
    cNF: String(10_000_000 + numero),
  });

type Prestacao = DadosComunsCte & { carga: Carga; documentos: Documentos; rodoviario: Rodoviario };

export const dados: Prestacao = {
  serie: 1,
  nCT: 10,
  CFOP: '6352',
  natOp: 'PRESTACAO DE SERVICO DE TRANSPORTE',
  inicio: { cMun: '5103403', xMun: 'CUIABA', UF: 'MT' },
  fim: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
  emitente,
  remetente: { CPF: '11144477735', IE: '00130000019', xNome: 'PRODUTOR RURAL SINTETICO', endereco: cuiaba },
  destinatario,
  tomador: { papel: 'destinatario', indIEToma: '1' },
  prestacao: {
    componentes: [
      { xNome: 'FRETE PESO', vComp: '4000.00' },
      { xNome: 'PEDAGIO', vComp: '250.50' },
    ],
  },
  impostos: { icms: { CST: '00', vBC: '4250.50', pICMS: '12' } },
  carga: {
    vCarga: '150000.00',
    proPred: 'SOJA EM GRAOS',
    quantidades: [{ cUnid: '01', tpMed: 'PESO BRUTO', qCarga: '30000' }],
  },
  documentos: { nfe: [{ chave: chaveDaNfe(1) }, { chave: chaveDaNfe(2) }] },
  rodoviario: { RNTRC: '12345678' },
};
```

Os nomes dos campos são os do leiaute oficial (`xNome`, `CFOP`, `vCarga`). Os grupos que o leiaute chama por sigla têm nome em português (`remetente`, `prestacao`, `carga`). Valores e quantidades vão como texto, com ponto decimal. Os CNPJ, o CPF e as inscrições são de teste, com dígito verificador válido.

Os dados não trazem o grupo do IBS e da CBS, e por isso servem ao simulador, mas não à SEFAZ de homologação: lá, o regime normal precisa [informá-lo](ibs-cbs.md).

`tomador` é quem paga o serviço. Aqui é o destinatário, e `indIEToma: '1'` diz que ele é contribuinte do ICMS. `2` é o contribuinte isento de inscrição e `9`, o não contribuinte.

## 3. O simulador

Crie `simulador.ts`. Ele monta uma SEFAZ em memória, com relógio próprio, um certificado sintético e um cliente que fala com ela.

```ts exemplos/simulador.ts
import type { Assinador, RelogioManual } from '@sinete/core';
import { contextoDeTempo, relogioManual } from '@sinete/core';
import type { ClienteCte, DadosCte, MontarCteOpcoes } from '@sinete/cte';
import { assinarCte, criarClienteCte, montarCte } from '@sinete/cte';
import type { SefazSimCte } from '@sinete/cte/sefaz-sim';
import { criarSefazSimCte, redirecionarCteParaSim } from '@sinete/cte/sefaz-sim';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, pfxSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';

export interface Simulador {
  /** O relógio da SEFAZ e da emissão. Anda com `relogio.avancar(ms)`. */
  readonly relogio: RelogioManual;
  /** A SEFAZ simulada: provoca falhas e mostra o que foi registrado. */
  readonly sim: SefazSimCte;
  /** O ambiente e a data de emissão, para toda montagem. */
  readonly opcoes: MontarCteOpcoes;
  /** Assina o CT-e e os eventos, com o certificado da transportadora. */
  readonly assinador: Assinador;
  /** Os serviços da SEFAZ, com o mesmo certificado. */
  readonly cliente: ClienteCte;
  /** Monta, assina e autoriza numa chamada, para os exemplos que partem de um CT-e autorizado. */
  autorizar(dados: DadosCte): Promise<{ chave: string; nProt: string; cteProc: string }>;
  /** O certificado e o cliente de outra empresa. */
  certificadoDe(cnpj: string): Promise<CertificadoSintetico>;
  clienteDe(certificado: CertificadoSintetico): ClienteCte;
  /** Um PFX no lugar do arquivo da empresa, e o transporte que o usa. Só os exemplos do emissor precisam. */
  gerarPfx(): Promise<{ pfx: Uint8Array; senha: string; transporte: () => Transporte }>;
}

/** Uma SEFAZ simulada, vazia, e o que uma transportadora de MT precisa para falar com ela. */
export async function prepararSimulador(): Promise<Simulador> {
  const relogio = relogioManual('2026-12-23T10:00:00-04:00');
  const sim = criarSefazSimCte({ relogio });
  const opcoes: MontarCteOpcoes = { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogio }) };

  const certificadoDe = (cnpj: string) => certificadoSintetico({ relogio, papel: 'titular', cnpj });
  const transporteDe = (certificado: CertificadoSintetico) =>
    redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: certificado.der }), URL_BASE_SIM);
  const clienteDe = (certificado: CertificadoSintetico) =>
    criarClienteCte({
      transporte: transporteDe(certificado),
      assinador: certificado.assinador,
      ambiente: 'homologacao',
      uf: 'MT',
      relogio,
    });

  const certificado = await certificadoDe('11222333000181');
  const { assinador } = certificado;
  const cliente = clienteDe(certificado);

  async function autorizar(dados: DadosCte) {
    const montagem = await montarCte(dados, opcoes);
    if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
    const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
    if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
    const { chCTe: chave, nProt, cteProc } = r.valor;
    if (nProt === undefined || cteProc === undefined) throw new Error(`autorização incompleta: ${chave}`);
    return { chave, nProt, cteProc };
  }

  async function gerarPfx() {
    const senha = 'senha-sintetica';
    const ac = await certificadoSintetico({ relogio, papel: 'ac' });
    const titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: '11222333000181', emissor: ac });
    return { pfx: pfxSintetico(titular, senha, { cadeia: [ac] }), senha, transporte: () => transporteDe(titular) };
  }

  return { relogio, sim, opcoes, assinador, cliente, autorizar, certificadoDe, clienteDe, gerarPfx };
}
```

A interface `Simulador` explica cada parte. As que aparecem em quase toda página são `opcoes`, `assinador` e `cliente`. O `autorizar` do simulador resume a [primeira emissão](emitir.md) numa chamada, e não se confunde com `cliente.autorizar`, que envia um CT-e já assinado.

O que a SEFAZ simulada registra vale só enquanto o programa roda. Cada `prepararSimulador()` cria uma vazia. Os XML e PDF que os programas gravam ficam na pasta, com nome fixo, e a execução seguinte os sobrescreve.

## 4. Rode

Com os dois arquivos na pasta, copie o programa de qualquer página, com o nome que ela dá, e rode:

```sh
bun emitir.ts
```

O programa de uma página está inteiro nela: junte os blocos de `ts` na ordem em que aparecem. Quando uma página tem mais de um programa, o texto diz onde o próximo começa.

## Veja também

- [Emitir um CT-e rodoviário](emitir.md), o primeiro programa.
- [Roteiro de homologação](homologacao.md), para trocar o simulador pela SEFAZ.
