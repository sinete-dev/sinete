/**
 * NFC-e (modelo 65) pelo `criarEmissorNfe` contra o `@sinete/sefaz-sim` em HTTPS com mTLS: a montagem com o QR Code
 * (versão 3, padrão, e versão 2 com um CSC de teste inventado), o DANFE NFC-e a partir do `nfeProc` e do QR Code, e a
 * contingência off-line (tpEmis 9), em que a nota é gravada e impressa antes de a SEFAZ responder e vai depois pela
 * retomada, com os mesmos bytes (Manual de Padrões Técnicos do DANFE NFC-e e QR Code 6.0, itens 4.3 e 4.4; NT 2025.001
 * v1.03). Nada é certificado ou CSC real: AC, e-CNPJ, servidor e CSC são inventados na hora.
 */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';
import type { RelogioManual } from '@sinete/core';
import { relogioManual } from '@sinete/core';
import type { OpQr } from '@sinete/da';
import { matrizQr } from '@sinete/da';
import * as da from '@sinete/da/nfce';
import * as daNfe from '@sinete/da/nfe';
import type { DadosNfe } from '@sinete/nfe';
import { urlsNfce } from '@sinete/nfe';
import type { CertificadoSintetico, ContextoAutorizacao, RegraSim, SefazSim } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarSefazSim,
  iniciarServidorSefazSim,
  pfxSintetico,
  REGRAS_PADRAO,
  redirecionarParaSim,
} from '@sinete/sefaz-sim';
import { criarTransporte, ErroTransporte } from '@sinete/transport';
import type { Desfecho } from '../src/index.ts';
import { retomarPendentes } from '../src/index.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../src/memoria.ts';
import type { DesfechoNfe, EmissorNfe, EmissorNfeOpcoes } from '../src/nfe.ts';
import { criarEmissorNfe } from '../src/nfe.ts';
import { CNPJ_EMIT, EMISSAO, IE_SP, item, nota } from './helpers/nota.ts';

const SENHA = 'senha-sintetica';
/** CSC de teste, inventado: não existe em SEFAZ nenhuma. */
const CSC_DE_TESTE = 'CSC-INVENTADO-SINETE-TESTE-0001';

let ac: CertificadoSintetico;
let servidor: CertificadoSintetico;
let pfx: Uint8Array;
const fechar: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const clock = relogioManual(EMISSAO);
  ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const emitente = await certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: CNPJ_EMIT, emissor: ac });
  servidor = await certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac });
  pfx = pfxSintetico(emitente, SENHA, { cadeia: [ac] });
}, 60_000);

afterEach(async () => {
  for (const f of fechar.splice(0)) await f();
});

/** Venda ao consumidor sem destinatário, paga em dinheiro com troco. */
const nfce = (nNF: number, extra: Partial<DadosNfe> = {}): DadosNfe => {
  const { destinatario: _semDestinatario, ...base } = nota({
    modelo: '65',
    cNF: '31415926',
    serie: 1,
    nNF,
    itens: [item()],
    pagamento: { detPag: [{ tPag: '01', vPag: '20.00' }] },
    ...extra,
  });
  return base;
};

interface Cenario {
  readonly clock: RelogioManual;
  readonly sim: SefazSim;
  /** Com `cStat`, a autorização recusa tudo com ele e a consulta segue no ar. */
  readonly recusa: { cStat: string | undefined };
  readonly emissor: EmissorNfe;
  readonly store: ReturnType<typeof criarMemoriaStore>;
  novoEmissor(extra?: Partial<EmissorNfeOpcoes>): Promise<EmissorNfe>;
}

