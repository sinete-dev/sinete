/**
 * Mundo da matriz de falhas: o emissor de cada documento contra o simulador em processo, com uma falha escolhida por
 * chamada à rede e uma queda do processo em cada operação do store. Sem socket, para caber em segundos.
 */
import type { RelogioManual } from '@sinete/core';
import { ErroDeTempoEsgotado, relogioManual } from '@sinete/core';
import type { DadosNfe } from '@sinete/nfe';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import {
  certificadoSintetico,
  criarNfseSim,
  criarSefazSim,
  pfxSintetico,
  redirecionarNfseParaSim,
  redirecionarParaSim,
  transporteSim,
  URL_BASE_SIM,
} from '@sinete/sefaz-sim';
import type { PedidoTransporte, RespostaTransporte, Transporte } from '@sinete/transport';
import { ErroTransporte } from '@sinete/transport';
import type {
  CertificadoAberto,
  Desfecho,
  DesfechoEvento,
  EmissorRetomavel,
  ResumoRetomada,
  TransmissaoStore,
} from '../../src/index.ts';
import { abrirCertificado, retomarPendentes } from '../../src/index.ts';
import { criarEmissorMdfe } from '../../src/mdfe.ts';
import type { BancoMemoria } from '../../src/memoria.ts';
import { criarBancoMemoria, criarMemoriaStore } from '../../src/memoria.ts';
import { criarEmissorNfe } from '../../src/nfe.ts';
import { criarEmissorNfse } from '../../src/nfse.ts';
import * as mdfe from './mdfe.ts';
import * as nfse from './nfse.ts';
import * as nfe from './nota.ts';

/** O que acontece com uma chamada à rede. */
export type Falha =
  | 'ok'
  /** A conexão cai antes de a SEFAZ receber. */
  | 'nao-chegou'
  /** A SEFAZ processa e a resposta se perde. */
  | 'sem-resposta'
  /** O cliente desiste, e a SEFAZ só processa depois da chamada seguinte. */
  | 'atrasada'
  /** A SEFAZ processa e a resposta chega pela metade. */
  | 'truncada'
  /** O balanceador responde sem a SEFAZ receber. */
  | 'http-503'
  /** A SEFAZ processa e a resposta é uma página de erro. */
  | 'http-500'
  /** O servidor recusa o certificado do cliente (HTTP 403 do IIS), sem a SEFAZ receber. */
  | 'http-403'
  /** Rota fora do ar: a página de erro do servidor web, com 404. */
  | 'http-404'
  /** Serviço paralisado: a SEFAZ recusa sem processar. */
  | '108'
  /** Consumo indevido: a SEFAZ recusa sem processar. */
  | 'consumo'
  /** Exceção antes de processar. */
  | '999'
  /** A SEFAZ processa, e a exceção vem depois. */
  | '999-depois'
  /** A SEFAZ responde a consulta sem os eventos: só a situação diz que o documento foi cancelado. */
  | 'sem-evento'
  /** A SEFAZ responde a consulta como antes do evento: ela ainda não o mostra. */
  | 'evento-atrasado'
  /** A SEFAZ recusa com este código, sem processar. */
  | `recusa ${string}`;

export const FALHAS_SOAP: readonly Falha[] = [
  'ok',
  'nao-chegou',
  'sem-resposta',
  'atrasada',
  'truncada',
  'http-503',
  'http-500',
  '108',
  'consumo',
  '999',
  '999-depois',
];
export const FALHAS_NFSE: readonly Falha[] = FALHAS_SOAP.slice(0, 7);

/** `-auto`: a nota emitida com a contingência automática já ligada pela falha de outra (SVC na NF-e, off-line na NFC-e). */
export type Doc =
  | 'nfe'
  | 'nfe-recibo'
  | 'nfe-auto'
  | 'nfce-offline'
  | 'nfce-auto'
  | 'mdfe'
  | 'mdfe-offline'
  // Carregamento posterior: só existe na matriz de eventos, para a inclusão de DF-e.
  | 'mdfe-posterior'
  | 'nfse';
export const DOCS: readonly Doc[] = [
  'nfe',
  'nfe-recibo',
  'nfe-auto',
  'nfce-offline',
  'nfce-auto',
  'mdfe',
  'mdfe-offline',
  'nfse',
];

/** A queda do processo: tudo o que vem depois dela, no mesmo processo, também falha. */
export class Queda extends Error {}

