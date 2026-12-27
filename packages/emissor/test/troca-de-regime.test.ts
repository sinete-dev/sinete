/**
 * O roteiro de `docs/guia/como-fazer/trocar-regime-da-virada.md`: cada rejeição que a SEFAZ pode dar ao regime de janeiro
 * e fevereiro de 2027, contra uma SEFAZ simulada com as alíquotas que ela exige. O `@sinete/sefaz-sim` não confere
 * alíquota sozinho: as regras entram aqui, e leem o XML que saiu do emissor.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RegimeDaVirada } from '@sinete/core';
import { ErroDeValidacao, relogioFixo, relogioManual } from '@sinete/core';
import type { DadosNfe } from '@sinete/nfe';
import type { ContextoAutorizacao, RegraSim } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  pfxSintetico,
  REGRAS_PADRAO,
  redirecionarParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import type { DesfechoNfe, EmissorNfe } from '../src/nfe.ts';
import { criarEmissorNfe } from '../src/nfe.ts';
import { CNPJ_EMIT, IE_SP, item, nota } from './helpers/nota.ts';

const SENHA = 'senha-sintetica';
const JANEIRO = '2027-01-04T10:00:00-03:00';
let pfx: Uint8Array;

beforeAll(async () => {
  const relogio = relogioFixo('2026-12-01T10:00:00-03:00');
  pfx = pfxSintetico(await certificadoSintetico({ relogio, papel: 'titular', cnpj: CNPJ_EMIT }), SENHA);
}, 60_000);

/** O que a SEFAZ exige na nota comum. */
interface Exigencia {
  readonly pIBSUF: string;
  readonly pIBSMun: string;
  readonly pCBS: string;
  /** Se IBS e CBS têm de somar no total (VB01-10), ou de ficar fora dele. Ausente: ninguém confere, como hoje. */
  readonly soma?: boolean;
}
/** O texto da NT 2025.002 v1.61, que a v1.62 mantém para a emissão a partir de 01/03/2027. */
const PELA_NT: Exigencia = { pIBSUF: '0.05', pIBSMun: '0.05', pCBS: '10.40' };
/** A NT com só a tabela da CBS trocada: a UB56-20 pede a alíquota vigente, e as do IBS estão escritas na regra. */
const SO_A_CBS_DE_2026: Exigencia = { ...PELA_NT, pCBS: '0.90' };
/** As três regras ajustadas à decisão do STF. */
const PELO_STF: Exigencia = { pIBSUF: '0.10', pIBSMun: '0.00', pCBS: '0.90' };

const campo = (xml: string, tag: string): string | undefined => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1];

function sefaz(exigencia: Exigencia) {
  const clock = relogioManual(JANEIRO);
  const estado = { exigencia };
  let enviado = '';
  // UB18-10, UB37-10 e UB56-20. A devolução fica fora (exceção 2 das três).
  const total: RegraSim<ContextoAutorizacao> = {
    id: 'VB01-10',
    fonte: 'NT 2026.008 v1.02, implementação futura',
    conferir: () => {
      const { soma } = estado.exigencia;
      const somou = campo(enviado, 'vNFTot') !== campo(enviado, 'vNF');
      return soma === undefined || soma === somou ? undefined : { cStat: '1105', parametros: { nItem: '1' } };
    },
  };
  const aliquota = (
    id: string,
    tag: Exclude<keyof Exigencia, 'soma'>,
    cStat: string,
  ): RegraSim<ContextoAutorizacao> => ({
    id,
    fonte: 'NT 2025.002 v1.61',
    conferir: ({ nfe }) =>
      nfe.ide?.finNFe === '4' || campo(enviado, tag) === estado.exigencia[tag]
        ? undefined
        : { cStat, parametros: { nItem: '1' } },
  });
  const sim = criarSefazSim({
    exigirCertificado: false,
    relogio: clock,
    uf: 'SP',
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
    regras: {
      ...REGRAS_PADRAO,
      autorizacao: [
        ...REGRAS_PADRAO.autorizacao,
        aliquota('UB18-10', 'pIBSUF', '1026'),
        aliquota('UB37-10', 'pIBSMun', '1036'),
        aliquota('UB56-20', 'pCBS', '1037'),
        total,
      ],
    },
  });
  const direto = redirecionarParaSim(transporteSim(sim), URL_BASE_SIM);
  const transporte: Transporte = {
    ...direto,
    enviar: (p) => {
      const corpo = typeof p.corpo === 'string' ? p.corpo : new TextDecoder().decode(p.corpo);
      if (corpo.includes('<enviNFe')) enviado = corpo;
      return direto.enviar(p);
    },
  };
  const store = criarMemoriaStore({ relogio: clock, banco: criarBancoMemoria() });
  const emissor = (regimeDaVirada?: RegimeDaVirada): Promise<EmissorNfe> =>
    criarEmissorNfe({
      pfx,
      senha: SENHA,
      uf: 'SP',
      ambiente: 'homologacao',
      relogio: clock,
      store,
      aoDecidir: () => undefined,
      transporte: () => transporte,
      ...(regimeDaVirada === undefined ? {} : { montagem: { regimeDaVirada } }),
    });
  return { clock, sim, estado, emissor, enviado: () => enviado };
}

