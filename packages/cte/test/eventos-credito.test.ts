/** Apropriação do crédito presumido e o estorno (NT 2026.004, itens 10 e 11), contra o simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { Uf } from '@sinete/core';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type {
  ApropriacaoCreditoPresumidoCte,
  ClienteCte,
  DadosCte,
  EstornoCreditoPresumidoCte,
  ResultadoConsulta,
  ResultadoEventoCte,
} from '../src/index.ts';
import { criarClienteCte, cteEndpoint, recuperarEventoRegistrado } from '../src/index.ts';
import { procEventoCTeElement } from '../src/schemas/eventos/4.00.ts';
import { CNPJ_EMIT, CNPJ_TERCEIRO, chaveDoc, cte } from './helpers/cte.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, autorizado, certificado, codigo, montado, ocorrencias } from './helpers/sim.ts';

let emitente: CertificadoSintetico;
let terceiro: CertificadoSintetico;
beforeAll(async () => {
  [emitente, terceiro] = await Promise.all([certificado(), certificado({ cnpj: CNPJ_TERCEIRO })]);
}, 60_000);

const MEI: DadosCte = cte({ emitente: { ...cte().emitente, CRT: '4' } as DadosCte['emitente'] });
const tomador = { CNPJ: CNPJ_TERCEIRO };

const apropriar = (
  chave: string,
  extra: Partial<ApropriacaoCreditoPresumidoCte> = {},
): ApropriacaoCreditoPresumidoCte => ({
  chave,
  nSeqEvento: 1,
  tomador,
  vBCCredPres: '1000.00',
  cCredPres: '02',
  ibs: { pCredPres: '0.10', vCredPres: '1.00' },
  cbs: { pCredPres: '8.1234', vCredPres: '81.23' },
  declaraPagamento: true,
  ...extra,
});

interface Base extends Cenario {
  readonly chave: string;
  readonly nProt: string;
  readonly doTomador: ClienteCte;
}
async function doMei(dados: DadosCte = MEI): Promise<Base> {
  const a = await autorizado(emitente, dados);
  return { ...a, doTomador: criarClienteCte({ ...a.cliente.opcoes, assinador: terceiro.assinador }) };
}
const protocolo = (r: ResultadoEventoCte): string => {
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  return r.valor.nProt as string;
};
const estorno = (b: Base, nProtApropCredPres: string): EstornoCreditoPresumidoCte => ({
  chave: b.chave,
  nSeqEvento: 1,
  tomador,
  nProt: b.nProt,
  nProtApropCredPres,
  nSeqApropriacao: 1,
  vCredPresIBS: '1.00',
  vCredPresCBS: '81.23',
});

describe('apropriação', () => {
  test('vai à SVRS, com a declaração, e aceita novas apropriações', async () => {
    const b = await doMei();
    const r = await b.doTomador.apropriacaoCreditoPresumido(apropriar(b.chave));
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.cStat).toBe('135');
    expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
    expect(r.valor.procEventoCTe).toContain('<xDecPag>Declaro, para fins de apropriacao');
    const svrs = cteEndpoint({ ambiente: 'homologacao', servico: 'CTeRecepcaoEventoV4', uf: 'RS' });
    expect(b.pedidos.at(-1)?.url).toBe(svrs.url);
    protocolo(await b.doTomador.apropriacaoCreditoPresumido(apropriar(b.chave, { nSeqEvento: 2 })));
  });

  test('confere o código e os valores antes de enviar, com a rejeição de cada regra', async () => {
    const { cliente } = await doMei();
    const chave = chaveDoc(1, '57');
    const de = async (extra: Partial<ApropriacaoCreditoPresumidoCte>): Promise<string[]> => {
      try {
        await cliente.apropriacaoCreditoPresumido(apropriar(chave, extra));
        return [];
      } catch (e) {
        const { ocorrencias: os } = e as { ocorrencias: readonly { caminho: string; mensagem: string }[] };
        return os.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1] ?? 'schema'}`);
      }
    };
    const [semIbs, semCbs] = [{ ibs: undefined }, { cbs: undefined }] as unknown as [object, object];
    expect(await de({ nSeqEvento: 1000 })).toEqual(['nSeqEvento 636']);
    expect(await de({ cCredPres: '99' })).toEqual(['cCredPres 1061']);
    expect(await de({ cCredPres: '04' })).toEqual(['cCredPres 1062', 'cCredPres 1063']);
    expect(await de({ cCredPres: '01' })).toEqual(['cCredPres 1063']);
    expect(await de({ cCredPres: '10', declaraPagamento: false })).toEqual([
      'cCredPres 1062',
      'cCredPres 1063',
      'ibs 1064',
    ]);
    expect(await de({ cCredPres: '08' })).toEqual(['cCredPres 1063', 'cbs 1067', 'declaraPagamento 1071']);
    expect(await de({ ...semIbs, ...semCbs })).toEqual(['ibs 1065', 'cbs 1068']);
    expect(await de({ ibs: { pCredPres: '0.10', vCredPres: '1.02' } })).toEqual(['ibs.vCredPres 1066']);
    expect(await de({ ibs: { pCredPres: '0.10', vCredPres: '0.99' } })).toEqual([]);
    expect(await de({ cbs: { pCredPres: '8.00', vCredPres: '81.23' } })).toEqual(['cbs.vCredPres 1069']);
    expect(await de({ declaraPagamento: false })).toEqual(['declaraPagamento 1070']);
    expect(await de({ tomador: { CPF: '1' } })).toEqual(['tomador.CPF 905']);
    expect(await de({ ibs: { pCredPres: 'x', vCredPres: '1.00' } })).toEqual(['ibs.pCredPres schema']);
  });

  test('a SVRS recusa: outro autor, transportador comum e CT-e cancelado', async () => {
    const b = await doMei();
    expect(
      codigo(await b.cliente.apropriacaoCreditoPresumido(apropriar(b.chave, { tomador: { CNPJ: CNPJ_EMIT } }))),
    ).toBe('recusado 755');
    await b.cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust: 'Prestacao nao realizada' });
    expect(codigo(await b.doTomador.apropriacaoCreditoPresumido(apropriar(b.chave)))).toBe('recusado 218');
    const comum = await doMei(cte());
    expect(codigo(await comum.doTomador.apropriacaoCreditoPresumido(apropriar(comum.chave)))).toBe('recusado 1060');
    expect(codigo(await comum.doTomador.estornoCreditoPresumido(estorno(comum, '1'.repeat(15))))).toBe('recusado 1089');
  });

  test('o autorizador da UF não recebe o evento, e o CT-e substituído não o aceita', async () => {
    const b = await doMei();
    const naUf = criarClienteCte({
      ...b.doTomador.opcoes,
      endpoint: ({ servico, uf }) => cteEndpoint({ ambiente: 'homologacao', servico, uf }),
    });
    expect(codigo(await naUf.apropriacaoCreditoPresumido(apropriar(b.chave)))).toBe('recusado 629');
    const xObs = 'Valor da prestacao diferente do combinado';
    protocolo(await b.doTomador.prestacaoDesacordo({ chave: b.chave, nSeqEvento: 1, tomador, xObs }));
    const novo = await montado({ ...MEI, nCT: 60, substituicao: { chave: b.chave } } as DadosCte);
    expect(codigo(await b.cliente.autorizar(await assinar(novo, emitente)))).toBe('autorizado 100');
    expect(codigo(await b.doTomador.apropriacaoCreditoPresumido(apropriar(b.chave)))).toBe('recusado 664');
  });

  test('o simulador aplica as mesmas regras a quem não usa a conferência do cliente', async () => {
    const b = await doMei();
    const { tabelas, ...resto } = (await import('@sinete/ibs-cbs-dados/embarcado')).datasetEmbarcado();
    // Uma tabela em que o 99 existe: o cliente deixa passar, a SVRS não.
    const credPres = tabelas.credPres.map((r) => (r.chave === '02' ? { ...r, chave: '99' } : r));
    const dataset = { ...resto, tabelas: { ...tabelas, credPres } };
    const cliente = criarClienteCte({ ...b.doTomador.opcoes, dataset });
    const pedido = apropriar(b.chave, { cCredPres: '99' });
    expect(codigo(await cliente.apropriacaoCreditoPresumido(pedido))).toBe('recusado 1061');
  });
});

test('sem resposta: a recuperação pergunta à UF e, se ela não mostra o evento, à SVRS', async () => {
  const b = await doMei();
  b.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, { servico: 'CTeRecepcaoEventoV4' });
  const cli = criarClienteCte({ ...b.doTomador.opcoes, timeoutMs: 200 });
  await expect(cli.apropriacaoCreditoPresumido(apropriar(b.chave))).rejects.toThrow();
  const procurado = { tpEvento: '211110', nSeqEvento: 1 } as const;
  const consultas = async (): Promise<[boolean, string[]]> => {
    const antes = b.pedidos.length;
    const { registrado } = await recuperarEventoRegistrado(cli, b.chave, procurado);
    return [registrado, b.pedidos.slice(antes).map((p) => new URL(p.url).hostname)];
  };
  const host = (uf: Uf): string => cteEndpoint({ ambiente: 'homologacao', servico: 'CTeConsultaV4', uf }).host;
  expect(await consultas()).toEqual([true, [host('MT')]]);
  b.sim.definirParalisacao('108', 'MT');
  // No simulador, a SVRS não atende a consulta de MT: a resposta dela a um CT-e de outra UF não foi verificada.
  expect(await consultas()).toEqual([false, [host('MT'), host('RS')]]);
});

describe('recuperação com respostas dos dois autorizadores', () => {
  const procurado = { tpEvento: '211110', nSeqEvento: 1 } as const;
  const semEvento = { tipo: 'autorizado', valor: { eventos: [] } } as unknown as ResultadoConsulta;
  const parada = { tipo: 'indisponivel', cStat: '108' } as unknown as ResultadoConsulta;
  /** Cliente que responde a consulta, na ordem, com o resultado ou a falha dados. */
  const falso = (...respostas: readonly (ResultadoConsulta | Error)[]): { cliente: ClienteCte; a: unknown[] } => {
    const a: unknown[] = [];
    const consultar: ClienteCte['consultar'] = async (_chave, _uf, opcoes) => {
      const r = respostas[a.length];
      a.push(opcoes?.autorizador);
      if (r === undefined || r instanceof Error) throw r ?? new Error('consulta a mais');
      return r;
    };
    return { cliente: { consultar } as ClienteCte, a };
  };
  const chave = chaveDoc(1, '57');

  test('a UF fora do ar não impede a pergunta à SVRS, e a falha não vira ausência', async () => {
    const { cliente, a } = falso(new Error('timeout'), semEvento);
    await expect(recuperarEventoRegistrado(cliente, chave, procurado)).rejects.toThrow('timeout');
    expect(a).toEqual(['uf', 'SVRS']);
  });

  test('a resposta indecisa de uma vale mais que a ausência na outra', async () => {
    for (const ordem of [
      [semEvento, parada],
      [parada, semEvento],
    ] as const) {
      const r = await recuperarEventoRegistrado(falso(...ordem).cliente, chave, procurado);
      expect(r).toEqual({ registrado: false, consulta: parada });
    }
    const r = await recuperarEventoRegistrado(falso(semEvento, semEvento).cliente, chave, procurado);
    expect(r).toEqual({ registrado: false, consulta: semEvento });
  });

  test('cancelar a chamada para na primeira', async () => {
    const { cliente, a } = falso(new Error('abortado'), semEvento);
    const signal = AbortSignal.abort();
    await expect(recuperarEventoRegistrado(cliente, chave, procurado, { signal })).rejects.toThrow('abortado');
    expect(a).toEqual(['uf']);
  });

  test('a UF que já autoriza na SVRS é perguntada uma vez', async () => {
    const { cliente, a } = falso(semEvento);
    expect((await recuperarEventoRegistrado(cliente, `43${chave.slice(2)}`, procurado)).registrado).toBe(false);
    expect(a).toEqual(['SVRS']);
  });
});

