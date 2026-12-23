/**
 * Evento Prévio de Emissão em Contingência (EPEC, tpEvento 110140, NT 2014.001), montado a partir da NF-e já assinada com
 * `tpEmis` 4. Os dados do evento saem do XML da nota, e não da entrada: a SEFAZ recusa a nota que divergir do EPEC dela
 * (2AB08-30, rejeição 467), e a chave dos dois é a mesma.
 *
 * Aqui só se monta, valida e assina. Quem envia é o `registrarEpec` do cliente, e quem registra é o Ambiente Nacional.
 */

import type { Assinador, Ocorrencia, Relogio } from '@sinete/core';
import { ErroDeConfiguracao, formatarVerProc, relogioFixo } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { assinarXml, lerXml, primeiroFilho, textoDe } from '@sinete/core/xml';
import { ErroSerializacao, serializar, validar } from '@sinete/schemas';
import type { TEvento_infEvento_detEvento as DetEpec } from '@sinete/schemas/nfe/evento-epec/PL_010d';
import { TEvento_infEvento } from '@sinete/schemas/nfe/evento-epec/PL_010d';
import { lerChaveAcesso } from '@sinete/validators';
import regras from '../data/epec.json' with { type: 'json' };
import { Issues } from '../issues.ts';
import { documentoAssinado, NFE_NS } from '../services/proc.ts';
import type { Instante } from '../time.ts';
import { formatarDh } from '../time.ts';
import { VERSAO_PACOTE } from '../versao-gerada.ts';

const VERSAO = '1.00';
const TP_EVENTO = '110140';
/** Ambiente Nacional, que registra o EPEC (P08). */
const ORGAO_AN = '91';
const BRASILIA = -180;
const DIA_MS = 86_400_000;

export interface MontarEpecOpcoes {
  /** Relógio do `dhEvento`. */
  readonly relogio: Relogio;
  /** Versão do aplicativo (`verAplic`, até 20 caracteres); padrão `sinete <versão do @sinete/nfe>`. */
  readonly verAplic?: string;
}

/** EPEC montado e validado contra o schema, ainda sem assinatura. */
export interface EpecMontado {
  /** Chave de acesso da NF-e, que é também a do EPEC. */
  readonly chave: string;
  /** `Id` do `infEvento`: é o que a assinatura referencia. */
  readonly id: string;
  /** `tpAmb` da nota: 1 produção, 2 homologação. */
  readonly tpAmb: '1' | '2';
  readonly dhEvento: string;
  readonly detEvento: DetEpec;
  /** `<evento xmlns="...">` sem assinatura. */
  readonly xml: string;
}

export type ResultadoMontagemEpec =
  | { readonly ok: true; readonly valor: EpecMontado }
  | { readonly ok: false; readonly ocorrencias: readonly Ocorrencia[] };

/** Elemento no caminho `a/b/c` a partir de `el`. */
function noCaminho(el: ElementoXml, caminho: string): ElementoXml | undefined {
  let atual: ElementoXml | undefined = el;
  for (const nome of caminho.split('/')) atual = atual && primeiroFilho(atual, nome, NFE_NS);
  return atual;
}

/** Dia do instante em Brasília, em dias corridos desde 1970. */
const diaCorrido = (d: Instante): number => Math.floor((d.getTime() + BRASILIA * 60_000) / DIA_MS);

/** Instante do `TDateTimeUTC`, ou `undefined` quando o texto não é um. */
function instanteDe(dh: string): Instante | undefined {
  try {
    return relogioFixo(dh).agora();
  } catch (e) {
    if (e instanceof ErroDeConfiguracao) return undefined;
    throw e;
  }
}

