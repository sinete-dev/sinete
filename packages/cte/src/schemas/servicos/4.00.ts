// biome-ignore-all format: código gerado
// biome-ignore-all lint: código gerado
/**
 * GERADO por tools/xsd-codegen a partir de PL_CTe_400_NT2026.005_RTC_SN_1.01. Não edite: rode `bun run --cwd tools/xsd-codegen gen`.
 *
 * Consultas do CT-e 4.00: status do serviço (consStatServCTe) e situação (consSitCTe, cujo retorno traz protCTe e procEventoCTe como xs:any bruto em $any).
 *
 * Fontes (conteúdo oficial, sha256 em tools/xsd-codegen/xsd/<pacote>/SOURCE.md):
 * - cte/PL_CTe_400_NT2026.005_RTC_SN_1.01 (PL_CTe_400_NT2026.005 RTC SN_1.01.zip)
 */
import type { ComplexType, DescricaoModuloSchema, ElementoRaiz, SimpleType } from "@sinete/schemas";

/** Proveniência deste módulo. */
export const schema: DescricaoModuloSchema = {
  "subpath": "cte/servicos/4.00",
  "documento": "cte",
  "pl": "PL_CTe_400_NT2026.005_RTC_SN_1.01",
  "fontes": [
    {
      "pacote": "cte/PL_CTe_400_NT2026.005_RTC_SN_1.01",
      "arquivo": "PL_CTe_400_NT2026.005 RTC SN_1.01.zip",
      "sha256": "e2a29a7123e4eaf45b0409a1b6b6a74463579e646a78665eaccf0443dfd3a21e",
      "url": "https://dfe-portal.svrs.rs.gov.br/CTE/DownloadArquivoEstatico/?sistema=CTE&tipoArquivo=2&nomeArquivo=PL_CTe_400_NT2026.005%20RTC%20SN_1.01.zip"
    }
  ]
};

// ---------- tipos ----------

/**
 * Tipo Ambiente
 * xsd:TAmb
 */
export type TAmb = "1" | "2";

/**
 * Tipo Código da UF da tabela do IBGE
 * xsd:TCodUfIBGE
 */
export type TCodUfIBGE = "11" | "12" | "13" | "14" | "15" | "16" | "17" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "31" | "32" | "33" | "35" | "41" | "42" | "43" | "50" | "51" | "52" | "53";

/**
 * Tipo Pedido de Consulta do Status do Serviço CTe
 * xsd: TConsStatServ
 */
