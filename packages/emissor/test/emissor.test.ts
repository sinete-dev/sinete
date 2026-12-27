/**
 * O ciclo de `criarEmissor` com um perfil de mentira (sem rede): trava, gravação antes do envio, política dos bytes,
 * conferência da trava antes de guardar o desfecho e soltura no fim. Os perfis de verdade contra o simulador estão em
 * `nfe.test.ts`, `mdfe.test.ts` e `nfse.test.ts`.
 */
import { beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import {
  ErroDeConfiguracao,
  ErroDeTempoEsgotado,
  ErroDeValidacao,
  ehErroSinete,
  loggerEmMemoria,
  relogioManual,
} from '@sinete/core';
import { certificadoSintetico, pfxSintetico } from '@sinete/sefaz-sim';
import type { Desfecho, EmissorOpcoes, RegistroTransmissao, TransmissaoStore } from '../src/index.ts';
import {
  abrirCertificado,
  destinoDosBytes,
  ErroRecusaRepetida,
  ErroTransmissaoEmAndamento,
  ErroTravaPerdida,
  resumoParcial,
  retomarPendentes,
  semResposta,
} from '../src/index.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import type { PerfilDocumento } from '../src/perfil.ts';
import { criarEmissor } from '../src/perfil.ts';

const SENHA = 'senha-sintetica';
const EMISSAO = '2026-09-27T10:00:00-03:00';
let pfx: Uint8Array;

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const titular = await certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: '11222333000181', emissor: ac });
  pfx = pfxSintetico(titular, SENHA, { cadeia: [ac] });
}, 60_000);

type Entrada = { readonly n: number; readonly invalida?: boolean };

/** Perfil de mentira: `respostas` diz o desfecho de cada envio, na ordem. */
function perfil(respostas: (Desfecho | Error)[], log: string[] = []): PerfilDocumento<Entrada, { readonly c: 1 }> {
  let assinaturas = 0;
  return {
    tipo: 'nfe',
    indefinido: (cStat) => cStat === '204',
    criarCliente: (ctx) => {
      log.push(`cliente ${ctx.titular.cnpj}`);
      return { c: 1 };
    },
    async assinar(e) {
      if (e.invalida)
        throw new ErroDeValidacao('inválida', [{ caminho: 'n', code: 'campo_obrigatorio', mensagem: 'x' }]);
      assinaturas++;
      log.push(`assinar ${e.n}`);
      return { id: `chave-${e.n}`, xml: `<doc n="${e.n}" a="${assinaturas}"/>` };
    },
    async enviar(_c, xml, modo) {
      log.push(`enviar ${modo} ${xml}`);
      const r = respostas.shift();
      if (r === undefined) throw new Error('sem resposta programada');
      if (r instanceof Error) throw r;
      return r;
    },
  };
}

const autorizado = (id = 'chave-1'): Desfecho => ({
  documento: 'nfe',
  tipo: 'autorizado',
  id,
  cStat: '100',
  xMotivo: 'Autorizado',
  proc: '<proc/>',
  protocolo: {},
  bruto: {},
});
const recusado = (cStat: string): Desfecho => ({
  documento: 'nfe',
  tipo: 'recusado',
  id: 'chave-1',
  cStat,
  xMotivo: 'x',
  bruto: {},
});
const pendente: Desfecho = {
  documento: 'nfe',
  tipo: 'pendente',
  id: 'chave-1',
  motivo: 'sem-resposta',
  podeImprimir: false,
};

interface Montagem {
  readonly store: TransmissaoStore;
  readonly decididos: { readonly registro: RegistroTransmissao; readonly desfecho: Desfecho }[];
  readonly opcoes: EmissorOpcoes;
}

function montar(extra: Partial<EmissorOpcoes> = {}): Montagem {
  const clock = relogioManual(EMISSAO);
  const store = criarMemoriaStore({ relogio: clock });
  const decididos: Montagem['decididos'] = [];
  return {
    store,
    decididos,
    opcoes: {
      pfx,
      senha: SENHA,
      ambiente: 'homologacao',
      relogio: clock,
      store,
      aoDecidir: (registro, desfecho) => {
        decididos.push({ registro, desfecho });
      },
      transporte: () => {
        throw new Error('o perfil de mentira não usa transporte');
      },
      ...extra,
    },
  };
}