export interface Mundo {
  readonly clock: RelogioManual;
  readonly banco: BancoMemoria;
  readonly store: TransmissaoStore;
  /** Ids guardados pelo `aoDecidir`. */
  readonly guardados: string[];
  /** Motivo de cada alerta da retomada em lote. */
  readonly avisos: string[];
  /** Operações do store na ordem, para saber onde derrubar. */
  readonly operacoes: string[];
  /** Falhas das próximas chamadas à rede; acabou a lista, tudo responde. */
  falhas: Falha[];
  /** Derruba o processo nesta operação do store (índice), antes ou depois de ela gravar. */
  queda: { readonly em: number; readonly quando: 'antes' | 'depois' } | undefined;
  /** Entrega o que ainda estava a caminho. */
  entregarAtrasadas(): Promise<void>;
  /** Ids autorizados na SEFAZ. */
  naSefaz(): string[];
  /** Chave do documento autorizado: na NFS-e, a da nota gerada. */
  chave(d: Desfecho): string;
  /** A SEFAZ tem o cancelamento da chave. */
  cancelada(chave: string): boolean;
  /** Tipo e sequência de cada evento registrado na chave. */
  eventos(chave: string): string[];
  /** Emissor de um processo novo. */
  processo(): Promise<Processo>;
}

export interface Processo {
  emitir(): Promise<Desfecho>;
  retomar(): Promise<Desfecho | undefined>;
  /** Uma execução da retomada automática. */
  retomarPendentes(): Promise<ResumoRetomada>;
  cancelar(chave: string, nProt?: string): Promise<DesfechoEvento>;
  /** CC-e da NF-e. */
  corrigir?(chave: string, nSeqEvento: number): Promise<DesfechoEvento>;
  /** Encerramento do MDF-e. */
  encerrar?(chave: string, nProt: string): Promise<DesfechoEvento>;
  /** Inclusão de condutor do MDF-e. */
  incluirCondutor?(chave: string, nSeqEvento: number): Promise<DesfechoEvento>;
  /** Inclusão de DF-e do MDF-e de carregamento posterior. */
  incluirDFe?(chave: string, nProt: string, nSeqEvento: number): Promise<DesfechoEvento>;
}

export const REF = 'doc';
export const TIPO = (d: Doc): 'nfe' | 'mdfe' | 'nfse' =>
  d.startsWith('nf') ? (d === 'nfse' ? 'nfse' : 'nfe') : 'mdfe';

const JUSTIFICATIVA = 'FALHA DE COMUNICACAO COM A SEFAZ AUTORIZADORA';
const CANCELAMENTO = 'CANCELAMENTO DE TESTE SINTETICO';

export interface Certs {
  readonly nfe: CertificadoAberto;
  readonly mdfe: CertificadoAberto;
  readonly nfse: CertificadoAberto;
  readonly der: Readonly<Record<'nfe' | 'mdfe' | 'nfse', Uint8Array>>;
  readonly servidor: CertificadoSintetico;
}

export async function certsDaMatriz(): Promise<Certs> {
  const clock = relogioManual(nfe.EMISSAO);
  const ac = await certificadoSintetico({ relogio: clock, papel: 'ac', diasDeValidade: 3650 });
  const [n, m, s, servidor] = await Promise.all([
    certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: nfe.CNPJ_EMIT, emissor: ac }),
    certificadoSintetico({ relogio: clock, papel: 'titular', cpf: mdfe.CPF_EMIT, emissor: ac }),
    certificadoSintetico({ relogio: clock, papel: 'titular', cnpj: nfse.PRESTADOR, emissor: ac }),
    certificadoSintetico({ relogio: clock, papel: 'servidor', emissor: ac }),
  ]);
  const abrir = (c: CertificadoSintetico): Promise<CertificadoAberto> =>
    abrirCertificado({ pfx: pfxSintetico(c, 'x', { cadeia: [ac] }), senha: 'x' }, { relogio: clock });
  return {
    nfe: await abrir(n),
    mdfe: await abrir(m),
    nfse: await abrir(s),
    der: { nfe: n.der, mdfe: m.der, nfse: s.der },
    servidor,
  };
}

const troca = (r: RespostaTransporte, texto: string): RespostaTransporte => ({
  ...r,
  corpo: new TextEncoder().encode(texto),
  texto: () => texto,
});

const HTML = '<html><body>erro</body></html>';
const PAGINA: RespostaTransporte = {
  status: 500,
  cabecalhos: { 'content-type': 'text/html' },
  corpo: new TextEncoder().encode(HTML),
  tls: { protocolo: undefined, cifra: undefined, retomada: undefined, certificadoLocalCarregado: undefined },
  texto: () => HTML,
};

