/** Entradas sintéticas com todos os campos preenchidos: os três documentos, os seis modais e as finalidades. */
import { relogioFixo } from '@sinete/core';
import type { DadosCte, DadosCteOs, DadosCteSimplificado } from '../../src/index.ts';
import {
  CNPJ_EMIT,
  CNPJ_TERCEIRO,
  CPF_1,
  CPF_2,
  chaveDce,
  chaveDoc,
  cte,
  destinatario,
  EXTERIOR,
  IE_MT,
  opcoes,
  outraPessoa,
  remetente,
  SAO_PAULO,
  subcontratacao,
} from './cte.ts';
import { AEREO, AQUAVIARIO, DUTOVIARIO, FERROVIARIO, FLUXO, MULTIMODAL, vinculado } from './modais.ts';
import { chaveOs, pessoas, valores } from './os.ts';
import { simplificado } from './simplificado.ts';

export type Entrada = DadosCte | DadosCteOs | DadosCteSimplificado;

const RESP_TEC = { CNPJ: CNPJ_TERCEIRO, xContato: 'CONTATO', email: 'contato@example.com', fone: '6530000000' };
const COBRANCA = {
  fatura: { nFat: '1', vOrig: '10.00', vDesc: '1.00', vLiq: '9.00' },
  duplicatas: [{ nDup: '1', dVenc: '2027-01-10', vDup: '9.00' }],
};
const BENEFICIO = { vICMSDeson: '10.00', cBenef: 'MT123456' };
const UNIDADES = {
  infUnidTransp: [
    {
      tpUnidTransp: '1',
      idUnidTransp: 'AAA0A00',
      lacUnidTransp: [{ nLacre: 'L1' }],
      infUnidCarga: [{ tpUnidCarga: '1', idUnidCarga: 'CONT1', lacUnidCarga: [{ nLacre: 'L2' }], qtdRat: '1.00' }],
      qtdRat: '1.00',
    },
  ],
};
const COMPLEMENTO = {
  xCaracAd: 'CARAC',
  xCaracSer: 'SERVICO',
  xEmi: 'FULANO',
  origCalc: 'CUIABA',
  destCalc: 'SAO PAULO',
  xObs: 'OBS',
  obsCont: [{ xCampo: 'Campo', xTexto: 'Texto' }],
  obsFisco: [{ xCampo: 'Campo', xTexto: 'Texto' }],
};
const completa = (p: object): object => ({ ...p, fone: '6530000000', email: 'a@example.com' });
const endereco = { ...SAO_PAULO, xCpl: 'SALA 1', CEP: '01000000', cPais: '1058', xPais: 'BRASIL' };

function complementar(): DadosCte {
  const { carga: _c, documentos: _d, rodoviario: _r, ...comuns } = cte();
  return { ...comuns, complementados: [chaveDoc(5, '57', { emitente: CNPJ_EMIT })], modal: 'rodoviario' } as DadosCte;
}

