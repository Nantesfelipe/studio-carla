import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { pool } from '../config/db.js';

const PASTA = fileURLToPath(new URL('../../db/migrations/', import.meta.url));
const TRAVA = 727001; // número qualquer; só precisa ser o mesmo em toda execução

const hash = (texto) => createHash('sha256').update(texto).digest('hex');

async function lerMigration(nome) {
  const bruto = await readFile(path.join(PASTA, nome), 'utf8');
  // tira o BOM e normaliza quebras de linha (Windows x Linux) para o checksum não variar
  return bruto.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

async function main() {
  const arquivos = (await readdir(PASTA)).filter((n) => /^\d{4}_.+\.sql$/.test(n)).sort();
  if (arquivos.length === 0) {
    console.log('Nenhuma migration encontrada em db/migrations.');
    return;
  }

  // --baseline=ARQUIVO: marca esse arquivo (e os anteriores) como já aplicados, sem rodar.
  // Serve só para um banco que já existia antes do runner.
  const argBaseline = process.argv.find((a) => a.startsWith('--baseline='));
  const alvoBaseline = argBaseline ? argBaseline.split('=')[1] : null;

  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [TRAVA]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS migracoes (
        nome        TEXT PRIMARY KEY,
        checksum    TEXT NOT NULL,
        aplicada_em TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);

    const { rows } = await client.query('SELECT nome, checksum FROM migracoes');
    const aplicadas = new Map(rows.map((r) => [r.nome, r.checksum]));

    if (alvoBaseline) {
      if (!arquivos.includes(alvoBaseline)) {
        throw new Error(`Arquivo ${alvoBaseline} não existe em db/migrations.`);
      }
      if (aplicadas.size > 0) {
        throw new Error('--baseline só vale para um banco que ainda não registrou migrations.');
      }
      const { rows: t } = await client.query(`SELECT to_regclass('public.clientes') AS tabela`);
      if (!t[0].tabela) {
        throw new Error('O banco está vazio. Rode sem --baseline para criar tudo do zero.');
      }
      for (const nome of arquivos.filter((n) => n <= alvoBaseline)) {
        await client.query('INSERT INTO migracoes (nome, checksum) VALUES ($1, $2)', [
          nome,
          hash(await lerMigration(nome)),
        ]);
        console.log(`Marcada como já aplicada: ${nome}`);
      }
      return;
    }

    let novas = 0;
    for (const nome of arquivos) {
      const sql = await lerMigration(nome);
      const soma = hash(sql);

      if (aplicadas.has(nome)) {
        if (aplicadas.get(nome) !== soma) {
          throw new Error(
            `A migration ${nome} já foi aplicada e depois foi alterada. ` +
              'Não edite migrations antigas: crie uma nova.'
          );
        }
        continue;
      }

      console.log(`Aplicando ${nome}...`);
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO migracoes (nome, checksum) VALUES ($1, $2)', [nome, soma]);
        await client.query('COMMIT');
      } catch (erro) {
        await client.query('ROLLBACK');
        throw new Error(`Falha em ${nome}: ${erro.message}`);
      }
      novas += 1;
    }

    console.log(novas > 0 ? `${novas} migration(s) aplicada(s).` : 'Banco já está atualizado.');
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [TRAVA]).catch(() => {});
    client.release();
  }
}

main()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());