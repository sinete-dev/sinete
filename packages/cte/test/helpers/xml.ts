/** XML sintético do CT-e 4.00 para os testes de schema. CNPJ zerado, nomes e chaves inventados. */
import { prestador } from '../../../mdfe/test/helpers/mdfe.ts';

export const CTE = 'http://www.portalfiscal.inf.br/cte';
export const CHAVE = '35261200000000000000570010000000011000000010';

// O endereço sintético é o da fixture do MDF-e, a mesma dos testes daquele pacote.
const e = prestador().emitente.endereco;
const endereco = `<xLgr>${e.xLgr}</xLgr><nro>${e.nro}</nro><xBairro>${e.xBairro}</xBairro><cMun>${e.cMun}</cMun><xMun>${e.xMun}</xMun><UF>${e.UF}</UF>`;

/** Assinatura só com a forma que o schema pede: os valores não assinam nada. Sem tag vazia, como na C14N. */
export function assinaturaDeForma(id: string): string {
  const b64 = (n: number): string => Buffer.alloc(n, 1).toString('base64');
  const alg = 'http://www.w3.org/2000/09/xmldsig#';
  return `<Signature xmlns="${alg}"><SignedInfo><CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></CanonicalizationMethod><SignatureMethod Algorithm="${alg}rsa-sha1"></SignatureMethod><Reference URI="#${id}"><Transforms><Transform Algorithm="${alg}enveloped-signature"></Transform><Transform Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></Transform></Transforms><DigestMethod Algorithm="${alg}sha1"></DigestMethod><DigestValue>${b64(20)}</DigestValue></Reference></SignedInfo><SignatureValue>${b64(256)}</SignatureValue><KeyInfo><X509Data><X509Certificate>${b64(300)}</X509Certificate></X509Data></KeyInfo></Signature>`;
}

export const RODO = '<rodo><RNTRC>12345678</RNTRC></rodo>';

/** CT-e normal com ICMS 00. `modal` é o conteúdo do infModal. */
export function cteXml(modal: string = RODO, tpModal = '01'): string {
  return `<CTe xmlns="${CTE}"><infCte Id="CTe${CHAVE}" versao="4.00"><ide><cUF>35</cUF><cCT>00000001</cCT><CFOP>5353</CFOP><natOp>PRESTACAO DE SERVICO DE TRANSPORTE</natOp><mod>57</mod><serie>1</serie><nCT>1</nCT><dhEmi>2026-12-23T10:00:00-03:00</dhEmi><tpImp>1</tpImp><tpEmis>1</tpEmis><cDV>0</cDV><tpAmb>2</tpAmb><tpCTe>0</tpCTe><procEmi>0</procEmi><verProc>sinete</verProc><cMunEnv>3550308</cMunEnv><xMunEnv>SAO PAULO</xMunEnv><UFEnv>SP</UFEnv><modal>${tpModal}</modal><tpServ>0</tpServ><cMunIni>3550308</cMunIni><xMunIni>SAO PAULO</xMunIni><UFIni>SP</UFIni><cMunFim>3509502</cMunFim><xMunFim>CAMPINAS</xMunFim><UFFim>SP</UFFim><retira>1</retira><indIEToma>1</indIEToma><toma3><toma>0</toma></toma3></ide><emit><CNPJ>00000000000000</CNPJ><IE>000000000000</IE><xNome>TRANSPORTADORA SINTETICA</xNome><enderEmit>${endereco}</enderEmit><CRT>3</CRT></emit><rem><CNPJ>00000000000000</CNPJ><IE>000000000000</IE><xNome>REMETENTE SINTETICO</xNome><enderReme>${endereco}</enderReme></rem><dest><CPF>00000000000</CPF><xNome>DESTINATARIO SINTETICO</xNome><enderDest>${endereco}</enderDest></dest><vPrest><vTPrest>100.00</vTPrest><vRec>100.00</vRec><Comp><xNome>FRETE PESO</xNome><vComp>100.00</vComp></Comp></vPrest><imp><ICMS><ICMS00><CST>00</CST><vBC>100.00</vBC><pICMS>12.00</pICMS><vICMS>12.00</vICMS></ICMS00></ICMS></imp><infCTeNorm><infCarga><vCarga>1000.00</vCarga><proPred>CARGA SINTETICA</proPred><infQ><cUnid>01</cUnid><tpMed>PESO BRUTO</tpMed><qCarga>10.0000</qCarga></infQ></infCarga><infDoc><infNFe><chave>35261200000000000000550010000000011000000011</chave></infNFe></infDoc><infModal versaoModal="4.00">${modal}</infModal></infCTeNorm></infCte><infCTeSupl><qrCodCTe>https://dfe-portal.svrs.rs.gov.br/cte/qrCode?chCTe=${CHAVE}&amp;tpAmb=2</qrCodCTe></infCTeSupl>${assinaturaDeForma(`CTe${CHAVE}`)}</CTe>`;
}

function trecho(xml: string, re: RegExp): string {
  const [achado] = re.exec(xml) ?? [];
  if (achado === undefined) throw new Error(`fixture do CT-e sem ${re}`);
  return achado;
}

