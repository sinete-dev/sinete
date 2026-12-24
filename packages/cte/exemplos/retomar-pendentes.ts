import { criarEmissorCte } from '@sinete/cte/emissor';
import type { ResumoRetomada } from '@sinete/emissor';
import { resumoParcial, retomarPendentes } from '@sinete/emissor';
import { criarMemoriaStore } from '@sinete/emissor/memoria';
import { dados } from './dados.ts';
import { prepararSimulador } from './simulador.ts';

const { gerarPfx, relogio, sim } = await prepararSimulador();
const store = criarMemoriaStore({ relogio }); // em produção, um TransmissaoStore sobre o seu banco
const viagens = new Map<string, { chave: string; estado: string }>(); // em produção, a tabela do seu sistema
const emissor = await criarEmissorCte({
  ...(await gerarPfx()),
  relogio, // só no simulador
  uf: 'MT',
  ambiente: 'homologacao',
  store,
  aoDecidir: ({ ref, id }, desfecho) => {
    const cancelado = desfecho.tipo === 'autorizado' && desfecho.situacaoAtual === 'cancelado';
    viagens.set(ref, { chave: id, estado: cancelado ? 'cancelado' : desfecho.tipo });
    console.log('guardar', ref, desfecho.tipo);
  },
});

async function emitirSemResposta(nCT: number, fase: 'antes' | 'depois', entrada = dados) {
  sim.injetarFalha({ tipo: 'derrubar', fase }, { servico: 'CTeRecepcaoSincV4' });
  sim.injetarFalha({ tipo: 'derrubar', fase: 'antes' }, { servico: 'CTeConsultaV4' });
  const d = await emissor.emitir(`viagem-${nCT}`, { ...entrada, nCT });
  if (d.tipo !== 'autorizado') viagens.set(`viagem-${nCT}`, { chave: d.id, estado: d.tipo }); // o aoDecidir já gravou
  console.log(nCT, d.tipo);
}

/** Os bytes das recusadas já saíram do store, e nenhum outro gancho avisa. Na `incerta`, o descarte falhou. */
function registrar(resumo?: ResumoRetomada) {
  for (const { ref, id, cStat, incerta } of resumo?.recusadas ?? []) {
    // Enquanto o lote rodava, o corrigido pode ter sido autorizado com a mesma ref. Fora isso, grave sempre,
    // mesmo sem linha na tabela: o processo pode ter caído antes de gravá-la.
    if (['autorizado', 'cancelado'].includes(viagens.get(ref)?.estado ?? '')) continue;
    viagens.set(ref, { chave: id, estado: incerta ? 'conferir' : `recusado ${cStat}` });
  }
}

/** O que o agendador chama a cada 10 minutos. */
async function job() {
  relogio.avancar(10 * 60_000); // só no simulador
  try {
    const r = await retomarPendentes({
      store,
      usarEmissor: (_registro, retomar) => retomar(emissor),
      aoAlertar: ({ ref }, ultimo, _tentativas, aviso) => {
        if ('erro' in ultimo) console.log('avisar:', ref, 'a retomada lançou', String(ultimo.erro));
        else console.log('avisar:', ref, aviso?.motivo, ultimo.tipo, 'cStat' in ultimo ? ultimo.cStat : '');
      },
    });
    registrar(r);
    console.log('job:', JSON.stringify(r.desfechos));
  } catch (erro) {
    registrar(resumoParcial(erro)); // o banco ou o seu aoAlertar falhou no meio: guarde o que já saiu
    throw erro;
  }
}

await emitirSemResposta(71, 'depois'); // a SEFAZ autorizou
await emitirSemResposta(72, 'antes'); // a SEFAZ não recebeu
await job();
await job(); // nada ficou parado

await emitirSemResposta(73, 'antes');
sim.definirParalisacao('108', 'MT');
for (let i = 0; i < 3; i++) await job(); // na terceira tentativa, o alerta
sim.definirParalisacao(undefined, 'MT');
relogio.avancar(3_600_000); // depois do alerta, uma tentativa por hora
await job();

// O emitente deste não é o dono do certificado: a SEFAZ recusa o conteúdo quando o job reenvia.
const { IE, xNome, CRT, endereco } = dados.emitente;
const outraEmpresa = { CNPJ: '11444777000161', IE, xNome, CRT, endereco };
await emitirSemResposta(74, 'antes', { ...dados, emitente: outraEmpresa });
await job();
for (const [ref, { estado }] of viagens) console.log(ref, estado);
await emissor.fechar();
