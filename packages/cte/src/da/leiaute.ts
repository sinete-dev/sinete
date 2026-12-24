/**
 * DACTE e DACTE OS em A4 retrato (MOC CT-e 4.00, Anexo II, 5.1 a 5.11 e 6). O que não cabe na primeira folha continua nas
 * seguintes, que repetem o cabeçalho (2.12): nenhum documento originário, componente ou observação some.
 */

import type { DaOpcoes, Documento, ImagemDoDocumento, Pagina } from '@sinete/da';
import { lerImagem } from '@sinete/da';
import textos from '../data/dacte.json' with { type: 'json' };
import type { DocumentoDacte, PessoaDacte, VistaCte } from './entrada.ts';
import * as f from './formato.ts';
import type { QuadroDoModal, TabelaDacte } from './modal.ts';
import type { ServicoDoOs } from './os.ts';
import { alturaDaLinha, MINIMO, quebrar, Tela } from './tela.ts';

/** Cancelamento já conferido, para a marca d'água. */
export interface CancelamentoDacte {
  readonly nProt?: string;
  readonly dhRegEvento?: string;
}

export interface LeiauteOpcoes extends DaOpcoes {
  readonly canhoto?: boolean;
  readonly cancelamento?: CancelamentoDacte;
}

const LARGURA = 210;
const ALTURA = 297;
const X = 7;
const W = 196;
const TOPO = 7;
const FIM = 290;
/** Coluna da esquerda, do meio e do QR Code no cabeçalho. */
const COL = { esquerda: 62, meio: 98, qr: 36 } as const;
const CABECALHO = 55;
const ALTURA_DOC = 3.2;
const LINHA_OBS: number = alturaDaLinha(MINIMO + 0.5);
const TITULO = 3.4;

function identificacao(t: Tela, v: VistaCte, logo: ImagemDoDocumento | undefined, y: number): void {
  const e = v.emitente;
  t.caixa(X, y, COL.esquerda, 25);
  let x = X + 1;
  if (logo !== undefined) {
    const escala = Math.min(18 / logo.largura, 23 / logo.altura);
    const [w, h] = [logo.largura * escala, logo.altura * escala];
    t.ops.push({ t: 'imagem', x: x + (18 - w) / 2, y: y + 1 + (23 - h) / 2, w, h, imagem: 'logo' });
    x += 19;
  }
  const w = X + COL.esquerda - 1 - x;
  const centro = { alinhamento: 'centro' } as const;
  t.quadro = 'EMITENTE';
  t.bloco(e.nome, x, y + 1, w, 2, { ...centro, negrito: true, tamanho: 8, rotulo: 'NOME' });
  t.texto(`CNPJ/CPF ${f.documento(e.doc)}`, x, y + 6.3, w, centro);
  t.texto(`IE ${e.IE}`, x, y + 9, w, centro);
  t.bloco(e.endereco, x, y + 11.7, w, 3, { ...centro, rotulo: 'ENDEREÇO' });
  t.texto(`${e.municipio} - ${e.UF}`, x, y + 19.2, w, { ...centro, rotulo: 'MUNICÍPIO' });
  t.quadro = '';
  t.texto(
    [e.CEP && `CEP ${f.cep(e.CEP)}`, e.fone && `FONE ${f.fone(e.fone)}`].filter(Boolean).join('  '),
    x,
    y + 21.9,
    w,
    centro,
  );
}

/** Campo 2 do conteúdo variável (2.19): o protocolo, ou por que ele não está ali. */
function protocolo(v: VistaCte): string {
  const s = v.situacao;
  const semValor = v.ide.tpAmb === '2' ? textos.homologacao : undefined;
  if (s.tipo === 'autorizado' || s.tipo === 'cancelado') return `${s.nProt} ${f.dataHora(s.dhRecbto)}`.trim();
  return semValor ?? (s.tipo === 'offline' ? textos.offline : textos.semProtocolo);
}