const recusaDaSefin = (codigo: string): RespostaTransporte => ({
  ...troca(PAGINA, JSON.stringify({ erros: [{ Codigo: codigo, Descricao: 'recusa' }] })),
  status: 400,
  cabecalhos: { 'content-type': 'application/json' },
});

/** Contas da SEFAZ em um mundo: o simulador, o que ele autorizou e como paralisá-lo. */
interface Sefaz {
  readonly transporte: Transporte;
  autorizados(): string[];
  chave(id: string): string;
  cancelada(chave: string): boolean;
  eventos(chave: string): string[];
  parar(sim: boolean): void;
}

function sefazDe(doc: Doc, clock: RelogioManual, certs: Certs): Sefaz {
  if (doc === 'nfse') {
    const sim = criarNfseSim({ relogio: clock, assinador: certs.servidor.assinador, municipios: nfse.MUNICIPIOS });
    return {
      transporte: redirecionarNfseParaSim(transporteSim(sim, { certificadoDoCliente: certs.der.nfse }), URL_BASE_SIM),
      autorizados: () => sim.inspecao.nfses().map((x) => x.idDps),
      chave: (id) => sim.inspecao.nfses().find((x) => x.idDps === id)?.chave ?? id,
      cancelada: (chave) => sim.inspecao.nfse(chave)?.situacao === 'cancelada',
      eventos: (chave) => sim.inspecao.eventos(chave).map((e) => `${e.tpEvento}-${e.nSeqEvento}`),
      parar: () => {},
    };
  }
  const tipo = TIPO(doc);
  const sim = criarSefazSim({
    relogio: clock,
    uf: tipo === 'nfe' ? 'SP' : 'MT',
    ...(tipo === 'nfe'
      ? { cadastro: [{ UF: 'SP', IE: nfe.IE_SP, CNPJ: nfe.CNPJ_EMIT, xNome: 'EMPRESA SINTETICA LTDA' }] }
      : {}),
    ...(doc === 'nfe-recibo' ? { respostaSincrona: 'assincrona' as const, atrasoProcessamentoMs: 1000 } : {}),
  });
  if (doc === 'nfe-auto') sim.definirAtivacaoSvc({ situacao: 'ativa' }, 'SP');
  const der = tipo === 'nfe' ? certs.der.nfe : certs.der.mdfe;
  return {
    transporte: redirecionarParaSim(transporteSim(sim, { certificadoDoCliente: der }), URL_BASE_SIM),
    chave: (id) => id,
    autorizados: () =>
      tipo === 'nfe' ? sim.inspecao.nfes().map((x) => x.chave) : sim.inspecao.mdfes().map((x) => x.chave),
    cancelada: (chave) =>
      (tipo === 'nfe' ? sim.inspecao.eventos(chave) : sim.inspecao.eventosMdfe(chave)).some(
        (e) => e.tpEvento === '110111',
      ),
    eventos: (chave) =>
      (tipo === 'nfe' ? sim.inspecao.eventos(chave) : sim.inspecao.eventosMdfe(chave)).map(
        (e) => `${e.tpEvento}-${Number(e.nSeqEvento)}`,
      ),
    parar: (parada) => {
      sim.definirParalisacao(parada ? '108' : undefined);
      sim.definirParalisacao(parada ? '108' : undefined, 'svc');
      sim.definirParalisacaoMdfe(parada ? '108' : undefined);
    },
  };
}

