/**
 * Regras de cada tipo de evento no simulador (MOC CT-e 4.00 Visão Geral, itens 6.2 a 6.6, 6.8 e 6.9, NT 2023.002 e NT
 * 2026.004), depois das gerais. Fora do simulador: situação das NF-e e dos MDF-e.
 */

import { relogioFixo } from '@sinete/core';
import type { ElementoXml } from '@sinete/core/xml';
import { elementosFilhos } from '@sinete/core/xml';
import { lerChaveAcesso } from '@sinete/validators';
import { carregarDataset } from '../build/ibscbs.ts';
import { campoVedadoNaCartaCorrecao } from '../services/eventos.ts';
import type { CreditoPresumidoCte } from '../services/eventos-credito.ts';
import { conferirCredito, registroCredPres } from '../services/eventos-credito.ts';
import type { PedidoCteSim, RegistroCte, StatusSim } from './contexto.ts';
import { associados, em, eventosEmVigor, statusSim, texto } from './contexto.ts';

const PRAZO_DE_CANCELAMENTO = 168 * 3_600_000;
const PRAZO_DO_DESACORDO = 45 * 86_400_000;

/** Cancelamento de evento: o tipo que ele cancela e o campo com o protocolo do alvo. */
const ALVOS: Readonly<Record<string, readonly [tpEvento: string, campo: string]>> = {
  '110181': ['110180', 'nProtCE'],
  '110191': ['110190', 'nProtIE'],
  '610111': ['610110', 'nProtEvPrestDes'],
  '211111': ['211110', 'nProtApropCredPres'],
};

/** Protocolo do evento que este cancela, ou `undefined` quando não cancela evento. */
export function protocoloCancelado(tpEvento: string, det: ElementoXml): string | undefined {
  const alvo = ALVOS[tpEvento];
  return alvo === undefined ? undefined : texto(det, alvo[1]);
}

/** Comprovante de entrega e insucesso têm as mesmas regras, com campos e códigos próprios. */
const ENTREGA = {
  '110180': {
    data: 'dhEntrega',
    hash: 'dhHashEntrega',
    cStat: { data: '872', hash: '873', repetido: '870', semNfe: '865', comNfe: '871', chave: '860' },
  },
  '110190': {
    data: 'dhTentativaEntrega',
    hash: 'dhHashTentativaEntrega',
    cStat: { data: '918', hash: '919', repetido: '920', semNfe: '921', comNfe: '922', chave: '923' },
  },
} as const;

function regrasDaEntrega(
  p: PedidoCteSim,
  tpEvento: keyof typeof ENTREGA,
  det: ElementoXml,
  cte: RegistroCte,
): StatusSim | undefined {
  const { data, hash, cStat } = ENTREGA[tpEvento];
  const fora = (campo: string): boolean => {
    const dh = texto(det, campo);
    if (dh === '') return false;
    const ms = relogioFixo(dh).agora().getTime();
    return ms < cte.dhEmiMs || ms > p.agora.getTime();
  };
  if (texto(det, 'nProt') !== cte.nProt) return statusSim('222');
  if (fora(data)) return statusSim(cStat.data);
  if (fora(hash)) return statusSim(cStat.hash);
  if (eventosEmVigor(p.estado, cte.chave, tpEvento).length > 0) return statusSim(cStat.repetido);
  const nfe = elementosFilhos(det).filter((e) => e.local === 'infEntrega');
  if (cte.tpServ === '0' && cte.relacionaNfe && nfe.length === 0) return statusSim(cStat.semNfe);
  if (cte.tpServ !== '0' && nfe.length > 0) return statusSim(cStat.comNfe);
  for (const n of nfe) {
    const chNFe = texto(n, 'chNFe');
    const c = lerChaveAcesso(chNFe);
    if (c.ok && c.valor.mod === '55') continue;
    return statusSim(cStat.chave, { chNFe, Motivo: c.ok ? 'Modelo diferente de 55' : c.erro.mensagem });
  }
  const semJustificativa = texto(det, 'tpMotivo') === '4' && texto(det, 'xJustMotivo') === '';
  return semJustificativa ? statusSim('926') : undefined;
}

