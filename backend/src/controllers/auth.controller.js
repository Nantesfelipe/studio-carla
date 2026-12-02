import * as service from '../services/auth.service.js';
import { env } from '../config/env.js';

const opcoesBase = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.nodeEnv === 'production',
};

export async function login(req, res) {
  const { token, usuario } = await service.login(req.body.email, req.body.senha);
  res.cookie('token', token, { ...opcoesBase, maxAge: 8 * 60 * 60 * 1000 });
  res.json(usuario);
}

export function logout(req, res) {
  res.clearCookie('token', opcoesBase);
  res.status(204).end();
}

export async function eu(req, res) {
  res.json(await service.obterUsuario(req.usuario.id));
}

export async function alterarSenha(req, res) {
  await service.alterarSenha(req.usuario.id, req.body.senha_atual, req.body.nova_senha);
  res.status(204).end();
}