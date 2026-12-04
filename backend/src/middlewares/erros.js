import { AppError } from '../utils/AppError.js';

const MENSAGENS_DUPLICADO = {
  clientes_telefone_key: 'Já existe uma cliente com esse telefone',
  uq_servicos_nome: 'Já existe um serviço com esse nome',
  uq_categorias_nome: 'Já existe uma categoria com esse nome',
  usuarios_email_key: 'Já existe um usuário com esse e-mail',
};

export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

export function tratarErros(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ erro: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  // códigos de erro do PostgreSQL
  if (err.code === '23505') {
    return res.status(409).json({
      erro: MENSAGENS_DUPLICADO[err.constraint] ?? 'Já existe um registro com esses dados',
    });
  }
  if (err.code === '23503') {
    return res.status(400).json({ erro: 'Referência inválida (ex.: categoria inexistente)' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
}