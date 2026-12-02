import { query } from '../config/db.js';

export async function hojeNoFuso() {
  const { rows } = await query(
    'SELECT (now() AT TIME ZONE fuso_horario)::date AS hoje FROM configuracoes WHERE id = 1'
  );
  return rows[0].hoje;
}

const COLUNAS = `
  fuso_horario,
  lembrete_ativo,
  lembrete_antecedencia_horas,
  lembrete_antecedencia_curta_minutos,
  lembrete_antecedencia_minima_minutos,
  to_char(lembrete_janela_inicio, 'HH24:MI') AS lembrete_janela_inicio,
  to_char(lembrete_janela_fim, 'HH24:MI') AS lembrete_janela_fim,
  lembrete_padrao_revisado,
  lembrete_mensagem_modelo`;

export async function buscar() {
  const { rows } = await query(`SELECT ${COLUNAS} FROM configuracoes LIMIT 1`);
  return rows[0];
}


export async function atualizar(d) {
  const { rows } = await query(
    `UPDATE configuracoes SET
       fuso_horario = COALESCE($1, fuso_horario),
       lembrete_ativo = COALESCE($2, lembrete_ativo),
       lembrete_antecedencia_horas = COALESCE($3, lembrete_antecedencia_horas),
       lembrete_antecedencia_curta_minutos = COALESCE($4, lembrete_antecedencia_curta_minutos),
       lembrete_antecedencia_minima_minutos = COALESCE($5, lembrete_antecedencia_minima_minutos),
       lembrete_janela_inicio = COALESCE($6::time, lembrete_janela_inicio),
       lembrete_janela_fim = COALESCE($7::time, lembrete_janela_fim),
       lembrete_padrao_revisado = COALESCE($8, lembrete_padrao_revisado),
       lembrete_mensagem_modelo = COALESCE($9, lembrete_mensagem_modelo)
     RETURNING ${COLUNAS}`,
    [
      d.fuso_horario, d.lembrete_ativo, d.lembrete_antecedencia_horas,
      d.lembrete_antecedencia_curta_minutos, d.lembrete_antecedencia_minima_minutos,
      d.lembrete_janela_inicio, d.lembrete_janela_fim, d.lembrete_padrao_revisado,
      d.lembrete_mensagem_modelo,
    ]
  );
  return rows[0];
}