const base = item();
const itens = [
  {
    ...base,
    impostos: { ...base.impostos, ibsCbs: { classificacao: { CST: '000', cClassTrib: '000001', vBC: '15.00' } } },
  },
];
/** Um item de R$ 15,00. */
const venda = (nNF = 1, extra: Partial<DadosNfe> = {}): DadosNfe => nota({ nNF, itens, ...extra });
const cupom = (vPag: string, extra: Partial<DadosNfe> = {}, vTroco?: string): DadosNfe => {
  const { destinatario: _semDestinatario, ...resto } = venda(1, {
    modelo: '65',
    pagamento: { detPag: [{ tPag: '01', vPag }], ...(vTroco === undefined ? {} : { vTroco }) },
    ...extra,
  });
  return resto;
};
const cStat = (d: DesfechoNfe | undefined): string =>
  d?.tipo === 'autorizado' ? '100' : `${d?.tipo} ${'cStat' in (d ?? {}) ? (d as { cStat?: string }).cStat : ''}`;
const proc = (d: DesfechoNfe | undefined): string => {
  if (d?.tipo !== 'autorizado' || d.proc === undefined)
    throw new Error(`esperava autorizado, veio ${JSON.stringify(d)}`);
  return d.proc;
};

describe('a rejeição diz para qual regime mudar', () => {
  test.each([
    [
      'NT publicada, sem conferir o total',
      PELA_NT,
      { '2027-sem-soma': undefined, '2027': undefined, '2026': '1026', misto: '1037' },
    ],
    [
      'NT ajustada que manda somar no total',
      { ...PELA_NT, soma: true },
      { '2027-sem-soma': '1105', '2027': undefined, '2026': '1026', misto: '1037' },
    ],
    [
      'NT ajustada que manda deixar fora do total',
      { ...PELA_NT, soma: false },
      { '2027-sem-soma': undefined, '2027': '1105', '2026': '1026', misto: '1037' },
    ],
    [
      'só a tabela da CBS atualizada',
      SO_A_CBS_DE_2026,
      { '2027-sem-soma': '1037', '2027': '1037', '2026': '1026', misto: undefined },
    ],
    [
      'regras ajustadas às alíquotas de 2026',
      PELO_STF,
      { '2027-sem-soma': '1026', '2027': '1026', '2026': undefined, misto: '1026' },
    ],
  ] as const)('%s', async (_nome, exigencia, esperado) => {
    for (const regime of ['2027-sem-soma', '2027', '2026', 'misto'] as const) {
      const e = await sefaz(exigencia).emissor(regime);
      const rejeicao = esperado[regime];
      expect([regime, cStat(await e.emitir('v', venda()))]).toEqual([
        regime,
        rejeicao === undefined ? '100' : `recusado ${rejeicao}`,
      ]);
    }
  });

  test('a 1036 sai quando só a alíquota do município difere', async () => {
    const e = await sefaz({ ...PELO_STF, pIBSMun: '0.05' }).emissor('2026');
    expect(cStat(await e.emitir('v', venda()))).toBe('recusado 1036');
  });
});

describe('a troca', () => {
  test('sem versão nova: o emissor com outro regime emite a mesma nota, com a mesma `ref` e o mesmo número', async () => {
    const s = sefaz({ ...PELA_NT, soma: true });
    expect(cStat(await (await s.emissor()).emitir('v', venda()))).toBe('recusado 1105');
    const xml = proc(await (await s.emissor('2027')).emitir('v', venda()));
    expect([campo(xml, 'nNF'), campo(xml, 'pCBS'), campo(xml, 'vNFTot')]).toEqual(['1', '10.40', '16.58']);
  });

  test('sem escolher o regime, a nota sai com as alíquotas de 2027 e o preço sem os tributos no total', async () => {
    const xml = proc(await (await sefaz(PELA_NT).emissor()).emitir('v', cupom('15.00')));
    expect(['pCBS', 'pIBSUF', 'pIBSMun', 'vNFTot', 'vTroco'].map((t) => campo(xml, t))).toEqual([
      '10.40',
      '0.05',
      '0.05',
      '15.00',
      undefined,
    ]);
  });

  test('só numa nota, para experimentar: a opção dela passa por cima da do emissor', async () => {
    const s = sefaz(SO_A_CBS_DE_2026);
    const e = await s.emissor('2026');
    const d = await e.emitir('v', { nfe: venda(), montagem: { regimeDaVirada: 'misto' } });
    expect(campo(proc(d), 'pIBSUF')).toBe('0.05');
    expect(cStat(await e.emitir('w', venda(2)))).toBe('recusado 1026');
  });

  test('envio sem resposta antes da rejeição: o número fica preso, e o regime novo não entra no XML gravado', async () => {
    const s = sefaz(PELA_NT);
    s.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao' });
    expect(cStat(await (await s.emissor('2026')).emitir('v', venda()))).toBe('pendente 1026');
    const d = await (await s.emissor('2027')).emitir('v', venda());
    expect(cStat(d)).toBe('pendente 1026');
    expect(campo(s.enviado(), 'pCBS')).toBe('0.90');
  });

  test('NFC-e off-line já impressa: a rejeição na transmissão deixa o cupom pendente', async () => {
    const s = sefaz(PELA_NT);
    s.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: Infinity });
    const contingencia = { tpEmis: '9', dhCont: new Date(JANEIRO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ' } as const;
    await (await s.emissor('2026')).emitir('v', cupom('15.00', { contingencia }));
    s.sim.limparFalhas();
    expect(cStat(await (await s.emissor('2027')).retomar('v'))).toBe('pendente 1026');
  });
});

