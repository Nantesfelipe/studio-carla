import * as repo from '../repositories/clientes.repository.js';
import { AppError } from '../utils/AppError.js';
import * as agendamentosRepo from '../repositories/agendamentos.repository.js';
import * as lembretes from './lembretes.service.js';

const ehAdmin = (papel) => papel === 'admin';

// Só a admin enxerga alergias_obs (RNF08).
function visivel(cliente, papel) {
  if (ehAdmin(papel)) return cliente;
  const { alergias_obs, ...resto } = cliente;
  return resto;
}

export async function listar({ status, busca, pagina, limite }, papel) {
  const offset = (pagina - 1) * limite;
  const { dados, total } = await repo.listar({ status, busca, limite, offset });
  return { dados: dados.map((c) => visivel(c, papel)), total, pagina, limite };
}

export async function obter(id, papel) {
  const cliente = await repo.buscarPorId(id);
  if (!cliente) throw new AppError('Cliente não encontrada', 404);
  return visivel(cliente, papel);
}

export async function criar(dados, papel) {
  // Atendente não grava alergia, mesmo que envie o campo.
  const final = ehAdmin(papel) ? dados : { ...dados, alergias_obs: null };
  return visivel(await repo.criar(final), papel);
}

export async function atualizar(id, dados, papel) {
  const antes = await repo.buscarPorId(id);
  if (!antes) throw new AppError('Cliente não encontrada', 404);

  const cliente = await repo.atualizar(id, dados, { editaAlergias: ehAdmin(papel) });
  if (!cliente) throw new AppError('Cliente não encontrada', 404);

  // Celular preenchido (ou consentimento mudado): refaz os lembretes dos próximos atendimentos.
  if (
    antes.telefone !== cliente.telefone ||
    antes.consentimento_whatsapp !== cliente.consentimento_whatsapp
  ) {
    try {
      await lembretes.recalcularDaCliente(id);
    } catch (erro) {
      console.error(`Falha ao recalcular lembretes da cliente ${id}:`, erro);
    }
  }
  return visivel(cliente, papel);
}

export async function definirStatus(id, status, papel) {
  if (status === 'inativa') {
    const futuros = await agendamentosRepo.contarFuturosDaCliente(id);
    if (futuros > 0) {
      throw new AppError(
        `A cliente tem ${futuros} agendamento(s) futuro(s). Cancele ou conclua antes de inativar.`,
        409
      );
    }
  }
  const cliente = await repo.atualizarStatus(id, status);
  if (!cliente) throw new AppError('Cliente não encontrada', 404);
  return visivel(cliente, papel);
}