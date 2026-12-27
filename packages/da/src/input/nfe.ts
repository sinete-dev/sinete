/**
 * NF-e (modelo 55) e NFC-e (modelo 65) lidas do `nfeProc` autorizado, ou do `NFe` assinado quando o documento
 * auxiliar sai antes da autorização (contingência). Leitura pelo PL_010i, o mais novo: ele cobre os grupos de IBS/CBS
 * (NT 2025.002) e o decoder tolerante aceita documentos de PL anteriores.
 */

import type {
  TEnderEmi,
  TEndereco,
  TLocal,
  TNFe,
  TNFe_infNFe,
  TNFe_infNFe_det,
  TNfeProc,
} from '@sinete/schemas/nfe/PL_010i';
import { NFeElement, nfeProcElement } from '@sinete/schemas/nfe/PL_010i';
import { ErroDa } from '../errors.ts';
import { soma2 } from '../format.ts';
import type { Rec } from './xml.ts';
import { choice, decodeAs, parse, str, vista } from './xml.ts';

export interface EnderecoView {
  readonly xLgr: string;
  readonly nro: string;
  readonly xCpl: string;
  readonly xBairro: string;
  readonly xMun: string;
  readonly UF: string;
  readonly CEP: string;
  readonly fone: string;
  readonly xPais: string;
}

export interface ItemView {
  readonly nItem: string;
  readonly cProd: string;
  readonly cEAN: string;
  readonly xProd: string;
  readonly NCM: string;
  /** CST com a origem na frente (`000`) ou CSOSN (`0102`), como impresso no DANFE. */
  readonly cst: string;
  readonly CFOP: string;
  readonly uCom: string;
  readonly qCom: string;
  readonly vUnCom: string;
  readonly uTrib: string;
  readonly qTrib: string;
  readonly vUnTrib: string;
  readonly vProd: string;
  readonly vDesc: string;
  readonly vFrete: string;
  readonly vSeg: string;
  readonly vOutro: string;
  readonly vBC: string;
  readonly vICMS: string;
  /** Imposto de Importação, que entra na base do IBS e da CBS. */
  readonly vII: string;
  /** ICMS, FCP, partilha com o destino e ISS, que podem ficar fora da base do IBS e da CBS. */
  readonly foraDaBase: readonly string[];
  readonly pICMS: string;
  readonly vBCST: string;
  readonly vICMSST: string;
  readonly vIPI: string;
  readonly pIPI: string;
  readonly vTotTrib: string;
  readonly infAdProd: string;
  /**
   * IBS e CBS do item (grupo UB), quando há `IBSCBS`. As alíquotas são as efetivas (`pAliqEfet`) quando o tributo tem
   * `gRed`, e as vigentes sem ele (NT 2026.010, 4.3). Campo ausente no XML fica vazio.
   */
  readonly ibscbs?: {
    readonly cClassTrib: string;
    readonly vBC: string;
    readonly pIBSUF: string;
    readonly vIBSUF: string;
    readonly pIBSMun: string;
    readonly vIBSMun: string;
    readonly pCBS: string;
    readonly vCBS: string;
  };
  /** Parcelas da tributação monofásica do item (`gIBSCBSMono`), na ordem do XML; vazio sem o grupo. */
  readonly mono: readonly ParcelaMonoView[];
  /** Imposto Seletivo do item (`IS`), quando há: por percentual, por unidade de medida (`adRemIS`) ou pelos dois. */
  readonly is?: Readonly<Record<'vBCIS' | 'pIS' | 'adRemIS' | 'uTrib' | 'qTrib' | 'vIS', string>>;
  /** IBS, CBS e IS do item que somam no `vItem` a partir de 2027 (NT 2025.002, VB01-10), monofásicos inclusive. */
  readonly vTribPorFora: string;
  /** Parte do `vTribPorFora` cobrada por unidade de medida (ad rem), que não depende do valor nem do desconto. */
  readonly vTribPorUnidade: string;
  /** Parte do IS cobrada por unidade de medida. */
  readonly vIsPorUnidade: string;
  /** Serviço (ISSQN), que soma no `vServ`, e não no `vProd` do ICMSTot. */
  readonly servico: boolean;
}