function cabecalho(t: Tela, v: VistaCte, logo: ImagemDoDocumento | undefined, y: number, folha: string): void {
  const { ide } = v;
  identificacao(t, v, logo, y);
  const e = COL.esquerda;
  t.campo(X, y + 25, e, 7, 'TIPO DO CT-E', v.tpCTe);
  t.campo(X, y + 32, e, v.os === undefined ? 7 : 15, 'TIPO DO SERVIÇO', v.tpServ);
  if (v.os === undefined) {
    t.campo(X, y + 39, 20, 8, 'CT-E GLOBALIZADO', v.globalizado === undefined ? 'NÃO' : 'SIM');
    t.campo(X + 20, y + 39, e - 20, 8, 'INF. DO CT-E GLOBALIZADO', v.globalizado ?? '', { tamanho: 6 });
  }
  t.campo(X, y + 47, e, 8, 'CFOP - NATUREZA DA OPERAÇÃO', `${ide.CFOP} - ${ide.natOp}`);

  const m = X + e;
  t.caixa(m, y, 54, 10);
  const [nome, extenso, extenso2] =
    v.os === undefined
      ? ['DACTE', 'Documento Auxiliar do Conhecimento de Transporte Eletrônico']
      : ['DACTE OS', 'Documento Auxiliar do Conhecimento', 'de Transporte Eletrônico para Outros Serviços'];
  t.texto(nome, m, y + 0.8, 54, { negrito: true, tamanho: 10, alinhamento: 'centro' });
  const pequeno = { tamanho: 6, minimo: 5, alinhamento: 'centro' } as const;
  t.texto(extenso, m + 1, y + (extenso2 === undefined ? 6 : 4.8), 52, pequeno);
  if (extenso2 !== undefined) t.texto(extenso2, m + 1, y + 7.2, 52, pequeno);
  t.campo(m + 54, y, 30, 10, 'MODAL', (textos.modal as Readonly<Record<string, string>>)[ide.modal] ?? ide.modal, {
    negrito: true,
    alinhamento: 'centro',
  });
  t.campo(m + 84, y, 14, 10, 'FL', folha, { alinhamento: 'centro' });
  let x = m;
  for (const [rotulo, valor, w] of [
    ['MODELO', ide.mod, 11],
    ['SÉRIE', ide.serie, 10],
    ['NÚMERO', ide.nCT, 20],
    ['DATA E HORA DE EMISSÃO', f.dataHora(ide.dhEmi), 31],
    ['INSC. SUFRAMA DEST.', v.suframa, 26],
  ] as const) {
    t.campo(x, y + 10, w, 8, rotulo, valor);
    x += w;
  }
  t.caixa(m, y + 18, COL.meio, 17);
  t.barras(v.chave, m, y + 19, COL.meio, 15);
  t.campo(m, y + 35, COL.meio, 7, 'CHAVE DE ACESSO', f.chave(v.chave), { alinhamento: 'centro' });
  // Em homologação, o campo do protocolo cresce para o aviso caber embaixo do número (2.20).
  const avisoEmbaixo = v.ide.tpAmb === '2' && protocolo(v) !== textos.homologacao;
  const hConsulta = avisoEmbaixo ? 3.8 : 5;
  const yProtocolo = y + 42 + hConsulta;
  t.caixa(m, y + 42, COL.meio, hConsulta);
  t.texto(`Consulta em ${textos.consulta}`, m, y + 42 + (hConsulta - 3) / 2, COL.meio, {
    negrito: true,
    alinhamento: 'centro',
  });
  if (avisoEmbaixo) {
    t.texto(textos.homologacao, m, yProtocolo + 6.3, COL.meio, { negrito: true, alinhamento: 'centro' });
  }
  t.campo(m, yProtocolo, COL.meio, 13 - hConsulta, 'PROTOCOLO DE AUTORIZAÇÃO DE USO', protocolo(v), {
    alinhamento: 'centro',
    negrito: v.situacao.tipo === 'offline' || v.situacao.tipo === 'sem-protocolo',
  });

  const q = m + COL.meio;
  t.caixa(q, y, COL.qr, CABECALHO);
  if (v.qrCode !== '') t.qr(v.qrCode, q + 1, y + (CABECALHO - COL.qr) / 2, COL.qr - 2);
}

function canhoto(t: Tela, v: VistaCte): number {
  const y = TOPO;
  t.titulo(textos.canhoto, X, y, W);
  t.campo(X, y + TITULO, 58, 7, 'NOME', '');
  t.campo(X, y + TITULO + 7, 58, 7, 'RG', '');
  t.campo(X + 58, y + TITULO, 58, 14, 'ASSINATURA / CARIMBO', '');
  t.campo(X + 116, y + TITULO, 44, 7, 'TÉRMINO DA PRESTAÇÃO - DATA/HORA', '');
  t.campo(X + 116, y + TITULO + 7, 44, 7, 'INÍCIO DA PRESTAÇÃO - DATA/HORA', '');
  t.campo(X + 160, y + TITULO, 36, 7, 'CT-E Nº', v.ide.nCT);
  t.campo(X + 160, y + TITULO + 7, 36, 7, 'SÉRIE', v.ide.serie);
  t.linha(X, y + TITULO + 15.5, X + W, y + TITULO + 15.5, 1);
  return y + TITULO + 17;
}

