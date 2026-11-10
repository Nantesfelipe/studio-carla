import * as repo from '../repositories/servicos.repository.js';
import { AppError } from '../utils/AppError.js';

export const listar = (opcoes) => repo.listar(opcoes);

export async function obter(id) {
  const servico = await repo.buscarPorId(id);
  if (!servico) throw new AppError('Serviço não encontrado', 404);
  return servico;
}

export const criar = (dados) => repo.criar(dados);

export async function atualizar(id, dados) {
  const servico = await repo.atualizar(id, dados);
  if (!servico) throw new AppError('Serviço não encontrado', 404);
  return servico;
}

export async function definirAtivo(id, ativo) {
  const servico = await repo.atualizarAtivo(id, ativo);
  if (!servico) throw new AppError('Serviço não encontrado', 404);
  return servico;
}