export type TConsStatServ = {
  /** @attribute xsd:TVerConsStat, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Código da UF a ser verificado o status
   * Utilizar a Tabela do IBGE.
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * Serviço Solicitado
   * xsd:TServ, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xServ: string;
};

/**
 * Tipo Resultado da Consulta do Status do Serviço CTe
 * xsd: TRetConsStatServ
 */
export type TRetConsStatServ = {
  /** @attribute xsd:TVerConsStat, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que processou o CT-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Código do status da mensagem enviada.
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do serviço solicitado.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * Código da UF responsável pelo serviço
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  /**
   * AAAA-MM-DDTHH:MM:SS TZD
   * xsd:TDateTimeUTC
   */
  dhRecbto: string;
  /**
   * Tempo médio de resposta do serviço (em segundos) dos últimos 5 minutos
   * pattern `[0-9]{1,4}`
   */
  tMed?: string;
  /**
   * AAAA-MM-DDTHH:MM:SSDeve ser preenchida com data e hora previstas para o retorno dos serviços prestados.
   * xsd:TDateTimeUTC
   */
  dhRetorno?: string;
  /**
   * Campo observação utilizado para incluir informações ao contribuinte
   * tamanho 1..255
   */
  xObs?: string;
};

/**
 * Tipo Pedido de Consulta da Situação Atual do Conhecimento de Transporte eletrônico
 * xsd: TConsSitCTe
 */
export type TConsSitCTe = {
  /** @attribute xsd:TVerConsSitCTe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Serviço Solicitado
   * xsd:TServ, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xServ: string;
  /**
   * Chaves de acesso da CT-e
   * xsd:TChDFe, tamanho 0..44, pattern `[0-9]{6}[A-Z0-9]{12}[0-9]{26}`
   */
  chCTe: string;
};

/** xsd: tipo anônimo de TRetConsSitCTe.protCTe */
export type TRetConsSitCTe_protCTe = {
  /** @attribute */
  versao: "1.03" | "1.04" | "2.00" | "3.00" | "4.00";
  /** Conteúdo de `xs:any` (processContents skip), como XML bruto em ordem. */
  $any: string[];
};

/** xsd: tipo anônimo de TRetConsSitCTe.procEventoCTe */
export type TRetConsSitCTe_procEventoCTe = {
  /** @attribute */
  versao: "1.04" | "2.00" | "3.00" | "4.00";
  /** Conteúdo de `xs:any` (processContents skip), como XML bruto em ordem. */
  $any: string[];
};

/**
 * Tipo Retorno de Pedido de Consulta da Situação Atual do Conhecimento de Transporte eletrônico
 * xsd: TRetConsSitCTe
 */
export type TRetConsSitCTe = {
  /** @attribute xsd:TVerConsSitCTe, pattern `4\.00` */
  versao: string;
  /**
   * Identificação do Ambiente:
   * 1 - Produção
   * 2 - Homologação
   * xsd:TAmb
   */
  tpAmb: TAmb;
  /**
   * Versão do Aplicativo que processou o CT-e
   * xsd:TVerAplic, tamanho 1..20, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  verAplic: string;
  /**
   * Código do status da mensagem enviada.
   * xsd:TStat, pattern `[0-9]{3,4}`
   */
  cStat: string;
  /**
   * Descrição literal do status do serviço solicitado.
   * xsd:TMotivo, tamanho 1..255, pattern `[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}`
   */
  xMotivo: string;
  /**
   * código da UF de atendimento
   * xsd:TCodUfIBGE
   */
  cUF: TCodUfIBGE;
  protCTe?: TRetConsSitCTe_protCTe;
  /** ocorre 0..n */
  procEventoCTe?: TRetConsSitCTe_procEventoCTe[];
};


// ---------- descritores de tipo simples ----------
const st$0: SimpleType = { b: "string", p: [["4\\.00"]], nm: "TVerConsStat" };
const st_TAmb: SimpleType = { b: "string", e: ["1","2"], nm: "TAmb" };
const st_TCodUfIBGE: SimpleType = { b: "string", e: ["11","12","13","14","15","16","17","21","22","23","24","25","26","27","28","29","31","32","33","35","41","42","43","50","51","52","53"], nm: "TCodUfIBGE" };
const st_TServ: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], nm: "TServ" };
const st$1: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, ws: "c", nm: "TVerAplic" };
const st_TStat: SimpleType = { b: "string", p: [["[0-9]{3,4}"]], nm: "TStat" };
const st_TMotivo: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 255, nm: "TMotivo" };
const st_TDateTimeUTC: SimpleType = { b: "string", p: [["(((20(([02468][048])|([13579][26]))-02-29))|(20[0-9][0-9])-((((0[1-9])|(1[0-2]))-((0[1-9])|(1\\d)|(2[0-8])))|((((0[13578])|(1[02]))-31)|(((0[1,3-9])|(1[0-2]))-(29|30)))))T(20|21|22|23|[0-1]\\d):[0-5]\\d:[0-5]\\d([\\-,\\+](0[0-9]|10|11):00|([\\+](12):00))"]], nm: "TDateTimeUTC" };
const st$2: SimpleType = { b: "integer", p: [["[0-9]{1,4}"]] };
const st$3: SimpleType = { b: "string", mn: 1, mx: 255, ws: "c" };
const st$4: SimpleType = { b: "string", p: [["4\\.00"]], nm: "TVerConsSitCTe" };
const st_TChDFe: SimpleType = { b: "string", p: [["[0-9]{6}[A-Z0-9]{12}[0-9]{26}"]], mx: 44, nm: "TChDFe" };
const st_TVerAplic: SimpleType = { b: "string", p: [["[!-ÿ]{1}[ -ÿ]{0,}[!-ÿ]{1}|[!-ÿ]{1}"]], mn: 1, mx: 20, nm: "TVerAplic" };
const st$5: SimpleType = { b: "string", e: ["1.03","1.04","2.00","3.00","4.00"] };
const st$6: SimpleType = { b: "string", e: ["1.04","2.00","3.00","4.00"] };

