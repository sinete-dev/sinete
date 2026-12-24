import { describe, expect, test } from 'bun:test';
import { criarAutorizado, criarRecusado, ehCStat } from '@sinete/core';
import { rejeicaoPorCodigo } from '@sinete/rejeicoes';
import { rejeicaoMdfePorCodigo } from '@sinete/rejeicoes/mdfe';
import {
  completarRecusadoCte,
  completarResultadoCte,
  dicaRejeicaoCte,
  REJEICOES_CTE,
  rejeicaoCtePorCodigo,
  TABELA_REJEICOES_CTE,
} from '../src/rejeicoes/index.ts';
import motivos from '../src/sefaz-sim/motivos.json' with { type: 'json' };

// O mesmo critério do `@sinete/rejeicoes`: a orientação é lida por quem emite, não por quem integra.
const PROIBIDOS = /[—–;]|rejei[çc][ãa]o|\bcStat\b|xMotivo|\bXML\b|schema|cteProc|web ?service|\bsinete\b/i;
const TAGS = /\b(indIEToma|tpServ|docAnt|vRec|vTPrest|dhEmi|tpEmis|cClassTrib|tpRegimeIBSCBS|CRT|CFOP \d)\b/;

describe('catálogo do CT-e', () => {
  test('formato de cada entrada', () => {
    const docs = new Set(TABELA_REJEICOES_CTE.fontes.map((s) => s.id));
    expect(docs.size).toBe(12);
    let anterior = 0;
    for (const r of REJEICOES_CTE) {
      expect(ehCStat(r.codigo), r.codigo).toBe(true);
      expect(Number(r.codigo)).toBeGreaterThan(anterior);
      anterior = Number(r.codigo);
      expect(r.efeito).toBe('rejeicao');
      expect(r.mensagem.length, r.codigo).toBeGreaterThan(5);
      expect(r.mensagem, r.codigo).not.toMatch(/^Rejeição/);
      expect(r.fonte).toMatch(/^(MOC CT-e 4\.00 (Anexo I|Visão Geral)|CT-e NT 202[3-6]\.00\d v1\.\d\d)/);
      for (const regra of r.regras) expect(docs.has(regra.documento), `${r.codigo} ${regra.documento}`).toBe(true);
      const curadoria = [r.causaProvavel, r.comoCorrigir, r.referencia].filter((x) => x !== undefined).length;
      expect([0, 3], r.codigo).toContain(curadoria);
    }
    expect(REJEICOES_CTE.length).toBeGreaterThanOrEqual(560);
  });

  test('a dica da hora adiantada (212) não manda montar de novo o off-line, que já está impresso', () => {
    expect(rejeicaoCtePorCodigo('212')?.comoCorrigir).toMatch(/off-line.*não monte de novo.*mesmo XML/);
  });

  test('mensagens inteiras, com a regra e o item de onde saíram', () => {
    expect(rejeicaoCtePorCodigo('519')).toMatchObject({
      mensagem: 'CFOP inválido para operação',
      fonte: 'MOC CT-e 4.00 Anexo I, regra G050',
    });
    // A Visão Geral recomeça a numeração em cada evento: O06 é o prazo do cancelamento e outra coisa no EPEC.
    expect(rejeicaoCtePorCodigo('220')?.regras).toEqual([{ documento: 'moc400-visao-geral', id: '6.2.1.O06' }]);
    expect(rejeicaoCtePorCodigo('638')?.regras).toContainEqual({ documento: 'moc400-visao-geral', id: '6.1.1.O06' });
    // Letra da regra quebrada para a linha de baixo no PDF.
    // As duas regras em que o PDF deixa a coluna de aplicação em branco, ou em outra linha.
    expect(rejeicaoCtePorCodigo('915')?.regras).toContainEqual({ documento: 'cte-nt2024002', id: 'PAA05' });
    expect(rejeicaoCtePorCodigo('493')?.regras).toContainEqual({ documento: 'moc400-anexo1', id: 'I57' });
    expect(rejeicaoCtePorCodigo('388')?.regras).toContainEqual({ documento: 'cte-nt2025001', id: '5.004a' });
    // Mensagens que o PDF parte entre páginas ou acima da linha do código.
    expect(rejeicaoCtePorCodigo('661')?.mensagem).toBe('NFe inexistente na base de dados da SEFAZ');
    expect(rejeicaoCtePorCodigo('990')?.mensagem).toMatch(/^Vedado a utilização .* na versão 3\.00$/);
    expect(rejeicaoCtePorCodigo('840')?.mensagem).toBe(
      'Termo de Autorização de Fretamento é obrigatório para transporte de pessoas rodoviário interestadual',
    );
    expect(rejeicaoCtePorCodigo('678')?.mensagem).toBe('Consumo Indevido');
    // A primeira que o emitente do regime normal encontra em homologação.
    expect(rejeicaoCtePorCodigo('310')?.comoCorrigir).toContain('impostos.ibsCbs');
  });

  test('todo código que o simulador devolve como rejeição está no catálogo', () => {
    const fora = Object.keys(motivos.motivos).filter((c) => rejeicaoCtePorCodigo(c) === undefined);
    expect(fora.sort()).toEqual(['100', '101', '107', '134', '135', '136', '150']);
  });

  test('os códigos colidem com os da NF-e e com os do MDF-e', () => {
    expect(rejeicaoCtePorCodigo('220')?.mensagem).toBe('CTe autorizado há mais de 7 dias (168 horas)');
    expect(rejeicaoCtePorCodigo('220')?.mensagem).not.toBe(rejeicaoPorCodigo('220')?.mensagem);
    expect(rejeicaoCtePorCodigo('220')?.mensagem).not.toBe(rejeicaoMdfePorCodigo('220')?.mensagem);
  });

  test('orientação: no máximo duas frases, sem termo de integração', () => {
    const com = REJEICOES_CTE.filter((r) => r.orientacao !== undefined);
    expect(com.length).toBeGreaterThan(20);
    for (const { codigo, orientacao = '' } of com) {
      expect(orientacao, codigo).not.toMatch(PROIBIDOS);
      expect(orientacao, codigo).not.toMatch(TAGS);
      expect(orientacao.split(/[.!?](?:\s+|$)/).filter(Boolean).length, codigo).toBeLessThanOrEqual(2);
    }
    for (const c of ['204', '539', '631']) expect(dicaRejeicaoCte(c), c).not.toHaveProperty('orientacao');
  });

  test('completa o desfecho sem sobrescrever a dica que já veio', () => {
    const r = completarRecusadoCte(criarRecusado({ cStat: '519', xMotivo: 'x' }));
    expect(r.dica?.fonte).toBe('MOC CT-e 4.00 Anexo I, regra G050');
    expect(dicaRejeicaoCte('999')).toBeUndefined();
    const sem = criarRecusado({ cStat: '999', xMotivo: 'x' });
    expect(completarRecusadoCte(sem)).toBe(sem);
    const com = criarRecusado({ cStat: '519', xMotivo: 'x' }, { causaProvavel: 'a', comoCorrigir: 'b', fonte: 'c' });
    expect(completarRecusadoCte(com)).toBe(com);
    const ok = criarAutorizado({ cStat: '100', xMotivo: 'Autorizado' }, 1);
    expect(completarResultadoCte(ok)).toBe(ok);
  });
});
