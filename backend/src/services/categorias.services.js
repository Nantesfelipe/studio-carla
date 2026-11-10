import * as repo from '../repositories/categorias.repository.js';
import { AppError } from '../utils/AppError.js';

export const listar = (opcoes) => repo.listar(opcoes);

export async function obter(id) {
  const categoria = await repo.buscarPorId(id);
  if (!categoria) throw new AppError('Categoria não encontrada', 404);
  return categoria;
}

export const criar = (dados) => repo.criar(dados);

export async function atualizar(id, dados) {
  const categoria = await repo.atualizar(id, dados);
  if (!categoria) throw new AppError('Categoria não encontrada', 404);
  return categoria;
}

export async function definirAtiva(id, ativa) {
  if (!ativa) {
    const total = await repo.contarServicosAtivos(id);
    if (total > 0) {
      throw new AppError(
        `A categoria tem ${total} serviço(s) ativo(s). Inative ou mova os serviços antes.`,
        409
      );
    }
  }
  const categoria = await repo.atualizarAtiva(id, ativa);
  if (!categoria) throw new AppError('Categoria não encontrada', 404);
  return categoria;
}