const LINHA = 3.2;
/**
 * Linhas do endereço. O leiaute deixa passar de 400 caracteres: o quadro cresce até três linhas, para a primeira folha
 * ter sempre lugar para os documentos, e o endereço maior vai inteiro para as observações.
 */
const LINHAS_DO_ENDERECO = 3;
const alturaExtra = (linhas: number): number => (Math.min(LINHAS_DO_ENDERECO, Math.max(1, linhas)) - 1) * LINHA;
const RECUO_DO_ENDERECO = 15;
/** Largura do endereço nos quadros de meia folha e no do tomador. */
const ENDERECO = { meio: W / 2 - 2 - RECUO_DO_ENDERECO, inteiro: W - 60 } as const;

const linhasDoEndereco = (p: PessoaDacte | undefined, w: number): string[] => quebrar(p?.endereco ?? '', w, 7);

function endereco(t: Tela, p: PessoaDacte | undefined, x: number, y: number, w: number): void {
  t.texto('ENDEREÇO:', x, y + 0.25, RECUO_DO_ENDERECO, { tamanho: 6 });
  t.linhas(p?.endereco ?? '', linhasDoEndereco(p, w), x + RECUO_DO_ENDERECO, y, w, LINHAS_DO_ENDERECO, LINHA, {
    rotulo: 'ENDEREÇO',
  });
}

/** Quadro de um participante. `extra` é a altura a mais do endereço, a mesma nos dois lados. */
function participante(t: Tela, rotulo: string, p: PessoaDacte | undefined, x: number, y: number, extra: number): void {
  const w = W / 2 - 2;
  t.par(`${rotulo}:`, p?.nome ?? '', x, y, w);
  t.quadro = rotulo;
  endereco(t, p, x, y + LINHA, ENDERECO.meio);
  const b = y + extra;
  t.par('MUNICÍPIO:', p?.municipio ?? '', x, b + LINHA * 2, 68);
  t.par('CEP:', f.cep(p?.CEP ?? ''), x + 70, b + LINHA * 2, w - 70);
  t.par('CNPJ/CPF:', f.documento(p?.doc ?? ''), x, b + LINHA * 3, 50);
  t.par('IE:', p?.IE ?? '', x + 52, b + LINHA * 3, w - 52);
  t.par('UF:', p?.UF ?? '', x, b + LINHA * 4, 14);
  t.par('PAÍS:', p?.pais ?? '', x + 15, b + LINHA * 4, 50);
  t.par('FONE:', f.fone(p?.fone ?? ''), x + 66, b + LINHA * 4, w - 66);
  t.quadro = '';
}

function dupla(
  t: Tela,
  y: number,
  a: readonly [string, PessoaDacte | undefined],
  b: readonly [string, PessoaDacte | undefined],
): number {
  const extra = alturaExtra(Math.max(...[a[1], b[1]].map((p) => linhasDoEndereco(p, ENDERECO.meio).length)));
  const h = LINHA * 5 + extra + 1;
  t.caixa(X, y, W / 2, h);
  t.caixa(X + W / 2, y, W / 2, h);
  participante(t, a[0], a[1], X + 1, y + 0.7, extra);
  participante(t, b[0], b[1], X + W / 2 + 1, y + 0.7, extra);
  return y + h;
}

function tomador(t: Tela, v: VistaCte, y: number): number {
  const p = v.tomador;
  const extra = alturaExtra(linhasDoEndereco(p, ENDERECO.inteiro).length);
  const h = LINHA * 3 + extra + 1;
  t.caixa(X, y, W, h);
  const x = X + 1;
  const l = y + 0.7;
  const papel = v.papelDoTomador === undefined ? '' : ` (${v.papelDoTomador})`;
  t.par(`TOMADOR DO SERVIÇO${papel}:`, p?.nome ?? '', x, l, 108);
  t.quadro = 'TOMADOR';
  t.par('MUNICÍPIO:', p?.municipio ?? '', x + 110, l, 54);
  t.par('CEP:', f.cep(p?.CEP ?? ''), x + 166, l, 28);
  endereco(t, p, x, l + LINHA, ENDERECO.inteiro);
  t.par('UF:', p?.UF ?? '', x + 154, l + LINHA, 12);
  t.par('PAÍS:', p?.pais ?? '', x + 166, l + LINHA, 28);
  const b = l + LINHA * 2 + extra;
  t.par('CNPJ/CPF:', f.documento(p?.doc ?? ''), x, b, 60);
  t.par('IE:', p?.IE ?? '', x + 62, b, 46);
  t.par('FONE:', f.fone(p?.fone ?? ''), x + 110, b, 54);
  t.quadro = '';
  return y + h;
}

