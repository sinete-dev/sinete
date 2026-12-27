/**
 * A tabela do `podeImprimir` por documento, forma de emissão e código, nos perfis da NF-e, da NFC-e e do MDF-e: o que não
 * está na lista escrita aqui é falso, inclusive o código fora do catálogo. O emissor inteiro está em `imprimir.test.ts`.
 */
import { describe, expect, test } from 'bun:test';
import { ErroDeTempoEsgotado, ErroRespostaInvalida } from '@sinete/core';
import nfeCatalogo from '../../rejeicoes/src/data/rejeicoes.json' with { type: 'json' };
import mdfeCatalogo from '../../rejeicoes/src/data/rejeicoes-mdfe.json' with { type: 'json' };
import type { DesfechoDoPerfil } from '../src/desfecho.ts';
import { ouvirPrimeiroEnvio } from '../src/impressao.ts';
import { perfilMdfe } from '../src/mdfe.ts';
import { perfilNfe } from '../src/nfe.ts';

type Tipo = 'nfe' | 'mdfe';
type Passo = 'sem-resposta' | 'ilegivel' | 'recibo' | `${number}`;

const codigos = (c: unknown): string[] => {
  const lista = Object.values(c as Record<string, unknown>).find((v) => Array.isArray(v) && v.length > 100) as
    | { codigo: string }[]
    | undefined;
  return (lista ?? []).map((r) => r.codigo);
};
/** O catálogo, os códigos que ele não tem e as respostas do lote. */
const CODIGOS: Readonly<Record<Tipo, readonly string[]>> = {
  nfe: [...new Set([...codigos(nfeCatalogo), '103', '105', '108', '109', '114', '656', '999', '7777'])],
  mdfe: [...new Set([...codigos(mdfeCatalogo), '103', '105', '108', '109', '656', '678', '999', '7777'])],
};

const chave = (mod: string, tpEmis: string): string => `3526091122233300018${'1'}${mod}001000000001${tpEmis}123456780`;
const xml = (tipo: Tipo, mod: string, tpEmis: string): string => {
  const raiz = tipo === 'nfe' ? 'NFe' : 'MDFe';
  const assinatura =
    '<Signature xmlns="http://www.w3.org/2000/09/xmldsig#"><DigestValue>AAAA</DigestValue></Signature>';
  return `<${raiz} xmlns="http://www.portalfiscal.inf.br/${tipo}"><inf${raiz} Id="${raiz}${chave(mod, tpEmis)}"/>${assinatura}</${raiz}>`;
};

const recusa = (cStat: string) => ({ tipo: 'recusado', cStat, xMotivo: 'x', erros: [], statusHttp: 200 });

function clienteDe(envios: readonly Passo[], consulta: Passo): unknown {
  const fila = [...envios];
  const responder = (p: Passo | undefined): unknown => {
    if (p === undefined || p === 'sem-resposta') throw new ErroDeTempoEsgotado('sem resposta', 1);
    if (p === 'ilegivel') throw new ErroRespostaInvalida('resposta que não deu para ler');
    return p === 'recibo' ? { tipo: 'pendente', cStat: '103', xMotivo: 'x', referencia: '1' } : recusa(p);
  };
  return {
    ambiente: 'homologacao',
    autorizar: async () => responder(fila.shift()),
    aguardarRecibo: async () => responder(fila.shift()),
    consultar: async () => responder(consulta),
  };
}

async function primeiro(
  tipo: Tipo,
  mod: string,
  tpEmis: string,
  envios: readonly Passo[],
  consulta: Passo = '217',
): Promise<DesfechoDoPerfil> {
  const perfil = tipo === 'nfe' ? perfilNfe() : perfilMdfe();
  return (await perfil.enviar(clienteDe(envios, consulta) as never, xml(tipo, mod, tpEmis), 'primeiro')) as never;
}
const imprime = (d: DesfechoDoPerfil): boolean => d.tipo === 'pendente' && d.podeImprimir === true;

