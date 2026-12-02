import { query } from '../config/db.js';

export async function buscarPorEmail(email) {
  const { rows } = await query(
    'SELECT id, nome, email, senha_hash, papel FROM usuarios WHERE email = $1',
    [email]
  );
  return rows[0] ?? null;
}

export async function buscarPorId(id) {
  const { rows } = await query(
    'SELECT id, nome, email, papel FROM usuarios WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

export async function criar({ nome, email, senhaHash, papel }) {
  const { rows } = await query(
    `INSERT INTO usuarios (nome, email, senha_hash, papel)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nome, email, papel`,
    [nome, email, senhaHash, papel]
  );
  return rows[0];
}

export async function buscarHashPorId(id) {
  const { rows } = await query('SELECT senha_hash FROM usuarios WHERE id = $1', [id]);
  return rows[0]?.senha_hash;
}

export async function atualizarSenha(id, hash) {
  await query('UPDATE usuarios SET senha_hash = $2 WHERE id = $1', [id, hash]);
}