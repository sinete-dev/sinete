/** O que o DACTE OS (MOC CT-e 4.00, Anexo II, itens 4 e 6) mostra a mais ou no lugar do que é do DACTE. */

import textos from '../data/dacte.json' with { type: 'json' };
import type { Grupo } from './arvore.ts';
import { grupo, lista, rotulo, texto, valor } from './arvore.ts';
import type { DocumentoDacte } from './entrada.ts';
import * as f from './formato.ts';
import type { ModalDacte, QuadroDoModal, TabelaDacte } from './modal.ts';

/** Percurso e serviço prestado, que tomam o lugar dos participantes e da carga. */
export interface ServicoDoOs {
  readonly percurso: string;
  readonly quantidade: string;
  readonly descricao: string;
}

export function servicoDoOs(ide: Grupo, norm: Grupo | undefined): ServicoDoOs {
  const servico = grupo(norm?.infServico);
  return {
    percurso: lista(ide.infPercurso)
      .map((p) => texto(p, 'UFPer'))
      .join(' - '),
    quantidade: f.numero(texto(grupo(servico?.infQ), 'qCarga'), 0),
    descricao: texto(servico, 'xDescServ'),
  };
}

/** Seguros, o quadro do modal rodoviário, o único que o OS tem, e, na continuação, os seguros a mais e os componentes das GTV-e. */
export function modalDoOs(ide: Grupo, norm: Grupo | undefined): ModalDacte {
  const rodo = grupo(grupo(norm?.infModal)?.rodoOS);
  const veiculo = grupo(rodo?.veic);
  const dono = grupo(veiculo?.prop);
  const fretamento = grupo(rodo?.infFretamento);
  const seguros = lista(norm?.seg).map((s) => [
    rotulo(textos.respSegDoOs, texto(s, 'respSeg')),
    texto(s, 'xSeg'),
    texto(s, 'nApol'),
  ]);
  const [primeiro = ['', '', ''], ...outros] = seguros;
  const modal: QuadroDoModal = {
    titulo: 'INFORMAÇÕES ESPECÍFICAS DO MODAL RODOVIÁRIO',
    linhas: [
      [
        ['TERMO DE AUTORIZAÇÃO DE FRETAMENTO', texto(rodo, 'TAF'), 3],
        ['Nº DE REGISTRO ESTADUAL', texto(rodo, 'NroRegEstadual'), 4],
        ['PLACA DO VEÍCULO', [texto(veiculo, 'placa'), texto(veiculo, 'UF')].filter(Boolean).join(' - '), 2],
        ['RENAVAM DO VEÍCULO', texto(veiculo, 'RENAVAM'), 2],
        ['CNPJ/CPF DO PROPRIETÁRIO', f.documento(texto(dono, 'CNPJ', 'CPF')), 3],
      ],
      ...(dono === undefined && fretamento === undefined
        ? []
        : [
            [
              ['TAF DO PROPRIETÁRIO', texto(dono, 'TAF'), 3],
              ['Nº DE REGISTRO ESTADUAL DO PROPRIETÁRIO', texto(dono, 'NroRegEstadual'), 4],
              ['FRETAMENTO', rotulo(textos.tpFretamento, texto(fretamento, 'tpFretamento')), 2],
              ['DATA E HORA DA VIAGEM', f.dataHora(texto(fretamento, 'dhViagem')), 5],
            ] as const,
          ]),
    ],
  };
  const complementares: TabelaDacte[] = [
    {
      titulo: 'SEGURO DA VIAGEM',
      colunas: [
        ['RESPONSÁVEL', 60],
        ['NOME DA SEGURADORA', 76],
        ['NÚMERO DA APÓLICE', 60],
      ],
      linhas: outros,
    },
    {
      titulo: 'COMPONENTES DO VALOR DAS GTV-e',
      colunas: [
        ['CHAVE DA GTV-e', 90],
        ['COMPONENTE', 66],
        ['VALOR', 40, true],
      ],
      linhas: lista(norm?.infGTVe).flatMap((g) =>
        lista(g.Comp).map((c) => [
          f.chave(texto(g, 'chCTe')),
          texto(c, 'xComp') || rotulo(textos.tpCompDaGtve, texto(c, 'tpComp')),
          valor(c, 'vComp'),
        ]),
      ),
    },
  ];
  return {
    quadros: [
      {
        titulo: 'SEGURO DA VIAGEM',
        linhas: [
          [
            ['RESPONSÁVEL', primeiro[0] ?? '', 1],
            ['NOME DA SEGURADORA', primeiro[1] ?? '', 1],
            ['NÚMERO DA APÓLICE', primeiro[2] ?? '', 1],
          ],
        ],
      },
      ...(['', '01'].includes(texto(ide, 'modal')) ? [modal] : []),
    ],
    complementares,
  };
}

/** Documentos referenciados, GTV-e e o CT-e OS cancelado. O modelo não tem quadro para eles: a tabela só sai se houver. */
export function documentosDoOs(
  norm: Grupo | undefined,
  daChave: (chave: string, tipo?: string) => DocumentoDacte,
): DocumentoDacte[] {
  const referenciados = lista(norm?.infDocRef).map((d): DocumentoDacte => {
    const bpe = texto(d, 'chBPe');
    if (bpe !== '') return daChave(bpe, 'BP-e');
    const serie = [texto(d, 'serie'), texto(d, 'subserie')].filter(Boolean).join('-');
    const v = valor(d, 'vDoc');
    return {
      tipo: `DOC. DE ${f.dataHora(texto(d, 'dEmi'))}${v === '' ? '' : ` VALOR ${v}`}`,
      emitente: '',
      numero: [serie, texto(d, 'nDoc')].filter(Boolean).join('/'),
    };
  });
  const cancelado = texto(norm, 'refCTeCanc');
  return [
    ...referenciados,
    ...lista(norm?.infGTVe).map((g) => daChave(texto(g, 'chCTe'), 'GTV-e')),
    ...(cancelado === '' ? [] : [daChave(cancelado, 'CT-e OS CANCELADO')]),
  ];
}

/** Tributos federais (`infTribFed`), que o modelo não tem: saem nas observações. */
export function tributosFederais(imp: Grupo | undefined): string {
  const g = grupo(imp?.infTribFed);
  const partes = (['PIS', 'COFINS', 'IR', 'INSS', 'CSLL'] as const).flatMap((t) => {
    const v = valor(g, `v${t}`);
    return v === '' ? [] : [`${t} ${v}`];
  });
  return partes.length === 0 ? '' : `Tributos federais: ${partes.join(' | ')}.`;
}
