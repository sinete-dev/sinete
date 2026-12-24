/** `criarEmissorCte` contra o simulador do CT-e, com o PFX sintético e os bytes gravados no store em memória. */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { ErroDeConfiguracao, ErroDeValidacao, relogioManual } from '@sinete/core';
import type { TransmissaoStore } from '@sinete/emissor';
import { criarBancoMemoria, criarMemoriaStore } from '@sinete/emissor/memoria';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, pfxSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { PedidoTransporte, PoliticaDeHosts } from '@sinete/transport';
import tabela from '../src/data/emissor.json' with { type: 'json' };
import matriz from '../src/data/matriz-regras.json' with { type: 'json' };
import type { DesfechoCte, EmissorCte, EmissorCteOpcoes } from '../src/emissor/index.ts';
import { criarEmissorCte, ehTransitorioCte, perfilCte } from '../src/emissor/index.ts';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../src/index.ts';
import { cteHostsDoAmbiente } from '../src/index.ts';
import { rejeicaoCtePorCodigo } from '../src/rejeicoes/index.ts';
import type { SefazSimCte } from '../src/sefaz-sim/index.ts';
import { criarSefazSimCte, redirecionarCteParaSim } from '../src/sefaz-sim/index.ts';
import { CNPJ_EMIT, cte, EMISSAO, EXTERIOR } from './helpers/cte.ts';
import { pessoas } from './helpers/os.ts';
import { simplificado } from './helpers/simplificado.ts';

const SENHA = 'senha-sintetica';
const RECEPCAO = { servico: 'CTeRecepcaoSincV4' } as const;
const EVENTO = { servico: 'CTeRecepcaoEventoV4' } as const;
const XJUST = 'Carga recusada antes da coleta';

let titular: CertificadoSintetico;
let pfx: Uint8Array;
beforeAll(async () => {
  const relogio = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio, papel: 'ac', diasDeValidade: 3650 });
  titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  pfx = pfxSintetico(titular, SENHA, { cadeia: [ac] });
}, 60_000);

interface Cenario {
  readonly relogio: RelogioManual;
  readonly sim: SefazSimCte;
  readonly store: TransmissaoStore;
  readonly emissor: EmissorCte;
  readonly guardados: string[];
  /** Serviços chamados, na ordem. */
  readonly servicos: string[];
  /** Chamado antes de cada envio, com o nome do serviço. */
  aoChamar?: (servico: string) => void;
  /** Troca o texto da resposta, para o que o simulador não produz. */
  aoResponder?: (texto: string) => string;
}

async function cenario(extra: Partial<EmissorCteOpcoes> = {}): Promise<Cenario> {
  const relogio = relogioManual(EMISSAO);
  const sim = criarSefazSimCte({ relogio });
  const store = criarMemoriaStore({ relogio, banco: criarBancoMemoria() });
  const guardados: string[] = [];
  const servicos: string[] = [];
  const emissor = await criarEmissorCte({
    pfx,
    senha: SENHA,
    ambiente: 'homologacao',
    uf: 'MT',
    relogio,
    store,
    timeoutMs: 200,
    aoDecidir: (r, d) => {
      guardados.push(`${r.ref} ${d.tipo}`);
    },
    transporte: ({ politica }) => {
      const real = redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: titular.der }), URL_BASE_SIM);
      return {
        ...real,
        enviar: async (p: PedidoTransporte) => {
          // A política do emissor sobre a URL da SEFAZ, antes do redirecionamento.
          if (politica === undefined) throw new Error('transporte sem política de hosts');
          await politica.conferir({
            url: new URL(p.url),
            metodo: p.metodo ?? 'POST',
            corpo: p.corpo,
            endpoint: undefined,
          });
          const servico = new URL(p.url).pathname.split('/').pop() as string;
          servicos.push(servico);
          c.aoChamar?.(servico);
          const r = await real.enviar(p);
          if (c.aoResponder === undefined) return r;
          const texto = c.aoResponder(r.texto());
          return { ...r, corpo: new TextEncoder().encode(texto), texto: () => texto };
        },
      };
    },
    ...extra,
  });
  const c: Cenario = { relogio, sim, store, emissor, guardados, servicos };
  return c;
}

const resumo = (d: DesfechoCte | undefined): string =>
  d === undefined ? '' : [d.tipo, 'motivo' in d ? d.motivo : '', 'cStat' in d ? d.cStat : ''].filter(Boolean).join(' ');

async function autorizado(
  c: Cenario,
  e: DadosCte | DadosCteSimplificado | DadosCteOs = cte(),
): Promise<Extract<DesfechoCte, { tipo: 'autorizado' }>> {
  const d = await c.emissor.emitir('cte-1', e);
  if (d.tipo !== 'autorizado') throw new Error(resumo(d));
  return d;
}

