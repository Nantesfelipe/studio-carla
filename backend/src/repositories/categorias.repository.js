import { query } from '../config/db.js';

const COLUNAS = 'id, nome, ordem, ativa';

export async function listar({ incluirInativas }) {
  const { rows } = await query(
    `SELECT ${COLUNAS} FROM categorias_servico
     WHERE ($1 OR ativa)
     ORDER BY ordem, id`,
    [incluirInativas]
  );
  return rows;
}

export async function buscarPorId(id) {
  const { rows } = await query(
    `SELECT ${COLUNAS} FROM categorias_servico WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function criar({ nome, ordem }) {
  const { rows } = await query(
    `INSERT INTO categorias_servico (nome, ordem)
     VALUES ($1, $2)
     RETURNING ${COLUNAS}`,
    [nome, ordem]
  );
  return rows[0];
}

export async function atualizar(id, { nome, ordem }) {
  const { rows } = await query(
    `UPDATE categorias_servico SET nome = $2, ordem = $3
     WHERE id = $1
     RETURNING ${COLUNAS}`,
    [id, nome, ordem]
  );
  return rows[0] ?? null;
}

export async function atualizarAtiva(id, ativa) {
  const { rows } = await query(
    `UPDATE categorias_servico SET ativa = $2
     WHERE id = $1
     RETURNING ${COLUNAS}`,
    [id, ativa]
  );
  return rows[0] ?? null;
}

export async function contarServicosAtivos(id) {
  const { rows } = await query(
    'SELECT count(*) AS total FROM servicos WHERE categoria_id = $1 AND ativo',
    [id]
  );
  return rows[0].total;
}