/** Tributo monofásico: por percentual, a base é em valor; por unidade de medida (`adRem`), é uma quantidade. */
export interface ParcelaMonoView {
  readonly rotulo: string;
  readonly adRem: boolean;
  /** Retenção, agora ou em etapa anterior: a base é só da parte retida. */
  readonly retido: boolean;
  readonly base: string;
  readonly aliquota: string;
  readonly valor: string;
}

export interface IbsCbsTotView {
  readonly vBCIBSCBS: string;
  readonly vIBSUF: string;
  readonly vIBSMun: string;
  readonly vIBS: string;
  readonly vCBS: string;
  /** Total do Imposto Seletivo (`ISTot/vIS`), quando houver. */
  readonly vIS: string;
  /** Total da NF-e com IBS, CBS e IS (`vNFTot`), quando informado. */
  readonly vNFTot: string;
  /** Monofasia (`IBSCBSTot/gMono`); vazios sem o grupo. */
  readonly vIBSMono: string;
  readonly vCBSMono: string;
  readonly vIBSMonoReten: string;
  readonly vCBSMonoReten: string;
}

export interface NotaView {
  readonly chave: string;
  readonly mod: string;
  readonly serie: string;
  readonly nNF: string;
  readonly dhEmi: string;
  readonly dhSaiEnt: string;
  readonly tpNF: string;
  readonly tpImp: string;
  readonly tpEmis: string;
  /** Entrada em contingência e o motivo (B28 e B29); vazios na emissão normal. */
  readonly dhCont: string;
  readonly xJust: string;
  readonly tpAmb: string;
  readonly natOp: string;
  readonly indPres: string;
  readonly emit: {
    readonly xNome: string;
    readonly xFant: string;
    readonly doc: string;
    readonly IE: string;
    readonly IEST: string;
    readonly IM: string;
    /** Código do Regime Tributário (`CRT`). */
    readonly CRT: string;
    readonly ender: EnderecoView;
  };
  readonly dest?: {
    readonly xNome: string;
    readonly doc: string;
    readonly tipoDoc: 'CNPJ' | 'CPF' | 'idEstrangeiro' | '';
    readonly IE: string;
    readonly ender?: EnderecoView;
  };
  readonly retirada?: LocalView;
  readonly entrega?: LocalView;
  readonly itens: readonly ItemView[];
  readonly tot: Readonly<Record<string, string>>;
  readonly issqn?: { readonly vServ: string; readonly vBC: string; readonly vISS: string };
  readonly ibscbs?: IbsCbsTotView;
  readonly transp: {
    readonly modFrete: string;
    readonly xNome: string;
    readonly doc: string;
    readonly IE: string;
    readonly xEnder: string;
    readonly xMun: string;
    readonly UF: string;
    readonly placa: string;
    readonly placaUF: string;
    readonly RNTC: string;
    readonly vol: readonly Readonly<Record<'qVol' | 'esp' | 'marca' | 'nVol' | 'pesoL' | 'pesoB', string>>[];
  };
  readonly fat?: { readonly nFat: string; readonly vOrig: string; readonly vDesc: string; readonly vLiq: string };
  readonly dup: readonly { readonly nDup: string; readonly dVenc: string; readonly vDup: string }[];
  readonly pag: readonly { readonly tPag: string; readonly xPag: string; readonly vPag: string }[];
  readonly vTroco: string;
  readonly infAdFisco: string;
  readonly infCpl: string;
  readonly prot?: { readonly nProt: string; readonly dhRecbto: string; readonly cStat: string };
  readonly qrCode: string;
  readonly urlChave: string;
}

export interface LocalView {
  readonly doc: string;
  readonly xNome: string;
  readonly IE: string;
  readonly ender: EnderecoView;
}

function ender(e: TEnderEmi | TEndereco | TLocal | undefined): EnderecoView {
  const r = (e ?? {}) as Rec;
  return {
    xLgr: str(r, 'xLgr') ?? '',
    nro: str(r, 'nro') ?? '',
    xCpl: str(r, 'xCpl') ?? '',
    xBairro: str(r, 'xBairro') ?? '',
    xMun: str(r, 'xMun') ?? '',
    UF: str(r, 'UF') ?? '',
    CEP: str(r, 'CEP') ?? '',
    fone: str(r, 'fone') ?? '',
    xPais: str(r, 'xPais') ?? '',
  };
}