describe('estorno', () => {
  test('anula a apropriação, uma vez', async () => {
    const b = await doMei();
    const nProt = protocolo(await b.doTomador.apropriacaoCreditoPresumido(apropriar(b.chave)));
    const p = estorno(b, nProt);
    const de = async (e: EstornoCreditoPresumidoCte): Promise<string> =>
      codigo(await b.doTomador.estornoCreditoPresumido(e));
    expect(await de({ ...p, nProt: '1'.repeat(15) })).toBe('recusado 222');
    expect(await de({ ...p, nProtApropCredPres: '1'.repeat(15) })).toBe('recusado 1002');
    expect(await de({ ...p, nSeqApropriacao: 2 })).toBe('recusado 1088');
    const r = await b.doTomador.estornoCreditoPresumido(p);
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(r.valor.procEventoCTe).toContain(`<idEvento>${b.chave}211110001</idEvento>`);
    expect(validarRaiz(procEventoCTeElement, r.valor.procEventoCTe)).toEqual([]);
    expect(await de({ ...p, nSeqEvento: 2 })).toBe('recusado 1002');
  });

  test('confere o pedido antes de enviar', async () => {
    const b = await doMei();
    const p = { ...estorno(b, '12'), nSeqApropriacao: 0, vCredPresIBS: '1,00' };
    const campos = (await ocorrencias(b.doTomador.estornoCreditoPresumido(p))).map((o) => o.split(' ')[0]);
    expect(campos).toEqual(['nProtApropCredPres', 'vCredPresIBS', 'nSeqApropriacao']);
  });
});
