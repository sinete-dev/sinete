/** CT-e complementar e de substituição: a montagem e as regras que cruzam os dois CT-e, no simulador. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { validarRaiz } from '@sinete/schemas';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import type {
  ClienteCte,
  DadosComunsCte,
  DadosCte,
  DadosCteComplementar,
  DadosCteNormal,
  Destinatario,
  Participante,
} from '../src/index.ts';
import { criarClienteCte, montarCte, rotuloDoCaminho } from '../src/index.ts';
import { CTeElement } from '../src/schemas/4.00.ts';
import type { ExtraCte } from './helpers/cte.ts';
import {
  CNPJ_TERCEIRO,
  CPF_2,
  chaveDoc,
  cte,
  destinatario,
  EXTERIOR,
  IE_MT,
  opcoes,
  outraPessoa,
  SAO_PAULO,
} from './helpers/cte.ts';
import type { Cenario } from './helpers/sim.ts';
import { assinar, cenario, certificado, codigo, montado } from './helpers/sim.ts';

let emitente: CertificadoSintetico;
let tomador: CertificadoSintetico;
beforeAll(async () => {
  [emitente, tomador] = await Promise.all([certificado(), certificado({ cnpj: CNPJ_TERCEIRO })]);
}, 60_000);

const ALVO = chaveDoc(10, '57');

/** O complementar do CT-e de teste: os mesmos participantes e UFs, sem carga nem documentos. */
function complementar(complementados: readonly string[], extra: Partial<DadosComunsCte> = {}): DadosCteComplementar {
  const { carga: _c, documentos: _d, rodoviario: _r, ...comuns } = cte();
  const impostos = { icms: { CST: '00', vBC: '100.00', pICMS: '12' } } as const;
  return {
    ...comuns,
    nCT: 50,
    prestacao: { vTPrest: '100.00' },
    impostos,
    ...extra,
    complementados,
  } as unknown as DadosCteComplementar;
}
const substituto = (chave: string, extra: ExtraCte = {}): DadosCteNormal =>
  cte({ nCT: 60, substituicao: { chave }, ...extra });

async function erros(e: DadosCte): Promise<string[]> {
  const r = await montarCte(e, opcoes());
  return r.ok ? [] : r.ocorrencias.map((o) => `${o.caminho} ${/rejeição (\d+)/.exec(o.mensagem)?.[1] ?? o.code}`);
}

