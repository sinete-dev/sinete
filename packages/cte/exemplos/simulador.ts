import type { Assinador, RelogioManual } from '@sinete/core';
import { contextoDeTempo, relogioManual } from '@sinete/core';
import type { ClienteCte, DadosCte, MontarCteOpcoes } from '@sinete/cte';
import { assinarCte, criarClienteCte, montarCte } from '@sinete/cte';
import type { SefazSimCte } from '@sinete/cte/sefaz-sim';
import { criarSefazSimCte, redirecionarCteParaSim } from '@sinete/cte/sefaz-sim';
import type { CertificadoSintetico } from '@sinete/sefaz-sim';
import { certificadoSintetico, pfxSintetico, transporteSim, URL_BASE_SIM } from '@sinete/sefaz-sim';
import type { Transporte } from '@sinete/transport';

export interface Simulador {
  /** O relógio da SEFAZ e da emissão. Anda com `relogio.avancar(ms)`. */
  readonly relogio: RelogioManual;
  /** A SEFAZ simulada: provoca falhas e mostra o que foi registrado. */
  readonly sim: SefazSimCte;
  /** O ambiente e a data de emissão, para toda montagem. */
  readonly opcoes: MontarCteOpcoes;
  /** Assina o CT-e e os eventos, com o certificado da transportadora. */
  readonly assinador: Assinador;
  /** Os serviços da SEFAZ, com o mesmo certificado. */
  readonly cliente: ClienteCte;
  /** Monta, assina e autoriza numa chamada, para os exemplos que partem de um CT-e autorizado. */
  autorizar(dados: DadosCte): Promise<{ chave: string; nProt: string; cteProc: string }>;
  /** O certificado e o cliente de outra empresa. */
  certificadoDe(cnpj: string): Promise<CertificadoSintetico>;
  clienteDe(certificado: CertificadoSintetico): ClienteCte;
  /** Um PFX no lugar do arquivo da empresa, e o transporte que o usa. Só os exemplos do emissor precisam. */
  gerarPfx(): Promise<{ pfx: Uint8Array; senha: string; transporte: () => Transporte }>;
}

/** Uma SEFAZ simulada, vazia, e o que uma transportadora de MT precisa para falar com ela. */
export async function prepararSimulador(): Promise<Simulador> {
  const relogio = relogioManual('2026-12-23T10:00:00-04:00');
  const sim = criarSefazSimCte({ relogio });
  const opcoes: MontarCteOpcoes = { ambiente: 'homologacao', tempo: contextoDeTempo({ emissao: relogio }) };

  const certificadoDe = (cnpj: string) => certificadoSintetico({ relogio, papel: 'titular', cnpj });
  const transporteDe = (certificado: CertificadoSintetico) =>
    redirecionarCteParaSim(transporteSim(sim, { certificadoDoCliente: certificado.der }), URL_BASE_SIM);
  const clienteDe = (certificado: CertificadoSintetico) =>
    criarClienteCte({
      transporte: transporteDe(certificado),
      assinador: certificado.assinador,
      ambiente: 'homologacao',
      uf: 'MT',
      relogio,
    });

  const certificado = await certificadoDe('11222333000181');
  const { assinador } = certificado;
  const cliente = clienteDe(certificado);

  async function autorizar(dados: DadosCte) {
    const montagem = await montarCte(dados, opcoes);
    if (!montagem.ok) throw new Error(JSON.stringify(montagem.ocorrencias));
    const r = await cliente.autorizar(await assinarCte(montagem.valor, assinador));
    if (r.tipo !== 'autorizado') throw new Error(`${r.cStat} ${r.xMotivo}`);
    const { chCTe: chave, nProt, cteProc } = r.valor;
    if (nProt === undefined || cteProc === undefined) throw new Error(`autorização incompleta: ${chave}`);
    return { chave, nProt, cteProc };
  }

  async function gerarPfx() {
    const senha = 'senha-sintetica';
    const ac = await certificadoSintetico({ relogio, papel: 'ac' });
    const titular = await certificadoSintetico({ relogio, papel: 'titular', cnpj: '11222333000181', emissor: ac });
    return { pfx: pfxSintetico(titular, senha, { cadeia: [ac] }), senha, transporte: () => transporteDe(titular) };
  }

  return { relogio, sim, opcoes, assinador, cliente, autorizar, certificadoDe, clienteDe, gerarPfx };
}
