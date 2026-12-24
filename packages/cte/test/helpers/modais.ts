/** Um grupo sintético de cada modal, e o CT-e vinculado a multimodal. */
import type { Aereo, Aquaviario, DadosCteNormal, Dutoviario, Ferroviario, Multimodal } from '../../src/index.ts';
import type { ExtraCte } from './cte.ts';
import { CNPJ_TERCEIRO, CPF_1, CUIABA, chaveDoc, cte, IE_MT, outraPessoa } from './cte.ts';

export const AEREO: Aereo = {
  nMinu: '123456789',
  nOCA: '95712345675',
  dPrevAereo: '2026-12-24',
  xDime: '0100X0080X0060',
  cInfManu: ['03', '06'],
  tarifa: { CL: 'G', cTar: '100', vTar: '12.5' },
  perigosos: [{ nONU: '1845', qTotEmb: '4', qTotProd: '20', uniAP: '1' }],
};
export const FLUXO = { complemento: { fluxo: { xOrig: 'CGB', passagens: ['BSB'], xDest: 'GRU' } } } as const;
export const AQUAVIARIO: Aquaviario = {
  vPrest: '4000',
  vAFRMM: '320.00',
  xNavio: 'NAVIO SINTETICO',
  balsas: ['BALSA 1', 'BALSA 2'],
  nViag: '12',
  direc: 'S',
  irin: 'PPAB',
  tpNav: '1',
};
export const FERROVIARIO: Ferroviario = {
  tpTraf: '1',
  trafegoMutuo: {
    respFat: '2',
    ferrEmi: '2',
    vFrete: '1500.00',
    chCTeFerroOrigem: chaveDoc(5, '57', { emitente: CNPJ_TERCEIRO }),
    ferrovias: [
      {
        CNPJ: CNPJ_TERCEIRO,
        cInt: 'F1',
        IE: IE_MT,
        xNome: 'FERROVIA SINTETICA',
        endereco: { ...CUIABA, CEP: '78000-000' },
      },
      { CNPJ: '00000000000000', xNome: 'FERROVIA SEM CNPJ', endereco: { ...CUIABA, CEP: '78000000' } },
    ],
  },
  fluxo: 'CONTRATO1',
};
export const DUTOVIARIO: Dutoviario = {
  vTar: '0.123456',
  dIni: '2026-12-01',
  dFim: '2026-12-31',
  dRefPgto: '2027-01-10',
  classDuto: '1',
  tpContratacao: '0',
  codPontoEntrada: 'PE-01',
  codPontoSaida: 'PS-01',
  nContrato: 'CT-99',
};
export const MULTIMODAL: Multimodal = {
  COTM: 'COTM-001',
  indNegociavel: '0',
  seguro: { xSeg: 'SEGURADORA SINTETICA', CNPJ: CNPJ_TERCEIRO, nApol: '10', nAver: '20' },
};

/** Vinculado a multimodal ou redespacho intermediário: sem remetente, destinatário nem documentos. */
export function entrePontos(tpServ: '3' | '4', extra: ExtraCte = {}): DadosCteNormal {
  const {
    remetente: _r,
    destinatario: _d,
    documentos: _n,
    ...resto
  } = cte({
    tpServ,
    expedidor: outraPessoa(),
    recebedor: outraPessoa({ CPF: CPF_1 } as never),
    tomador: {
      indIEToma: '1',
      outro: outraPessoa({ CPF: undefined, CNPJ: CNPJ_TERCEIRO, IE: IE_MT, xNome: 'OPERADOR MULTIMODAL' } as never),
    },
    ...extra,
  });
  return resto as DadosCteNormal;
}
export const OTM: string = chaveDoc(8, '57', { emitente: CNPJ_TERCEIRO });
export const vinculado = (extra: ExtraCte = {}): DadosCteNormal => entrePontos('4', { multimodais: [OTM], ...extra });