function local(l: TLocal): LocalView {
  const r = l as Rec;
  return {
    doc: str(r, 'CNPJ') ?? str(r, 'CPF') ?? '',
    xNome: str(r, 'xNome') ?? '',
    IE: str(r, 'IE') ?? '',
    ender: ender(l),
  };
}

function item(d: TNFe_infNFe_det): ItemView {
  const p = (d.prod ?? {}) as Rec;
  const imp = (d.imposto ?? {}) as Rec;
  const icms = choice(imp.ICMS);
  const ipi = (imp.IPI ?? {}) as Rec;
  const ipiTrib = (ipi.IPITrib ?? {}) as Rec;
  const cst = str(icms, 'CST') ?? str(icms, 'CSOSN') ?? '';
  return {
    nItem: d.nItem,
    cProd: str(p, 'cProd') ?? '',
    cEAN: str(p, 'cEAN') ?? '',
    xProd: str(p, 'xProd') ?? '',
    NCM: str(p, 'NCM') ?? '',
    cst: cst ? `${str(icms, 'orig') ?? ''}${cst}` : '',
    CFOP: str(p, 'CFOP') ?? '',
    uCom: str(p, 'uCom') ?? '',
    qCom: str(p, 'qCom') ?? '',
    vUnCom: str(p, 'vUnCom') ?? '',
    uTrib: str(p, 'uTrib') ?? '',
    qTrib: str(p, 'qTrib') ?? '',
    vUnTrib: str(p, 'vUnTrib') ?? '',
    vProd: str(p, 'vProd') ?? '',
    vDesc: str(p, 'vDesc') ?? '',
    vFrete: str(p, 'vFrete') ?? '',
    vSeg: str(p, 'vSeg') ?? '',
    vOutro: str(p, 'vOutro') ?? '',
    vBC: str(icms, 'vBC') ?? '',
    vICMS: str(icms, 'vICMS') ?? '',
    vII: str(imp.II as Rec | undefined, 'vII') ?? '',
    foraDaBase: [
      str(icms, 'vICMS'),
      str(icms, 'vICMSMono'),
      str(icms, 'vFCP'),
      str(imp.ICMSUFDest as Rec | undefined, 'vICMSUFDest'),
      str(imp.ICMSUFDest as Rec | undefined, 'vFCPUFDest'),
      str(imp.ISSQN as Rec | undefined, 'vISSQN'),
    ].map((v) => v ?? ''),
    pICMS: str(icms, 'pICMS') ?? '',
    vBCST: str(icms, 'vBCST') ?? '',
    vICMSST: str(icms, 'vICMSST') ?? '',
    vIPI: str(ipiTrib, 'vIPI') ?? '',
    pIPI: str(ipiTrib, 'pIPI') ?? '',
    vTotTrib: str(imp, 'vTotTrib') ?? '',
    infAdProd: d.infAdProd ?? '',
    servico: imp.ISSQN !== undefined,
    ...ibsCbsDoItem(imp),
  };
}

/** Alíquota do tributo: a efetiva (`gRed/pAliqEfet`) quando há redução, senão a vigente (NT 2026.010, 4.3). */
function aliquota(g: Rec | undefined, vigente: string): string {
  const red = g?.gRed as Rec | undefined;
  return str(red, 'pAliqEfet') ?? str(g, vigente) ?? '';
}

