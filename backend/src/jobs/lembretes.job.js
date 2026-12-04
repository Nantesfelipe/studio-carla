import cron from 'node-cron';
import * as repo from '../repositories/lembretes.repository.js';
import {
  enviarLembrete, ErroWhatsapp, whatsappPronto, pausaEntreEnvios, statusWhatsapp,
} from '../integrations/whatsapp.js';
import { montarValores, renderizar } from '../utils/lembrete.js';

const MAX_TENTATIVAS = 3;
const ATRASOS_MIN = [2, 10];
const REPETIR_LOG_MS = 15 * 60 * 1000;
let rodando = false;

// Erros do ciclo que se repetem a cada minuto: imprime uma vez e depois resume.
const errosAtivos = new Map(); // chave -> { mensagem, ultimoLog, omitidos }

function registrarErro(chave, erro) {
  const mensagem = erro?.message ?? String(erro);
  const agora = Date.now();
  const atual = errosAtivos.get(chave);

  if (!atual || atual.mensagem !== mensagem) {
    errosAtivos.set(chave, { mensagem, ultimoLog: agora, omitidos: 0 });
    console.error(`[Agendador] ${chave}:`, erro);
    return;
  }
  if (agora - atual.ultimoLog >= REPETIR_LOG_MS) {
    console.error(
      `[Agendador] ${chave}: ${mensagem} (continua; ${atual.omitidos + 1} ocorrências desde o último aviso)`
    );
    atual.ultimoLog = agora;
    atual.omitidos = 0;
  } else {
    atual.omitidos += 1;
  }
}

function registrarRecuperacao(chave) {
  const atual = errosAtivos.get(chave);
  if (!atual) return;
  errosAtivos.delete(chave);
  const extra = atual.omitidos > 0 ? ` (${atual.omitidos} repetições omitidas)` : '';
  console.log(`[Agendador] ${chave}: voltou ao normal${extra}`);
}

function motivoParaNaoEnviar(d) {
  if (!d.lembrete_ativo) return 'lembretes_desativados';
  if (d.agendamento_status !== 'agendado') return `status_${d.agendamento_status}`;
  if (d.cliente_status === 'inativa') return 'cliente_inativa';
  if (!d.telefone) return 'sem_telefone';
  if (!d.consentimento_whatsapp) return 'sem_consentimento';
  if (d.minutos_ate_inicio < d.lembrete_antecedencia_minima_minutos) return 'atrasado';
  return null;
}

async function processar(reserva) {
  const d = await repo.carregarParaEnvio(reserva.id);
  const motivo = motivoParaNaoEnviar(d);
  if (motivo) {
    await repo.marcarIgnorado(reserva.id, motivo);
    return false;
  }

  const valores = montarValores({
    clienteNome: d.cliente_nome,
    data: d.data,
    horaInicio: d.hora_inicio,
    servicosTexto: d.servicos_texto,
    horaEnvio: d.hora_agora_local,
  });
  const texto = renderizar(d.mensagem_personalizada ?? d.lembrete_mensagem_modelo, valores);

  try {
    const { id } = await enviarLembrete({ telefone: d.telefone, texto });
    await repo.marcarEnviado(reserva.id, id);
    return true;
  } catch (erro) {
    const temporario = erro instanceof ErroWhatsapp ? erro.temporario : true;
    const podeRepetir = temporario && reserva.tentativas < MAX_TENTATIVAS;
    const atraso = podeRepetir ? (ATRASOS_MIN[reserva.tentativas - 1] ?? 10) : null;
    await repo.marcarFalha(reserva.id, erro.message, atraso);
    console.error(`Lembrete ${reserva.id} falhou (tentativa ${reserva.tentativas}):`, erro.message);
    return false;
  }
}

export async function executarCiclo() {
  if (rodando) return;

  if (!whatsappPronto()) {
    registrarErro('whatsapp', 'WhatsApp não está conectado; os lembretes ficam em espera');
    return;
  }
  registrarRecuperacao('whatsapp');

  rodando = true;
  try {
    await repo.recuperarTravados();
    const reservas = await repo.reservarVencidos();
    for (let i = 0; i < reservas.length; i += 1) {
      const reserva = reservas[i];
      let enviou = false;
      try {
        enviou = await processar(reserva);
      } catch (erro) {
        console.error(`Erro inesperado no lembrete ${reserva.id}:`, erro);
        await repo.marcarFalha(reserva.id, erro.message, reserva.tentativas < MAX_TENTATIVAS ? 5 : null);
      }
      if (enviou && i < reservas.length - 1) await pausaEntreEnvios();
    }
    registrarRecuperacao('ciclo');
  } catch (erro) {
    registrarErro('ciclo', erro);
  } finally {
    rodando = false;
  }
}

export function iniciarAgendador() {
  cron.schedule('* * * * *', executarCiclo);
  console.log(`Agendador de lembretes ativo (WhatsApp: ${statusWhatsapp().modo})`);
}