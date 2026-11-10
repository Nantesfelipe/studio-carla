import { query } from '../config/db.js';

export async function saude(req, res) {
  try {
    const { rows } = await query('SELECT now() AS hora_banco');
    res.json({ status: 'ok', banco: 'conectado', hora: rows[0].hora_banco });
  } catch (erro) {
    console.error(erro);
    res.status(503).json({ status: 'erro', banco: 'indisponivel' });
  }
}