describe('o pagamento muda junto', () => {
  const recusa = async (dados: DadosNfe): Promise<string[]> => {
    const erro = await (await sefaz(PELA_NT).emissor('2027')).emitir('v', dados).catch((e: unknown) => e);
    if (!(erro instanceof ErroDeValidacao)) throw new Error(`esperava a recusa da montagem, veio ${String(erro)}`);
    return erro.ocorrencias.map((o) => `${o.code} ${/rejeição \d+/.exec(o.mensagem)?.[0]}`);
  };

  test('no `2027`, o caixa que cobra ou devolve pelo preço sem os tributos é barrado antes do envio', async () => {
    expect(await recusa(cupom('15.00'))).toEqual(['pagamento_invalido rejeição 865']);
    expect(await recusa(cupom('20.00', {}, '5.00'))).toEqual(['valor_divergente rejeição 869']);
  });

  test('sem `vTroco`, o sinete põe o troco pelo total novo, e a nota passa', async () => {
    const xml = proc(await (await sefaz(PELA_NT).emissor('2027')).emitir('v', cupom('20.00')));
    expect([campo(xml, 'vNFTot'), campo(xml, 'vTroco')]).toEqual(['16.58', '3.42']);
  });
});

describe('nota autorizada com a CBS de 10,4% e o regime errado', () => {
  test('no prazo: cancela, e emite outra com outro número no regime certo', async () => {
    const s = sefaz(PELA_NT);
    const e = await s.emissor('2027');
    const errada = await e.emitir('v', venda());
    const xml = proc(errada);
    s.estado.exigencia = PELO_STF;
    const pedido = {
      chave: (errada as { id: string }).id,
      nProt: campo(xml, 'nProt') as string,
      xJust: 'Alíquota da CBS de outro regime',
    };
    expect((await e.cancelar(pedido)).tipo).toBe('registrado');
    const certa = proc(await (await s.emissor('2026')).emitir('v-2', venda(2)));
    expect([campo(certa, 'pCBS'), campo(certa, 'vNFTot')]).toEqual(['0.90', '15.00']);
  });

  test('fora do prazo de 24 horas: 501', async () => {
    const s = sefaz(PELA_NT);
    const e = await s.emissor('2027');
    const d = await e.emitir('v', venda());
    s.clock.avancar(25 * 3_600_000);
    const c = await e.cancelar({
      chave: (d as { id: string }).id,
      nProt: campo(proc(d), 'nProt') as string,
      xJust: 'Alíquota da CBS de outro regime',
    });
    expect([c.tipo, 'cStat' in c ? c.cStat : undefined]).toEqual(['recusado', '501']);
  });

  test('a devolução dela leva os 10,4%, mesmo com o emissor já no `2026`', async () => {
    const s = sefaz(PELA_NT);
    const origem = await (await s.emissor('2027')).emitir('v', venda());
    s.estado.exigencia = PELO_STF;
    const devolucao = venda(2, {
      natOp: 'DEVOLUCAO DE VENDA',
      tpNF: '0',
      finNFe: '4',
      itens: itens.map((i) => ({ ...i, produto: { ...i.produto, CFOP: '1202' } })),
      pagamento: { detPag: [{ tPag: '90', vPag: '0.00' }] },
      referenciadas: [{ refNFe: (origem as { id: string }).id }],
      origemIbsCbs: { fatoGerador: '2027-01-04', regime: '2027' },
    });
    const xml = proc(await (await s.emissor('2026')).emitir('d', devolucao));
    expect([campo(xml, 'pCBS'), campo(xml, 'vNFTot')]).toEqual(['10.40', '16.58']);
  });
});