export const ENTRADAS: Readonly<Record<string, Entrada>> = {
  rodoviario: cte({
    envio: cte().inicio,
    cCT: '12345678',
    tpImp: '1',
    tpServ: '0',
    retira: true,
    xDetRetira: 'FILIAL',
    emitente: {
      ...cte().emitente,
      IEST: IE_MT,
      xFant: 'FANTASIA',
      endereco: { ...cte().emitente.endereco, xCpl: 'SALA', CEP: '78000000', fone: '6530000000' },
    },
    remetente: completa(remetente({ CPF: CPF_2, xFant: 'FANTASIA' })) as never,
    destinatario: completa(destinatario({ endereco })) as never,
    expedidor: completa(outraPessoa({ endereco })) as never,
    recebedor: completa(outraPessoa({ endereco })) as never,
    complemento: {
      ...COMPLEMENTO,
      entrega: {
        data: { tpPer: '4', dIni: '2026-12-24', dFim: '2026-12-26' },
        hora: { tpHor: '4', hIni: '08:00:00', hFim: '18:00:00' },
      },
    },
    documentos: { nfe: [{ chave: chaveDoc(1), PIN: '12', dPrev: '2026-12-26', ...(UNIDADES as object) }] },
    impostos: {
      icms: { CST: '20', pRedBC: '10.00', vBC: '100.00', pICMS: '12.00', vICMS: '12.00', ...BENEFICIO },
      icmsUfFim: {
        vBCUFFim: '100.00',
        pFCPUFFim: '2.00',
        pICMSUFFim: '18.00',
        pICMSInter: '12.00',
        vFCPUFFim: '2.00',
        vICMSUFFim: '6.00',
        vICMSUFIni: '0.00',
      },
      vTotTrib: '10.00',
      infAdFisco: 'FISCO',
    },
    carga: {
      vCarga: '1000.00',
      proPred: 'SOJA',
      xOutCat: 'GRANEL',
      quantidades: [
        { cUnid: '01', tpMed: 'PESO BRUTO', qCarga: '1.0000' },
        { cUnid: '03', tpMed: 'CAIXAS', qCarga: '12.0000' },
        { cUnid: '00', tpMed: 'CUBADO', qCarga: '7.0000' },
      ],
      vCargaAverb: '900.00',
    },
    rodoviario: {
      RNTRC: '12345678',
      ordensDeColeta: [
        {
          serie: '1',
          nOcc: '10',
          dEmi: '2026-12-22',
          emitente: { CNPJ: CNPJ_TERCEIRO, cInt: 'I1', IE: IE_MT, UF: 'MT', fone: '6530000000' },
        },
      ],
    },
    veiculosNovos: [
      { chassi: '9BWZZZ377VT004251', cCor: 'PRT', xCor: 'PRETO', cMod: '123456', vUnit: '9.00', vFrete: '1.00' },
    ],
    cobranca: COBRANCA,
    autXML: [{ CPF: CPF_1 }],
    respTec: RESP_TEC,
  }),
  'data e hora de entrega certas': cte({
    complemento: {
      entrega: { data: { tpPer: '1', dProg: '2026-12-24' }, hora: { tpHor: '1', hProg: '08:00:00' } },
    },
    documentos: {
      nf: [
        {
          nRoma: '1',
          nPed: '2',
          mod: '01',
          serie: '1',
          nDoc: '10',
          dEmi: '2026-12-20',
          vBC: '1.00',
          vICMS: '1.00',
          vBCST: '0.00',
          vST: '0.00',
          vProd: '1.00',
          vNF: '1.00',
          nCFOP: '5102',
          nPeso: '1.000',
          PIN: '12',
          dPrev: '2026-12-26',
          infUnidCarga: UNIDADES.infUnidTransp[0]?.infUnidCarga as never,
        },
      ],
    },
    impostos: {
      icms: { CST: '60', vBCSTRet: '1.00', pICMSSTRet: '12.00', vICMSSTRet: '0.12', vCred: '0.10', ...BENEFICIO },
    },
  }),
  'outros documentos, e o tomador do exterior': cte({
    tomador: {
      indIEToma: '9',
      outro: {
        exterior: true,
        xNome: 'BUYER',
        xFant: 'BUYER',
        fone: '123456789',
        email: 'b@example.com',
        endereco: EXTERIOR,
      },
    } as never,
    documentos: {
      outros: [
        { tpDoc: '99', descOutros: 'RECIBO', nDoc: '1', dEmi: '2026-12-20', vDocFisc: '1.00', dPrev: '2026-12-26' },
      ],
    },
    impostos: { icms: { CST: '90', outraUF: true, pRedBC: '1.00', vBC: '1.00', pICMS: '12.00', vICMS: '0.12' } },
  }),
  'dc-e': cte({
    documentos: { dce: [{ chave: chaveDce(7) }, { chave: chaveDce(8, { emitente: CPF_1, serie: 920 }) }] },
  }),
  'documentos anteriores': subcontratacao({
    transportesAnteriores: [
      {
        CNPJ: CNPJ_TERCEIRO,
        IE: IE_MT,
        UF: 'MT',
        xNome: 'ANTERIOR',
        papel: [{ tpDoc: '08', serie: '1', subser: '1', nDoc: '10', dEmi: '2026-12-20' }],
      },
    ],
  }),
  aereo: cte({
    rodoviario: undefined,
    aereo: AEREO,
    complemento: { fluxo: { ...FLUXO.complemento.fluxo, xRota: 'ROTA 7' } },
  } as never),
  aquaviario: cte({ rodoviario: undefined, aquaviario: AQUAVIARIO } as never),
  conteineres: vinculado({
    rodoviario: undefined,
    aquaviario: {
      ...AQUAVIARIO,
      conteineres: [{ nCont: 'C1', lacres: ['L1'], nf: [{ serie: '1', nDoc: '1', unidRat: '1.00' }] }],
    },
  } as never),
  ferroviario: cte({ rodoviario: undefined, ferroviario: FERROVIARIO } as never),
  dutoviario: cte({ rodoviario: undefined, dutoviario: DUTOVIARIO } as never),
  multimodal: cte({ rodoviario: undefined, multimodal: MULTIMODAL } as never),
  'ibs, cbs e pagamento antecipado': cte({
    emitente: { ...cte().emitente, CRT: '3' },
    impostos: { icms: { vICMSPrevisto: '0' }, ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '1000.00' } },
    pagamentoAntecipado: { tpPagAnt: '1' },
  }),
  'prestação já paga': cte({
    pagamentoAntecipado: { tpPagAnt: '3', chaves: [chaveDoc(5, '57', { emitente: CNPJ_EMIT })] },
  }),
  'multa e juros': cte({
    multaJuros: { chave: chaveDoc(5, '57', { emitente: CNPJ_EMIT }) },
    impostos: { icms: { CST: '41' } },
  }),
  'simples nacional': cte({
    emitente: { ...cte().emitente, CRT: '1' },
    impostos: {
      icms: { CST: '90', indSN: true },
      ibsCbs: {
        CST: '000',
        cClassTrib: '000001',
        gTribSN: { gIBSSN: { pIBSSN: '1.5' }, gCBSSN: { pCBSSN: '0.123', vCBSSN: '5.23' } },
      },
    },
  }),
  complementar: complementar(),
  vinculado: vinculado(),
  substituicao: cte({ substituicao: { chave: chaveDoc(5, '57', { emitente: CNPJ_EMIT }), alteraTomador: true } }),
  'icms com vários quadros, e valor líquido': cte({
    prestacao: { ...cte().prestacao, vTPrestLiq: '3999.00' },
    impostos: {
      icms: { CST: '90', pRedBC: '10.00', vBC: '100.00', pICMS: '12.00', vICMS: '12.00', vCred: '1.00', ...BENEFICIO },
    },
  }),
  'ibs e cbs com alíquota reduzida': cte({
    emitente: { ...cte().emitente, CRT: '3' },
    impostos: { icms: { CST: '41' }, ibsCbs: { CST: '200', cClassTrib: '200001', vBC: '1000.00' } },
  }),
  'doação com estorno de crédito': cte({
    emitente: { ...cte().emitente, CRT: '3' },
    impostos: {
      icms: { CST: '41' },
      ibsCbs: {
        CST: '410',
        cClassTrib: '410026',
        indDoacao: '1',
        gEstornoCred: { vIBSEstCred: '1.23', vCBSEstCred: '2.57' },
      },
    },
  }),
  offline: cte({
    contingencia: { tpEmis: '2', dhCont: opcoes().tempo.emissao.agora(), xJust: 'Sem acesso a internet' },
  }),
  'simplificado com IBS, CBS e valor líquido': simplificado({
    emitente: { ...simplificado().emitente, CRT: '3' },
    prestacoes: simplificado().prestacoes.map((p) => ({
      ...p,
      vPrestLiq: '900.00',
      ibsCbs: { CST: '000', cClassTrib: '000001', vBC: '800.00' },
    })),
  }),
  simplificado: simplificado({
    complemento: { ...COMPLEMENTO, xEmi: undefined, origCalc: undefined, destCalc: undefined, ...FLUXO.complemento },
    tomador: { ...completa(destinatario({ endereco })), papel: 'destinatario', indIEToma: '1' },
    cobranca: COBRANCA,
    respTec: RESP_TEC,
  }),
  'os de pessoas': pessoas({
    complemento: { ...COMPLEMENTO, origCalc: undefined, destCalc: undefined },
    tomador: { ...completa(destinatario({ endereco })), xFant: 'FANTASIA', indIEToma: '1' },
    documentos: [{ nDoc: '1', serie: '1', subserie: '1', dEmi: '2026-12-20', vDoc: '1.00' }],
    seguros: [{ respSeg: '4', xSeg: 'SEGURADORA', nApol: '1' }],
    rodoviario: {
      TAF: '123456789012',
      veiculo: {
        placa: 'AAA0A00',
        RENAVAM: '123456789',
        UF: 'MT',
        proprietario: { CNPJ: CNPJ_TERCEIRO, TAF: '123456789012', xNome: 'DONO', IE: IE_MT, UF: 'MT', tpProp: '1' },
      },
      fretamento: { tpFretamento: '2' },
    },
    cobranca: COBRANCA,
    respTec: RESP_TEC,
  }),
  'os de valores': valores(),
  'os com tributos federais, dentro do estado': pessoas({
    fim: pessoas().inicio,
    percurso: [],
    prestacao: { ...pessoas().prestacao, vTPrestLiq: '99.00' },
    impostos: {
      ...pessoas().impostos,
      federais: { vPIS: '1.11', vCOFINS: '2.22', vIR: '3.33', vINSS: '4.44', vCSLL: '5.55' },
    },
    rodoviario: {
      NroRegEstadual: '1234567890123456789012345',
      fretamento: { tpFretamento: '1', dhViagem: relogioFixo('2026-12-24T08:00:00-04:00').agora() },
    },
  }),
  'os de pessoas com BP-e': pessoas({ documentos: [{ chave: chaveOs(1, '63') }] }),
};
