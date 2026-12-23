import { describe, expect, test } from 'bun:test';
import { UFS } from '@sinete/core';
import type { CteServico } from '../src/index.ts';
import {
  cteAutorizadorDaUf,
  cteContingenciaDaUf,
  cteEndpoint,
  cteHostsDoAmbiente,
  cteUrlQrCode,
  emitidoNaSvc,
} from '../src/index.ts';

const SERVICOS: readonly CteServico[] = [
  'CTeRecepcaoSincV4',
  'CTeConsultaV4',
  'CTeStatusServicoV4',
  'CTeRecepcaoEventoV4',
  'CTeRecepcaoOSV4',
  'CTeRecepcaoGTVeV4',
  'CTeRecepcaoSimpV4',
];
const siglas = UFS.map((u) => u.sigla);

describe('endpoints do CT-e', () => {
  test('cada UF tem autorizador, SVC e os sete serviços nos dois ambientes, em https', () => {
    expect(siglas).toHaveLength(27);
    for (const uf of siglas) {
      for (const ambiente of ['producao', 'homologacao'] as const) {
        for (const servico of SERVICOS) {
          for (const contingencia of [undefined, 'svc'] as const) {
            const e = cteEndpoint({ ambiente, servico, uf, ...(contingencia ? { contingencia } : {}) });
            expect(e.url).toStartWith('https://');
            // O último trecho da URL é o nome do serviço: pega o rótulo trocado de MG na página de origem.
            expect(e.url.split('/').at(-1)?.replace('.asmx', '')).toBe(servico);
            expect(/hom|hcte/.test(e.host)).toBe(ambiente === 'homologacao');
            expect(cteHostsDoAmbiente(ambiente)).toContain(e.host);
          }
        }
        expect(cteUrlQrCode(uf, ambiente)).toMatch(/^https?:\/\//);
      }
    }
  });

  test('autorizador normal e SVC de cada UF', () => {
    const da = (a: string): string[] => siglas.filter((u) => cteAutorizadorDaUf(u) === a).sort();
    expect(da('SVSP')).toEqual(['AP', 'PE', 'RR', 'SP']);
    for (const uf of ['MG', 'MS', 'MT', 'PR'] as const) expect(da(uf)).toEqual([uf]);
    expect(da('SVRS')).toHaveLength(19);
    expect(siglas.filter((u) => cteContingenciaDaUf(u) === 'SVC-RS').sort()).toEqual([
      'AP',
      'MS',
      'MT',
      'PE',
      'RR',
      'SP',
    ]);
  });

  test('a SVC atende nos endereços da SVRS e da SVSP', () => {
    const url = (uf: 'MT' | 'MG' | 'RS' | 'SP', contingencia?: 'svc'): string =>
      cteEndpoint({
        ambiente: 'producao',
        servico: 'CTeRecepcaoSincV4',
        uf,
        ...(contingencia ? { contingencia } : {}),
      }).url;
    expect(url('MT', 'svc')).toBe(url('RS'));
    expect(url('MG', 'svc')).toBe(url('SP'));
    expect(url('MT')).toBe('https://cte.sefaz.mt.gov.br/ctews2/services/CTeRecepcaoSincV4');
    expect([...'1278'].filter(emitidoNaSvc)).toEqual(['7', '8']);
  });
});