/** CT-e Simplificado com uma prestação e uma NF-e, tirado do normal: o que os dois têm igual não se repete aqui. */
export function cteSimpXml(modal: string = RODO, tpModal = '01'): string {
  const n = cteXml(modal, tpModal);
  const parte = (re: RegExp): string => trecho(n, re);
  const ide = parte(/<ide>.*<\/ide>/)
    .replace('<tpCTe>0<', '<tpCTe>5<')
    .replace(/<cMunIni>.*?<\/xMunIni>/, '')
    .replace(/<cMunFim>.*?<\/xMunFim>/, '')
    .replace(/<indIEToma>.*<\/toma3>/, '');
  const toma = `<toma><toma>0</toma><indIEToma>1</indIEToma><CNPJ>00000000000000</CNPJ><IE>000000000000</IE><xNome>TOMADOR SINTETICO</xNome><enderToma>${endereco}</enderToma></toma>`;
  const det = `<det nItem="1"><cMunIni>3550308</cMunIni><xMunIni>SAO PAULO</xMunIni><cMunFim>3509502</cMunFim><xMunFim>CAMPINAS</xMunFim><vPrest>100.00</vPrest><vRec>100.00</vRec><infNFe><chNFe>35261200000000000000550010000000011000000010</chNFe></infNFe></det>`;
  const corpo = [
    ide,
    parte(/<emit>.*<\/emit>/),
    toma,
    parte(/<infCarga>.*<\/infCarga>/).replace(/<tpMed>[^<]*</, '<tpMed>01<'),
    det,
    parte(/<infModal .*<\/infModal>/),
    parte(/<imp>.*<\/imp>/),
    '<total><vTPrest>100.00</vTPrest><vTRec>100.00</vTRec></total>',
  ].join('');
  const fim = n.slice(n.indexOf('</infCte>') + '</infCte>'.length).replace('</CTe>', '</CTeSimp>');
  return `<CTeSimp xmlns="${CTE}"><infCte Id="CTe${CHAVE}" versao="4.00">${corpo}</infCte>${fim}`;
}

export const RODO_OS =
  '<rodoOS><TAF>000000000001</TAF><veic><placa>AAA0A00</placa><UF>SP</UF></veic><infFretamento><tpFretamento>2</tpFretamento></infFretamento></rodoOS>';

/** Grupo infModal do CT-e OS. Fora do rodoviário ele não vai. */
export const modalOs = (conteudo: string = RODO_OS): string => `<infModal versaoModal="4.00">${conteudo}</infModal>`;

/** CT-e OS de transporte de pessoas, tirado do normal: o que os dois têm igual não se repete aqui. */
export function cteOsXml(modal: string = modalOs()): string {
  const n = cteXml();
  const chave = CHAVE.replace(/^(.{20})57/, '$167');
  const ide = trecho(n, /<ide>.*<\/ide>/)
    .replace('<mod>57<', '<mod>67<')
    .replace('<tpServ>0<', '<tpServ>6<')
    .replace(/<tpServ>.*$/, (s) => {
      const locais = trecho(s, /<cMunIni>.*<\/UFFim>/);
      return `<tpServ>6</tpServ><indIEToma>1</indIEToma>${locais}</ide>`;
    });
  const toma = `<toma><CNPJ>00000000000000</CNPJ><IE>000000000000</IE><xNome>TOMADOR SINTETICO</xNome><enderToma>${endereco}</enderToma></toma>`;
  const norma = `<infCTeNorm><infServico><xDescServ>FRETAMENTO CONTINUO</xDescServ><infQ><qCarga>40.0000</qCarga></infQ></infServico>${modal}</infCTeNorm>`;
  const corpo = [
    ide,
    trecho(n, /<emit>.*<\/emit>/),
    toma,
    trecho(n, /<vPrest>.*<\/vPrest>/),
    trecho(n, /<imp>.*<\/imp>/),
    norma,
  ];
  const fim = n.slice(n.indexOf('</infCte>') + '</infCte>'.length).replace('</CTe>', '</CTeOS>');
  return `<CTeOS xmlns="${CTE}" versao="4.00"><infCte Id="CTe${CHAVE}" versao="4.00">${corpo.join('')}</infCte>${fim}`.replaceAll(
    CHAVE,
    chave,
  );
}

/** eventoCTe com o detEvento dado. */
export function eventoXml(tpEvento: string, det: string): string {
  const id = `ID${tpEvento}${CHAVE}001`;
  return `<eventoCTe xmlns="${CTE}" versao="4.00"><infEvento Id="${id}"><cOrgao>35</cOrgao><tpAmb>2</tpAmb><CNPJ>00000000000000</CNPJ><chCTe>${CHAVE}</chCTe><dhEvento>2026-12-23T10:00:00-03:00</dhEvento><tpEvento>${tpEvento}</tpEvento><nSeqEvento>1</nSeqEvento><detEvento versaoEvento="4.00">${det}</detEvento></infEvento>${assinaturaDeForma(id)}</eventoCTe>`;
}