describe('criarEmissor: ciclo dos bytes', () => {
  test('autorizado: grava antes de enviar, guarda pelo aoDecidir e conclui', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([autorizado()], log), m.opcoes);
    expect(e.tipo).toBe('nfe');
    const d = await e.emitir('rascunho-1', { n: 1 }, { meta: { itens: [1, 2] } });
    expect(d.tipo).toBe('autorizado');
    expect(log).toEqual(['assinar 1', 'cliente 11222333000181', 'enviar primeiro <doc n="1" a="1"/>']);
    expect(m.decididos).toHaveLength(1);
    expect(m.decididos[0]?.registro).toMatchObject({ ref: 'rascunho-1', id: 'chave-1', meta: { itens: [1, 2] } });
    expect(await m.store.ler('nfe', 'rascunho-1')).toBeUndefined();
    // A trava foi solta: outro processo trava.
    expect(await m.store.travar('nfe', 'rascunho-1', 1000)).toBeDefined();
  });

  test('pendente mantém os bytes; o próximo emitir retoma com eles, sem montar de novo', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([pendente, autorizado()], log), m.opcoes);
    expect((await e.emitir('r', { n: 1 })).tipo).toBe('pendente');
    const gravado = await m.store.ler('nfe', 'r');
    expect(gravado?.xml).toBe('<doc n="1" a="1"/>');
    expect(m.decididos).toHaveLength(0);
    // A nota "editada" pede outro número: os bytes gravados valem.
    const d = await e.emitir('r', { n: 7 });
    expect(d.tipo).toBe('autorizado');
    expect(log.filter((l) => l.startsWith('assinar'))).toEqual(['assinar 1']);
    expect(log.at(-1)).toBe('enviar retomada <doc n="1" a="1"/>');
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
  });

  test('podeImprimir: o perfil só autoriza na chamada que gravou, e sem resposta dele é falso', async () => {
    const m = montar();
    const imprime: Desfecho = { ...pendente, podeImprimir: true };
    const { podeImprimir: _semCampo, ...semCampo } = pendente;
    const e = await criarEmissor(perfil([imprime, imprime, imprime, semCampo as Desfecho]), m.opcoes);
    expect(await e.emitir('a', { n: 1 })).toMatchObject({ tipo: 'pendente', podeImprimir: true });
    expect(await e.emitir('a', { n: 1 })).toMatchObject({ podeImprimir: false, entradaIgnorada: true });
    expect(await e.retomar('a')).toMatchObject({ tipo: 'pendente', podeImprimir: false });
    expect(await e.emitir('b', { n: 2 })).toMatchObject({ tipo: 'pendente', podeImprimir: false });
  });

  test('recusado descarta; recusado indefinido (204) e divergente mantêm', async () => {
    const m = montar();
    const divergente: Desfecho = { documento: 'nfe', tipo: 'divergente', id: 'chave-1', xMotivo: 'outra' };
    const e = await criarEmissor(perfil([recusado('225'), recusado('204'), divergente]), m.opcoes);
    expect((await e.emitir('a', { n: 1 })).tipo).toBe('recusado');
    expect(await m.store.ler('nfe', 'a')).toBeUndefined();
    await e.emitir('b', { n: 2 });
    expect(await m.store.ler('nfe', 'b')).toBeDefined();
    await e.emitir('c', { n: 3 });
    expect(await m.store.ler('nfe', 'c')).toBeDefined();
    expect(m.decididos).toHaveLength(0);
  });

  test('retomar sem bytes gravados devolve undefined e não monta', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([], log), m.opcoes);
    expect(await e.retomar('nada')).toBeUndefined();
    expect(log).toEqual([]);
    expect(await m.store.travar('nfe', 'nada', 1000)).toBeDefined();
  });

  test('outro processo com a trava: ErroTransmissaoEmAndamento sem montar nem enviar', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([autorizado()], log), m.opcoes);
    await m.store.travar('nfe', 'r', 60_000);
    const erro = await e.emitir('r', { n: 1 }).catch((x: unknown) => x);
    expect(erro).toBeInstanceOf(ErroTransmissaoEmAndamento);
    expect((erro as ErroTransmissaoEmAndamento).code).toBe('transmissao_em_andamento');
    expect(log).toEqual([]);
  });

  test('trava perdida antes de guardar: não chama o aoDecidir e os bytes ficam para quem assumiu', async () => {
    const clock = relogioManual(EMISSAO);
    const banco = criarBancoMemoria();
    const store = criarMemoriaStore({ relogio: clock, banco });
    const outro = criarMemoriaStore({ relogio: clock, banco });
    const m = montar({ relogio: clock, store, trava: { prazoMs: 1000, renovarACadaMs: 0 } });
    const lento = perfil([autorizado()]);
    const e = await criarEmissor(
      {
        ...lento,
        async enviar(c, xml, modo) {
          // A SEFAZ demorou mais que o prazo e outro processo assumiu.
          clock.avancar(1500);
          expect(await outro.travar('nfe', 'r', 60_000)).toBeDefined();
          return lento.enviar(c, xml, modo);
        },
      },
      m.opcoes,
    );
    await expect(e.emitir('r', { n: 1 })).rejects.toMatchObject({ code: 'trava_perdida' });
    expect(m.decididos).toHaveLength(0);
    expect((await outro.ler('nfe', 'r'))?.xml).toBe('<doc n="1" a="1"/>');
  });

  test('trava perdida com desfecho que mantém os bytes: lança, e quem assumiu responde pela transmissão', async () => {
    const clock = relogioManual(EMISSAO);
    const banco = criarBancoMemoria();
    const store = criarMemoriaStore({ relogio: clock, banco });
    const outro = criarMemoriaStore({ relogio: clock, banco });
    const m = montar({ relogio: clock, store, trava: { prazoMs: 1000, renovarACadaMs: 0 } });
    const lento = perfil([pendente]);
    const e = await criarEmissor(
      {
        ...lento,
        async enviar(c, xml, modo) {
          clock.avancar(1500);
          expect(await outro.travar('nfe', 'r', 60_000)).toBeDefined();
          return lento.enviar(c, xml, modo);
        },
      },
      m.opcoes,
    );
    await expect(e.emitir('r', { n: 1 })).rejects.toMatchObject({
      code: 'trava_perdida',
      detalhes: { desfecho: 'pendente' },
    });
    expect((await outro.ler('nfe', 'r'))?.xml).toBe('<doc n="1" a="1"/>');
  });

  test('retomar com a gravação esperada: outra gravação não é enviada', async () => {
    const m = montar();
    const e = await criarEmissor(perfil([pendente, pendente]), m.opcoes);
    expect((await e.emitir('r', { n: 1 })).tipo).toBe('pendente');
    const gravada = await m.store.ler('nfe', 'r');
    if (gravada === undefined) throw new Error('sem bytes');
    expect(await e.retomar('r', { gravacao: 'outra' })).toBeUndefined();
    expect((await e.retomar('r', { gravacao: gravada.gravacao }))?.tipo).toBe('pendente');
  });

  test('aoDecidir que falha: os bytes ficam e a retomada decide de novo', async () => {
    let falhar = true;
    const m = montar({
      aoDecidir: () => {
        if (falhar) throw new Error('banco fora do ar');
      },
    });
    const e = await criarEmissor(perfil([autorizado(), autorizado()]), m.opcoes);
    await expect(e.emitir('r', { n: 1 })).rejects.toThrow('banco fora do ar');
    expect(await m.store.ler('nfe', 'r')).toBeDefined();
    falhar = false;
    expect((await e.retomar('r'))?.tipo).toBe('autorizado');
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
  });

  test('entrada inválida lança antes de gravar e solta a trava', async () => {
    const m = montar();
    const e = await criarEmissor(perfil([]), m.opcoes);
    await expect(e.emitir('r', { n: 1, invalida: true })).rejects.toBeInstanceOf(ErroDeValidacao);
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    expect(await m.store.travar('nfe', 'r', 1000)).toBeDefined();
  });

  test('a trava é renovada enquanto a SEFAZ demora', async () => {
    const banco = criarBancoMemoria();
    const store = criarMemoriaStore({ banco });
    const outro = criarMemoriaStore({ banco });
    const m = montar({ store, trava: { prazoMs: 120, renovarACadaMs: 30 } });
    const base = perfil([autorizado()]);
    let assumiu: unknown;
    const e = await criarEmissor(
      {
        ...base,
        async enviar(c, xml, modo) {
          await Bun.sleep(300);
          assumiu = await outro.travar('nfe', 'r', 60_000);
          return base.enviar(c, xml, modo);
        },
      },
      m.opcoes,
    );
    expect((await e.emitir('r', { n: 1 })).tipo).toBe('autorizado');
    expect(assumiu).toBeUndefined();
  });

  test('soltar que falha não esconde o desfecho; a renovação que falha vai ao log', async () => {
    const logger = loggerEmMemoria();
    const clock = relogioManual(EMISSAO);
    const real = criarMemoriaStore({ relogio: clock });
    const store: TransmissaoStore = {
      ...real,
      soltar: async () => {
        throw new Error('conexão caiu');
      },
      renovar: async (t, p) => {
        if (p < 0) return real.renovar(t, p);
        throw new Error('renovação falhou');
      },
    };
    const m = montar({ relogio: clock, store, logger, trava: { prazoMs: 60_000, renovarACadaMs: 10 } });
    const base = perfil([pendente]);
    const e = await criarEmissor(
      {
        ...base,
        async enviar(c, xml, modo) {
          await Bun.sleep(40);
          return base.enviar(c, xml, modo);
        },
      },
      m.opcoes,
    );
    expect((await e.emitir('r', { n: 1 })).tipo).toBe('pendente');
    const msgs = logger.entradas.map((x) => x.mensagem);
    expect(msgs).toContain('emissor: soltar a trava falhou');
    expect(msgs).toContain('emissor: renovação da trava falhou');
  });

  test('recusa repetida: o conteúdo conta, o campo que muda sozinho não; a recusa por esse campo compara os bytes', async () => {
    // O atributo `a` muda a cada montagem, como a hora de emissão: fora da comparação, menos quando a recusa é por ele.
    const volatil = (respostas: Desfecho[]): PerfilDocumento<Entrada, { readonly c: 1 }> => ({
      ...perfil(respostas),
      conteudoParaRecusa: (xml) => xml.replace(/ a="\d+"/, ''),
      recusaPorCampoVolatil: (cStat) => cStat === '228',
    });
    const m = montar();
    // Limite 1: a segunda tentativa igual já é barrada (o padrão, 3, está nos testes da NF-e).
    const e = await criarEmissor(volatil([recusado('225'), recusado('228'), autorizado('chave-2')]), {
      ...m.opcoes,
      recusaRepetida: { limite: 1 },
    });
    expect((await e.emitir('r1', { n: 1 })).tipo).toBe('recusado');
    // Remontada com outro `a` e o mesmo conteúdo: barrada.
    await expect(e.emitir('r1', { n: 1 })).rejects.toBeInstanceOf(ErroRecusaRepetida);
    // 228 (data de emissão atrasada) se corrige só na data: outra montagem vai à SEFAZ.
    expect((await e.emitir('r2', { n: 2 })).tipo).toBe('recusado');
    expect((await e.emitir('r2', { n: 2 })).tipo).toBe('autorizado');
  });

  test('assinar não grava nem usa rede; cliente e fechar', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([], log), m.opcoes);
    expect(await e.assinar({ n: 5 })).toEqual({ id: 'chave-5', xml: '<doc n="5" a="1"/>' });
    expect(await m.store.ler('nfe', 'x')).toBeUndefined();
    expect(e.cliente).toEqual({ c: 1 });
    expect(e.cliente).toBe(e.cliente);
    await e.fechar();
    expect(e.titular.cnpj).toBe('11222333000181');
  });

  test('store obrigatório; aoDecidir no emissor ou na chamada; prazo, renovação e certificado conferidos', async () => {
    const m = montar();
    const sem = (o: object): Promise<unknown> =>
      criarEmissor(perfil([]), { ...m.opcoes, ...o } as unknown as EmissorOpcoes);
    await expect(sem({ store: undefined })).rejects.toThrow('store é obrigatório');
    const { aoDecidir: _sem, ...semAoDecidir } = m.opcoes;
    const semGuarda = await criarEmissor(perfil([autorizado()]), semAoDecidir);
    await expect(semGuarda.emitir('r', { n: 1 })).rejects.toThrow('aoDecidir é obrigatório');
    // Recusado antes de travar: nada foi gravado.
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    await expect(sem({ pfx: undefined, senha: undefined })).rejects.toThrow('um dos dois');
    await expect(sem({ senha: undefined })).rejects.toThrow('o pfx vai com a senha');
    const aberto = await abrirCertificado({ pfx, senha: SENHA }, { relogio: relogioManual(EMISSAO) });
    await expect(sem({ certificado: aberto })).rejects.toThrow('um dos dois');
    await expect(sem({ trava: { prazoMs: 0 } })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(sem({ trava: { prazoMs: 1000, renovarACadaMs: 1000 } })).rejects.toBeInstanceOf(ErroDeConfiguracao);
    await expect(sem({ senha: 'errada' })).rejects.toMatchObject({ code: 'pfx_senha_incorreta' });
  });
});

