import { query } from '../config/db.js';

export async function dadosDoAgendamento(id) {
  const { rows } = await query(
    `SELECT a.id, a.status, a.inicio, c.consentimento_whatsapp, c.telefone
       FROM agendamentos a JOIN clientes c ON c.id = a.cliente_id
      WHERE a.id = $1`,
    [id]
  );
  return rows[0];
}

export async function calcularEnvio(inicio) {
  const { rows } = await query(
    `SELECT t.enviar_em,
            (t.enviar_em < now()) AS passou,
            (EXTRACT(EPOCH FROM ($1::timestamptz - t.enviar_em)) / 60)::int AS minutos_antes
       FROM (
         SELECT CASE
                  WHEN x.alvo_local::time < c.lembrete_janela_inicio
                    THEN (x.alvo_local::date + c.lembrete_janela_inicio) AT TIME ZONE c.fuso_horario
                  WHEN x.alvo_local::time > c.lembrete_janela_fim
                    THEN (x.alvo_local::date + c.lembrete_janela_fim) AT TIME ZONE c.fuso_horario
                  ELSE x.alvo
                END AS enviar_em
           FROM configuracoes c
          CROSS JOIN LATERAL (
            SELECT a.alvo, (a.alvo AT TIME ZONE c.fuso_horario) AS alvo_local
              FROM (
                SELECT CASE
                         WHEN $1::timestamptz - make_interval(hours => c.lembrete_antecedencia_horas) >= now()
                           THEN $1::timestamptz - make_interval(hours => c.lembrete_antecedencia_horas)
                         ELSE $1::timestamptz - make_interval(mins => c.lembrete_antecedencia_curta_minutos)
                       END AS alvo
              ) a
          ) x
       ) t`,
    [inicio]
  );
  return rows[0];
}

export async function salvar(
  agendamentoId,
  { enviarEm, status, motivo = null, horarioAlterado = false, mensagem = null }
) {
  await query(
    `INSERT INTO lembretes
       (agendamento_id, enviar_em, status, motivo_ignorado, horario_alterado, mensagem_personalizada)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (agendamento_id) DO UPDATE SET
       enviar_em = EXCLUDED.enviar_em,
       status = EXCLUDED.status,
       motivo_ignorado = EXCLUDED.motivo_ignorado,
       horario_alterado = EXCLUDED.horario_alterado,
       mensagem_personalizada = EXCLUDED.mensagem_personalizada,
       tentativas = 0, erro = NULL, provider_message_id = NULL, reservado_em = NULL,
       enviado_em = NULL, entregue_em = NULL, lido_em = NULL`,
    [agendamentoId, enviarEm, status, motivo, horarioAlterado, mensagem]
  );
}

export async function atualizarMensagem(agendamentoId, mensagem) {
  const { rowCount } = await query(
    `UPDATE lembretes SET mensagem_personalizada = $2
      WHERE agendamento_id = $1 AND status = 'pendente'`,
    [agendamentoId, mensagem]
  );
  return rowCount > 0;
}

export async function cancelarPendente(agendamentoId, motivo) {
  await query(
    `UPDATE lembretes SET status = 'cancelado', motivo_ignorado = $2
      WHERE agendamento_id = $1 AND status = 'pendente'`,
    [agendamentoId, motivo]
  );
}

// clienteId = null recalcula todos; com id, só os atendimentos daquela cliente.
export async function idsParaRecalculo(clienteId = null) {
  const { rows } = await query(
    `SELECT a.id
       FROM agendamentos a
       LEFT JOIN lembretes l ON l.agendamento_id = a.id
      WHERE a.status = 'agendado' AND a.inicio > now()
        AND ($1::bigint IS NULL OR a.cliente_id = $1::bigint)
        AND (l.id IS NULL
          OR (l.status IN ('pendente', 'ignorado') AND NOT l.horario_alterado)
          OR l.motivo_ignorado = 'lembretes_desativados')`,
    [clienteId]
  );
  return rows.map((r) => r.id);
}

const SELECT_LEMBRETE = `
  SELECT l.id, l.agendamento_id, l.status, l.motivo_ignorado, l.canal, l.horario_alterado,
         l.tentativas, l.erro, l.enviar_em, l.enviado_em, l.entregue_em, l.lido_em,
         l.mensagem_personalizada, cfg.lembrete_mensagem_modelo,
         to_char(l.enviar_em AT TIME ZONE cfg.fuso_horario, 'YYYY-MM-DD') AS envio_data,
         to_char(l.enviar_em AT TIME ZONE cfg.fuso_horario, 'HH24:MI') AS envio_hora,
         EXTRACT(HOUR FROM l.enviar_em AT TIME ZONE cfg.fuso_horario)::int AS hora_envio_local,
         (a.inicio AT TIME ZONE cfg.fuso_horario)::date AS data,
         to_char(a.inicio AT TIME ZONE cfg.fuso_horario, 'HH24:MI') AS hora_inicio,
         a.status AS agendamento_status,
         c.nome AS cliente_nome, c.telefone AS cliente_telefone,
         (SELECT string_agg(s.nome, ' + ' ORDER BY s.eh_adicional, s.ordem)
            FROM agendamento_servicos asv JOIN servicos s ON s.id = asv.servico_id
           WHERE asv.agendamento_id = a.id) AS servicos_texto
    FROM lembretes l
    JOIN agendamentos a ON a.id = l.agendamento_id
    JOIN clientes c ON c.id = a.cliente_id
   CROSS JOIN configuracoes cfg`;