function carga(t: Tela, v: VistaCte, y: number): number {
  const c = v.carga;
  t.campo(X, y, 80, 8, 'PRODUTO PREDOMINANTE', c.produto);
  t.campo(X + 80, y, 66, 8, 'OUTRAS CARACTERÍSTICAS DA CARGA', c.outras);
  t.campo(X + 146, y, 50, 8, 'VALOR TOTAL DA CARGA', c.valor, { alinhamento: 'direita' });
  (
    [
      ['PESO BRUTO (KG)', c.bruto],
      ['PESO BASE CÁLCULO (KG)', c.baseCalculo],
      ['PESO AFERIDO (KG)', c.aferido],
      ['CUBAGEM (M³)', c.cubagem],
      ['QTDE. DE VOLUMES (UN)', c.volumes],
    ] as const
  ).forEach(([rotulo, valor], i) => {
    t.campo(X + (i * W) / 5, y + 8, W / 5, 8, rotulo, valor, { alinhamento: 'direita' });
  });
  return y + 16;
}

/** Informações da prestação do serviço, no lugar da carga. */
function servico(t: Tela, { quantidade, descricao }: ServicoDoOs, y: number): number {
  t.titulo('INFORMAÇÕES DA PRESTAÇÃO DO SERVIÇO', X, y, W);
  t.campo(X, y + TITULO, 36, 8, 'QUANTIDADE', quantidade);
  t.campo(X + 36, y + TITULO, W - 36, 8, 'DESCRIÇÃO DO SERVIÇO PRESTADO', descricao);
  return y + TITULO + 8;
}

type Componentes = VistaCte['componentes'];
const LINHAS_DE_COMPONENTES = 4;

/** Grade de quatro colunas de nome e valor. */
function componentes(t: Tela, itens: Componentes, y: number, w: number): void {
  const cw = w / 4;
  itens.forEach(([nome, valor], i) => {
    const x = X + (i % 4) * cw;
    const l = y + Math.floor(i / 4) * LINHA;
    t.texto(nome, x + 1, l, cw - 20, { minimo: 4 });
    t.texto(valor, x + cw - 19, l, 18, { alinhamento: 'direita', minimo: 5 });
  });
}

function prestacao(t: Tela, v: VistaCte, y: number): number {
  t.titulo('COMPONENTES DO VALOR DA PRESTAÇÃO DO SERVIÇO', X, y, W);
  const h = 15;
  const w = W - 40;
  t.caixa(X, y + TITULO, w, h);
  for (let i = 1; i < 4; i++) t.linha(X + (i * w) / 4, y + TITULO, X + (i * w) / 4, y + TITULO + h);
  componentes(t, v.componentes.slice(0, LINHAS_DE_COMPONENTES * 4), y + TITULO + 1, w);
  const direita = { alinhamento: 'direita', negrito: true } as const;
  t.campo(X + w, y + TITULO, 40, h / 2, 'VALOR TOTAL DA PRESTAÇÃO DO SERVIÇO', v.vTPrest, direita);
  t.campo(X + w, y + TITULO + h / 2, 40, h / 2, 'VALOR A RECEBER', v.vRec, direita);
  return y + TITULO + h;
}

function imposto(t: Tela, v: VistaCte, y: number): number {
  t.titulo('INFORMAÇÕES RELATIVAS AO IMPOSTO', X, y, W);
  t.campo(X, y + TITULO, 92, 8, 'CLASSIFICAÇÃO TRIBUTÁRIA DO SERVIÇO', v.icms.cst, { tamanho: 7 });
  (
    [
      ['BASE DE CÁLCULO', v.icms.base],
      ['ALÍQUOTA DO ICMS', v.icms.aliquota],
      ['VALOR DO ICMS', v.icms.valor],
      ['% RED. BC. CALC.', v.icms.reducao],
    ] as const
  ).forEach(([rotulo, valor], i) => {
    t.campo(X + 92 + i * 26, y + TITULO, 26, 8, rotulo, valor, { alinhamento: 'direita' });
  });
  return y + TITULO + 8;
}

const LARGURA_DO_TIPO = 30;
const LARGURA_DO_NUMERO = 32;
/** O tipo e o número do documento quebram: são texto livre, de até 100 e 30 caracteres, e o que corta aqui não volta. */
const linhasDoTipo = (d: DocumentoDacte): string[] => quebrar(d.tipo, LARGURA_DO_TIPO, 7);
const linhasDoNumero = (d: DocumentoDacte): string[] => quebrar(d.numero, LARGURA_DO_NUMERO, 7);
const linhasDoDocumento = (d: DocumentoDacte): number => Math.max(1, linhasDoTipo(d).length, linhasDoNumero(d).length);