export function mundo(doc: Doc, certs: Certs): Mundo {
  const clock = relogioManual(doc === 'nfse' ? nfse.EMISSAO : TIPO(doc) === 'mdfe' ? mdfe.EMISSAO : nfe.EMISSAO);
  const sefaz = sefazDe(doc, clock, certs);
  const banco = criarBancoMemoria();
  let ligada = false;
  const atrasadas: PedidoTransporte[] = [];
  const entregar = async (): Promise<void> => {
    for (const p of atrasadas.splice(0)) await sefaz.transporte.enviar(p).catch(() => undefined);
  };
  const perdeu = (): never => {
    throw new ErroDeTempoEsgotado('sem resposta', 1);
  };
  const recusar = async (p: PedidoTransporte, cStat: string): Promise<RespostaTransporte> => {
    if (doc === 'nfse') return recusaDaSefin(cStat);
    sefaz.parar(true);
    const r = await sefaz.transporte.enviar(p);
    sefaz.parar(false);
    return troca(r, r.texto().replaceAll('<cStat>108<', `<cStat>${cStat}<`));
  };
  const enviar = async (p: PedidoTransporte): Promise<RespostaTransporte> => {
    const { signal: _s, ...pedido } = p;
    const falha = m.falhas.shift() ?? 'ok';
    // O atrasado da chamada anterior só chega depois desta.
    const antes = atrasadas.splice(0);
    try {
      switch (falha) {
        case 'ok':
          return await sefaz.transporte.enviar(pedido);
        case 'nao-chegou':
          throw new ErroTransporte('conexao_recusada', 'conexão recusada');
        case 'sem-resposta':
          await sefaz.transporte.enviar(pedido);
          return perdeu();
        case 'atrasada':
          atrasadas.push(pedido);
          return perdeu();
        case 'truncada': {
          const r = await sefaz.transporte.enviar(pedido);
          const t = r.texto();
          return troca(r, t.slice(0, Math.floor(t.length * 0.6)));
        }
        case 'http-503':
          return { ...PAGINA, status: 503 };
        case 'http-403':
          throw new ErroTransporte('certificado_ausente_ou_recusado', 'HTTP 403');
        case 'http-404':
          return { ...PAGINA, status: 404 };
        case 'http-500':
          await sefaz.transporte.enviar(pedido);
          return PAGINA;
        case '108':
          return await recusar(pedido, '108');
        case 'consumo':
          return await recusar(pedido, TIPO(doc) === 'mdfe' ? '678' : '656');
        case '999':
          return await recusar(pedido, '999');
        case 'sem-evento': {
          const r = await sefaz.transporte.enviar(pedido);
          return troca(r, r.texto().replaceAll(/<(procEvento(?:NFe|MDFe))[ >].*<\/\1>/gs, ''));
        }
        case 'evento-atrasado': {
          const r = await sefaz.transporte.enviar(pedido);
          if (doc === 'nfse') return { ...troca(PAGINA, '{}'), status: 404 };
          const semEvento = r.texto().replaceAll(/<(procEvento(?:NFe|MDFe))[ >].*<\/\1>/gs, '');
          return troca(r, semEvento.replace(/<cStat>(?:101|132)</, '<cStat>100<'));
        }
        case '999-depois':
          await sefaz.transporte.enviar(pedido);
          return await recusar(pedido, '999');
        default:
          return await recusar(pedido, falha.slice('recusa '.length));
      }
    } finally {
      for (const x of antes) await sefaz.transporte.enviar(x).catch(() => undefined);
    }
  };

  const comQueda = (s: TransmissaoStore): TransmissaoStore => {
    let caiu = false;
    const embrulha =
      (nome: string, f: (...a: never[]) => Promise<unknown>) =>
      async (...a: never[]): Promise<unknown> => {
        if (caiu) throw new Queda(nome);
        const i = m.operacoes.length;
        m.operacoes.push(nome);
        const cai = m.queda?.em === i ? m.queda.quando : undefined;
        if (cai === 'antes') {
          caiu = true;
          throw new Queda(nome);
        }
        const r = await f(...a);
        if (cai === 'depois') {
          caiu = true;
          throw new Queda(nome);
        }
        return r;
      };
    return Object.fromEntries(
      Object.entries(s).map(([k, f]) => [k, embrulha(k, (f as (...a: never[]) => Promise<unknown>).bind(s))]),
    ) as unknown as TransmissaoStore;
  };

  const m: Mundo = {
    clock,
    banco,
    store: criarMemoriaStore({ relogio: clock, banco }),
    guardados: [],
    avisos: [],
    operacoes: [],
    falhas: [],
    queda: undefined,
    entregarAtrasadas: entregar,
    naSefaz: sefaz.autorizados,
    chave: (d) => (d.tipo === 'autorizado' ? sefaz.chave(d.id) : d.id),
    cancelada: sefaz.cancelada,
    eventos: sefaz.eventos,
    async processo(): Promise<Processo> {
      const store = comQueda(criarMemoriaStore({ relogio: clock, banco }));
      const emLote = (e: EmissorRetomavel) => (): Promise<ResumoRetomada> =>
        retomarPendentes({
          store,
          relogio: clock,
          usarEmissor: (_r, fn) => fn(e),
          aoAlertar: (_r, _u, _n, aviso) => void m.avisos.push(aviso?.motivo ?? 'nenhum'),
        });
      const comum = {
        ambiente: 'homologacao' as const,
        relogio: clock,
        store,
        aoDecidir: (_r: unknown, d: { readonly id: string }): void => {
          m.guardados.push(d.id);
        },
        transporte: (): Transporte => ({
          capacidades: sefaz.transporte.capacidades,
          enviar,
          fechar: async () => {},
        }),
      };
      const esperar = async (ms: number): Promise<void> => {
        clock.avancar(ms);
      };
      if (doc === 'nfse') {
        const e = await criarEmissorNfse({ ...comum, certificado: certs.nfse });
        return {
          emitir: () => e.emitir(REF, nfse.dps()),
          retomar: () => e.retomar(REF),
          retomarPendentes: emLote(e),
          cancelar: (chave) => e.cancelar({ chave, cMotivo: '1', xMotivo: 'Erro na emissão da nota de teste' }),
        };
      }
      if (TIPO(doc) === 'mdfe') {
        const e = await criarEmissorMdfe({ ...comum, certificado: certs.mdfe });
        const dados = doc === 'mdfe-posterior' ? mdfe.carregamentoPosterior() : mdfe.cargaPropria();
        const entrada = doc === 'mdfe-offline' ? { mdfe: dados, montagem: { tpEmis: '2' as const } } : dados;
        return {
          emitir: () => e.emitir(REF, entrada),
          retomar: () => e.retomar(REF),
          retomarPendentes: emLote(e),
          cancelar: (chave, nProt) =>
            e.cancelar({ chave, xJust: CANCELAMENTO, ...(nProt === undefined ? {} : { nProt }) }),
          encerrar: (chave, nProt) => e.encerrar({ chave, nProt, uf: 'SP', cMun: '3550308' }),
          incluirCondutor: (chave, nSeqEvento) =>
            e.incluirCondutor({
              chave,
              nSeqEvento,
              condutor: { xNome: 'CONDUTOR DOIS SINTETICO', CPF: mdfe.CPF_EMIT },
            }),
          incluirDFe: (chave, nProt, nSeqEvento) =>
            e.incluirDFe({
              chave,
              nProt,
              nSeqEvento,
              carregamento: { cMun: '5103403', xMun: 'CUIABA' },
              documentos: [{ cMunDescarga: '5103403', xMunDescarga: 'CUIABA', chNFe: mdfe.chaveDoc(1) }],
            }),
        };
      }
      const auto = doc.endsWith('-auto');
      const e = await criarEmissorNfe({
        ...comum,
        certificado: certs.nfe,
        uf: 'SP',
        cliente: { esperar },
        ...(auto ? { contingencia: { automatica: true, limiteFalhas: 1 } } : {}),
      });
      const dest = {
        CNPJ: nfe.CNPJ_DEST,
        xNome: 'DESTINATARIO SINTETICO LTDA',
        indIEDest: '9' as const,
        endereco: {
          xLgr: 'AVENIDA FICTICIA',
          nro: '1',
          xBairro: 'BAIRRO',
          cMun: '3550308',
          xMun: 'SAO PAULO',
          UF: 'SP' as const,
        },
      };
      const consumidor = {
        modelo: '65' as const,
        itens: [nfe.item()],
        pagamento: { detPag: [{ tPag: '01' as const, vPag: '20.00' }] },
      };
      const nota = (nNF: number): DadosNfe => {
        const base = nfe.nota({
          nNF,
          ...(doc.startsWith('nfce') ? consumidor : { destinatario: dest }),
          ...(doc === 'nfce-offline'
            ? { contingencia: { tpEmis: '9', dhCont: new Date(nfe.EMISSAO), xJust: JUSTIFICATIVA } }
            : {}),
        });
        const { destinatario: _d, ...semDestinatario } = base;
        return base.modelo === '65' ? semDestinatario : base;
      };
      if (auto && !ligada) {
        // Outra nota falha e liga a contingência; o que ela gasta não entra na conta desta.
        const guardadas = m.falhas;
        const { queda } = m;
        m.queda = undefined;
        m.falhas = doc === 'nfe-auto' ? ['nao-chegou', 'nao-chegou'] : ['nao-chegou', 'nao-chegou', 'nao-chegou'];
        await e.emitir('gatilho', nota(900));
        m.falhas = guardadas;
        m.queda = queda;
        m.operacoes.length = 0;
        ligada = true;
      }
      return {
        emitir: () => e.emitir(REF, nota(1)),
        retomar: () => e.retomar(REF),
        retomarPendentes: emLote(e),
        cancelar: (chave, nProt) =>
          e.cancelar({ chave, xJust: CANCELAMENTO, ...(nProt === undefined ? {} : { nProt }) }),
        corrigir: (chave, nSeqEvento) =>
          e.cartaCorrecao({ chave, nSeqEvento, xCorrecao: 'CORRECAO DE TESTE SINTETICO' }),
      };
    },
  };
  return m;
}
