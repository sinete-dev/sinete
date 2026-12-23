/** CT-e OS sintético, de cada tipo de serviço: pessoas de Cuiabá a São Paulo, valores e excesso de bagagem. */
import { montarChaveAcesso } from '@sinete/validators';
import type { CteOsMontado, DadosCteOs, EmitenteOs, MontarCteOpcoes } from '../../src/index.ts';
import { montarCteOs } from '../../src/index.ts';
import { CNPJ_EMIT, cte, destinatario, opcoes } from './cte.ts';
import { CUIABA_MUN, SAO_PAULO_MUN } from './simplificado.ts';

export type ExtraOs = { readonly [K in string]?: unknown };

/** Chave sintética de um documento de MT, com os modelos que o `chaveDoc` não faz. */
export function chaveOs(
  n: number,
  mod: '63' | '64' | '67' = '67',
  extra: { readonly aamm?: string; readonly emitente?: string } = {},
): string {
  return montarChaveAcesso({
    cUF: '51',
    aamm: extra.aamm ?? '2612',
    emitente: extra.emitente ?? CNPJ_EMIT,
    mod,
    serie: 1,
    nNF: n,
    tpEmis: '1',
    cNF: String(10_000_000 + n),
  });
}

const INICIO = { ...CUIABA_MUN, UF: 'MT' };
const FIM = { ...SAO_PAULO_MUN, UF: 'SP' };

export function comuns(): Record<string, unknown> {
  const { serie, natOp } = cte();
  return {
    serie,
    nCT: 30,
    CFOP: '6357',
    natOp,
    emitente: cte().emitente as EmitenteOs,
    tomador: { ...destinatario(), indIEToma: '1' },
    inicio: INICIO,
    fim: FIM,
    prestacao: { vTPrest: '3000.00' },
    impostos: { icms: { CST: '00', vBC: '3000.00', pICMS: '12' }, federais: { vINSS: '330.00' } },
  };
}

/** Fretamento contínuo de pessoas. */
export const pessoas = (extra: ExtraOs = {}): DadosCteOs =>
  ({
    ...comuns(),
    tpServ: '6',
    percurso: ['MS'],
    servico: { xDescServ: 'FRETAMENTO CONTINUO', qCarga: '40' },
    rodoviario: { TAF: '123456789012', veiculo: { placa: 'AAA0A00', UF: 'MT' }, fretamento: { tpFretamento: '2' } },
    ...extra,
  }) as unknown as DadosCteOs;

export const valores = (extra: ExtraOs = {}): DadosCteOs =>
  ({
    ...comuns(),
    tpServ: '7',
    servico: { xDescServ: 'TRANSPORTE DE VALORES', qCarga: '3' },
    gtve: [
      {
        chave: chaveOs(1, '64'),
        componentes: [
          { tpComp: '1', vComp: '2000.00' },
          { tpComp: '6', vComp: '1000.00', xComp: 'AGENDAMENTO' },
        ],
      },
    ],
    ...extra,
  }) as unknown as DadosCteOs;

export const bagagem = (extra: ExtraOs = {}): DadosCteOs =>
  ({
    ...comuns(),
    tpServ: '8',
    tomador: undefined,
    servico: { xDescServ: 'EXCESSO DE BAGAGEM', qCarga: '2' },
    documentos: [{ chave: chaveOs(1, '63') }],
    rodoviario: { TAF: '123456789012' },
    ...extra,
  }) as unknown as DadosCteOs;

export async function osMontado(
  dados: DadosCteOs = pessoas(),
  o: Partial<MontarCteOpcoes> = {},
  em?: string,
): Promise<CteOsMontado> {
  const r = await montarCteOs(dados, opcoes(o, em));
  if (!r.ok) throw new Error(r.ocorrencias.map((i) => `${i.caminho}: ${i.mensagem}`).join('\n'));
  return r.valor;
}
