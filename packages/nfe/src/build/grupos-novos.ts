/**
 * Regras dos grupos que o PL_010i trouxe e que a SEFAZ passa a conferir em 22/03/2027 (NT 2025.002 v1.60, segundo lote):
 * segundo documento, contranota de produtor, DPI, perda em estoque e pagamento antecipado (ADR 0012).
 */

import type { Ambiente } from '@sinete/core';
import { lerChaveAcesso, lerCnpj, lerCpf } from '@sinete/validators';
import reforma from '../data/reforma.json' with { type: 'json' };
import type { Issues } from '../issues.ts';
import type { DadosNfe, DfeReferenciado, IdentificacaoAdicional } from '../model.ts';

const soAlfanumerico = (s: string): string => s.replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/** Emitente da chave: a raiz do CNPJ ou o CPF. `undefined` na chave inválida e na nota avulsa, em que o CNPJ é o da SEFAZ. */
function emitenteDaChave(chave: string): string | undefined {
  const r = lerChaveAcesso(chave);
  if (!r.ok) return undefined;
  const serie = Number(r.valor.serie);
  if (serie >= 890 && serie <= 919) return undefined;
  return raiz(r.valor.emitente);
}
/** Raiz do CNPJ, ou o CPF com zeros à esquerda, como na chave: as 14 posições são CNPJ quando o DV dele confere. */
const raiz = (documento: string): string => {
  const d = documento.padStart(14, '0');
  return lerCnpj(d).ok ? d.slice(0, 8) : d;
};

/** DV do número da DPI: módulo 11 com pesos de 2 a 9 da direita para a esquerda, como na chave de acesso (I07-20). */
function dvDaDpiConfere(nDPI: string): boolean {
  if (!/^\d{2,}$/.test(nDPI)) return true; // O formato é do schema.
  const base = nDPI.slice(0, -1);
  const soma = [...base].reverse().reduce((a, c, i) => a + Number(c) * (2 + (i % 8)), 0);
  const resto = soma % 11;
  return nDPI.endsWith(String(resto < 2 ? 0 : 11 - resto));
}

export interface ContextoDosGruposNovos {
  readonly nfce: boolean;
  readonly finNFe: string;
  readonly ambiente: Ambiente;
  /** Dia da emissão, `AAAA-MM-DD`, em cada leitura de fuso: as regras só valem quando todas chegam à data delas. */
  readonly dias: readonly string[];
}

function segundoDocumento(
  pessoa: { readonly CNPJ?: string; readonly CPF?: string; readonly gIdentificacaoAdicional?: IdentificacaoAdicional },
  caminho: string,
  rejeicoes: { readonly cpf: readonly [string, string]; readonly cnpj: readonly [string, string] },
  issues: Issues,
): void {
  const g = pessoa.gIdentificacaoAdicional;
  if (g === undefined) return;
  const p = `${caminho}.gIdentificacaoAdicional`;
  if (g.CPFAdicional !== undefined) {
    const [repetido, invalido] = rejeicoes.cpf;
    if (pessoa.CPF !== undefined)
      issues.add(
        `${p}.CPFAdicional`,
        'grupo_vedado',
        `quem já se identifica por CPF não informa o CPFAdicional (${repetido})`,
      );
    if (!lerCpf(g.CPFAdicional).ok)
      issues.add(`${p}.CPFAdicional`, 'campo_invalido', `CPFAdicional inválido (${invalido})`);
  }
  if (g.CNPJAdicional !== undefined) {
    const [repetido, invalido] = rejeicoes.cnpj;
    if (pessoa.CNPJ !== undefined)
      issues.add(
        `${p}.CNPJAdicional`,
        'grupo_vedado',
        `quem já se identifica por CNPJ não informa o CNPJAdicional (${repetido})`,
      );
    if (!lerCnpj(g.CNPJAdicional).ok)
      issues.add(`${p}.CNPJAdicional`, 'campo_invalido', `CNPJAdicional inválido (${invalido})`);
  }
}

