/**
 * Desenho sobre o `Documento` do `@sinete/da`, em milímetros. O texto que não cabe na linha reduz até 6 pt, depois quebra
 * onde há altura, e só então termina em reticências, com o corte contado em `estatisticas` (a regra do ADR 0006,
 * decisão 7). As primitivas do `@sinete/da` são internas: na publicação, o DACTE passa a usar as de lá.
 */

import type { NomeDaFonte, Op } from '@sinete/da';
import { code128Chave, matrizQr, medirTexto } from '@sinete/da';

/** Um ponto tipográfico em milímetros. */
const PT: number = 25.4 / 72;
export const MINIMO = 6;

export type Alinhamento = 'esquerda' | 'centro' | 'direita';

export interface EstiloTexto {
  readonly negrito?: boolean;
  readonly tamanho?: number;
  readonly alinhamento?: Alinhamento;
  /** Menor tamanho aceito antes de cortar. Padrão: 6 pt. */
  readonly minimo?: number;
}

const fonteDe = (negrito: boolean | undefined): NomeDaFonte => (negrito ? 'Helvetica-Bold' : 'Helvetica');

/** Altura da linha em milímetros. */
export const alturaDaLinha = (tamanho: number): number => tamanho * PT * 1.15;
/** Da linha de base ao topo das maiúsculas acentuadas. */
const subida = (tamanho: number): number => tamanho * PT * 0.8;

/** Quebra por palavra na largura dada; a palavra maior que a linha quebra por caractere. */
export function quebrar(texto: string, largura: number, tamanho: number, negrito = false): string[] {
  const fonte = fonteDe(negrito);
  const cabe = (s: string): boolean => medirTexto(s, fonte, tamanho).w <= largura;
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of medirTexto(texto, fonte, tamanho).s.split(' ')) {
    const junto = atual === '' ? palavra : `${atual} ${palavra}`;
    if (cabe(junto)) {
      atual = junto;
      continue;
    }
    if (atual !== '') linhas.push(atual);
    atual = '';
    for (const letra of palavra) {
      if (atual !== '' && !cabe(atual + letra)) {
        linhas.push(atual);
        atual = '';
      }
      atual += letra;
    }
  }
  if (atual !== '') linhas.push(atual);
  return linhas;
}

export class Tela {
  readonly ops: Op[];
  reduzidos: number;
  quebrados: number;
  cortados: number;

  constructor() {
    this.ops = [];
    this.reduzidos = 0;
    this.quebrados = 0;
    this.cortados = 0;
  }

  caixa(x: number, y: number, w: number, h: number): void {
    this.ops.push({ t: 'retangulo', x, y, w, h, contorno: 0.15 });
  }

  linha(x1: number, y1: number, x2: number, y2: number, tracejado?: number): void {
    this.ops.push({ t: 'linha', x1, y1, x2, y2, w: 0.15, ...(tracejado === undefined ? {} : { tracejado }) });
  }

  /** Texto numa linha, com o topo em `y`. */
  texto(s: string, x: number, y: number, w: number, estilo: EstiloTexto = {}): void {
    const fonte = fonteDe(estilo.negrito);
    const nominal = estilo.tamanho ?? 7;
    const minimo = Math.min(nominal, estilo.minimo ?? MINIMO);
    let tamanho = nominal;
    let medido = medirTexto(s, fonte, tamanho);
    while (medido.w > w && tamanho > minimo) {
      tamanho = Math.max(minimo, tamanho - 0.25);
      medido = medirTexto(s, fonte, tamanho);
    }
    if (tamanho < nominal) this.reduzidos++;
    if (medido.w > w) {
      this.cortados++;
      let resto = medido.s;
      while (resto !== '' && medido.w > w) {
        resto = resto.slice(0, -1);
        medido = medirTexto(`${resto}...`, fonte, tamanho);
      }
    }
    if (medido.s === '') return;
    const folga = w - medido.w;
    const recuo = estilo.alinhamento === 'centro' ? folga / 2 : estilo.alinhamento === 'direita' ? folga : 0;
    this.ops.push({ t: 'texto', x: x + recuo, y: y + subida(nominal), fonte, tamanho, ...medido });
  }

