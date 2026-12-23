/** Quadros e tabelas do DACTE próprios de cada modal (MOC CT-e 4.00, Anexo II, 2.21.4, 3 e 5.1 a 5.11). */

import textos from '../data/dacte.json' with { type: 'json' };
import type { Grupo } from './arvore.ts';
import { grupo, lista, rotulo, texto, textosDaLista, valor } from './arvore.ts';
import * as f from './formato.ts';

/** Rótulo, conteúdo e a parte da largura que o campo ocupa na linha. */
export type CampoDoModal = readonly [rotulo: string, valor: string, peso: number];

export interface QuadroDoModal {
  readonly titulo: string;
  readonly linhas: readonly (readonly CampoDoModal[])[];
}

export interface TabelaDacte {
  readonly titulo: string;
  /** Nome, largura em milímetros e, nos valores, o alinhamento à direita. */
  readonly colunas: readonly (readonly [nome: string, largura: number, direita?: boolean])[];
  readonly linhas: readonly (readonly string[])[];
  /** Nome do item da linha. Com ele, a célula que não cabe vai inteira para as observações (`PRESTAÇÃO 2, INÍCIO`). */
  readonly item?: string;
}

export interface ModalDacte {
  readonly quadros: readonly QuadroDoModal[];
  /** Vai na primeira folha até onde couber. */
  readonly tabela?: TabelaDacte;
  /** Artigos perigosos: na continuação, como o Anexo II pede para os casos específicos. */
  readonly perigosos?: TabelaDacte;
  /** Outras tabelas da continuação. A vazia não sai. */
  readonly complementares?: readonly TabelaDacte[];
}

const doModal: typeof textos.doModal = textos.doModal;
const data = (g: Grupo | undefined, nome: string): string => f.dataHora(texto(g, nome));
const juntar = (partes: readonly string[]): string => partes.filter(Boolean).join(', ');

function aereo(a: Grupo | undefined, ide: Grupo, compl: Grupo | undefined): ModalDacte {
  const tarifa = grupo(a?.tarifa);
  const carga = grupo(a?.natCarga);
  const perigosos = lista(a?.peri).map((p) => {
    const total = grupo(p.infTotAP);
    return [
      texto(p, 'nONU'),
      texto(p, 'qTotEmb'),
      valor(total, 'qTotProd'),
      rotulo(doModal.uniAP, texto(total, 'uniAP')),
    ];
  });
  return {
    quadros: [
      {
        titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL AÉREO',
        linhas: [
          [
            ['NÚMERO OPERACIONAL DO CONHECIMENTO AÉREO', texto(a, 'nOCA'), 3],
            ['CLASSE', rotulo(doModal.CL, texto(tarifa, 'CL')), 2],
            ['CÓDIGO DA TARIFA', texto(tarifa, 'cTar'), 2],
            ['VALOR DA TARIFA', valor(tarifa, 'vTar'), 2],
          ],
          [
            ['NÚMERO DA MINUTA', texto(a, 'nMinu'), 3],
            ['RETIRA', rotulo(doModal.retira, texto(ide, 'retira')), 1],
            ['DADOS RELATIVOS À RETIRADA DA CARGA', texto(ide, 'xDetRetira'), 5],
          ],
          [
            ['CARACTERÍSTICA ADICIONAL DO SERVIÇO', texto(compl, 'xCaracSer'), 3],
            ['DATA PREVISTA DA ENTREGA', data(a, 'dPrevAereo'), 2],
            ['DIMENSÃO (CM)', texto(carga, 'xDime'), 2],
            ['INFORMAÇÕES DE MANUSEIO', juntar(textosDaLista(carga?.cInfManu)), 2],
          ],
        ],
      },
    ],
    ...(perigosos.length === 0
      ? {}
      : {
          perigosos: {
            titulo: 'INFORMAÇÕES SOBRE OS ARTIGOS PERIGOSOS',
            colunas: [
              ['NÚMERO ONU/UN', 28],
              ['QUANTIDADE TOTAL DE VOLUMES CONTENDO ARTIGOS PERIGOSOS', 78],
              ['QUANTIDADE TOTAL DE ARTIGOS PERIGOSOS', 55],
              ['UNIDADE DE MEDIDA', 35],
            ],
            linhas: perigosos,
          },
        }),
  };
}

function aquaviario(a: Grupo | undefined): ModalDacte {
  const conteineres = lista(a?.detCont).map((c) => [
    texto(c, 'nCont'),
    juntar(lista(c.lacre).map((l) => texto(l, 'nLacre'))),
  ]);
  return {
    quadros: [
      {
        titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL AQUAVIÁRIO',
        linhas: [
          [
            ['IDENTIFICAÇÃO DO NAVIO/REBOCADOR', texto(a, 'xNavio'), 4],
            ['IDENTIFICAÇÃO DA BALSA', juntar(lista(a?.balsa).map((b) => texto(b, 'xBalsa'))), 5],
            ['VLR. DO AFRMM', valor(a, 'vAFRMM'), 2],
          ],
          // Fora da tabela do Anexo II, mas parte do grupo: a base do AFRMM e os dados da viagem.
          [
            ['BASE DO AFRMM', valor(a, 'vPrest'), 2],
            ['VIAGEM', texto(a, 'nViag'), 2],
            ['DIREÇÃO', rotulo(doModal.direc, texto(a, 'direc')), 1],
            ['IRIN', texto(a, 'irin'), 2],
            ['TIPO DE NAVEGAÇÃO', rotulo(doModal.tpNav, texto(a, 'tpNav')), 2],
          ],
        ],
      },
    ],
    ...(conteineres.length === 0
      ? {}
      : {
          tabela: {
            titulo: 'DETALHAMENTO DOS CONTÊINERES',
            colunas: [
              ['IDENTIFICAÇÃO DO CONTÊINER', 60],
              ['LACRES', 136],
            ],
            linhas: conteineres,
          },
        }),
  };
}

