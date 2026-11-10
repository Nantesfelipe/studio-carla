import bcrypt from 'bcryptjs';
import { criar } from '../repositories/usuarios.repository.js';
import { pool } from '../config/db.js';

const [nome, email, senha, papel = 'admin'] = process.argv.slice(2);

if (!nome || !email || !senha) {
  console.error('Uso: node --env-file=.env src/scripts/criar-admin.js "Nome" "email" "senha" [admin|atendente]');
  process.exit(1);
}
if (senha.length < 8) {
  console.error('A senha deve ter no mínimo 8 caracteres');
  process.exit(1);
}
if (!['admin', 'atendente'].includes(papel)) {
  console.error('O papel deve ser admin ou atendente');
  process.exit(1);
}

try {
  const senhaHash = await bcrypt.hash(senha, 12);
  const usuario = await criar({ nome, email: email.trim().toLowerCase(), senhaHash, papel });
  console.log('Usuário criado:', usuario);
} catch (erro) {
  console.error(erro.code === '23505' ? 'Já existe um usuário com esse e-mail' : erro);
  process.exitCode = 1;
} finally {
  await pool.end();
}