/** Deslocamento do `TDateTimeUTC` em minutos. */
function deslocamentoDe(dh: string): number {
  const m = /([+-])(\d\d):(\d\d)$/.exec(dh);
  if (m === null) return BRASILIA;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

const naFaixa = (serie: number, [de, ate]: readonly number[]): boolean =>
  serie >= (de as number) && serie <= (ate as number);

/**
 * Monta o EPEC da NF-e assinada com `contingencia.tpEmis: '4'`. Guarde a nota: depois da contingência, é ela que vai à
 * SEFAZ, sem nenhuma mudança.
 *
 * Confere antes o que a NT 2014.001 recusa só no EPEC e dá para saber pelo documento e pela data. O que já é regra da
 * própria nota (dígitos, IE, destinatário) foi conferido no `montarNfe`. As consultas a cadastro, o bloqueio por EPEC
 * sem nota e os limites de valor ficam com o Ambiente Nacional.
 *
 * Lança `ErroDeConfiguracao` quando o texto não é uma NF-e assinada.
 */
export function montarEpec(nfeAssinada: string, opcoes: MontarEpecOpcoes): ResultadoMontagemEpec {
  const a = documentoAssinado(nfeAssinada, 'NFe', 'infNFe');
  const inf = primeiroFilho(a.documento.raiz, 'infNFe', NFE_NS) as ElementoXml;
  const issues = new Issues();
  const recusa = (): ResultadoMontagemEpec => ({ ok: false, ocorrencias: issues.classificadas });
  const lida = lerChaveAcesso(a.id.slice(3), { caminho: 'infNFe.Id' });
  if (!lida.ok) {
    issues.montagem('infNFe.Id', 'chave_invalida', lida.erro.mensagem);
    return recusa();
  }
  const c = lida.valor;
  if (c.mod !== '55') {
    issues.montagem('infNFe.ide.mod', 'modelo_nao_suportado', 'o EPEC do Ambiente Nacional é só da NF-e, modelo 55');
    return recusa();
  }
  if (c.tpEmis !== '4')
    issues.montagem(
      'infNFe.ide.tpEmis',
      'contingencia_invalida',
      `a nota do EPEC é montada com contingencia.tpEmis 4, e esta tem ${c.tpEmis} (P12-50, rejeição 484)`,
    );

  const texto = (caminho: string): string | undefined => {
    const el = noCaminho(inf, caminho);
    return el === undefined ? undefined : textoDe(el);
  };
  const exigido = (caminho: string, motivo = 'o EPEC exige este campo'): string => {
    const v = texto(caminho);
    if (v === undefined) issues.montagem(`infNFe.${caminho.replaceAll('/', '.')}`, 'campo_obrigatorio', motivo);
    return v ?? '';
  };

  const agora = opcoes.relogio.agora();
  const producao = exigido('ide/tpAmb') === '1';
  const semEpec = (regras.ufsSemEpec as Readonly<Record<string, { homologacao: string; producao: string }>>)[c.uf];
  const hoje = formatarDh(agora, BRASILIA).slice(0, 10);
  if (semEpec !== undefined && hoje >= (producao ? semEpec.producao : semEpec.homologacao))
    issues.montagem(
      'infNFe.ide.cUF',
      'contingencia_invalida',
      `a SEFAZ de ${c.uf} não permite EPEC para os contribuintes dela (2P10-20, rejeição 121); use a SVC`,
    );
  const serie = Number(c.serie);
  // CPF fora das séries 920 a 969 (P11-21, rejeição 495) já caiu na leitura da chave.
  if (!regras.series.aceitas.some((f) => naFaixa(serie, f)))
    issues.montagem(
      'infNFe.ide.serie',
      'serie_invalida',
      'EPEC só nas séries 0 a 889 e 920 a 969 (P12-32, rejeição 266)',
    );

  const dhEmi = exigido('ide/dhEmi');
  const emissao = instanteDe(dhEmi);
  if (emissao === undefined) {
    if (dhEmi !== '') issues.montagem('infNFe.ide.dhEmi', 'campo_invalido', 'data de emissão ilegível');
  } else if (emissao.getTime() > agora.getTime()) {
    issues.montagem('infNFe.ide.dhEmi', 'campo_invalido', 'emissão posterior ao evento (P23-30, rejeição 577)');
  } else if (diaCorrido(agora) - diaCorrido(emissao) > 1) {
    // "Há mais de 1 dia" pode ser contado em horas ou em datas: só recusa o que passa das duas contas.
    issues.montagem('infNFe.ide.dhEmi', 'campo_invalido', 'emissão há mais de um dia (P23-20, rejeição 228)');
  }

  const ie = exigido('emit/IE', 'o EPEC exige a inscrição estadual do emitente (P25)');
  if (ie !== '' && !/^\d+$/.test(ie))
    issues.montagem(
      'infNFe.emit.IE',
      'ie_invalida',
      'o EPEC exige a inscrição estadual do emitente em algarismos (P25)',
    );
  let identificacao: Record<string, string> = {};
  if (noCaminho(inf, 'dest') === undefined)
    issues.montagem('infNFe.dest', 'campo_obrigatorio', 'o EPEC exige o destinatário (P26)');
  else {
    const uf = exigido('dest/enderDest/UF', 'o EPEC exige a UF do destinatário (P27)');
    for (const campo of ['CNPJ', 'CPF', 'idEstrangeiro']) {
      const v = texto(`dest/${campo}`);
      if (v !== undefined) identificacao = { [campo]: v };
    }
    if ('idEstrangeiro' in identificacao && uf !== '' && uf !== 'EX' && uf !== c.uf)
      issues.montagem(
        'infNFe.dest.idEstrangeiro',
        'combinacao_invalida',
        'na operação interestadual o EPEC identifica o destinatário por CNPJ ou CPF (P30-20, rejeição 721)',
      );
  }
  const total = (campo: string): string => exigido(`total/ICMSTot/${campo}`);
  const ieDest = texto('dest/IE');
  const detEvento = {
    versao: VERSAO,
    descEvento: 'EPEC',
    cOrgaoAutor: c.cUF,
    tpAutor: '1',
    verAplic: opcoes.verAplic ?? formatarVerProc('sinete', VERSAO_PACOTE),
    dhEmi,
    tpNF: exigido('ide/tpNF'),
    IE: ie,
    dest: {
      UF: texto('dest/enderDest/UF') ?? '',
      ...identificacao,
      ...(ieDest === undefined ? {} : { IE: ieDest }),
      vNF: total('vNF'),
      vICMS: total('vICMS'),
      vST: total('vST'),
    },
  } as unknown as DetEpec;
  if (!issues.empty) return recusa();

  // nSeqEvento é sempre 1 (P15-10), com dois dígitos no Id.
  const id = `ID${TP_EVENTO}${c.chave}01`;
  const dhEvento = formatarDh(agora, deslocamentoDe(dhEmi));
  const tpAmb = producao ? '1' : '2';
  const infEvento = {
    Id: id,
    cOrgao: ORGAO_AN,
    tpAmb,
    ...(c.cnpj === undefined ? { CPF: c.cpf } : { CNPJ: c.cnpj }),
    chNFe: c.chave,
    dhEvento,
    tpEvento: TP_EVENTO,
    nSeqEvento: '1',
    verEvento: VERSAO,
    detEvento,
  } as unknown as TEvento_infEvento;
  let xml: string;
  try {
    xml = `<evento xmlns="${NFE_NS}" versao="${VERSAO}">${serializar(TEvento_infEvento, 'infEvento', infEvento, NFE_NS)}</evento>`;
  } catch (e) {
    if (!(e instanceof ErroSerializacao)) throw e;
    issues.montagem(e.caminho, 'schema', e.message);
    return recusa();
  }
  const el = primeiroFilho(lerXml(xml).raiz, 'infEvento', NFE_NS) as ElementoXml;
  for (const o of validar(TEvento_infEvento, el)) issues.montagem(o.caminho, 'schema', `${o.code}: ${o.mensagem}`);
  if (!issues.empty) return recusa();
  return { ok: true, valor: { chave: c.chave, id, tpAmb, dhEvento, detEvento, xml } };
}

/**
 * Até quando a NF-e do EPEC precisa estar autorizada, a partir do registro do evento (`dhRegEvento`): 168 horas. Depois
 * disso, o Ambiente Nacional bloqueia novos EPEC do emitente (NT 2014.001 v1.41, item 4). O prazo legal da nota conta da
 * emissão e vence antes: `prazoContingencia`.
 */
export function prazoConciliacaoEpec(registradoEm: Instante): Instante {
  return relogioFixo(registradoEm.getTime() + regras.prazoConciliacao.horas * 3_600_000).agora();
}

/**
 * Assina o EPEC montado e devolve a string final, que vai ao Ambiente Nacional e ao banco sem nenhuma mudança. O
 * certificado é o do emitente da nota.
 */
export async function assinarEpec(epec: EpecMontado, assinador: Assinador): Promise<string> {
  if (!epec.xml.includes(`Id="${epec.id}"`)) throw new ErroDeConfiguracao('EPEC montado fora da forma esperada');
  return assinarXml(epec.xml, { id: epec.id }, assinador);
}