/** Parcelas de `gIBSCBSMono` (NT 2026.010, 4.4): os campos do grupo monofásico no lugar das alíquotas gerais. */
function monofasia(m: Rec | undefined): ParcelaMonoView[] {
  const out: ParcelaMonoView[] = [];
  const parcela = (
    g: Rec | undefined,
    rotulo: string,
    base: string,
    aliq: string,
    valor: string,
    adRem: boolean,
    retido = false,
  ): void => {
    if (g)
      out.push({
        rotulo,
        adRem,
        retido,
        base: str(g, base) ?? '',
        aliquota: str(g, aliq) ?? '',
        valor: str(g, valor) ?? '',
      });
  };
  for (const t of ['IBS', 'CBS'] as const) {
    for (const [grupo, adRem] of [
      [m?.[`g${t}MonoAdRem`] as Rec | undefined, true],
      [m?.[`g${t}MonoAdValorem`] as Rec | undefined, false],
    ] as const) {
      const padrao = grupo?.gMonoPadrao as Rec | undefined;
      const reten = grupo?.gMonoReten as Rec | undefined;
      const b = adRem ? 'q' : 'v';
      if (t === 'IBS' && !adRem) {
        parcela(padrao, 'IBS MONO UF', 'vBCMono', 'pAliqMonoUF', 'vIBSMonoUF', false);
        parcela(padrao, 'IBS MONO MUN', 'vBCMono', 'pAliqMonoMun', 'vIBSMonoMun', false);
      } else parcela(padrao, `${t} MONO`, `${b}BCMono`, adRem ? `adRem${t}` : 'pAliqMonoCBS', `v${t}Mono`, adRem);
      parcela(
        reten,
        `${t} MONO RETENÇÃO`,
        `${b}BCMonoReten`,
        adRem ? `adRem${t}Reten` : 'pAliqMonoReten',
        `v${t}MonoReten`,
        adRem,
        true,
      );
      parcela(grupo?.gMonoRet as Rec | undefined, `${t} MONO RETIDO ANTES`, '', '', `v${t}MonoRet`, adRem, true);
      // Mistura de EAC fora do percentual obrigatório: a base é quantidade também no ad valorem (UB94a, UB104a).
      const bio = grupo?.gpBioDiferenca as Rec | undefined;
      parcela(bio, `${t} MONO DIF. EAC`, 'qBCBioComb', '', `v${t}Diferenca`, true);
    }
  }
  return out;
}

const positivo = (s: string | undefined): boolean => Number(s) > 0;

/**
 * Alíquotas do IS que valem no item. O leiaute obriga `vBCIS` e `pIS`, então o IS só por unidade de medida chega com `pIS`
 * zero: a base e a alíquota zeradas não são um critério, nem a por unidade zerada ao lado de um percentual.
 */
function criteriosDoIS(is: Rec): { percentual: boolean; porUnidade: boolean } {
  const [p, u] = [positivo(str(is, 'pIS')), positivo(str(is, 'adRemIS'))];
  return { percentual: p || !u, porUnidade: u };
}

/** Parte ad rem do que o item soma no total: a do IS e a de cada tributo monofásico. */
function tributoPorUnidade(is: Rec | undefined, m: Rec | undefined): string {
  const partes: string[] = [];
  const criterios = is && criteriosDoIS(is);
  if (is && criterios?.porUnidade) {
    const vIS = Number(str(is, 'vIS') ?? 0);
    const adRem = Number(str(is, 'adRemIS')) * Number(str(is, 'qTrib') ?? 0);
    partes.push((criterios.percentual ? Math.min(vIS, adRem) : vIS).toFixed(2));
  }
  for (const t of ['IBS', 'CBS'] as const) {
    const g = m?.[`g${t}MonoAdRem`] as Rec | undefined;
    if (g === undefined) continue;
    const total = str(m, `vTot${t}MonoItem`) ?? '0';
    const v = soma2(str(g.gMonoPadrao as Rec, `v${t}Mono`), str(g.gMonoReten as Rec, `v${t}MonoReten`));
    // Só com o grupo ad rem, o total do item é todo por unidade; com os dois, a parte dele.
    partes.push(m?.[`g${t}MonoAdValorem`] === undefined || Number(v) > Number(total) ? total : v);
  }
  return soma2(...partes);
}