const alturaDoDocumento = (d: DocumentoDacte | undefined): number =>
  d === undefined ? 0 : ALTURA_DOC * (linhasDoDocumento(d) + (d.chave === undefined ? 0 : 1));

/** Altura de uma linha da tabela, que tem dois documentos lado a lado. */
const alturaDoPar = (docs: readonly DocumentoDacte[], i: number): number =>
  Math.max(alturaDoDocumento(docs[i]), alturaDoDocumento(docs[i + 1])) + 1.2;

const CABECALHO_DOCS: number = TITULO + 3.4;

/** Quantos documentos, de dois em dois, cabem na altura dada, e a altura que eles usam. */
function cabem(docs: readonly DocumentoDacte[], altura: number): { readonly n: number; readonly usada: number } {
  let usada = 0;
  let n = 0;
  while (n < docs.length && usada + alturaDoPar(docs, n) <= altura) {
    usada += alturaDoPar(docs, n);
    n += 2;
  }
  return { n: Math.min(n, docs.length), usada };
}

/** Tabela dos documentos originários na altura dada, já com o título. Uma linha tracejada separa os itens (2.8). */
function documentos(t: Tela, docs: readonly DocumentoDacte[], y: number, h: number): void {
  t.titulo('DOCUMENTOS ORIGINÁRIOS', X, y, W);
  const metade = W / 2;
  for (const x of [X, X + metade]) {
    t.caixa(x, y + TITULO, metade, h - TITULO);
    t.texto('TP DOC.', x + 1, y + TITULO + 0.6, 29, { tamanho: 6 });
    t.texto('CNPJ/CPF EMITENTE', x + 32, y + TITULO + 0.6, 32, { tamanho: 6 });
    t.texto('SÉRIE/Nº DOCUMENTO', x + 65, y + TITULO + 0.6, 32, { tamanho: 6 });
  }
  let l = y + CABECALHO_DOCS;
  for (let i = 0; i < docs.length; i += 2) {
    [docs[i], docs[i + 1]].forEach((d, lado) => {
      if (d === undefined) return;
      const x = X + lado * metade;
      linhasDoTipo(d).forEach((s, k) => {
        t.texto(s, x + 1, l + k * ALTURA_DOC, LARGURA_DO_TIPO);
      });
      linhasDoNumero(d).forEach((s, k) => {
        t.texto(s, x + 65, l + k * ALTURA_DOC, LARGURA_DO_NUMERO);
      });
      t.texto(f.documento(d.emitente), x + 32, l, 32);
      if (d.chave !== undefined) t.texto(f.chave(d.chave), x + 1, l + linhasDoDocumento(d) * ALTURA_DOC, metade - 2);
    });
    l += alturaDoPar(docs, i);
    if (i + 2 < docs.length) t.linha(X, l - 0.7, X + W, l - 0.7, 0.5);
  }
}

function fluxo(t: Tela, v: VistaCte, y: number): number {
  t.titulo('PREVISÃO DO FLUXO DA CARGA', X, y, W);
  const w = W / 3;
  const { origem, passagem, destino } = v.fluxo;
  t.campo(X, y + TITULO, w, 7.5, 'SIGLA OU CÓD. INT. DA FILIAL/PORTO/ESTAÇÃO/AEROPORTO DE ORIGEM', origem, {
    rotulo: 'ORIGEM DO FLUXO',
  });
  t.campo(X + w, y + TITULO, w, 7.5, 'SIGLA OU CÓD. INT. DA FILIAL/PORTO/ESTAÇÃO/AEROPORTO DE PASSAGEM', passagem, {
    rotulo: 'PASSAGENS DO FLUXO',
  });
  t.campo(X + 2 * w, y + TITULO, w, 7.5, 'SIGLA OU CÓD. INT. DA FILIAL/PORTO/ESTAÇÃO/AEROPORTO DE DESTINO', destino, {
    rotulo: 'DESTINO DO FLUXO',
  });
  return y + TITULO + 7.5;
}

const TAMANHO_OBS: number = MINIMO + 0.5;

function paragrafo(t: Tela, linhas: readonly string[], x: number, y: number, w: number): void {
  linhas.forEach((l, i) => {
    t.texto(l, x, y + i * LINHA_OBS, w, { tamanho: TAMANHO_OBS });
  });
}

