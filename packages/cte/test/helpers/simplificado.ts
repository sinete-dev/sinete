/** CT-e Simplificado sintético: duas prestações de Cuiabá a São Paulo e Campinas, para o mesmo tomador. */
import type { CteSimplificadoMontado, DadosCteSimplificado, MontarCteOpcoes } from '../../src/index.ts';
import { montarCteSimplificado } from '../../src/index.ts';
import { chaveDoc, cte, destinatario, opcoes } from './cte.ts';

export type ExtraSimplificado = { readonly [K in keyof DadosCteSimplificado]?: unknown } & {
  readonly aereo?: unknown;
  readonly aquaviario?: unknown;
};

export const CUIABA_MUN = { cMun: '5103403', xMun: 'CUIABA' };
export const SAO_PAULO_MUN = { cMun: '3550308', xMun: 'SAO PAULO' };
export const CAMPINAS_MUN = { cMun: '3509502', xMun: 'CAMPINAS' };

export function simplificado(extra: ExtraSimplificado = {}): DadosCteSimplificado {
  const { serie, CFOP, natOp, emitente } = cte();
  const outroModal = extra.aereo !== undefined || extra.aquaviario !== undefined;
  return {
    serie,
    nCT: 20,
    CFOP,
    natOp,
    emitente,
    ufInicio: 'MT',
    ufFim: 'SP',
    tomador: { ...destinatario(), papel: 'destinatario', indIEToma: '1' },
    carga: {
      vCarga: '150000.00',
      proPred: 'SOJA EM GRAOS',
      quantidades: [{ cUnid: '01', tpMed: '03', qCarga: '30000' }],
    },
    prestacoes: [
      { inicio: CUIABA_MUN, fim: SAO_PAULO_MUN, vPrest: '4000.00', nfe: [{ chave: chaveDoc(1) }] },
      {
        inicio: CUIABA_MUN,
        fim: CAMPINAS_MUN,
        componentes: [
          { xNome: 'FRETE PESO', vComp: '1000.00' },
          { xNome: 'PEDAGIO', vComp: '50.50' },
        ],
        nfe: [{ chave: chaveDoc(2) }, { chave: chaveDoc(3) }],
      },
    ],
    impostos: { icms: { CST: '00', vBC: '5050.50', pICMS: '12' } },
    ...(outroModal ? {} : { rodoviario: { RNTRC: '12345678' } }),
    ...extra,
  } as DadosCteSimplificado;
}

export async function simplificadoMontado(
  extra: ExtraSimplificado = {},
  o: Partial<MontarCteOpcoes> = {},
): Promise<CteSimplificadoMontado> {
  const r = await montarCteSimplificado(simplificado(extra), opcoes(o));
  if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
  return r.valor;
}
