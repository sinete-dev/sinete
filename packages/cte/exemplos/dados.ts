import type {
  Carga,
  DadosComunsCte,
  Destinatario,
  Documentos,
  EmitenteOs,
  EnderecoEmitente,
  EnderecoParticipante,
  Rodoviario,
} from '@sinete/cte';
import { montarChaveAcesso } from '@sinete/validators';

export const cuiaba: EnderecoEmitente = {
  xLgr: 'AVENIDA FICTICIA',
  nro: '100',
  xBairro: 'CENTRO',
  cMun: '5103403',
  xMun: 'CUIABA',
  UF: 'MT',
};
export const saoPaulo: EnderecoParticipante = { ...cuiaba, cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' };

/** O tipo é o do CT-e OS, que só aceita pessoa jurídica: assim os mesmos dados servem aos dois modelos. */
export const emitente: EmitenteOs = {
  CNPJ: '11222333000181',
  IE: '00130000019',
  xNome: 'TRANSPORTADORA SINTETICA LTDA',
  CRT: '3',
  endereco: cuiaba,
};
export const destinatario: Destinatario = {
  CNPJ: '11444777000161',
  IE: '110042490000',
  xNome: 'INDUSTRIA SINTETICA LTDA',
  endereco: saoPaulo,
};

/** Chave de uma NF-e de exemplo. No seu sistema, ela vem da nota do embarcador. */
export const chaveDaNfe = (numero: number): string =>
  montarChaveAcesso({
    cUF: '51',
    aamm: '2612',
    emitente: '11222333000181',
    mod: '55',
    serie: 1,
    nNF: numero,
    tpEmis: '1',
    cNF: String(10_000_000 + numero),
  });

type Prestacao = DadosComunsCte & { carga: Carga; documentos: Documentos; rodoviario: Rodoviario };

export const dados: Prestacao = {
  serie: 1,
  nCT: 10,
  CFOP: '6352',
  natOp: 'PRESTACAO DE SERVICO DE TRANSPORTE',
  inicio: { cMun: '5103403', xMun: 'CUIABA', UF: 'MT' },
  fim: { cMun: '3550308', xMun: 'SAO PAULO', UF: 'SP' },
  emitente,
  remetente: { CPF: '11144477735', IE: '00130000019', xNome: 'PRODUTOR RURAL SINTETICO', endereco: cuiaba },
  destinatario,
  tomador: { papel: 'destinatario', indIEToma: '1' },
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
  documentos: { nfe: [{ chave: chaveDaNfe(1) }, { chave: chaveDaNfe(2) }] },
  rodoviario: { RNTRC: '12345678' },
};
