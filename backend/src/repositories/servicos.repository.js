import { query } from '../config/db.js';

const COLUNAS = `
  s.id, s.categoria_id, c.nome AS categoria, s.nome, s.descricao,
  s.preco, s.duracao_min, s.eh_adicional, s.ordem, s.ativo, s.configurado`;

export async function listar({ incluirInativos }) {
  const { rows } = await query(
    `SELECT ${COLUNAS}
     FROM servicos s
     JOIN categorias_servico c ON c.id = s.categoria_id
     WHERE ($1 OR s.ativo)
     ORDER BY c.ordem, s.ordem, s.id`,
    [incluirInativos]
  );
  return rows;
}

export async function buscarPorId(id) {
  const { rows } = await query(
    `SELECT ${COLUNAS}
     FROM servicos s
     JOIN categorias_servico c ON c.id = s.categoria_id
     WHERE s.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function criar(d) {
  const { rows } = await query(
    `INSERT INTO servicos
       (categoria_id, nome, descricao, preco, duracao_min, eh_adicional, ordem)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [d.categoria_id, d.nome, d.descricao, d.preco, d.duracao_min, d.eh_adicional, d.ordem]
  );
  return buscarPorId(rows[0].id);
}

export async function atualizar(id, d) {
  const { rowCount } = await query(
    `UPDATE servicos
     SET categoria_id = $2, nome = $3, descricao = $4, preco = $5,
         duracao_min = $6, eh_adicional = $7, ordem = $8
     WHERE id = $1`,
    [id, d.categoria_id, d.nome, d.descricao, d.preco, d.duracao_min, d.eh_adicional, d.ordem]
  );
  return rowCount ? buscarPorId(id) : null;
}

export async function atualizarAtivo(id, ativo) {
  const { rowCount } = await query(
    'UPDATE servicos SET ativo = $2 WHERE id = $1',
    [id, ativo]
  );
  return rowCount ? buscarPorId(id) : null;
}