describe('criarEmissor: guarda por chamada, preparação, já guardado, situação posterior e certificado aberto', () => {
  test('aoDecidir da chamada vale sobre o do emissor; duas transmissões do processo ao mesmo tempo, cada uma com o seu', async () => {
    const m = montar();
    const e = await criarEmissor(perfil([autorizado('chave-1'), autorizado('chave-2')]), m.opcoes);
    const guardados: string[] = [];
    const [a, b] = await Promise.all([
      e.emitir('a', { n: 1 }, { aoDecidir: (r) => void guardados.push(`a ${r.ref}`) }),
      e.emitir('b', { n: 2 }, { aoDecidir: (r) => void guardados.push(`b ${r.ref}`) }),
    ]);
    expect([a.tipo, b.tipo]).toEqual(['autorizado', 'autorizado']);
    expect(guardados.sort()).toEqual(['a a', 'b b']);
    // O do emissor não rodou.
    expect(m.decididos).toHaveLength(0);
  });

  test('preparar só roda sem bytes gravados, com a trava; o meta dele é gravado', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([pendente, autorizado()], log), m.opcoes);
    let preparos = 0;
    const preparar = async (): Promise<{ entrada: Entrada; meta: Record<string, unknown> }> => {
      preparos++;
      // A trava já é desta transmissão: outro processo não trava.
      expect(await m.store.travar('nfe', 'r', 1000)).toBeUndefined();
      return { entrada: { n: 3 }, meta: { numero: 3 } };
    };
    expect((await e.emitir('r', preparar, { meta: { ignorado: true } })).tipo).toBe('pendente');
    expect((await m.store.ler('nfe', 'r'))?.meta).toEqual({ numero: 3 });
    // Com bytes gravados, a retomada não prepara nada.
    expect((await e.emitir('r', preparar)).tipo).toBe('autorizado');
    expect(preparos).toBe(1);
    expect(log.filter((l) => l.startsWith('assinar'))).toEqual(['assinar 3']);
  });

  test('preparar que recusa não grava nada e solta a trava', async () => {
    const m = montar();
    const e = await criarEmissor(perfil([]), m.opcoes);
    await expect(
      e.emitir('r', async () => {
        throw new Error('não é mais rascunho');
      }),
    ).rejects.toThrow('não é mais rascunho');
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    expect(await m.store.travar('nfe', 'r', 1000)).toBeDefined();
  });

  test('jaGuardado com bytes gravados: conclui sem ir à SEFAZ e sem aoDecidir', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(perfil([pendente], log), m.opcoes);
    await e.emitir('r', { n: 1 });
    const perguntas: string[] = [];
    const d = await e.retomar('r', {
      jaGuardado: (r) => {
        perguntas.push(r.id);
        return true;
      },
    });
    expect(d).toEqual({ documento: 'nfe', tipo: 'ja-guardado', id: 'chave-1' });
    expect(perguntas).toEqual(['chave-1']);
    expect(log.filter((l) => l.startsWith('enviar'))).toHaveLength(1);
    expect(m.decididos).toHaveLength(0);
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    expect(destinoDosBytes(d as Desfecho, () => false)).toBe('concluir');
  });

  test('jaGuardado que diz não, ou sem bytes gravados: segue o ciclo', async () => {
    const m = montar();
    const e = await criarEmissor(perfil([pendente, autorizado()]), m.opcoes);
    const jaGuardado = (): boolean => {
      throw new Error('sem bytes gravados, não pergunta');
    };
    expect((await e.emitir('r', { n: 1 }, { jaGuardado })).tipo).toBe('pendente');
    expect((await e.retomar('r', { jaGuardado: () => false }))?.tipo).toBe('autorizado');
    expect(m.decididos).toHaveLength(1);
  });

  test("situacaoPosterior 'divergente': o autorizado já cancelado fora do fluxo mantém os bytes", async () => {
    const m = montar({ situacaoPosterior: 'divergente' });
    const cancelado: Desfecho = { ...(autorizado() as Desfecho & { tipo: 'autorizado' }), situacaoAtual: 'cancelado' };
    const e = await criarEmissor(perfil([cancelado, autorizado()]), m.opcoes);
    const d = await e.emitir('r', { n: 1 });
    expect(d).toMatchObject({ tipo: 'divergente', situacaoAtual: 'cancelado', proc: '<proc/>' });
    expect(m.decididos).toHaveLength(0);
    expect(await m.store.ler('nfe', 'r')).toBeDefined();
    // O autorizado comum segue guardado.
    expect((await e.retomar('r'))?.tipo).toBe('autorizado');
  });

  test('certificado aberto no lugar do PFX', async () => {
    const m = montar();
    const certificado = await abrirCertificado({ pfx, senha: SENHA }, { relogio: relogioManual(EMISSAO) });
    const { pfx: _p, senha: _s, ...resto } = m.opcoes;
    const e = await criarEmissor(perfil([autorizado()]), { ...resto, certificado });
    expect(e.titular.cnpj).toBe('11222333000181');
    expect((await e.emitir('r', { n: 1 })).tipo).toBe('autorizado');
    expect(certificado.identidade.tipo).toBe('pem');
    // Com a cadeia completada (a AC sintética é raiz, e a raiz não vai no mTLS), o titular continua lá.
    const completo = await abrirCertificado(
      { pfx, senha: SENHA },
      { relogio: relogioManual(EMISSAO), completarCadeia: true },
    );
    const pem = completo.identidade.tipo === 'pem' ? completo.identidade.cadeia : '';
    expect(pem.match(/BEGIN CERTIFICATE/g)?.length).toBeGreaterThanOrEqual(1);
    expect(completo.titular.cnpj).toBe('11222333000181');
  });
});

