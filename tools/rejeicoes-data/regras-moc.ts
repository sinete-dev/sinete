/**
 * Leitor das tabelas de regras de validação dos MOC e das NT que a SVRS publica (MDF-e e CT-e), extraídas com
 * `pdftotext -layout`. Cada linha `<regra> ... Obrig.|Facult. <código> Rej. Rejeição: <mensagem>` dá o id da regra e a
 * mensagem, reconstituída pela posição da coluna.
 */

import type { CategoriaRejeicao } from '../../packages/rejeicoes/src/index.ts';

/** O trecho do documento com as regras: expressões do início e do fim (`null`, até o fim do arquivo). */
export interface TrechoDeRegras {
  readonly id: string;
  readonly from: string;
  readonly to: string | null;
  /** Id da regra no começo da linha, no primeiro grupo. Padrão: letra e número (`F85`, `G040a`). */
  readonly idDaRegra?: RegExp;
  /**
   * Leva o item do documento junto do id, porque a numeração recomeça a cada item: na regra só com número (`5.002`) ou em
   * todas (`6.2.1.O06`).
   */
  readonly porItem?: 'numerica' | 'todas';
}

export interface LinhaDeRegra {
  readonly code: string;
  readonly rule: string;
  /** O item do documento, com `porItem`: a referência da regra que não tem id. */
  readonly item?: string;
  readonly message: string;
  /** Continuação da mensagem que o leitor deixou para trás: sinal de corte. */
  readonly leftover?: string;
}

/**
 * Marcador da mensagem (`[nProt:999999999999999]`, `[dhEnc: AAAA-MM-DDTHH:MM:SS TZD]`) partido pela quebra de linha da
 * célula no PDF (`[nPro t:9999 99999999999]`): junta o nome e os algarismos, preservando o espaço depois dos dois pontos
 * e o de antes do `TZD`.
 */
const marcador = (s: string): string =>
  s.replace(/\[([A-Za-z][A-Za-z ]*):(\s*)([0-9XA-Z:\- ]+)\]/g, (_all, nome: string, sep: string, valor: string) => {
    const v = valor
      .replace(/-\s+/g, '-')
      .replace(/([0-9X])\s+(?=[0-9X])/g, '$1')
      .trim();
    return `[${nome.replace(/\s+/g, '')}:${sep}${v}]`;
  });