describe('emitir e retomar', () => {
  test('guarda o cteProc com os bytes gravados e apaga a gravação', async () => {
    const c = await cenario();
    const d = await autorizado(c);
    expect(c.guardados).toEqual(['cte-1 autorizado']);
    expect(d.proc).toContain(c.sim.cte(d.id)?.xml as string);
    expect(await c.store.ler('cte' as never, 'cte-1')).toBeUndefined();
    expect(d.documento as string).toBe('cte');
  });

  test('sem resposta depois de a SEFAZ autorizar: a consulta conclui, sem reenviar', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, RECEPCAO);
    expect(resumo(await c.emissor.emitir('cte-1', cte()))).toBe('autorizado 100');
    expect(c.servicos).toEqual(['CTeRecepcaoSincV4', 'CTeConsultaV4']);
  });

  test('sem resposta antes de a SEFAZ receber: reenvia uma vez os mesmos bytes', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, RECEPCAO);
    expect(resumo(await c.emissor.emitir('cte-1', cte()))).toBe('autorizado 100');
    expect(c.servicos).toEqual(['CTeRecepcaoSincV4', 'CTeConsultaV4', 'CTeRecepcaoSincV4']);
  });

  test('o Simplificado segue o mesmo caminho, pelo serviço dele', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'CTeRecepcaoSimpV4' });
    const d = await autorizado(c, simplificado());
    expect(c.servicos).toEqual(['CTeRecepcaoSimpV4', 'CTeConsultaV4', 'CTeRecepcaoSimpV4']);
    expect(d.proc).toStartWith('<cteSimpProc ');
    expect(c.sim.cte(d.id)?.tpCTe).toBe('5');
    const invalido = c.emissor.emitir('cte-2', { cte: simplificado({ prestacoes: [] }), montagem: {} });
    await expect(invalido).rejects.toBeInstanceOf(ErroDeValidacao);
    const xJust = XJUST;
    expect((await c.emissor.cancelar({ chave: d.id, xJust })).tipo).toBe('registrado');
  });

  test('o CT-e OS segue o mesmo caminho, pelo serviço dele', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'CTeRecepcaoOSV4' });
    const d = await autorizado(c, pessoas());
    expect(c.servicos).toEqual(['CTeRecepcaoOSV4', 'CTeConsultaV4', 'CTeRecepcaoOSV4']);
    expect(d.proc).toStartWith('<cteOSProc ');
    const invalido = c.emissor.emitir('cte-2', pessoas({ tomador: undefined }));
    await expect(invalido).rejects.toBeInstanceOf(ErroDeValidacao);
    expect((await c.emissor.cancelar({ chave: d.id, xJust: XJUST })).tipo).toBe('registrado');
  });

  test('570 no reenvio de uma substituição: a consulta diz se é a dela', async () => {
    const c = await cenario();
    const exterior = { exterior: true, xNome: 'BUYER', endereco: EXTERIOR };
    const tomador = { indIEToma: '9', outro: exterior } as unknown as DadosCte['tomador'];
    const { id: chave } = await autorizado(c, cte({ tomador }));
    const substituto = (nCT: number): DadosCte => cte({ nCT, tomador, substituicao: { chave } });
    // O 1º envio chega à SEFAZ só depois da consulta, que ainda não acha a chave.
    c.servicos.length = 0;
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, RECEPCAO);
    c.aoResponder = (t): string => {
      delete c.aoResponder;
      return t.replace(/<cStat>\d+<\/cStat><xMotivo>[^<]*<\/xMotivo>.*<\/retConsSitCTe>/s, (r) => {
        expect(r).toContain('<cStat>100</cStat>');
        return '<cStat>217</cStat><xMotivo>Rejeição: CTe não consta na base de dados da SEFAZ</xMotivo><cUF>51</cUF></retConsSitCTe>';
      });
    };
    expect(resumo(await c.emissor.emitir('sub-1', substituto(60)))).toBe('autorizado 100');
    const envio = ['CTeRecepcaoSincV4', 'CTeConsultaV4'];
    expect(c.servicos).toEqual([...envio, ...envio]);
    // Outro substituto do mesmo CT-e: a chave não consta, e a recusa é definitiva, sem reenvio.
    c.servicos.length = 0;
    expect(resumo(await c.emissor.emitir('sub-2', substituto(61)))).toBe('recusado 570');
    expect(c.servicos).toEqual(envio);
    expect(await c.store.ler('cte' as never, 'sub-2')).toBeUndefined();
  });

  test('nem a consulta responde: fica pendente, e a retomada termina com os mesmos bytes', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, RECEPCAO);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
    const d = await c.emissor.emitir('cte-1', cte());
    expect(resumo(d)).toBe('pendente sem-resposta');
    const gravado = await c.store.ler('cte' as never, 'cte-1');
    expect(gravado?.id).toBe(d.id);
    expect(c.guardados).toEqual([]);
    const r = await c.emissor.retomar('cte-1');
    expect(resumo(r)).toBe('autorizado 100');
    expect(r?.tipo === 'autorizado' && r.proc).toContain(gravado?.xml as string);
    expect(c.guardados).toEqual(['cte-1 autorizado']);
  });

  test('o que a consulta mostra decide o envio sem resposta, e só a prova dos bytes autoriza', async () => {
    const semResposta = async (na: (t: string) => string): Promise<DesfechoCte> => {
      const c = await cenario();
      c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, RECEPCAO);
      c.aoResponder = na;
      const d = await c.emissor.emitir('cte-1', cte());
      // Nada disso é desfecho para o integrador guardar, e os bytes ficam.
      expect(c.guardados).toEqual([]);
      expect((await c.store.ler('cte' as never, 'cte-1'))?.id).toBe(d.id);
      return d;
    };
    const difere = await semResposta((t) => t.replace(/<digVal>[^<]+/, '<digVal>AAAAAAAAAAAAAAAAAAAAAAAAAAA='));
    expect(difere).toMatchObject({ tipo: 'divergente', conteudo: 'difere' });
    const semDigVal = await semResposta((t) => t.replace(/<digVal>[^<]+<\/digVal>/, ''));
    expect(semDigVal).toMatchObject({ tipo: 'divergente', conteudo: 'sem-digval' });
    const semProtocolo = await semResposta((t) => t.replace(/<protCTe[\s\S]*<\/protCTe>/, ''));
    expect(semProtocolo).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida' });
  });

  test('sem resposta e com a consulta paralisada, o CT-e fica pendente', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, RECEPCAO);
    c.aoChamar = (servico) => {
      if (servico === 'CTeConsultaV4') c.sim.definirParalisacao('108', 'MT');
    };
    expect(resumo(await c.emissor.emitir('cte-1', cte()))).toBe('pendente consulta-indefinida 108');
  });

  test('sem resposta também no reenvio, o CT-e que não consta fica pendente', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { ...RECEPCAO, vezes: 2 });
    expect(resumo(await c.emissor.emitir('cte-1', cte()))).toBe('pendente sem-resposta');
    expect(c.servicos).toEqual(['CTeRecepcaoSincV4', 'CTeConsultaV4', 'CTeRecepcaoSincV4', 'CTeConsultaV4']);
  });

  test('número já usado por outro CT-e é divergente e não apaga os bytes', async () => {
    const c = await cenario();
    const d = await autorizado(c, cte({ cCT: '11111111' }));
    const outro = await c.emissor.emitir('cte-2', cte({ cCT: '22222222' }));
    expect(resumo(outro)).toBe('divergente 539');
    expect(outro.tipo === 'divergente' && outro.chaveRegistrada).toBe(d.id);
    expect(await c.store.ler('cte' as never, 'cte-2')).toBeDefined();
  });

  test('a recusa do serviço não é barrada na repetição', async () => {
    const c = await cenario({ recusaRepetida: { limite: 1 } });
    const naSvc = cte({ contingencia: { tpEmis: '7' } });
    for (let i = 0; i < 3; i++) expect(resumo(await c.emissor.emitir('svc', naSvc))).toBe('recusado 114');
    expect([ehTransitorioCte('114'), ehTransitorioCte('228')]).toEqual([true, false]);
  });

  test('off-line com o serviço parado: os bytes ficam, e a retomada autoriza o mesmo XML', async () => {
    const offline = (nCT: number): DadosCte =>
      cte({
        nCT,
        contingencia: { tpEmis: '2', dhCont: relogioManual(EMISSAO).agora(), xJust: 'Sem acesso à internet na filial' },
      });
    for (const cStat of ['108', '109'] as const) {
      const c = await cenario();
      const parar = (parado: (servico: string) => boolean): void => {
        c.aoChamar = (servico) => c.sim.definirParalisacao(parado(servico) ? cStat : undefined, 'MT');
      };
      const bytes = async (ref: string): Promise<string | undefined> => (await c.store.ler('cte' as never, ref))?.xml;

      // `emitir` com a autorização parada, e `retomar` com só ela parada e com a consulta parada também.
      parar((s) => /Recepcao/.test(s));
      expect(resumo(await c.emissor.emitir('a', offline(1)))).toBe(`pendente consulta-indefinida ${cStat}`);
      const xml = await bytes('a');
      expect(xml).toContain('<tpEmis>2</tpEmis>');
      expect(resumo(await c.emissor.retomar('a'))).toBe(`pendente consulta-indefinida ${cStat}`);
      expect(await bytes('a')).toBe(xml as string);
      parar(() => true);
      expect(resumo(await c.emissor.retomar('a'))).toBe(`pendente consulta-indefinida ${cStat}`);
      expect(await bytes('a')).toBe(xml as string);

      // O envio cai e a consulta diz que não consta: o reenvio encontra o serviço parado.
      parar((s) => /Recepcao/.test(s));
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, RECEPCAO);
      expect(resumo(await c.emissor.emitir('b', offline(2)))).toBe(`pendente consulta-indefinida ${cStat}`);
      expect(await bytes('b')).toBeDefined();

      parar(() => false);
      const d = await c.emissor.retomar('a');
      expect(d?.tipo === 'autorizado' && d.proc.includes((xml as string).replace(/^<\?xml[^>]*\?>/, ''))).toBe(true);
      expect(await bytes('a')).toBeUndefined();
    }
  });

  describe('recusa na primeira resposta', () => {
    const contingencia = {
      tpEmis: '2',
      dhCont: relogioManual(EMISSAO).agora(),
      xJust: 'Sem acesso à internet na filial',
    } as const;
    const NAO_JULGA = ['108', '109', '678', '999'];
    // O CFOP (519) pede outro XML. As outras o mesmo XML poderia vencer: certificado de quem transmite (280), web service
    // (286), credenciamento (203), IE não cadastrada (230), NF-e fora da base (661), CT-e referenciado (826), hora
    // adiantada (212), SVC desativada (114) e código fora do catálogo (7777).
    const RECUSAS = ['519', '294', '490', '280', '286', '203', '230', '661', '826', '212', '114', '7777'];

    test('off-line: só a que não julga o CT-e guarda o XML e permite imprimir; as outras liberam o número', async () => {
      const c = await cenario();
      const guardado = async (ref: string): Promise<boolean> => (await c.store.ler('cte' as never, ref)) !== undefined;
      let nCT = 10;
      for (const cStat of [...RECUSAS, ...NAO_JULGA]) {
        c.aoResponder = (t) => t.replace(/<cStat>100<\/cStat>/g, `<cStat>${cStat}</cStat>`);
        const d = await c.emissor.emitir(cStat, cte({ nCT: nCT++, contingencia }));
        const fica = NAO_JULGA.includes(cStat);
        expect(resumo(d)).toBe(fica ? `pendente consulta-indefinida ${cStat}` : `recusado ${cStat}`);
        expect([cStat, d.tipo === 'pendente' && d.podeImprimir, await guardado(cStat)]).toEqual([cStat, fica, fica]);
        if (!fica) continue;
        // A mesma resposta na retomada, ou num novo `emitir`, não autoriza mais.
        const r = await c.emissor.retomar(cStat);
        expect([cStat, r?.tipo === 'pendente' && r.podeImprimir]).toEqual([cStat, false]);
        const e = await c.emissor.emitir(cStat, cte({ nCT: nCT - 1, contingencia }));
        expect([cStat, e.tipo === 'pendente' && e.podeImprimir]).toEqual([cStat, false]);
      }
    });

    test('off-line sem resposta imprime; a queda com recusa no reenvio, não', async () => {
      const c = await cenario();
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { ...RECEPCAO, vezes: 2 });
      expect(await c.emissor.emitir('a', cte({ nCT: 1, contingencia }))).toMatchObject({
        tipo: 'pendente',
        motivo: 'sem-resposta',
        podeImprimir: true,
      });
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, RECEPCAO);
      c.aoResponder = (t) => t.replace(/<cStat>100<\/cStat>/g, '<cStat>661</cStat>');
      expect(await c.emissor.emitir('b', cte({ nCT: 2, contingencia }))).toMatchObject({
        tipo: 'pendente',
        cStat: '661',
        podeImprimir: false,
      });
    });

    test('off-line com HTTP 503 sem rastro da SEFAZ imprime; com cStat, SOAP, 500 ou 200, não', async () => {
      const c = await cenario();
      const http = async (status: number, nCT: number) => {
        c.sim.injetarFalha({ tipo: 'http', status }, { ...RECEPCAO, vezes: 2 });
        const d = await c.emissor.emitir(`http-${nCT}`, cte({ nCT, contingencia }));
        c.sim.limparFalhas();
        return [d.tipo, d.tipo === 'pendente' && d.podeImprimir];
      };
      let nCT = 1;
      for (const status of [502, 503, 504])
        expect([status, ...(await http(status, nCT++))]).toEqual([status, 'pendente', true]);
      expect((await c.emissor.retomar('http-1'))?.tipo).toBe('autorizado');
      for (const status of [500, 200])
        expect([status, ...(await http(status, nCT++))]).toEqual([status, 'pendente', false]);
      for (const rastro of ['<html><cStat>519', '<soap:Envelope xmlns:soap="x"><soap:Bo']) {
        // Só a resposta do envio muda: a consulta segue respondendo 217.
        c.aoResponder = (t) => (t.startsWith('HTTP 503') ? rastro : t);
        expect([rastro, ...(await http(503, nCT++))]).toEqual([rastro, 'pendente', false]);
        delete c.aoResponder;
      }
    });

    test('emissão normal: a do serviço também libera o número, e sem resposta não se imprime', async () => {
      const c = await cenario();
      c.sim.definirParalisacao('108', 'MT');
      expect(resumo(await c.emissor.emitir('normal', cte()))).toBe('recusado 108');
      expect(await c.emissor.retomar('normal')).toBeUndefined();
      c.sim.definirParalisacao(undefined, 'MT');
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { ...RECEPCAO, vezes: 2 });
      expect(await c.emissor.emitir('queda', cte())).toMatchObject({ tipo: 'pendente', podeImprimir: false });
    });
  });

  test('todo código das tabelas do emissor está no catálogo, menos o 999, e nenhum está em duas listas de destino', () => {
    const {
      duplicidade,
      semVeredito,
      talvezDoProprio,
      mudaComOMomento,
      mudaComOutroDocumento,
      mesmoXmlPodePassar,
      mesmoXmlTalvezPasse,
    } = tabela;
    const listas = [
      duplicidade,
      semVeredito,
      talvezDoProprio,
      mudaComOMomento,
      mudaComOutroDocumento,
      mesmoXmlPodePassar,
      mesmoXmlTalvezPasse,
    ];
    const todos = listas.flat();
    expect(todos.filter((c) => rejeicaoCtePorCodigo(c) === undefined)).toEqual(['999']);
    expect(new Set(todos).size).toBe(todos.length);
  });

  test('a recusa que depende do cadastro ou da base só libera o número quando os dois envios a recebem', () => {
    const destinos = [
      ...tabela.duplicidade,
      ...tabela.mudaComOMomento,
      ...tabela.mudaComOutroDocumento,
      ...tabela.mesmoXmlPodePassar,
      ...tabela.mesmoXmlTalvezPasse,
    ];
    const naoSegura = new Set<string>();
    for (const regras of Object.values(matriz.regras as Record<string, Record<string, string>>)) {
      for (const [regra, situacao] of Object.entries(regras)) {
        const cStat = regra.split('/').pop() as string;
        // As regras 5.x e 6.x da Visão Geral, e as O e Q das NT, são de evento, que não passa pelo store.
        if (situacao === 'cadastro' && !/^(5\.1\.\d|6\.\d\.1|[OQ]\d)/.test(regra) && !destinos.includes(cStat))
          naoSegura.add(cStat);
      }
    }
    // Chave referenciada que difere da registrada: antes de o outro documento existir, a recusa era a de inexistente.
    const chaveDiferente = ['662', '671', '673', '691', '710', '749', '825', '884', '893', '952', '1032', '1075'];
    // 832: compara com os municípios de um CT-e que já existe, e eles não mudam.
    expect([...naoSegura].sort()).toEqual([...chaveDiferente, '832'].sort());
  });

  test('outra hora de emissão e outro cCT são o mesmo conteúdo para a barreira; outro valor não é', async () => {
    const c = await cenario();
    const { conteudoParaRecusa: conteudo, recusaPorCampoVolatil: volatil } = perfilCte({ uf: 'MT' });
    const um = await c.emissor.assinar(cte());
    c.relogio.avancar(60_000);
    const dois = await c.emissor.assinar(cte());
    const outro = await c.emissor.assinar(cte({ natOp: 'OUTRA NATUREZA' }));
    expect(um.id).not.toBe(dois.id);
    expect(conteudo?.(um.xml)).toBe(conteudo?.(dois.xml) as string);
    expect(conteudo?.(outro.xml)).not.toBe(conteudo?.(um.xml) as string);
    expect(conteudo?.(um.xml)).toContain('<vTPrest>');
    expect([volatil?.('228'), volatil?.('207')]).toEqual([true, false]);
  });
});

