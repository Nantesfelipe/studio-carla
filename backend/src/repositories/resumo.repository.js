import { query } from '../config/db.js';

// "Hoje" no fuso do estúdio (o servidor pode estar em UTC).
export async function datasBase() {
  const { rows } = await query(
    `SELECT (now() AT TIME ZONE fuso_horario)::date::text AS hoje,
            ((now() AT TIME ZONE fuso_horario)::date + 2)::text AS em2dias,
            ((now() AT TIME ZONE fuso_horario)::date + 6)::text AS em6dias
       FROM configuracoes`
  );
  return rows[0];
}

export async function lembretesDosAgendamentos(ids) {
  if (ids.length === 0) return [];
  const { rows } = await query(
    `SELECT agendamento_id, status, enviar_em, motivo_ignorado
       FROM lembretes
      WHERE agendamento_id = ANY($1::bigint[])`,
    [ids]
  );
  return rows;
}

export async function retornosPendentes(limite) {
  const [lista, contagem] = await Promise.all([
    query(
      `SELECT r.id, r.cliente_id, c.nome AS cliente, c.telefone,
              r.data_retorno::text AS data_retorno, r.observacao,
              r.data_retorno < (now() AT TIME ZONE cfg.fuso_horario)::date AS atrasado
         FROM retornos r
         JOIN clientes c ON c.id = r.cliente_id
        CROSS JOIN configuracoes cfg
        WHERE r.status = 'pendente'
        ORDER BY r.data_retorno, c.nome
        LIMIT $1`,
      [limite]
    ),
    query(`SELECT count(*)::int AS total FROM retornos WHERE status = 'pendente'`),
  ]);
  return { itens: lista.rows, total: contagem.rows[0].total };
}

export async function contarClientesAtivas() {
  const { rows } = await query(
    `SELECT count(*)::int AS total FROM clientes WHERE status = 'ativa'`
  );
  return rows[0].total;
}