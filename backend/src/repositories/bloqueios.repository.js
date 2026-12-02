import { query } from '../config/db.js';

// Converte os timestamps do banco para datas e horas do fuso do estúdio
const BASE = `
  SELECT b.id, b.motivo, b.dia_inteiro, b.recorrente_anual, b.inicio, b.fim,
         (b.inicio AT TIME ZONE c.fuso_horario)::date AS data_inicio,
         ((b.fim AT TIME ZONE c.fuso_horario) - interval '1 second')::date AS data_fim,
         CASE WHEN b.dia_inteiro THEN NULL
              ELSE to_char(b.inicio AT TIME ZONE c.fuso_horario, 'HH24:MI') END AS hora_inicio,
         CASE WHEN b.dia_inteiro THEN NULL
              ELSE to_char(b.fim AT TIME ZONE c.fuso_horario, 'HH24:MI') END AS hora_fim
  FROM bloqueios b
  CROSS JOIN configuracoes c
  WHERE c.id = 1`;

export async function listarCandidatos({ de, ate }) {
  const { rows } = await query(
    `WITH bl AS (${BASE})
     SELECT * FROM bl
     WHERE recorrente_anual OR (data_inicio <= $2::date AND data_fim >= $1::date)
     ORDER BY data_inicio, id`,
    [de, ate]
  );
  return rows;
}

export async function buscarPorId(id) {
  const { rows } = await query(`WITH bl AS (${BASE}) SELECT * FROM bl WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function criar(p) {
  const { rows } = await query(
    `INSERT INTO bloqueios (inicio, fim, dia_inteiro, motivo, recorrente_anual)
     SELECT ($1::date + $2::time) AT TIME ZONE c.fuso_horario,
            ($3::date + $4::time) AT TIME ZONE c.fuso_horario,
            $5::boolean, $6::text, $7::boolean
     FROM configuracoes c WHERE c.id = 1
     RETURNING id`,
    [p.inicioData, p.inicioHora, p.fimData, p.fimHora, p.diaInteiro, p.motivo, p.recorrente]
  );
  return rows[0].id;
}

export async function atualizar(id, p) {
  const { rowCount } = await query(
    `UPDATE bloqueios b
     SET inicio = ($2::date + $3::time) AT TIME ZONE c.fuso_horario,
         fim = ($4::date + $5::time) AT TIME ZONE c.fuso_horario,
         dia_inteiro = $6, motivo = $7, recorrente_anual = $8
     FROM configuracoes c
     WHERE b.id = $1 AND c.id = 1`,
    [id, p.inicioData, p.inicioHora, p.fimData, p.fimHora, p.diaInteiro, p.motivo, p.recorrente]
  );
  return rowCount > 0;
}

export async function remover(id) {
  const { rowCount } = await query('DELETE FROM bloqueios WHERE id = $1', [id]);
  return rowCount > 0;
}