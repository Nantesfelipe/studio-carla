import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function autenticar(req, res, next) {
  const token = req.cookies?.token;
  if (!token) throw new AppError('Não autenticado', 401);

  try {
    const dados = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    req.usuario = { id: Number(dados.sub), papel: dados.papel };
  } catch {
    throw new AppError('Sessão inválida ou expirada', 401);
  }
  next();
}

export const exigirPapel = (...papeis) => (req, res, next) => {
  if (!papeis.includes(req.usuario?.papel)) {
    throw new AppError('Sem permissão para esta ação', 403);
  }
  next();
};