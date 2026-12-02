import { query } from '../config/db.js';
export { hojeNoFuso } from './configuracoes.repository.js';


export async function listarPorCliente(clienteId) {
  const { rows } = await query(
    `SELECT r.* FROM retornos r
     WHERE r.cliente_id = $1
     ORDER BY r.data_retorno DESC, r.id DESC`,
    [clienteId]
  );
  return rows;
}

export async function listarPorPeriodo({ status, de, ate }) {
  const { rows } = await query(
    `SELECT r.*, c.nome AS cliente, c.telefone
     FROM retornos r
     JOIN clientes c ON c.id = r.cliente_id
     WHERE ($1::text IS NULL OR r.status = $1)
       AND r.data_retorno BETWEEN $2::date AND $3::date
     ORDER BY r.data_retorno, c.nome`,
    [status, de, ate]
  );
  return rows;
}

export async function buscarPorId(id) {
  const { rows } = await query('SELECT * FROM retornos WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function criar(clienteId, d) {
  const { rows } = await query(
    `INSERT INTO retornos (cliente_id, data_retorno, observacao)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [clienteId, d.data_retorno, d.observacao]
  );
  return rows[0];
}

export async function atualizar(id, d) {
  const { rows } = await query(
    `UPDATE retornos SET data_retorno = $2, observacao = $3
     WHERE id = $1
     RETURNING *`,
    [id, d.data_retorno, d.observacao]
  );
  return rows[0] ?? null;
}

export async function atualizarStatus(id, status) {
  const { rows } = await query(
    'UPDATE retornos SET status = $2 WHERE id = $1 RETURNING *',
    [id, status]
  );
  return rows[0] ?? null;
}