async function cenario(extra: Partial<EmissorNfeOpcoes> = {}): Promise<Cenario> {
  const clock = relogioManual(EMISSAO);
  const recusa: Cenario['recusa'] = { cStat: undefined };
  const recusar: RegraSim<ContextoAutorizacao> = {
    id: 'TESTE',
    fonte: 'recusa forçada pelo teste',
    conferir: () => (recusa.cStat === undefined ? undefined : { cStat: recusa.cStat }),
  };
  const sim = criarSefazSim({
    regras: { ...REGRAS_PADRAO, autorizacao: [recusar, ...REGRAS_PADRAO.autorizacao] },
    relogio: clock,
    uf: 'SP',
    cadastro: [{ UF: 'SP', IE: IE_SP, CNPJ: CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }],
  });
  const server = await iniciarServidorSefazSim(sim, { certificado: servidor.pem, chave: servidor.chavePem });
  const banco = criarBancoMemoria();
  const emissores: EmissorNfe[] = [];
  const novoEmissor = async (mais: Partial<EmissorNfeOpcoes> = {}): Promise<EmissorNfe> => {
    const e = await criarEmissorNfe({
      pfx,
      senha: SENHA,
      uf: 'SP',
      ambiente: 'homologacao',
      relogio: clock,
      store: criarMemoriaStore({ relogio: clock, banco }),
      da: daNfe,
      aoDecidir: () => undefined,
      transporte: (o) => {
        // A política padrão é a allowlist dos hosts reais; o simulador em 127.0.0.1 fica fora dela.
        const { politica: _policy, ...semPolitica } = o;
        return redirecionarParaSim(criarTransporte({ ...semPolitica, acsAdicionais: [ac.pem] }), server.urlBase);
      },
      ...extra,
      ...mais,
    });
    emissores.push(e);
    return e;
  };
  const emissor = await novoEmissor();
  fechar.push(async () => {
    for (const e of emissores) await e.fechar();
    await server.fechar();
  });
  return { clock, sim, recusa, emissor, store: criarMemoriaStore({ relogio: clock, banco }), novoEmissor };
}

function autorizado(d: Desfecho | undefined): Extract<DesfechoNfe, { tipo: 'autorizado' }> {
  if (d?.tipo !== 'autorizado') throw new Error(`esperava autorizado, veio ${JSON.stringify(d)}`);
  return d as Extract<DesfechoNfe, { tipo: 'autorizado' }>;
}

const qrCodeDe = (xml: string): string => /<qrCode>([^<]+)<\/qrCode>/.exec(xml)?.[1]?.replaceAll('&amp;', '&') ?? '';

/** Matrizes dos QR Codes desenhados no documento. */
const qrsDo = (doc: da.Documento): (readonly (readonly boolean[])[])[] =>
  doc.paginas.flatMap((p) => p.ops.filter((o): o is OpQr => o.t === 'qr').map((o) => o.modulos));