/** Linhas de texto numa caixa de `n` linhas. O que não coube volta para a folha seguinte. */
function quadroDeTexto(
  t: Tela,
  titulo: string,
  linhas: readonly string[],
  x: number,
  y: number,
  w: number,
  h: number,
): readonly string[] {
  t.titulo(titulo, x, y, w);
  t.caixa(x, y + TITULO, w, h - TITULO);
  const n = Math.floor((h - TITULO - 1) / LINHA_OBS);
  // A última linha avisa que o texto continua.
  const cabe = linhas.length <= n ? linhas.length : n - 1;
  paragrafo(t, linhas.slice(0, cabe), x + 1, y + TITULO + 0.7, w - 2);
  if (cabe < linhas.length) {
    t.texto('CONTINUA NA PRÓXIMA FOLHA', x + 1, y + TITULO + 0.7 + cabe * LINHA_OBS, w - 2, {
      tamanho: MINIMO,
      negrito: true,
    });
  }
  return linhas.slice(cabe);
}

const alturaDaTabela = (linhas: number): number => TITULO + (linhas + 1) * LINHA + 1;
const linhasNaAltura = (h: number): number => Math.floor((h - TITULO - 1) / LINHA) - 1;

function desenharTabela(t: Tela, { titulo, colunas, linhas, item }: TabelaDacte, y: number): number {
  const h = alturaDaTabela(linhas.length);
  t.titulo(titulo, X, y, W);
  t.caixa(X, y + TITULO, W, h - TITULO);
  [colunas.map(([nome]) => nome), ...linhas].forEach((celulas, i) => {
    let x = X + 1;
    t.quadro = item === undefined || i === 0 ? '' : `${item} ${celulas[0]}`;
    for (const [j, [nome, w, direita]] of colunas.entries()) {
      const estilo =
        i === 0 ? { tamanho: 6, negrito: true } : { minimo: 5, ...(item === undefined ? {} : { rotulo: nome }) };
      const alinhamento = direita ? 'direita' : 'esquerda';
      t.texto(celulas[j] ?? '', x, y + TITULO + 0.6 + i * LINHA, w - 2, { ...estilo, alinhamento });
      x += w;
    }
  });
  t.quadro = '';
  return y + h;
}

const veiculosNovos = (linhas: VistaCte['veiculosNovos']): TabelaDacte => ({
  titulo: 'VEÍCULOS NOVOS TRANSPORTADOS',
  colunas: [
    ['CHASSI', 35],
    // Até 45 caracteres: código e descrição.
    ['COR', 80],
    ['MODELO', 21],
    ['VALOR UNITÁRIO', 30, true],
    ['FRETE UNITÁRIO', 30, true],
  ],
  linhas,
});

const ALTURA_DO_CAMPO = 7;

function quadrosDoModal(t: Tela, quadros: readonly QuadroDoModal[], y: number): number {
  let l = y;
  for (const { titulo, linhas } of quadros) {
    t.titulo(titulo, X, l, W);
    l += TITULO;
    for (const campos of linhas) {
      const total = campos.reduce((soma, [, , peso]) => soma + peso, 0);
      let x = X;
      for (const [rotulo, conteudo, peso] of campos) {
        const w = (W * peso) / total;
        t.campo(x, l, w, ALTURA_DO_CAMPO, rotulo, conteudo);
        x += w;
      }
      l += ALTURA_DO_CAMPO;
    }
  }
  return l;
}

/** Folhas adicionais: um fluxo de quadros que abre outra folha quando não cabe. */
class Continuacao {
  readonly telas: Tela[];
  private y: number;

  constructor() {
    this.telas = [];
    this.y = FIM;
  }

  private abrir(): Tela {
    const t = new Tela();
    this.telas.push(t);
    this.y = TOPO + CABECALHO + 1;
    return t;
  }

  /** A tela e a altura livre, com espaço para pelo menos `minimo` mm. */
  private espaco(minimo: number): { readonly t: Tela; readonly livre: number } {
    const atual = this.telas.at(-1);
    const t = atual === undefined || FIM - this.y < minimo ? this.abrir() : atual;
    return { t, livre: FIM - this.y };
  }

  documentos(docs: readonly DocumentoDacte[]): void {
    let resto = docs;
    while (resto.length > 0) {
      const { t, livre } = this.espaco(CABECALHO_DOCS + alturaDoPar(resto, 0) + 0.1);
      const { n, usada } = cabem(resto, livre - CABECALHO_DOCS);
      const h = CABECALHO_DOCS + usada;
      documentos(t, resto.slice(0, n), this.y, h);
      this.y += h + 1;
      resto = resto.slice(n);
    }
  }

  componentes(itens: Componentes): void {
    let resto = itens;
    while (resto.length > 0) {
      const { t, livre } = this.espaco(TITULO + LINHA + 2);
      const linhas = Math.min(Math.ceil(resto.length / 4), Math.floor((livre - TITULO - 2) / LINHA));
      const h = TITULO + linhas * LINHA + 1.5;
      t.titulo('COMPONENTES DO VALOR DA PRESTAÇÃO DO SERVIÇO', X, this.y, W);
      t.caixa(X, this.y + TITULO, W, h - TITULO);
      componentes(t, resto.slice(0, linhas * 4), this.y + TITULO + 1, W);
      this.y += h + 1;
      resto = resto.slice(linhas * 4);
    }
  }