  /** Texto em até `maximo` linhas a partir do topo `y`. */
  bloco(s: string, x: number, y: number, w: number, maximo: number, estilo: EstiloTexto = {}): void {
    const nominal = estilo.tamanho ?? 7;
    const minimo = Math.min(nominal, estilo.minimo ?? MINIMO);
    if (medirTexto(s, fonteDe(estilo.negrito), minimo).w <= w) {
      this.texto(s, x, y, w, estilo);
      return;
    }
    const linhas = quebrar(s, w, minimo, estilo.negrito);
    this.quebrados++;
    linhas.slice(0, maximo).forEach((l, i) => {
      // A última linha que cabe leva o resto, para o corte terminar em reticências e ser contado.
      const conteudo = i === maximo - 1 ? linhas.slice(i).join(' ') : l;
      this.texto(conteudo, x, y + i * alturaDaLinha(minimo), w, { ...estilo, tamanho: minimo });
    });
  }

  /** Campo do formulário: caixa, rótulo no topo e conteúdo embaixo. */
  campo(x: number, y: number, w: number, h: number, rotulo: string, valor: string, estilo: EstiloTexto = {}): void {
    this.caixa(x, y, w, h);
    this.texto(rotulo, x + 0.7, y + 0.5, w - 1.4, { tamanho: 5.5, minimo: 4 });
    const topo = y + 3.1;
    const maximo = Math.max(1, Math.floor((y + h - topo) / alturaDaLinha(MINIMO)));
    this.bloco(valor, x + 0.7, topo, w - 1.4, maximo, { tamanho: 8, ...estilo });
  }

  /** `RÓTULO: valor` na mesma linha. */
  par(rotulo: string, valor: string, x: number, y: number, w: number): void {
    const largura = medirTexto(rotulo, 'Helvetica', 6).w + 1;
    this.texto(rotulo, x, y + 0.25, largura, { tamanho: 6 });
    this.texto(valor, x + largura, y, w - largura);
  }

  /** Título de quadro, com a faixa cinza do modelo. */
  titulo(s: string, x: number, y: number, w: number): void {
    this.ops.push({ t: 'retangulo', x, y, w, h: 3.4, preenchimento: 0.88, contorno: 0.15 });
    this.texto(s, x + 1, y + 0.6, w - 2, { negrito: true, tamanho: 6.5, alinhamento: 'centro' });
  }

  /** CODE-128 da chave, com as margens claras de 10 módulos dentro da largura (Anexo II, 2.17). */
  barras(chave: string, x: number, y: number, w: number, h: number): void {
    const larguras = code128Chave(chave);
    const total = larguras.reduce((soma, n) => soma + n, 0);
    const modulo = Math.min(0.3, w / (total + 20));
    this.ops.push({ t: 'barras', x: x + (w - total * modulo) / 2, y, h, modulo, larguras });
  }

  /** QR Code num quadrado de `lado` mm: 1,5 mm de margem de cada lado em 25 mm, ou 5% acima disso (Anexo II, 2.18). */
  qr(conteudo: string, x: number, y: number, lado: number): void {
    const margem = Math.max(1.5, lado * 0.05);
    const modulos = matrizQr(conteudo, { nivelDeCorrecao: 'M' });
    this.ops.push({ t: 'qr', x: x + margem, y: y + margem, tamanho: lado - 2 * margem, modulos });
  }

  /** Marca d'água na diagonal da página, em cinza claro. */
  marca(linhas: readonly string[], w: number, h: number): void {
    const angulo = Math.atan2(h, w);
    const [primeira = ''] = linhas;
    const maior = Math.min(80, (Math.hypot(w, h) * 0.62) / medirTexto(primeira, 'Helvetica-Bold', 1).w);
    linhas.forEach((s, i) => {
      const tamanho = i === 0 ? maior : maior * 0.35;
      const medido = medirTexto(s, 'Helvetica-Bold', tamanho);
      // Distância da linha ao centro, na perpendicular da diagonal.
      const desvio = i * maior * PT * 0.75;
      const x = w / 2 + Math.sin(angulo) * desvio - (Math.cos(angulo) * medido.w) / 2;
      const y = h / 2 + Math.cos(angulo) * desvio + (Math.sin(angulo) * medido.w) / 2;
      const rotacao = (angulo * 180) / Math.PI;
      this.ops.push({ t: 'texto', x, y, fonte: 'Helvetica-Bold', tamanho, ...medido, cinza: 0.85, rotacao });
    });
  }
}
