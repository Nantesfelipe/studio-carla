import * as repo from '../repositories/lembretes.repository.js';
import * as agendamentosRepo from '../repositories/agendamentos.repository.js';
import * as configRepo from '../repositories/configuracoes.repository.js';
import { AppError } from '../utils/AppError.js';
import { montarValores, renderizar, exigirMarcadoresValidos } from '../utils/lembrete.js';

const JA_ENVIADOS = ['processando', 'enviado', 'entregue', 'lido'];

function comPrevia(l) {
  if (!l) return null;
  const { lembrete_mensagem_modelo: modelo, ...resto } = l;
  const valores = montarValores({
    clienteNome: l.cliente_nome,
    data: l.data,
    horaInicio: l.hora_inicio,
    servicosTexto: l.servicos_texto,
    horaEnvio: l.hora_envio_local,
  });
  return { ...resto, previa: renderizar(l.mensagem_personalizada ?? modelo, valores) };
}

export async function agendar(agendamentoId) {
  const ag = await repo.dadosDoAgendamento(agendamentoId);
  if (!ag) return;

  if (ag.status !== 'agendado') {
    await repo.cancelarPendente(agendamentoId, `status_${ag.status}`);
    return;
  }
  const config = await configRepo.buscar();
  if (!config.lembrete_ativo) {
    await repo.cancelarPendente(agendamentoId, 'lembretes_desativados');
    return;
  }

  const calc = await repo.calcularEnvio(ag.inicio);
  let status = 'pendente';
  let motivo = null;
  if (!ag.telefone) {
    status = 'ignorado';
    motivo = 'sem_telefone';
  } else if (!ag.consentimento_whatsapp) {
    status = 'ignorado';
    motivo = 'sem_consentimento';
  } else if (calc.passou) {
    status = 'ignorado';
    motivo = 'horario_passou';
  } else if (calc.minutos_antes < config.lembrete_antecedencia_minima_minutos) {
    status = 'ignorado';
    motivo = 'antecedencia_insuficiente';
  }
  await repo.salvar(agendamentoId, { enviarEm: calc.enviar_em, status, motivo });
}

export async function agendarSeguro(agendamentoId) {
  try {
    await agendar(agendamentoId);
  } catch (erro) {
    console.error(`Falha ao calcular lembrete do agendamento ${agendamentoId}:`, erro);
  }
}

export async function cancelarSeguro(agendamentoId, motivo) {
  try {
    await repo.cancelarPendente(agendamentoId, motivo);
  } catch (erro) {
    console.error(`Falha ao cancelar lembrete do agendamento ${agendamentoId}:`, erro);
  }
}

export async function recalcularTodos() {
  const ids = await repo.idsParaRecalculo();
  for (const id of ids) await agendarSeguro(id);
}

// Chamado quando o celular ou o consentimento da cliente mudam.
export async function recalcularDaCliente(clienteId) {
  const ids = await repo.idsParaRecalculo(clienteId);
  for (const id of ids) await agendarSeguro(id);
}

export async function obter(agendamentoId) {
  const ag = await agendamentosRepo.buscarPorId(agendamentoId);
  if (!ag) throw new AppError('Agendamento não encontrado', 404);
  return { agendamento_id: agendamentoId, lembrete: comPrevia(await repo.obterPorAgendamento(agendamentoId)) };
}

export async function alterarHorario(agendamentoId, { data, hora, mensagem }) {
  const ag = await agendamentosRepo.buscarPorId(agendamentoId);
  if (!ag) throw new AppError('Agendamento não encontrado', 404);
  if (ag.status !== 'agendado') {
    throw new AppError('Só agendamentos com status "agendado" recebem lembrete', 409);
  }
  const atual = await repo.obterPorAgendamento(agendamentoId);
  if (atual && JA_ENVIADOS.includes(atual.status)) {
    throw new AppError('Este lembrete já foi enviado', 409);
  }
  if (mensagem) exigirMarcadoresValidos(mensagem);

  const config = await configRepo.buscar();
  const { inicio: enviarEm } = await agendamentosRepo.calcularPeriodo(data, hora, 0);
  const limite = new Date(new Date(ag.inicio).getTime() - config.lembrete_antecedencia_minima_minutos * 60000);
  if (enviarEm <= new Date()) throw new AppError('O horário de envio já passou', 400);
  if (enviarEm > limite) {
    throw new AppError(
      `O envio deve ser até ${config.lembrete_antecedencia_minima_minutos} min antes do atendimento`,
      400
    );
  }
  const texto = mensagem === undefined ? (atual?.mensagem_personalizada ?? null) : (mensagem || null);
  await repo.salvar(agendamentoId, { enviarEm, status: 'pendente', horarioAlterado: true, mensagem: texto });
  return obter(agendamentoId);
}

export async function alterarMensagem(agendamentoId, mensagem) {
  const atual = await repo.obterPorAgendamento(agendamentoId);
  if (!atual) throw new AppError('Este agendamento não tem lembrete', 404);
  if (atual.status !== 'pendente') {
    throw new AppError('Só é possível editar a mensagem de lembretes pendentes', 409);
  }
  const texto = mensagem?.trim() || null;
  if (texto) exigirMarcadoresValidos(texto);
  await repo.atualizarMensagem(agendamentoId, texto);
  return obter(agendamentoId);
}

export async function definirAtivo(agendamentoId, ativo) {
  const ag = await agendamentosRepo.buscarPorId(agendamentoId);
  if (!ag) throw new AppError('Agendamento não encontrado', 404);
  const atual = await repo.obterPorAgendamento(agendamentoId);
  if (atual && JA_ENVIADOS.includes(atual.status)) {
    throw new AppError('Este lembrete já foi enviado', 409);
  }
  if (ativo) {
    await agendar(agendamentoId);
  } else {
    const calc = await repo.calcularEnvio(ag.inicio);
    await repo.salvar(agendamentoId, {
      enviarEm: calc.enviar_em,
      status: 'cancelado',
      motivo: 'desativado_pela_admin',
    });
  }
  return obter(agendamentoId);
}

export async function listar(filtros) {
  const linhas = await repo.listar(filtros);
  return linhas.map(comPrevia);
}