function ibsCbsDoItem(
  imp: Rec,
): Pick<ItemView, 'ibscbs' | 'is' | 'mono' | 'vTribPorFora' | 'vTribPorUnidade' | 'vIsPorUnidade'> {
  const ib = imp.IBSCBS as Rec | undefined;
  const is = imp.IS as Rec | undefined;
  const g = ib?.gIBSCBS as Rec | undefined;
  const uf = g?.gIBSUF as Rec | undefined;
  const mun = g?.gIBSMun as Rec | undefined;
  const cbs = g?.gCBS as Rec | undefined;
  const m = ib?.gIBSCBSMono as Rec | undefined;
  const criterios = is && criteriosDoIS(is);
  return {
    mono: monofasia(m),
    vTribPorUnidade: tributoPorUnidade(is, m),
    vIsPorUnidade: tributoPorUnidade(is, undefined),
    vTribPorFora: soma2(
      str(g, 'vIBS'),
      str(cbs, 'vCBS'),
      str(is, 'vIS'),
      str(m, 'vTotIBSMonoItem'),
      str(m, 'vTotCBSMonoItem'),
    ),
    ...(ib
      ? {
          ibscbs: {
            cClassTrib: str(ib, 'cClassTrib') ?? '',
            vBC: str(g, 'vBC') ?? '',
            pIBSUF: aliquota(uf, 'pIBSUF'),
            vIBSUF: str(uf, 'vIBSUF') ?? '',
            pIBSMun: aliquota(mun, 'pIBSMun'),
            vIBSMun: str(mun, 'vIBSMun') ?? '',
            pCBS: aliquota(cbs, 'pCBS'),
            vCBS: str(cbs, 'vCBS') ?? '',
          },
        }
      : {}),
    ...(is
      ? {
          is: {
            vBCIS: (criterios?.percentual && str(is, 'vBCIS')) || '',
            pIS: (criterios?.percentual && str(is, 'pIS')) || '',
            adRemIS: (criterios?.porUnidade && str(is, 'adRemIS')) || '',
            uTrib: str(is, 'uTrib') ?? '',
            qTrib: str(is, 'qTrib') ?? '',
            vIS: str(is, 'vIS') ?? '',
          },
        }
      : {}),
  };
}