describe('montagem', () => {
  test('complementar: tpCTe 1, os grupos infCteComp e nada do CT-e normal', async () => {
    const m = await montado(complementar([ALVO, chaveDoc(11, '57')]));
    expect(m.xml).toContain('<tpCTe>1</tpCTe>');
    expect(m.xml).toContain(`<infCteComp><chCTe>${ALVO}</chCTe></infCteComp><infCteComp>`);
    expect(m.xml).not.toContain('infCTeNorm');
    expect(validarRaiz(CTeElement, await assinar(m, emitente))).toEqual([]);
  });

  test('o teto do valor da prestação (G046) é da SEFAZ, que pode aumentá-lo', async () => {
    expect(await erros(complementar([ALVO], { prestacao: { vTPrest: '10000000.00' } }))).toEqual([]);
    expect(await erros(cte({ prestacao: { vTPrest: '10000000.00' }, impostos: { icms: { CST: '41' } } }))).toEqual([]);
  });

  test('substituição: tpCTe 3, com o indicador só quando o tomador muda', async () => {
    const m = await montado(substituto(ALVO));
    expect(m.xml).toContain('<tpCTe>3</tpCTe>');
    expect(m.xml).toContain(`<infCteSub><chCte>${ALVO}</chCte></infCteSub></infCTeNorm>`);
    const altera = await montado(substituto(ALVO, { substituicao: { chave: ALVO, alteraTomador: true } }));
    expect(altera.xml).toContain('<indAlteraToma>1</indAlteraToma>');
  });

  test('regras da chave complementada', async () => {
    const de = (...c: string[]): Promise<string[]> => erros(complementar(c));
    expect(await de()).toEqual(['complementados 459']);
    expect(await de(chaveDoc(1))).toEqual(['complementados[0] 849']);
    expect(await de(ALVO, ALVO)).toEqual(['complementados[1] 907']);
    expect(await de(chaveDoc(1, '57', { emitente: CNPJ_TERCEIRO }))).toEqual(['complementados[0] 269']);
    expect(await de(chaveDoc(1, '57', { aamm: '2512' }))).toEqual([]);
    expect(await de(chaveDoc(1, '57', { aamm: '2511' }))).toEqual(['complementados[0] 933']);
    expect(await de(...Array.from({ length: 11 }, (_, i) => chaveDoc(i + 1, '57')))).toEqual([
      'complementados campo_invalido',
    ]);
  });

  test('no Simples Nacional os complementados são do mesmo mês (NT 2026.005)', async () => {
    const meses = [ALVO, chaveDoc(11, '57', { aamm: '2611' })];
    const com = (regime: object): Promise<string[]> =>
      erros(complementar(meses, { emitente: { ...cte().emitente, ...regime } as DadosCte['emitente'] }));
    expect(await com({ CRT: '3' })).toEqual([]);
    for (const CRT of ['1', '2', '4']) expect(await com({ CRT })).toEqual(['complementados 909']);
    expect(await com({ CRT: '3', tpRegimeIBSCBS: '2' })).toEqual(['complementados 909']);
  });

  test('o complementar não leva os grupos do normal', async () => {
    const com = { ...complementar([ALVO]), carga: cte().carga, substituicao: { chave: ALVO } } as unknown as DadosCte;
    expect(await erros(com)).toEqual(['carga combinacao_invalida', 'substituicao combinacao_invalida']);
  });

  test('regras da chave substituída', async () => {
    expect(await erros(substituto(chaveDoc(1)))).toEqual(['substituicao.chave 847']);
    const deOutro = chaveDoc(1, '57', { emitente: CNPJ_TERCEIRO });
    expect(await erros(substituto(deOutro))).toEqual(['substituicao.chave 510']);
  });

  test('contingência: a SVC só autoriza o normal, e a substituição só sai na emissão normal', async () => {
    const contingencia = { tpEmis: '7' } as const;
    const offline = { tpEmis: '2', dhCont: opcoes().tempo.emissao.agora(), xJust: 'Sem acesso à internet' } as const;
    expect(await erros(complementar([ALVO], { contingencia }))).toEqual(['contingencia 517']);
    expect(await erros(complementar([ALVO], { contingencia: offline }))).toEqual([]);
    expect(await erros(substituto(ALVO, { contingencia }))).toEqual(['contingencia 517']);
    expect(await erros(substituto(ALVO, { contingencia: offline }))).toEqual(['contingencia 503']);
  });

  test('rótulos', () => {
    expect(rotuloDoCaminho('complementados[1]')).toBe('CT-e complementado 2');
    expect(rotuloDoCaminho('substituicao.chave')).toContain('CT-e substituído');
  });
});

/** Cenário com um CT-e autorizado e quem o autoriza, e o cliente do tomador para o desacordo. */
interface Base {
  readonly cen: Cenario;
  readonly chave: string;
  readonly nProt: string;
  readonly doTomador: ClienteCte;
  enviar(e: DadosCte, xml?: (s: string) => string): Promise<string>;
}

async function base(original: DadosCte = cte()): Promise<Base> {
  const cen = cenario(emitente);
  const doTomador = criarClienteCte({ ...cen.cliente.opcoes, assinador: tomador.assinador });
  /** Monta com o relógio do cenário; `xml` troca o que o montador não deixaria passar. */
  const enviar: Base['enviar'] = async (e, xml = (s) => s) => {
    const m = await montado(e, opcoes({}, cen.relogio.agora().toISOString()));
    return codigo(await cen.cliente.autorizar(await assinar({ ...m, xml: xml(m.xml) }, emitente)));
  };
  const m = await montado(original);
  const r = await cen.cliente.autorizar(await assinar(m, emitente));
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
  return { cen, chave: m.chave, nProt: r.valor.nProt as string, doTomador, enviar };
}

const desacordo = async (b: Base, chave = b.chave): Promise<void> => {
  const r = await b.doTomador.prestacaoDesacordo({
    chave,
    nSeqEvento: 1,
    tomador: { CNPJ: CNPJ_TERCEIRO },
    xObs: 'Valor da prestacao diferente do combinado',
  });
  if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
};

