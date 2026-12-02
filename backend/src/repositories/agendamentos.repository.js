import { pool, query } from '../config/db.js';

export async function buscarCliente(id) {
  const { rows } = await query('SELECT id, status FROM clientes WHERE id = $1', [id]);
  return rows[0];
}

export async function buscarServicos(ids) {
  const { rows } = await query(
    `SELECT id, nome, preco, duracao_min, eh_adicional, ativo, configurado
       FROM servicos WHERE id = ANY($1::bigint[])`,
    [ids]
  );
  return rows;
}

export async function calcularPeriodo(data, hora, minutos) {
  const { rows } = await query(
    `SELECT (($1::date + $2::time) AT TIME ZONE fuso_horario) AS inicio,
            (($1::date + $2::time) AT TIME ZONE fuso_horario) + make_interval(mins => $3::int) AS fim,
            fuso_horario AS fuso
       FROM configuracoes`,
    [data, hora, minutos]
  );
  return rows[0];
}

export async function bloqueiosNoPeriodo(inicio, fim, fuso) {
  const { rows } = await query(
    `SELECT b.id, b.motivo
       FROM bloqueios b
      WHERE (NOT b.recorrente_anual AND b.inicio < $2::timestamptz AND b.fim > $1::timestamptz)
         OR (b.recorrente_anual AND EXISTS (
              SELECT 1
                FROM generate_series(-1, 1) AS d(k)
               CROSS JOIN LATERAL (
                 SELECT EXTRACT(YEAR FROM $1::timestamptz AT TIME ZONE $3::text)::int
                      - EXTRACT(YEAR FROM b.inicio AT TIME ZONE $3::text)::int + d.k AS anos
               ) a
               WHERE a.anos >= 0
                 AND ((b.inicio AT TIME ZONE $3::text) + make_interval(years => a.anos))
                       AT TIME ZONE $3::text < $2::timestamptz
                 AND ((b.fim AT TIME ZONE $3::text) + make_interval(years => a.anos))
                       AT TIME ZONE $3::text > $1::timestamptz))
      ORDER BY b.inicio`,
    [inicio, fim, fuso]
  );
  return rows;
}

export async function criar({ cliente_id, inicio, fim, observacoes, servicos }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO agendamentos (cliente_id, inicio, fim, observacoes)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [cliente_id, inicio, fim, observacoes ?? null]
    );
    const id = rows[0].id;
    await client.query(
      `INSERT INTO agendamento_servicos (agendamento_id, servico_id, preco_aplicado, duracao_aplicada_min)
       SELECT $1::bigint, t.servico_id, t.preco, t.duracao
         FROM unnest($2::bigint[], $3::numeric[], $4::int[]) AS t(servico_id, preco, duracao)`,
      [id, servicos.map((s) => s.id), servicos.map((s) => s.preco), servicos.map((s) => s.duracao_min)]
    );
    await client.query('COMMIT');
    return id;
  } catch (erro) {
    await client.query('ROLLBACK');
    throw erro;
  } finally {
    client.release();
  }
}

const SELECT_BASE = `
  SELECT a.id, a.cliente_id, c.nome AS cliente_nome, c.telefone AS cliente_telefone,
         a.status, a.valor_cobrado, a.observacoes, a.origem,
         (a.inicio AT TIME ZONE cfg.fuso_horario)::date AS data,
         to_char(a.inicio AT TIME ZONE cfg.fuso_horario, 'HH24:MI') AS hora_inicio,
         to_char(a.fim AT TIME ZONE cfg.fuso_horario, 'HH24:MI') AS hora_fim,
         a.inicio, a.fim,
         COALESCE(
           json_agg(json_build_object(
             'id', s.id, 'nome', s.nome,
             'preco', asv.preco_aplicado::text,
             'duracao_min', asv.duracao_aplicada_min,
             'eh_adicional', s.eh_adicional
           ) ORDER BY s.eh_adicional, s.ordem) FILTER (WHERE s.id IS NOT NULL),
           '[]'::json
         ) AS servicos,
                  SUM(asv.preco_aplicado) AS valor_previsto,
         (SELECT json_build_object('id', r.id, 'data_retorno', r.data_retorno::text, 'observacao', r.observacao)
            FROM retornos r
           WHERE r.agendamento_id = a.id AND r.status IN ('agendado', 'realizado')
           LIMIT 1) AS retorno
    FROM agendamentos a
    JOIN clientes c ON c.id = a.cliente_id
   CROSS JOIN configuracoes cfg
    LEFT JOIN agendamento_servicos asv ON asv.agendamento_id = a.id
    LEFT JOIN servicos s ON s.id = asv.servico_id`;

const AGRUPAR = 'GROUP BY a.id, c.id, cfg.fuso_horario';

export async function buscarPorId(id) {
  const { rows } = await query(`${SELECT_BASE} WHERE a.id = $1 ${AGRUPAR}`, [id]);
  return rows[0];
}