/** Apropriação do crédito presumido e o estorno dela, na ordem das regras da NT 2026.004, itens 10 e 11. */
async function regrasDoCredito(
  p: PedidoCteSim,
  tpEvento: '211110' | '211111',
  det: ElementoXml,
  cte: RegistroCte,
): Promise<StatusSim | undefined> {
  if (associados(p.estado, cte.chave, '3').length > 0) return statusSim('664');
  if (!cte.deAutonomoOuMei) return statusSim(tpEvento === '211110' ? '1060' : '1089');
  if (tpEvento === '211110') {
    const grupo = (nome: string): CreditoPresumidoCte | undefined => {
      const g = em(det, nome);
      return g === undefined ? undefined : { pCredPres: texto(g, 'pCredPres'), vCredPres: texto(g, 'vCredPres') };
    };
    const [falha] = conferirCredito(registroCredPres(await carregarDataset(), texto(det, 'cCredPres')), {
      vBCCredPres: texto(det, 'vBCCredPres'),
      ibs: grupo('gIBSCredPres'),
      cbs: grupo('gCBSCredPres'),
      declara: em(det, 'xDecPag') !== undefined,
    });
    return falha === undefined ? undefined : statusSim(falha[3]);
  }
  if (texto(det, 'nProt') !== cte.nProt) return statusSim('222');
  const alvo = eventosEmVigor(p.estado, cte.chave, '211110').find((e) => e.nProt === texto(det, 'nProtApropCredPres'));
  if (alvo === undefined) return statusSim('1002');
  const idEvento = texto(det, 'idEvento');
  if (idEvento.slice(0, 44) !== cte.chave) return statusSim('1086');
  if (idEvento.slice(44, 50) !== '211110') return statusSim('1087');
  return idEvento.slice(50) === String(alvo.nSeqEvento).padStart(3, '0') ? undefined : statusSim('1088');
}

export async function regrasDoTipo(
  p: PedidoCteSim,
  tpEvento: string,
  det: ElementoXml,
  cte: RegistroCte,
): Promise<StatusSim | undefined> {
  const { estado } = p;
  const idade = p.agora.getTime() - cte.dhRecbtoMs;
  const alvo = ALVOS[tpEvento];
  const substituido = (): StatusSim | undefined =>
    associados(estado, cte.chave, '3').length > 0 ? statusSim('664') : undefined;
  if (alvo !== undefined && tpEvento !== '211111') {
    // O cancelamento do desacordo não leva o protocolo do CT-e.
    if (tpEvento !== '610111' && texto(det, 'nProt') !== cte.nProt) return statusSim('222');
    const recusa = tpEvento === '610111' ? substituido() : undefined;
    if (recusa !== undefined) return recusa;
    const nProt = texto(det, alvo[1]);
    const existe = eventosEmVigor(estado, cte.chave, alvo[0]).some((e) => e.nProt === nProt);
    return existe ? undefined : statusSim('866');
  }
  if (tpEvento === '110110') {
    const modelo = cte.chave.slice(20, 22) === '67' ? '67' : '57';
    const vedada = elementosFilhos(det)
      .filter((e) => e.local === 'infCorrecao')
      .some((c) => campoVedadoNaCartaCorrecao(texto(c, 'grupoAlterado'), texto(c, 'campoAlterado'), modelo));
    if (vedada) return statusSim('681');
  }
  if (tpEvento === '110160' && cte.modal !== '06') return statusSim('679');
  const [cancelamento] = eventosEmVigor(estado, cte.chave, '110111');
  if (cancelamento !== undefined) {
    return statusSim('218', { nProt: cancelamento.nProt, dhCanc: cancelamento.dhRegEvento });
  }
  if (tpEvento === '211110' || tpEvento === '211111') return await regrasDoCredito(p, tpEvento, det, cte);
  if (tpEvento === '110180' || tpEvento === '110190') return regrasDaEntrega(p, tpEvento, det, cte);
  if (tpEvento === '610110') {
    return substituido() ?? (idade > PRAZO_DO_DESACORDO ? statusSim('787') : undefined);
  }
  if (tpEvento !== '110111') return substituido();
  if (idade > PRAZO_DE_CANCELAMENTO) return statusSim('220');
  if (texto(det, 'nProt') !== cte.nProt) return statusSim('222');
  if (cte.tpCTe === '3') return statusSim('574');
  // O MOC escreve a regra para o tipo 0, e a NT 2024.002 não a estende. O substituído do Simplificado segue a mesma.
  if (['0', '5', '6'].includes(cte.tpCTe) && associados(estado, cte.chave, '3').length > 0) return statusSim('576');
  if (cte.tpCTe === '0' && associados(estado, cte.chave, '1').length > 0) return statusSim('660');
  if (eventosEmVigor(estado, cte.chave, '110110').length > 0) return statusSim('523');
  return eventosEmVigor(estado, cte.chave, '110180').length > 0 ? statusSim('862') : undefined;
}
