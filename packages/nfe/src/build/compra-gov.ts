/**
 * Compra governamental, previsão de entrega e áreas da Suframa (NT 2025.002 v1.61, grupos B10a, BB05, C22, I05k e VC03): o
 * que a SEFAZ recusa só com o documento e a chave (ADR 0012).
 */

import { lerChaveAcesso } from '@sinete/validators';
import suframa from '../data/suframa.json' with { type: 'json' };
import type { Issues } from '../issues.ts';
import type { DadosNfe, DfeReferenciado } from '../model.ts';
import { emitenteDaChave, raiz, soAlfanumerico } from './chaves.ts';

/** Rejeição de cada defeito da chave em `refDFeAnt` (BB05-60 a BB05-130 e BB05-160). Os outros caem na da chave inválida. */
const REJEICAO_DA_CHAVE: Readonly<Record<string, string>> = {
  chave_tamanho_invalido: 'BB05-60, rejeição 1203',
  chave_dv_invalido: 'BB05-70, rejeição 1204',
  chave_uf_invalida: 'BB05-80, rejeição 1205',
  chave_ano_invalido: 'BB05-90, rejeição 1206',
  chave_mes_invalido: 'BB05-100, rejeição 1207',
  chave_emitente_invalido: 'BB05-110, rejeição 1208',
  chave_numero_invalido: 'BB05-130, rejeição 1210',
  chave_tpemis_invalido: 'BB05-160, rejeição 1213',
};

function compraGovernamental(input: DadosNfe, issues: Issues): void {
  const g = input.gCompraGov;
  if (g === undefined) return;
  const p = 'gCompraGov.refDFeAnt';
  const refs = g.refDFeAnt ?? [];
  const exige = g.tpOperGov === '2' || g.tpOperGov === '3';
  if (!exige && refs.length > 0)
    issues.add(
      p,
      'grupo_vedado',
      `tpOperGov ${g.tpOperGov} é a primeira nota da operação e não referencia a anterior (${g.tpOperGov === '1' ? 'BB05-10, rejeição 1195' : 'BB05-50, rejeição 1199'})`,
    );
  if (exige && refs.length === 0)
    issues.add(
      p,
      'campo_obrigatorio',
      `tpOperGov ${g.tpOperGov} referencia a nota anterior da operação (${g.tpOperGov === '2' ? 'BB05-20, rejeição 1196' : 'BB05-40, rejeição 1198'})`,
    );
  if (g.tpOperGov === '2' && refs.length > 1)
    issues.add(
      p,
      'combinacao_invalida',
      'o recebimento do pagamento referencia uma nota de fornecimento só (BB05-30, rejeição 1197)',
    );
  const emitente = raiz(input.emitente.CNPJ ?? input.emitente.CPF ?? '');
  const vistas = new Set<string>();
  refs.forEach((ref, n) => {
    const caminho = `${p}[${n}]`;
    const r = lerChaveAcesso(ref, { caminho });
    if (!r.ok) {
      const regra = REJEICAO_DA_CHAVE[r.erro.code];
      issues.add(caminho, 'chave_invalida', regra === undefined ? r.erro.mensagem : `${r.erro.mensagem} (${regra})`);
      return;
    }
    if (r.valor.mod !== '55')
      issues.add(
        caminho,
        'combinacao_invalida',
        `a nota anterior é modelo 55, e a chave é do ${r.valor.mod} (BB05-120, rejeição 1209)`,
      );
    const chave = soAlfanumerico(ref);
    if (vistas.has(chave))
      issues.add(caminho, 'combinacao_invalida', 'nota anterior repetida (BB05-140, rejeição 1211)');
    vistas.add(chave);
    const anterior = emitenteDaChave(ref);
    if (anterior !== undefined && anterior !== emitente)
      issues.add(
        caminho,
        'combinacao_invalida',
        'a nota anterior é do mesmo CNPJ base ou CPF do emitente desta (BB05-180, rejeição 1215)',
      );
  });
}