  texto(titulo: string, linhas: readonly string[]): void {
    let resto = linhas;
    while (resto.length > 0) {
      const { t, livre } = this.espaco(TITULO + 1 + LINHA_OBS * 2);
      const h = Math.min(livre, TITULO + 1.2 + resto.length * LINHA_OBS);
      resto = quadroDeTexto(t, titulo, resto, X, this.y, W, h);
      this.y += h + 1;
    }
  }

  tabela(tabela: TabelaDacte): void {
    let resto = tabela.linhas;
    while (resto.length > 0) {
      const { t, livre } = this.espaco(alturaDaTabela(1));
      const n = Math.min(resto.length, linhasNaAltura(livre));
      this.y = desenharTabela(t, { ...tabela, linhas: resto.slice(0, n) }, this.y) + 1;
      resto = resto.slice(n);
    }
  }
}

const linhasDe = (partes: readonly string[], w: number): string[] => partes.flatMap((p) => quebrar(p, w, TAMANHO_OBS));

const RODAPE_USO: number = TITULO + 17;
const OBS_MINIMA: number = TITULO + 1 + 5 * LINHA_OBS;

/** Texto da marca d'água, ou nada para o CT-e autorizado em produção. */
function marcas(v: VistaCte, cancelamento: CancelamentoDacte | undefined): readonly string[] {
  const { marcas: m } = textos;
  if (cancelamento !== undefined || v.situacao.tipo === 'cancelado') {
    const { nProt, dhRegEvento = '' } = cancelamento ?? {};
    return nProt === undefined ? [m.cancelado] : [m.cancelado, `PROTOCOLO ${nProt} ${f.dataHora(dhRegEvento)}`.trim()];
  }
  if (v.ide.tpAmb === '2' || v.situacao.tipo === 'sem-protocolo') return [m.semValor];
  return v.situacao.tipo === 'offline' ? [m.offline, m.pendente] : [];
}