describe('política dos bytes e erros sem resposta', () => {
  test('destinoDosBytes', () => {
    const indefinido = (c: string): boolean => c === '539';
    expect(destinoDosBytes(autorizado(), indefinido)).toBe('concluir');
    expect(destinoDosBytes({ ...autorizado(), tipo: 'denegado' } as Desfecho, indefinido)).toBe('concluir');
    expect(destinoDosBytes(pendente, indefinido)).toBe('manter');
    expect(destinoDosBytes({ documento: 'nfe', tipo: 'divergente', id: 'x', xMotivo: 'x' }, indefinido)).toBe('manter');
    expect(destinoDosBytes(recusado('539'), indefinido)).toBe('manter');
    expect(destinoDosBytes(recusado('225'), indefinido)).toBe('descartar');
  });

  test('semResposta', () => {
    expect(semResposta(new ErroDeTempoEsgotado('t', 1))).toBe(true);
    expect(semResposta(new ErroDeConfiguracao('c'))).toBe(false);
    expect(semResposta(new Error('x'))).toBe(false);
  });
});

describe('criarEmissor: signal (ADR 0010, decisão 8)', () => {
  /** Perfil que registra o `signal` que recebe e, no envio, roda `aoEnviar` antes de responder. */
  function perfilComSinal(
    log: string[],
    aoEnviar: (signal: AbortSignal | undefined) => Desfecho,
  ): PerfilDocumento<Entrada, { readonly c: 1 }> {
    const base = perfil([], log);
    return {
      ...base,
      async enviar(_c, xml, modo, o) {
        log.push(`enviar ${modo} ${xml} signal=${o?.signal === undefined ? 'nao' : 'sim'}`);
        return aoEnviar(o?.signal);
      },
    };
  }
  const cancelado = (e: unknown): boolean => ehErroSinete(e, 'cancelado');

  test('abortado antes de emitir: lança cancelado, sem travar nem montar', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(
      perfilComSinal(log, () => autorizado()),
      m.opcoes,
    );
    const ctrl = new AbortController();
    ctrl.abort();
    const erro = await e.emitir('r', { n: 1 }, { signal: ctrl.signal }).catch((x: unknown) => x);
    expect(cancelado(erro)).toBe(true);
    expect(log).toEqual([]);
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    expect(await m.store.travar('nfe', 'r', 1000)).toBeDefined();
  });

  test('abortado na preparação: lança cancelado, nada gravado, trava solta', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(
      perfilComSinal(log, () => autorizado()),
      m.opcoes,
    );
    const ctrl = new AbortController();
    const erro = await e
      .emitir(
        'r',
        async () => {
          ctrl.abort();
          return { entrada: { n: 1 } };
        },
        { signal: ctrl.signal },
      )
      .catch((x: unknown) => x);
    expect(cancelado(erro)).toBe(true);
    // Montou e assinou, mas o abort chegou antes de gravar: nada fica, e a próxima emissão monta de novo.
    expect(log).toEqual(['assinar 1']);
    expect(await m.store.ler('nfe', 'r')).toBeUndefined();
    expect(await m.store.travar('nfe', 'r', 1000)).toBeDefined();
  });

  test('abortado no envio: pendente sem-resposta, bytes gravados, trava solta; retomar conclui com os mesmos bytes', async () => {
    const m = montar();
    const log: string[] = [];
    const ctrl = new AbortController();
    let vez = 0;
    const e = await criarEmissor(
      perfilComSinal(log, (signal) => {
        vez++;
        if (vez === 1) {
          ctrl.abort();
          // O que o perfil de verdade devolve depois do abort: sem resposta, com o cancelado em `causa`.
          expect(signal?.aborted).toBe(true);
          return { ...pendente, causa: new Error('cancelado') };
        }
        return autorizado();
      }),
      m.opcoes,
    );
    const d = await e.emitir('r', { n: 1 }, { signal: ctrl.signal });
    expect(d).toMatchObject({ tipo: 'pendente', motivo: 'sem-resposta' });
    const gravado = await m.store.ler('nfe', 'r');
    expect(gravado?.xml).toBe('<doc n="1" a="1"/>');
    // A trava foi solta: outro processo trava (e solta, para o retomar abaixo).
    const outra = await m.store.travar('nfe', 'r', 1000);
    expect(outra).toBeDefined();
    if (outra !== undefined) await m.store.soltar(outra);
    const d2 = await e.retomar('r');
    expect(d2?.tipo).toBe('autorizado');
    expect(log).toEqual([
      'assinar 1',
      'cliente 11222333000181',
      'enviar primeiro <doc n="1" a="1"/> signal=sim',
      'enviar retomada <doc n="1" a="1"/> signal=nao',
    ]);
    expect(m.decididos[0]?.registro.xml).toBe('<doc n="1" a="1"/>');
  });

  test('retomar abortado antes do envio: lança cancelado e os bytes ficam como estavam', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(
      perfilComSinal(log, () => pendente),
      m.opcoes,
    );
    await e.emitir('r', { n: 1 });
    const antes = await m.store.ler('nfe', 'r');
    const ctrl = new AbortController();
    ctrl.abort();
    const erro = await e.retomar('r', { signal: ctrl.signal }).catch((x: unknown) => x);
    expect(cancelado(erro)).toBe(true);
    expect(await m.store.ler('nfe', 'r')).toEqual(antes);
    expect(log.filter((l) => l.startsWith('enviar'))).toHaveLength(1);
    expect(await m.store.travar('nfe', 'r', 1000)).toBeDefined();
  });
  test('abort durante o jaGuardado: lança cancelado, sem concluir nem apagar os bytes', async () => {
    const m = montar();
    const log: string[] = [];
    const e = await criarEmissor(
      perfilComSinal(log, () => pendente),
      m.opcoes,
    );
    await e.emitir('r', { n: 1 });
    const antes = await m.store.ler('nfe', 'r');
    const ctrl = new AbortController();
    const erro = await e
      .retomar('r', {
        signal: ctrl.signal,
        jaGuardado: async () => {
          ctrl.abort();
          return true;
        },
      })
      .catch((x: unknown) => x);
    expect(cancelado(erro)).toBe(true);
    expect(await m.store.ler('nfe', 'r')).toEqual(antes);
    expect(m.decididos).toHaveLength(0);
    expect(log.filter((l) => l.startsWith('enviar'))).toHaveLength(1);
  });

  /** Perfil com contingência automática de mentira: registra cada sonda e o `signal` que ela recebeu. */
  function perfilComContingencia(
    sondas: string[],
    aoSondar: (qual: 'sondar' | 'sondarSvc') => void,
    envio: () => Desfecho,
  ): PerfilDocumento<Entrada, { readonly c: 1 }> {
    const escopo = { documento: 'nfe', modelo: '55', uf: 'SP' } as const;
    return {
      ...perfil([]),
      async enviar() {
        return envio();
      },
      contingencia: {
        escopo: () => escopo,
        dosBytes: () => ({ escopo, emContingencia: false, offline: false }),
        aplicar: (entrada) => entrada,
        offline: () => false,
        async sondar(_e, _c, o) {
          sondas.push(`sondar signal=${o?.signal === undefined ? 'nao' : 'sim'}`);
          aoSondar('sondar');
          return { emOperacao: false, detalhe: '108' };
        },
        async sondarSvc(_e, _c, o) {
          sondas.push(`sondarSvc signal=${o?.signal === undefined ? 'nao' : 'sim'}`);
          aoSondar('sondarSvc');
          return { situacao: 'ativa', detalhe: '107' };
        },
        falha: (d) => d.tipo === 'pendente' && d.motivo === 'sem-resposta',
        svcDesativada: () => false,
      },
    };
  }

  test('a sonda da contingência recebe o signal; abortada, o resultado não vale e nenhuma sonda nova começa', async () => {
    const mudancas: unknown[] = [];
    const m = montar({
      contingencia: { automatica: true, limiteFalhas: 1 },
      aoMudarContingencia: (x) => {
        mudancas.push(x);
      },
    });
    const ctrl = new AbortController();
    const sondas: string[] = [];
    const timeout = { ...pendente, causa: new ErroDeTempoEsgotado('sem resposta', 1) };
    const e = await criarEmissor(
      perfilComContingencia(
        sondas,
        () => ctrl.abort(),
        () => timeout,
      ),
      m.opcoes,
    );
    // A falha do envio leva à sonda da SVC, que o chamador aborta: a SVC "ativa" não pode pôr o escopo em contingência.
    const d = await e.emitir('r', { n: 1 }, { signal: ctrl.signal });
    expect(d.tipo).toBe('pendente');
    expect(sondas).toEqual(['sondarSvc signal=sim']);
    expect(mudancas).toEqual([]);
    // Sem contingência em vigor, a nota seguinte sai em emissão normal, sem sonda.
    const e2 = await criarEmissor(
      perfilComContingencia(
        sondas,
        () => {},
        () => autorizado('chave-2'),
      ),
      m.opcoes,
    );
    expect((await e2.emitir('r2', { n: 2 })).tipo).toBe('autorizado');
    expect(sondas).toEqual(['sondarSvc signal=sim']);
  });

  test('sonda da volta abortada na montagem: emitir lança cancelado, nada gravado, sem a segunda sonda', async () => {
    const m = montar({ contingencia: { automatica: true, limiteFalhas: 1 } });
    const sondas: string[] = [];
    const timeout = { ...pendente, causa: new ErroDeTempoEsgotado('sem resposta', 1) };
    // Entra em contingência: falha, SVC ativa.
    const e = await criarEmissor(
      perfilComContingencia(
        sondas,
        () => {},
        () => timeout,
      ),
      m.opcoes,
    );
    await e.emitir('r', { n: 1 });
    expect(sondas).toEqual(['sondarSvc signal=nao']);
    // Passado o intervalo, a nota nova sonda a volta; o chamador aborta na sonda do autorizador normal.
    (m.opcoes.relogio as ReturnType<typeof relogioManual>).avancar(10 * 60 * 1000);
    const ctrl = new AbortController();
    const e2 = await criarEmissor(
      perfilComContingencia(
        sondas,
        () => ctrl.abort(),
        () => autorizado('chave-2'),
      ),
      m.opcoes,
    );
    const erro = await e2.emitir('r2', { n: 2 }, { signal: ctrl.signal }).catch((x: unknown) => x);
    expect(cancelado(erro)).toBe(true);
    expect(await m.store.ler('nfe', 'r2')).toBeUndefined();
    expect(sondas).toEqual(['sondarSvc signal=nao', 'sondar signal=sim']);
  });
});