const clean = (s: string): string =>
  marcador(
    s
      .replace(/^\s*(Rejeição:\s*)+/, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:)\]])/g, '$1')
      .replace(/([([])\s+/g, '$1')
      .trim(),
  );

const RULE_ID: RegExp = /^\s*([A-Z]{1,2}\d{1,3}[a-z]?)\s/;
/**
 * Aplicação (Obrig., Facult., Futura, com as grafias do PDF), código, efeito e o começo da mensagem. A aplicação em branco
 * (PAA05 da NT 2024.002) só vale com o código, o efeito e o "Rejeição:" na mesma linha.
 */
const ROW =
  /(?:\b(?:Obrig[a-z]*|Obirg|Facul[a-z]*|Futur[a-z]*)[.,]*\s+|\s{10,}(?=\d{3,4}\s+Rej\.\s+Rejeição:))(\d{3,4})\.?\s+(?:(?:Rej|Den)[a-z]*[.,;]?|-)?\s*(Rejeição:?|Uso Denegado:?|(?=Serviço Paralisado))?\s*(.*)$/d;
/** Primeira linha de uma regra numerada com o código mais abaixo (`16   Se tipo de serviço`): não é título de item. */
const INICIO_DE_REGRA =
  /^\s*\d{1,3}\s+(Se|Verificar|Validar|Acessar|Rejeitar|Caso|Quando|N[ãa]o|Os?|As?|Em|Para|CNPJ|CPF)\s/;
const CONTINUATION_STOP = /^(Uso Denegado|\d+\s*=|Observa[çc][ãa]o|Obs\.|Nota( \d+)?:|Exce[çc][ãa]o|Retornar\b)/;

/**
 * As regras do trecho. `isChrome` diz as linhas que não encerram a mensagem: cabeçalho e rodapé de página e cabeçalho das
 * tabelas.
 */
export function lerRegras(
  doc: TrechoDeRegras,
  ls: readonly string[],
  isChrome: (linha: string) => boolean,
): LinhaDeRegra[] {
  const from = new RegExp(doc.from);
  const start = ls.findIndex((l) => from.test(l));
  if (start < 0) throw new Error(`${doc.id}: início ${doc.from} não encontrado`);
  const to = doc.to === null ? undefined : new RegExp(doc.to);
  const endAt = to ? ls.findIndex((l, i) => i > start && to.test(l)) : -1;
  const end = endAt < 0 ? ls.length : endAt;
  const rows: LinhaDeRegra[] = [];
  /** A letra da regra numérica que o PDF quebra para a linha de baixo (`004` e `a`). */
  const sufixo = (k: number, id: string): string =>
    /^\d+$/.test(id) ? (/^\s{0,8}([a-z])\s{2,}/.exec(ls[k + 1] ?? '')?.[1] ?? '') : '';
  const ITEM =
    doc.porItem === 'todas' ? /^\s*(\d{1,2}(?:\.\d{1,2})+)\.? +[A-Z][^.]*$/ : /^\s*([1-9]\d?) {1,8}[A-Z][^.]*$/;
  /** O item do documento em que a linha está, quando a numeração das regras recomeça a cada item. */
  const itemDe = (k: number): string | undefined => {
    if (!doc.porItem) return undefined;
    for (let q = k - 1; q >= 0; q--) {
      const l = ls[q] ?? '';
      const item = ITEM.exec(l);
      if (item && !ROW.test(l) && !INICIO_DE_REGRA.test(l)) return item[1];
    }
    return undefined;
  };
  const comItem = (id: string, k: number): string => {
    if (!doc.porItem || (doc.porItem === 'numerica' && !/^\d/.test(id))) return id;
    const item = itemDe(k);
    return item === undefined ? id : `${item}.${id}`;
  };
  const ruleAt = (i: number): string => {
    // Id partido em duas linhas: `PAA` e `01`.
    const letras = /^\s*([A-Z]{3})\s/.exec(ls[i] ?? '')?.[1];
    const numero = /^\s*(\d{2})\s/.exec(ls[i + 1] ?? '')?.[1];
    if (letras && numero) return letras + numero;
    for (let k = i; k >= Math.max(start, i - 4); k--) {
      const l = ls[k] ?? '';
      if (k < i && ROW.test(l)) break;
      const id = (doc.idDaRegra ?? RULE_ID).exec(l)?.[1];
      if (id === undefined) continue;
      // Número acima da linha do código que não abre uma regra é o título do item.
      if (k < i && /^\d/.test(id) && !INICIO_DE_REGRA.test(l)) break;
      return comItem(`${id}${sufixo(k, id)}`, k);
    }
    return '';
  };
  for (let i = start; i < end; i++) {
    const l = ls[i] ?? '';
    const m = ROW.exec(l);
    if (!m) continue;
    // A coluna é a do "Rejeição:" (as linhas de continuação se alinham a ela), ou a da própria mensagem sem prefixo.
    let col = m.indices?.[2]?.[0] ?? m.indices?.[3]?.[0] ?? -1;
    let message = m[3] ?? '';
    /** Linha em que a mensagem começa. */
    let inicio = i;
    if (message.trim() === '') {
      // Mensagem acima da linha do código (F95 a F98): procura o "Rejeição:" até 4 linhas acima e junta o que está na
      // coluna dela até a linha do código.
      for (let k = i - 1; k >= Math.max(start, i - 4); k--) {
        const up = ls[k] ?? '';
        if (ROW.test(up)) break;
        const at = up.indexOf('Rejeição:');
        if (at < 0) continue;
        col = at;
        const parts = [up.slice(at + 'Rejeição:'.length)];
        for (let q = k + 1; q < i; q++) {
          const seg = [...(ls[q] ?? '').matchAll(/\S+(?: \S+)*/g)].at(-1);
          if (seg && (seg.index ?? 0) >= at - 6) parts.push(seg[0]);
        }
        message = parts.join(' ');
        break;
      }
      if (message.trim() === '') {
        // Ou logo abaixo da linha do código (H023 do CT-e OS).
        const k = [i + 1, i + 2].find((q) => (ls[q] ?? '').includes('Rejeição:'));
        const abaixo = k === undefined ? '' : (ls[k] ?? '');
        if (k === undefined || ROW.test(abaixo) || ROW.test(ls[i + 1] ?? '')) continue;
        col = abaixo.indexOf('Rejeição:');
        message = abaixo.slice(col + 'Rejeição:'.length);
        inicio = k;
      }
    }
    let j = inicio + 1;
    let stopped = false;
    for (; j < end; j++) {
      const n = ls[j] ?? '';
      if (isChrome(n)) continue;
      if (ROW.test(n)) break;
      const seg = [...n.matchAll(/\S+(?: \S+)*/g)].at(-1);
      if (!seg || (seg.index ?? 0) < col - 6) {
        // Frase que continua em minúscula depois de uma linha só com a descrição da regra (F94): anexa e segue.
        const next = ls[j + 1] ?? '';
        const nseg = [...next.matchAll(/\S+(?: \S+)*/g)].at(-1);
        if (
          !/[.\]]$/.test(message.trim()) &&
          !ROW.test(next) &&
          nseg &&
          (nseg.index ?? 0) >= col - 6 &&
          /^[a-zà-ú0-9]/.test(nseg[0])
        ) {
          message += ` ${nseg[0]}`;
          j++;
          continue;
        }
        break;
      }
      if (CONTINUATION_STOP.test(seg[0]) || /^Rejeição:/.test(seg[0])) {
        stopped = true;
        break;
      }
      message += ` ${seg[0]}`;
    }
    let leftover: string | undefined;
    for (let k = j, seen = 0; !stopped && k < end && seen < 3; k++) {
      const n = ls[k] ?? '';
      if (isChrome(n)) continue;
      if (ROW.test(n)) break;
      seen++;
      const seg = [...n.matchAll(/\S+(?: \S+)*/g)].at(-1);
      if (seg && (seg.index ?? 0) >= col - 6 && /^[a-zà-ú]/.test(seg[0])) {
        leftover = seg[0];
        break;
      }
    }
    const rule = ruleAt(i);
    const item = rule === '' ? itemDe(i) : undefined;
    rows.push({
      code: m[1] ?? '',
      rule,
      ...(item === undefined ? {} : { item }),
      message: clean(message),
      ...(leftover === undefined ? {} : { leftover }),
    });
  }
  return rows;
}