function view(nfe: TNFe, proc: TNfeProc | undefined): NotaView {
  const inf: TNFe_infNFe = nfe.infNFe;
  const ide = inf.ide as Rec;
  const emit = inf.emit as Rec;
  const dest = inf.dest as Rec | undefined;
  const tot = inf.total;
  const transp: Partial<TNFe_infNFe['transp']> = inf.transp ?? {};
  const transporta = (transp.transporta ?? {}) as Rec;
  const veic = (transp.veicTransp ?? {}) as Rec;
  const ibs = tot.IBSCBSTot;
  const destDoc = dest ? (str(dest, 'CNPJ') ?? str(dest, 'CPF') ?? str(dest, 'idEstrangeiro')) : undefined;
  const destTipo = !dest
    ? ''
    : str(dest, 'CNPJ') !== undefined
      ? 'CNPJ'
      : str(dest, 'CPF') !== undefined
        ? 'CPF'
        : str(dest, 'idEstrangeiro') !== undefined
          ? 'idEstrangeiro'
          : '';
  const infProt = proc?.protNFe?.infProt;
  const cobr = inf.cobr;
  return {
    chave: (inf.Id ?? '').replace(/^NFe/, ''),
    mod: str(ide, 'mod') ?? '',
    serie: str(ide, 'serie') ?? '',
    nNF: str(ide, 'nNF') ?? '',
    dhEmi: str(ide, 'dhEmi') ?? '',
    dhSaiEnt: str(ide, 'dhSaiEnt') ?? '',
    tpNF: str(ide, 'tpNF') ?? '',
    tpImp: str(ide, 'tpImp') ?? '',
    tpEmis: str(ide, 'tpEmis') ?? '',
    dhCont: str(ide, 'dhCont') ?? '',
    xJust: str(ide, 'xJust') ?? '',
    tpAmb: str(ide, 'tpAmb') ?? '',
    natOp: str(ide, 'natOp') ?? '',
    indPres: str(ide, 'indPres') ?? '',
    emit: {
      xNome: str(emit, 'xNome') ?? '',
      xFant: str(emit, 'xFant') ?? '',
      doc: str(emit, 'CNPJ') ?? str(emit, 'CPF') ?? '',
      IE: str(emit, 'IE') ?? '',
      IEST: str(emit, 'IEST') ?? '',
      IM: str(emit, 'IM') ?? '',
      CRT: str(emit, 'CRT') ?? '',
      ender: ender(inf.emit.enderEmit),
    },
    ...(dest
      ? {
          dest: {
            xNome: str(dest, 'xNome') ?? '',
            doc: destDoc ?? '',
            tipoDoc: destTipo,
            IE: str(dest, 'IE') ?? '',
            ...(inf.dest?.enderDest ? { ender: ender(inf.dest.enderDest) } : {}),
          },
        }
      : {}),
    ...(inf.retirada ? { retirada: local(inf.retirada) } : {}),
    ...(inf.entrega ? { entrega: local(inf.entrega) } : {}),
    itens: (inf.det ?? []).map(item),
    tot: Object.fromEntries(Object.entries(tot.ICMSTot).filter((e): e is [string, string] => typeof e[1] === 'string')),
    ...(tot.ISSQNtot
      ? { issqn: { vServ: tot.ISSQNtot.vServ ?? '', vBC: tot.ISSQNtot.vBC ?? '', vISS: tot.ISSQNtot.vISS ?? '' } }
      : {}),
    ...(ibs || tot.ISTot
      ? {
          ibscbs: {
            vBCIBSCBS: ibs?.vBCIBSCBS ?? '',
            vIBSUF: ibs?.gIBS?.gIBSUF?.vIBSUF ?? '',
            vIBSMun: ibs?.gIBS?.gIBSMun?.vIBSMun ?? '',
            vIBS: ibs?.gIBS?.vIBS ?? '',
            vCBS: ibs?.gCBS?.vCBS ?? '',
            vIS: tot.ISTot?.vIS ?? '',
            vNFTot: tot.vNFTot ?? '',
            vIBSMono: ibs?.gMono?.vIBSMono ?? '',
            vCBSMono: ibs?.gMono?.vCBSMono ?? '',
            vIBSMonoReten: ibs?.gMono?.vIBSMonoReten ?? '',
            vCBSMonoReten: ibs?.gMono?.vCBSMonoReten ?? '',
          },
        }
      : {}),
    transp: {
      modFrete: transp.modFrete ?? '',
      xNome: str(transporta, 'xNome') ?? '',
      doc: str(transporta, 'CNPJ') ?? str(transporta, 'CPF') ?? '',
      IE: str(transporta, 'IE') ?? '',
      xEnder: str(transporta, 'xEnder') ?? '',
      xMun: str(transporta, 'xMun') ?? '',
      UF: str(transporta, 'UF') ?? '',
      placa: str(veic, 'placa') ?? '',
      placaUF: str(veic, 'UF') ?? '',
      RNTC: str(veic, 'RNTC') ?? '',
      vol: (transp.vol ?? []).map((v) => ({
        qVol: v.qVol ?? '',
        esp: v.esp ?? '',
        marca: v.marca ?? '',
        nVol: v.nVol ?? '',
        pesoL: v.pesoL ?? '',
        pesoB: v.pesoB ?? '',
      })),
    },
    ...(cobr?.fat
      ? {
          fat: {
            nFat: cobr.fat.nFat ?? '',
            vOrig: cobr.fat.vOrig ?? '',
            vDesc: cobr.fat.vDesc ?? '',
            vLiq: cobr.fat.vLiq ?? '',
          },
        }
      : {}),
    dup: (cobr?.dup ?? []).map((d) => ({ nDup: d.nDup ?? '', dVenc: d.dVenc ?? '', vDup: d.vDup })),
    pag: (inf.pag?.detPag ?? []).map((p) => ({ tPag: p.tPag, xPag: p.xPag ?? '', vPag: p.vPag })),
    vTroco: inf.pag?.vTroco ?? '',
    infAdFisco: inf.infAdic?.infAdFisco ?? '',
    infCpl: inf.infAdic?.infCpl ?? '',
    // Com cStat e sem nProt (retorno de rejeição), o protocolo fica, para a situação saber que não houve autorização.
    ...(infProt?.nProt || infProt?.cStat
      ? { prot: { nProt: infProt.nProt ?? '', dhRecbto: infProt.dhRecbto ?? '', cStat: infProt.cStat ?? '' } }
      : {}),
    qrCode: nfe.infNFeSupl?.qrCode ?? '',
    urlChave: nfe.infNFeSupl?.urlChave ?? '',
  };
}

/** Lê o `nfeProc` (ou o `NFe` ainda sem protocolo) para o modelo de visualização dos layouts. */
export function readNota(xml: string): NotaView {
  const doc = parse(xml);
  const { root, value } = decodeAs<TNfeProc | TNFe>(
    doc,
    [nfeProcElement as never, NFeElement as never],
    'nfeProc ou NFe',
  );
  const proc = root === 'nfeProc' ? (value as TNfeProc) : undefined;
  const nfe = proc ? proc.NFe : (value as TNFe);
  if (!nfe?.infNFe?.ide || !nfe.infNFe.emit || !nfe.infNFe.total?.ICMSTot) {
    throw new ErroDa('campo_ausente', 'NF-e sem infNFe, ide, emit ou total');
  }
  return vista('NF-e', () => view(nfe, proc));
}
