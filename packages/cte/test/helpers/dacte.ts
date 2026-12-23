/** CT-e sintéticos para o DACTE, autorizados pelo simulador ou só assinados. */
import { expect } from 'bun:test';
import { relogioManual } from '@sinete/core';
import type { Documento } from '@sinete/da';
import { dacte } from '../../src/da/index.ts';
import type { CteMontado, CteOsMontado, CteSimplificadoMontado, DadosCte } from '../../src/index.ts';
import { chaveDoc, cte, outraPessoa, SAO_PAULO } from './cte.ts';
import { assinar, cenario, certificado, montado } from './sim.ts';

export const LONGO: DadosCte = cte({
  expedidor: outraPessoa({ xNome: 'ARMAZEM GERAL SINTETICO LTDA' }),
  recebedor: outraPessoa({
    xNome: 'CENTRO DE DISTRIBUICAO SINTETICO',
    endereco: {
      ...SAO_PAULO,
      xLgr: `RODOVIA SINTETICA ${'QUILOMETRO CEM MARGEM DIREITA '.repeat(7)}`.trim(),
      xCpl: 'GALPAO 7, DOCA 12',
    },
  }),
  documentos: { nfe: Array.from({ length: 131 }, (_, i) => ({ chave: chaveDoc(i + 1) })) },
  prestacao: {
    componentes: Array.from({ length: 21 }, (_, i) => ({ xNome: `COMPONENTE ${i + 1}`, vComp: '10.00' })),
  },
  impostos: { icms: { CST: '00', vBC: '210.00', pICMS: '12' } },
  complemento: {
    xObs: 'Texto livre das observacoes do conhecimento, com palavras que se repetem ate o limite. '.repeat(22).trim(),
    obsCont: Array.from({ length: 10 }, (_, i) => ({
      xCampo: `Campo ${i + 1}`,
      xTexto: `Informacao ${i + 1} do emissor, ${'comprida '.repeat(12)}`.trim(),
    })),
  },
  veiculosNovos: [
    { chassi: '9BWZZZ377VT004251', cCor: 'PRT', xCor: 'PRETO', cMod: '123456', vUnit: '90000.00', vFrete: '1000.00' },
  ],
});

export const textosDe = (d: Documento, folha?: number): string[] =>
  (folha === undefined ? d.paginas : d.paginas.slice(folha, folha + 1)).flatMap((p) =>
    p.ops.flatMap((op) => (op.t === 'texto' ? [op.s] : [])),
  );
/** O texto logo depois do rótulo, que é o conteúdo do campo. */
export const campo = (d: Documento, rotulo: string): string | undefined => {
  const t = textosDe(d);
  return t[t.indexOf(rotulo) + 1];
};
/** Nada passa da borda, e os campos e tabelas do pé não invadem o que vem depois. */
export function conferirFolhas(d: Documento): void {
  expect(d.estatisticas.cortados).toBe(0);
  for (const p of d.paginas) {
    for (const op of p.ops) {
      if (op.t === 'texto') expect(op.y).toBeLessThanOrEqual(291);
      if (op.t === 'retangulo') {
        expect(op.h).toBeGreaterThan(0);
        expect(op.y + op.h).toBeLessThanOrEqual(290.01);
      }
    }
  }
}

let cert: ReturnType<typeof certificado> | undefined;

/** O `cteProc` que o simulador autorizou. */
export const cteProc = async (dados?: DadosCte): Promise<string> => procDe(await montado(dados));

/** O `cteProc`, o `cteSimpProc` ou o `cteOSProc` de um CT-e montado. */
export async function procDe(m: CteMontado | CteSimplificadoMontado | CteOsMontado): Promise<string> {
  cert ??= certificado();
  const c = await cert;
  const r = await cenario(c).cliente.autorizar(await assinar(m, c));
  if (r.tipo !== 'autorizado' || r.valor.cteProc === undefined) throw new Error(JSON.stringify(r));
  return r.valor.cteProc;
}

/** O mesmo CT-e como de produção. O DACTE não confere a assinatura, só mostra o que está no XML. */
export const deProducao = (xml: string): string => xml.replaceAll('<tpAmb>2</tpAmb>', '<tpAmb>1</tpAmb>');

/** O CT-e assinado e ainda não enviado, pelo certificado do CNPJ dado. */
export async function semProtocolo(dados?: DadosCte, cnpj?: string): Promise<string> {
  return assinar(await montado(dados), await certificado(cnpj === undefined ? {} : { cnpj }));
}

export const OFFLINE: NonNullable<DadosCte['contingencia']> = {
  tpEmis: '2',
  dhCont: relogioManual('2026-12-23T09:30:00-04:00').agora(),
  xJust: 'Sem acesso à internet na filial',
};

export async function casosDacte(): Promise<Record<string, Documento>> {
  const simples = await cteProc();
  return {
    producao: dacte(deProducao(simples)),
    homologacao: dacte(simples, { canhoto: false }),
    longo: dacte(deProducao(await cteProc(LONGO))),
    offline: dacte(deProducao(await semProtocolo(cte({ contingencia: OFFLINE })))),
    cancelado: dacte(deProducao(simples), { cancelado: true }),
  };
}