function contranota(input: DadosNfe, contexto: ContextoDosGruposNovos, issues: Issues): void {
  const g = input.emitente.gContranotaPR;
  if (g === undefined) return;
  const p = 'emitente.gContranotaPR';
  if (contexto.nfce) {
    issues.add(p, 'grupo_vedado', 'a NFC-e não leva a contranota de produtor rural (C26-10, rejeição 1295)');
    return;
  }
  if (input.tpNF !== '0' || contexto.finNFe !== '1')
    issues.add(p, 'grupo_vedado', 'a contranota de produtor rural é NF-e normal de entrada (C26-20, rejeição 1296)');
  if (!['1', '2', '3'].includes(g.cIndOpCN)) return;
  const refs = input.referenciadas ?? [];
  if (!refs.some((r) => 'refNFe' in r))
    issues.add(
      'referenciadas',
      'campo_obrigatorio',
      `a contranota com cIndOpCN ${g.cIndOpCN} referencia a NF-e do produtor (C27-10, rejeição 1297)`,
    );
  const d = input.destinatario;
  const documento = d?.CNPJ ?? d?.CPF;
  const destinatario = documento === undefined ? undefined : raiz(soAlfanumerico(documento));
  refs.forEach((r, n) => {
    const emitente = 'refNFe' in r ? emitenteDaChave(r.refNFe) : undefined;
    if (emitente !== undefined && destinatario !== undefined && emitente !== destinatario)
      issues.add(
        `referenciadas[${n}].refNFe`,
        'combinacao_invalida',
        'a nota referenciada na contranota é emitida pelo destinatário desta (C27-20, rejeição 1298)',
      );
  });
}

/**
 * Segundo documento igual ao primeiro tipo ou inválido, 1291 a 1294 e 1299 a 1302 (C24, C25, E22 e E23). Contranota de
 * produtor, 1295 a 1298 (C26 e C27). DPI na NFC-e, com DV errado ou sem o Imposto de Importação, 1303 a 1305 (I07).
 * `DFeReferenciado` repetido fora da nota de débito 07, 1326 (VC01-60), e de emitentes diferentes na devolução, 1193
 * (VC02-60). `indRefPerda` fora da nota de débito 07 ou sem o tributo que ele estorna, 1331 a 1335 (VC04). Pagamento
 * antecipado na NFC-e, no cabeçalho e no item, repetido ou de outro modelo, 1146, 1338, 1339 e 1341 (VD).
 *
 * O que depende da nota referenciada (VC02-70, o `tpNF` da C27-10) fica para a SEFAZ.
 */