export function categorizar(message: string): CategoriaRejeicao {
  const m = message.toLowerCase();
  if (/duplicidade|duplicad|já está (cancelad|encerrad)/.test(m)) return 'duplicidade';
  if (/certificado|cadeia de certifica|lcr\b|icp-brasil/.test(m)) return 'certificado';
  if (/assinatura|digest|signature/.test(m)) return 'assinatura';
  if (/schema|mal-formado|namespace|utf-8|tamanho da mensagem|caracteres de edição|versão informada|compacta/.test(m))
    return 'schema';
  // Chave de acesso malformada é erro de quem montou a chave, não de cadastro.
  if (/^chave de acesso\b.*inválid/.test(m)) return 'regra-negocio';
  if (/não cadastrad|não habilitad|não vinculad|\b(cnpj|cpf|ie)\b[^,]{0,40}inválid/.test(m)) return 'cadastro';
  return 'regra-negocio';
}

const DANGLING = /\s(a|o|as|os|ao|aos|e|ou|de|da|do|das|dos|com|para|por|no|na|nos|nas|em|um|uma|que|se|sem)$/i;
const balanced = (m: string, open: string, close: string): boolean => m.split(open).length === m.split(close).length;

/** Sinais de que a mensagem saiu cortada do PDF, ou lista vazia. */
export function sinaisDeCorte(m: string, leftover: string | undefined): string[] {
  return [
    m === '' ? 'mensagem vazia' : '',
    DANGLING.test(m) ? 'termina em palavra de ligação' : '',
    balanced(m, '(', ')') && balanced(m, '[', ']') ? '' : 'parêntese ou colchete sem fechar',
    leftover === undefined ? '' : `continuação não anexada: "${leftover}"`,
  ].filter(Boolean);
}