export async function listar({ de, ate, status, cliente_id }) {
  const { rows } = await query(
    `${SELECT_BASE}
      WHERE a.inicio >= (COALESCE($1::date, (now() AT TIME ZONE cfg.fuso_horario)::date)::timestamp
                          AT TIME ZONE cfg.fuso_horario)
        AND a.inicio <  ((COALESCE($2::date,
                            COALESCE($1::date, (now() AT TIME ZONE cfg.fuso_horario)::date) + 6) + 1)::timestamp
                          AT TIME ZONE cfg.fuso_horario)
        AND ($3::text = 'todos' OR ($3::text IS NULL AND a.status <> 'cancelado') OR a.status = $3::text)
        AND ($4::bigint IS NULL OR a.cliente_id = $4::bigint)
      ${AGRUPAR}
      ORDER BY a.inicio`,
    [de ?? null, ate ?? null, status ?? null, cliente_id ?? null]
  );
  return rows;
}

export async function remarcar({ id, inicio, fim, observacoes, servicos }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE agendamentos
          SET inicio = $2, fim = $3, status = 'agendado',
              observacoes = CASE WHEN $4::boolean THEN NULLIF($5::text, '') ELSE observacoes END
        WHERE id = $1`,
      [id, inicio, fim, observacoes !== undefined, observacoes ?? null]
    );
    if (servicos) {
      await client.query('DELETE FROM agendamento_servicos WHERE agendamento_id = $1', [id]);
      await client.query(
        `INSERT INTO agendamento_servicos (agendamento_id, servico_id, preco_aplicado, duracao_aplicada_min)
         SELECT $1::bigint, t.servico_id, t.preco, t.duracao
           FROM unnest($2::bigint[], $3::numeric[], $4::int[]) AS t(servico_id, preco, duracao)`,
        [id, servicos.map((s) => s.id), servicos.map((s) => s.preco), servicos.map((s) => s.duracao_min)]
      );
    }
    await client.query('COMMIT');
  } catch (erro) {
    await client.query('ROLLBACK');
    throw erro;
  } finally {
    client.release();
  }
}

export async function mudarStatus(id, status, valorCobrado) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE agendamentos
          SET status = $2, valor_cobrado = COALESCE($3::numeric, valor_cobrado)
        WHERE id = $1`,
      [id, status, valorCobrado]
    );
    if (status === 'concluido') {
      await client.query(
        `UPDATE retornos SET status = 'realizado'
          WHERE agendamento_id = $1 AND status = 'agendado'`,
        [id]
      );
    } else if (status === 'cancelado' || status === 'faltou') {
      await client.query(
        `UPDATE retornos SET status = 'pendente', agendamento_id = NULL
          WHERE agendamento_id = $1 AND status = 'agendado'`,
        [id]
      );
    }
    await client.query('COMMIT');
  } catch (erro) {
    await client.query('ROLLBACK');
    throw erro;
  } finally {
    client.release();
  }
}

export async function buscarRetorno(id) {
  const { rows } = await query(
    'SELECT id, cliente_id, status FROM retornos WHERE id = $1',
    [id]
  );
  return rows[0];
}

export async function retornoVinculado(agendamentoId) {
  const { rows } = await query(
    `SELECT id FROM retornos WHERE agendamento_id = $1 AND status = 'agendado'`,
    [agendamentoId]
  );
  return rows[0];
}

export async function vincularRetorno(agendamentoId, retornoId) {
  const { rowCount } = await query(
    `UPDATE retornos SET status = 'agendado', agendamento_id = $1
      WHERE id = $2 AND status = 'pendente'`,
    [agendamentoId, retornoId]
  );
  return rowCount > 0;
}

export async function desvincularRetorno(agendamentoId) {
  const { rowCount } = await query(
    `UPDATE retornos SET status = 'pendente', agendamento_id = NULL
      WHERE agendamento_id = $1 AND status = 'agendado'`,
    [agendamentoId]
  );
  return rowCount > 0;
}

export async function contarFuturosDaCliente(clienteId) {
  const { rows } = await query(
    `SELECT count(*)::int AS total FROM agendamentos
      WHERE cliente_id = $1 AND status IN ('agendado', 'confirmado') AND fim > now()`,
    [clienteId]
  );
  return rows[0].total;
}

export async function bloqueioExiste(id) {
  const { rows } = await query('SELECT 1 FROM bloqueios WHERE id = $1', [id]);
  return rows.length > 0;
}

export async function agendamentosSobBloqueio(bloqueioId) {
  const { rows } = await query(
    `${SELECT_BASE}
      WHERE a.status IN ('agendado', 'confirmado') AND a.fim > now()
        AND EXISTS (
          SELECT 1 FROM bloqueios b
           WHERE b.id = $1
             AND ((NOT b.recorrente_anual AND b.inicio < a.fim AND b.fim > a.inicio)
               OR (b.recorrente_anual AND EXISTS (
                    SELECT 1
                      FROM generate_series(-1, 1) AS d(k)
                     CROSS JOIN LATERAL (
                       SELECT EXTRACT(YEAR FROM a.inicio AT TIME ZONE cfg.fuso_horario)::int
                            - EXTRACT(YEAR FROM b.inicio AT TIME ZONE cfg.fuso_horario)::int + d.k AS anos
                     ) y
                     WHERE y.anos >= 0
                       AND ((b.inicio AT TIME ZONE cfg.fuso_horario) + make_interval(years => y.anos))
                             AT TIME ZONE cfg.fuso_horario < a.fim
                       AND ((b.fim AT TIME ZONE cfg.fuso_horario) + make_interval(years => y.anos))
                             AT TIME ZONE cfg.fuso_horario > a.inicio))))
      ${AGRUPAR}
      ORDER BY a.inicio`,
    [bloqueioId]
  );
  return rows;
}