describe('NFC-e pelo criarEmissorNfe', () => {
  test('QR Code versão 3: autorizada, e o DANFE NFC-e sai do nfeProc com o QR Code da nota', async () => {
    const c = await cenario();
    const d = autorizado(await c.emissor.emitir('cupom-1', nfce(1)));
    expect(d.cStat).toBe('100');
    const qr = qrCodeDe(d.proc);
    const urls = urlsNfce('SP', 'homologacao', '2026-09-26');
    expect(qr).toBe(`${urls.qrCode}?p=${d.id}|3|2`);
    expect(d.proc).toContain(`<urlChave>${urls.urlChave}</urlChave>`);
    expect(d.proc).toContain('<tpImp>4</tpImp>');
    expect(d.proc).toContain('<vTroco>5.00</vTroco>');

    const doc = da.danfce(d.proc);
    expect(qrsDo(doc)).toEqual([matrizQr(qr, { nivelDeCorrecao: 'M' })]);
    const pdf = await c.emissor.pdf(d.proc);
    expect(pdf).toEqual(da.gerarPdf(doc));

    // Determinístico: outra SEFAZ simulada, com o mesmo relógio, dá os mesmos bytes do XML e do PDF.
    const outra = await cenario();
    const d2 = autorizado(await outra.emissor.emitir('cupom-1', nfce(1)));
    expect(d2.proc).toBe(d.proc);
    expect(await outra.emissor.pdf(d2.proc)).toEqual(pdf);
  });

  test('cancelada por substituição: cancelar diz recusado, com ou sem nProt, e não fica pendente para sempre', async () => {
    const c = await cenario();
    const a = autorizado(await c.emissor.emitir('venda-1', nfce(1)));
    const b = autorizado(await c.emissor.emitir('venda-2', nfce(2)));
    const nProt = a.protocolo.nProt as string;
    const s = await c.emissor.cliente.cancelarPorSubstituicao({
      chave: a.id,
      nProt,
      xJust: 'Venda emitida em duplicidade no caixa',
      chNFeRef: b.id,
      cOrgaoAutor: '35',
      verAplic: 'pdv-1',
    });
    expect(s.tipo).toBe('autorizado');
    const pedido = { chave: a.id, xJust: 'Cancelamento pedido de novo pelo operador' };
    expect(await c.emissor.cancelar(pedido)).toMatchObject({ tipo: 'recusado', cStat: '101' });
    expect((await c.emissor.cancelar({ ...pedido, nProt })).tipo).toBe('recusado');
  });

  test('QR Code versão 2 com CSC: o hash vai no QR Code, o CSC nunca vai no XML', async () => {
    const c = await cenario({ montagem: { qrCode: { versao: '2', idCSC: '1', CSC: CSC_DE_TESTE } } });
    const d = autorizado(await c.emissor.emitir('cupom-2', nfce(2)));
    expect(qrCodeDe(d.proc)).toMatch(new RegExp(`\\?p=${d.id}\\|2\\|2\\|1\\|[0-9A-F]{40}$`));
    expect(d.proc).not.toContain(CSC_DE_TESTE);
  });

  test('emissão normal que se perdeu e volta atrasada (704): o XML fica, e a retomada avisa do número preso', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
    expect(await c.emissor.emitir('cupom-tarde', nfce(3))).toMatchObject({ tipo: 'pendente' });
    c.sim.limparFalhas();
    c.recusa.cStat = '704';
    const avisos: (string | undefined)[] = [];
    for (let i = 0; i < 3; i++) {
      c.clock.avancar(10 * 60_000);
      const r = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: (_r, ultimo, _n, aviso) => {
          expect(ultimo).toMatchObject({ tipo: 'pendente', cStat: '704', naoConsta: true });
          avisos.push(aviso?.motivo);
        },
      });
      expect(r.recusadas).toEqual([]);
    }
    expect(avisos).toEqual(['reenvio-recusado']);
    expect(await c.store.ler('nfe', 'cupom-tarde')).toBeDefined();
  });

  test('contingência off-line: gravada e impressa sem a SEFAZ, transmitida depois pela retomada com os mesmos bytes', async () => {
    const c = await cenario();
    c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'NFeAutorizacao', vezes: Infinity });
    const offline = nfce(3, {
      contingencia: { tpEmis: '9', dhCont: new Date(EMISSAO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ AUTORIZADORA' },
    });
    const d = await c.emissor.emitir('cupom-3', offline);
    if (d.tipo !== 'pendente') throw new Error(`esperava pendente, veio ${d.tipo}`);
    expect([d.motivo, d.podeImprimir]).toEqual(['sem-resposta', true]);
    expect(d.causa).toBeInstanceOf(ErroTransporte);

    // Os bytes gravados já são a nota: QR Code com o dia, o valor e a assinatura (versão 3 off-line).
    const gravado = await c.store.ler('nfe', 'cupom-3');
    if (gravado === undefined) throw new Error('nada gravado');
    expect(gravado.xml).toContain('<tpEmis>9</tpEmis>');
    expect(qrCodeDe(gravado.xml)).toMatch(
      new RegExp(`\\?p=${gravado.id}\\|3\\|2\\|26\\|15\\.00\\|\\|\\|[A-Za-z0-9+/=]+$`),
    );
    // O DANFE NFC-e da contingência sai do NFe gravado, antes da autorização.
    const doc = da.danfce(gravado.xml);
    expect(qrsDo(doc)).toEqual([matrizQr(qrCodeDe(gravado.xml), { nivelDeCorrecao: 'M' })]);
    expect(da.gerarHtml(doc)).toContain('EMITIDA EM CONTINGÊNCIA');

    // A rede volta: a retomada, num emissor novo, transmite os mesmos bytes.
    c.sim.limparFalhas();
    c.clock.avancar(30 * 60_000);
    const depois = await c.novoEmissor();
    const r = autorizado(await depois.retomar('cupom-3'));
    expect(r.id).toBe(gravado.id);
    expect(r.proc).toContain(gravado.xml.replace(/^<\?xml[^>]*\?>/, ''));
    expect(await c.store.ler('nfe', 'cupom-3')).toBeUndefined();
  });

  describe('off-line com a recusa que não julga a nota: ela pode ser impressa, e o XML dela fica', () => {
    const offline = nfce(4, {
      contingencia: { tpEmis: '9', dhCont: new Date(EMISSAO), xJust: 'FALHA DE COMUNICACAO COM A SEFAZ AUTORIZADORA' },
    });
    for (const cStat of ['108', '109', '656', '999']) {
      test(`${cStat} no envio direto: pendente, e a retomada autoriza os mesmos bytes`, async () => {
        const c = await cenario();
        c.recusa.cStat = cStat;
        const d = await c.emissor.emitir('cupom-4', offline);
        expect(d).toMatchObject({ tipo: 'pendente', motivo: 'consulta-indefinida', cStat, podeImprimir: true });
        const gravado = await c.store.ler('nfe', 'cupom-4');
        if (gravado === undefined) throw new Error('os bytes foram descartados');
        expect(gravado.id).toBe(d.id);
        c.recusa.cStat = undefined;
        const r = autorizado(await c.emissor.retomar('cupom-4'));
        expect(r.proc).toContain(gravado.xml.replace(/^<\?xml[^>]*\?>/, ''));
        expect(await c.store.ler('nfe', 'cupom-4')).toBeUndefined();
      });
    }

    test('depois da queda, com a consulta no ar: retomar mantém, e a retomada automática tenta de novo e alerta', async () => {
      const c = await cenario();
      c.sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { vezes: Infinity });
      expect((await c.emissor.emitir('cupom-5', offline)).tipo).toBe('pendente');
      const gravado = await c.store.ler('nfe', 'cupom-5');
      if (gravado === undefined) throw new Error('nada gravado');
      c.sim.limparFalhas();
      c.recusa.cStat = '108';
      expect(await c.emissor.retomar('cupom-5')).toMatchObject({ tipo: 'pendente', cStat: '108' });
      const alertas: unknown[] = [];
      const resumo = await retomarPendentes({
        store: c.store,
        relogio: c.clock,
        politica: { paradaHaMs: 0, alertarDepoisDe: 1 },
        usarEmissor: (_r, fn) => fn(c.emissor),
        aoAlertar: (_r, ultimo) => {
          alertas.push(ultimo);
        },
      });
      expect(resumo.desfechos).toEqual({ 'sem-desfecho': 1 });
      expect(alertas).toMatchObject([{ tipo: 'pendente', cStat: '108' }]);
      expect((await c.store.ler('nfe', 'cupom-5'))?.xml).toBe(gravado.xml);
    });

    test('a recusa da própria nota segue recusado, e a NFC-e em emissão normal também', async () => {
      const c = await cenario();
      c.recusa.cStat = '230';
      expect(await c.emissor.emitir('cupom-6', offline)).toMatchObject({ tipo: 'recusado', cStat: '230' });
      expect(await c.store.ler('nfe', 'cupom-6')).toBeUndefined();
      c.recusa.cStat = '108';
      expect(await c.emissor.emitir('cupom-7', nfce(7))).toMatchObject({ tipo: 'recusado', cStat: '108' });
      expect(await c.store.ler('nfe', 'cupom-7')).toBeUndefined();
    });
  });
});
