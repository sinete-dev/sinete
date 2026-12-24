/**
 * Regras dos grupos que o PL_010i trouxe e que a SEFAZ passa a conferir em 22/03/2027 (NT 2025.002 v1.60, segundo lote):
 * segundo documento, contranota de produtor, DPI, perda em estoque e pagamento antecipado (ADR 0012).
 */

import type { Ambiente } from '@sinete/core';
import { lerChaveAcesso, lerCnpj, lerCpf } from '@sinete/validators';
import reforma from '../data/reforma.json' with { type: 'json' };
import type { Issues } from '../issues.ts';
import type { DadosNfe, DfeReferenciado, IdentificacaoAdicional, Item } from '../model.ts';
import { emitenteDaChave, raiz, soAlfanumerico } from './chaves.ts';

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
  // A referência sigilosa também é de uma NF-e. A regra cita só a `refNFe`, e na dúvida não se recusa.
  if (!refs.some((r) => 'refNFe' in r || 'refNFeSig' in r))
    issues.add(
      'referenciadas',
      'campo_obrigatorio',
      `a contranota com cIndOpCN ${g.cIndOpCN} referencia a NF-e do produtor (C27-10, rejeição 1297)`,
    );
  const d = input.destinatario;
  const documento = d?.CNPJ ?? d?.CPF;
  const destinatario = documento === undefined ? undefined : raiz(documento);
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

/** `indRefPerda` fora da nota de débito 07 ou sem o tributo que ele estorna (VC04-10 a VC04-40). */
function indicadorDaPerda(it: Item, n: number, perda: boolean, issues: Issues): void {
  const p = `itens[${n}]`;
  const caminho = `${p}.DFeReferenciado`;
  const refs = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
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
}

/**
 * Terceiro lote, de 26/04/2027 em produção: pagamento antecipado no cabeçalho, 1290 (BC01-10), e bem móvel usado na
 * NFC-e, 1306 (I17c-10). Na nota de débito 07, documento sem `indRefPerda`, 1332 (VC04-20), e tributo do item que nenhum
 * documento estorna, 1327 (VC01-70), 1336 (VC04-50) e 1337 (VC04-60).
 */
function loteDeAbril(input: DadosNfe, nfce: boolean, perda: boolean, issues: Issues): void {
  const comIbsCbs = input.itens.some((it) => it.impostos.ibsCbs !== undefined);
  if (comIbsCbs && input.gPagAntecipado !== undefined)
    issues.add(
      'gPagAntecipado',
      'grupo_vedado',
      nfce
        ? 'a NFC-e não referencia a nota de pagamento antecipado (BC01-10, rejeição 1290)'
        : 'a nota de pagamento antecipado vai no item, e não mais no cabeçalho (BC01-10, rejeição 1290)',
    );
  if (nfce) {
    if (!comIbsCbs) return;
    for (const [n, it] of input.itens.entries())
      if (it.produto.indBemMovelUsado !== undefined)
        issues.add(
          `itens[${n}].produto.indBemMovelUsado`,
          'grupo_vedado',
          'a NFC-e não leva o indicador de bem móvel usado (I17c-10, rejeição 1306)',
        );
    return;
  }
  if (perda) for (const [n, it] of input.itens.entries()) estornoDaPerda(it, n, issues);
}

/** O tributo do item da nota de débito 07 tem um documento que o estorne. */
function estornoDaPerda(it: Item, n: number, issues: Issues): void {
  const caminho = `itens[${n}].DFeReferenciado`;
  const refs = [it.DFeReferenciado ?? []].flat() as DfeReferenciado[];
  // Sem o indicador não dá para saber o que o documento estorna: basta a recusa dele.
  if (refs.some((r) => r.indRefPerda === undefined)) {
    issues.add(
      caminho,
      'campo_obrigatorio',
      'na nota de débito 07 todo documento do item informa indRefPerda (VC04-20, rejeição 1332)',
    );
    return;
  }
  const { ibsCbs, icms } = it.impostos;
  if (ibsCbs !== undefined && !refs.some((r) => r.indRefPerda !== '2')) {
    const classe = ibsCbs.classificacao?.cClassTrib ?? ibsCbs.grupo?.cClassTrib;
    const estorno = ibsCbs.classificacao?.gEstornoCred ?? ibsCbs.grupo?.gEstornoCred;
    if (estorno !== undefined)
      issues.add(
        caminho,
        'campo_obrigatorio',
        'o item estorna crédito de IBS e CBS e pede um documento com indRefPerda 1 ou 3 (VC01-70, rejeição 1327)',
      );
    else if (classe !== '410029')
      issues.add(
        caminho,
        'combinacao_invalida',
        'o item tem IBS e CBS e pede um documento com indRefPerda 1 ou 3 (VC04-50, rejeição 1336)',
      );
  }
  if (icms !== undefined && !refs.some((r) => r.indRefPerda !== '1'))
    issues.add(
      caminho,
      'combinacao_invalida',
      'o item tem ICMS e pede um documento com indRefPerda 2 ou 3 (VC04-60, rejeição 1337)',
    );
}

/**
 * Segundo documento igual ao primeiro tipo ou inválido, 1291 a 1294 e 1299 a 1302 (C24, C25, E22 e E23). Contranota de
 * produtor, 1295 a 1298 (C26 e C27). DPI na NFC-e, com DV errado ou sem o Imposto de Importação, 1303 a 1305 (I07).
 * `DFeReferenciado` repetido fora da nota de débito 07, 1326 (VC01-60), e de emitentes diferentes na devolução, 1193
 * (VC02-60). `indRefPerda` fora da nota de débito 07 ou sem o tributo que ele estorna, 1331 e 1333 a 1335 (VC04). Pagamento
 * antecipado na NFC-e, no cabeçalho e no item, repetido ou de outro modelo, 1146, 1338, 1339 e 1341 (VD).
 *
 * Só na nota com IBS e CBS, a que a NT aplica as regras dela. O que depende da nota referenciada (VC02-70, o `tpNF` da
 * C27-10) fica para a SEFAZ.
 */
export function gruposNovos(input: DadosNfe, contexto: ContextoDosGruposNovos, issues: Issues): void {
  const { nfce, finNFe, ambiente, dias } = contexto;
  const inicio = (lote: { readonly producao: string; readonly homologacao: string }): string =>
    lote[ambiente === 'producao' ? 'producao' : 'homologacao'];
  const vale = (data: string): boolean => dias.every((dia) => dia >= data);
  if (!vale(inicio(reforma.gruposNovosConferidos))) return;
  const perda = finNFe === '6' && input.tpNFDebito === '07';
  if (vale(inicio(reforma.loteDeAbrilConferido))) loteDeAbril(input, nfce, perda, issues);
  if (!input.itens.some((it) => it.impostos.ibsCbs !== undefined)) {
    // A falta do grupo na nota de débito por perda é uma das regras (VC04-30). As outras não se aplicam a ela.
    if (perda) for (const [n, it] of input.itens.entries()) indicadorDaPerda(it, n, perda, issues);
    return;
  }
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
    indicadorDaPerda(it, n, perda, issues);
  });
}