export function gruposNovos(input: DadosNfe, contexto: ContextoDosGruposNovos, issues: Issues): void {
  const { nfce, finNFe, ambiente, dias } = contexto;
  const inicio = reforma.gruposNovosConferidos[ambiente === 'producao' ? 'producao' : 'homologacao'];
  if (!dias.every((dia) => dia >= inicio)) return;
  const emit = {
    cpf: ['C24-10, rejeição 1291', 'C24-20, rejeição 1292'],
    cnpj: ['C25-10, rejeição 1293', 'C25-20, rejeição 1294'],
  } as const;
  const dest = {
    cpf: ['E22-10, rejeição 1299', 'E22-20, rejeição 1300'],
    cnpj: ['E23-10, rejeição 1301', 'E23-20, rejeição 1302'],
  } as const;
  segundoDocumento(input.emitente, 'emitente', emit, issues);
  if (input.destinatario !== undefined) segundoDocumento(input.destinatario, 'destinatario', dest, issues);
  contranota(input, contexto, issues);

  const perda = finNFe === '6' && input.tpNFDebito === '07';
  let emitenteDaOrigem: string | undefined;
  input.itens.forEach((it, n) => {
    const p = `itens[${n}]`;
    const nDPI = it.produto.nDPI;
    if (nDPI !== undefined) {
      const caminho = `${p}.produto.nDPI`;
      if (nfce) issues.add(caminho, 'grupo_vedado', 'a NFC-e não leva o número da DPI (I07-10, rejeição 1303)');
      else {
        if (!dvDaDpiConfere(nDPI))
          issues.add(caminho, 'campo_invalido', 'o dígito verificador da DPI não confere (I07-20, rejeição 1304)');
        if (it.impostos.ii === undefined)
          issues.add(
            `${p}.impostos.ii`,
            'campo_obrigatorio',
            'o item com a DPI informa o Imposto de Importação (I07-30, rejeição 1305)',
          );
      }
    }

    const antecipado = it.gPagAntecipado ?? [];
    if (antecipado.length > 0) {
      const caminho = `${p}.gPagAntecipado`;
      if (nfce)
        issues.add(
          caminho,
          'grupo_vedado',
          'a NFC-e não referencia a nota de pagamento antecipado (VD01-10, rejeição 1146)',
        );
      else {
        if (input.gPagAntecipado !== undefined)
          issues.add(
            caminho,
            'grupo_vedado',
            'a nota de pagamento antecipado vai no item ou no cabeçalho, e não nos dois (VD01-20, rejeição 1338)',
          );
        const chaves = antecipado.map(soAlfanumerico);
        if (new Set(chaves).size < chaves.length)
          issues.add(
            caminho,
            'combinacao_invalida',
            'a mesma nota de pagamento antecipado aparece mais de uma vez no item (VD03-05, rejeição 1339)',
          );
        antecipado.forEach((c, i) => {
          const r = lerChaveAcesso(c);
          if (r.ok && r.valor.mod !== '55')
            issues.add(
              `${caminho}[${i}]`,
              'combinacao_invalida',
              `a nota de pagamento antecipado é modelo 55, e a chave é do ${r.valor.mod} (VD03-20, rejeição 1341)`,
            );
        });
      }
    }

    if (nfce) return;
    const refs = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
    const caminho = `${p}.DFeReferenciado`;
    if (refs.length > 1 && !perda)
      issues.add(
        caminho,
        'combinacao_invalida',
        'só a nota de débito 07 leva mais de um DFeReferenciado no item (VC01-60, rejeição 1326)',
      );
    if (finNFe === '4')
      for (const r of refs) {
        const emitente = emitenteDaChave(r.chaveAcesso);
        if (emitente === undefined) continue;
        emitenteDaOrigem ??= emitente;
        if (emitente !== emitenteDaOrigem)
          issues.add(
            caminho,
            'combinacao_invalida',
            'as notas devolvidas são todas do mesmo emitente (VC02-60, rejeição 1193)',
          );
      }
    const { ibsCbs, icms } = it.impostos;
    for (const { indRefPerda } of refs) {
      if (indRefPerda === undefined) continue;
      if (!perda) {
        issues.add(caminho, 'grupo_vedado', 'indRefPerda só vai na nota de débito 07 (VC04-10, rejeição 1331)');
        continue;
      }
      if (indRefPerda !== '2') {
        const classe = ibsCbs?.classificacao?.cClassTrib ?? ibsCbs?.grupo?.cClassTrib;
        if (ibsCbs === undefined)
          issues.add(
            `${p}.impostos.ibsCbs`,
            'campo_obrigatorio',
            `indRefPerda ${indRefPerda} estorna IBS e CBS e exige o grupo deles (VC04-30, rejeição 1333)`,
          );
        else if (classe === '410029')
          issues.add(
            caminho,
            'combinacao_invalida',
            `indRefPerda ${indRefPerda} não vale com o cClassTrib 410029, só de ICMS (VC04-32, rejeição 1334)`,
          );
      }
      if (indRefPerda !== '1' && icms === undefined)
        issues.add(
          `${p}.impostos.icms`,
          'campo_obrigatorio',
          `indRefPerda ${indRefPerda} estorna ICMS e exige o grupo dele (VC04-40, rejeição 1335)`,
        );
    }
  });
}