describe('transporte', () => {
  test('a política entregue ao transporte aceita os hosts do CT-e, e só eles', async () => {
    let politica: PoliticaDeHosts | undefined;
    const c = await cenario({
      transporte: (padrao) => {
        politica = padrao.politica;
        throw new ErroDeConfiguracao('parou aqui');
      },
    });
    await expect(c.emissor.emitir('cte-1', cte())).rejects.toThrow('parou aqui');
    const conferir = async (host: string): Promise<unknown> =>
      politica?.conferir({
        url: new URL(`https://${host}/ws`),
        metodo: 'POST',
        corpo: '<tpAmb>2</tpAmb>',
        endpoint: undefined,
      });
    for (const host of cteHostsDoAmbiente('homologacao')) await conferir(host);
    const deProducao = cteHostsDoAmbiente('producao').find((h) => !cteHostsDoAmbiente('homologacao').includes(h));
    for (const host of ['exemplo.com.br', deProducao as string]) await expect(conferir(host)).rejects.toThrow();
  });
});

describe('contingência automática', () => {
  /** SEFAZ-MT fora do ar, com limite de duas falhas. `entrada`: o CT-e de cada emissão. */
  async function foraDoAr(svc?: {
    readonly ate?: string;
  }): Promise<{ readonly c: Cenario; readonly avisos: string[] }> {
    const avisos: string[] = [];
    const c = await cenario({
      contingencia: { automatica: true, limiteFalhas: 2, sondaMs: 60_000 },
      aoMudarContingencia: (m) => {
        avisos.push(`${m.tipo} ${m.escopo.modelo} ${m.escopo.uf}`);
      },
    });
    c.sim.definirParalisacao('108', 'MT');
    if (svc !== undefined) c.sim.definirSvc('MT', true, svc.ate);
    return { c, avisos };
  }
  const emitir = async (c: Cenario, n: number, e: Partial<DadosCte> = {}): Promise<string> => {
    const d = await c.emissor.emitir(`cte-${n}`, cte({ nCT: String(n), ...e } as never));
    return `${resumo(d)} tpEmis ${d.id.slice(34, 35)}`;
  };

  test('campo nulo, de um JSON, não tira o CT-e da contingência', async () => {
    const { c } = await foraDoAr({});
    const nulos = { complementados: null, substituicao: null, contingencia: null, prestacoes: null } as never;
    for (const n of [1, 2]) expect(await emitir(c, n, nulos)).toBe('recusado 108 tpEmis 1');
    expect(await emitir(c, 3, nulos)).toBe('autorizado 100 tpEmis 7');
    const comMontagem = await c.emissor.emitir('cte-4', { cte: cte({ nCT: '4', ...(nulos as object) }), montagem: {} });
    expect(comMontagem.id.slice(34, 35)).toBe('7');
  });

  test('entrada sem o emitente é erro de validação, com o campo', async () => {
    const { c } = await foraDoAr({});
    const semEmitente = cte({ emitente: undefined } as never);
    await expect(c.emissor.emitir('x', semEmitente)).rejects.toMatchObject({
      ocorrencias: expect.arrayContaining([expect.objectContaining({ caminho: expect.stringMatching(/^emitente/) })]),
    });
  });

  test('no limite de falhas, com a SVC ligada, o CT-e novo sai por ela; com a SEFAZ de volta, sai normal', async () => {
    const { c, avisos } = await foraDoAr({});
    expect(await emitir(c, 1)).toBe('recusado 108 tpEmis 1');
    expect(avisos).toEqual([]);
    expect(await emitir(c, 2)).toBe('recusado 108 tpEmis 1');
    expect(avisos).toEqual(['entrou 57 MT']);
    expect(await emitir(c, 3)).toBe('autorizado 100 tpEmis 7');
    const comMontagem = await c.emissor.emitir('cte-4', { cte: cte({ nCT: '4' }), montagem: {} });
    expect(comMontagem.id.slice(34, 35)).toBe('7');
    c.sim.definirParalisacao(undefined, 'MT');
    expect(await emitir(c, 5)).toBe('autorizado 100 tpEmis 7');
    c.relogio.avancar(60_000);
    expect(await emitir(c, 6)).toBe('autorizado 100 tpEmis 1');
    expect(avisos).toEqual(['entrou 57 MT', 'saiu 57 MT']);
  });

  test('o CT-e pendente em emissão normal é retomado com os mesmos bytes', async () => {
    const { c } = await foraDoAr({});
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { ...RECEPCAO, vezes: 1 });
    expect(await emitir(c, 1)).toBe('pendente consulta-indefinida 108 tpEmis 1');
    const antes = await c.store.ler('cte' as never, 'cte-1');
    await emitir(c, 2);
    expect(await emitir(c, 3)).toBe('autorizado 100 tpEmis 7');
    c.sim.definirParalisacao(undefined, 'MT');
    const d = await c.emissor.retomar('cte-1');
    expect(resumo(d)).toBe('autorizado 100');
    expect(c.sim.cte(d?.id as string)?.xml).toBe(antes?.xml as string);
  });

  test('sem a SVC ligada, ou nos últimos 15 minutos dela, não entra', async () => {
    // EMISSAO é 11h00 em Brasília.
    for (const svc of [undefined, { ate: '23/12/26, às 11:10 horas' }]) {
      const { c, avisos } = await foraDoAr(svc);
      for (const n of [1, 2, 3]) expect(await emitir(c, n)).toBe('recusado 108 tpEmis 1');
      expect(avisos).toEqual(['svc-indisponivel 57 MT']);
    }
  });

  test('o 113 com hora distante ou ilegível é a SVC em operação; na hora dela, o CT-e volta a sair normal', async () => {
    for (const ate of ['23/12/26, às 13:00 horas', 'data a definir', '99/99/26, às 10:10 horas']) {
      const { c } = await foraDoAr({ ate });
      for (const n of [1, 2]) await emitir(c, n);
      expect(await emitir(c, 3)).toBe('autorizado 100 tpEmis 7');
    }
    const { c, avisos } = await foraDoAr({ ate: '23/12/26, às 13:00 horas' });
    for (const n of [1, 2]) await emitir(c, n);
    c.relogio.avancar(110 * 60_000);
    expect(await emitir(c, 3)).toBe('autorizado 100 tpEmis 7');
    c.relogio.avancar(10 * 60_000);
    expect(await emitir(c, 4)).toBe('recusado 108 tpEmis 1');
    expect(avisos).toEqual(['entrou 57 MT', 'saiu 57 MT']);
  });

  test('sonda mais espaçada que os últimos 15 minutos da SVC é recusada', async () => {
    const contingencia = { automatica: true, sondaMs: 15 * 60_000 + 1 };
    await expect(cenario({ contingencia })).rejects.toBeInstanceOf(ErroDeConfiguracao);
  });

  test('o 114 na autorização encerra a contingência na hora', async () => {
    const { c, avisos } = await foraDoAr({});
    for (const n of [1, 2]) await emitir(c, n);
    c.sim.definirSvc('MT', false);
    expect(await emitir(c, 3)).toBe('recusado 114 tpEmis 7');
    expect(await emitir(c, 4)).toBe('recusado 108 tpEmis 1');
    expect(avisos).toEqual(['entrou 57 MT', 'saiu 57 MT']);
  });

  test('o 114 depois de um envio sem resposta guarda o XML e também encerra a contingência', async () => {
    const { c, avisos } = await foraDoAr({});
    for (const n of [1, 2]) await emitir(c, n);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { ...RECEPCAO, vezes: 1 });
    c.aoResponder = (t): string => {
      // A consulta não acha a chave, e a SVC é desligada antes do reenvio.
      if (t.includes('<cStat>217<')) c.sim.definirSvc('MT', false);
      return t;
    };
    expect(await emitir(c, 3)).toBe('pendente consulta-indefinida 114 tpEmis 7');
    expect(await c.store.ler('cte' as never, 'cte-3')).toBeDefined();
    expect(await emitir(c, 4)).toBe('recusado 108 tpEmis 1');
    expect(avisos).toEqual(['entrou 57 MT', 'saiu 57 MT']);
  });

  test('autorizador e SVC sem resposta: não entra', async () => {
    const { c, avisos } = await foraDoAr({});
    c.sim.definirParalisacao(undefined, 'MT');
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, { vezes: 100 } as never);
    for (const n of [1, 2]) expect(await emitir(c, n)).toBe('pendente sem-resposta tpEmis 1');
    expect(avisos).toEqual(['svc-indisponivel 57 MT']);
  });

  test('só o CT-e normal sem contingência própria tem escopo; o OS tem o dele', () => {
    const { contingencia: p } = perfilCte({ uf: 'MT' });
    const escopo = (e: unknown): string | undefined => p?.escopo(e as DadosCte)?.modelo;
    expect([escopo(cte()), escopo(simplificado()), escopo(pessoas())]).toEqual(['57', '57', '67']);
    expect(escopo(cte({ contingencia: { tpEmis: '7' } }))).toBeUndefined();
    expect(escopo({ ...cte(), complementados: ['0'.repeat(44)] })).toBeUndefined();
    expect(escopo({ ...cte(), substituicao: { chave: '0'.repeat(44) } })).toBeUndefined();
  });
});