describe('complementar no simulador', () => {
  test('autoriza, e o complementado não pode mais ser cancelado enquanto ele valer', async () => {
    const b = await base();
    const { cliente } = b.cen;
    const m = await montado(complementar([b.chave]));
    const r = await cliente.autorizar(await assinar(m, emitente));
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    const xJust = 'Prestacao nao realizada';
    const cancelar = async (chave: string, nProt: string): Promise<string> =>
      codigo(await cliente.cancelar({ chave, nProt, xJust }));
    expect(await cancelar(b.chave, b.nProt)).toBe('recusado 660');
    expect(await b.enviar(complementar([m.chave], { nCT: 51 }))).toBe('recusado 491');
    expect(await cancelar(m.chave, r.valor.nProt as string)).toBe('autorizado 135');
    expect(await cancelar(b.chave, b.nProt)).toBe('autorizado 135');
    expect(await b.enviar(complementar([b.chave], { nCT: 52 }))).toBe('recusado 655');
  });

  test('o que tem de ser igual ao complementado', async () => {
    const b = await base();
    const { emitente: e } = cte();
    const casos: readonly (readonly [Partial<DadosComunsCte>, string])[] = [
      [{ remetente: { CPF: CPF_2, IE: IE_MT, xNome: 'OUTRO', endereco: cte().emitente.endereco } as never }, '800'],
      [{ destinatario: destinatario({ CNPJ: undefined, CPF: CPF_2 } as never) as Destinatario }, '801'],
      [{ expedidor: outraPessoa() }, '802'],
      [{ recebedor: outraPessoa() }, '803'],
      [{ tomador: { indIEToma: '9', outro: outraPessoa() } }, '804'],
      [{ emitente: { ...e, IE: '00130000027' } }, '805'],
      [{ tpServ: '2' }, '835'],
    ];
    for (const [extra, cStat] of casos) {
      expect(await b.enviar(complementar([b.chave], extra)), cStat).toBe(`recusado ${cStat}`);
    }
    const uf = (de: string, para: string) => (s: string) => s.replace(de, para);
    const c = complementar([b.chave]);
    expect(await b.enviar(c, uf('<UFIni>MT', '<UFIni>MS'))).toBe('recusado 811');
    expect(await b.enviar(c, uf('<UFFim>SP', '<UFFim>PR'))).toBe('recusado 812');
  });

  test('chave que não serve, repetida e o limite de dez complementares', async () => {
    const b = await base();
    const trocar = (para: string) => (s: string) => s.replace(`<chCTe>${b.chave}`, `<chCTe>${para}`);
    const c = complementar([b.chave]);
    expect(await b.enviar(complementar([chaveDoc(77, '57')]))).toBe('recusado 267');
    expect(await b.enviar(c, trocar(chaveDoc(1, '57', { emitente: CNPJ_TERCEIRO })))).toBe('recusado 269');
    expect(await b.enviar(c, trocar(chaveDoc(1)))).toBe('recusado 849');
    expect(await b.enviar(c, trocar(`${b.chave.slice(0, 43)}${(Number(b.chave[43]) + 1) % 10}`))).toBe('recusado 849');
    const dobrar = (s: string): string => s.replace(/(<infCteComp>.*<\/infCteComp>)/, '$1$1');
    expect(await b.enviar(c, dobrar)).toBe('recusado 907');
    for (let i = 0; i < 10; i++)
      expect(await b.enviar(complementar([b.chave], { nCT: 70 + i }))).toBe('autorizado 100');
    expect(await b.enviar(complementar([b.chave], { nCT: 80 }))).toBe('recusado 520');
    // A duplicidade vem antes: o décimo, reenviado, é 204, e o número já usado é 539.
    expect(await b.enviar(complementar([b.chave], { nCT: 79 }))).toBe('recusado 204');
    expect(await b.enviar(complementar([chaveDoc(77, '57')], { nCT: 79, cCT: '11111111' }))).toBe('recusado 539');
  });
});