// ---------- descritores de tipo complexo (ordem do XSD) ----------
export const TConsStatServ: ComplexType<TConsStatServ> = { id: "TConsStatServ", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$0, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "cUF", t: st_TCodUfIBGE }, { e: "xServ", t: st_TServ }] } };
export const TRetConsStatServ: ComplexType<TRetConsStatServ> = { id: "TRetConsStatServ", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$0, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st$1 }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "cUF", t: st_TCodUfIBGE }, { e: "dhRecbto", t: st_TDateTimeUTC }, { e: "tMed", t: st$2, n: 0 }, { e: "dhRetorno", t: st_TDateTimeUTC, n: 0 }, { e: "xObs", t: st$3, n: 0 }] } };
export const TConsSitCTe: ComplexType<TConsSitCTe> = { id: "TConsSitCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$4, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "xServ", t: st_TServ }, { e: "chCTe", t: st_TChDFe }] } };
export const TRetConsSitCTe_protCTe: ComplexType<TRetConsSitCTe_protCTe> = { id: "TRetConsSitCTe.protCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$5, r: 1 }], c: { g: "s", i: [{ w: 1 }] } };
export const TRetConsSitCTe_procEventoCTe: ComplexType<TRetConsSitCTe_procEventoCTe> = { id: "TRetConsSitCTe.procEventoCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$6, r: 1 }], c: { g: "s", i: [{ w: 1 }] } };
export const TRetConsSitCTe: ComplexType<TRetConsSitCTe> = { id: "TRetConsSitCTe", ns: "http://www.portalfiscal.inf.br/cte", a: [{ a: "versao", t: st$4, r: 1 }], c: { g: "s", i: [{ e: "tpAmb", t: st_TAmb }, { e: "verAplic", t: st_TVerAplic }, { e: "cStat", t: st_TStat }, { e: "xMotivo", t: st_TMotivo }, { e: "cUF", t: st_TCodUfIBGE }, { e: "protCTe", t: TRetConsSitCTe_protCTe, n: 0 }, { e: "procEventoCTe", t: TRetConsSitCTe_procEventoCTe, n: 0, x: -1 }] } };

// ---------- elementos raiz ----------
/** Elemento raiz `consStatServCTe` (tipo TConsStatServ). */
export const consStatServCTeElement: ElementoRaiz<TConsStatServ> = { nome: "consStatServCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TConsStatServ };
/** Elemento raiz `retConsStatServCTe` (tipo TRetConsStatServ). */
export const retConsStatServCTeElement: ElementoRaiz<TRetConsStatServ> = { nome: "retConsStatServCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetConsStatServ };
/** Elemento raiz `consSitCTe` (tipo TConsSitCTe). */
export const consSitCTeElement: ElementoRaiz<TConsSitCTe> = { nome: "consSitCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TConsSitCTe };
/** Elemento raiz `retConsSitCTe` (tipo TRetConsSitCTe). */
export const retConsSitCTeElement: ElementoRaiz<TRetConsSitCTe> = { nome: "retConsSitCTe", ns: "http://www.portalfiscal.inf.br/cte", tipo: TRetConsSitCTe };