describe('eventos', () => {
  test('cancelar sem protocolo; sem resposta, a consulta recupera; de novo, devolve o registrado', async () => {
    const c = await cenario();
    const { id: chave } = await autorizado(c);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, EVENTO);
    const d = await c.emissor.cancelar({ chave, xJust: XJUST });
    expect(d).toMatchObject({ tipo: 'registrado', cStat: '135', recuperado: true });
    expect(d.tipo === 'registrado' && d.procEvento).toContain('<procEventoCTe');
    const antes = c.servicos.length;
    expect(await c.emissor.cancelar({ chave, xJust: XJUST })).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(c.servicos.slice(antes)).toEqual(['CTeConsultaV4']);
  });

  test('cancelar com protocolo um CT-e já cancelado (218) devolve o evento registrado', async () => {
    const c = await cenario();
    const { id: chave, protocolo } = await autorizado(c);
    const pedido = { chave, xJust: XJUST, nProt: protocolo.nProt as string };
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'registrado', recuperado: false });
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'registrado', recuperado: true });
  });

  test('cancelar o que não consta ou passou do prazo é recusado', async () => {
    const c = await cenario();
    const { id: chave } = await c.emissor.assinar(cte());
    expect(await c.emissor.cancelar({ chave, xJust: XJUST })).toMatchObject({ tipo: 'recusado', cStat: '217' });
    const outro = await autorizado(c);
    c.relogio.avancar(169 * 3_600_000);
    const tarde = await c.emissor.cancelar({ chave: outro.id, xJust: XJUST });
    expect(tarde).toMatchObject({ tipo: 'recusado', cStat: '220' });
  });

  test('carta de correção: a mesma é recuperada, e outra no mesmo sequencial é recusada', async () => {
    const c = await cenario();
    const { id: chave } = await autorizado(c);
    const correcoes = [
      { grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2 & 3' },
      { grupoAlterado: 'infQ', campoAlterado: 'tpMed', valorAlterado: 'PESO BRUTO', nroItemAlterado: 1 },
    ];
    const carta = { chave, nSeqEvento: 1, correcoes };
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, EVENTO);
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'registrado', recuperado: true });
    const outra = { ...carta, correcoes: correcoes.slice(0, 1) };
    expect(await c.emissor.cartaCorrecao(outra)).toMatchObject({ tipo: 'recusado', cStat: '631' });
    // A consulta que não decide não prova que a carta registrada é outra.
    c.aoChamar = (servico) => {
      if (/consulta/i.test(servico)) c.sim.definirParalisacao('108', 'MT');
    };
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'pendente' });
    delete c.aoChamar;
    c.sim.definirParalisacao(undefined, 'MT');
    // Nem a que mostra o CT-e sem o evento que a recusa diz existir.
    c.aoResponder = (t) => t.replace(/<procEventoCTe[\s\S]*<\/procEventoCTe>/, '');
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'pendente' });
    delete c.aoResponder;
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'registrado', recuperado: true });
    expect(await c.emissor.cartaCorrecao({ ...outra, nSeqEvento: 2 })).toMatchObject({ recuperado: false });
  });

  test('carta de correção de um CT-e cancelado é recusada em definitivo (218)', async () => {
    const c = await cenario();
    const { id: chave } = await autorizado(c);
    expect(await c.emissor.cancelar({ chave, xJust: XJUST })).toMatchObject({ tipo: 'registrado' });
    const correcoes = [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'Entregar na doca 2' }];
    const carta = { chave, nSeqEvento: 1, correcoes };
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'recusado', cStat: '218' });
    // A consulta que mostra o CT-e autorizado contradiz a recusa.
    c.aoResponder = (t) =>
      t.replace(/<procEventoCTe[\s\S]*<\/procEventoCTe>/, '').replace('<cStat>101</cStat>', '<cStat>100</cStat>');
    expect(await c.emissor.cartaCorrecao(carta)).toMatchObject({ tipo: 'pendente' });
  });

  test('evento sem resposta e sem consulta que decida fica pendente', async () => {
    const c = await cenario();
    const { id: chave, protocolo } = await autorizado(c);
    const pedido = { chave, xJust: XJUST, nProt: protocolo.nProt as string };
    const CONSULTA = { servico: 'CTeConsultaV4' } as const;
    // Sem protocolo informado, a consulta vem primeiro.
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, CONSULTA);
    expect(await c.emissor.cancelar({ chave, xJust: XJUST })).toMatchObject({ motivo: 'sem-resposta' });
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, EVENTO);
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, CONSULTA);
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
    // A SEFAZ não recebeu, e a consulta mostra o CT-e ainda autorizado.
    c.sim.injetarFalha({ tipo: 'travar', fase: 'antes' }, EVENTO);
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
    // Cancelado, mas sem o evento na consulta.
    c.sim.injetarFalha({ tipo: 'travar', fase: 'depois' }, EVENTO);
    c.aoResponder = (t) => t.replace(/<procEventoCTe[\s\S]*<\/procEventoCTe>/, '');
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida' });
  });

  test('abortado antes de sair, lança; o CT-e segue autorizado', async () => {
    const c = await cenario();
    const { id: chave } = await autorizado(c);
    const signal = AbortSignal.abort();
    await expect(c.emissor.cancelar({ chave, xJust: XJUST }, { signal })).rejects.toMatchObject({ code: 'cancelado' });
    expect(c.sim.cte(chave)?.situacao).toBe('autorizado');
  });
});