describe('retomarPendentes com o emissor de verdade: a recusa depois de falha do banco', () => {
  type Falha =
    | 'nada'
    | 'leitura'
    | 'descarte-aplicado'
    | 'descarte-aplicado-e-leitura'
    | 'descarte-perdido'
    | 'descarte-perdido-e-banco-fora'
    | 'trava'
    | 'outro-processo';

  /** Um documento gravado e parado, e o banco que falha do jeito pedido a partir do descarte ou da recusa mantida. */
  async function lote(falha: Falha, d: Desfecho, extra: { tipo?: string; mantem?: string } = {}) {
    const m = montar();
    const clock = m.opcoes.relogio as RelogioManual;
    let leiturasComErro = falha === 'leitura' ? Number.POSITIVE_INFINITY : 0;
    let armado = falha === 'leitura';
    const store: TransmissaoStore = {
      ...m.store,
      ler: async (tipo, ref) => {
        if (armado && respondeu && leiturasComErro-- > 0) throw new Error('leitura fora');
        return m.store.ler(tipo, ref);
      },
      descartar: async (t) => {
        if (falha === 'nada' || falha === 'leitura') return m.store.descartar(t);
        if (falha === 'trava') {
          await m.store.descartar(t);
          throw new ErroTravaPerdida('outro processo assumiu e concluiu');
        }
        if (falha === 'outro-processo') {
          // A trava venceu; o outro processo autorizou, concluiu e soltou, e a conexão deste caiu.
          clock.avancar(11 * 60_000);
          const deles = await m.store.travar(t.tipo, t.ref, 60_000);
          if (deles === undefined) throw new Error('a trava devia ter vencido');
          await m.store.concluir(deles);
          await m.store.soltar(deles);
          throw new Error('conexão caiu');
        }
        if (!falha.startsWith('descarte-perdido')) await m.store.descartar(t);
        armado = true;
        leiturasComErro =
          falha === 'descarte-aplicado-e-leitura' ? 1 : falha === 'descarte-perdido-e-banco-fora' ? 9 : 0;
        throw new Error('conexão caiu');
      },
    };
    let respondeu = false;
    const base = perfil([pendente, d]);
    const e = await criarEmissor(
      {
        ...base,
        ...(extra.tipo === undefined ? {} : { tipo: extra.tipo as 'nfe' }),
        ...(extra.mantem === undefined ? {} : { indefinido: (c: string): boolean => c === extra.mantem }),
        enviar: async (...a) => {
          const r = await base.enviar(...a);
          respondeu = r.tipo !== 'pendente';
          return r;
        },
      },
      { ...m.opcoes, store },
    );
    await e.emitir('doc', { n: 1 });
    clock.avancar(10 * 60_000);
    const r = retomarPendentes({
      store,
      relogio: clock,
      // Embrulha o erro, como um pool do integrador pode fazer; os do sinete seguem inteiros.
      usarEmissor: (_r, fn) =>
        fn(e).catch((erro: unknown) => {
          throw ehErroSinete(erro) ? erro : new Error('emissor falhou', { cause: erro });
        }),
      aoAlertar: () => {},
    });
    return { r, store: m.store };
  }

  test('descarte aplicado sem confirmação, com a trava ainda nossa: sai como recusada', async () => {
    const { r } = await lote('descarte-aplicado', recusado('228'));
    const s = await r;
    expect([s.desfechos, s.encerradas]).toEqual([{ recusada: 1 }, 1]);
    expect(s.recusadas.map((x) => [x.cStat, x.incerta])).toEqual([['228', undefined]]);
  });

  test('a releitura também falha: a recusa sai na lista como incerta', async () => {
    const { r } = await lote('descarte-aplicado-e-leitura', recusado('228'));
    const s = await r;
    expect([s.desfechos, s.recusadas.map((x) => [x.cStat, x.incerta])]).toEqual([{ recusada: 1 }, [['228', true]]]);
  });

  test('banco fora no descarte e em toda leitura: a execução lança, e o resumo parcial conta a incerta', async () => {
    const { r, store } = await lote('descarte-perdido-e-banco-fora', recusado('228'));
    const s = resumoParcial(await r.catch((e: unknown) => e));
    expect([s?.desfechos, s?.recusadas.map((x) => x.incerta)]).toEqual([{ recusada: 1 }, [true]]);
    expect(await store.ler('nfe', 'doc')).toBeDefined();
  });

  test('outro processo assumiu e concluiu enquanto o banco falhava: a recusa nunca sai como certa', async () => {
    const { r } = await lote('outro-processo', recusado('108'));
    expect((await r).recusadas.map((x) => x.incerta)).toEqual([true]);
  });

  test('descarte que não valeu: os bytes ficam, e a recusa não entra na lista', async () => {
    const { r, store } = await lote('descarte-perdido', recusado('228'));
    expect(await r).toMatchObject({ desfechos: { 'sem-desfecho': 1 }, recusadas: [] });
    expect(await store.ler('nfe', 'doc')).toBeDefined();
  });

  test('trava perdida no descarte: quem perdeu não diz recusado, é ocupada', async () => {
    const { r } = await lote('trava', recusado('108'));
    expect(await r).toMatchObject({ desfechos: { ocupada: 1 }, recusadas: [] });
  });

  test('recusa com os bytes já apagados não depende de outra leitura, também num documento de fora deste pacote', async () => {
    for (const tipo of ['nfe', 'cte']) {
      const { r } = await lote('leitura', recusado('228'), { tipo });
      expect((await r).recusadas).toMatchObject([{ tipo, ref: 'doc', cStat: '228' }]);
    }
  });

  test('o perfil mantém os bytes de um código fora da tabela: conta tentativa, e não recusada', async () => {
    const { r, store } = await lote('nada', recusado('777'), { mantem: '777' });
    expect(await r).toMatchObject({ desfechos: { 'sem-desfecho': 1 }, recusadas: [] });
    expect((await store.ler('nfe', 'doc'))?.tentativas).toBe(1);
  });
});