export function leiauteDacte(v: VistaCte, opcoes: LeiauteOpcoes): Documento {
  const logo = opcoes.logo === undefined ? undefined : lerImagem(opcoes.logo);
  const t = new Tela();
  const y0 = opcoes.canhoto === false ? TOPO : canhoto(t, v);
  let y = y0 + CABECALHO;
  const pontas = [
    ['INÍCIO DA PRESTAÇÃO', v.inicio],
    ...(v.os === undefined ? [] : [['PERCURSO DO VEÍCULO', v.os.percurso] as const]),
    ['TÉRMINO DA PRESTAÇÃO', v.fim],
  ] as const;
  pontas.forEach(([rotulo, valor], i) => {
    t.campo(X + (i * W) / pontas.length, y, W / pontas.length, 7, rotulo, valor);
  });
  y += 7;
  // O Simplificado e o OS não têm os participantes, só o tomador: o quadro vazio daria a entender que faltam.
  if (v.prestacoes === undefined && v.os === undefined) {
    y = dupla(t, y, ['REMETENTE', v.remetente], ['DESTINATÁRIO', v.destinatario]);
  }
  // Sem expedidor e sem recebedor, o quadro sai (2.7).
  if (v.expedidor !== undefined || v.recebedor !== undefined) {
    y = dupla(t, y, ['EXPEDIDOR', v.expedidor], ['RECEBEDOR', v.recebedor]);
  }
  y = tomador(t, v, y);
  y = imposto(t, v, prestacao(t, v, v.os === undefined ? carga(t, v, y) : servico(t, v.os, y)));

  // O texto que não coube no campo dele sai inteiro nas observações. O cabeçalho, o fluxo e o modal só são desenhados depois, com a
  // paginação pronta: um rascunho deles diz antes o que não cabe.
  const rascunho = new Tela();
  cabecalho(rascunho, v, logo, y0, '');
  if (v.os === undefined) fluxo(rascunho, v, 0);
  const hModal = quadrosDoModal(rascunho, v.modal.quadros, 0);
  if (v.prestacoes !== undefined) desenharTabela(rascunho, v.prestacoes, 0);

  // Documentos e observações dividem o que sobra da folha. O que não couber continua nas seguintes.
  // A off-line leva no corpo a expressão do Ajuste SINIEF 09/07, também em homologação, onde o aviso toma o campo do
  // protocolo.
  const obs = linhasDe(
    [
      ...(v.situacao.tipo === 'offline' ? [`${textos.offline}.`] : []),
      ...v.observacoes,
      ...rascunho.sobras,
      ...t.sobras,
    ],
    W - 2,
  );
  const inicioDoRodape = FIM - hModal - RODAPE_USO;
  const semTabela = inicioDoRodape - y - (v.os === undefined ? TITULO + 7.5 : 0);
  // O modelo do OS não tem a tabela de documentos: sem nenhum, o lugar dela fica com as observações.
  const semDocumentos = v.os !== undefined && v.documentos.length === 0;
  // A tabela das prestações, ou a do modal, fica com o que sobra depois do mínimo de observações e de um par de documentos.
  const tabela = v.prestacoes ?? v.modal.tabela;
  const minimo = OBS_MINIMA + CABECALHO_DOCS + (v.documentos.length === 0 ? 0 : alturaDoPar(v.documentos, 0));
  const naFolha = Math.min(tabela?.linhas.length ?? 0, Math.max(0, linhasNaAltura(semTabela - minimo)));
  const livre = semTabela - (naFolha === 0 ? 0 : alturaDaTabela(naFolha));
  const alturaObs = TITULO + 1.2 + obs.length * LINHA_OBS;
  const { n, usada } = cabem(
    v.documentos,
    livre - Math.max(OBS_MINIMA, Math.min(alturaObs, livre * 0.4)) - CABECALHO_DOCS,
  );
  const hObs = semDocumentos ? livre : Math.max(OBS_MINIMA, Math.min(alturaObs, livre - CABECALHO_DOCS - usada));
  const hDocs = livre - hObs;
  if (!semDocumentos) documentos(t, v.documentos.slice(0, n), y, hDocs);
  y += hDocs;
  if (tabela !== undefined && naFolha > 0)
    y = desenharTabela(t, { ...tabela, linhas: tabela.linhas.slice(0, naFolha) }, y);
  if (v.os === undefined) y = fluxo(t, v, y);
  const sobraObs = quadroDeTexto(t, 'OBSERVAÇÕES GERAIS', obs, X, y, W, hObs);
  y = inicioDoRodape;
  y = quadrosDoModal(t, v.modal.quadros, y);
  const [wUso, wFisco] = [128, W - 128];
  const sobraUso = quadroDeTexto(
    t,
    'USO EXCLUSIVO DO EMISSOR DO CT-E',
    linhasDe(v.usoDoEmissor, wUso - 2),
    X,
    y,
    wUso,
    RODAPE_USO,
  );
  const sobraFisco = quadroDeTexto(
    t,
    'RESERVADO AO FISCO',
    linhasDe(v.aoFisco, wFisco - 2),
    X + wUso,
    y,
    wFisco,
    RODAPE_USO,
  );

  const extra = new Continuacao();
  extra.componentes(v.componentes.slice(LINHAS_DE_COMPONENTES * 4));
  extra.documentos(v.documentos.slice(n));
  if (tabela !== undefined) extra.tabela({ ...tabela, linhas: tabela.linhas.slice(naFolha) });
  if (v.prestacoes !== undefined && v.modal.tabela !== undefined) extra.tabela(v.modal.tabela);
  if (v.modal.perigosos !== undefined) extra.tabela(v.modal.perigosos);
  for (const outra of v.modal.complementares ?? []) extra.tabela(outra);
  extra.tabela(veiculosNovos(v.veiculosNovos));
  extra.texto('OBSERVAÇÕES GERAIS', sobraObs);
  extra.texto('USO EXCLUSIVO DO EMISSOR DO CT-E', sobraUso);
  extra.texto('RESERVADO AO FISCO', sobraFisco);

  const telas = [t, ...extra.telas];
  const fundo = marcas(v, opcoes.cancelamento);
  const paginas = telas.map((tela, i): Pagina => {
    cabecalho(tela, v, logo, i === 0 ? y0 : TOPO, `${i + 1}/${telas.length}`);
    const atras = new Tela();
    if (fundo.length > 0) atras.marca(fundo, LARGURA, ALTURA);
    return { w: LARGURA, h: ALTURA, ops: [...atras.ops, ...tela.ops] };
  });
  const soma = (k: 'reduzidos' | 'quebrados' | 'cortados'): number => telas.reduce((n, x) => n + x[k], 0);
  return {
    titulo: `DACTE ${v.os === undefined ? '' : 'OS '}${v.chave}`,
    paginas,
    imagens: logo === undefined ? {} : { logo },
    estatisticas: { reduzidos: soma('reduzidos'), quebrados: soma('quebrados'), cortados: soma('cortados') },
  };
}
