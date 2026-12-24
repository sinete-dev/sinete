/**
 * Avisos do Imposto Seletivo (NT 2026.013 v1.00). O sinete ainda não calcula o IS nem escolhe o código dele: avisa quando
 * falta o grupo que a SEFAZ vai exigir e quando o valor informado não fecha com a base e a alíquota, que a SEFAZ não
 * confere (a NT retirou a UB11-10).
 */
import { lerChaveAcesso } from '@sinete/validators';
import seletivo from '../data/imposto-seletivo.json' with { type: 'json' };
import { Decimal, dec } from '../decimal.ts';
import type { DadosNfe, DfeReferenciado, Item } from '../model.ts';
import type { AvisoNfe } from './build.ts';
import { digits } from './values.ts';

export interface ContextoDoSeletivo {
  readonly nfce: boolean;
  readonly finNFe: string;
  readonly ambiente: string;
  /** Dia do `dhEmi`: é por ele que a regra lê a tabela de NCM. */
  readonly dia: string;
}

const dataBr = (d: string): string => d.split('-').reverse().join('/');

/** A nota referenciada é anterior ao leiaute do IS: a que a completa ou devolve sai sem o grupo (exceção 5). */
function origemSemSeletivo(chave: string): boolean {
  const r = lerChaveAcesso(chave.replace(/\s/g, ''));
  // A sigilosa traz o cNF zerado, que a leitura comum recusa: o ano e o mês estão na mesma posição.
  const aamm = r.ok ? r.valor.chave.slice(2, 6) : chave.replace(/\D/g, '').slice(2, 6);
  return aamm.length === 4 && aamm < seletivo.comOrigem.origemAntesDe;
}

/**
 * NCM da tabela sem o grupo `IS` na NF-e modelo 55 (UB01-30, rejeição 1013), com as exceções que o documento mostra. O
 * produtor rural é dispensado pelo cadastro (exceção 2): aqui só o que emite com CPF é reconhecido.
 */
export function avisoFaltaSeletivo(input: DadosNfe, contexto: ContextoDoSeletivo): AvisoNfe[] {
  const { nfce, finNFe, dia } = contexto;
  const ambiente = contexto.ambiente === 'producao' ? 'producao' : 'homologacao';
  if (nfce || dia < seletivo.avisoDesde[ambiente]) return [];
  const { CRT, CPF } = input.emitente;
  if (CRT === '4' || CPF !== undefined) return [];
  const { tpNFCredito = '', tpNFDebito = '' } = input;
  const { semGrupo, comOrigem } = seletivo;
  const tipo = (t: { readonly tpNFCredito: readonly string[]; readonly tpNFDebito: readonly string[] }): boolean =>
    (finNFe === '5' && t.tpNFCredito.includes(tpNFCredito)) || (finNFe === '6' && t.tpNFDebito.includes(tpNFDebito));
  if (tipo(semGrupo)) return [];
  const segueOrigem = comOrigem.finNFe.includes(finNFe) || tipo(comOrigem);
  const doCabecalho = (input.referenciadas ?? []).flatMap((r) =>
    'refNFe' in r ? [r.refNFe] : 'refNFeSig' in r ? [r.refNFeSig] : [],
  );
  if (segueOrigem && doCabecalho.some(origemSemSeletivo)) return [];
  const sujeitos = new Set(
    seletivo.ncm.filter((l) => dia >= l.inicio && (l.fim === null || dia <= l.fim)).flatMap((l) => l.codigos),
  );
  const falta = (it: Item): boolean => {
    if (it.impostos.is !== undefined || !sujeitos.has(digits(it.produto.NCM))) return false;
    if (input.tpNF === '0' && it.produto.CFOP.startsWith('3')) return false;
    const refs = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
    return !(segueOrigem && refs.some((r) => origemSemSeletivo(r.chaveAcesso)));
  };
  const itens = input.itens.flatMap((it, n) => (falta(it) ? [n + 1] : []));
  if (itens.length === 0) return [];
  const exigido = seletivo.exigidoDesde[ambiente];
  return [
    {
      code: 'is_exigido',
      mensagem: `NCM sujeito ao Imposto Seletivo sem o grupo IS: ${dia >= exigido ? 'desde' : 'a partir de'} ${dataBr(exigido)} a SEFAZ recusa a NF-e, também na revenda (UB01-30, rejeição 1013). Informe impostos.is; quem revende bem já tributado usa CSTIS 410 e cClassTribIS 410003, sem valores`,
      itens,
    },
  ];
}

/**
 * `vIS` que não fecha com `vBCIS` × `pIS` mais `qTrib` × `adRemIS`, com a tolerância de um centavo. A complementar e a de
 * ajuste ficam fora, como nos outros tributos: o valor delas completa o de outra nota.
 */
export function avisosDoValorSeletivo(
  itens: readonly { readonly nItem: number; readonly IS: unknown }[],
  finNFe: string,
): AvisoNfe[] {
  if (finNFe === '2' || finNFe === '3') return [];
  return itens.flatMap(({ nItem, IS }) => {
    const is = IS as Item['impostos']['is'];
    if (is?.vIS === undefined || is.vBCIS === undefined || is.pIS === undefined) return [];
    if (is.adRemIS !== undefined && !dec(is.adRemIS).isZero() && is.qTrib === undefined)
      return [
        {
          code: 'is_valor_divergente' as const,
          mensagem: `alíquota por unidade (adRemIS ${is.adRemIS}) sem a quantidade: informe uTrib e qTrib, e confira se o vIS ${is.vIS} já traz essa parcela`,
          itens: [nItem],
        },
      ];
    const porUnidade =
      is.adRemIS === undefined || is.qTrib === undefined ? Decimal.ZERO : dec(is.qTrib).times(is.adRemIS);
    const calculado = dec(is.vBCIS).percent(is.pIS).plus(porUnidade).round(2, 'HALF_UP');
    const diferenca = dec(is.vIS).minus(calculado);
    // Com redução ou suspensão, o leiaute atual não traz a alíquota efetiva: só o valor acima da conta cheia é erro certo.
    const confere = is.CSTIS === '000' ? !diferenca.abs().gt('0.01') : !diferenca.gt('0.01');
    if (confere) return [];
    return [
      {
        code: 'is_valor_divergente' as const,
        mensagem: `vIS ${is.vIS} não fecha com a base e a alíquota informadas: a conta dá ${calculado.toFixed(2)}. A SEFAZ não confere esse valor, e a nota errada é autorizada`,
        itens: [nItem],
      },
    ];
  });
}
