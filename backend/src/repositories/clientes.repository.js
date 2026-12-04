import { query } from '../config/db.js';

const COLUNAS = `id, nome, telefone, data_nascimento, alergias_obs,
  observacoes, origem, status, consentimento_whatsapp, consentimento_em, criado_em`;

const FILTRO = `
  WHERE ($1::text IS NULL OR status = $1)
    AND ($2::text = '' OR unaccent(nome) ILIKE '%' || unaccent($2::text) || '%'
         OR ($3::text <> '' AND telefone LIKE '%' || $3::text || '%'))`;

export async function listar({ status, busca, limite, offset }) {
  const termo = busca.replace(/[\\%_]/g, '\\$&');
  const digitos = busca.replace(/\D/g, '');
  const filtros = [status, termo, digitos];

  const [lista, contagem] = await Promise.all([
    query(
      `SELECT ${COLUNAS} FROM clientes ${FILTRO} ORDER BY nome LIMIT $4 OFFSET $5`,
      [...filtros, limite, offset]
    ),
    query(`SELECT count(*) AS total FROM clientes ${FILTRO}`, filtros),
  ]);

  return { dados: lista.rows, total: contagem.rows[0].total };
}

export async function buscarPorId(id) {
  const { rows } = await query(`SELECT ${COLUNAS} FROM clientes WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function criar(d) {
  const { rows } = await query(
    `INSERT INTO clientes
       (nome, telefone, data_nascimento, alergias_obs, observacoes,
        consentimento_whatsapp, consentimento_em)
     VALUES ($1, $2, $3, $4, $5, $6, now())
     RETURNING ${COLUNAS}`,
    [
      d.nome,
      d.telefone,
      d.data_nascimento,
      d.alergias_obs,
      d.observacoes,
      d.consentimento_whatsapp ?? true,
    ]
  );
  return rows[0];
}

// editaAlergias=false: mantém a alergia que já está gravada.
// consentimento_whatsapp=undefined: mantém o consentimento atual.
export async function atualizar(id, d, { editaAlergias }) {
  const { rows } = await query(
    `UPDATE clientes
     SET nome = $2,
         telefone = $3,
         data_nascimento = $4,
         alergias_obs = CASE WHEN $7::boolean THEN $5 ELSE alergias_obs END,
         observacoes = $6,
         consentimento_em = CASE
           WHEN $8::boolean IS NOT NULL
            AND $8::boolean IS DISTINCT FROM consentimento_whatsapp
           THEN now()
           ELSE consentimento_em
         END,
         consentimento_whatsapp = COALESCE($8::boolean, consentimento_whatsapp)
     WHERE id = $1
     RETURNING ${COLUNAS}`,
    [
      id,
      d.nome,
      d.telefone,
      d.data_nascimento,
      d.alergias_obs,
      d.observacoes,
      editaAlergias,
      d.consentimento_whatsapp ?? null,
    ]
  );
  return rows[0] ?? null;
}

export async function atualizarStatus(id, status) {
  const { rows } = await query(
    `UPDATE clientes SET status = $2 WHERE id = $1 RETURNING ${COLUNAS}`,
    [id, status]
  );
  return rows[0] ?? null;
}

// Usado só para desfazer um cadastro rápido quando o agendamento não pôde ser criado.
export async function remover(id) {
  await query('DELETE FROM clientes WHERE id = $1', [id]);
}