function ferroviario(a: Grupo | undefined): ModalDacte {
  const mutuo = grupo(a?.trafMut);
  const ferrovias = lista(mutuo?.ferroEnv).map((e) => [
    f.documento(texto(e, 'CNPJ')),
    texto(e, 'IE'),
    texto(e, 'cInt'),
    texto(e, 'xNome'),
  ]);
  return {
    quadros: [
      {
        titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL FERROVIÁRIO',
        linhas: [
          [
            ['TIPO DE TRÁFEGO', rotulo(doModal.tpTraf, texto(a, 'tpTraf')), 1],
            ['FLUXO FERROVIÁRIO', texto(a, 'fluxo'), 1],
            ['FERROVIA RESPONSÁVEL PELO FATURAMENTO', rotulo(doModal.ferrovia, texto(mutuo, 'respFat')), 1],
            ['FERROVIA EMITENTE DO CT-E', rotulo(doModal.ferrovia, texto(mutuo, 'ferrEmi')), 1],
            ['VALOR DO FRETE', valor(mutuo, 'vFrete'), 1],
          ],
        ],
      },
    ],
    ...(ferrovias.length === 0
      ? {}
      : {
          tabela: {
            titulo: 'INFORMAÇÕES DAS FERROVIAS ENVOLVIDAS',
            colunas: [
              ['CNPJ', 34],
              ['IE', 28],
              ['CÓD. INTERNO', 24],
              ['RAZÃO SOCIAL', 110],
            ],
            linhas: ferrovias,
          },
        }),
  };
}

/** O quadro do Anexo II para o dutoviário ficou "a ser utilizado no futuro": saem os campos que o leiaute tem hoje. */
function dutoviario(a: Grupo | undefined): ModalDacte {
  return {
    quadros: [
      {
        titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL DUTOVIÁRIO',
        linhas: [
          [
            ['VALOR UNITÁRIO', valor(a, 'vTar'), 2],
            ['INÍCIO DA PRESTAÇÃO', data(a, 'dIni'), 2],
            ['FIM DA PRESTAÇÃO', data(a, 'dFim'), 2],
            ['REFERÊNCIA DO PAGAMENTO', data(a, 'dRefPgto'), 2],
            ['CLASSIFICAÇÃO DO DUTO', rotulo(doModal.classDuto, texto(a, 'classDuto')), 2],
          ],
          [
            ['TIPO DE CONTRATAÇÃO', rotulo(doModal.tpContratacao, texto(a, 'tpContratacao')), 3],
            ['PONTO DE ENTRADA', texto(a, 'codPontoEntrada'), 2],
            ['PONTO DE SAÍDA', texto(a, 'codPontoSaida'), 2],
            ['CONTRATO DE CAPACIDADE', texto(a, 'nContrato'), 3],
          ],
        ],
      },
    ],
  };
}

function multimodal(a: Grupo | undefined): ModalDacte {
  const seguro = grupo(a?.seg);
  const seguradora = grupo(seguro?.infSeg);
  const quadro: QuadroDoModal = {
    titulo: 'INFORMAÇÕES ESPECÍFICAS DO TRANSPORTE MULTIMODAL DE CARGAS',
    linhas: [
      [
        ['Nº DO CERTIFICADO DO OPERADOR DE TRANSPORTE MULTIMODAL', texto(a, 'COTM'), 3],
        ['INDICADOR NEGOCIÁVEL', rotulo(doModal.indNegociavel, texto(a, 'indNegociavel')), 1],
      ],
    ],
  };
  if (seguro === undefined) return { quadros: [quadro] };
  return {
    quadros: [
      quadro,
      {
        titulo: 'INFORMAÇÕES DO SEGURO DO MULTIMODAL',
        linhas: [
          [
            ['CNPJ DA SEGURADORA', f.documento(texto(seguradora, 'CNPJ')), 1],
            ['NOME DA SEGURADORA', texto(seguradora, 'xSeg'), 1],
            ['NÚMERO DA APÓLICE', texto(seguro, 'nApol'), 1],
            ['NÚMERO DA AVERBAÇÃO', texto(seguro, 'nAver'), 1],
          ],
        ],
      },
    ],
  };
}

/** O que o modal do `ide` pede, também no complementar, que não tem o grupo dele e sai com os campos vazios. */
export function modalDacte(ide: Grupo, compl: Grupo | undefined, infModal: Grupo | undefined): ModalDacte {
  const g = (nome: string): Grupo | undefined => grupo(infModal?.[nome]);
  switch (texto(ide, 'modal')) {
    case '02':
      return aereo(g('aereo'), ide, compl);
    case '03':
      return aquaviario(g('aquav'));
    case '04':
      return ferroviario(g('ferrov'));
    case '05':
      return dutoviario(g('duto'));
    case '06':
      return multimodal(g('multimodal'));
    default: {
      const campo: CampoDoModal = ['RNTRC DA EMPRESA', texto(g('rodo'), 'RNTRC'), 1];
      return { quadros: [{ titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL RODOVIÁRIO', linhas: [[campo]] }] };
    }
  }
}
