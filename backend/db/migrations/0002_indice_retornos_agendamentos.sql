-- A listagem da agenda consulta retornos por agendamento_id a cada linha.
CREATE INDEX IF NOT EXISTS idx_retornos_agendamento ON retornos (agendamento_id);