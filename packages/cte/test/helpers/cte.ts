/**
 * CT-e sintéticos para os testes. Documentos são exemplos públicos de dígito verificador válido (CNPJ
 * 11.222.333/0001-81 e 11.444.777/0001-61, CPF 111.444.777-35 e 529.982.247-25); nomes, endereços e chaves são
 * inventados.
 */
import { contextoDeTempo, relogioFixo } from '@sinete/core';
import { completarIe, montarChaveAcesso } from '@sinete/validators';
import { prestador } from '../../../mdfe/test/helpers/mdfe.ts';
import type {
  DadosCte,
  DadosCteNormal,
  DadosDaPrestacaoCte,
  Destinatario,
  EnderecoParticipante,
  GruposDeModal,
  MontarCteOpcoes,
  Participante,
  Remetente,
} from '../../src/index.ts';

export const CNPJ_EMIT = '11222333000181';
export const CNPJ_TERCEIRO = '11444777000161';
export const CPF_1 = '11144477735';
export const CPF_2 = '52998224725';
export const IE_MT = '00130000019';
export const IE_SP: string = completarIe('110042490000', 'SP');

/** Emissão em 23/12/2026, com o PL da NT 2026.005 já em produção. */
export const EMISSAO = '2026-12-23T10:00:00-04:00';

export function opcoes(extra: Partial<MontarCteOpcoes> = {}, em: string = EMISSAO): MontarCteOpcoes {
  let semente = 4242;
  return {
    ambiente: 'homologacao',
    tempo: contextoDeTempo({ emissao: relogioFixo(em) }),
    aleatorio: (b: Uint8Array): Uint8Array => {
      for (let i = 0; i < b.length; i++) {
        semente = (semente * 1103515245 + 12345) % 2 ** 31;
        b[i] = semente & 0xff;
      }
      return b;
    },
    ...extra,
  };
}

/** Chave sintética de DC-e: no lugar do código numérico, o tipo do emitente, o site do autorizador e 6 posições. */
export function chaveDce(
  n: number,
  extra: { aamm?: string; emitente?: string; serie?: number; tpEmis?: string; tpEmit?: string } = {},
): string {
  return montarChaveAcesso({
    cUF: '51',
    aamm: extra.aamm ?? '2612',
    emitente: extra.emitente ?? CNPJ_EMIT,
    mod: '99',
    serie: extra.serie ?? 1,
    nNF: n,
    tpEmis: extra.tpEmis ?? '1',
    cNF: `${extra.tpEmit ?? '2'}0${100_000 + n}`,
  });
}

/** Chave sintética emitida em MT pelo CNPJ de teste. */
export function chaveDoc(
  n: number,
  mod: '55' | '57' = '55',
  extra: { aamm?: string; emitente?: string; serie?: number; tpEmis?: string } = {},
): string {
  return montarChaveAcesso({
    cUF: '51',
    aamm: extra.aamm ?? '2612',
    emitente: extra.emitente ?? CNPJ_EMIT,
    mod,
    serie: extra.serie ?? 1,
    nNF: n,
    tpEmis: extra.tpEmis ?? '1',
    cNF: (10_000_000 + n) % 100_000_000,
  });
}

/** O endereço é o da fixture do MDF-e, a mesma dos testes daquele pacote. */
export const CUIABA: EnderecoParticipante = prestador().emitente.endereco;
export const SAO_PAULO: EnderecoParticipante = { ...CUIABA, cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' };
export const EXTERIOR: EnderecoParticipante = {
  ...CUIABA,
  cMun: '9999999',
  xMun: 'EXTERIOR',
  UF: 'EX',
  cPais: '1600',
  xPais: 'CHINA',
};

export const remetente = (extra: Partial<Remetente> = {}): Remetente =>
  ({ CPF: CPF_1, IE: IE_MT, xNome: 'PRODUTOR RURAL SINTETICO', endereco: CUIABA, ...extra }) as Remetente;
export const destinatario = (extra: Partial<Destinatario> = {}): Destinatario =>
  ({
    CNPJ: CNPJ_TERCEIRO,
    IE: IE_SP,
    xNome: 'INDUSTRIA SINTETICA LTDA',
    endereco: SAO_PAULO,
    ...extra,
  }) as Destinatario;
export const outraPessoa = (extra: Partial<Participante> = {}): Participante =>
  ({ CPF: CPF_2, xNome: 'PESSOA SINTETICA', endereco: CUIABA, ...extra }) as Participante;

/** O que muda no CT-e de teste. O grupo de outro modal toma o lugar do rodoviário. */
export type ExtraCte = Partial<DadosDaPrestacaoCte & GruposDeModal>;
const MODAIS = ['rodoviario', 'aereo', 'aquaviario', 'ferroviario', 'dutoviario', 'multimodal'] as const;

/** Transportador do regime normal levando soja de Cuiabá a São Paulo, com o destinatário como tomador. */
export function cte(extra: ExtraCte = {}): DadosCteNormal {
  const outroModal = MODAIS.some((m) => extra[m] !== undefined);
  return {
    serie: 1,
    nCT: 10,
    CFOP: '6352',
    natOp: 'PRESTACAO DE SERVICO DE TRANSPORTE',
    inicio: { cMun: '5103403', xMun: 'CUIABA', UF: 'MT' },
    fim: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
    tomador: { papel: 'destinatario', indIEToma: '1' },
    emitente: {
      CNPJ: CNPJ_EMIT,
      IE: IE_MT,
      xNome: 'TRANSPORTADORA SINTETICA LTDA',
      CRT: '3',
      endereco: { ...CUIABA, UF: 'MT' },
    },
    remetente: remetente(),
    destinatario: destinatario(),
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
    documentos: { nfe: [{ chave: chaveDoc(1) }, { chave: chaveDoc(2) }] },
    ...(outroModal ? {} : { rodoviario: { RNTRC: '12345678' } }),
    ...extra,
  } as DadosCteNormal;
}

/** Subcontratação: o tomador é a transportadora que contratou, com o CT-e dela. */
export function subcontratacao(extra: ExtraCte = {}): DadosCteNormal {
  return cte({
    tpServ: '1',
    emitente: { ...cte().emitente, CNPJ: CNPJ_TERCEIRO } as DadosCte['emitente'],
    destinatario: destinatario({ CNPJ: undefined, CPF: CPF_2 } as never),
    tomador: {
      indIEToma: '1',
      outro: outraPessoa({ CPF: undefined, CNPJ: CNPJ_EMIT, IE: IE_MT, xNome: 'TRANSPORTADORA CONTRATANTE' } as never),
    },
    transportesAnteriores: [{ CNPJ: CNPJ_EMIT, xNome: 'TRANSPORTADORA CONTRATANTE', cte: [chaveDoc(5, '57')] }],
    ...extra,
  });
}
