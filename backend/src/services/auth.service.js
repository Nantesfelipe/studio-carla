import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as usuarios from '../repositories/usuarios.repository.js';
import { AppError } from '../utils/AppError.js';

export async function login(email, senha) {
  const usuario = await usuarios.buscarPorEmail(email.trim().toLowerCase());
  const senhaOk = usuario && (await bcrypt.compare(senha, usuario.senha_hash));

  if (!senhaOk) throw new AppError('E-mail ou senha inválidos', 401);

  const token = jwt.sign({ papel: usuario.papel }, env.jwtSecret, {
    subject: String(usuario.id),
    expiresIn: '8h',
    algorithm: 'HS256',
  });

  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel },
  };
}

export async function obterUsuario(id) {
  const usuario = await usuarios.buscarPorId(id);
  if (!usuario) throw new AppError('Sessão inválida ou expirada', 401);
  return usuario;
}

export async function alterarSenha(usuarioId, senhaAtual, novaSenha) {
  const hash = await usuarios.buscarHashPorId(usuarioId);
  if (!hash || !(await bcrypt.compare(senhaAtual, hash))) {
    throw new AppError('Senha atual incorreta', 400);
  }
  if (senhaAtual === novaSenha) {
    throw new AppError('A nova senha deve ser diferente da atual', 400);
  }
  await usuarios.atualizarSenha(usuarioId, await bcrypt.hash(novaSenha, 12));
}