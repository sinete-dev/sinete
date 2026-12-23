/**
 * Extratores puros: HTML ou JSON de uma fonte oficial para a lista de itens que ela publica. Um item é o que a página
 * oferece para download ou leitura (esquema, nota técnica, manual, tabela), identificado pelo endereço e descrito pelo
 * título que a página mostra.
 */

export interface Item {
  /** Identificador estável dentro da fonte: o endereço normalizado, ou o nome do arquivo no portal DF-e. */
  readonly id: string;
  readonly titulo: string;
}

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodificarEntidades(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number.parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return ENTIDADES[e.toLowerCase()] ?? m;
  });
}

function texto(html: string): string {
  return decodificarEntidades(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function ordenar(itens: Item[]): Item[] {
  const unicos = new Map<string, Item>();
  for (const i of itens) if (!unicos.has(i.id)) unicos.set(i.id, i);
  return [...unicos.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Portal da NF-e (`listaConteudo.aspx`): cada documento é um `exibirArquivo.aspx?conteudo=<id>` com o título num
 * `span.tituloConteudo`. O portal escreve o `+` do identificador em base64 como espaço no href; aqui ele volta a `+`.
 */
export function extrairPortalNfe(html: string): Item[] {
  const itens: Item[] = [];
  const re = /href="exibirArquivo\.aspx\?conteudo=([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(re)) {
    const conteudo = decodificarEntidades(m[1] ?? '')
      .replace(/ /g, '+')
      .trim();
    const titulo = texto(m[2] ?? '');
    if (conteudo && titulo) itens.push({ id: `exibirArquivo.aspx?conteudo=${conteudo}`, titulo });
  }
  return ordenar(itens);
}

/**
 * Portal DF-e da SVRS (MDF-e e tabelas compartilhadas): os arquivos saem por
 * `download_arquivo_estatico('<sistema>', <tipo>, '<nome>')`. O nome do arquivo é o identificador.
 */
export function extrairPortalDfe(html: string): Item[] {
  const itens: Item[] = [];
  const re = /download_arquivo_estatico\('([^']*)',\s*(\d+),\s*'([^']*)'\)/g;
  for (const m of html.matchAll(re)) {
    const nome = decodificarEntidades(m[3] ?? '').trim();
    if (nome) itens.push({ id: `${(m[1] ?? '').toUpperCase()}/${m[2]}/${nome}`, titulo: nome });
  }
  return ordenar(itens);
}

/** Extensão de arquivo publicado (documento, planilha, pacote de esquemas). */
const ARQUIVO = /\.(pdf|zip|xlsx?|docx?|odt|ods|xsd|csv)$/i;

/** Pasta do gov.br como a API do Plone a serializa. `items` vem em lotes: `items_total` diz quantos são no total. */
interface PastaDoVolto {
  readonly items?: unknown;
  readonly items_total?: unknown;
  readonly blocks?: unknown;
}

const itensDaPasta = (p: PastaDoVolto): { '@id'?: unknown; title?: unknown }[] =>
  Array.isArray(p.items) ? p.items : [];

/**
 * Desde dezembro de 2026 o gov.br serve a página pelo Volto: os documentos vêm no estado embutido (`window.__data`), e não
 * mais como âncoras no HTML. `undefined` se a página não é do Volto. Estado ilegível falha: não pode passar por página
 * vazia.
 */
function pastaDoVolto(html: string): PastaDoVolto | undefined {
  const bruto = /window\.__data\s*=\s*(\{[\s\S]*?\});?<\/script>/.exec(html)?.[1];
  if (bruto === undefined) return undefined;
  // O estado é JavaScript serializado: `undefined` e `new Date("...")` não são JSON.
  const estado = JSON.parse(bruto.replace(/([:[,])undefined\b/g, '$1null').replace(/new Date\(("[^"]*")\)/g, '$1')) as {
    content?: { data?: PastaDoVolto };
  };
  const conteudo = estado.content?.data;
  if (!conteudo) throw new Error('página do Volto sem conteúdo no estado embutido');
  return conteudo;
}

/**
 * Endereços da API com os lotes que a página do Volto não traz. O HTML embute só o primeiro lote da pasta (25 itens) e
 * ignora `b_start`. Lista vazia quando a página já tem tudo ou não é do Volto.
 */
export function lotesRestantes(html: string, pagina: string): string[] {
  const pasta = pastaDoVolto(html);
  if (pasta === undefined) return [];
  const lote = itensDaPasta(pasta).length;
  const total = Number(pasta.items_total ?? lote);
  if (total <= lote) return [];
  const bruto = /"apiPath":("[^"]*")/.exec(html)?.[1];
  const site = bruto === undefined ? '' : (JSON.parse(bruto) as string);
  if (lote === 0 || site === '' || !pagina.startsWith(`${site}/`))
    throw new Error(`a página traz ${lote} de ${total} itens e não diz onde está a API do site`);
  const urls: string[] = [];
  for (let inicio = lote; inicio < total; inicio += lote)
    urls.push(`${site}/++api++${pagina.slice(site.length).replace(/\/+$/, '')}?b_start=${inicio}&b_size=${lote}`);
  return urls;
}

/** HTML equivalente ao do Plone, com o conteúdo da pasta (`items`, de todos os lotes) e o corpo (`blocks`). */
function corpoDoVolto(html: string, pagina: string, lotes: readonly unknown[]): string | undefined {
  const conteudo = pastaDoVolto(html);
  if (conteudo === undefined) return undefined;
  const itens = [conteudo, ...(lotes as PastaDoVolto[])].flatMap(itensDaPasta);
  const lidos = new Set(itens.map((i) => i['@id'])).size;
  const total = Number(conteudo.items_total ?? lidos);
  // Lista incompleta não pode passar por lida: o documento que falta ficaria sem aviso.
  if (lidos < total) throw new Error(`a pasta tem ${total} itens e só ${lidos} foram lidos`);
  const escapar = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const ancora = (url: string, titulo: string): string => `<a href="${escapar(url)}">${escapar(titulo)}</a>`;
  const corpo: string[] = [];
  const visitar = (v: unknown): void => {
    if (Array.isArray(v)) {
      for (const x of v) visitar(x);
      return;
    }
    if (typeof v !== 'object' || v === null) return;
    // Link do texto: o endereço fica em `data.url` e o rótulo, em `children`.
    const link = v as { type?: unknown; data?: { url?: unknown }; children?: unknown };
    const rotulo = link.type === 'link' ? textoDoBloco(link.children).trim() : '';
    if (rotulo !== '' && typeof link.data?.url === 'string') {
      corpo.push(ancora(link.data.url, rotulo));
      return;
    }
    for (const [k, x] of Object.entries(v)) {
      if (k === 'html' && typeof x === 'string') corpo.push(x);
      else if ((k === 'url' || k === 'href' || k === '@id') && typeof x === 'string') {
        corpo.push(
          ancora(
            x,
            x
              .replace(/\/@@.*$/, '')
              .split('/')
              .at(-1) ?? x,
          ),
        );
      } else visitar(x);
    }
  };
  visitar(conteudo.blocks);
  // O documento padrão da pasta repete o nome dela (`rtc/rtc`): é a própria página.
  const base = pagina.replace(/\/+$/, '');
  const propria = new URL(`${base}/${base.split('/').at(-1)}`).pathname;
  const pasta = itens.flatMap((i) =>
    typeof i['@id'] === 'string' && new URL(i['@id'], pagina).pathname !== propria
      ? [ancora(i['@id'], typeof i.title === 'string' ? i.title : '')]
      : [],
  );
  return `${pasta.join('\n')}<div id="content-core">${corpo.join('\n')}</div>`;
}

/**
 * Na página do Volto o mesmo documento aparece na pasta, com o título do objeto, e no corpo, com o rótulo que o editor
 * escreveu. A revisão publicada no mesmo endereço pode mudar só um dos dois, então o título guarda ambos, com o do corpo na
 * frente: o do objeto costuma ser o nome do arquivo enviado (`NT 008- SE-CGNFSe - DANFSe - 20261215.pdf`). O nome do
 * arquivo só vale quando não há outro rótulo.
 */
function juntarRotulos(itens: readonly (Item & { readonly noCorpo: boolean })[]): Item[] {
  const porId = new Map<string, { pasta: Set<string>; corpo: Set<string> }>();
  for (const { id, titulo, noCorpo } of itens) {
    const r = porId.get(id) ?? { pasta: new Set(), corpo: new Set() };
    r[noCorpo ? 'corpo' : 'pasta'].add(titulo);
    porId.set(id, r);
  }
  return [...porId].map(([id, r]) => {
    const arquivo = id.split('/').at(-1) ?? id;
    const corpo = [...r.corpo].filter((t) => t !== arquivo);
    const pasta = [...r.pasta].filter((t) => t !== arquivo && !r.corpo.has(t));
    if (corpo.length === 0) return { id, titulo: pasta.join(', ') || arquivo };
    return { id, titulo: `${corpo.join(', ')}${pasta.length ? ` (na pasta: ${pasta.join(', ')})` : ''}` };
  });
}

/** Texto de um trecho dos blocos do Volto (`{ text }` e `{ children }` aninhados). */
function textoDoBloco(v: unknown): string {
  if (Array.isArray(v)) return v.map(textoDoBloco).join('');
  if (typeof v !== 'object' || v === null) return '';
  const n = v as { text?: unknown; children?: unknown };
  return typeof n.text === 'string' ? n.text : textoDoBloco(n.children);
}

/**
 * Página do gov.br (documentação da NFS-e Nacional): os links que ficam abaixo do caminho da própria página, que são
 * os arquivos e as subpáginas que ela publica. Menu e rodapé apontam para fora desse caminho e ficam de fora. Links
 * relativos resolvem como o navegador resolveria: pelo `<base href>` da página, ou pelo endereço dela. O Plone do
 * gov.br publica a página como um documento dentro da pasta (o `og:url`), e o logo e os botões de compartilhar apontam
 * para ele: esse endereço é a própria página e fica de fora, senão uma página sem nenhum documento passaria por lida.
 * Dentro do corpo da página entra também o arquivo do mesmo site publicado em outra pasta, que a página cita. `lotes`
 * são as respostas da API nos endereços de `lotesRestantes`.
 */
export function extrairPaginaGovBr(paginaHtml: string, pagina: string, lotes: readonly unknown[] = []): Item[] {
  const volto = corpoDoVolto(paginaHtml, pagina, lotes);
  const html = volto ?? paginaHtml;
  const base = pagina.replace(/\/+$/, '');
  const declarado = /<base\b[^>]*href="([^"]+)"/i.exec(html)?.[1];
  let referencia = pagina;
  try {
    if (declarado) referencia = new URL(decodificarEntidades(declarado), pagina).href;
  } catch {
    referencia = pagina;
  }
  const propria = /<meta\b[^>]*property="og:url"[^>]*content="([^"]+)"/i.exec(html)?.[1];
  const itens: (Item & { noCorpo: boolean })[] = [];
  // O corpo da página (`content-core` do Plone, até o `viewlet-below-content`) pode citar arquivo publicado em outra
  // pasta do mesmo site: a NT SE/CGNFS-e 010 está na página da RTC com o PDF em `/nfse/pt-br/nfs-e-via/...` (#40).
  const inicio = html.search(/id="content-core"/);
  const fim = inicio < 0 ? -1 : html.indexOf('viewlet-below-content', inicio);
  const noCorpo = (pos: number): boolean => inicio >= 0 && pos > inicio && (fim < 0 || pos < fim);
  const host = new URL(pagina).host;
  const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of html.matchAll(re)) {
    let url: string;
    try {
      url = new URL(decodificarEntidades(m[1] ?? ''), referencia).href.replace(/[#?].*$/, '');
    } catch {
      continue;
    }
    url = url.replace(/\/(view|@@(?:download|display-file)\/file)$/, '');
    // A âncora de acessibilidade ("Ir para o conteúdo") aponta para a própria página e sobra como `${base}/`.
    const abaixo = url.startsWith(`${base}/`) && url.length > base.length + 1;
    const arquivoCitado = noCorpo(m.index) && new URL(url).host === host && ARQUIVO.test(url);
    if (!abaixo && !arquivoCitado) continue;
    if (propria && url === decodificarEntidades(propria).replace(/\/+$/, '')) continue;
    itens.push({ id: url, titulo: texto(m[2] ?? '') || url.slice(base.length + 1), noCorpo: noCorpo(m.index) });
  }
  return ordenar(volto === undefined ? itens.map(({ id, titulo }) => ({ id, titulo })) : juntarRotulos(itens));
}

/** Texto sem acento, em minúsculas e com espaços simples, para casar termos de ementa escritos de qualquer jeito. */
function normalizado(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
}

/**
 * A ementa trata da alíquota de referência do IBS/CBS (EC 132/2023, ADCT art. 130; LC 214/2025, arts. 14, 18 e 347):
 * cita "alíquota(s) de referência", o IBS ou a CBS pelo nome ou pela sigla. Nenhuma resolução nem projeto de resolução
 * do Senado anterior à reforma casa com isso (conferido em 01/10/2026 contra as 6.578 resoluções e os 275 projetos em
 * tramitação), então qualquer item que aparecer é publicação nova a olhar.
 */
export function ementaDaAliquotaDeReferencia(ementa: string): boolean {
  return /aliquotas? de referencia|(contribuicao social|imposto) sobre bens e servicos|\b(cbs|ibs)\b/.test(
    normalizado(ementa),
  );
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Confere o formato de cada registro antes do filtro: um objeto de erro, um envelope mudado ou um registro sem os campos
 * de identificação lança, e o vigia trata a fonte como não lida (não mexe na issue nem no estado). A lista vazia com o
 * envelope reconhecido é leitura válida.
 */
function registros(v: unknown, ok: (r: Record<string, unknown>) => boolean, oQue: string): Record<string, unknown>[] {
  if (!Array.isArray(v)) throw new Error(`resposta sem a lista de ${oQue} (o leiaute mudou?)`);
  const ruim = v.findIndex((r) => !ehObjeto(r) || !ok(r));
  if (ruim >= 0) throw new Error(`registro ${ruim} da lista de ${oQue} fora do formato conhecido (o leiaute mudou?)`);
  return v as Record<string, unknown>[];
}

const textoJson = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/**
 * Dados abertos do Senado, legislação (`/dadosabertos/legislacao/lista.json?tipo=RSF`): as resoluções do Senado cuja
 * ementa trata da alíquota de referência. A lista vazia depois do filtro é o normal até a resolução sair; o que conta
 * como falha de leitura é a resposta fora do envelope conhecido ou com registro sem `id` e `normaNome` (leiaute mudou,
 * objeto de erro com HTTP 200).
 */
export function extrairNormasDoSenado(json: unknown): Item[] {
  const envelope = ehObjeto(json) && ehObjeto(json.ListaDocumento) ? json.ListaDocumento.documentos : undefined;
  if (!ehObjeto(envelope)) throw new Error('resposta sem a lista de normas (o leiaute mudou?)');
  // Sem norma, `documento` não vem; com uma só, vem como objeto e não como lista.
  const doc = envelope.documento;
  const docs = registros(
    doc === undefined ? [] : ehObjeto(doc) ? [doc] : doc,
    (d) => typeof d.id === 'string' && typeof d.normaNome === 'string',
    'normas',
  );
  const itens: Item[] = [];
  for (const d of docs) {
    const ementa = textoJson(d.ementa);
    const id = textoJson(d.id);
    if (!id || !ementaDaAliquotaDeReferencia(ementa)) continue;
    itens.push({ id: `https://legis.senado.leg.br/norma/${id}`, titulo: `${textoJson(d.normaNome)}: ${ementa}` });
  }
  return ordenar(itens);
}

/**
 * Dados abertos do Senado, processos (`/dadosabertos/processo?sigla=PRS&tramitando=S`): os projetos de resolução em
 * tramitação cuja ementa trata da alíquota de referência. Avisa antes da resolução: o projeto aparece ao ser apresentado
 * e sai da lista ao virar norma, que então aparece na fonte das resoluções.
 */
export function extrairProcessosDoSenado(json: unknown): Item[] {
  const procs = registros(
    json,
    (p) =>
      (typeof p.codigoMateria === 'number' || typeof p.codigoMateria === 'string') &&
      typeof p.identificacao === 'string',
    'processos',
  );
  const itens: Item[] = [];
  for (const p of procs) {
    const ementa = textoJson(p.ementa);
    const codigo = p.codigoMateria;
    if ((typeof codigo !== 'number' && typeof codigo !== 'string') || !ementaDaAliquotaDeReferencia(ementa)) continue;
    itens.push({
      id: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codigo}`,
      titulo: `${textoJson(p.identificacao)}: ${ementa}`,
    });
  }
  return ordenar(itens);
}