export async function obterPorAgendamento(agendamentoId) {
  const { rows } = await query(`${SELECT_LEMBRETE} WHERE l.agendamento_id = $1`, [agendamentoId]);
  return rows[0];
}

export async function listar({ de, ate, status }) {
  const { rows } = await query(
    `${SELECT_LEMBRETE}
      WHERE l.enviar_em >= (COALESCE($1::date, (now() AT TIME ZONE cfg.fuso_horario)::date)::timestamp
                             AT TIME ZONE cfg.fuso_horario)
        AND l.enviar_em <  ((COALESCE($2::date,
                               COALESCE($1::date, (now() AT TIME ZONE cfg.fuso_horario)::date) + 6) + 1)::timestamp
                             AT TIME ZONE cfg.fuso_horario)
        AND ($3::text IS NULL OR $3::text = 'todos' OR l.status = $3::text)
      ORDER BY l.enviar_em`,
    [de ?? null, ate ?? null, status ?? null]
  );
  return rows;
}

export async function recuperarTravados() {
  await query(
    `UPDATE lembretes SET status = 'pendente', reservado_em = NULL
      WHERE status = 'processando' AND reservado_em < now() - interval '5 minutes'`
  );
}

export async function reservarVencidos(limite = 20) {
  const { rows } = await query(
    `UPDATE lembretes
        SET status = 'processando', tentativas = tentativas + 1, reservado_em = now()
      WHERE id IN (
        SELECT id FROM lembretes
         WHERE status = 'pendente' AND enviar_em <= now()
         ORDER BY enviar_em
         LIMIT $1
         FOR UPDATE SKIP LOCKED)
      RETURNING id, tentativas`,
    [limite]
  );
  return rows;
}

export async function carregarParaEnvio(id) {
  const { rows } = await query(
    `SELECT l.id, l.mensagem_personalizada,
            c.nome AS cliente_nome, c.telefone, c.status AS cliente_status,
            c.consentimento_whatsapp, a.status AS agendamento_status,
            (a.inicio AT TIME ZONE cfg.fuso_horario)::date AS data,
            to_char(a.inicio AT TIME ZONE cfg.fuso_horario, 'HH24:MI') AS hora_inicio,
            (EXTRACT(EPOCH FROM (a.inicio - now())) / 60)::int AS minutos_ate_inicio,
            EXTRACT(HOUR FROM now() AT TIME ZONE cfg.fuso_horario)::int AS hora_agora_local,
            cfg.lembrete_ativo, cfg.lembrete_antecedencia_minima_minutos,
            cfg.lembrete_mensagem_modelo,
            (SELECT string_agg(s.nome, ' + ' ORDER BY s.eh_adicional, s.ordem)
               FROM agendamento_servicos asv JOIN servicos s ON s.id = asv.servico_id
              WHERE asv.agendamento_id = a.id) AS servicos_texto
       FROM lembretes l
       JOIN agendamentos a ON a.id = l.agendamento_id
       JOIN clientes c ON c.id = a.cliente_id
      CROSS JOIN configuracoes cfg
      WHERE l.id = $1`,
    [id]
  );
  return rows[0];
}

export async function marcarEnviado(id, providerMessageId) {
  await query(
    `UPDATE lembretes
        SET status = 'enviado', enviado_em = now(), provider_message_id = $2, erro = NULL
      WHERE id = $1`,
    [id, providerMessageId]
  );
}

export async function marcarIgnorado(id, motivo) {
  await query(`UPDATE lembretes SET status = 'ignorado', motivo_ignorado = $2 WHERE id = $1`, [id, motivo]);
}

export async function marcarFalha(id, mensagem, atrasoMinutos) {
  if (atrasoMinutos) {
    await query(
      `UPDATE lembretes
          SET status = 'pendente', reservado_em = NULL, erro = $2,
              enviar_em = now() + make_interval(mins => $3::int)
        WHERE id = $1`,
      [id, mensagem, atrasoMinutos]
    );
  } else {
    await query(`UPDATE lembretes SET status = 'falhou', erro = $2 WHERE id = $1`, [id, mensagem]);
  }
}