describe('substituição no simulador', () => {
  test('exige o desacordo, e o substituído não aceita mais evento nem complemento', async () => {
    const b = await base();
    expect(await b.enviar(substituto(b.chave))).toBe('recusado 739');
    await desacordo(b);
    const s = await montado(substituto(b.chave));
    const r = await b.cen.cliente.autorizar(await assinar(s, emitente));
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    const { cliente } = b.cen;
    const xJust = 'Prestacao nao realizada';
    expect(codigo(await cliente.cancelar({ chave: b.chave, nProt: b.nProt, xJust }))).toBe('recusado 576');
    expect(codigo(await cliente.cancelar({ chave: s.chave, nProt: r.valor.nProt as string, xJust }))).toBe(
      'recusado 574',
    );
    const correcoes = [{ grupoAlterado: 'compl', campoAlterado: 'xObs', valorAlterado: 'DOCA 2' }];
    expect(codigo(await cliente.cartaCorrecao({ chave: b.chave, nSeqEvento: 1, correcoes }))).toBe('recusado 664');
    const outro = { chave: b.chave, nSeqEvento: 2, tomador: { CNPJ: CNPJ_TERCEIRO }, xObs: 'Continua em desacordo' };
    expect(codigo(await b.doTomador.prestacaoDesacordo(outro))).toBe('recusado 664');
    const nProtEvPrestDes = b.cen.sim.eventos(b.chave)[0]?.nProt as string;
    const desfazer = { chave: b.chave, nSeqEvento: 1, tomador: { CNPJ: CNPJ_TERCEIRO }, nProtEvPrestDes };
    expect(codigo(await b.doTomador.cancelarPrestacaoDesacordo(desfazer))).toBe('recusado 664');
    expect(await b.enviar(complementar([b.chave]))).toBe('recusado 657');
    expect(await b.enviar(substituto(b.chave, { nCT: 61 }))).toBe('recusado 570');
    // O substituto também pode ser substituído.
    await desacordo(b, s.chave);
    expect(await b.enviar(substituto(s.chave, { nCT: 62 }))).toBe('autorizado 100');
  });

  test('o que tem de ser igual ao substituído, e o prazo de 60 dias', async () => {
    const b = await base();
    await desacordo(b);
    const casos: readonly (readonly [ExtraCte, string])[] = [
      [{ expedidor: outraPessoa() }, '550'],
      [{ documentos: { nfe: [{ chave: chaveDoc(9) }] } }, '734'],
      [{ tomador: { papel: 'remetente', indIEToma: '1' } }, '738'],
      [{ tomador: { indIEToma: '9', outro: outraPessoa() } }, '552'],
    ];
    for (const [extra, cStat] of casos) {
      expect(await b.enviar(substituto(b.chave, extra)), cStat).toBe(`recusado ${cStat}`);
    }
    const s = substituto(b.chave);
    expect(await b.enviar(s, (x) => x.replace(b.chave, chaveDoc(77, '57')))).toBe('recusado 568');
    expect(await b.enviar(s, (x) => x.replace(b.chave, chaveDoc(77)))).toBe('recusado 847');
    expect(await b.enviar(s, (x) => x.replace(/<infCteSub>.*<\/infCteSub>/, ''))).toBe('recusado 505');
    b.cen.relogio.avancar(61 * 86_400_000);
    expect(await b.enviar(s)).toBe('recusado 563');
  });

  test('alteração de tomador', async () => {
    const b = await base();
    await desacordo(b);
    const com = (tomador: DadosCte['tomador']): Promise<string> =>
      b.enviar(substituto(b.chave, { tomador, substituicao: { chave: b.chave, alteraTomador: true } }));
    expect(await com({ papel: 'destinatario', indIEToma: '1' })).toBe('recusado 742');
    expect(await com({ indIEToma: '9', outro: outraPessoa() })).toBe('recusado 740');
    // Filial do destinatário, na mesma base de CNPJ, mas em outra UF.
    const filial = (endereco: Participante['endereco']): Participante =>
      outraPessoa({ CPF: undefined, CNPJ: '11444777000242', endereco } as never);
    expect(await com({ indIEToma: '9', outro: filial(cte().emitente.endereco) })).toBe('recusado 741');
    expect(await com({ indIEToma: '9', outro: filial(SAO_PAULO) })).toBe('autorizado 100');
  });

  test('sem desacordo quando o tomador é do exterior; complementado e cancelado não se substituem', async () => {
    const exterior = { exterior: true, xNome: 'BUYER', endereco: EXTERIOR } as unknown as Participante;
    const tomadorDeFora = { tomador: { indIEToma: '9', outro: exterior } } as const;
    const b = await base(cte(tomadorDeFora));
    const c = await montado(complementar([b.chave], tomadorDeFora));
    const r = await b.cen.cliente.autorizar(await assinar(c, emitente));
    if (r.tipo !== 'autorizado') throw new Error(JSON.stringify(r));
    expect(await b.enviar(substituto(b.chave, tomadorDeFora))).toBe('recusado 659');
    const cancelar = { chave: c.chave, nProt: r.valor.nProt as string, xJust: 'Complemento indevido' };
    expect(codigo(await b.cen.cliente.cancelar(cancelar))).toBe('autorizado 135');
    expect(await b.enviar(substituto(b.chave, tomadorDeFora))).toBe('autorizado 100');
    const outro = await base();
    await outro.cen.cliente.cancelar({ chave: outro.chave, nProt: outro.nProt, xJust: 'Prestacao nao realizada' });
    expect(await outro.enviar(substituto(outro.chave))).toBe('recusado 569');
  });
});