/** O mesmo dia, três meses depois. O dia que não existe no mês passa para o seguinte, a leitura que recusa menos. */
function tresMesesDepois(dia: string): string {
  const [ano = 0, mes = 0, d = 0] = dia.split('-').map(Number);
  const dois = (n: number): string => String(n).padStart(2, '0');
  const m = ((mes + 2) % 12) + 1;
  const a = mes + 3 > 12 ? ano + 1 : ano;
  const bissexto = a % 4 === 0 && (a % 100 !== 0 || a % 400 === 0);
  const ultimo = m === 2 ? (bissexto ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
  return d <= ultimo ? `${a}-${dois(m)}-${dois(d)}` : `${a}-${dois(m + 1)}-${dois(d - ultimo)}`;
}

/**
 * @param saida Dia da saída da nota, ou o da emissão sem ela, `AAAA-MM-DD`.
 */
function previsaoDeEntrega(input: DadosNfe, finNFe: string, saida: string, issues: Issues): void {
  const { dPrevEntrega } = input;
  if (dPrevEntrega === undefined) return;
  const p = 'dPrevEntrega';
  if (finNFe !== '1' && finNFe !== '4')
    issues.add(
      p,
      'grupo_vedado',
      `a previsão de entrega só vai na nota normal e na devolução, e esta é finNFe ${finNFe} (B10a-40, rejeição 1156)`,
    );
  const modFrete = input.transporte?.modFrete ?? '9';
  if (['1', '4', '9'].includes(modFrete))
    issues.add(
      p,
      'grupo_vedado',
      `a previsão de entrega não vai com modFrete ${modFrete}, em que quem emite não entrega (B10a-50, rejeição 1157)`,
    );
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dPrevEntrega)) return; // O formato é do schema.
  if (dPrevEntrega < saida)
    issues.add(p, 'campo_invalido', `a previsão de entrega é anterior à saída, ${saida} (B10a-30, rejeição 1155)`);
  if (dPrevEntrega > tresMesesDepois(saida))
    issues.add(
      p,
      'campo_invalido',
      `a previsão de entrega passa de 3 meses da saída, ${saida} (B10a-20, rejeição 1154)`,
    );
}

export interface ContextoDaOperacao {
  readonly nfce: boolean;
  readonly finNFe: string;
  /** Dia da saída da nota, ou o da emissão sem ela, no fuso da nota, `AAAA-MM-DD`. */
  readonly saida: string;
}

/**
 * Nota anterior da compra governamental, 1195 a 1215 (BB05). Previsão de entrega, 1154 a 1157 (B10a-20 a B10a-50).
 * Inscrição na Suframa fora da área, 1185 (C22-10), e classificação da subapuração do IBS fora dela, 1166 (I05k-20).
 * `nItem` na nota de débito 03, 1039 (VC03-10). O dígito da inscrição na Suframa (C22-20) não é conferido, porque a NT não
 * traz o cálculo. Como as outras regras da NT, só valem na nota com IBS e CBS.
 */
export function regrasDaOperacao(input: DadosNfe, contexto: ContextoDaOperacao, issues: Issues): void {
  if (!input.itens.some((it) => it.impostos.ibsCbs !== undefined)) return;
  const { cMun, UF } = input.emitente.endereco;
  const { zonaFranca, areasDeLivreComercio } = suframa.inscricaoDoEmitente;
  if (input.emitente.ISUFEmit !== undefined && ![...zonaFranca, ...areasDeLivreComercio].includes(cMun))
    issues.add(
      'emitente.ISUFEmit',
      'combinacao_invalida',
      `o município ${cMun} não é da Zona Franca de Manaus nem de área de livre comércio (C22-10, rejeição 1185)`,
    );
  if (contexto.nfce) return;
  compraGovernamental(input, issues);
  previsaoDeEntrega(input, contexto.finNFe, contexto.saida, issues);
  const naArea = suframa.ufs.includes(UF) || suframa.municipios.AP.includes(cMun);
  const debito03 = contexto.finNFe === '6' && input.tpNFDebito === '03';
  input.itens.forEach((it, n) => {
    if (it.produto.tpCredPresIBSZFM !== undefined && !naArea)
      issues.add(
        `itens[${n}].produto.tpCredPresIBSZFM`,
        'grupo_vedado',
        'a subapuração do IBS na Zona Franca é de emitente do AC, AM, RO e RR, ou de Macapá e Santana (I05k-20, rejeição 1166)',
      );
    const refs = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
    if (debito03 && refs.some((r) => r.nItem !== undefined))
      issues.add(
        `itens[${n}].DFeReferenciado`,
        'grupo_vedado',
        'a nota de débito 03 referencia a nota inteira, sem nItem (VC03-10, rejeição 1039)',
      );
  });
}