const FORMAS = [
  ['nfe', '65', '9', true],
  ['nfe', '55', '2', true],
  ['nfe', '55', '5', true],
  // EPEC: o papel depende do registro do evento, que o emissor não vê.
  ['nfe', '55', '4', false],
  ['nfe', '55', '1', false],
  ['nfe', '55', '6', false],
  ['nfe', '55', '7', false],
  ['nfe', '65', '1', false],
  ['mdfe', '58', '2', true],
  ['mdfe', '58', '1', false],
] as const;
const NAO_JULGA: Readonly<Record<Tipo, readonly string[]>> = {
  nfe: ['108', '109', '656', '999'],
  mdfe: ['108', '109', '678', '999'],
};

describe.each(FORMAS.map(([tipo, mod, tpEmis, papel]) => ({ tipo, mod, tpEmis, papel })))(
  '$tipo $mod tpEmis $tpEmis',
  ({ tipo, mod, tpEmis, papel }) => {
    const esperado = papel ? NAO_JULGA[tipo] : [];

    test('a primeira resposta: só a lista fechada imprime', async () => {
      const sim: string[] = [];
      for (const c of CODIGOS[tipo]) {
        if (imprime(await primeiro(tipo, mod, tpEmis, [c as Passo]))) sim.push(c);
      }
      expect(sim.sort()).toEqual([...esperado]);
    });

    test('a queda e o reenvio na mesma chamada: a mesma lista', async () => {
      const sim: string[] = [];
      for (const c of CODIGOS[tipo]) {
        if (imprime(await primeiro(tipo, mod, tpEmis, ['sem-resposta', c as Passo]))) sim.push(c);
      }
      expect(sim.sort()).toEqual([...esperado]);
    });

    test('a consulta recusada depois da queda: a mesma lista, e a ilegível não imprime', async () => {
      // As respostas que dizem algo da chave (217, situação do documento) seguem para o reenvio, que aqui cai.
      const sim: string[] = [];
      for (const c of [...NAO_JULGA[tipo], '7777', '215', '236']) {
        if (imprime(await primeiro(tipo, mod, tpEmis, ['sem-resposta'], c as Passo))) sim.push(c);
      }
      expect(sim.sort()).toEqual([...esperado]);
      expect(imprime(await primeiro(tipo, mod, tpEmis, ['sem-resposta'], 'ilegivel'))).toBe(false);
    });

    test('sem resposta nenhuma imprime; uma recusa, uma duplicidade ou uma resposta ilegível antes da queda, não', async () => {
      expect(imprime(await primeiro(tipo, mod, tpEmis, [], 'sem-resposta'))).toBe(papel);
      for (const antes of ['204', '539', 'ilegivel'] as const) {
        expect([antes, imprime(await primeiro(tipo, mod, tpEmis, [antes], 'sem-resposta'))]).toEqual([antes, false]);
        expect([antes, imprime(await primeiro(tipo, mod, tpEmis, [antes]))]).toEqual([antes, false]);
      }
    });
  },
);

test('lote recebido (103): a nota está na SEFAZ, e nenhuma forma de emissão imprime', async () => {
  for (const [tipo, mod, tpEmis] of FORMAS.filter(([t]) => t === 'nfe')) {
    for (const depois of ['sem-resposta', '105', '108', '656', '999'] as const) {
      const d = await primeiro(tipo, mod, tpEmis, ['recibo', depois], 'sem-resposta');
      expect([mod, tpEmis, depois, imprime(d)]).toEqual([mod, tpEmis, depois, false]);
    }
  }
});

test('o cliente chega ao perfil com os outros métodos e propriedades, e o que não é pendente passa intacto', async () => {
  const cliente = { ambiente: 'homologacao', outro: () => 'ok', autorizar: async () => recusa('781') };
  const regra = { tpEmis: new Set(['9']), naoJulga: new Set(['108']) };
  const d = { documento: 'nfe', tipo: 'recusado', id: chave('65', '9'), cStat: '781', xMotivo: 'x' } as never;
  const r = await ouvirPrimeiroEnvio(cliente, regra, async (c) => {
    expect([c.ambiente, c.outro(), await c.autorizar()]).toEqual(['homologacao', 'ok', recusa('781')]);
    return d;
  });
  expect(r).toBe(d);
});
